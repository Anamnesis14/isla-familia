import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  earnedTitles, chooseTitle, syncAchievements, achievementsView, ACHIEVEMENTS,
  recordDailyQuest, dailyQuestsView, claimQuest, DAILY_QUESTS, awardXp
} from '../worker/progression.js';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

test('server titles and achievements check the player and pay rewards once', () => {
  const player = {
    level: 5, xp: 0, coins: 0, currencies: { coins: 0 }, achievements: [],
    discovered: ['a', 'b', 'c', 'd', 'e', 'f', 'g'], lot: 2, friends: ['friend']
  };
  assert.equal(earnedTitles(1).length, 1);
  assert.equal(chooseTitle(player, 'hero').ok, false);
  assert.equal(chooseTitle(player, 'villager').ok, true);
  assert.equal(player.title, 'villager');
  const unlocked = syncAchievements(player);
  for (const id of ['first-steps', 'village-walker', 'seven-villages', 'home-owner', 'first-friend']) {
    assert.ok(unlocked.includes(id), 'missing unlock ' + id);
  }
  assert.ok(!unlocked.includes('island-explorer'));
  assert.ok(player.coins > 0);
  assert.equal(syncAchievements(player).length, 0);
  assert.equal(achievementsView(player).find((a) => a.id === 'home-owner').unlocked, true);
  assert.equal(achievementsView(player).find((a) => a.id === 'island-explorer').unlocked, false);
  assert.ok(ACHIEVEMENTS.length >= 6);
});

test('server daily quests track XP sources, pay once per day and reset next day', () => {
  const player = { level: 1, xp: 0, coins: 0, currencies: { coins: 0 }, achievements: [], lastXp: {} };
  const day1 = 100 * 86400000;
  assert.equal(awardXp(player, 'garden-harvest', undefined, day1).ok, true);
  assert.equal(awardXp(player, 'garden-harvest', undefined, day1 + 40000).ok, true);
  assert.equal(awardXp(player, 'garden-harvest', undefined, day1 + 80000).ok, true);
  const quests = dailyQuestsView(player, day1 + 90000);
  assert.equal(quests.find((q) => q.id === 'harvest-3').progress, 3);
  assert.equal(quests.find((q) => q.id === 'harvest-3').complete, true);
  assert.equal(claimQuest(player, 'fish-2', day1 + 90000).ok, false);
  assert.equal(claimQuest(player, 'nope', day1 + 90000).ok, false);
  const claim = claimQuest(player, 'harvest-3', day1 + 90000);
  assert.equal(claim.ok, true);
  assert.ok(claim.coins > 0);
  assert.equal(claimQuest(player, 'harvest-3', day1 + 90000).ok, false);
  recordDailyQuest(player, 'fishing-catch', day1 + 95000);
  assert.equal(dailyQuestsView(player, day1 + 95000).find((q) => q.id === 'fish-2').progress, 1);
  assert.equal(dailyQuestsView(player, day1 + 86400000).find((q) => q.id === 'harvest-3').progress, 0);
  assert.ok(DAILY_QUESTS.length >= 3);
});

test('worker and client wire titles, achievements, daily quests and save slots', () => {
  const worker = read('worker/index.js');
  const economy = read('src/economy.ts');
  const hud = read('src/adventure-hud.ts');
  assert.ok(worker.includes('/api/progression/title'));
  assert.ok(worker.includes('/api/progression/quests/claim'));
  assert.ok(worker.includes('syncAchievements(player)'));
  assert.match(worker, /title: "",/);
  assert.match(economy, /'\/api\/progression\/title'/);
  assert.match(economy, /'\/api\/progression\/quests\/claim'/);
  assert.match(economy, /async progressionInfo\(\)/);
  assert.match(economy, /saveSlot\(name: string\)/);
  assert.match(economy, /restoreSlot\(id: string\)/);
  assert.match(economy, /from '\.\/save-slots'/);
  assert.match(hud, /e\.progressionInfo/);
  assert.match(hud, /e\.setTitle\(/);
  assert.match(hud, /e\.claimQuest\(/);
  assert.match(hud, /e\.saveSlot\(/);
  assert.match(hud, /e\.restoreSlot\(/);
});
