import { createHash, timingSafeEqual } from 'node:crypto';

export const MIN_CODE = 8;
export type CodeResult = 'ok' | 'wrong' | 'not-set' | 'too-short';

const digest = (text: string) => createHash('sha256').update(text).digest();

/**
 * A new copy is open to whoever finds its address first. The owner chose this code in Vercel, so
 * asking for it means only they can create the first account. Without a code nobody can.
 */
export function checkSetupCode(typed: unknown, setting: string | undefined): CodeResult {
  const code = setting?.trim();
  if (!code) return 'not-set';
  if (code.length < MIN_CODE) return 'too-short';
  return typeof typed === 'string' && typed.length <= 200 && timingSafeEqual(digest(typed.trim()), digest(code)) ? 'ok' : 'wrong';
}
