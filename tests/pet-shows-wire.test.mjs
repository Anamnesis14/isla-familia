import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

test('account page shows pet shows using the pet-shows helper', () => {
  const hud = read('src/adventure-hud.ts');
  assert.ok(hud.includes("from './pet-shows'"));
  assert.ok(hud.includes('PetEntry'));
  assert.ok(hud.includes('scorePet'));
  assert.ok(hud.includes('rankPets'));
  assert.ok(hud.includes('Pet shows'));
});