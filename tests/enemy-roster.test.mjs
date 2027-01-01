import test from 'node:test';
import assert from 'node:assert/strict';
import { ENEMIES, ENEMY_BY_ID, PROTECTED_ZONES, canSpawnAt, enemiesForIsland, enemyStats, isEnemyActive, isNightPhase, respawnLeft } from '../src/enemy-roster.ts';
import { COMBAT_ENEMIES } from '../worker/combat.js';
import { STOPS } from '../src/travel-routes.ts';

test('enemy roster covers all seven islands with distinct enemy sets', () => {
  for (const stop of STOPS) {
    assert.ok(enemiesForIsland(stop.id).length >= 2, 'island ' + stop.id + ' needs enemies');
  }
  assert.ok(ENEMIES.length >= 20);
  assert.equal(new Set(ENEMIES.map((e) => e.id)).size, ENEMIES.length);
});

test('roster includes ground, flying, aquatic, night, mystical creatures and bosses', () => {
  const kinds = new Set(ENEMIES.map((e) => e.kind));
  for (const kind of ['ground', 'flying', 'aquatic', 'night', 'mystic', 'boss']) assert.ok(kinds.has(kind), kind);
  const bosses = ENEMIES.filter((e) => e.boss);
  assert.ok(bosses.length >= 4);
  for (const b of bosses) assert.equal(b.kind, 'boss');
  for (const e of ENEMIES) {
    assert.ok(e.hp > 0 && e.damage > 0 && e.defense >= 0 && e.speed > 0, e.id);
    assert.ok(e.xp > 0 && e.coins > 0 && e.respawn > 0, e.id);
    assert.ok(e.body.startsWith('#') && e.accent.startsWith('#'), e.id);
    assert.ok(e.intro.length > 10, e.id);
  }
});

test('all enemy spawn points stay outside homes, church, shops and stations', () => {
  for (const e of ENEMIES) assert.ok(canSpawnAt(e.x, e.z), e.id + ' spawns in a protected area');
  for (const zone of PROTECTED_ZONES) assert.equal(canSpawnAt(zone.x, zone.z), false, zone.name);
  for (const stop of STOPS) assert.equal(canSpawnAt(stop.x, stop.z), false, stop.id);
  assert.equal(canSpawnAt(0, 0), false);
  assert.equal(canSpawnAt(60, 244), true);
});

test('night enemies appear only in the night part of the island day', () => {
  assert.equal(isNightPhase(0), false);
  assert.equal(isNightPhase(0.5), false);
  assert.equal(isNightPhase(0.8), true);
  assert.equal(isNightPhase(0.99), false);
  const night = ENEMY_BY_ID['anino-kalsada'];
  const day = ENEMY_BY_ID['lunti'];
  assert.equal(isEnemyActive(night, false), false);
  assert.equal(isEnemyActive(night, true), true);
  assert.equal(isEnemyActive(day, true), true);
  assert.equal(isEnemyActive(day, false), true);
});

test('enemy stats scale with player level and bosses scale for solo players', () => {
  const low = enemyStats(ENEMY_BY_ID['uod-bundok'], 1);
  const high = enemyStats(ENEMY_BY_ID['uod-bundok'], 30);
  assert.ok(high.hp >= low.hp && high.damage >= low.damage && high.xp >= low.xp);
  const bossLow = enemyStats(ENEMY_BY_ID['balete-matanda'], 1);
  const bossHigh = enemyStats(ENEMY_BY_ID['balete-matanda'], 40);
  assert.ok(bossLow.hp <= high.hp * 6);
  assert.ok(bossHigh.hp >= bossLow.hp);
  assert.ok(bossLow.hp <= ENEMY_BY_ID['balete-matanda'].hp * 1.1);
  assert.equal(respawnLeft(ENEMY_BY_ID['lunti'], 100, 120), 50);
  assert.equal(respawnLeft(ENEMY_BY_ID['lunti'], 100, 200), 0);
});

test('worker combat table matches every client enemy id and reward', () => {
  assert.equal(Object.keys(COMBAT_ENEMIES).length, ENEMIES.length);
  for (const e of ENEMIES) {
    const server = COMBAT_ENEMIES[e.id];
    assert.ok(server, 'missing server enemy ' + e.id);
    assert.equal(server.xp, e.xp, e.id + ' xp mismatch');
    assert.equal(server.coins, e.coins, e.id + ' coins mismatch');
    assert.equal(!!server.boss, !!e.boss, e.id + ' boss mismatch');
  }
});
