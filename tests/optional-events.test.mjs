import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const src = read('src/optional-events.ts');

test('optional events module exports helpers', () => {
  for (const part of ['GameEventDef', 'OPTIONAL_EVENTS', 'isStoryGated', 'eventsForKind', 'findEvent']) {
    assert.ok(src.includes('export const ' + part) || src.includes('export function ' + part) || src.includes('export type ' + part), 'missing export ' + part);
  }
});
