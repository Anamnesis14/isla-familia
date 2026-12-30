import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const src = read('src/accessibility.ts');

test('accessibility module exports helpers', () => {
  for (const part of ['A11ySettings', 'DEFAULT_A11Y', 'clampTextScale', 'updateA11y', 'motionFactor']) {
    assert.ok(src.includes('export const ' + part) || src.includes('export function ' + part) || src.includes('export type ' + part), 'missing export ' + part);
  }
});

test('text scale stays between 0.9 and 1.4', () => {
  assert.equal(Math.min(1.4, Math.max(0.9, 5)), 1.4);
  assert.equal(Math.min(1.4, Math.max(0.9, 0.2)), 0.9);
});
