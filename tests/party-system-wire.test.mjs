import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

test('account page manages parties using the party-system helper', () => {
  const hud = read('src/adventure-hud.ts');
  assert.ok(hud.includes("from './party-system'"));
  assert.ok(hud.includes('createParty'));
  assert.ok(hud.includes('invite'));
  assert.ok(hud.includes('leave'));
  assert.ok(hud.includes('MAX_PARTY'));
  assert.ok(hud.includes('Party'));
});