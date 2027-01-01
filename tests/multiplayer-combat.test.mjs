import test from 'node:test';
import assert from 'node:assert/strict';
import { acceptPvp, addUniqueReward, buildPvpHit, canDuelPvp, createPvpRequest, killToken, validatePvpHit, validateRewardClaim } from '../src/multiplayer-combat.ts';
import { COMBAT_LIMITS, acceptPvpDuelState, applyPvpHit, combatReward, createPvpDuelState, isKillTokenValid } from '../worker/combat.js';

test('kill tokens are unique per enemy life and never repeat rewards', () => {
  const t1 = killToken('lunti', 1234.9);
  const t2 = killToken('lunti', 1235);
  assert.notEqual(t1, t2);
  assert.ok(t1.startsWith('lunti:'));
  const claimed = new Set();
  assert.equal(addUniqueReward(claimed, t1), true);
  assert.equal(addUniqueReward(claimed, t1), false);
  assert.equal(validateRewardClaim({ enemyId: 'lunti', token: t1, at: 1 }, { knownEnemy: true, maxHp: 76, distance: 2, maxDistance: 8, alreadyClaimed: false, tokenValid: true }).ok, true);
  assert.equal(validateRewardClaim({ enemyId: 'lunti', token: t1, at: 1 }, { knownEnemy: true, maxHp: 76, distance: 2, maxDistance: 8, alreadyClaimed: true, tokenValid: true }).ok, false);
  assert.equal(validateRewardClaim({ enemyId: 'lunti', token: t1, at: 1 }, { knownEnemy: false, maxHp: 76, distance: 2, maxDistance: 8, alreadyClaimed: false, tokenValid: true }).ok, false);
});

test('server combat rewards pay once, respect cooldown and cap spam', () => {
  const player = { id: 'p1', xp: 0, level: 1, coins: 0, currencies: { coins: 0 }, achievements: [], discovered: [], lot: null, friends: [] };
  const first = combatReward(player, 'lunti', 'lunti:1000', 10000);
  assert.equal(first.ok, true);
  assert.equal(first.xp, 22);
  assert.equal(first.coins, 14);
  assert.equal(player.coins, 14);
  assert.equal(player.xp, 22);
  const dupe = combatReward(player, 'lunti', 'lunti:1000', 10000);
  assert.equal(dupe.ok, false);
  assert.match(dupe.error, /already/i);
  const tooSoon = combatReward(player, 'lunti', 'lunti:2000', 12000);
  assert.equal(tooSoon.ok, false);
  const later = combatReward(player, 'lunti', 'lunti:3000', 85000);
  assert.equal(later.ok, true);
  assert.equal(combatReward(player, 'unknown-enemy', 'unknown-enemy:1', 90000).ok, false);
  assert.equal(combatReward(player, 'lunti', 'wrong:1', 90000).ok, false);
  assert.equal(isKillTokenValid('lunti', 'lunti:abc'), false);
});

test('server blocks spam after the battle window limit', () => {
  const player = { id: 'p3', xp: 0, level: 1, coins: 0, currencies: { coins: 0 }, achievements: [], discovered: [], lot: null, friends: [] };
  const enemies = ['lunti', 'gabi-moth', 'bulaklak-espiritu', 'anino-gubat', 'uod-bundok', 'lapay-bukid', 'bituin-ligaw', 'anino-kalsada', 'putok-bunga', 'papel-lapay', 'bato-golem', 'sipa-ligaw', 'bakaw-dagat'];
  let ok = 0, blocked = 0;
  for (const id of enemies) {
    const res = combatReward(player, id, id + ':500', 50000);
    if (res.ok) ok++;
    else if (/Too many battles/.test(res.error)) blocked++;
  }
  assert.equal(ok, 12);
  assert.equal(blocked, 1);
});

test('PvP needs consent, rejects safe areas, fast hits and huge damage', () => {
  const duel = createPvpRequest('d1', 'a', 'b', 1000, false);
  assert.equal(canDuelPvp(duel, 'a', 'b', 1100).ok, false);
  const accepted = acceptPvp(duel, 'b');
  assert.equal(accepted.accepted, true);
  assert.deepEqual(acceptPvp(duel, 'z'), duel);
  assert.equal(canDuelPvp(accepted, 'a', 'b', 1100).ok, true);
  assert.equal(canDuelPvp(accepted, 'a', 'c', 1100).ok, false);
  const msg = buildPvpHit(accepted, 'a', 'b', 20, 1200);
  assert.equal(msg.t, 'combat-pvp');
  const base = { now: 1200, attackerId: 'a', targetId: 'b', duel: accepted, lastHitAt: 0, maxDamage: 60, targetHp: 100 };
  assert.deepEqual(validatePvpHit(msg, base), { ok: true, damage: 20, targetHp: 80 });
  assert.equal(validatePvpHit(msg, { ...base, maxDamage: 10 }).ok, false);
  assert.equal(validatePvpHit(msg, { ...base, now: 1100, lastHitAt: 1000 }).ok, false);
  const safe = createPvpRequest('d2', 'a', 'b', 1000, true);
  assert.equal(acceptPvp(safe, 'a').accepted, false);
  assert.equal(acceptPvp(duel, 'a').accepted,false);
  assert.equal(canDuelPvp(acceptPvp(safe, 'a'), 'a', 'b', 1100).ok, false);
  assert.equal(buildPvpHit(createPvpRequest('d3', 'a', 'b', 1000, false), 'a', 'b', 20, 1000).error !== undefined, true);
});

test('server PvP duel state enforces the same rules and ends at zero health', () => {
  const duel = createPvpDuelState('s1', 'a', 'b', 1000, false);
  assert.equal(applyPvpHit(duel, 'a', 'b', 10, 2000).ok, false, 'needs acceptance');
  assert.equal(acceptPvpDuelState(duel, 'a', 1100).ok,false);
  assert.equal(acceptPvpDuelState(duel, 'b', 1100).ok, true);
  const first = applyPvpHit(duel, 'a', 'b', 20, 2000);
  assert.equal(first.ok, true);
  assert.equal(first.targetHp, 80);
  assert.equal(applyPvpHit(duel, 'a', 'b', 20, 2100).ok, false, 'too fast');
  assert.equal(applyPvpHit(duel, 'a', 'b', COMBAT_LIMITS.pvpMaxDamage + 1, 3000).ok, false, 'damage capped');
  assert.equal(applyPvpHit(duel, 'c', 'b', 10, 4000).ok, false, 'not part of the duel');
  const finish = applyPvpHit(duel, 'a', 'b', 999 <= 60 ? 999 : 60, 5000);
  assert.equal(finish.ok, true);
  const end = applyPvpHit(duel, 'a', 'b', 60, 6000);
  assert.equal(end.ok, true);
  assert.equal(end.over, true);
  const safeDuel = createPvpDuelState('s2', 'a', 'b', 1000, true);
  acceptPvpDuelState(safeDuel, 'a', 1100);
  assert.equal(applyPvpHit(safeDuel, 'a', 'b', 10, 2000).ok, false, 'safe zone blocks PvP');
});
