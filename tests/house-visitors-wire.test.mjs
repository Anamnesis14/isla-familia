import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

test('account page manages house visitors using the house-visitors helper', () => {
  const hud = read('src/adventure-hud.ts');
  assert.ok(hud.includes("from './house-visitors'"));
  assert.ok(hud.includes('canVisit'));
  assert.ok(hud.includes('addGuest'));
  assert.ok(hud.includes('removeGuest'));
  assert.ok(hud.includes('House visitors'));
});
