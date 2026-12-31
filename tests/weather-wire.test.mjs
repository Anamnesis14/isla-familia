import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

test('account page shows weather using the weather cycle helper', () => {
  const hud = read('src/adventure-hud.ts');
  assert.ok(hud.includes("from './weather-cycle'"));
  assert.ok(hud.includes('weatherForDay'));
  assert.ok(hud.includes('affectsFishing'));
  assert.ok(hud.includes("row('Weather'"));
  assert.ok(hud.includes('fishing ×'));
});
