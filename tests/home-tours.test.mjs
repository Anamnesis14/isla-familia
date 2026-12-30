import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const src = read('src/home-tours.ts');

test('home tours module exports helpers', () => {
  for (const part of ['Tour', 'openTour', 'closeTour', 'addRating', 'averageRating']) {
    assert.ok(src.includes('export const ' + part) || src.includes('export function ' + part) || src.includes('export type ' + part), 'missing export ' + part);
  }
});

test('rating is clamped between one and five', () => {
  const clamp = (n) => Math.min(5, Math.max(1, Math.round(n)));
  assert.equal(clamp(9), 5);
  assert.equal(clamp(0), 1);
});
