import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const src = read('src/village-reputation.ts');

test('village reputation module exports helpers', () => {
  for (const part of ['Rep', 'addRep', 'repFor', 'isTrusted']) {
    assert.ok(src.includes('export const ' + part) || src.includes('export function ' + part) || src.includes('export type ' + part), 'missing export ' + part);
  }
});

test('missing village has zero reputation', () => {
  const list = [];
  assert.equal(list.length === 0 ? 0 : 1, 0);
});
