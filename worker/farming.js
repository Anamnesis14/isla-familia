// Server-owned family garden. Plot stages, growth timestamps, seeds, produce
// and coin rewards are validated and saved on the player record. Storage is the
// existing player inventory and wallet, so logout or reconnect keeps progress.
export const PLOT_COUNT = 4;
export const GROW_TIME_MS = 15_000;
export const STARTER_SEEDS = 5;
export const SEED_ITEM = 'flower-seeds';
export const PRODUCE_ITEM = 'garden-vegetable';
export const HARVEST_COINS = 5;
export const FIRST_HARVEST_BONUS = 10;
export const HARVEST_SEED_RETURN = 2;
export const HARVEST_PRODUCE = 1;
const BALANCE_MAX = 999_999;
const RECENT_ACTIONS_MAX = 24;
const STAGES = new Set(['empty', 'seeded', 'growing', 'ready']);
const ACTIONS = new Set(['plant', 'water', 'harvest']);
const REQUEST_ID = /^[A-Za-z0-9_-]{8,80}$/;

function count(value) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(BALANCE_MAX, Math.floor(value)));
}

function freshPlot() { return { stage: 'empty', readyAt: null }; }

function freshGarden(at = 0) {
  return {
    version: 1, plots: Array.from({ length: PLOT_COUNT }, freshPlot),
    harvests: 0, firstHarvestRewarded: false, recentActions: [],
    createdAt: at, updatedAt: at
  };
}

function normalizePlot(value) {
  if (!value || typeof value !== 'object') return freshPlot();
  if (value.stage === 'seeded') return { stage: 'seeded', readyAt: null };
  if (value.stage === 'ready') return { stage: 'ready', readyAt: null };
  if (value.stage === 'growing' && typeof value.readyAt === 'number' && Number.isFinite(value.readyAt) && value.readyAt > 0) {
    return { stage: 'growing', readyAt: Math.floor(value.readyAt) };
  }
  return freshPlot();
}

function normalizeRecent(value) {
  if (!Array.isArray(value)) return [];
  return value.filter((entry) => entry && typeof entry === 'object'
    && typeof entry.id === 'string' && REQUEST_ID.test(entry.id)
    && Number.isFinite(entry.at) && entry.result && entry.result.ok === true
    && ACTIONS.has(entry.result.event))
    .slice(-RECENT_ACTIONS_MAX)
    .map((entry) => ({ id: entry.id, at: Math.floor(entry.at), event: entry.result.event, result: { ...entry.result, ok: true } }));
}

/**
 * Create or repair server garden state. The five starter seeds are granted
 * exactly once per player, in the shared inventory.
 */
export function ensureGarden(player, at = 0) {
  let changed = false;
  if (!player || typeof player !== 'object') return { garden: freshGarden(at), changed: false, starterGranted: false };
  if (!player.inventory || typeof player.inventory !== 'object' || Array.isArray(player.inventory)) {
    player.inventory = {}; changed = true;
  }
  const inventory = player.inventory;
  for (const key of [SEED_ITEM, PRODUCE_ITEM]) {
    if (!(key in inventory)) continue;
    const value = inventory[key];
    if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
      delete inventory[key]; changed = true;
    } else if (!Number.isSafeInteger(value) || value > BALANCE_MAX) {
      inventory[key] = count(value); changed = true;
    }
  }
  let starterGranted = false;
  if (player.farmingStarterGranted !== true) {
    inventory[SEED_ITEM] = Math.min(BALANCE_MAX, count(inventory[SEED_ITEM]) + STARTER_SEEDS);
    player.farmingStarterGranted = true;
    starterGranted = true; changed = true;
  }
  const current = player.garden;
  if (!current || typeof current !== 'object' || current.version !== 1
    || !Array.isArray(current.plots) || current.plots.length !== PLOT_COUNT) {
    player.garden = freshGarden(at);
    changed = true;
  } else {
    const normalized = {
      version: 1,
      plots: current.plots.map(normalizePlot),
      harvests: count(current.harvests),
      firstHarvestRewarded: current.firstHarvestRewarded === true,
      recentActions: normalizeRecent(current.recentActions),
      createdAt: Number.isFinite(current.createdAt) && current.createdAt > 0 ? Math.floor(current.createdAt) : at,
      updatedAt: Number.isFinite(current.updatedAt) && current.updatedAt > 0 ? Math.floor(current.updatedAt) : at
    };
    if (JSON.stringify(normalized) !== JSON.stringify(current)) changed = true;
    player.garden = normalized;
  }
  if (syncGrowth(player.garden, at)) changed = true;
  return { garden: player.garden, changed, starterGranted };
}

/** Advance growing plots to ready using only the server clock. */
export function syncGrowth(garden, at) {
  let changed = false;
  for (const plot of garden.plots) {
    if (plot.stage === 'growing' && plot.readyAt !== null && at >= plot.readyAt) {
      plot.stage = 'ready';
      plot.readyAt = null;
      changed = true;
    }
  }
  if (changed) garden.updatedAt = at;
  return changed;
}

function fail(error, code, status = 409, extra = {}) {
  return { ok: false, error, code, status, ...extra };
}

/**
 * Validate and apply one garden action. Duplicate request IDs return the first
 * result and never apply a second harvest or inventory change.
 */
export function applyFarmAction(player, request, requestId, at = 0) {
  if (typeof requestId !== 'string' || !REQUEST_ID.test(requestId)) {
    return fail('Missing or invalid request ID.', 'invalid-request', 400);
  }
  const action = String(request?.action ?? '');
  const plotIndex = request?.plot;
  if (!ACTIONS.has(action)) return fail('Unknown garden action.', 'invalid-action', 400);
  if (!Number.isInteger(plotIndex) || plotIndex < 0 || plotIndex >= PLOT_COUNT) {
    return fail('Unknown garden plot.', 'invalid-plot', 400);
  }
  const { garden } = ensureGarden(player, at);
  syncGrowth(garden, at);
  const previous = garden.recentActions.find((entry) => entry.id === requestId);
  if (previous) return { ...previous.result, duplicate: true };
  const plot = garden.plots[plotIndex];
  const inventory = player.inventory;
  if (action === 'plant') {
    if (plot.stage !== 'empty') return fail('That plot is not empty.', 'invalid-stage');
    if (count(inventory[SEED_ITEM]) < 1) return fail('You have no seeds.', 'no-seeds');
    inventory[SEED_ITEM] = count(inventory[SEED_ITEM]) - 1;
    if (inventory[SEED_ITEM] <= 0) delete inventory[SEED_ITEM];
    garden.plots[plotIndex] = { stage: 'seeded', readyAt: null };
  } else if (action === 'water') {
    if (plot.stage !== 'seeded') {
      return fail(plot.stage === 'empty' ? 'Plant a seed first.' : 'That crop is already watered.', 'invalid-stage');
    }
    garden.plots[plotIndex] = { stage: 'growing', readyAt: at + GROW_TIME_MS };
  } else {
    if (plot.stage === 'growing') {
      const waitMs = Math.max(1, (plot.readyAt ?? at) - at);
      return fail('Crop is still growing.', 'wait', 409, { event: 'wait', retryIn: Math.max(1, Math.ceil(waitMs / 1000)) });
    }
    if (plot.stage !== 'ready') return fail('Nothing to harvest.', 'invalid-stage');
    const bonus = garden.firstHarvestRewarded ? 0 : FIRST_HARVEST_BONUS;
    const coins = HARVEST_COINS + bonus;
    garden.plots[plotIndex] = freshPlot();
    garden.firstHarvestRewarded = true;
    garden.harvests = Math.min(BALANCE_MAX, count(garden.harvests) + 1);
    inventory[PRODUCE_ITEM] = Math.min(BALANCE_MAX, count(inventory[PRODUCE_ITEM]) + HARVEST_PRODUCE);
    inventory[SEED_ITEM] = Math.min(BALANCE_MAX, count(inventory[SEED_ITEM]) + HARVEST_SEED_RETURN);
    player.coins = Math.min(BALANCE_MAX, count(player.coins) + coins);
    if (player.currencies && typeof player.currencies === 'object') player.currencies.coins = player.coins;
    const result = {
      ok: true, event: 'harvest', plot: plotIndex,
      reward: { coins, produce: HARVEST_PRODUCE, seeds: HARVEST_SEED_RETURN, firstHarvest: bonus > 0 },
      harvests: garden.harvests
    };
    garden.recentActions.push({ id: requestId, at, event: action, result });
    if (garden.recentActions.length > RECENT_ACTIONS_MAX) garden.recentActions = garden.recentActions.slice(-RECENT_ACTIONS_MAX);
    garden.updatedAt = at;
    return result;
  }
  const result = { ok: true, event: action, plot: plotIndex };
  garden.recentActions.push({ id: requestId, at, event: action, result });
  if (garden.recentActions.length > RECENT_ACTIONS_MAX) garden.recentActions = garden.recentActions.slice(-RECENT_ACTIONS_MAX);
  garden.updatedAt = at;
  return result;
}

/** Client view. Uses the same shape as the old garden state so the UI is kept. */
export function farmView(player, at = 0) {
  const { garden } = ensureGarden(player, at);
  syncGrowth(garden, at);
  const inventory = player.inventory || {};
  return {
    garden: {
      version: 1,
      seeds: count(inventory[SEED_ITEM]),
      vegetables: count(inventory[PRODUCE_ITEM]),
      coins: count(player.coins),
      harvests: count(garden.harvests),
      firstHarvestRewarded: garden.firstHarvestRewarded === true,
      plots: garden.plots.map((plot) => ({ stage: STAGES.has(plot.stage) ? plot.stage : 'empty', readyAt: plot.readyAt }))
    },
    serverNow: at
  };
}
