import { BadRequestException, ConflictException, GoneException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { Prisma } from '../../generated/prisma/client';
import { EventsService } from '../../events/events.service';
import { feedbackUrl, hashToken, newToken, normalizeMobile, smsMessage, tokenPattern } from './feedback-core';

type SmsJob = { mobile: string | null; message: string; caseNumber: string };
type Invitation = { repairCaseId: string; expiresAt: Date; submittedAt: Date | null };
@Injectable()
export class RepairFeedbackService {
  private readonly logger = new Logger('RepairSmsMock');
  constructor(private readonly prisma: PrismaService, private readonly events: EventsService) {}

  // Called inside the repair transaction; no external side effects before commit.
  async prepare(tx: Prisma.TransactionClient, repair: {id: string; customerId: string; caseNumber: string}, status: string): Promise<SmsJob | null> {
    if (!['REGISTERED', 'READY_FOR_DELIVERY', 'DELIVERED'].includes(status)) return null;
    let url: string | undefined;
    if (status === 'DELIVERED') {
      const token = newToken();
      const expiresAt = new Date(Date.now() + 30 * 86400000);
      url = feedbackUrl(process.env.FRONTEND_URL ?? 'http://localhost:3001', token);
      const inserted = await tx.$executeRaw`INSERT INTO "RepairFeedback" ("repairCaseId", "tokenHash", "expiresAt") VALUES (${repair.id}, ${hashToken(token)}, ${expiresAt}) ON CONFLICT ("repairCaseId") DO NOTHING`;
      if (!inserted) return null;
    }
    const customer = await tx.customer.findUnique({ where: {id: repair.customerId}, select: {mobile: true, phone: true} });
    return { mobile: normalizeMobile(customer?.mobile) ?? normalizeMobile(customer?.phone), message: smsMessage(status, repair.caseNumber, url)!, caseNumber: repair.caseNumber };
  }
  // Replace this adapter when a real SMS provider is configured.
  log(job: SmsJob | null) {
    if (!job) return;
    if (!job.mobile) { this.logger.warn(`SMS skipped: no valid mobile; repair=${job.caseNumber}`); return; }
    this.logger.log(JSON.stringify({ mode: 'MOCK_SMS', to: job.mobile, message: job.message }));
  }
  private async invitation(token: string, tx: Prisma.TransactionClient = this.prisma): Promise<Invitation> {
    if (!tokenPattern.test(token)) throw new NotFoundException('لینک معتبر نیست');
    const [row] = await tx.$queryRaw<Invitation[]>`SELECT "repairCaseId", "expiresAt", "submittedAt" FROM "RepairFeedback" WHERE "tokenHash" = ${hashToken(token)}`;
    if (!row) throw new NotFoundException('لینک معتبر نیست');
    if (row.submittedAt) throw new ConflictException('نظر قبلاً ثبت شده است');
    if (row.expiresAt <= new Date()) throw new GoneException('مهلت ثبت نظر تمام شده است');
    return row;
  }
  async getPublic(token: string) {
    await this.invitation(token);
    return { available: true }; // no customer or repair identifiers exposed
  }
  async submit(token: string, rating: number, comment?: string) {
    if (!Number.isInteger(rating) || rating < 1 || rating > 5 || (comment !== undefined && (typeof comment !== 'string' || comment.length > 2000))) throw new BadRequestException('امتیاز یا متن نامعتبر است');
    const body = comment?.trim() || null;
    const result = await this.prisma.$transaction(async tx => {
      const invitation = await this.invitation(token, tx);
      const changed = await tx.$executeRaw`UPDATE "RepairFeedback" SET "rating" = ${rating}, "comment" = ${body}, "submittedAt" = CURRENT_TIMESTAMP WHERE "repairCaseId" = ${invitation.repairCaseId} AND "submittedAt" IS NULL AND "expiresAt" > CURRENT_TIMESTAMP`;
      if (!changed) throw new ConflictException('لینک دیگر قابل استفاده نیست');
      const repair = await tx.repairCase.findUniqueOrThrow({where: {id: invitation.repairCaseId}});
      const activity = await tx.customerActivity.create({data: {customerId: repair.customerId, relatedRepairId: repair.id, type: 'NOTE', title: `بازخورد تعمیر ${repair.caseNumber} — ${rating} از ۵`, body}});
      return {customerId: repair.customerId, activityId: activity.id};
    });
    void this.events.publishCustomerEvent('customer.activity.created', {customerId: result.customerId, metadata: {activityId: result.activityId}}).catch(() => this.logger.warn('Feedback saved; CRM event publish failed'));
    return { submitted: true };
  }
  async list(userId: string, self: boolean, page: number, rating?: number, customerId?: string) {
    const filter = Prisma.sql`f."submittedAt" IS NOT NULL ${self ? Prisma.sql`AND r."technicianId" = ${userId}` : Prisma.empty} ${rating ? Prisma.sql`AND f."rating" = ${rating}` : Prisma.empty} ${customerId ? Prisma.sql`AND r."customerId" = ${customerId}` : Prisma.empty}`;
    const [items, counts] = await this.prisma.$transaction([
      this.prisma.$queryRaw`SELECT f."rating", f."comment", f."submittedAt", r."id" AS "repairId", r."caseNumber", r."deviceTitle", r."customerId", COALESCE(NULLIF(c."organizationName", ''), NULLIF(concat_ws(' ', c."firstName", c."lastName"), ''), 'نامشخص') AS "customerName" FROM "RepairFeedback" f JOIN "RepairCase" r ON r."id"=f."repairCaseId" JOIN "Customer" c ON c."id"=r."customerId" WHERE ${filter} ORDER BY f."submittedAt" DESC, f."repairCaseId" LIMIT 20 OFFSET ${(page-1)*20}`,
      this.prisma.$queryRaw<{total: number}[]>`SELECT count(*)::int AS total FROM "RepairFeedback" f JOIN "RepairCase" r ON r."id"=f."repairCaseId" WHERE ${filter}`,
    ]);
    return {items, total: counts[0]?.total ?? 0, page, pageSize: 20};
  }
}
