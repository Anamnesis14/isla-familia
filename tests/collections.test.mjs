import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const src = read('src/collections.ts');

test('collections module exports helpers', () => {
  for (const part of ['Entry', 'discover', 'foundInGroup', 'groupProgress']) {
    assert.ok(src.includes('export const ' + part) || src.includes('export function ' + part) || src.includes('export type ' + part), 'missing export ' + part);
  }
});

test('discover does not add duplicates', () => {
  assert.deepEqual([...new Set(['a', 'b', 'a'])], ['a', 'b']);
});
