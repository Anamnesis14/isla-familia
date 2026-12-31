import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

test('account page manages rest stops using the rest-stops helper', () => {
  const hud = read('src/adventure-hud.ts');
  assert.ok(hud.includes("from './rest-stops'"));
  assert.ok(hud.includes('MAX_STAMINA'));
  assert.ok(hud.includes('RestState'));
  assert.ok(hud.includes('rest'));
  assert.ok(hud.includes('wake'));
  assert.ok(hud.includes('canRun'));
  assert.ok(hud.includes('Rest stop'));
});