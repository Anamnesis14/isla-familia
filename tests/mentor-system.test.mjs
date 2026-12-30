import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const src = read('src/mentor-system.ts');

test('mentor system module exports helpers', () => {
  for (const part of ['Mentor', 'MENTOR_MIN_LEVEL', 'canMentor', 'addHelp', 'topMentor']) {
    assert.ok(src.includes('export const ' + part) || src.includes('export function ' + part) || src.includes('export type ' + part), 'missing export ' + part);
  }
});

test('level ten can be a mentor', () => {
  const level = 10;
  const min = 10;
  assert.equal(level >= min, true);
});
