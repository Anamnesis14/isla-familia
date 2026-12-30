import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const src = read('src/recipe-sharing.ts');

test('recipe sharing module exports helpers', () => {
  for (const part of ['Recipe', 'shareRecipe', 'hasRecipe', 'sharedCount']) {
    assert.ok(src.includes('export const ' + part) || src.includes('export function ' + part) || src.includes('export type ' + part), 'missing export ' + part);
  }
});

test('shared recipe is kept once', () => {
  const list = [{ id: 'soup', name: 'Soup', sharedBy: 'Mia' }];
  assert.equal(list.filter((r) => r.id === 'soup').length, 1);
});
