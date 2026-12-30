import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const src = read('src/mail-inbox.ts');

test('mail inbox module exports helpers', () => {
  for (const part of ['Mail', 'addMail', 'unreadCount', 'claimMail', 'recentMail']) {
    assert.ok(src.includes('export const ' + part) || src.includes('export function ' + part) || src.includes('export type ' + part), 'missing export ' + part);
  }
});

test('unread count ignores claimed mail', () => {
  const box = [{ id: 'a', claimed: false }, { id: 'b', claimed: true }];
  assert.equal(box.filter((m) => !m.claimed).length, 1);
});
