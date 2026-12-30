import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const src = read('src/cooking.ts');

test('cooking module exports helpers', () => {
  for (const part of ['MEAL_RECIPES', 'mealRecipeById', 'canCook', 'cook']) {
    assert.ok(src.includes('export ' + (part === part.toUpperCase() ? 'const' : 'function') + ' ' + part), 'missing ' + part);
  }
});
