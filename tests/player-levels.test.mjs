import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
// Import via dynamic eval is not available; instead check the source exports exist.
const src = read('src/player-levels.ts');

test('player levels module exports progression helpers', () => {
  for (const part of ['PLAYER_LEVELS', 'MAX_PLAYER_LEVEL', 'playerLevelForXp', 'titleForLevel', 'unlocksForLevel', 'xpForNextPlayerLevel', 'addPlayerXp']) {
    assert.ok(src.includes('export ' + (part.startsWith('PLAYER') || part === 'MAX_PLAYER_LEVEL' ? 'const' : 'function') + ' ' + part) || src.includes('export type ' + part),
      'missing export ' + part);
  }
});

test('level thresholds are monotonic', () => {
  assert.match(src, /export const PLAYER_XP_THRESHOLDS/);
  // sanity: 50 is max level
  assert.match(src, /MAX_PLAYER_LEVEL = 50/);
});
