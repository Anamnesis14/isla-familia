import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

test('account page manages home storage using the home-storage helper', () => {
  const hud = read('src/adventure-hud.ts');
  assert.ok(hud.includes("from './home-storage'"));
  assert.ok(hud.includes('MAX_STACK'));
  assert.ok(hud.includes('Stack'));
  assert.ok(hud.includes('addItem'));
  assert.ok(hud.includes('takeItem'));
  assert.ok(hud.includes('countOf'));
  assert.ok(hud.includes('Home storage'));
});