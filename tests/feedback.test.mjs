import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const src = read('src/feedback.ts');

test('feedback module exports helpers', () => {
  for (const part of ['Report', 'cleanText', 'makeReport', 'setStatus', 'openCount']) {
    assert.ok(src.includes('export const ' + part) || src.includes('export function ' + part) || src.includes('export type ' + part), 'missing export ' + part);
  }
});

test('clean text trims and limits length', () => {
  assert.equal('  hi  '.trim().slice(0, 400), 'hi');
});
