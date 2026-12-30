import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  XP_RULES, MAX_LEVEL, DAY_MS, levelForXp, titleForLevel, progressionView, awardXp, claimDaily
} from '../worker/progression.js';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

test('server progression awards known XP, blocks cooldown and sets the level', () => {
  const player = { xp: 0, level: 1, coins: 0, currencies: { coins: 0 } };
  const first = awardXp(player, 'garden-harvest', undefined, 1_000_000);
  assert.equal(first.ok, true);
  assert.equal(first.xp, XP_RULES['garden-harvest'].xp);
  assert.equal(player.xp, 6);
  const again = awardXp(player, 'garden-harvest', undefined, 1_005_000);
  assert.equal(again.ok, false);
  assert.equal(again.retry, true);
  assert.equal(awardXp(player, 'nope', undefined, 1_000_000).ok, false);
  assert.equal(levelForXp(300), 5);
  assert.equal(levelForXp(999999), MAX_LEVEL);
  assert.equal(titleForLevel(10), 'Apprentice');
  assert.equal(progressionView(player).title, 'Newcomer');
  const stop = { xp: 0, level: 1, lastXp: {} };
  assert.equal(awardXp(stop, 'jeepney-discovery', 'farm', 5_000).ok, true);
  assert.equal(awardXp(stop, 'jeepney-discovery', 'farm', 9_000).ok, false);
  assert.equal(awardXp(stop, 'jeepney-discovery', '', 9_000).ok, false);
});

test('server daily reward pays once per day and grows the streak', () => {
  const player = { xp: 0, level: 1, coins: 5, currencies: { coins: 5 }, dailyStreak: 0, lastDailyDay: -1 };
  const day0 = 20_000 * DAY_MS;
  const first = claimDaily(player, day0);
  assert.equal(first.ok, true);
  assert.equal(first.streak, 1);
  assert.equal(first.coins, 10);
  assert.equal(player.coins, 15);
  assert.equal(player.currencies.coins, 15);
  assert.equal(claimDaily(player, day0 + 1000).ok, false);
  const second = claimDaily(player, day0 + DAY_MS);
  assert.equal(second.streak, 2);
  assert.equal(second.coins, 20);
  const gap = claimDaily(player, day0 + 4 * DAY_MS);
  assert.equal(gap.streak, 1);
});

test('worker and client use the server progression endpoints', () => {
  const worker = read('worker/index.js');
  const economy = read('src/economy.ts');
  const hud = read('src/adventure-hud.ts');
  const rewards = read('src/coin-rewards.ts');
  assert.match(worker, /from "\.\/progression\.js"/);
  assert.ok(worker.includes('/api/progression/earn'));
  assert.ok(worker.includes('/api/progression/daily'));
  assert.match(worker, /const allowed = \["character", "look", "health", "energy"/);
  assert.ok(!worker.includes('"look", "level", "xp", "health"'));
  assert.match(economy, /'\/api\/progression\/earn'/);
  assert.match(economy, /'\/api\/progression\/daily'/);
  assert.match(economy, /async claimDaily\(\)/);
  assert.match(hud, /titleForLevel/);
  assert.match(hud, /e\.claimDaily\(\)/);
  assert.match(rewards, /earnXp/);
});
