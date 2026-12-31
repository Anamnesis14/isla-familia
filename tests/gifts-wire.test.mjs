import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

test('account page sends gifts using the gifts helper', () => {
  const hud = read('src/adventure-hud.ts');
  assert.ok(hud.includes("from './gifts'"));
  assert.ok(hud.includes('canGift'));
  assert.ok(hud.includes('sendGift'));
  assert.ok(hud.includes('DAILY_GIFT_LIMIT'));
  assert.ok(hud.includes('Gifts'));
});
