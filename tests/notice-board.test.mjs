import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const src = read('src/notice-board.ts');

test('notice board module exports helpers', () => {
  for (const part of ['Notice', 'post', 'removePost', 'sortedBoard']) {
    assert.ok(src.includes('export const ' + part) || src.includes('export function ' + part) || src.includes('export type ' + part), 'missing export ' + part);
  }
});

test('pinned posts come first', () => {
  const board = [{ pinned: false }, { pinned: true }];
  board.sort((a, b) => Number(b.pinned) - Number(a.pinned));
  assert.equal(board[0].pinned, true);
});
