import {
  AbstractMesh, Color3, MeshBuilder, Scene, StandardMaterial, TransformNode
} from '@babylonjs/core';
import {
  actOnGarden, growGarden, loadGarden, newGarden,
  type CropStage, type GardenAction, type GardenState
} from './garden-state';

const STORAGE = 'isla-familia:garden-v1';
const LOCATIONS: [number, number][] = [[-29, 11], [-23, 11], [-29, 17], [-23, 17]];

export function createFamilyGarden(scene: Scene, player: AbstractMesh): { update: (dt: number) => void } {
  let state: GardenState = newGarden();
  try {
    state = loadGarden(JSON.parse(localStorage.getItem(STORAGE) || 'null'));
  } catch { /* Private browsing may disable storage. */ }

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
  // Garden details are contextual. A permanent panel obscured the town view.
  hud.hidden = true;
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

  const persist = () => {
    try { localStorage.setItem(STORAGE, JSON.stringify(state)); } catch { /* nonpersistent mode */ }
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
      'Seeds ' + state.seeds + '  ·  Harvest ' + state.vegetables + '  ·  ★ ' + state.coins;
    hint.textContent = state.harvests
      ? 'Harvested ' + state.harvests + ' · Walk close to a bed'
      : 'Plant → Water → Harvest · First crop +10 ★';
  };
  redraw();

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
    actionButton.disabled = p.stage === 'growing' || (p.stage === 'empty' && !state.seeds);
    const caption = p.stage === 'empty'
      ? (state.seeds ? 'PLANT SEED' : 'NO SEEDS')
      : p.stage === 'seeded' ? 'WATER CROP'
      : p.stage === 'ready' ? 'HARVEST'
      : 'GROWING ' + Math.max(0, Math.ceil(((p.readyAt || now) - now) / 1000)) + 's';
    actionButton.textContent = '🌱 ' + caption;
  }
  actionButton.addEventListener('click', () => {
    const index = nearest(); // Recheck proximity; never act from a stale button.
    if (index < 0) return;
    const stage: CropStage = state.plots[index].stage;
    if (stage === 'growing') return;
    const action: GardenAction = stage === 'empty' ? 'plant' : stage === 'seeded' ? 'water' : 'harvest';
    const result = actOnGarden(state, index, action, Date.now());
    if (result.state === state || result.event === 'invalid') return;
    state = result.state;
    persist();
    redraw();
    refreshButton(index, Date.now());
    toast.textContent = result.event === 'plant' ? 'Seed planted · Now water the crop!'
      : result.event === 'water' ? 'Watered! Crops grow in 15 seconds.'
      : 'Harvest complete! +1 crop, +2 seeds, +5 ★' +
        (state.harvests === 1 ? ' + 10 ★ first harvest bonus!' : '');
    toast.hidden = false;
    toastTimeout = Date.now() + 3500;
  });

  let elapsed = 0;
  return {
    update(dt: number) {
      elapsed += dt;
      if (elapsed < .22) return;
      elapsed = 0;
      const now = Date.now();
      const next = growGarden(state, now);
      if (next !== state) {
        state = next;
        persist();
        redraw();
      }
      const closestPlot = nearest();
      hud.hidden = closestPlot < 0;
      refreshButton(closestPlot, now);
      if (toastTimeout > 0 && now >= toastTimeout) {
        toastTimeout = 0;
        toast.hidden = true;
      }
    }
  };
}
