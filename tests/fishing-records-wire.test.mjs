import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

test('account page shows fishing records using the fishing-records helper', () => {
  const hud = read('src/adventure-hud.ts');
  assert.ok(hud.includes("from './fishing-records'"));
  assert.ok(hud.includes('Catch'));
  assert.ok(hud.includes('recordCatch'));
  assert.ok(hud.includes('biggestCatch'));
  assert.ok(hud.includes('totalWeight'));
  assert.ok(hud.includes('Fishing records'));
});
