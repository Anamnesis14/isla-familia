import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

test('account page shows market prices using the market-prices helper', () => {
  const hud = read('src/adventure-hud.ts');
  assert.ok(hud.includes("from './market-prices'"));
  assert.ok(hud.includes('BASE_PRICE'));
  assert.ok(hud.includes('priceForDay'));
  assert.ok(hud.includes('sellTotal'));
  assert.ok(hud.includes('bulkDiscount'));
  assert.ok(hud.includes('Market prices'));
});