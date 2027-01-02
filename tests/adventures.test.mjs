import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  COMPANION_IDS, MAX_COMPANION_XP, COMPANION_WIN_COOLDOWN_MS, RIDE_COOLDOWN_MS, RIDES,
  ensureAdventures, companionView, rideView, selectCompanion, recordCompanionWin, recordRide
} from '../worker/adventures.js';
import {
  normalizeProgression, awardXp, claimDaily, claimQuest, syncAchievements, dailyQuestsView,
  findRecentRequest, MAX_XP
} from '../worker/progression.js';
import { claimCampaignReward, recordCampaignEvent, syncCampaign } from '../worker/campaign.js';
import { createAdventuresClient } from '../src/adventures.ts';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const rid = (id) => 'req-' + `${id}`.padEnd(8, '0');
const fresh = (over = {}) => ({
  id: 'p1', level: 1, xp: 0, coins: 0, currencies: { coins: 0 }, inventory: {},
  companions: [], rides: [], achievements: [], discovered: [], friends: [],
  lastXp: {}, lastErrands: {}, lastDailyDay: -1, dailyStreak: 0,
  dailyQuests: { day: -1, counts: {}, claimed: [] },
  campaign: { completed: [], claimed: [], counters: {}, startedAt: 0 },
  companionState: null, rideState: null, recentRequests: [],
  ...over
});

test('companion selection is validated and stored on the server record', () => {
  const player = fresh();
  assert.equal(selectCompanion(player, 'nope', rid('select'), 1000).ok, false);
  assert.equal(selectCompanion(player, 'agila', 'short', 1000).ok, false);
  const picked = selectCompanion(player, 'agila', rid('select'), 1000);
  assert.equal(picked.ok, true);
  assert.equal(picked.active, 'agila');
  assert.equal(player.companionState.active, 'agila');
  assert.ok(player.companions.includes('agila'));
  assert.equal(COMPANION_IDS.includes('agila'), true);
  const view = companionView(player, 1000);
  assert.equal(view.active, 'agila');
  assert.equal(view.companions.length, COMPANION_IDS.length);
  const saved = JSON.parse(JSON.stringify(player));
  ensureAdventures(saved, 2000);
  assert.equal(saved.companionState.active, 'agila');
  // Replaying the same request returns the first result and does not change state.
  assert.equal(selectCompanion(saved, 'pusa', rid('select-new'), 1500).ok, true);
  const replay = selectCompanion(saved, 'agila', rid('select'), 1600);
  assert.equal(saved.companionState.active, 'pusa');
  assert.equal(replay.duplicate, true);
  assert.equal(replay.petId, 'agila');
});

test('companion battle XP comes from the wild catalog, respects cooldown and replays once', () => {
  const player = fresh();
  assert.equal(recordCompanionWin(player, 'agila', 'daga', rid('win'), 1000).ok, false, 'needs active companion');
  selectCompanion(player, 'agila', rid('select'), 1000);
  assert.equal(recordCompanionWin(player, 'agila', 'fake-wild', rid('badwild'), 2000).ok, false);
  assert.equal(recordCompanionWin(player, 'not-a-pet', 'daga', rid('badpet'), 2000).ok, false);
  const win = recordCompanionWin(player, 'agila', 'daga', rid('win'), 2000);
  assert.equal(win.ok, true);
  assert.ok(win.gained > 0);
  assert.equal(player.companionState.xp.agila, win.gained);
  assert.equal(player.companionState.wins.agila, 1);
  assert.equal(win.companion.level, 1);
  // Same request replay never adds XP or a second win.
  const replay = recordCompanionWin(player, 'agila', 'daga', rid('win'), 2500);
  assert.equal(replay.duplicate, true);
  assert.equal(player.companionState.xp.agila, win.gained);
  assert.equal(player.companionState.wins.agila, 1);
  // Same wild again is blocked until the server cooldown ends.
  const early = recordCompanionWin(player, 'agila', 'daga', rid('early'), 2100);
  assert.equal(early.ok, false);
  assert.equal(early.retry, true);
  assert.equal(early.retryIn, Math.ceil(COMPANION_WIN_COOLDOWN_MS / 1000));
  const after = recordCompanionWin(player, 'agila', 'daga', rid('after'), 2000 + COMPANION_WIN_COOLDOWN_MS);
  assert.equal(after.ok, true);
  assert.equal(player.companionState.wins.agila, 2);
  // Another companion must be selected first.
  selectCompanion(player, 'aso', rid('select2'), 12000);
  const wrong = recordCompanionWin(player, 'agila', 'sawa', rid('wrong'), 12000);
  assert.equal(wrong.ok, false);
  assert.match(wrong.error, /Choose that companion/);
  // XP is capped at max level.
  player.companionState.xp.agila = MAX_COMPANION_XP;
  selectCompanion(player, 'agila', rid('select3'), 30000);
  const capped = recordCompanionWin(player, 'agila', 'sawa', rid('cap'), 30000);
  assert.equal(capped.ok, true);
  assert.equal(capped.gained, 0);
  assert.equal(player.companionState.xp.agila, MAX_COMPANION_XP);
  // Saved data survives reconnect without losing the companion or its level.
  const restored = JSON.parse(JSON.stringify(player));
  ensureAdventures(restored, 40000);
  assert.equal(restored.companionState.xp.agila, MAX_COMPANION_XP);
  assert.equal(restored.companionState.active, 'agila');
});

test('ride progression counts rides once, blocks rapid repeats and survives reconnects', () => {
  const player = fresh();
  assert.equal(recordRide(player, 'unknown-ride', rid('ride'), 1000).ok, false);
  assert.equal(recordRide(player, RIDES[0].id, 'short', 1000).ok, false);
  const first = recordRide(player, 'grand-ferris-wheel', rid('ride'), 1000);
  assert.equal(first.ok, true);
  assert.equal(first.firstTime, true);
  assert.deepEqual(player.rides, ['grand-ferris-wheel']);
  assert.equal(player.rideState.counts['grand-ferris-wheel'], 1);
  const replay = recordRide(player, 'grand-ferris-wheel', rid('ride'), 1100);
  assert.equal(replay.duplicate, true);
  assert.equal(player.rideState.counts['grand-ferris-wheel'], 1);
  const early = recordRide(player, 'grand-ferris-wheel', rid('rapid'), 1000 + RIDE_COOLDOWN_MS - 1);
  assert.equal(early.ok, false);
  assert.equal(early.retry, true);
  const second = recordRide(player, 'grand-ferris-wheel', rid('ride2'), 1000 + RIDE_COOLDOWN_MS);
  assert.equal(second.ok, true);
  assert.equal(second.firstTime, false);
  assert.equal(player.rideState.counts['grand-ferris-wheel'], 2);
  recordRide(player, 'village-jeepney', rid('jeep'), 10000);
  const view = rideView(player, 10000);
  assert.equal(view.total, 2);
  assert.equal(view.rides.find((ride) => ride.id === 'village-jeepney').completed, true);
});

test('corrupted companion and ride saves are repaired without keeping forged values', () => {
  const player = fresh({
    companions: ['agila', 'fake', 'agila'],
    companionState: {
      active: 'not-real',
      xp: { agila: -50, pusa: 'lots', fake: 9999 },
      wins: { agila: -2, fake: 10 },
      cooldowns: { daga: 9e99, fake: 100 }
    },
    rides: ['carousel', 'not-a-ride', 'carousel'],
    rideState: { counts: { carousel: -4, fake: 9 }, firstAt: { carousel: 999999 }, lastAt: { carousel: -1 } }
  });
  const { changed } = ensureAdventures(player, 5000);
  assert.equal(changed, true);
  assert.deepEqual(player.companions, ['agila']);
  assert.equal(player.companionState.active, '');
  assert.equal(player.companionState.xp.agila, 0);
  assert.equal(player.companionState.xp.fake, undefined);
  assert.equal(player.companionState.wins.agila, 0);
  assert.equal(player.companionState.cooldowns.daga, undefined);
  assert.deepEqual(player.rides, ['carousel']);
  assert.equal(player.rideState.counts.carousel, 1);
  assert.equal(player.rideState.firstAt.carousel, undefined);
});

test('progression repair strips forged achievements, future timestamps and client quest objects', () => {
  const player = fresh({
    xp: 999999999, level: 50, coins: 50, title: 'celestial-guardian',
    achievements: ['first-steps', 'forged-badge', 'first-steps'],
    discovered: ['bayanihan', 'farm', 'fake-place'],
    lastXp: { 'garden-harvest': 9e99, 'fake-source': 100, 'fishing-catch': 500 },
    lastErrands: { 'errand-vendor': 9e99, 'garden-harvest': 200 },
    dailyQuests: { day: 10, counts: { 'garden-harvest': 2, hacked: 50 }, claimed: ['harvest-3', 'free-money'] },
    recentRequests: [{ scope: 'x', id: 'short', at: 1, result: {} }, { scope: 'xp:garden-harvest', id: rid('valid'), at: 4000, result: { ok: true } }],
    quests: { 'fake-quest': 'claimed' }
  });
  const changed = normalizeProgression(player, 5000);
  assert.equal(changed, true);
  assert.equal(player.level, 50);
  assert.equal(player.xp, MAX_XP);
  assert.equal(player.title, 'celestial-guardian');
  assert.deepEqual(player.achievements, ['first-steps']);
  assert.deepEqual(player.lastXp, { 'fishing-catch': 500 });
  assert.deepEqual(player.lastErrands, { 'garden-harvest': 200 });
  assert.deepEqual(player.dailyQuests.claimed, ['harvest-3']);
  assert.equal(player.dailyQuests.counts.hacked, undefined);
  assert.deepEqual(player.quests, {});
  assert.equal(player.recentRequests.length, 1);
  assert.equal(player.recentRequests[0].id, rid('valid'));
  // A forged high level with no XP falls back to the level for that XP.
  const low = fresh({ xp: 0, level: 50, title: 'celestial-guardian' });
  normalizeProgression(low, 1000);
  assert.equal(low.level, 1);
  assert.equal(low.title, '');
  assert.equal(syncAchievements(low).includes('first-steps'), false);
});

test('replayed reward requests return the saved result and never pay twice', () => {
  const player = fresh();
  const firstXp = awardXp(player, 'errand-vendor', undefined, 100000, rid('xp'));
  assert.equal(firstXp.ok, true);
  const coins = player.coins;
  const xpAfter = player.xp;
  const replayXp = awardXp(player, 'errand-vendor', undefined, 100010, rid('xp'));
  assert.equal(replayXp.duplicate, true);
  assert.equal(player.xp, xpAfter);
  assert.equal(player.coins, coins);
  assert.equal(findRecentRequest(player, 'xp:errand-vendor', rid('xp')).xp, firstXp.xp);
  // Daily reward replay returns the first coins once.
  const day = 100 * 86400000;
  const daily = claimDaily(player, day, rid('daily'));
  assert.equal(daily.ok, true);
  const coinsAfterDaily = player.coins;
  const replayDaily = claimDaily(player, day, rid('daily'));
  assert.equal(replayDaily.duplicate, true);
  assert.equal(replayDaily.coins, daily.coins);
  assert.equal(player.coins, coinsAfterDaily);
  // Daily quest replay returns the first coins once.
  const q = fresh();
  awardXp(q, 'garden-harvest', undefined, day, rid('h1'));
  awardXp(q, 'garden-harvest', undefined, day + 40000, rid('h2'));
  awardXp(q, 'garden-harvest', undefined, day + 80000, rid('h3'));
  assert.equal(dailyQuestsView(q, day + 90000).find((x) => x.id === 'harvest-3').complete, true);
  const questCoins = q.coins;
  const quest = claimQuest(q, 'harvest-3', day + 90000, rid('quest'));
  assert.equal(quest.ok, true);
  const replayQuest = claimQuest(q, 'harvest-3', day + 91000, rid('quest'));
  assert.equal(replayQuest.duplicate, true);
  assert.equal(q.coins, questCoins + quest.coins);
  // Campaign claim replay returns the first reward once.
  const c = fresh({ discovered: ['bayanihan', 'farm'], level: 2, xp: 100 });
  syncCampaign(c, 1000);
  const beforeClaim = c.coins;
  const claim = claimCampaignReward(c, 'ch01-01', 2000, rid('campaign'));
  assert.equal(claim.ok, true);
  const replayClaim = claimCampaignReward(c, 'ch01-01', 2100, rid('campaign'));
  assert.equal(replayClaim.duplicate, true);
  assert.equal(c.coins, beforeClaim + claim.coins);
  assert.equal(claimCampaignReward(c, 'ch01-01', 2200, rid('campaign2')).ok, false);
});

test('adventure client sends authenticated request IDs and applies the saved player', async () => {
  const originalFetch = globalThis.fetch;
  const calls = [];
  let applied = 0;
  const economy = {
    state: { session: { token: 'token-1', player: { id: 'p1' } } },
    applyAdventureResult() { applied += 1; }
  };
  globalThis.fetch = async (url, init) => {
    calls.push({ url, init });
    const body = init.body ? JSON.parse(init.body) : {};
    const base = { ok: true, player: { id: 'p1' }, companions: { active: body.petId || 'agila', companions: [], roster: [], totalWins: 0 }, companion: { id: body.petId || 'agila', xp: 22 } };
    return new Response(JSON.stringify(base), { status: 200, headers: { 'content-type': 'application/json' } });
  };
  try {
    const client = createAdventuresClient(economy);
    const loaded = await client.load();
    assert.equal(loaded.companions.active, 'agila');
    const selected = await client.selectCompanion('agila');
    assert.equal(selected.ok, true);
    const won = await client.companionWin('agila', 'daga');
    assert.equal(won.ok, true);
    const ride = await client.recordRide('carousel');
    assert.equal(ride.ok, true);
    assert.equal(applied, 4);
    assert.equal(calls[0].url, '/api/adventures');
    assert.equal(calls[0].init.headers.authorization, 'Bearer token-1');
    const selectBody = JSON.parse(calls[1].init.body);
    const winBody = JSON.parse(calls[2].init.body);
    const rideBody = JSON.parse(calls[3].init.body);
    assert.equal(selectBody.petId, 'agila');
    assert.equal(winBody.wildId, 'daga');
    assert.equal(rideBody.rideId, 'carousel');
    for (const body of [selectBody, winBody, rideBody]) assert.match(body.requestId, /^[A-Za-z0-9_-]{8,80}$/);
    const signedOut = createAdventuresClient({ state: { session: null } });
    assert.equal(await signedOut.load(), null);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('worker and client wire server authority for quests, achievements, companions and rides', () => {
  const worker = read('worker/index.js');
  const economy = read('src/economy.ts');
  const field = read('src/field-skills.ts');
  const expedition = read('src/expedition.ts');
  const main = read('src/main.ts');
  const hud = read('src/adventure-hud.ts');
  const pkg = JSON.parse(read('package.json'));
  assert.match(worker, /from "\.\/adventures\.js"/);
  for (const route of ['/api/adventures', '/api/adventures/companion', '/api/adventures/companion/win', '/api/adventures/ride']) assert.ok(worker.includes(route), route);
  const allowedLine = worker.slice(worker.indexOf('const allowed = ["character"'), worker.indexOf('for (const key of allowed)'));
  assert.ok(!/companions|rides|quests|achievements|discovered/.test(allowedLine), 'server-owned fields are not client-writable');
  assert.ok(worker.includes('normalizeProgression(player, at)'));
  assert.ok(worker.includes('recordCompanionWin(record'));
  assert.ok(worker.includes('recordRide(record'));
  assert.ok(field.includes('adventures.load()'));
  assert.ok(field.includes('adventures.companionWin(earnedFor, wild.id)'));
  assert.ok(field.includes('adventures?.selectCompanion(id)'));
  assert.ok(expedition.includes("onRide?.('white-horse')"));
  assert.ok(expedition.includes("onRide?.('banca')"));
  assert.ok(main.includes('createAdventuresClient(economy)'));
  assert.ok(main.includes('fieldSkills(scene,player,adventures)'));
  assert.ok(main.includes("adventures.recordRide('village-jeepney')"));
  assert.ok(economy.includes('async adventureInfo()'));
  assert.ok(hud.includes('Companions (server progression)'));
  assert.ok(pkg.scripts['test:game'].includes('tests/adventures.test.mjs'));
});
