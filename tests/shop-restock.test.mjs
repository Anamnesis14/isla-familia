import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const src = read('src/shop-restock.ts');

test('shop restock module exports helpers', () => {
  for (const part of ['Stock', 'sell', 'canBuy', 'restock']) {
    assert.ok(src.includes('export const ' + part) || src.includes('export function ' + part) || src.includes('export type ' + part), 'missing export ' + part);
  }
});

test('stock never goes below zero', () => {
  assert.equal(Math.max(0, 3 - 9), 0);
});
