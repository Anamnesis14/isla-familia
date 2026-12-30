import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const src = read('src/forest-regions.ts');

test('forest regions module exports five regions', () => {
  for (const part of ['FOREST_REGIONS', 'forestRegionById']) {
    assert.ok(src.includes('export ' + (part === part.toUpperCase() ? 'const' : 'function') + ' ' + part), 'missing ' + part);
  }
  for (const id of ['fairy-meadow', 'whispering-woods', 'rotten-marsh', 'shadow-caverns', 'ancient-sanctuary']) {
    assert.ok(src.includes("id: '" + id + "'"), 'missing region ' + id);
  }
});
