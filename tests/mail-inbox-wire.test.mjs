import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

test('account page shows mail using the mail inbox helper', () => {
  const hud = read('src/adventure-hud.ts');
  assert.ok(hud.includes("from './mail-inbox'"));
  assert.ok(hud.includes('unreadCount'));
  assert.ok(hud.includes('Mail'));
});
