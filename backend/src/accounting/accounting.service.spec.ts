import {
  BadGatewayException,
  BadRequestException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AccountingOperationStatus } from '../generated/prisma/enums';
import type { PrismaService } from '../prisma/prisma.service';
import type { AuthenticatedUser } from '../common/interfaces/auth.interface';
import { AccountingService } from './accounting.service';

jest.mock('../prisma/prisma.service', () => ({
  PrismaService: class PrismaService {},
}));

const configuredEnv: Record<string, string> = {
  SHAYGAN_API_BASE_URL: 'http://shaygan.test',
  SHAYGAN_CONNECTION_MODE: 'local',
  SHAYGAN_SQL_SERVER: 'sql\\instance',
  SHAYGAN_SQL_USER: 'db-user',
  SHAYGAN_SQL_PASSWORD: 'db-pass',
  SHAYGAN_DATABASE_NAME: 'CY000401',
  SHAYGAN_AUTH_USER: 'api-user',
  SHAYGAN_AUTH_PASSWORD: 'api-pass',
  SHAYGAN_TIMEOUT_MS: '3000',
  SHAYGAN_WRITES_ENABLED: 'false',
};

const user = { id: 'user-1' } as AuthenticatedUser;

describe('AccountingService', () => {
  let env: Record<string, string>;
  let prisma: {
    accountingOperation: {
      findUnique: jest.Mock;
      create: jest.Mock;
      update: jest.Mock;
      findMany: jest.Mock;
    };
  };
  let service: AccountingService;

  beforeEach(() => {
    env = { ...configuredEnv };
    prisma = {
      accountingOperation: {
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        findMany: jest.fn(),
      },
    };
    const config = {
      get: jest.fn((name: string) => env[name]),
    } as unknown as ConfigService;
    service = new AccountingService(config, prisma as unknown as PrismaService);
    jest.spyOn(global, 'fetch');
  });

  afterEach(() => jest.restoreAllMocks());

  it('publishes all 29 documented endpoints without exposing credentials', () => {
    const catalog = service.catalog();
    expect(catalog.endpoints).toHaveLength(29);
    expect(JSON.stringify(catalog)).not.toContain('db-pass');
    expect(service.readiness()).toMatchObject({
      configured: true,
      writesEnabled: false,
      secretsExposed: false,
    });
  });

  it('allows the documented local no-auth mode', () => {
    env.SHAYGAN_SQL_USER = '';
    env.SHAYGAN_SQL_PASSWORD = '';
    env.SHAYGAN_AUTH_USER = '';
    env.SHAYGAN_AUTH_PASSWORD = '';
    expect(service.readiness()).toMatchObject({
      connectionMode: 'local',
      configured: true,
      missing: [],
    });
  });

  it('maps a read operation to the exact documented Shaygan request', async () => {
    const response = { Result: [{ AccountNumber: '1' }], ErrorMessage: null };
    jest
      .mocked(fetch)
      .mockResolvedValue(
        new Response(JSON.stringify(response), { status: 200 }),
      );

    const result = await service.read('accounts', {
      domain: { AccountNumber: { From: '1', To: '9' } },
      rowStart: 0,
      rowCount: 2,
    });

    expect(fetch).toHaveBeenCalledTimes(1);
    const [url, init] = jest.mocked(fetch).mock.calls[0];
    expect(url).toBe(
      'http://shaygan.test/api/Account/Get?RowStart=0&RowCount=2',
    );
    if (typeof init?.body !== 'string') throw new Error('Expected JSON body');
    expect(JSON.parse(init.body) as unknown).toEqual({
      Config: {
        Server: 'sql\\instance',
        DBUserName: 'db-user',
        DBPassword: 'db-pass',
        DataBaseName: 'CY000401',
        AllowRowSecurity: false,
        Level: 0,
        AuthUser: 'api-user',
        AuthPassword: 'api-pass',
        StartVersion: null,
        EndVersion: null,
        Language: 3,
      },
      Domain: { AccountNumber: { From: '1', To: '9' } },
    });
    expect(result).toMatchObject({
      Result: response.Result,
      _meta: { operation: 'accounts', endpoint: 'Account/Get', sourcePage: 57 },
    });
  });

  it('enforces endpoint-specific row limits before contacting Shaygan', async () => {
    await expect(
      service.read('invoices', { domain: {}, rowStart: 0, rowCount: 21 }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(fetch).not.toHaveBeenCalled();
  });

  it('maps a Shaygan ErrorMessage to a bad gateway response', async () => {
    jest.mocked(fetch).mockResolvedValue(
      new Response(
        JSON.stringify({ Result: [], ErrorMessage: 'invalid filter' }),
        {
          status: 200,
        },
      ),
    );
    await expect(
      service.read('items', { domain: {}, rowStart: 0, rowCount: 2 }),
    ).rejects.toBeInstanceOf(BadGatewayException);
  });

  it('keeps financial writes disabled by default', async () => {
    await expect(
      service.write(
        'accounts',
        { items: [{ UpdateKind: 0, AccountNumber: '1' }] },
        user,
        'account-create-0001',
      ),
    ).rejects.toBeInstanceOf(ServiceUnavailableException);
    expect(prisma.accountingOperation.create).not.toHaveBeenCalled();
    expect(fetch).not.toHaveBeenCalled();
  });

  it('audits a write and safely replays its response by idempotency key', async () => {
    env.SHAYGAN_WRITES_ENABLED = 'true';
    prisma.accountingOperation.findUnique.mockResolvedValueOnce(null);
    prisma.accountingOperation.create.mockResolvedValue({ id: 'operation-1' });
    prisma.accountingOperation.update.mockResolvedValue({});
    jest.mocked(fetch).mockResolvedValue(
      new Response(
        JSON.stringify({
          Result: [{ GuId: 'guid-1', Number: '1' }],
          ErrorMessage: null,
        }),
        { status: 200 },
      ),
    );

    const dto = { items: [{ UpdateKind: 0, AccountNumber: '1' }] };
    const result = await service.write(
      'accounts',
      dto,
      user,
      'account-create-0001',
    );
    expect(result).toMatchObject({
      operationId: 'operation-1',
      idempotentReplay: false,
    });
    const updateCall = prisma.accountingOperation.update.mock
      .calls[0] as unknown as [{ data: { status: AccountingOperationStatus } }];
    expect(updateCall[0].data.status).toBe(AccountingOperationStatus.SUCCEEDED);

    const createCall = prisma.accountingOperation.create.mock
      .calls[0] as unknown as [{ data: { requestHash: string } }];
    prisma.accountingOperation.findUnique.mockResolvedValueOnce({
      id: 'operation-1',
      requestHash: createCall[0].data.requestHash,
      status: AccountingOperationStatus.SUCCEEDED,
      response: { Result: [{ GuId: 'guid-1' }] },
      errorMessage: null,
    });
    const replay = await service.write(
      'accounts',
      dto,
      user,
      'account-create-0001',
    );
    expect(replay).toMatchObject({
      operationId: 'operation-1',
      idempotentReplay: true,
    });
    expect(fetch).toHaveBeenCalledTimes(1);
  });
});
