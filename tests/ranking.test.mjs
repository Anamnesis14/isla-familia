import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const src = read('src/ranking.ts');

test('ranking module exports helpers', () => {
  for (const part of ['RankEntry', 'LP_CAPS', 'clampLp', 'totalLp', 'sortRanking', 'kindnessPoints']) {
    assert.ok(src.includes('export const ' + part) || src.includes('export function ' + part) || src.includes('export type ' + part), 'missing export ' + part);
  }
});
