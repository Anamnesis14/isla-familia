import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

test('account page shows photo spots using the photo-spots helper', () => {
  const hud = read('src/adventure-hud.ts');
  assert.ok(hud.includes("from './photo-spots'"));
  assert.ok(hud.includes('takePhoto'));
  assert.ok(hud.includes('hasPhoto'));
  assert.ok(hud.includes('photoCount'));
  assert.ok(hud.includes('Photo spots'));
});
