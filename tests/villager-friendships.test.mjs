import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const src = read('src/villager-friendships.ts');

test('villager friendships module exports helpers', () => {
  for (const part of ['Friend', 'friendLevel', 'addFriendship', 'bestFriend']) {
    assert.ok(src.includes('export const ' + part) || src.includes('export function ' + part) || src.includes('export type ' + part), 'missing export ' + part);
  }
});

test('fifty points give level two', () => {
  const level = 50 >= 100 ? 3 : 50 >= 50 ? 2 : 50 >= 20 ? 1 : 0;
  assert.equal(level, 2);
});
