import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkSetupCode } from './setup-code.ts';

test('only the exact code opens a new copy, spaces around it aside', () => {
  assert.equal(checkSetupCode(' blue-lemon-42 ', 'blue-lemon-42'), 'ok');
  for (const typed of ['', 'blue-lemon-4', 'BLUE-LEMON-42', null, 7, {}]) assert.equal(checkSetupCode(typed, 'blue-lemon-42'), 'wrong');
});

test('a copy with no code, or one that is easy to guess, stays closed', () => {
  for (const set of [undefined, '', '   ']) assert.equal(checkSetupCode('', set), 'not-set');
  assert.equal(checkSetupCode('1234', '1234'), 'too-short');
});
