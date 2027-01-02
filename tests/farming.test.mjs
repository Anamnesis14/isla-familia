import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  PLOT_COUNT, GROW_TIME_MS, STARTER_SEEDS, SEED_ITEM, PRODUCE_ITEM,
  HARVEST_COINS, FIRST_HARVEST_BONUS, HARVEST_SEED_RETURN, HARVEST_PRODUCE,
  ensureGarden, syncGrowth, applyFarmAction, farmView
} from '../worker/farming.js';
import { createFarmingClient } from '../src/farming.ts';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const fresh = (over = {}) => ({
  id: 'p1', coins: 0, currencies: { coins: 0 }, inventory: {},
  ...over
});
const req = (id) => 'req-' + id.padEnd(8, '0');

test('starter garden grants exactly five seeds once in shared inventory', () => {
  const player = fresh();
  const first = ensureGarden(player, 1000);
  assert.equal(first.starterGranted, true);
  assert.equal(player.inventory[SEED_ITEM], STARTER_SEEDS);
  assert.equal(STARTER_SEEDS, 5);
  assert.equal(player.farmingStarterGranted, true);
  assert.equal(player.garden.plots.length, PLOT_COUNT);
  assert.equal(player.garden.plots.every((p) => p.stage === 'empty'), true);
  const view = farmView(player, 1000);
  assert.equal(view.garden.seeds, 5);
  assert.equal(view.garden.vegetables, 0);
  assert.equal(view.garden.coins, 0);
  const second = ensureGarden(player, 2000);
  assert.equal(second.starterGranted, false);
  assert.equal(player.inventory[SEED_ITEM], 5);
  // Saving and reconnecting does not grant the starter seeds again.
  const saved = JSON.parse(JSON.stringify(player));
  ensureGarden(saved, 3000);
  assert.equal(saved.inventory[SEED_ITEM], 5);
});

test('plant, water, growth and harvest use server timestamps and existing wallet and inventory', () => {
  const player = fresh();
  const plant = applyFarmAction(player, { plot: 0, action: 'plant' }, req('plant'), 1000);
  assert.equal(plant.ok, true);
  assert.equal(plant.event, 'plant');
  assert.equal(player.inventory[SEED_ITEM], 4);
  assert.equal(player.garden.plots[0].stage, 'seeded');
  assert.equal(applyFarmAction(player, { plot: 0, action: 'harvest' }, req('harvest-early'), 1500).ok, false);
  const water = applyFarmAction(player, { plot: 0, action: 'water' }, req('water'), 2000);
  assert.equal(water.ok, true);
  assert.equal(player.garden.plots[0].stage, 'growing');
  assert.equal(player.garden.plots[0].readyAt, 2000 + GROW_TIME_MS);
  const early = applyFarmAction(player, { plot: 0, action: 'harvest' }, req('harvest-wait'), 2000 + GROW_TIME_MS - 1);
  assert.equal(early.ok, false);
  assert.equal(early.code, 'wait');
  assert.ok(early.retryIn >= 1);
  assert.equal(player.inventory[PRODUCE_ITEM], undefined);
  assert.equal(player.coins, 0);
  assert.equal(farmView(player, 2000 + GROW_TIME_MS - 1).garden.plots[0].stage, 'growing');
  assert.equal(farmView(player, 2000 + GROW_TIME_MS).garden.plots[0].stage, 'ready');
  const harvest = applyFarmAction(player, { plot: 0, action: 'harvest' }, req('harvest'), 2000 + GROW_TIME_MS);
  assert.equal(harvest.ok, true);
  assert.equal(harvest.event, 'harvest');
  assert.equal(harvest.reward.coins, HARVEST_COINS + FIRST_HARVEST_BONUS);
  assert.equal(harvest.reward.firstHarvest, true);
  assert.equal(player.coins, HARVEST_COINS + FIRST_HARVEST_BONUS);
  assert.equal(player.currencies.coins, player.coins);
  assert.equal(player.inventory[PRODUCE_ITEM], HARVEST_PRODUCE);
  assert.equal(player.inventory[SEED_ITEM], 4 + HARVEST_SEED_RETURN);
  assert.equal(player.garden.harvests, 1);
  assert.equal(player.garden.plots[0].stage, 'empty');
  // Second harvest pays no first-harvest bonus.
  assert.equal(applyFarmAction(player, { plot: 0, action: 'plant' }, req('plant-2'), 20000).ok, true);
  assert.equal(applyFarmAction(player, { plot: 0, action: 'water' }, req('water-2'), 20001).ok, true);
  const second = applyFarmAction(player, { plot: 0, action: 'harvest' }, req('harvest-2'), 20001 + GROW_TIME_MS);
  assert.equal(second.ok, true);
  assert.equal(second.reward.coins, HARVEST_COINS);
  assert.equal(second.reward.firstHarvest, false);
  assert.equal(player.coins, HARVEST_COINS + FIRST_HARVEST_BONUS + HARVEST_COINS);
});

test('duplicate harvest and repeated request IDs never pay or add items twice', () => {
  const player = fresh();
  applyFarmAction(player, { plot: 1, action: 'plant' }, req('plant'), 1000);
  applyFarmAction(player, { plot: 1, action: 'water' }, req('water'), 1001);
  const at = 1001 + GROW_TIME_MS;
  const harvestId = req('harvest');
  const first = applyFarmAction(player, { plot: 1, action: 'harvest' }, harvestId, at);
  assert.equal(first.ok, true);
  const coins = player.coins;
  const seeds = player.inventory[SEED_ITEM];
  const produce = player.inventory[PRODUCE_ITEM];
  const replay = applyFarmAction(player, { plot: 1, action: 'harvest' }, harvestId, at + 1);
  assert.equal(replay.ok, true);
  assert.equal(replay.duplicate, true);
  assert.equal(replay.reward.coins, first.reward.coins);
  assert.equal(player.coins, coins);
  assert.equal(player.inventory[SEED_ITEM], seeds);
  assert.equal(player.inventory[PRODUCE_ITEM], produce);
  assert.equal(player.garden.harvests, 1);
  // A new request ID on the now-empty plot fails and changes nothing.
  const second = applyFarmAction(player, { plot: 1, action: 'harvest' }, req('harvest-3'), at + 2);
  assert.equal(second.ok, false);
  assert.equal(player.coins, coins);
  assert.equal(player.inventory[PRODUCE_ITEM], produce);
  // Duplicate plant request does not consume a second seed.
  const plant = applyFarmAction(player, { plot: 2, action: 'plant' }, req('plant-dup'), at + 3);
  assert.equal(plant.ok, true);
  const seedsAfterPlant = player.inventory[SEED_ITEM];
  const plantAgain = applyFarmAction(player, { plot: 2, action: 'plant' }, req('plant-dup'), at + 4);
  assert.equal(plantAgain.duplicate, true);
  assert.equal(player.inventory[SEED_ITEM], seedsAfterPlant);
  assert.equal(player.garden.plots[2].stage, 'seeded');
});

test('invalid requests fail without changing balances or plots', () => {
  const player = fresh();
  ensureGarden(player, 1000);
  const snapshot = () => JSON.stringify({ inventory: player.inventory, garden: player.garden, coins: player.coins });
  const before = snapshot();
  assert.equal(applyFarmAction(player, { plot: -1, action: 'plant' }, req('badplot'), 1100).ok, false);
  assert.equal(applyFarmAction(player, { plot: 4, action: 'plant' }, req('plot4'), 1100).ok, false);
  assert.equal(applyFarmAction(player, { plot: 0.5, action: 'plant' }, req('plot-half'), 1100).ok, false);
  assert.equal(applyFarmAction(player, { plot: 0, action: 'dig' }, req('badact'), 1100).ok, false);
  assert.equal(applyFarmAction(player, { plot: 0, action: 'plant' }, 'short', 1100).ok, false);
  assert.equal(applyFarmAction(player, { plot: 0, action: 'plant' }, '', 1100).ok, false);
  assert.equal(applyFarmAction(player, { plot: 0, action: 'water' }, req('water'), 1100).ok, false);
  assert.equal(applyFarmAction(player, { plot: 0, action: 'harvest' }, req('harvest'), 1100).ok, false);
  assert.equal(snapshot(), before);
  const noSeeds = fresh({ inventory: { [SEED_ITEM]: 0 }, farmingStarterGranted: true });
  assert.equal(applyFarmAction(noSeeds, { plot: 0, action: 'plant' }, req('plant'), 1000).code, 'no-seeds');
  assert.equal(noSeeds.inventory[SEED_ITEM], 0);
  assert.equal(noSeeds.garden.plots[0].stage, 'empty');
});

test('concurrent players stay independent and interrupted actions recover from saved player data', () => {
  const a = fresh({ id: 'a' });
  const b = fresh({ id: 'b' });
  ensureGarden(a, 1000); ensureGarden(b, 1000);
  applyFarmAction(a, { plot: 0, action: 'plant' }, req('a-plant'), 1000);
  applyFarmAction(b, { plot: 0, action: 'plant' }, req('b-plant'), 1000);
  assert.equal(a.inventory[SEED_ITEM], 4);
  assert.equal(b.inventory[SEED_ITEM], 4);
  // Save after plant (as if the client disconnected), reload, then water and harvest.
  let saved = JSON.parse(JSON.stringify(a));
  assert.equal(applyFarmAction(saved, { plot: 0, action: 'water' }, req('a-water'), 2000).ok, true);
  saved = JSON.parse(JSON.stringify(saved));
  assert.equal(saved.garden.plots[0].stage, 'growing');
  assert.equal(applyFarmAction(saved, { plot: 0, action: 'water' }, req('a-water-2'), 2001).ok, false);
  const harvest = applyFarmAction(saved, { plot: 0, action: 'harvest' }, req('a-harvest'), 2000 + GROW_TIME_MS);
  assert.equal(harvest.ok, true);
  assert.equal(b.garden.harvests, 0);
  assert.equal(b.coins, 0);
  // A retry after a lost response uses the same request ID and returns the saved outcome.
  const restored = JSON.parse(JSON.stringify(saved));
  const retry = applyFarmAction(restored, { plot: 0, action: 'harvest' }, req('a-harvest'), 2000 + GROW_TIME_MS + 500);
  assert.equal(retry.ok, true);
  assert.equal(retry.duplicate, true);
  assert.equal(restored.coins, saved.coins);
  assert.equal(restored.garden.harvests, 1);
});

test('corrupted garden saves are repaired without duplicating grantees or balances', () => {
  const player = fresh({
    coins: 42, currencies: { coins: 42 }, inventory: { [SEED_ITEM]: 3, [PRODUCE_ITEM]: 2, junk: -1 },
    farmingStarterGranted: true,
    garden: {
      version: 1, harvests: -9, firstHarvestRewarded: true,
      plots: [
        { stage: 'growing', readyAt: 5000 }, { stage: 'seeded', readyAt: null },
        { stage: 'hacked', readyAt: 'now' }, { stage: 'ready', readyAt: null }
      ],
      recentActions: [{ id: 'bad', at: 1, result: { ok: true, event: 'harvest' } }], createdAt: 10, updatedAt: 20
    }
  });
  const repaired = ensureGarden(player, 6000);
  assert.equal(repaired.starterGranted, false);
  assert.equal(player.inventory[SEED_ITEM], 3);
  assert.equal(player.inventory[PRODUCE_ITEM], 2);
  assert.equal(player.garden.harvests, 0);
  assert.equal(player.garden.plots[0].stage, 'ready');
  assert.equal(player.garden.plots[1].stage, 'seeded');
  assert.equal(player.garden.plots[2].stage, 'empty');
  assert.equal(player.garden.plots[3].stage, 'ready');
  assert.equal(player.garden.recentActions.length, 0);
  const broken = fresh({ farmingStarterGranted: true, inventory: { [SEED_ITEM]: 1 }, garden: { version: 9, plots: [] } });
  ensureGarden(broken, 1000);
  assert.equal(broken.garden.plots.length, PLOT_COUNT);
  assert.equal(broken.inventory[SEED_ITEM], 1);
  assert.equal(syncGrowth(broken.garden, 2000), false);
});

test('client farming service sends authenticated requests and applies server snapshots', async () => {
  const originalFetch = globalThis.fetch;
  const calls = [];
  let applied = 0;
  const economy = {
    state: { session: { token: 'token-1', player: { id: 'p1' } } },
    applyFarmResult() { applied += 1; }
  };
  let next = {
    ok: true, garden: { version: 1, seeds: 5, vegetables: 0, coins: 0, harvests: 0, firstHarvestRewarded: false, plots: Array.from({ length: 4 }, () => ({ stage: 'empty', readyAt: null })) }, serverNow: 1000
  };
  globalThis.fetch = async (url, init) => {
    calls.push({ url, init });
    if (url === '/api/farming/action') {
      const body = JSON.parse(init.body);
      next = { ...next, event: body.action, garden: { ...next.garden, seeds: 4 }, serverNow: 2000, inventory: { [SEED_ITEM]: 4 }, wallet: { coins: 0, currencies: { coins: 0 } }, player: { id: 'p1' } };
    }
    return new Response(JSON.stringify(next), { status: 200, headers: { 'content-type': 'application/json' } });
  };
  try {
    const client = createFarmingClient(economy);
    const loaded = await client.load();
    assert.equal(loaded.garden.seeds, 5);
    const planted = await client.act(0, 'plant');
    assert.equal(planted.ok, true);
    assert.equal(calls[0].url, '/api/farming');
    assert.equal(calls[0].init.method, 'GET');
    assert.equal(calls[0].init.headers.authorization, 'Bearer token-1');
    const action = calls[1];
    assert.equal(action.url, '/api/farming/action');
    assert.equal(action.init.method, 'POST');
    const body = JSON.parse(action.init.body);
    assert.equal(body.plot, 0);
    assert.equal(body.action, 'plant');
    assert.match(body.requestId, /^[A-Za-z0-9_-]{8,80}$/);
    assert.equal(applied, 2);
    const signedOut = createFarmingClient({ state: { session: null } });
    assert.equal(await signedOut.load(), null);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('worker routes, client wiring, catalogs and checklist are present', () => {
  const worker = read('worker/index.js');
  const gameplay = read('src/garden-gameplay.ts');
  const main = read('src/main.ts');
  const economy = read('src/economy.ts');
  const clientCatalog = read('src/item-catalog.ts');
  const serverCatalog = read('worker/catalog.js');
  const pkg = JSON.parse(read('package.json'));
  const progress = read('PROGRESS.md');
  assert.match(worker, /from "\.\/farming\.js"/);
  assert.ok(worker.includes('/api/farming'));
  assert.ok(worker.includes('/api/farming/action'));
  assert.ok(worker.includes('Garden rewards are paid by the server harvest.'));
  assert.ok(serverCatalog.includes("'garden-harvest': { coins"));
  assert.ok(clientCatalog.includes("id: 'garden-vegetable'"));
  assert.ok(serverCatalog.includes("id:'garden-vegetable'"));
  assert.ok(economy.includes('applyFarmResult'));
  assert.ok(gameplay.includes("from './farming'"));
  assert.ok(!gameplay.includes('localStorage'));
  assert.ok(main.includes('createFamilyGarden(scene, player, undefined, economy)'));
  assert.ok(pkg.scripts['test:game'].includes('tests/farming.test.mjs'));
  assert.ok(progress.includes('Server-owned farming') || progress.includes('server-owned farming') || progress.includes('Server-owned family garden'));
});


test('garden XP cannot be claimed through the legacy progression endpoint', () => {
  const worker = read('worker/index.js');
  const earn = worker.slice(worker.indexOf('/api/progression/earn'), worker.indexOf('/api/progression/daily'));
  assert.match(earn, /source === "garden-harvest".*409/);
  assert.ok(earn.indexOf('source === "garden-harvest"') < earn.indexOf('awardXp('));
});
