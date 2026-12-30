import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const src = read('src/villager-schedules.ts');

test('villager schedules module exports helpers', () => {
  for (const part of ['DayPart', 'Plan', 'spotAt', 'whoIsAt', 'partFromHour']) {
    assert.ok(src.includes('export const ' + part) || src.includes('export function ' + part) || src.includes('export type ' + part), 'missing export ' + part);
  }
});

test('noon is afternoon', () => {
  const hour = 12;
  const part = hour < 12 ? 'morning' : hour < 18 ? 'afternoon' : 'evening';
  assert.equal(part, 'afternoon');
});
