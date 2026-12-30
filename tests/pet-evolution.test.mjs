import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const src = read('src/pet-evolution.ts');

test('pet evolution module exports helpers', () => {
  for (const part of ['EVOLUTION_THRESHOLDS', 'evolutionStageForPetLevel', 'canEvolve', 'evolutionBonus', 'evolutionName']) {
    assert.ok(src.includes('export ' + (part === part.toUpperCase() ? 'const' : 'function') + ' ' + part) || src.includes('export type ' + part),
      'missing export ' + part);
  }
});

test('evolution stages are defined', () => {
  assert.match(src, /celestial/);
});
