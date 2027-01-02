import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  CAMPAIGN_CHAPTERS, CAMPAIGN_OBJECTIVES, CAMPAIGN_OBJECTIVE_COUNT, CAMPAIGN_CHAPTER_COUNT,
  CAMPAIGN_METRIC_LABELS, nextCampaignObjective
} from '../src/umbra-campaign.ts';
import {
  campaignView, syncCampaign, recordCampaignEvent, claimCampaignReward, CAMPAIGN_EVENT_TYPES
} from '../worker/campaign.js';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

const fresh = (over = {}) => ({
  id: 'p1', level: 1, xp: 0, coins: 0, currencies: { coins: 0 },
  discovered: [], achievements: [], friends: [], title: '', lot: null, house: null,
  campaign: { completed: [], claimed: [], counters: {}, startedAt: 0 },
  ...over
});

const ALL_COUNTERS = {
  'field-kill': 20, 'boss-kill': 3, 'trade': 3, 'duel-win': 1,
  'garden-harvest': 10, 'fishing-catch': 5, 'errand-vendor': 3,
  'arnis-practice': 2, 'delivery-complete': 1, 'reef-dive': 1
};

test('story structure has 10 chapters, 40 ordered objectives and no daily locks', () => {
  assert.equal(CAMPAIGN_CHAPTER_COUNT, 10);
  assert.equal(CAMPAIGN_OBJECTIVE_COUNT, 40);
  assert.equal(CAMPAIGN_CHAPTERS.length, 10);
  assert.equal(CAMPAIGN_OBJECTIVES.length, 40);
  assert.equal(new Set(CAMPAIGN_OBJECTIVES.map((o) => o.id)).size, 40);
  assert.equal(new Set(CAMPAIGN_OBJECTIVES.map((o) => o.order)).size, 40);
  for (const chapter of CAMPAIGN_CHAPTERS) {
    assert.equal(chapter.objectives.length, 4, chapter.id);
    assert.ok(chapter.title && chapter.message && chapter.summary, chapter.id);
    for (const objective of chapter.objectives) {
      assert.ok(CAMPAIGN_METRIC_LABELS[objective.metric], objective.id);
      assert.ok(objective.target > 0 && objective.reward.coins > 0 && objective.reward.xp > 0, objective.id);
      assert.ok(!/day|daily|streak|wait until/i.test(objective.metric), objective.id);
      assert.ok(!/tomorrow|next day|wait a day/i.test(objective.description + ' ' + objective.title), objective.id);
      assert.equal(CAMPAIGN_EVENT_TYPES.has(objective.metric) || ['discovered', 'level', 'achievements', 'friends', 'lot', 'house', 'title'].includes(objective.metric), true, objective.id);
    }
  }
});

test('fresh player starts chapter one and cannot skip objectives', () => {
  const player = fresh();
  const view = campaignView(player, 1000);
  assert.equal(view.done, 0);
  assert.equal(view.percent, 0);
  assert.equal(view.current.id, 'ch01-01');
  assert.equal(view.chapters[0].status, 'active');
  assert.equal(view.chapters[1].status, 'locked');
  assert.equal(nextCampaignObjective([]).id, 'ch01-01');
  const sync = syncCampaign(player, 1000);
  assert.deepEqual(sync.completed, []);
  assert.equal(player.campaign.startedAt, 1000);
});

test('objectives complete in order from verified state and events, with one-time rewards', () => {
  const player = fresh({
    discovered: ['bayanihan', 'farm'], level: 2, xp: 100, achievements: ['first-steps']
  });
  syncCampaign(player, 2000);
  assert.deepEqual(player.campaign.completed, ['ch01-01', 'ch01-02']);
  const before = player.coins;
  const claim = claimCampaignReward(player, 'ch01-01', 2100);
  assert.equal(claim.ok, true);
  assert.equal(claim.coins, 25);
  assert.equal(claim.xp, 10);
  assert.equal(player.coins, before + 25);
  assert.equal(player.currencies.coins, player.coins);
  assert.equal(claimCampaignReward(player, 'ch01-01', 2200).ok, false);
  assert.equal(claimCampaignReward(player, 'ch02-01', 2200).ok, false);
  assert.equal(claimCampaignReward(player, 'missing', 2200).ok, false);
  const event = recordCampaignEvent(player, 'field-kill', 1, 2300);
  assert.equal(event.ok, true);
  assert.deepEqual(event.completed, ['ch01-03', 'ch01-04']);
  assert.equal(player.campaign.completed.length, 4);
  assert.equal(campaignView(player, 2400).current.id, 'ch02-01');
});

test('returning player catches up through all 40 objectives without waiting', () => {
  const player = fresh({
    level: 25, xp: 26000, discovered: ['bayanihan', 'farm', 'fishing', 'market', 'forest', 'festival', 'fighting'],
    achievements: ['a', 'b', 'c', 'd', 'e', 'f'], friends: ['f1', 'f2', 'f3'], lot: 3, house: 'bahay', title: 'hero',
    campaign: { completed: [], claimed: [], counters: { ...ALL_COUNTERS }, startedAt: 0 }
  });
  const result = syncCampaign(player, 5000);
  assert.equal(result.completed.length, 40);
  assert.equal(player.campaign.completed.length, 40);
  assert.equal(result.view.done, 40);
  assert.equal(result.view.percent, 100);
  assert.equal(result.view.current, null);
  assert.equal(result.view.chapters.every((chapter) => chapter.done === 4), true);
  assert.equal(result.view.chapters[0].status, 'ready');
  // Re-syncing is idempotent and does not pay rewards by itself.
  const coins = player.coins;
  syncCampaign(player, 6000);
  assert.equal(player.campaign.completed.length, 40);
  assert.equal(player.coins, coins);
  // Claiming each completed objective pays exactly once.
  for (const objective of CAMPAIGN_OBJECTIVES) {
    assert.equal(claimCampaignReward(player, objective.id, 7000).ok, true, objective.id);
  }
  assert.equal(campaignView(player, 7100).chapters.every((chapter) => chapter.status === 'complete'), true);
  for (const objective of CAMPAIGN_OBJECTIVES) assert.equal(claimCampaignReward(player, objective.id, 7200).ok, false);
});

test('campaign state is sanitized, rejects unknown events and persists by JSON', () => {
  const player = fresh({ campaign: { completed: ['ch01-01', 'bad-id', 'ch01-01'], claimed: ['bad-id'], counters: { trade: 2, day: 99, 'field-kill': -5 }, startedAt: 0 } });
  const eventBad = recordCampaignEvent(player, 'day', 1, 3000);
  assert.equal(eventBad.ok, false);
  recordCampaignEvent(player, 'trade', 1, 3100);
  assert.equal(player.campaign.counters.trade, 3);
  assert.equal(player.campaign.counters.day, undefined);
  assert.deepEqual(player.campaign.completed, ['ch01-01']);
  assert.deepEqual(player.campaign.claimed, []);
  assert.equal(player.campaign.counters['field-kill'], 0);
  const restored = JSON.parse(JSON.stringify(player));
  syncCampaign(restored, 4000);
  assert.equal(restored.campaign.completed.includes('ch01-01'), true);
  assert.equal(restored.campaign.counters.trade, 3);
});

test('campaign routes, event hooks and client wiring are present', () => {
  const worker = read('worker/index.js');
  const economy = read('src/economy.ts');
  const hud = read('src/adventure-hud.ts');
  const pkg = JSON.parse(read('package.json'));
  assert.match(worker, /from "\.\/campaign\.js"/);
  assert.ok(worker.includes('/api/campaign'));
  assert.ok(worker.includes('/api/campaign/claim'));
  assert.ok(worker.includes('recordCampaignEvent('));
  assert.ok(worker.includes('claimCampaignReward('));
  assert.equal(/const allowed = \[[^\]]*"campaign"/.test(worker), false);
  assert.match(economy, /'\/api\/campaign'/);
  assert.match(economy, /'\/api\/campaign\/claim'/);
  assert.ok(economy.includes('async campaignInfo('));
  assert.ok(economy.includes('async claimCampaign('));
  assert.ok(hud.includes('campaignInfo'));
  assert.ok(hud.includes('Main story'));
  assert.ok(pkg.scripts['test:game'].includes('tests/campaign-server.test.mjs'));
});
