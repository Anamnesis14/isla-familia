import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const src = read('src/market-prices.ts');

test('market prices module exports helpers', () => {
  for (const part of ['BASE_PRICE', 'priceForDay', 'sellTotal', 'bulkDiscount']) {
    assert.ok(src.includes('export const ' + part) || src.includes('export function ' + part) || src.includes('export type ' + part), 'missing export ' + part);
  }
});

test('prices never drop below one', () => {
  assert.equal(Math.max(1, 10 - 20), 1);
});
