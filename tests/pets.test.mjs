import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');

test('ten Amikin pets each have their own ability, strength and weakness', () => {
  const catalog = read('../src/pet-catalog.ts');
  const petsPart = catalog.split('export const PET_BY_ID')[0];
  const ids = [...petsPart.matchAll(/id: '([a-z-]+)',\s*\n\s*name:/g)].map((m) => m[1]);
  const abilities = [...petsPart.matchAll(/ability: \{ name: '([^']+)'/g)].map((m) => m[1]);
  assert.ok(ids.length >= 10, 'at least ten pets: ' + ids.length);
  assert.equal(new Set(ids).size, ids.length, 'pet ids are unique');
  assert.ok(abilities.length >= 10, 'each pet has an ability');
  assert.equal(new Set(abilities).size, abilities.length, 'abilities are unique');
  assert.equal((petsPart.match(/strength: \{ text: '[^']+'/g) || []).length, ids.length, 'each pet has a strength');
  assert.equal((petsPart.match(/weakness: \{ text: '[^']+'/g) || []).length, ids.length, 'each pet has a weakness');
  assert.match(catalog, /export function elementMultiplier/);
  assert.match(catalog, /export const WILDS/);
});

test('a player can obtain only one Amikin and battle wild animals with it', () => {
  const field = read('../src/field-skills.ts');
  const hud = read('../src/adventure-hud.ts');
  const battle = read('../src/pet-battle.ts');
  const expedition = read('../src/expedition.ts');
  const main = read('../src/main.ts');
  const duel = read('../src/pet-duel.ts');
  assert.match(field, /if \(chosenId \|\| !PET_BY_ID\[id\]\) return false;/);
  assert.match(field, /localStorage\.setItem\(PET_STORAGE_KEY, id\)/);
  assert.match(field, /get pet\(\)/);
  assert.match(hud, /Choose ONE Amikin partner\. You can obtain only one\./);
  assert.match(hud, /Choose ONE Amikin partner\. You can obtain only one\. Each has its own ability, characteristic, strength and weakness\./);
  assert.match(hud, /skills\.choose\(pet\.id\)/);
  assert.match(battle, /startDuel\(pet, def/);
  assert.match(battle, /offer\('Battle'/);
  assert.match(battle, /duelAbility\(duel\)/);
  assert.match(expedition, /extraOffer\?\.\(offer\)/);
  assert.match(main, /createPetBattle\(scene, ?player, ?skills/);
  assert.match(main, /!petBattle\?\.isOpen/);
  assert.match(duel, /export function duelStrike/);
  assert.match(duel, /export function duelAbility/);
  assert.match(duel, /export function duelFlee/);
});
