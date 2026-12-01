import { randomBytes, createHash } from 'node:crypto';
export const tokenPattern = /^[a-f0-9]{64}$/;
export const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');
export const newToken = () => randomBytes(32).toString('hex');
export function normalizeMobile(value?: string | null): string | null {
  const digits = (value ?? '').replace(/[۰-۹]/g, c => String(c.charCodeAt(0)-1776)).replace(/[٠-٩]/g,c=>String(c.charCodeAt(0)-1632)).replace(/[\s()-]/g,'');
  const local = digits.replace(/^(?:\+98|0098|98)(?=9\d{9}$)/,'0');
  return /^09\d{9}$/.test(local) ? local : null;
}
export function smsMessage(status: string, caseNumber: string, url?: string): string | null {
  switch(status) {
    case 'REGISTERED': return `مشتری گرامی، دستگاه شما با شماره پرونده ${caseNumber} ثبت شد و در فرایند تعمیر قرار گرفت.`;
    case 'READY_FOR_DELIVERY': return `مشتری گرامی، دستگاه شما با شماره پرونده ${caseNumber} آماده تحویل است.`;
    case 'DELIVERED': return `از اعتماد شما سپاسگزاریم. لطفاً نظر خود درباره تعمیر ${caseNumber} را ثبت کنید: ${url}`;
    default: return null;
  }
}
export function feedbackUrl(origin: string, token: string) {
  const url = new URL(origin);
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) throw new Error('Invalid FRONTEND_URL');
  return `${url.origin}/feedback/${token}`;
}
