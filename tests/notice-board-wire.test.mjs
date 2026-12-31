import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

test('account page manages notices using the notice-board helper', () => {
  const hud = read('src/adventure-hud.ts');
  assert.ok(hud.includes("from './notice-board'"));
  assert.ok(hud.includes('post'));
  assert.ok(hud.includes('removePost'));
  assert.ok(hud.includes('sortedBoard'));
  assert.ok(hud.includes('Notice board'));
});