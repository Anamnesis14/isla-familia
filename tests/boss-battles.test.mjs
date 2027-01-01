import test from 'node:test';
import assert from 'node:assert/strict';
import { BOSSES, BOSS_BY_ENEMY, bossReward, bossScale, bossWarning, checkBossEnrage, createBossFight, damageBoss, stepBossFight } from '../src/boss-battles.ts';
import { ENEMIES } from '../src/enemy-roster.ts';

test('each boss has an enemy entry, multiple patterns and clear warnings', () => {
  assert.ok(BOSSES.length >= 4);
  for (const boss of BOSSES) {
    assert.ok(ENEMIES.some((e) => e.id === boss.enemyId), boss.id + ' has no enemy');
    assert.equal(BOSS_BY_ENEMY[boss.enemyId].id, boss.id);
    assert.ok(boss.patterns.length >= 3, boss.id + ' needs multiple attack patterns');
    for (const p of boss.patterns) {
      assert.ok(p.windUp >= 0.8, p.id + ' needs a visible warning time');
      assert.ok(p.warning.length > 8, p.id + ' warning text is too short');
      assert.ok(p.damage > 0 && p.radius > 0 && p.recover > 0);
    }
  }
});

test('boss patterns warn first, then strike with a dodgeable radius', () => {
  const boss = BOSSES[0];
  const fight = createBossFight(boss, 8);
  const events = [];
  const pos = { x: 0, z: 0 };
  for (let i = 0; i < 300 && fight.cycles < 2; i++) {
    const out = stepBossFight(fight, boss, 0.1, { x: pos.x + 1.5, z: pos.z }, pos);
    events.push(...out);
    for (const e of out) if (e.type === 'warn') assert.ok(e.remaining > 0 && e.total >= 0.8);
  }
  const warnIndex = events.findIndex((e) => e.type === 'warn');
  const strikeIndex = events.findIndex((e) => e.type === 'strike');
  assert.ok(warnIndex >= 0 && strikeIndex > warnIndex, 'warning comes before every strike');
  const strike = events[strikeIndex];
  assert.equal(strike.hit, true);
  assert.ok(strike.damage > 0);
  assert.equal(fight.cycles >= 1, true, 'patterns rotate');
  const bossPos = { x: 0, z: 0 };
  const far = createBossFight(boss, 8);
  let missed = false;
  for (let i = 0; i < 200 && !missed; i++) {
    const out = stepBossFight(far, boss, 0.1, { x: 50, z: 50 }, bossPos);
    for (const e of out) if (e.type === 'strike') missed = e.hit === false && e.damage === 0;
  }
  assert.equal(missed, true, 'a player far away avoids the strike');
});

test('bosses scale to solo level, enrage and pay a balanced reward', () => {
  const boss = BOSSES[0];
  const low = bossScale(boss, 1), high = bossScale(boss, 40);
  assert.ok(low.hp <= boss.hp && high.hp > boss.hp);
  assert.ok(high.hp <= boss.hp * 1.9, 'bosses never become a grind wall');
  const fight = createBossFight(boss, 10);
  assert.ok(fight.hp > 0 && bossReward(fight).xp > 0);
  assert.equal(checkBossEnrage(fight, boss), false);
  fight.hp = Math.floor(fight.maxHp * 0.2);
  assert.equal(checkBossEnrage(fight, boss), true);
  assert.equal(fight.enraged, true);
  assert.equal(checkBossEnrage(fight, boss), false);
  assert.equal(damageBoss(fight, 9999), true);
  assert.equal(fight.state, 'done');
  assert.equal(bossWarning(createBossFight(boss, 5), boss), null);
});
