import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const src = read('src/zero-coin-recovery.ts');

test('zero-coin recovery module exports helpers', () => {
  for (const part of ['RECOVERY_GRANT_COINS', 'RECOVERY_COOLDOWN_MS', 'isEligibleForRecovery', 'recoveryGrant', 'applyRecovery']) {
    assert.ok(src.includes('export ' + (part === part.toUpperCase() ? 'const' : 'function') + ' ' + part) || src.includes('export type ' + part),
      'missing export ' + part);
  }
});

test('recovery constants are defined', () => {
  assert.match(src, /RECOVERY_GRANT_COINS =/);
});
