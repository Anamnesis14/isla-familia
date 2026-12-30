import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const src = read('src/memory-islands.ts');

test('memory islands module exports three islands', () => {
  for (const part of ['MEMORY_ISLANDS', 'memoryIslandById', 'allMemoryIslandIds']) {
    assert.ok(src.includes('export ' + (part === part.toUpperCase() ? 'const' : 'function') + ' ' + part), 'missing ' + part);
  }
  assert.match(src, /id: 'sahara'/);
  assert.match(src, /id: 'shattered-dubai'/);
  assert.match(src, /id: 'maharlika'/);
});
