/** Quotes, clients and the price list. Pure functions, amounts in agorot, dates as YYYY-MM-DD. */

/** `qty` is in thousandths, so 2.5 metres is 2500 and sums stay whole numbers. */
export type Line = { name: string; qty: number; agorot: number };
export type Status = 'draft' | 'sent' | 'won' | 'lost';

export type Quote = {
  id: string;
  number: number;
  status: Status;
  title: string;
  /** Copied from the client list, not linked to it: a sent quote keeps the details it was sent with. */
  client: string;
  phone: string;
  address: string;
  lines: Line[];
  discount: number;
  /** Whether VAT is added. The rate itself is in rules.json, by the day the quote was sent. */
  vat: boolean;
  note: string;
  created: string;
  validDays: number;
  sentOn: string | null;
  validUntil: string | null;
  /** Not before this day, even if it has waited long enough. */
  remindOn: string | null;
  decidedOn: string | null;
};
export type Client = { id: string; name: string; phone: string; address: string };
export type Item = { id: string; name: string; agorot: number };
export type Settings = {
  business: string;
  businessId: string;
  phone: string;
  vat: boolean;
  validDays: number;
  remindDays: number;
  note: string;
  lastBackup: string | null;
};
export type Book = { version: 1; settings: Settings; clients: Client[]; items: Item[]; quotes: Quote[] };

export const emptyBook = (): Book => ({
  version: 1,
  settings: { business: '', businessId: '', phone: '', vat: true, validDays: 30, remindDays: 7, note: '', lastBackup: null },
  clients: [], items: [], quotes: [],
});
export const isEmpty = (b: Book) => b.quotes.length + b.clients.length + b.items.length === 0;

/** The most the forms accept. The database checks the same limits. */
export const MAX = { agorot: 1_000_000_000, qty: 100_000_000, lines: 100, text: 200, note: 2000, days: 365, number: 99_999_999 };

const DAY = 86_400_000;
const utc = (d: string) => Date.parse(`${d}T00:00:00Z`);

export function isDate(d: unknown): d is string {
  if (typeof d !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(d)) return false;
  const t = utc(d);
  return !Number.isNaN(t) && new Date(t).toISOString().slice(0, 10) === d;
}
export const addDays = (d: string, days: number) => new Date(utc(d) + days * DAY).toISOString().slice(0, 10);
export const daysBetween = (from: string, to: string) => Math.round((utc(to) - utc(from)) / DAY);

/** Today where the user is, not in UTC. */
export function localToday(now = new Date()): string {
  const two = (n: number) => String(n).padStart(2, '0');
  return [now.getFullYear(), two(now.getMonth() + 1), two(now.getDate())].join('-');
}
export const heDate = (d: string) => d.split('-').reverse().map(Number).join('.');

/** "1,234.50" to agorot. Null for anything that is not an amount, or is above the limit. */
export function parseAmount(text: string): number | null {
  const s = text.replace(/[₪\s]/g, '');
  if (!/^(\d+|\d{1,3}(,\d{3})+)(\.\d{1,2})?$/.test(s)) return null;
  const agorot = Math.round(Number(s.replaceAll(',', '')) * 100);
  return agorot <= MAX.agorot ? agorot : null;
}

/** "2.5" to thousandths. */
export function parseQty(text: string): number | null {
  const s = text.replace(/[,\s]/g, '');
  if (!/^\d+(\.\d{1,3})?$/.test(s)) return null;
  const qty = Math.round(Number(s) * 1000);
  return qty > 0 && qty <= MAX.qty ? qty : null;
}

/** BigInt, because the largest quantity times the largest price is more than a number holds exactly. */
export const lineTotal = (l: Line) => Number((BigInt(l.qty) * BigInt(l.agorot) + 500n) / 1000n);

export function amounts(q: Pick<Quote, 'lines' | 'discount' | 'vat'>, rate: number) {
  const lines = q.lines.reduce((sum, l) => sum + lineTotal(l), 0);
  const net = Math.max(0, lines - q.discount);
  const vat = q.vat ? Math.round((net * rate) / 100) : 0;
  return { lines, discount: q.discount, net, vat, total: net + vat };
}

export const nextNumber = (b: Book) => b.quotes.reduce((top, q) => Math.max(top, q.number), 1000 * Number(b.quotes.length === 0)) + 1;

const shekels = new Intl.NumberFormat('he-IL', { style: 'currency', currency: 'ILS', minimumFractionDigits: 0, maximumFractionDigits: 2 });
const exact = new Intl.NumberFormat('he-IL', { style: 'currency', currency: 'ILS' });
/** Whole shekels without zeros after the point; with agorot, always two digits. */
export const money = (agorot: number) => (agorot % 100 === 0 ? shekels : exact).format(agorot / 100);
export const qtyText = (qty: number) => (qty / 1000).toLocaleString('en-US', { maximumFractionDigits: 3 });

type Obj = Record<string, unknown>;
const obj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);
const text = (v: unknown, max = MAX.text): v is string => typeof v === 'string' && v.length <= max;
const whole = (v: unknown, min: number, max: number): v is number => Number.isSafeInteger(v) && (v as number) >= min && (v as number) <= max;
const dateOrNull = (v: unknown) => v === null || isDate(v);
const id = (v: unknown) => text(v, 64) && v !== '';

const isLine = (v: unknown) => obj(v) && text(v.name) && whole(v.qty, 1, MAX.qty) && whole(v.agorot, 0, MAX.agorot);
const isClient = (v: unknown) => obj(v) && id(v.id) && text(v.name) && text(v.phone) && text(v.address);
const isItem = (v: unknown) => obj(v) && id(v.id) && text(v.name) && whole(v.agorot, 0, MAX.agorot);
const isQuote = (v: unknown) => obj(v) && id(v.id) && whole(v.number, 1, MAX.number)
  && ['draft', 'sent', 'won', 'lost'].includes(v.status as string)
  && text(v.title) && text(v.client) && text(v.phone) && text(v.address) && text(v.note, MAX.note)
  && Array.isArray(v.lines) && v.lines.length <= MAX.lines && v.lines.every(isLine)
  && whole(v.discount, 0, MAX.agorot) && typeof v.vat === 'boolean' && isDate(v.created) && whole(v.validDays, 1, MAX.days)
  && dateOrNull(v.sentOn) && dateOrNull(v.validUntil) && dateOrNull(v.remindOn) && dateOrNull(v.decidedOn)
  // A quote that waits has to say since when, and until when.
  && (v.status !== 'sent' || (v.sentOn !== null && v.validUntil !== null));
const isSettings = (v: unknown) => obj(v) && text(v.business) && text(v.businessId) && text(v.phone) && text(v.note, MAX.note)
  && typeof v.vat === 'boolean' && whole(v.validDays, 1, MAX.days) && whole(v.remindDays, 1, MAX.days) && dateOrNull(v.lastBackup);

const pick = <T,>(v: Obj, keys: readonly (keyof T & string)[]) => Object.fromEntries(keys.map((k) => [k, v[k]])) as T;
const QUOTE = ['id', 'number', 'status', 'title', 'client', 'phone', 'address', 'lines', 'discount', 'vat', 'note', 'created', 'validDays', 'sentOn', 'validUntil', 'remindOn', 'decidedOn'] as const;

/** Reads a backup, or null. All or nothing: a half-read file would hide missing quotes. */
export function parseBook(raw: string): Book | null {
  let d: unknown;
  try {
    d = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!obj(d) || d.version !== 1 || !isSettings(d.settings)) return null;
  const list = (v: unknown, ok: (x: unknown) => boolean): v is Obj[] =>
    Array.isArray(v) && v.every(ok) && new Set(v.map((x) => x.id)).size === v.length;
  if (!list(d.quotes, isQuote) || !list(d.clients, isClient) || !list(d.items, isItem)) return null;
  return {
    version: 1,
    settings: pick<Settings>(d.settings as Obj, ['business', 'businessId', 'phone', 'vat', 'validDays', 'remindDays', 'note', 'lastBackup']),
    clients: d.clients.map((c) => pick<Client>(c, ['id', 'name', 'phone', 'address'])),
    items: d.items.map((i) => pick<Item>(i, ['id', 'name', 'agorot'])),
    quotes: d.quotes.map((q) => ({ ...pick<Quote>(q, QUOTE), lines: (q.lines as Obj[]).map((l) => pick<Line>(l, ['name', 'qty', 'agorot'])) })),
  };
}
