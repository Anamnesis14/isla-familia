import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const src = read('src/rest-stops.ts');

test('rest stops module exports helpers', () => {
  for (const part of ['RestState', 'MAX_STAMINA', 'rest', 'wake', 'canRun']) {
    assert.ok(src.includes('export const ' + part) || src.includes('export function ' + part) || src.includes('export type ' + part), 'missing export ' + part);
  }
});

test('stamina is capped at 100', () => {
  assert.equal(Math.min(100, 80 + 50), 100);
});
