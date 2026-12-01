import { Body, Controller, Get, Header, Param, Post, Query, Req } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { IsInt, IsOptional, IsString, IsUUID, Max, MaxLength, Min, ValidateIf } from 'class-validator';
import { Type } from 'class-transformer';
import { Public } from '../../common/decorators/public.decorator';
import { RequirePermission } from '../../common/decorators/require-permission.decorator';
import { RepairFeedbackService } from './feedback.service';
class SubmitFeedbackDto {
  @IsInt() @Min(1) @Max(5) rating!: number;
  @ValidateIf((_o, value) => value !== undefined) @IsString() @MaxLength(2000) comment?: string;
}
class FeedbackQuery {
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100000) page?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(5) rating?: number;
  @IsOptional() @IsUUID() customerId?: string;
}
@ApiTags('Repair feedback')
@Controller('repair-feedback')
export class RepairFeedbackController {
  constructor(private readonly feedback: RepairFeedbackService) {}
  @Get() @RequirePermission({action: 'read', resource: 'repairs'})
  list(@Req() req: {user: {id: string}; matchedPermission?: {scope: string}}, @Query() query: FeedbackQuery) {
    return this.feedback.list(req.user.id, req.matchedPermission?.scope === 'SELF', query.page ?? 1, query.rating, query.customerId);
  }
  @Public() @Get('public/:token') @Header('Cache-Control', 'no-store') @Throttle({default: {limit: 30, ttl: 60000}})
  getPublic(@Param('token') token: string) { return this.feedback.getPublic(token); }
  @Public() @Post('public/:token') @Header('Cache-Control', 'no-store') @Throttle({default: {limit: 10, ttl: 60000}})
  submit(@Param('token') token: string, @Body() dto: SubmitFeedbackDto) { return this.feedback.submit(token, dto.rating, dto.comment); }
}
