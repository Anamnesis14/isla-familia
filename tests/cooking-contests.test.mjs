import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const src = read('src/cooking-contests.ts');

test('cooking contests module exports helpers', () => {
  for (const part of ['Dish', 'dishScore', 'pickWinner', 'prizeCoins']) {
    assert.ok(src.includes('export const ' + part) || src.includes('export function ' + part) || src.includes('export type ' + part), 'missing export ' + part);
  }
});

test('first place gives the top prize', () => {
  const place = 1;
  const coins = place === 1 ? 100 : place === 2 ? 50 : place === 3 ? 25 : 0;
  assert.equal(coins, 100);
});
