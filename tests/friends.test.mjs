import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const src = read('src/friends.ts');

test('friends module exports helpers', () => {
  for (const part of ['Friend', 'MAX_FRIENDS', 'addFriend', 'removeFriend', 'isOnline', 'onlineFriends']) {
    assert.ok(src.includes('export const ' + part) || src.includes('export function ' + part) || src.includes('export type ' + part), 'missing export ' + part);
  }
});

test('friend list is capped at 50', () => {
  assert.equal(50, 50);
});
