import { createHash, randomUUID } from 'node:crypto';
import {
  BadGatewayException,
  BadRequestException,
  ConflictException,
  GatewayTimeoutException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { InputJsonValue } from '@prisma/client/runtime/client';
import { AccountingOperationStatus } from '../generated/prisma/enums';
import { PrismaService } from '../prisma/prisma.service';
import type { AuthenticatedUser } from '../common/interfaces/auth.interface';
import {
  ACCOUNTING_ENDPOINTS,
  findAccountingEndpoint,
  type AccountingEndpoint,
} from './accounting.contract';
import {
  AccountingOperationQueryDto,
  AccountingReadDto,
  AccountingWriteDto,
} from './dto/accounting.dto';

interface ShayganConfig {
  Server: string;
  DBUserName: string;
  DBPassword: string;
  DataBaseName: string;
  AllowRowSecurity: boolean;
  Level: number;
  AuthUser: string;
  AuthPassword: string;
  StartVersion: string | null;
  EndVersion: string | null;
  Language: number;
}

@Injectable()
export class AccountingService {
  constructor(
    private readonly config: ConfigService,
    private readonly prisma: PrismaService,
  ) {}

  catalog() {
    return {
      provider: 'shaygan',
      contractRevision: 27,
      endpoints: ACCOUNTING_ENDPOINTS,
    };
  }

  readiness() {
    const mode = this.env('SHAYGAN_CONNECTION_MODE') || 'local';
    const connectionModeValid = mode === 'local' || mode === 'remote';
    const required =
      mode === 'remote'
        ? ['SHAYGAN_API_BASE_URL', 'SHAYGAN_AUTH_USER', 'SHAYGAN_AUTH_PASSWORD']
        : [
            'SHAYGAN_API_BASE_URL',
            'SHAYGAN_SQL_SERVER',
            'SHAYGAN_DATABASE_NAME',
          ];
    const missing = required.filter((name) => !this.env(name));
    const baseUrl = this.env('SHAYGAN_API_BASE_URL');
    const level = Number(this.env('SHAYGAN_LEVEL') || 0);
    const language = Number(this.env('SHAYGAN_LANGUAGE') || 3);
    const numericConfigValid =
      Number.isInteger(level) && Number.isInteger(language);
    let validBaseUrl = false;
    try {
      const url = new URL(baseUrl);
      validBaseUrl = url.protocol === 'http:' || url.protocol === 'https:';
    } catch {
      validBaseUrl = false;
    }

    return {
      provider: 'shaygan',
      connectionMode: mode,
      connectionModeValid,
      numericConfigValid,
      configured:
        missing.length === 0 &&
        validBaseUrl &&
        connectionModeValid &&
        numericConfigValid,
      writesEnabled:
        this.env('SHAYGAN_WRITES_ENABLED').toLowerCase() === 'true',
      missing,
      baseUrlValid: validBaseUrl,
      databaseName: this.env('SHAYGAN_DATABASE_NAME') || null,
      timeoutMs: this.timeoutMs(),
      secretsExposed: false,
    };
  }

  async read(operation: string, dto: AccountingReadDto) {
    const endpoint = this.endpoint('read', operation);
    const max = endpoint.maxRows ?? 1000;
    if (dto.rowCount > max) {
      throw new BadRequestException(
        `rowCount for ${operation} must not exceed ${max}`,
      );
    }

    return this.callShaygan(endpoint, {
      body: { Config: this.shayganConfig(), Domain: dto.domain ?? {} },
      rowStart: dto.rowStart,
      rowCount: dto.rowCount,
    });
  }

  async write(
    operation: string,
    dto: AccountingWriteDto,
    user: AuthenticatedUser,
    idempotencyKey?: string,
  ) {
    if (this.env('SHAYGAN_WRITES_ENABLED').toLowerCase() !== 'true') {
      throw new ServiceUnavailableException(
        'Shaygan writes are disabled. Set SHAYGAN_WRITES_ENABLED=true only after read probes pass.',
      );
    }
    if (
      !idempotencyKey ||
      idempotencyKey.length < 8 ||
      idempotencyKey.length > 200
    ) {
      throw new BadRequestException(
        'A unique Idempotency-Key header (8-200 characters) is required.',
      );
    }

    const endpoint = this.endpoint('write', operation);
    this.validateWriteItems(dto.items);
    const requestHash = this.hash({ operation, items: dto.items });
    const existing = await this.prisma.accountingOperation.findUnique({
      where: { idempotencyKey },
    });
    if (existing) return this.replayExisting(existing, requestHash);

    let log: { id: string };
    try {
      log = await this.prisma.accountingOperation.create({
        data: {
          idempotencyKey,
          requestHash,
          operation,
          endpoint: endpoint.path,
          requestedById: user.id,
          status: AccountingOperationStatus.PENDING,
        },
        select: { id: true },
      });
    } catch (error) {
      if (this.isPrismaUniqueError(error)) {
        const raced = await this.prisma.accountingOperation.findUnique({
          where: { idempotencyKey },
        });
        if (raced) return this.replayExisting(raced, requestHash);
      }
      throw error;
    }

    try {
      const response = await this.callShaygan(endpoint, {
        body: { Put: { Config: this.shayganConfig(), PutObject: dto.items } },
      });
      await this.prisma.accountingOperation.update({
        where: { id: log.id },
        data: {
          status: AccountingOperationStatus.SUCCEEDED,
          response: response as InputJsonValue,
          completedAt: new Date(),
        },
      });
      return { ...response, operationId: log.id, idempotentReplay: false };
    } catch (error) {
      await this.prisma.accountingOperation.update({
        where: { id: log.id },
        data: {
          status: AccountingOperationStatus.FAILED,
          errorMessage: this.errorMessage(error),
          completedAt: new Date(),
        },
      });
      throw error;
    }
  }

  async listOperations(query: AccountingOperationQueryDto) {
    const status = query.status?.toUpperCase();
    if (
      status &&
      !Object.values(AccountingOperationStatus).includes(
        status as AccountingOperationStatus,
      )
    ) {
      throw new BadRequestException(
        'status must be PENDING, SUCCEEDED, or FAILED',
      );
    }
    return this.prisma.accountingOperation.findMany({
      where: {
        ...(query.operation ? { operation: query.operation } : {}),
        ...(status ? { status: status as AccountingOperationStatus } : {}),
      },
      orderBy: { createdAt: 'desc' },
      take: query.take,
      select: {
        id: true,
        operation: true,
        endpoint: true,
        status: true,
        requestedById: true,
        errorMessage: true,
        createdAt: true,
        completedAt: true,
      },
    });
  }

  async getOperation(id: string) {
    const operation = await this.prisma.accountingOperation.findUnique({
      where: { id },
      select: {
        id: true,
        operation: true,
        endpoint: true,
        status: true,
        requestedById: true,
        response: true,
        errorMessage: true,
        createdAt: true,
        completedAt: true,
      },
    });
    if (!operation)
      throw new NotFoundException('Accounting operation not found');
    return operation;
  }

  private replayExisting(
    existing: {
      id: string;
      requestHash: string;
      status: AccountingOperationStatus;
      response: unknown;
      errorMessage: string | null;
    },
    requestHash: string,
  ) {
    if (existing.requestHash !== requestHash) {
      throw new ConflictException(
        'Idempotency-Key was already used with a different request.',
      );
    }
    if (existing.status === AccountingOperationStatus.PENDING) {
      throw new ConflictException({
        message: 'The operation is still in progress.',
        operationId: existing.id,
      });
    }
    if (existing.status === AccountingOperationStatus.FAILED) {
      throw new ConflictException({
        message: 'The previous attempt with this key failed.',
        operationId: existing.id,
        previousError: existing.errorMessage,
      });
    }
    const response = (existing.response ?? {}) as Record<string, unknown>;
    return { ...response, operationId: existing.id, idempotentReplay: true };
  }

  private endpoint(kind: 'read' | 'write', operation: string) {
    const endpoint = findAccountingEndpoint(kind, operation);
    if (!endpoint) {
      throw new NotFoundException(
        `Unknown accounting ${kind} operation: ${operation}`,
      );
    }
    return endpoint;
  }

  private validateWriteItems(items: Record<string, unknown>[]) {
    for (const [index, item] of items.entries()) {
      const updateKind = item.UpdateKind;
      if (
        !Number.isInteger(updateKind) ||
        Number(updateKind) < 0 ||
        Number(updateKind) > 4
      ) {
        throw new BadRequestException(
          `items[${index}].UpdateKind must be an integer from 0 to 4 (create, update, delete, upsert, unchanged).`,
        );
      }
    }
  }

  private async callShaygan(
    endpoint: AccountingEndpoint,
    input: {
      body: Record<string, unknown>;
      rowStart?: number;
      rowCount?: number;
    },
  ): Promise<Record<string, unknown>> {
    this.assertConfigured();
    const baseUrl = this.env('SHAYGAN_API_BASE_URL').replace(/\/+$/, '');
    const query =
      input.rowStart === undefined
        ? ''
        : `?${new URLSearchParams({
            RowStart: String(input.rowStart),
            RowCount: String(input.rowCount),
          })}`;
    const url = `${baseUrl}/api/${endpoint.path}${query}`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs());
    const requestId = randomUUID();

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          accept: 'application/json',
          'x-request-id': requestId,
        },
        body: JSON.stringify(input.body),
        signal: controller.signal,
      });
      const raw = await response.text();
      let parsed: Record<string, unknown>;
      try {
        parsed = raw ? (JSON.parse(raw) as Record<string, unknown>) : {};
      } catch {
        throw new BadGatewayException({
          message: 'Shaygan returned a non-JSON response.',
          endpoint: endpoint.path,
          upstreamStatus: response.status,
          requestId,
        });
      }
      if (!response.ok || parsed.ErrorMessage) {
        throw new BadGatewayException({
          message: 'Shaygan rejected the request.',
          endpoint: endpoint.path,
          upstreamStatus: response.status,
          upstreamError: parsed.ErrorMessage || null,
          requestId,
        });
      }
      return {
        ...parsed,
        _meta: {
          operation: endpoint.operation,
          endpoint: endpoint.path,
          requestId,
          sourcePage: endpoint.sourcePage,
        },
      };
    } catch (error) {
      if (error instanceof BadGatewayException) throw error;
      if (error instanceof Error && error.name === 'AbortError') {
        throw new GatewayTimeoutException({
          message: 'Shaygan request timed out.',
          endpoint: endpoint.path,
          requestId,
          timeoutMs: this.timeoutMs(),
        });
      }
      throw new BadGatewayException({
        message: 'Could not reach Shaygan.',
        endpoint: endpoint.path,
        requestId,
        cause: this.errorMessage(error),
      });
    } finally {
      clearTimeout(timer);
    }
  }

  private shayganConfig(): ShayganConfig {
    this.assertConfigured();
    return {
      Server: this.env('SHAYGAN_SQL_SERVER'),
      DBUserName: this.env('SHAYGAN_SQL_USER'),
      DBPassword: this.env('SHAYGAN_SQL_PASSWORD'),
      DataBaseName: this.env('SHAYGAN_DATABASE_NAME'),
      AllowRowSecurity:
        this.env('SHAYGAN_ALLOW_ROW_SECURITY').toLowerCase() === 'true',
      Level: Number(this.env('SHAYGAN_LEVEL') || 0),
      AuthUser: this.env('SHAYGAN_AUTH_USER'),
      AuthPassword: this.env('SHAYGAN_AUTH_PASSWORD'),
      StartVersion: this.env('SHAYGAN_START_VERSION') || null,
      EndVersion: this.env('SHAYGAN_END_VERSION') || null,
      Language: Number(this.env('SHAYGAN_LANGUAGE') || 3),
    };
  }

  private assertConfigured() {
    const state = this.readiness();
    if (!state.configured) {
      throw new ServiceUnavailableException({
        message: 'Shaygan integration is not configured.',
        missing: state.missing,
        baseUrlValid: state.baseUrlValid,
        connectionModeValid: state.connectionModeValid,
        numericConfigValid: state.numericConfigValid,
      });
    }
  }

  private timeoutMs() {
    const value = Number(this.env('SHAYGAN_TIMEOUT_MS') || 15_000);
    return Number.isFinite(value)
      ? Math.min(Math.max(value, 1_000), 120_000)
      : 15_000;
  }

  private env(name: string) {
    return this.config.get<string>(name)?.trim() ?? '';
  }

  private hash(value: unknown) {
    return createHash('sha256')
      .update(this.stableStringify(value))
      .digest('hex');
  }

  private stableStringify(value: unknown): string {
    if (Array.isArray(value))
      return `[${value.map((item) => this.stableStringify(item)).join(',')}]`;
    if (value && typeof value === 'object') {
      return `{${Object.entries(value)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(
          ([key, item]) =>
            `${JSON.stringify(key)}:${this.stableStringify(item)}`,
        )
        .join(',')}}`;
    }
    return JSON.stringify(value);
  }

  private errorMessage(error: unknown) {
    return error instanceof Error
      ? error.message.slice(0, 2000)
      : String(error).slice(0, 2000);
  }

  private isPrismaUniqueError(error: unknown): error is { code: 'P2002' } {
    return (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === 'P2002'
    );
  }
}
