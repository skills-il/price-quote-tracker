import type { Quote } from './book.ts';

/** A quote for the tests. */
export const quote = (over: Partial<Quote> = {}): Quote => ({
  id: 'a', number: 1, status: 'draft', title: '', client: 'רונית', phone: '', address: '', lines: [{ name: 'ארון', qty: 1000, agorot: 1_560_000 }],
  discount: 0, vat: true, note: '', created: '2026-12-15', validDays: 30, sentOn: null, validUntil: null, remindOn: null, decidedOn: null, ...over,
});
