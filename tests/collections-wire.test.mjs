import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

test('account page shows collection progress using the collections helper', () => {
  const hud = read('src/adventure-hud.ts');
  assert.ok(hud.includes("from './collections'"));
  assert.ok(hud.includes('groupProgress'));
  assert.ok(hud.includes('foundInGroup'));
  assert.ok(hud.includes('Collections'));
});
