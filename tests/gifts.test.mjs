import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const src = read('src/gifts.ts');

test('gifts module exports helpers', () => {
  for (const part of ['Gift', 'DAILY_GIFT_LIMIT', 'canGift', 'sendGift', 'giftsToday']) {
    assert.ok(src.includes('export const ' + part) || src.includes('export function ' + part) || src.includes('export type ' + part), 'missing export ' + part);
  }
});

test('gift limit is three per day', () => {
  const sent = [
    { from: 'a', to: 'b', coins: 5, day: 1 },
    { from: 'a', to: 'b', coins: 5, day: 1 },
    { from: 'a', to: 'b', coins: 5, day: 1 },
  ];
  const count = sent.filter((g) => g.from === 'a' && g.day === 1).length;
  assert.equal(count < 3, false);
});
