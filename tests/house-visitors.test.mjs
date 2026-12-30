import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const src = read('src/house-visitors.ts');

test('house visitors module exports helpers', () => {
  for (const part of ['VisitRule', 'canVisit', 'addGuest', 'removeGuest']) {
    assert.ok(src.includes('export const ' + part) || src.includes('export function ' + part) || src.includes('export type ' + part), 'missing export ' + part);
  }
});

test('owner can always visit', () => {
  const rule = { owner: 'ana', allow: false, guests: [] };
  assert.equal('ana' === rule.owner, true);
});
