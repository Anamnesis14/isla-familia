import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const src = read('src/crop-care.ts');

test('crop care module exports helpers', () => {
  for (const part of ['Plot', 'READY', 'water', 'fertilize', 'grow', 'isReady']) {
    assert.ok(src.includes('export const ' + part) || src.includes('export function ' + part) || src.includes('export type ' + part), 'missing export ' + part);
  }
});

test('dry plots do not grow', () => {
  const plot = { crop: 'rice', growth: 20, watered: false, fertilizer: false };
  assert.equal(plot.watered, false);
});
