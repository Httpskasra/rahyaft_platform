import { createHmac, randomInt, timingSafeEqual } from 'node:crypto';
export const POD_TTL = 7 * 86400000;
export const POD_COOLDOWN = 60000;
export const POD_WINDOW = 3600000;
export const POD_MAX_SENDS = 5;
export const POD_MAX_ATTEMPTS = 5;
export function normalizeCode(code?: string) {
  return (code ?? '').trim().replace(/[۰-۹]/g, c => String(c.charCodeAt(0)-1776)).replace(/[٠-٩]/g,c=>String(c.charCodeAt(0)-1632));
}
export const generateCode = () => String(randomInt(0, 1000000)).padStart(6, '0');
export function digestCode(secret: string, repairId: string, code: string) {
  if (!secret) throw new Error('REPAIR_POD_SECRET or JWT_SECRET is required');
  return createHmac('sha256', secret).update(JSON.stringify([repairId, code])).digest('hex');
}
export function matchesCode(secret: string, repairId: string, code: string, digest: string) {
  return /^\d{6}$/.test(code) && /^[a-f0-9]{64}$/.test(digest) && timingSafeEqual(Buffer.from(digestCode(secret, repairId, code),'hex'), Buffer.from(digest,'hex'));
}
export function sendPolicy(now: number, previous?: {sentAt: Date; windowStart: Date; sendCount: number} | null) {
  if (previous && now - previous.sentAt.getTime() < POD_COOLDOWN) return {error: 'برای ارسال مجدد ۶۰ ثانیه صبر کنید'} as const;
  const sameWindow = !!previous && now - previous.windowStart.getTime() < POD_WINDOW;
  if (sameWindow && previous!.sendCount >= POD_MAX_SENDS) return {error: 'سقف ارسال کد در یک ساعت پر شده است'} as const;
  return {windowStart: sameWindow ? previous!.windowStart : new Date(now), sendCount: sameWindow ? previous!.sendCount + 1 : 1} as const;
}
