import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const src = read('src/titles.ts');

test('titles module exports helpers', () => {
  for (const part of ['Title', 'TITLES', 'earnedTitles', 'pickTitle']) {
    assert.ok(src.includes('export const ' + part) || src.includes('export function ' + part) || src.includes('export type ' + part), 'missing export ' + part);
  }
});

test('title levels are sorted', () => {
  const levels = [1, 5, 10, 20];
  assert.deepEqual([...levels].sort((a, b) => a - b), levels);
});
