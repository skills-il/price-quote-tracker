import assert from 'node:assert/strict';
import test from 'node:test';
import { place, spanOf } from './track.ts';

const mark = (id: string, days: number, first = false, weight = 1) => ({ id, days, first, weight });

test('the tape is as long as the quotes hold, and grows for one that waited longer', () => {
  assert.equal(spanOf([2, 9], 30), 30);
  assert.equal(spanOf([2, 41], 30), 45);
  assert.equal(spanOf([400], 30), 60);
  assert.equal(spanOf([], 7), 10);
});

test('a mark sits where its days reached, and past the end it stays at the end', () => {
  const at = place([mark('a', 15), mark('b', 90)], 60);
  assert.deepEqual(at.map((m) => m.at), [25, 100]);
});

test('names never cover each other, and what has no room keeps its line', () => {
  const at = place(Array.from({ length: 12 }, (_, i) => mark(`q${i}`, 5 + (i % 2), i === 11)), 30);
  const named = at.filter((m) => m.row !== null);
  assert.equal(at.length, 12);
  assert.ok(named.length >= 2 && named.length < 12);
  // The one to call is named before the others.
  assert.notEqual(at.find((m) => m.id === 'q11')!.row, null);
  for (const a of named) for (const b of named) if (a.id < b.id && a.row === b.row) assert.ok(a.from >= b.to || b.from >= a.to, `${a.id} ${b.id}`);
});

test('a line never runs through another name', () => {
  const at = place([mark('a', 2), mark('b', 3), mark('c', 5), mark('d', 6), mark('e', 9, true)], 30);
  for (const tall of at) for (const low of at) {
    if (tall === low || tall.row === null || low.row === null || low.row >= tall.row) continue;
    assert.ok(tall.at <= low.from || tall.at >= low.to, `${tall.id} through ${low.id}`);
  }
});
