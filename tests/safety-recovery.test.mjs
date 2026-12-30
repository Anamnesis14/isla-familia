import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const src = read('src/safety-recovery.ts');

test('safety recovery module exports helpers', () => {
  for (const part of ['SafeZone', 'SAFE_ZONES', 'isInSafeZone', 'nearestSafeZone', 'respawnPoint', 'recoverTrapped', 'isProtectedArea']) {
    assert.ok(src.includes('export const ' + part) || src.includes('export function ' + part) || src.includes('export type ' + part), 'missing export ' + part);
  }
});

test('safe zones defined', () => {
  assert.match(src, /SAFE_ZONES/);
});
