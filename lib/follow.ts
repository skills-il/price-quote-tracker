import { addDays, daysBetween, type Quote } from './book.ts';

/** A quote is about to expire when this many days are left, or fewer. */
const ENDING = 3;

export type Reason = { why: 'quiet' | 'ending' | 'expired'; days: number };

export const send = (q: Quote, today: string): Quote =>
  ({ ...q, status: 'sent', sentOn: today, validUntil: addDays(today, q.validDays), remindOn: null, decidedOn: null });
export const decide = (q: Quote, status: 'won' | 'lost', today: string): Quote => ({ ...q, status, decidedOn: today });

/** After a message it rests for some days, but comes back on the last day it still holds. */
export function reminded(q: Quote, today: string, days: number): Quote {
  const next = addDays(today, days);
  const last = q.validUntil;
  return { ...q, remindOn: last && last > today && next > last ? last : next };
}

export const extend = (q: Quote, today: string, days: number): Quote =>
  reminded({ ...q, validUntil: addDays(today, q.validDays) }, today, days);

export const waited = (q: Quote, today: string) => Math.max(0, daysBetween(q.sentOn ?? today, today));

/** Why this quote needs a call today, or null when it can wait. */
export function toCall(q: Quote, today: string, remindDays: number): Reason | null {
  if (q.status !== 'sent' || !q.validUntil || (q.remindOn && today < q.remindOn)) return null;
  const left = daysBetween(today, q.validUntil);
  if (left < 0) return { why: 'expired', days: -left };
  if (left <= ENDING) return { why: 'ending', days: left };
  const days = waited(q, today);
  return days >= remindDays || q.remindOn ? { why: 'quiet', days } : null;
}

/** The first day a waiting quote will need a call: toCall() says why once it comes. */
export function nextCall(q: Quote, remindDays: number): string {
  if (q.remindOn) return q.remindOn;
  const [quiet, ending] = [addDays(q.sentOn!, remindDays), addDays(q.validUntil!, -ENDING)];
  const first = quiet < ending ? quiet : ending;
  return first < q.sentOn! ? q.sentOn! : first;
}

/** Sent and not answered, the longest wait first. */
export const waiting = (quotes: Quote[]) =>
  quotes.filter((q) => q.status === 'sent').sort((a, b) => a.sentOn!.localeCompare(b.sentOn!) || a.number - b.number);
