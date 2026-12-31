import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

test('account page shows feedback using the feedback helper', () => {
  const hud = read('src/adventure-hud.ts');
  assert.ok(hud.includes("from './feedback'"));
  assert.ok(hud.includes('cleanText'));
  assert.ok(hud.includes('makeReport'));
  assert.ok(hud.includes('setStatus'));
  assert.ok(hud.includes('openCount'));
  assert.ok(hud.includes('Feedback'));
});
