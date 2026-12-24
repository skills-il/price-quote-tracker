import assert from 'node:assert/strict';
import test from 'node:test';
import { quote } from './fixture.ts';
import { decide, extend, reminded, send, toCall, waiting } from './follow.ts';

const sent = (on: string, over = {}) => send(quote(over), on);
const TODAY = '2026-12-24';

test('sending sets the day and until when it holds', () => {
  const q = sent('2026-12-15');
  assert.deepEqual([q.status, q.sentOn, q.validUntil], ['sent', '2026-12-15', '2027-01-14']);
});

test('a quote asks for a call after the days in the settings, not before', () => {
  assert.equal(toCall(sent('2026-12-18'), TODAY, 7), null);
  assert.deepEqual(toCall(sent('2026-12-17'), TODAY, 7), { why: 'quiet', days: 7 });
});

test('a quote about to expire comes up, and one that expired stays until it is decided', () => {
  assert.deepEqual(toCall(sent('2026-12-22', { validDays: 5 }), TODAY, 7), { why: 'ending', days: 3 });
  assert.deepEqual(toCall(sent('2026-11-24'), TODAY, 7), { why: 'ending', days: 0 });
  assert.deepEqual(toCall(sent('2026-11-20'), TODAY, 7), { why: 'expired', days: 4 });
});

test('after a message it rests, and comes back before it expires', () => {
  const q = reminded(sent('2026-12-15'), TODAY, 7);
  assert.equal(q.remindOn, '2026-12-31');
  assert.equal(toCall(q, '2026-12-30', 7), null);
  assert.deepEqual(toCall(q, '2026-12-31', 7), { why: 'quiet', days: 16 });
  // Three days are left: it comes back on the last one, not after a week.
  assert.equal(reminded(sent('2026-11-27'), TODAY, 7).remindOn, '2026-12-27');
  // On its last day, or later, there is still a next time.
  assert.equal(reminded(sent('2026-11-24'), TODAY, 7).remindOn, '2026-12-31');
});

test('only sent quotes wait, and a decision ends it', () => {
  const won = decide(sent('2026-12-01'), 'won', TODAY);
  assert.deepEqual([won.status, won.decidedOn, toCall(won, TODAY, 7)], ['won', TODAY, null]);
  assert.equal(toCall(quote(), TODAY, 7), null);
  assert.equal(waiting([won, quote(), sent('2026-12-20')]).length, 1);
});

test('more time counts from today, and so does the next reminder', () => {
  const q = extend(reminded(sent('2026-11-27'), TODAY, 7), TODAY, 7);
  assert.deepEqual([q.validUntil, q.remindOn], ['2027-01-23', '2026-12-31']);
});
