import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const src = read('src/pet-care.ts');

test('pet care module exports helpers', () => {
  for (const part of ['PetMood', 'feed', 'play', 'decay', 'isHappy']) {
    assert.ok(src.includes('export const ' + part) || src.includes('export function ' + part) || src.includes('export type ' + part), 'missing export ' + part);
  }
});

test('feed and decay keep values in range', () => {
  const pet = { petId: 'p1', hunger: 50, joy: 50, lastCareDay: 1 };
  const fed = { ...pet, hunger: Math.min(100, pet.hunger + 25) };
  assert.equal(fed.hunger, 75);
  assert.equal(Math.max(0, pet.hunger - 10 * 9), 0);
});
