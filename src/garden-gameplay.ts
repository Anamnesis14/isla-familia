import {
  AbstractMesh, Color3, MeshBuilder, Scene, StandardMaterial, TransformNode
} from '@babylonjs/core';
import {
  growGarden, newGarden, type CropStage, type GardenAction, type GardenState
} from './garden-state';
import { createFarmingClient, type FarmingSnapshot } from './farming';

const LOCATIONS: [number, number][] = [[-29, 11], [-23, 11], [-29, 17], [-23, 17]];

export function createFamilyGarden(
  scene: Scene, player: AbstractMesh,
  onHarvest?: (firstHarvest: boolean) => void,
  economy?: any
): { update: (dt: number) => void } {
  const client = createFarmingClient(economy);
  let state: GardenState = { ...newGarden(), seeds: 0 };
  let loaded = false;
  let loading = false;
  let busy = false;
  let clockOffset = 0;
  let retryAt = 0;
  let lastToken = economy?.state?.session?.token || '';

  const paint = (name: string, hex: string) => {
    const mat = new StandardMaterial(name, scene);
    mat.diffuseColor = Color3.FromHexString(hex);
    mat.specularColor = new Color3(.04, .04, .04);
    return mat;
  };
  const wood = paint('garden bamboo rails', '#bf9161');
  const soil = paint('garden fertile soil', '#655244');
  const leaves = paint('garden green leaves', '#5a9d65');
  const tomato = paint('garden ripe tomato', '#e96f50');
  const golden = paint('garden seeds', '#edca63');
  const post = (name: string, x: number, y: number, z: number, w: number, h: number, d: number, mat: StandardMaterial, parent?: TransformNode) => {
    const mesh = MeshBuilder.CreateBox(name, { width: w, height: h, depth: d }, scene);
    mesh.position.set(x, y, z);
    mesh.material = mat;
    if (parent) mesh.parent = parent;
    return mesh;
  };

  // Four raised planter beds in the walkable Filipino village, placed away
  // from the existing home colliders, roads and fountain.
  const plots = LOCATIONS.map(([x, z], index) => {
    const root = new TransformNode('garden plot ' + (index + 1), scene);
    root.position.set(x, 0, z);
    post('garden soil', 0, .24, 0, 3.7, .46, 3.7, soil, root);
    for (const s of [-1, 1]) {
      post('garden wooden rail', 0, .48, s * 1.88, 4.1, .34, .3, wood, root);
      post('garden wooden rail', s * 1.88, .48, 0, .3, .34, 4.1, wood, root);
    }
    const seed = MeshBuilder.CreateSphere('garden seed', { diameter: .52, segments: 7 }, scene);
    seed.parent = root;
    seed.position.y = .59;
    seed.material = golden;
    const stem = MeshBuilder.CreateCylinder('garden growing stem', { diameter: .13, height: 1.1, tessellation: 6 }, scene);
    stem.parent = root;
    stem.position.y = 1.03;
    stem.material = leaves;
    const fruit = MeshBuilder.CreateSphere('garden ripe vegetable', { diameter: .95, segments: 9 }, scene);
    fruit.parent = root;
    fruit.position.y = 1.56;
    fruit.material = tomato;
    const leafLeft = MeshBuilder.CreateSphere('garden leaf left', { diameter: .74, segments: 7 }, scene);
    leafLeft.parent = root;
    leafLeft.position.set(-.46, 1.18, 0);
    leafLeft.scaling.y = .32;
    leafLeft.material = leaves;
    const leafRight = MeshBuilder.CreateSphere('garden leaf right', { diameter: .74, segments: 7 }, scene);
    leafRight.parent = root;
    leafRight.position.set(.46, 1.2, 0);
    leafRight.scaling.y = .32;
    leafRight.material = leaves;
    return { seed, stem, fruit, leafLeft, leafRight };
  });

  const hud = document.createElement('div');
  hud.className = 'garden-hud';
  hud.innerHTML = '<strong>🌱 BAYANIHAN GARDEN</strong><div class="garden-inventory"></div><div class="garden-hint"></div>';
  document.body.appendChild(hud);
  const inventory = hud.querySelector<HTMLElement>('.garden-inventory')!;
  const hint = hud.querySelector<HTMLElement>('.garden-hint')!;

  const actionButton = document.createElement('button');
  actionButton.type = 'button';
  actionButton.className = 'garden-action';
  actionButton.hidden = true;
  actionButton.setAttribute('aria-label', 'Interact with garden plot');
  document.body.appendChild(actionButton);

  const toast = document.createElement('div');
  toast.className = 'garden-toast';
  toast.hidden = true;
  toast.setAttribute('aria-live', 'polite');
  document.body.appendChild(toast);
  let toastTimeout = 0;

  const serverNow = () => Date.now() + clockOffset;
  const applyData = (data: FarmingSnapshot | null): boolean => {
    if (!data || !data.garden) return false;
    state = data.garden;
    if (Number.isFinite(data.serverNow)) clockOffset = Number(data.serverNow) - Date.now();
    loaded = true;
    return true;
  };
  const redraw = () => {
    state.plots.forEach((plot, index) => {
      const p = plots[index];
      p.seed.setEnabled(plot.stage === 'seeded');
      const grown = plot.stage === 'growing' || plot.stage === 'ready';
      p.stem.setEnabled(grown);
      p.leafLeft.setEnabled(grown);
      p.leafRight.setEnabled(grown);
      p.fruit.setEnabled(plot.stage === 'ready');
    });
    inventory.textContent =
      'Seeds ' + state.seeds + '  ·  Harvest ' + state.vegetables;
    hint.textContent = !loaded ? 'Connecting to garden...' : state.harvests
      ? 'Harvested ' + state.harvests + ' · Walk close to a bed'
      : 'Plant → Water → Harvest · Earn coins each harvest';
  };
  redraw();

  async function load() {
    if (loading) return;
    if (!economy?.state?.session?.token) { redraw(); return; }
    loading = true;
    try {
      const data = await client.load();
      if (applyData(data)) {
        redraw();
      } else if (!loaded) {
        hint.textContent = 'Garden unavailable · Retrying soon';
      }
    } finally {
      loading = false;
    }
  }

  function nearest(): number {
    let best = -1;
    let dist = 5.3;
    for (let i = 0; i < LOCATIONS.length; i++) {
      const [x, z] = LOCATIONS[i];
      const d = Math.hypot(player.position.x - x, player.position.z - z);
      if (d < dist) { best = i; dist = d; }
    }
    return best;
  }
  function refreshButton(index: number, now: number) {
    if (index < 0) { actionButton.hidden = true; return; }
    const p = state.plots[index];
    actionButton.hidden = false;
    actionButton.disabled = !loaded || busy || p.stage === 'growing' || (p.stage === 'empty' && !state.seeds);
    const caption = !loaded ? 'CONNECTING'
      : p.stage === 'empty'
      ? (state.seeds ? 'PLANT SEED' : 'NO SEEDS')
      : p.stage === 'seeded' ? 'WATER CROP'
      : p.stage === 'ready' ? 'HARVEST'
      : 'GROWING ' + Math.max(0, Math.ceil(((p.readyAt || now) - now) / 1000)) + 's';
    actionButton.textContent = '🌱 ' + caption;
  }
  actionButton.addEventListener('click', async () => {
    if (busy || !loaded) return;
    const index = nearest(); // Recheck proximity; never act from a stale button.
    if (index < 0) return;
    const stage: CropStage = state.plots[index].stage;
    if (stage === 'growing') return;
    const action: GardenAction = stage === 'empty' ? 'plant' : stage === 'seeded' ? 'water' : 'harvest';
    busy = true;
    actionButton.disabled = true;
    try {
      const result = await client.act(index, action);
      if (result?.ok) {
        if (result.garden) {
          applyData(result);
        } else {
          const fresh = await client.load();
          applyData(fresh);
        }
        redraw();
        if (result.event === 'harvest') onHarvest?.(state.harvests === 1);
        const coins = Number(result.reward?.coins || 0);
        toast.textContent = result.event === 'plant' ? 'Seed planted · Now water the crop!'
          : result.event === 'water' ? 'Watered! Crops grow in 15 seconds.'
          : 'Harvest complete! +1 crop, +2 seeds' + (coins ? ', +' + coins + ' coins' : '');
        toast.hidden = false;
        toastTimeout = Date.now() + 3500;
      } else {
        toast.textContent = result?.error || 'Garden action failed.';
        toast.hidden = false;
        toastTimeout = Date.now() + 3000;
        const fresh = await client.load();
        if (applyData(fresh)) redraw();
      }
    } finally {
      busy = false;
      const now = serverNow();
      const next = growGarden(state, now);
      if (next !== state) {
        state = next;
        redraw();
      }
      refreshButton(nearest(), now);
    }
  });

  economy?.onChange?.(() => {
    const token = economy?.state?.session?.token || '';
    if (token !== lastToken) {
      lastToken = token;
      loaded = false;
      state = { ...newGarden(), seeds: 0 };
      redraw();
      void load();
      return;
    }
    // A shop purchase can add seeds in the shared inventory; refresh the garden view.
    const sharedSeeds = Number(economy?.state?.inventory?.['flower-seeds'] ?? state.seeds);
    if (loaded && !busy && !loading && sharedSeeds !== state.seeds) void load();
  });
  window.addEventListener('online', () => void load());
  document.addEventListener('visibilitychange', () => { if (!document.hidden) void load(); });
  void load();

  let elapsed = 0;
  return {
    update(dt: number) {
      elapsed += dt;
      if (elapsed < .22) return;
      elapsed = 0;
      const localNow = Date.now();
      if (!loaded && economy?.state?.session?.token && localNow >= retryAt) {
        retryAt = localNow + 3000;
        void load();
      }
      const now = serverNow();
      // Server readyAt timestamps drive the display. A harvest is still checked by the server.
      const next = growGarden(state, now);
      if (next !== state) {
        state = next;
        redraw();
      }
      refreshButton(nearest(), now);
      if (toastTimeout > 0 && localNow >= toastTimeout) {
        toastTimeout = 0;
        toast.hidden = true;
      }
    }
  };
}
