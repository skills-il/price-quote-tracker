import assert from 'node:assert/strict';
import test from 'node:test';
import { quote } from './fixture.ts';
import { emptyBook, type Book } from './book.ts';
import { changesBetween } from './sync.ts';

const book = (over: Partial<Book> = {}): Book => ({ ...emptyBook(), ...over });

test('nothing changed: nothing to send, whatever the order', () => {
  const [a, b] = [quote({ id: 'a' }), quote({ id: 'b' })];
  assert.equal(changesBetween(book({ quotes: [a, b] }), book({ quotes: [structuredClone(b), structuredClone(a)] })), null);
});

test('only what was added, edited or removed is sent', () => {
  const c = changesBetween(
    book({ quotes: [quote({ id: 'a' }), quote({ id: 'b' }), quote({ id: 'c' })] }),
    book({ quotes: [quote({ id: 'a' }), quote({ id: 'b', lines: [] }), quote({ id: 'd' })], items: [{ id: 'i', name: 'x', agorot: 1 }] }));
  assert.deepEqual(c?.quotes.upsert.map((q) => q.id), ['b', 'd']);
  assert.deepEqual(c?.quotes.remove, ['c']);
  assert.deepEqual(c?.items.upsert.map((q) => q.id), ['i']);
  assert.deepEqual(c?.settings, {});
});

test('only the setting that changed is sent, so a tab that is behind undoes nothing', () => {
  const before = book();
  const c = changesBetween(before, { ...before, settings: { ...before.settings, remindDays: 5 } });
  assert.deepEqual(c?.settings, { remindDays: 5 });
});
