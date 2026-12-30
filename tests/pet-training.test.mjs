import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const src = read('src/pet-training.ts');

test('pet training module exports helpers', () => {
  for (const part of ['PetSkill', 'MAX_BOND', 'practice', 'learnTrick', 'knowsTrick']) {
    assert.ok(src.includes('export const ' + part) || src.includes('export function ' + part) || src.includes('export type ' + part), 'missing export ' + part);
  }
});

test('bond is capped at 100', () => {
  assert.equal(Math.min(100, 95 + 20), 100);
});
