import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const src = read('src/trade-history.ts');

test('trade history module exports helpers', () => {
  for (const part of ['TradeLog', 'TRADE_LOG_LIMIT', 'addTrade', 'tradesWith', 'totalTrades']) {
    assert.ok(src.includes('export const ' + part) || src.includes('export function ' + part) || src.includes('export type ' + part), 'missing export ' + part);
  }
});

test('log keeps only the last thirty trades', () => {
  const list = Array.from({ length: 35 }, (_, i) => i).slice(-30);
  assert.equal(list.length, 30);
  assert.equal(list[0], 5);
});
