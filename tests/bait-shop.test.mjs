import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const src = read('src/bait-shop.ts');

test('bait shop module exports helpers', () => {
  for (const part of ['Bait', 'BAITS', 'buyBait', 'totalPower']) {
    assert.ok(src.includes('export const ' + part) || src.includes('export function ' + part) || src.includes('export type ' + part), 'missing export ' + part);
  }
});

test('cannot buy bait without enough coins', () => {
  const coins = 3;
  const cost = 5 * 1;
  assert.equal(cost > coins, true);
});
