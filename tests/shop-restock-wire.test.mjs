import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

test('account page manages shop restock using the shop-restock helper', () => {
  const hud = read('src/adventure-hud.ts');
  assert.ok(hud.includes("from './shop-restock'"));
  assert.ok(hud.includes('Stock'));
  assert.ok(hud.includes('sell'));
  assert.ok(hud.includes('canBuy'));
  assert.ok(hud.includes('restock'));
  assert.ok(hud.includes('Shop restock'));
});