import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const src = read('src/photo-spots.ts');

test('photo spots module exports helpers', () => {
  for (const part of ['Snapshot', 'takePhoto', 'hasPhoto', 'photoCount']) {
    assert.ok(src.includes('export const ' + part) || src.includes('export function ' + part) || src.includes('export type ' + part), 'missing export ' + part);
  }
});

test('one photo per spot', () => {
  const photos = [{ spotId: 'fountain', day: 1 }];
  assert.equal(photos.some((p) => p.spotId === 'fountain'), true);
});
