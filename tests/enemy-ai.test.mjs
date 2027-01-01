import test from 'node:test';
import assert from 'node:assert/strict';
import { createEnemyAI, damageEnemy, stepAround, stepEnemy } from '../src/enemy-ai.ts';
import { ENEMY_BY_ID } from '../src/enemy-roster.ts';

const ctx = (ai, over = {}) => ({
  now: 0, playerX: ai.x + 50, playerZ: ai.z, playerSafe: false,
  canWalk: () => true, safeZone: () => false, night: false,
  ...over,
});

test('enemy starts idle, patrols, then detects and chases the player', () => {
  const ai = createEnemyAI(ENEMY_BY_ID['lunti'], 50, -160, 0, { hp: 100, damage: 10, defense: 0 });
  let c = ctx(ai);
  for (let i = 0; i < 30; i++) { c.now = i * 0.1; stepEnemy(ai, c, 0.1); }
  assert.equal(ai.state, 'patrol');
  c = ctx(ai, { playerX: ai.x + 3, playerZ: ai.z });
  const before = Math.hypot(ai.x - c.playerX, ai.z - c.playerZ);
  stepEnemy(ai, c, 0.1);
  assert.equal(ai.state, 'chase');
  for (let i = 0; i < 15; i++) { c.now += 0.1; stepEnemy(ai, c, 0.1); }
  assert.ok(Math.hypot(ai.x - c.playerX, ai.z - c.playerZ) < before, 'enemy closes the gap while chasing');
});

test('enemy warns, then attacks, with a fair gap between attacks', () => {
  const ai = createEnemyAI(ENEMY_BY_ID['lunti'], 50, -160, 0, { hp: 200, damage: 10, defense: 0 });
  const times = [];
  let sawWarn = false;
  for (let i = 0; i < 200; i++) {
    const c = ctx(ai, { now: i * 0.1, playerX: ai.x + 1.2, playerZ: ai.z });
    const events = stepEnemy(ai, c, 0.1);
    if (events.some((e) => e.type === 'warn')) sawWarn = true;
    for (const e of events) if (e.type === 'attack') times.push({ at: i * 0.1, damage: e.damage });
  }
  assert.ok(sawWarn, 'attack must show a visible warning');
  assert.ok(times.length >= 2, 'enemy should attack while the player stays close');
  assert.equal(times[0].damage, 10);
  for (let i = 1; i < times.length; i++) {
    assert.ok(times[i].at - times[i - 1].at >= 2.0, 'attack gap must respect cooldown and recovery');
  }
});

test('guarding reduces enemy damage', () => {
  const ai = createEnemyAI(ENEMY_BY_ID['lunti'], 50, -160, 0, { hp: 200, damage: 10, defense: 0 });
  let dmg = 0;
  for (let i = 0; i < 100 && !dmg; i++) {
    const events = stepEnemy(ai, ctx(ai, { now: i * 0.1, playerX: ai.x + 1.2, playerZ: ai.z, guarding: true }), 0.1);
    const hit = events.find((e) => e.type === 'attack');
    if (hit) dmg = hit.damage;
  }
  assert.equal(dmg, 3);
});

test('enemy cannot enter safe zones or attack a player inside one', () => {
  const ai = createEnemyAI(ENEMY_BY_ID['lunti'], 50, -160, 0, { hp: 200, damage: 10, defense: 0 });
  const zone = { x: 68, z: -160, r: 4 };
  const canWalk = (x, z) => Math.hypot(x - zone.x, z - zone.z) > zone.r;
  let attacks = 0;
  for (let i = 0; i < 150; i++) {
    const events = stepEnemy(ai, ctx(ai, {
      now: i * 0.1, playerX: zone.x, playerZ: zone.z, playerSafe: true,
      canWalk, safeZone: (x, z) => Math.hypot(x - zone.x, z - zone.z) <= zone.r,
    }), 0.1);
    attacks += events.filter((e) => e.type === 'attack').length;
    assert.ok(canWalk(ai.x, ai.z), 'enemy walked into a protected area');
  }
  assert.equal(attacks, 0);
  // Even with the player marked hostile, the enemy stops at the zone edge.
  for (let i = 0; i < 150; i++) {
    const events = stepEnemy(ai, ctx(ai, {
      now: 15 + i * 0.1, playerX: zone.x, playerZ: zone.z, playerSafe: false,
      canWalk, safeZone: (x, z) => Math.hypot(x - zone.x, z - zone.z) <= zone.r,
    }), 0.1);
    attacks += events.filter((e) => e.type === 'attack').length;
    assert.ok(canWalk(ai.x, ai.z), 'enemy walked into a protected area');
  }
  assert.equal(attacks, 0);
});

test('obstacle avoidance slides around blocked paths without walking through them', () => {
  const res = stepAround(0, 0, 1, 0, 1, (x) => x <= 0);
  assert.equal(res.moved, true);
  assert.ok(res.x <= 0.001);
  assert.ok(Math.abs(res.z) > 0.2);
  const ai = createEnemyAI(ENEMY_BY_ID['bato-golem'], 0, 0, 0, { hp: 200, damage: 10, defense: 0 });
  const wall = (x) => x <= 0.5;
  for (let i = 0; i < 200; i++) {
    stepEnemy(ai, ctx(ai, { now: i * 0.1, playerX: 3, playerZ: 0, canWalk: wall }), 0.1);
    assert.ok(wall(ai.x), 'enemy crossed the wall');
  }
});

test('low health starts a retreat home and heals once back', () => {
  const ai = createEnemyAI(ENEMY_BY_ID['lunti'], 52, -160, 0, { hp: 100, damage: 8, defense: 0 });
  ai.hp = 30;
  const res = damageEnemy(ai, 10, 1);
  assert.equal(res.dead, false);
  assert.equal(res.retreat, true);
  assert.equal(ai.state, 'retreat');
  const events = [];
  for (let i = 0; i < 200; i++) events.push(...stepEnemy(ai, ctx(ai, { now: 1 + i * 0.1 }), 0.1));
  assert.ok(events.some((e) => e.type === 'retreat' && e.home));
  assert.equal(ai.state === 'dead', false);
  assert.ok(ai.hp > 20, 'retreating enemy recovers some health');
  assert.ok(Math.hypot(ai.x - ai.homeX, ai.z - ai.homeZ) < 10);
});

test('damage respects defense, kills once and dead enemies stop acting', () => {
  const ai = createEnemyAI(ENEMY_BY_ID['bato-golem'], 50, -160, 0, { hp: 50, damage: 10, defense: 20 });
  const small = damageEnemy(ai, 10, 1);
  assert.ok(small.amount < 10 && small.amount >= 1);
  const kill = damageEnemy(ai, 9999, 2);
  assert.equal(kill.dead, true);
  assert.equal(ai.state, 'dead');
  assert.deepEqual(stepEnemy(ai, ctx(ai, { now: 3 }), 0.1), []);
  assert.equal(damageEnemy(ai, 9999, 4).amount, 0);
});
