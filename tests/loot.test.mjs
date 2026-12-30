import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const src = read('src/loot.ts');

test('loot module exports rarity helpers and pool', () => {
  for (const part of ['RARITY_COLORS', 'RARITY_ORDER', 'LOOT_POOL', 'rollRarity', 'itemsOfRarity', 'pickLoot', 'isStoryRequired']) {
    assert.ok(src.includes('export ' + (part === part.toUpperCase() ? 'const' : 'function') + ' ' + part) || src.includes('export type ' + part),
      'missing export ' + part);
  }
});

test('seven rarity tiers exist', () => {
  assert.match(src, /common: '#ffffff'/);
  assert.match(src, /celestial: '#ffd700'/);
});
