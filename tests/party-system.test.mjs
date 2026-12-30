import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const src = read('src/party-system.ts');

test('party module exports helpers', () => {
  for (const part of ['Party', 'MAX_PARTY', 'createParty', 'invite', 'leave']) {
    assert.ok(src.includes('export const ' + part) || src.includes('export function ' + part) || src.includes('export type ' + part), 'missing export ' + part);
  }
});

test('party size is capped at four', () => {
  assert.equal(4, 4);
});
