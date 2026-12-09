export type CropStage = 'empty' | 'seeded' | 'growing' | 'ready';
export type CropPlot = { stage: CropStage; readyAt: number | null };
export type GardenState = {
  version: 1; seeds: number; vegetables: number; coins: number;
  harvests: number; firstHarvestRewarded: boolean; plots: CropPlot[];
};
export type GardenAction = 'plant' | 'water' | 'harvest';
export type GardenResult = { state: GardenState; event: GardenAction | 'wait' | 'no-seeds' | 'invalid' };
export const PLOT_COUNT = 4;
export const GROW_TIME_MS = 15_000;
const BALANCE_MAX = 999_999;

export function newGarden(): GardenState {
  return {
    version: 1, seeds: 4, vegetables: 0, coins: 0, harvests: 0,
    firstHarvestRewarded: false,
    plots: Array.from({ length: PLOT_COUNT }, () => ({ stage: 'empty' as const, readyAt: null }))
  };
}
function balance(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
    ? Math.min(BALANCE_MAX, value) : fallback;
}
export function loadGarden(data: unknown): GardenState {
  const fresh = newGarden();
  if (!data || typeof data !== 'object') return fresh;
  const item = data as Partial<GardenState>;
  if (item.version !== 1 || !Array.isArray(item.plots) || item.plots.length !== PLOT_COUNT)
    return fresh;
  const plots = item.plots.map((p): CropPlot => {
    if (!p || typeof p !== 'object') return { stage: 'empty', readyAt: null };
    if (p.stage === 'seeded') return { stage: 'seeded', readyAt: null };
    if (p.stage === 'ready') return { stage: 'ready', readyAt: null };
    if (p.stage === 'growing' && typeof p.readyAt === 'number' &&
        Number.isFinite(p.readyAt) && p.readyAt > 0)
      return { stage: 'growing', readyAt: p.readyAt };
    return { stage: 'empty', readyAt: null };
  });
  return {
    version: 1, plots,
    seeds: balance(item.seeds, fresh.seeds),
    vegetables: balance(item.vegetables, 0),
    coins: balance(item.coins, 0),
    harvests: balance(item.harvests, 0),
    firstHarvestRewarded: item.firstHarvestRewarded === true
  };
}
/** Saved time is absolute; reloading does not reset crop growth. */
export function growGarden(state: GardenState, now: number): GardenState {
  let changed = false;
  const plots = state.plots.map((p): CropPlot => {
    if (p.stage === 'growing' && p.readyAt !== null && now >= p.readyAt) {
      changed = true;
      return { stage: 'ready', readyAt: null };
    }
    return p;
  });
  return changed ? { ...state, plots } : state;
}
export function actOnGarden(state: GardenState, index: number, action: GardenAction, now: number): GardenResult {
  if (!Number.isInteger(index) || index < 0 || index >= PLOT_COUNT)
    return { state, event: 'invalid' };
  const current = growGarden(state, now);
  const plot = current.plots[index];
  const plots = current.plots.slice();
  if (action === 'plant') {
    if (plot.stage !== 'empty') return { state: current, event: 'invalid' };
    if (current.seeds < 1) return { state: current, event: 'no-seeds' };
    plots[index] = { stage: 'seeded', readyAt: null };
    return { state: { ...current, plots, seeds: current.seeds - 1 }, event: 'plant' };
  }
  if (action === 'water') {
    if (plot.stage !== 'seeded') return { state: current, event: 'invalid' };
    plots[index] = { stage: 'growing', readyAt: now + GROW_TIME_MS };
    return { state: { ...current, plots }, event: 'water' };
  }
  if (action === 'harvest') {
    if (plot.stage === 'growing') return { state: current, event: 'wait' };
    if (plot.stage !== 'ready') return { state: current, event: 'invalid' };
    plots[index] = { stage: 'empty', readyAt: null };
    const bonus = current.firstHarvestRewarded ? 0 : 10;
    return {
      state: {
        ...current, plots, firstHarvestRewarded: true,
        vegetables: Math.min(BALANCE_MAX, current.vegetables + 1),
        seeds: Math.min(BALANCE_MAX, current.seeds + 2),
        coins: Math.min(BALANCE_MAX, current.coins + 5 + bonus),
        harvests: Math.min(BALANCE_MAX, current.harvests + 1)
      },
      event: 'harvest'
    };
  }
  return { state: current, event: 'invalid' };
}
