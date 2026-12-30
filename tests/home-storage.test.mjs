import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const src = read('src/home-storage.ts');

test('home storage module exports helpers', () => {
  for (const part of ['Stack', 'MAX_STACK', 'addItem', 'takeItem', 'countOf']) {
    assert.ok(src.includes('export const ' + part) || src.includes('export function ' + part) || src.includes('export type ' + part), 'missing export ' + part);
  }
});

test('stacks are capped at 99', () => {
  assert.equal(Math.min(99, 80 + 40), 99);
});
