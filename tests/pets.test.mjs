import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');

test('twelve Zodiac Guardian pets each have their own ability, strength and weakness', () => {
  const catalog = read('../src/pet-catalog.ts');
  const petsPart = read('../src/zodiac-pets.ts');
  const ids = [...petsPart.matchAll(/id: '([a-z-]+)'/g)].map((m) => m[1]);
  const abilities = [...petsPart.matchAll(/ability: \{ name: '([^']+)'/g)].map((m) => m[1]);
  assert.equal(ids.length, 12, 'twelve pets: ' + ids.length);
  assert.equal(new Set(ids).size, ids.length, 'pet ids are unique');
  assert.equal(abilities.length, 12, 'each pet has an ability');
  assert.equal(new Set(abilities).size, abilities.length, 'abilities are unique');
  assert.equal((petsPart.match(/strength: \{ text: '[^']+'/g) || []).length, ids.length, 'each pet has a strength');
  assert.equal((petsPart.match(/weakness: \{ text: '[^']+'/g) || []).length, ids.length, 'each pet has a weakness');
  assert.doesNotMatch(catalog, /export const PETS\b/);
  assert.match(catalog, /export const ALL_PETS: readonly PetDef\[\] = \[\.\.\.ZODIAC_PETS\]/);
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
  assert.match(hud, /Choose any of the 12 Zodiac Guardians/);
  assert.match(hud, /This choice is permanent/);
  const zodiac = read('../src/zodiac-pets.ts');
  const signs = [...zodiac.matchAll(/id: 'zodiac-([a-z]+)'/g)].map(m => m[1]);
  assert.deepEqual(signs.sort(), 'aquarius aries cancer capricorn gemini leo libra pisces sagittarius scorpio taurus virgo'.split(' '));
  assert.match(hud, /for\(const pet of ALL_PETS\)/);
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

test('the chosen Amikin earns XP and levels from battle wins', () => {
  const field = read('../src/field-skills.ts');
  const battle = read('../src/pet-battle.ts');
  const duel = read('../src/pet-duel.ts');
  const progress = read('../src/pet-progress.ts');
  const hud = read('../src/adventure-hud.ts');
  assert.match(progress, /export const PET_XP_KEY = 'isla-familia:pet-xp-v1'/);
  assert.match(progress, /export const MAX_PET_LEVEL = 10/);
  assert.match(progress, /export function growthFor/);
  assert.match(progress, /export function xpForWild/);
  assert.match(progress, /export function addPetXp/);
  assert.match(progress, /export function abilityTier/);
  assert.match(field, /get growth\(\)/);
  assert.match(field, /gainWin\(wild: WildDef\)/);
  assert.match(field, /localStorage\.setItem\(PET_XP_KEY, JSON\.stringify\(\{ pet: chosenId, xp \}\)\)/);
  assert.match(field, /if \(chosenId \|\| !PET_BY_ID\[id\]\) return false;/);
  assert.match(battle, /startDuel\(pet, def, \(Date\.now\(\) % 100000\) \+ 1, skills\.growth\)/);
  assert.match(battle, /skills\.gainWin\(active\.def\)/);
  assert.match(battle, /Level up!/);
  assert.match(duel, /s\.cooldown = s\.pet\.abilityCooldown;/);
  assert.match(hud, /skills\.growth/);
});

test('a level up shows a toast and a brief effect on the pet beside the player', () => {
  const field = read('../src/field-skills.ts');
  const battle = read('../src/pet-battle.ts');
  const css = read('../src/pet-battle.css');
  assert.match(field, /celebrate\(level: number\)/);
  assert.match(field, /if \(level > 1\) pendingLevel = level;/);
  assert.match(field, /Amikin level burst/);
  assert.match(field, /isla-toast isla-levelup/);
  assert.match(field, /showLevelToast\(level\)/);
  assert.match(field, /model\.root\.scaling\.setAll\(1 \+ 0\.38 \* beat\)/);
  assert.match(battle, /skills\.celebrate\(reward\.leveledTo\)/);
  assert.match(css, /\.isla-levelup/);
  assert.match(css, /@keyframes isla-levelup-pop/);
});
