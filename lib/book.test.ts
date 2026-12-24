import assert from 'node:assert/strict';
import test from 'node:test';
import { addDays, amounts, emptyBook, lineTotal, nextNumber, parseAmount, parseBook, parseQty, type Book, type Quote } from './book.ts';
import { quote } from './fixture.ts';

const book = (...quotes: Quote[]): Book => ({ ...emptyBook(), quotes });

test('amounts and quantities are read the way people write them', () => {
  assert.equal(parseAmount('1,234.50'), 123450);
  assert.equal(parseAmount('₪ 80'), 8000);
  assert.equal(parseAmount('0'), 0);
  for (const bad of ['', 'אלף', '-5', '1.234', '12,34', '99999999999']) assert.equal(parseAmount(bad), null, bad);
  assert.equal(parseQty('2.5'), 2500);
  assert.equal(parseQty('1'), 1000);
  for (const bad of ['', '0', '-1', '1.2345', '9999999']) assert.equal(parseQty(bad), null, bad);
});

test('a line is quantity times price, rounded to the agora', () => {
  assert.equal(lineTotal({ name: '', qty: 2500, agorot: 12050 }), 30125);
  assert.equal(lineTotal({ name: '', qty: 333, agorot: 100 }), 33);
  // The largest line the form accepts is still exact.
  assert.equal(lineTotal({ name: '', qty: 100_000_000, agorot: 1_000_000_000 }), 100_000_000_000_000);
});

test('VAT is added after the discount, at the rate given', () => {
  assert.deepEqual(amounts(quote(), 18), { lines: 1_560_000, discount: 0, net: 1_560_000, vat: 280_800, total: 1_840_800 });
  assert.deepEqual(amounts(quote({ discount: 60_000 }), 18), { lines: 1_560_000, discount: 60_000, net: 1_500_000, vat: 270_000, total: 1_770_000 });
  assert.equal(amounts(quote({ vat: false }), 18).total, 1_560_000);
  // A discount larger than the quote never makes a negative total.
  assert.equal(amounts(quote({ discount: 9_000_000 }), 18).total, 0);
});

test('dates move over months and years', () => {
  assert.equal(addDays('2026-12-15', 30), '2027-01-14');
  assert.equal(addDays('2028-02-28', 1), '2028-02-29');
});

test('the next number follows the highest one', () => {
  assert.equal(nextNumber(book()), 1001);
  assert.equal(nextNumber(book(quote({ number: 12 }), quote({ id: 'b', number: 7 }))), 13);
});

test('a backup comes back the same, and a broken one is refused whole', () => {
  const b: Book = { ...book(quote({ status: 'sent', sentOn: '2026-12-15', validUntil: '2027-01-14' })), clients: [{ id: 'c', name: 'רונית', phone: '050-1234567', address: '' }], items: [{ id: 'i', name: 'שעה', agorot: 25000 }] };
  assert.deepEqual(parseBook(JSON.stringify(b)), b);
  const broken: Array<(x: any) => void> = [
    (x) => { x.version = 2; }, (x) => { x.quotes[0].lines[0].qty = 1.5; }, (x) => { x.quotes[0].status = 'maybe'; },
    (x) => { x.quotes[0].sentOn = null; }, (x) => { x.quotes[0].sentOn = '2026-02-31'; }, (x) => { x.quotes.push(x.quotes[0]); },
    (x) => { delete x.settings.vat; }, (x) => { x.clients[0].name = 5; }, (x) => { x.items[0].agorot = -1; }, (x) => { x.quotes[0].number = 0; },
  ];
  for (const damage of broken) {
    const copy = structuredClone(b);
    damage(copy);
    assert.equal(parseBook(JSON.stringify(copy)), null, String(damage));
  }
  assert.equal(parseBook('{'), null);
});
