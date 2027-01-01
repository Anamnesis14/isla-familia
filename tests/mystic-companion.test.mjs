import test from 'node:test';
import assert from 'node:assert/strict';
import { companionMode, companionRole, createCompanionCombat, stepCompanion } from '../src/mystic-companion.ts';
import { PET_BY_ID } from '../src/pet-catalog.ts';

const run = (pet, ctx, seconds, c) => {
  const events = [];
  for (let i = 0; i < seconds * 10; i++) {
    const now = i * 0.1;
    events.push(...stepCompanion(c, pet, { ...ctx, now, target: ctx.target ? { ...ctx.target, x: ctx.target.x } : null }, 0.1));
  }
  return events;
};

test('companions take roles and movement modes from their species', () => {
  assert.equal(companionRole(PET_BY_ID['agila']), 'striker');
  assert.equal(companionRole(PET_BY_ID['aso']), 'guardian');
  assert.equal(companionRole(PET_BY_ID['paruparo']), 'healer');
  assert.equal(companionRole(PET_BY_ID['palaka']), 'support');
  assert.equal(companionMode(PET_BY_ID['agila']), 'fly');
  assert.equal(companionMode(PET_BY_ID['aso']), 'walk');
  assert.equal(companionMode(PET_BY_ID['pagi']), 'swim');
});

test('strikers move to their own target and attack with cooldowns', () => {
  const pet = PET_BY_ID['agila'];
  const c = createCompanionCombat(pet, 2, 0, 0);
  const base = { playerX: 0, playerZ: 0, playerHp: 100, playerMaxHp: 100, allies: [], canWalk: () => true };
  const events = run(pet, { ...base, target: { id: 'lunti', x: 6, z: 0 } }, 6, c);
  assert.ok(events.some((e) => e.type === 'move'));
  const strikes = events.filter((e) => e.type === 'strike' && e.targetId === 'lunti');
  assert.ok(strikes.length >= 2, 'striker should keep attacking');
  assert.ok(strikes.every((e) => e.damage >= 1));
  assert.ok(strikes.some((e) => e.skill));
  assert.ok(c.x > 2, 'companion moved toward the target on its own');
  assert.ok(strikes.length <= 10, 'strike cooldowns limit how often a companion hits');
});

test('healers heal a hurt player and guardians raise a guard', () => {
  const healer = PET_BY_ID['paruparo'];
  const hc = createCompanionCombat(healer, 2, 0, 0);
  const base = { playerX: 0, playerZ: 0, playerMaxHp: 100, allies: [], canWalk: () => true, target: { id: 'lunti', x: 5, z: 0 } };
  const healed = run(healer, { ...base, playerHp: 30 }, 5, hc);
  assert.ok(healed.some((e) => e.type === 'heal' && e.amount >= 8));
  const guardian = PET_BY_ID['aso'];
  const gc = createCompanionCombat(guardian, 2, 0, 0);
  const guarded = run(guardian, { ...base, playerHp: 100, target: { id: 'lunti', x: 3, z: 0 } }, 5, gc);
  assert.ok(guarded.some((e) => e.type === 'guard' && e.duration > 0));
  const support = PET_BY_ID['palaka'];
  const sc = createCompanionCombat(support, 2, 0, 0);
  const slowed = run(support, { ...base, playerHp: 100, target: { id: 'lunti', x: 4, z: 0 } }, 5, sc);
  assert.ok(slowed.some((e) => e.type === 'support' && e.slow > 0));
});

test('companions keep clear of the player, allies and blocked ground', () => {
  const pet = PET_BY_ID['aso'];
  const c = createCompanionCombat(pet, 0.2, 0, 0);
  const base = { playerX: 0, playerZ: 0, playerHp: 100, playerMaxHp: 100, canWalk: (x, z) => x >= 0 && Math.abs(z) < 10, target: null, allies: [{ x: 0.5, z: 0.3, radius: 0.7 }] };
  for (let i = 0; i < 100; i++) {
    stepCompanion(c, pet, { ...base, now: i * 0.1 }, 0.1);
    assert.ok(c.x >= 0, 'companion stays on walkable ground');
    assert.ok(Math.hypot(c.x, c.z) >= 0.9, 'companion does not overlap the player');
  }
});
