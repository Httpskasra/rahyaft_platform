import { BadRequestException, ServiceUnavailableException } from '@nestjs/common';
import type { Prisma } from '../../generated/prisma/client';
import { normalizeMobile, smsMessage } from '../feedback/feedback-core';
import { digestCode, generateCode, matchesCode, normalizeCode, POD_MAX_ATTEMPTS, POD_TTL, sendPolicy } from './pod-core';

type PodRow = { digest: string | null; mobile: string; expiresAt: Date; sentAt: Date; attempts: number; windowStart: Date; sendCount: number; verifiedAt: Date | null };
const secret = () => {
  const value = process.env.REPAIR_POD_SECRET || process.env.JWT_SECRET;
  if (!value) throw new ServiceUnavailableException('تنظیمات امنیتی کد تحویل موجود نیست');
  return value;
};
// Callers lock the parent RepairCase row first, serializing issue, verify and resend.
async function readPod(tx: Prisma.TransactionClient, id: string) {
  const [row] = await tx.$queryRaw<PodRow[]>`SELECT * FROM "RepairDeliveryPod" WHERE "repairCaseId" = ${id} FOR UPDATE`;
  return row;
}
export async function issuePod(tx: Prisma.TransactionClient, repair: {id: string; customerId: string; caseNumber: string}, resend: boolean) {
  const old = await readPod(tx, repair.id);
  if (old?.verifiedAt) throw new BadRequestException('تحویل قبلاً تایید شده است');
  const customer = await tx.customer.findUnique({where: {id: repair.customerId}, select: {mobile: true, phone: true}});
  const mobile = normalizeMobile(customer?.mobile) ?? normalizeMobile(customer?.phone);
  if (!mobile) throw new BadRequestException('شماره موبایل معتبر مشتری را ثبت کنید');
  const now = new Date();
  const policy = sendPolicy(now.getTime(), old);
  if ('error' in policy) throw new BadRequestException(policy.error);
  const key = secret();
  let code = generateCode();
  let digest = digestCode(key, repair.id, code);
  while (old?.digest === digest) { code = generateCode(); digest = digestCode(key, repair.id, code); }
  const expires = new Date(now.getTime()+POD_TTL);
  await tx.$executeRaw`INSERT INTO "RepairDeliveryPod" ("repairCaseId","digest","mobile","expiresAt","sentAt","attempts","windowStart","sendCount") VALUES (${repair.id},${digest},${mobile},${expires},${now},0,${policy.windowStart},${policy.sendCount}) ON CONFLICT ("repairCaseId") DO UPDATE SET "digest"=EXCLUDED."digest", "mobile"=EXCLUDED."mobile", "expiresAt"=EXCLUDED."expiresAt", "sentAt"=EXCLUDED."sentAt", "attempts"=0, "windowStart"=EXCLUDED."windowStart", "sendCount"=EXCLUDED."sendCount"`;
  return {mobile, caseNumber: repair.caseNumber, message: `${resend ? `ارسال مجدد کد تحویل پرونده ${repair.caseNumber}` : smsMessage('READY_FOR_DELIVERY', repair.caseNumber)}. کد تحویل: ${code} (اعتبار ۷ روز). فقط هنگام دریافت دستگاه اعلام کنید.`};
}
// Return failures instead of throwing so failed-attempt increments commit.
export async function verifyPod(tx: Prisma.TransactionClient, repairId: string, input: string | undefined, actorId: string): Promise<string | null> {
  const code = normalizeCode(input);
  if (!/^\d{6}$/.test(code)) return 'کد شش رقمی تحویل را وارد کنید';
  const row = await readPod(tx, repairId);
  if (!row || !row.digest || row.verifiedAt || row.expiresAt <= new Date()) return 'کد تحویل معتبر نیست؛ ارسال مجدد را انتخاب کنید';
  if (row.attempts >= POD_MAX_ATTEMPTS) return 'تعداد تلاش بیش از حد مجاز است؛ کد جدید درخواست کنید';
  if (!matchesCode(secret(), repairId, code, row.digest)) {
    await tx.$executeRaw`UPDATE "RepairDeliveryPod" SET "attempts"="attempts"+1 WHERE "repairCaseId"=${repairId}`;
    return 'کد تحویل اشتباه است';
  }
  await tx.$executeRaw`UPDATE "RepairDeliveryPod" SET "digest"=NULL, "verifiedAt"=CURRENT_TIMESTAMP, "verifiedById"=${actorId} WHERE "repairCaseId"=${repairId}`;
  return null;
}
