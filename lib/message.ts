import { addDays, amounts, heDate, money, qtyText, type Quote, type Settings } from './book.ts';
import { vatRate } from './vat.ts';

/** The number as WhatsApp wants it, country code first and digits only. Empty when it is not a full number. */
export function waNumber(phone: string): string {
  const digits = phone.replace(/\D/g, '').replace(/^00/, '');
  const full = /^0\d{8,9}$/.test(digits) ? `972${digits.slice(1)}` : digits;
  return /^[1-9]\d{9,14}$/.test(full) ? full : '';
}

const hello = (q: Quote, s: Settings) => `שלום${q.client && ` ${q.client}`}${s.business && `, כאן ${s.business}`}.`;
const which = (q: Quote) => `הצעת מחיר ${q.number}${q.title && ` עבור ${q.title}`}`;
const total = (q: Quote, today: string) => money(amounts(q, vatRate(q.sentOn ?? today)).total);

/** For a quote that got no answer. The user reads and sends it; the App never does. */
export function followUp(q: Quote, s: Settings, today: string): string {
  const holds = q.validUntil && q.validUntil >= today;
  return [
    hello(q, s),
    `רציתי לשאול מה חשבתם על ${which(q)}, בסך ${total(q, today)}.`,
    holds ? `ההצעה בתוקף עד ${heDate(q.validUntil!)}.` : '',
    'אשמח לענות על כל שאלה.',
  ].filter(Boolean).join('\n');
}

/** The quote itself as text, for whoever reads it on a phone. */
export function offer(q: Quote, s: Settings, today: string): string {
  return [
    hello(q, s),
    `${which(q)}, בסך ${total(q, today)}${q.vat ? ' כולל מע״מ' : ''}.`,
    ...q.lines.map((l) => `• ${l.name}${l.qty === 1000 ? '' : ` × ${qtyText(l.qty)}`}`),
    `בתוקף עד ${heDate(q.validUntil ?? addDays(today, q.validDays))}.`,
  ].join('\n');
}
