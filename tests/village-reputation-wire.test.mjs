import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

test('account page shows village reputation using the village-reputation helper', () => {
  const hud = read('src/adventure-hud.ts');
  assert.ok(hud.includes("from './village-reputation'"));
  assert.ok(hud.includes('Rep'));
  assert.ok(hud.includes('addRep'));
  assert.ok(hud.includes('repFor'));
  assert.ok(hud.includes('isTrusted'));
  assert.ok(hud.includes('Village reputation'));
});