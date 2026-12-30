import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const src = read('src/admin-audit.ts');

test('admin audit module exports helpers', () => {
  for (const part of ['makeAuditEntry', 'appendAudit']) {
    assert.ok(src.includes('export function ' + part), 'missing ' + part);
  }
});
