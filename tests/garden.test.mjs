import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GROW_TIME_MS, PLOT_COUNT, newGarden, loadGarden, growGarden, actOnGarden
} from '../src/garden-state.ts';

test('starter garden has four plots and no coins', () => {
  const state = newGarden();
  assert.equal(state.plots.length, PLOT_COUNT);
  assert.equal(state.seeds, 4);
  assert.equal(state.coins, 0);
});
test('planting and watering consume one seed and start timed growth', () => {
  let state = newGarden();
  const plant = actOnGarden(state, 0, 'plant', 1000);
  assert.equal(plant.event, 'plant');
  state = plant.state;
  assert.equal(state.seeds, 3);
  assert.equal(state.plots[0].stage, 'seeded');
  const watered = actOnGarden(state, 0, 'water', 3000);
  assert.equal(watered.event, 'water');
  assert.equal(watered.state.plots[0].readyAt, 3000 + GROW_TIME_MS);
  assert.equal(growGarden(watered.state, 3000 + GROW_TIME_MS - 1).plots[0].stage, 'growing');
  assert.equal(growGarden(watered.state, 3000 + GROW_TIME_MS).plots[0].stage, 'ready');
});
test('first harvest rewards once, replanting remains possible', () => {
  let state = newGarden();
  state = actOnGarden(state, 0, 'plant', 1000).state;
  state = actOnGarden(state, 0, 'water', 1500).state;
  assert.equal(actOnGarden(state, 0, 'harvest', 2000).event, 'wait');
  state = actOnGarden(state, 0, 'harvest', 1500 + GROW_TIME_MS).state;
  assert.equal(state.coins, 15);
  assert.equal(state.harvests, 1);
  assert.equal(state.vegetables, 1);
  assert.equal(state.seeds, 5);
  state = actOnGarden(state, 0, 'plant', 20000).state;
  state = actOnGarden(state, 0, 'water', 21000).state;
  state = actOnGarden(state, 0, 'harvest', 21000 + GROW_TIME_MS).state;
  assert.equal(state.coins, 20);
  assert.equal(state.harvests, 2);
});
test('invalid actions never change balances', () => {
  const state = newGarden();
  assert.equal(actOnGarden(state, -1, 'plant', 1000).event, 'invalid');
  assert.equal(actOnGarden(state, 0, 'water', 1000).event, 'invalid');
  assert.equal(actOnGarden(state, 0, 'harvest', 1000).event, 'invalid');
  assert.equal(actOnGarden({ ...state, seeds: 0 }, 0, 'plant', 1000).event, 'no-seeds');
});
test('save validation ignores corrupted local storage and retains valid crops', () => {
  assert.deepEqual(loadGarden(null), newGarden());
  assert.deepEqual(loadGarden({ version: 9, plots: [] }), newGarden());
  const original = actOnGarden(actOnGarden(newGarden(), 1, 'plant', 1000).state, 1, 'water', 1200).state;
  const loaded = loadGarden(JSON.parse(JSON.stringify(original)));
  assert.deepEqual(loaded, original);
  assert.equal(growGarden(loaded, 1200 + GROW_TIME_MS).plots[1].stage, 'ready');
  const bogus = { ...original, seeds: -3, coins: 'free', plots: [
    { stage: 'hacked', readyAt: null }, ...original.plots.slice(1)
  ] };
  const safe = loadGarden(bogus);
  assert.equal(safe.seeds, 4);
  assert.equal(safe.coins, 0);
  assert.equal(safe.plots[0].stage, 'empty');
});

test('garden inventory only appears when a planter is nearby', async () => {
 const {readFileSync} = await import('node:fs');
 const code = readFileSync(new URL('../src/garden-gameplay.ts', import.meta.url), 'utf8');
 const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
 assert.match(code, /hud\.hidden = true/);
 assert.match(code, /hud\.hidden = index < 0/);
 assert.match(html, /\.garden-hud\[hidden\] \{ display: none; \}/);
});
