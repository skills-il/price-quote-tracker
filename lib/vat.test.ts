import assert from 'node:assert/strict';
import { test } from 'node:test';
import { vatRate, vatSource } from './vat.ts';

test('the rate is the one of that day', () => {
  assert.equal(vatRate('2024-12-31'), 17);
  assert.equal(vatRate('2025-01-01'), 18);
  assert.match(vatSource('2026-06-01'), /^https:/);
});

test('a day before the first known rate does not break the page', () => {
  assert.equal(vatRate('2010-01-01'), 17);
});
