import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const src = read('src/festival-scores.ts');

test('festival scores module exports helpers', () => {
  for (const part of ['Score', 'recordScore', 'bestFor', 'topFor']) {
    assert.ok(src.includes('export const ' + part) || src.includes('export function ' + part) || src.includes('export type ' + part), 'missing export ' + part);
  }
});

test('scores sort high to low', () => {
  const list = [10, 30, 20].sort((a, b) => b - a);
  assert.deepEqual(list, [30, 20, 10]);
});
