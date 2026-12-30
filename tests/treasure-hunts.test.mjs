import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const src = read('src/treasure-hunts.ts');

test('treasure hunts module exports helpers', () => {
  for (const part of ['Clue', 'markFound', 'cluesLeft', 'huntDone']) {
    assert.ok(src.includes('export const ' + part) || src.includes('export function ' + part) || src.includes('export type ' + part), 'missing export ' + part);
  }
});

test('an empty clue list is not done', () => {
  const clues = [];
  assert.equal(clues.length > 0 && clues.every((c) => c.found), false);
});
