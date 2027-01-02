import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  MAX_MANUAL_SLOTS, MAX_AUTO_BACKUPS, AUTO_BACKUP_INTERVAL_MS, cleanSlotName, backupMeta,
  backupsToDelete, shouldAutoBackup, parseSnapshot, mergeRestoredProfile
} from '../worker/recovery.js';
import { createRecoveryClient } from '../src/recovery.ts';
import { claimCampaignReward, syncCampaign } from '../worker/campaign.js';
import { syncAchievements, awardXp, claimDaily } from '../worker/progression.js';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const rid = (id) => 'req-' + `${id}`.padEnd(8, '0');

const current = () => ({
  id: 'p1', name: 'Maya', guest: false, created: 10, schemaVersion: 2,
  coins: 500, currencies: { coins: 500, pearls: 3 },
  inventory: { 'flower-seeds': 4, 'garden-vegetable': 2 }, equipment: { accessory: 'festival-scarf' },
  lot: 2, house: 'regular', ownedHouses: ['regular'], furniture: [], friends: ['f2'],
  invites: [], visitor: 'public', character: 'hero-sword-0', look: { archetype: 'fairy' },
  health: 80, energy: 70, preferences: { music: false }, x: 10, y: 1.12, z: 20, rot: 0,
  discovered: ['bayanihan', 'farm'], worldDiscovered: ['bayanihan', 'farm'],
  title: 'villager', level: 5, xp: 350,
  achievements: ['first-steps'], campaign: { completed: ['ch01-01'], claimed: ['ch01-01'], counters: { trade: 2 }, startedAt: 1 },
  lastDailyDay: 5, dailyStreak: 2, dailyQuests: { day: 5, counts: { 'garden-harvest': 2 }, claimed: ['harvest-3'] },
  lastXp: { 'garden-harvest': 900 }, lastErrands: { 'errand-vendor': 800 }, recentRequests: [],
  companions: ['agila'], companionState: { version: 1, active: 'agila', xp: { agila: 120 }, wins: { agila: 2 }, cooldowns: {} },
  rides: ['carousel'], rideState: { version: 1, counts: { carousel: 2 }, firstAt: { carousel: 100 }, lastAt: { carousel: 900 }, cooldowns: {} },
  farmingStarterGranted: true, garden: { version: 1, plots: [], harvests: 1, firstHarvestRewarded: true, recentActions: [], createdAt: 1, updatedAt: 2 },
  quests: {}
});

test('backup slots keep the newest manual and automatic saves and reject bad snapshots', () => {
  const rows = [];
  for (let i = 0; i < 6; i++) rows.push({ id: 'manual-' + i, name: 'Slot ' + i, kind: 'manual', created: i + 1 });
  for (let i = 0; i < 8; i++) rows.push({ id: 'auto-' + i, name: 'Autosave', kind: 'auto', created: i + 100 });
  const remove = backupsToDelete(rows);
  assert.equal(remove.filter((id) => id.startsWith('manual-')).length, 6 - MAX_MANUAL_SLOTS);
  assert.equal(remove.filter((id) => id.startsWith('auto-')).length, 8 - MAX_AUTO_BACKUPS);
  assert.ok(remove.includes('manual-0') && !remove.includes('manual-5'));
  assert.ok(remove.includes('auto-0') && !remove.includes('auto-7'));
  assert.equal(backupsToDelete(rows.slice(0, 3)).length, 0);
  assert.equal(cleanSlotName('  <Hello>  World!!  '), 'Hello World');
  assert.equal(cleanSlotName(''), 'Save');
  assert.equal(parseSnapshot('{"id":"p1"}').id, 'p1');
  assert.equal(parseSnapshot('not json'), null);
  assert.equal(parseSnapshot('{"name":"no id"}'), null);
  assert.equal(shouldAutoBackup([], 1000), true);
  const recent = [{ kind: 'auto', created: 1000 }];
  assert.equal(shouldAutoBackup(recent, 1000 + AUTO_BACKUP_INTERVAL_MS - 1), false);
  assert.equal(shouldAutoBackup(recent, 1000 + AUTO_BACKUP_INTERVAL_MS), true);
  assert.deepEqual(Object.keys(backupMeta({ id: 'a', name: 'n', kind: 'weird', created: '5' })).sort(), ['createdAt', 'id', 'kind', 'name']);
  assert.equal(backupMeta({ id: 'a', kind: 'weird', created: 5 }).kind, 'manual');
});

test('safe restore keeps wallet, items, property and reward ledgers from the current record', () => {
  const now = current();
  const snapshot = current();
  snapshot.character = 'explorer'; snapshot.look = { archetype: 'hero-sword-0' };
  snapshot.preferences = { music: true }; snapshot.x = 40; snapshot.z = 60; snapshot.health = 100; snapshot.energy = 100;
  snapshot.discovered = ['bayanihan', 'farm', 'market', 'festival']; snapshot.worldDiscovered = snapshot.discovered;
  snapshot.coins = 10; snapshot.currencies = { coins: 10, pearls: 0 };
  snapshot.inventory = { 'flower-seeds': 99 }; snapshot.equipment = { accessory: 'other' };
  snapshot.lot = null; snapshot.house = null; snapshot.friends = [];
  snapshot.campaign = { completed: [], claimed: [], counters: {}, startedAt: 0 };
  snapshot.achievements = []; snapshot.dailyQuests = { day: -1, counts: {}, claimed: [] };
  snapshot.companionState = { version: 1, active: 'aso', xp: { agila: 40, aso: 200 }, wins: { agila: 1, aso: 4 }, cooldowns: {} };
  snapshot.rides = ['carousel', 'banca'];
  snapshot.rideState = { version: 1, counts: { carousel: 1, banca: 3 }, firstAt: { carousel: 50, banca: 300 }, lastAt: { carousel: 50, banca: 500 }, cooldowns: {} };
  const merged = mergeRestoredProfile(now, snapshot);
  // Appearance, preferences, position and game progress restore safely.
  assert.equal(merged.character, 'explorer');
  assert.deepEqual(merged.look, { archetype: 'hero-sword-0' });
  assert.deepEqual(merged.preferences, { music: true });
  assert.equal(merged.x, 40); assert.equal(merged.z, 60);
  assert.deepEqual(merged.discovered, ['bayanihan', 'farm', 'market', 'festival']);
  assert.equal(merged.companionState.active, 'aso');
  assert.equal(merged.companionState.xp.aso, 200);
  assert.equal(merged.companionState.xp.agila, 120, 'companion XP never moves backward');
  assert.equal(merged.companionState.wins.aso, 4);
  assert.equal(merged.companionState.wins.agila, 2);
  assert.deepEqual(merged.rides, ['carousel', 'banca']);
  assert.equal(merged.rideState.counts.banca, 3);
  assert.equal(merged.rideState.counts.carousel, 2);
  // Wallet, items, property, identities and reward ledgers stay current.
  assert.equal(merged.id, 'p1'); assert.equal(merged.name, 'Maya');
  assert.equal(merged.coins, 500); assert.deepEqual(merged.currencies, { coins: 500, pearls: 3 });
  assert.deepEqual(merged.inventory, { 'flower-seeds': 4, 'garden-vegetable': 2 });
  assert.deepEqual(merged.equipment, { accessory: 'festival-scarf' });
  assert.equal(merged.lot, 2); assert.equal(merged.house, 'regular');
  assert.deepEqual(merged.achievements, ['first-steps']);
  assert.deepEqual(merged.campaign.claimed, ['ch01-01']);
  assert.deepEqual(merged.dailyQuests.claimed, ['harvest-3']);
  assert.equal(merged.coins, current().coins);
  // Replaying one-time rewards after a restore cannot pay again.
  const player = JSON.parse(JSON.stringify(merged));
  syncCampaign(player, 5000);
  assert.equal(claimCampaignReward(player, 'ch01-01', 6000, rid('claim')).ok, false);
  assert.equal(syncAchievements(player).includes('first-steps'), false);
  const dailyAgain = claimDaily(player, 5 * 86400000 + 1000, rid('daily'));
  assert.equal(dailyAgain.ok, false);
});

test('interrupted reward save can be retried once without a duplicate payout', () => {
  const player = current();
  player.recentRequests = [];
  const first = awardXp(player, 'errand-vendor', undefined, 100000, rid('errand'));
  assert.equal(first.ok, true);
  const coins = player.coins;
  const xp = player.xp;
  // Simulate a lost response: reload the saved JSON and retry the same request.
  const reloaded = JSON.parse(JSON.stringify(player));
  const retry = awardXp(reloaded, 'errand-vendor', undefined, 100000 + 60000, rid('errand'));
  assert.equal(retry.duplicate, true);
  assert.equal(retry.xp, first.xp);
  assert.equal(reloaded.coins, coins);
  assert.equal(reloaded.xp, xp);
  // A new request ID still follows the server cooldown.
  const other = awardXp(reloaded, 'errand-vendor', undefined, 100000 + 1000, rid('errand2'));
  assert.equal(other.ok, false);
  assert.equal(other.retry, true);
});

test('recovery client lists, saves and restores through authenticated endpoints', async () => {
  const originalFetch = globalThis.fetch;
  const calls = [];
  let applied = 0;
  const economy = {
    state: { session: { token: 'token-1', player: { id: 'p1' } } },
    applyServerState() { applied += 1; }
  };
  globalThis.fetch = async (url, init) => {
    calls.push({ url, init });
    const body = init.body ? JSON.parse(init.body) : {};
    const data = url === '/api/save/slots' && init.method === 'GET'
      ? { ok: true, slots: [{ id: 's1', name: 'Cloud 1', kind: 'manual', createdAt: 100 }] }
      : url === '/api/save/slots'
        ? { ok: true, slot: { id: 's2', name: body.name, kind: 'manual', createdAt: 200 }, slots: [] }
        : { ok: true, player: { id: 'p1' }, wallet: { coins: 5, currencies: { coins: 5 } }, inventory: {}, equipment: {}, slots: [] };
    return new Response(JSON.stringify(data), { status: 200, headers: { 'content-type': 'application/json' } });
  };
  try {
    const client = createRecoveryClient(economy);
    const slots = await client.list();
    assert.equal(slots.length, 1);
    const saved = await client.save('Cloud 2');
    assert.equal(saved.ok, true);
    const restored = await client.restore('s1');
    assert.equal(restored.ok, true);
    assert.equal(applied, 1);
    assert.equal(calls[0].url, '/api/save/slots');
    assert.equal(calls[0].init.headers.authorization, 'Bearer token-1');
    const saveBody = JSON.parse(calls[1].init.body);
    const restoreBody = JSON.parse(calls[2].init.body);
    assert.equal(saveBody.name, 'Cloud 2');
    assert.equal(restoreBody.slotId, 's1');
    assert.match(saveBody.requestId, /^[A-Za-z0-9_-]{8,80}$/);
    assert.match(restoreBody.requestId, /^[A-Za-z0-9_-]{8,80}$/);
    const signedOut = createRecoveryClient({ state: { session: null } });
    assert.deepEqual(await signedOut.list(), []);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('worker routes, atomic save, mutex and recovery wiring are present', () => {
  const worker = read('worker/index.js');
  const economy = read('src/economy.ts');
  const hud = read('src/adventure-hud.ts');
  const pkg = JSON.parse(read('package.json'));
  assert.match(worker, /from "\.\/recovery\.js"/);
  assert.ok(worker.includes('CREATE TABLE IF NOT EXISTS player_backups'));
  for (const route of ['/api/save/slots', '/api/save/restore', '/api/account/logout', '/api/account/guest-restore']) assert.ok(worker.includes(route), route);
  assert.match(worker, /exclusive\(task\)/);
  assert.ok(worker.includes('return this.exclusive(() => this.handleFetch(request));'));
  assert.match(worker, /UPDATE guest_codes SET used=1 WHERE code_hash=\? AND used=0/);
  assert.match(worker, /transactionSync\(\(\) => \{[\s\S]*?INSERT INTO sessions/);
  assert.match(worker, /this\.storeBackup\(record, "Before restore", "before-restore", at\)/);
  assert.ok(worker.includes('mergeRestoredProfile(record, snapshot)'));
  assert.match(worker, /const allowed = \["character", "look", "health", "energy", "preferences"\]/);
  assert.ok(economy.includes('async serverSlots()'));
  assert.ok(economy.includes('async restoreServerSlot(id: string)'));
  assert.ok(hud.includes('Cloud save slots'));
  assert.ok(hud.includes('e.saveServerSlot'));
  assert.ok(hud.includes('e.restoreServerSlot'));
  assert.ok(economy.includes("'/api/account/logout'"));
  assert.ok(pkg.scripts['test:game'].includes('tests/recovery.test.mjs'));
});
