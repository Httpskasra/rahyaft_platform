import {
  Body,
  Controller,
  Get,
  Headers,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { RequirePermission } from '../common/decorators/require-permission.decorator';
import type { AuthenticatedUser } from '../common/interfaces/auth.interface';
import { AccountingService } from './accounting.service';
import {
  AccountingOperationQueryDto,
  AccountingReadDto,
  AccountingWriteDto,
} from './dto/accounting.dto';

@ApiTags('Accounting / Shaygan')
@ApiBearerAuth('access-token')
@Controller('accounting')
export class AccountingController {
  constructor(private readonly service: AccountingService) {}

  @Get('catalog')
  @RequirePermission({ action: 'read', resource: 'accounting' })
  catalog() {
    return this.service.catalog();
  }

  @Get('status')
  @RequirePermission({ action: 'read', resource: 'accounting' })
  status() {
    return this.service.readiness();
  }

  @Post('reports/:operation')
  @RequirePermission({ action: 'read', resource: 'accounting' })
  report(
    @Param('operation') operation: string,
    @Body() dto: AccountingReadDto,
  ) {
    return this.service.read(operation, dto);
  }

  @Post('commands/:operation')
  @ApiHeader({
    name: 'Idempotency-Key',
    required: true,
    description: 'A unique key for this financial posting request.',
  })
  @RequirePermission({ action: 'post', resource: 'accounting' })
  command(
    @Param('operation') operation: string,
    @Body() dto: AccountingWriteDto,
    @CurrentUser() user: AuthenticatedUser,
    @Headers('idempotency-key') idempotencyKey?: string,
  ) {
    return this.service.write(operation, dto, user, idempotencyKey);
  }

  @Get('operations')
  @RequirePermission({ action: 'audit', resource: 'accounting' })
  operations(@Query() query: AccountingOperationQueryDto) {
    return this.service.listOperations(query);
  }

  @Get('operations/:id')
  @RequirePermission({ action: 'audit', resource: 'accounting' })
  operation(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.getOperation(id);
  }
}
