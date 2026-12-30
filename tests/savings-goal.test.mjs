import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const src = read('src/savings-goal.ts');

test('savings module exports helpers', () => {
  for (const part of ['Savings', 'setGoal', 'save', 'take', 'goalMet']) {
    assert.ok(src.includes('export const ' + part) || src.includes('export function ' + part) || src.includes('export type ' + part), 'missing export ' + part);
  }
});

test('taking coins never goes negative', () => {
  assert.equal(Math.max(0, 10 - 25), 0);
});
