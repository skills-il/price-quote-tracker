import assert from 'node:assert/strict';
import test from 'node:test';
import { pdfOf } from './pdf.ts';

test('the file points at each of its parts, and holds every page', () => {
  const page = { jpeg: new Uint8Array([0xff, 0xd8, 1, 2, 3, 0xff, 0xd9]), width: 100, height: 141 };
  const bytes = pdfOf([page, page], 'הצעת מחיר 5');
  const text = Buffer.from(bytes).toString('latin1');
  assert.ok(text.startsWith('%PDF-1.4') && text.trimEnd().endsWith('%%EOF'));
  assert.equal(text.match(/\/Type \/Page\b(?!s)/g)?.length, 2);
  const start = Number(/startxref\n(\d+)/.exec(text)![1]);
  assert.equal(text.slice(start, start + 4), 'xref');
  const offsets = [...text.slice(start).matchAll(/^(\d{10}) 00000 n/gm)].map((m) => Number(m[1]));
  offsets.forEach((at, i) => assert.ok(text.slice(at).startsWith(`${i + 1} 0 obj`), `object ${i + 1}`));
});
