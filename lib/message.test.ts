import assert from 'node:assert/strict';
import test from 'node:test';
import { quote } from './fixture.ts';
import { emptyBook } from './book.ts';
import { send } from './follow.ts';
import { followUp, offer, waNumber } from './message.ts';

const settings = { ...emptyBook().settings, business: 'נגרות אלון' };

test('an Israeli number becomes the form WhatsApp needs', () => {
  for (const same of ['050-123-4567', '0501234567', '+972 50 123 4567', '972501234567', '00972501234567']) assert.equal(waNumber(same), '972501234567', same);
  assert.equal(waNumber('+1 (212) 555-0100'), '12125550100');
  for (const none of ['', '123', 'אין', '*2700']) assert.equal(waNumber(none), '', none);
});

test('the message names the quote, the sum and the last day', () => {
  const text = followUp(send(quote({ number: 1047, title: 'ארון קיר' }), '2026-12-15'), settings, '2026-12-24');
  for (const part of ['רונית', 'נגרות אלון', '1047', 'ארון קיר', '18,408', '14.1.2027']) assert.ok(text.includes(part), part);
});

test('an expired quote is not described as still holding, and no part is left empty', () => {
  const text = followUp(send(quote(), '2026-10-01'), emptyBook().settings, '2026-12-24');
  assert.ok(!text.includes('בתוקף עד'));
  assert.ok(!/undefined|null| {2}| ,/.test(text), text);
});

test('the first message lists what is offered', () => {
  const text = offer(quote({ number: 5, lines: [{ name: 'דלת', qty: 2000, agorot: 100000 }] }), settings, '2026-12-24');
  for (const part of ['דלת', '2,360', 'כולל מע״מ', '23.1.2027']) assert.ok(text.includes(part), part);
  assert.ok(!offer(quote({ vat: false }), settings, '2026-12-24').includes('מע״מ'));
});
