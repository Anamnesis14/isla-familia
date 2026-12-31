import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

test('account page shows festival scores using the festival-scores helper', () => {
  const hud = read('src/adventure-hud.ts');
  assert.ok(hud.includes("from './festival-scores'"));
  assert.ok(hud.includes('Score'));
  assert.ok(hud.includes('recordScore'));
  assert.ok(hud.includes('bestFor'));
  assert.ok(hud.includes('topFor'));
  assert.ok(hud.includes('Festival scores'));
});
