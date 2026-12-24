import type { Book, Client, Item, Quote, Settings } from './book.ts';

type Rows<T> = { upsert: T[]; remove: string[] };
/** What the database function save_book() takes. */
export type Changes = {
  /** First delete everything this person has, also what this device never saw. */
  replace?: true;
  /** Only the settings that changed. */
  settings: Partial<Settings>;
  quotes: Rows<Quote>;
  clients: Rows<Client>;
  items: Rows<Item>;
};

/** Equal in content. The database returns the keys of an object in its own order. */
function same(a: unknown, b: unknown): boolean {
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) return a === b;
  const [x, y] = [a as Record<string, unknown>, b as Record<string, unknown>];
  const keys = Object.keys(x);
  return keys.length === Object.keys(y).length && keys.every((k) => same(x[k], y[k]));
}

function rows<T extends { id: string }>(before: T[], after: T[]): Rows<T> {
  const old = new Map(before.map((r) => [r.id, r]));
  const kept = new Set(after.map((r) => r.id));
  return { upsert: after.filter((r) => !same(old.get(r.id), r)), remove: before.filter((r) => !kept.has(r.id)).map((r) => r.id) };
}

/**
 * What to send so that the database, last seen as `before`, holds `after`. Null when they match.
 * Sending only the difference is what lets a phone and a computer both add on the same day.
 */
export function changesBetween(before: Book, after: Book): Changes | null {
  const settings = Object.fromEntries(Object.entries(after.settings).filter(([k, v]) => before.settings[k as keyof Settings] !== v)) as Partial<Settings>;
  const c: Changes = { settings, quotes: rows(before.quotes, after.quotes), clients: rows(before.clients, after.clients), items: rows(before.items, after.items) };
  const nothing = Object.keys(settings).length === 0 && [c.quotes, c.clients, c.items].every((r) => r.upsert.length + r.remove.length === 0);
  return nothing ? null : c;
}

/** Makes the database hold exactly this. For restoring a backup and for deleting everything. */
export const replaceWith = (b: Book): Changes => ({
  replace: true, settings: b.settings,
  quotes: { upsert: b.quotes, remove: [] }, clients: { upsert: b.clients, remove: [] }, items: { upsert: b.items, remove: [] },
});
