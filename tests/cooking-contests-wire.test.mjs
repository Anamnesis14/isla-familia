import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

test('account page shows cooking contests using the cooking-contests helper', () => {
  const hud = read('src/adventure-hud.ts');
  assert.ok(hud.includes("from './cooking-contests'"));
  assert.ok(hud.includes('Dish'));
  assert.ok(hud.includes('dishScore'));
  assert.ok(hud.includes('pickWinner'));
  assert.ok(hud.includes('prizeCoins'));
  assert.ok(hud.includes('Cooking contests'));
});
