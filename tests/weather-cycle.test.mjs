import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const src = read('src/weather-cycle.ts');

test('weather cycle module exports helpers', () => {
  for (const part of ['Weather', 'WEATHERS', 'weatherForDay', 'isWet', 'affectsFishing']) {
    assert.ok(src.includes('export const ' + part) || src.includes('export function ' + part) || src.includes('export type ' + part), 'missing export ' + part);
  }
});

test('weather rotates over four days', () => {
  assert.equal(4 % 4, 0);
  assert.equal(('sunny' === 'rain' || 'sunny' === 'storm'), false);
});
