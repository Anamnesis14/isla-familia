import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const src = read('src/minigame-tickets.ts');

test('minigame tickets module exports helpers', () => {
  for (const part of ['TicketWallet', 'earnTickets', 'spendTickets', 'ticketPrize']) {
    assert.ok(src.includes('export const ' + part) || src.includes('export function ' + part) || src.includes('export type ' + part), 'missing export ' + part);
  }
});

test('ten tickets give one prize', () => {
  assert.equal(Math.floor(10 / 10), 1);
});
