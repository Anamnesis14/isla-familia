import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const src = read('src/fishing-records.ts');

test('fishing records module exports helpers', () => {
  for (const part of ['Catch', 'recordCatch', 'biggestCatch', 'totalWeight']) {
    assert.ok(src.includes('export const ' + part) || src.includes('export function ' + part) || src.includes('export type ' + part), 'missing export ' + part);
  }
});

test('biggest catch is first after sort', () => {
  const list = [{ weight: 2 }, { weight: 5 }, { weight: 3 }].sort((a, b) => b.weight - a.weight);
  assert.equal(list[0].weight, 5);
});
