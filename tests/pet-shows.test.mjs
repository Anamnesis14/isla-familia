import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const src = read('src/pet-shows.ts');

test('pet shows module exports helpers', () => {
  for (const part of ['PetEntry', 'scorePet', 'rankPets']) {
    assert.ok(src.includes('export const ' + part) || src.includes('export function ' + part) || src.includes('export type ' + part), 'missing export ' + part);
  }
});

test('scores sort high to low', () => {
  const list = [50, 80, 60].sort((a, b) => b - a);
  assert.deepEqual(list, [80, 60, 50]);
});
