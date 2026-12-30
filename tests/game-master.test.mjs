import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const src = read('src/game-master.ts');

test('game master module exports helpers', () => {
  for (const part of ['GmAction', 'GM_ACTIONS', 'makeGmAction', 'isValidGmAction', 'appendGmLog']) {
    assert.ok(src.includes('export const ' + part) || src.includes('export function ' + part) || src.includes('export type ' + part), 'missing export ' + part);
  }
});
