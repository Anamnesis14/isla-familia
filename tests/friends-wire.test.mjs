import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

test('account page manages friends using the friends helper', () => {
  const hud = read('src/adventure-hud.ts');
  assert.ok(hud.includes("from './friends'"));
  assert.ok(hud.includes('addFriend'));
  assert.ok(hud.includes('removeFriend'));
  assert.ok(hud.includes('MAX_FRIENDS'));
  assert.ok(hud.includes('e.friends'));
  assert.ok(hud.includes('e.setFriend'));
  assert.ok(hud.includes('Friends'));
});
