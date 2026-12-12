import {
  ArcRotateCamera, Color3, Color4, DirectionalLight, Engine,
  HemisphericLight, Mesh, MeshBuilder, PointerEventTypes, Scene,
  StandardMaterial, Vector3, VertexData
} from '@babylonjs/core';
import { enableLandscapeOnStart } from './orientation';
import { BIRTHPLACE, VILLAGES, villageById, type VillageId, type VillagePlan } from './island-layout';
import './terrain-preview.css';

/**
 * Terrain-only prototype. There are no houses, avatars, gameplay transactions,
 * or multiplayer sessions loaded here. Each entered village creates ONE scene;
 * the previous scene is disposed, so the island is not rendered all at once.
 */
const SLICES = 48;
const RINGS = 9;
const SHORE = Color3.FromHexString('#e8d1a2');

function material(scene: Scene, name: string, hex: string): StandardMaterial {
  const result = new StandardMaterial(name, scene);
  result.diffuseColor = Color3.FromHexString(hex);
  result.specularColor = new Color3(.06, .08, .07);
  return result;
}
function pointHeight(village: VillagePlan, x: number, z: number, radius: number): number {
  const t = Math.min(1, Math.hypot(x, z) / radius);
  const base = village.biome === 'woodland' ? 3.2 : village.biome === 'coast' ? 1.55
    : village.biome === 'arena' ? 1.55 : 1.95;
  const wave = (Math.sin(x * .112 + village.x * .17) * .21
    + Math.cos(z * .105 - village.z * .13) * .18) * (1 - t) * (1 - t);
  // The land slopes gradually into the shore, without a flat rectangular edge.
  return -.35 + base * (1 - t * t) + wave;
}
function edgeRadius(village: VillagePlan, angle: number, radius: number): number {
  const seed = (village.x + 180) * .031 + (village.z + 160) * .019;
  return radius * (1 + .043 * Math.sin(angle * 5 + seed)
    + .035 * Math.sin(angle * 9 - seed * 1.7)
    + .023 * Math.cos(angle * 13 + seed * .7));
}

function landMesh(scene: Scene, village: VillagePlan, overview: boolean): Mesh {
  const radius = overview ? village.radius : 76;
  const originX = overview ? village.x : 0;
  const originZ = overview ? village.z : 0;
  const base = Color3.FromHexString(village.color);
  const positions: number[] = [], colors: number[] = [], indices: number[] = [];
  const append = (x: number, y: number, z: number, paint: Color3) => {
    positions.push(x, y, z);
    colors.push(paint.r, paint.g, paint.b, 1);
  };

  for (let ring = 0; ring <= RINGS; ring++) {
    const t = ring / RINGS;
    for (let i = 0; i < SLICES; i++) {
      const a = i / SLICES * Math.PI * 2;
      const radiusAt = edgeRadius(village, a, radius) * t;
      const x = Math.cos(a) * radiusAt;
      const z = Math.sin(a) * radiusAt;
      const y = pointHeight(village, x, z, radius);
      const coast = Math.max(0, Math.min(1, (t - (village.biome === 'coast' ? .7 : .82)) * 7.2));
      const grassVariant = Math.sin(x * .24 + z * .17) * .035;
      const grassy = new Color3(
        Math.min(1, base.r + grassVariant),
        Math.min(1, base.g + grassVariant),
        Math.min(1, base.b + grassVariant)
      );
      append(originX + x, y, originZ + z, Color3.Lerp(grassy, SHORE, coast));
    }
  }

  for (let ring = 0; ring < RINGS; ring++) {
    for (let i = 0; i < SLICES; i++) {
      const next = (i + 1) % SLICES;
      const a = ring * SLICES + i, b = (ring + 1) * SLICES + i;
      const c = ring * SLICES + next, d = (ring + 1) * SLICES + next;
      indices.push(a, c, b, b, c, d);
    }
  }

  // Close the low-poly island edge below sea level. One mesh per zone.
  const skirtStart = positions.length / 3;
  for (let i = 0; i < SLICES; i++) {
    const top = (RINGS * SLICES + i) * 3;
    append(positions[top], positions[top + 1], positions[top + 2], SHORE);
    append(positions[top], -1.55, positions[top + 2], SHORE.scale(.74));
  }
  for (let i = 0; i < SLICES; i++) {
    const top = skirtStart + i * 2, lower = top + 1;
    const next = skirtStart + ((i + 1) % SLICES) * 2;
    indices.push(top, lower, next, lower, next + 1, next);
  }

  const normals: number[] = [];
  VertexData.ComputeNormals(positions, indices, normals);
  const terrain = new Mesh('terrain: ' + village.name, scene);
  const data = new VertexData();
  data.positions = positions;
  data.indices = indices;
  data.normals = normals;
  // Do not bind a COLOR_0 buffer: it rendered as solid black in mobile WebGL.
  data.applyToMesh(terrain);
  const colorMaterial = material(scene, 'painted earth: ' + village.id, village.color);
  colorMaterial.backFaceCulling = false;
  // The generated coast normals vary along the rim; keep vertex-painted land
  // bright and visible instead of letting back-facing triangles render black.
  colorMaterial.disableLighting = true;
  colorMaterial.emissiveColor = Color3.FromHexString(village.color).scale(1.0);
  terrain.material = colorMaterial;
  // Some mobile WebGL drivers treated generated COLOR_0 data as black;
  // biome-specific materials are reliable across devices.
  terrain.useVertexColors = false;
  terrain.isPickable = overview;
  terrain.metadata = { villageId: village.id };
  return terrain;
}

function shoreBridge(scene: Scene, destination: VillagePlan): void {
  const distance = Math.hypot(destination.x, destination.z);
  const ux = destination.x / distance, uz = destination.z / distance;
  const lx = -uz, lz = ux;
  const start = 32, end = distance - destination.radius + 9;
  const paths: Vector3[][] = [[], []];
  for (let i = 0; i <= 14; i++) {
    const t = i / 14;
    const across = start + (end - start) * t;
    const bend = Math.sin(t * Math.PI) * 2.5;
    const x = ux * across + lx * bend, z = uz * across + lz * bend;
    const width = 6.8 + Math.sin(t * Math.PI) * 2.6;
    const y = .22 + Math.sin(t * Math.PI) * .11;
    paths[0].push(new Vector3(x - lx * width * .5, y, z - lz * width * .5));
    paths[1].push(new Vector3(x + lx * width * .5, y, z + lz * width * .5));
  }
  const bridge = MeshBuilder.CreateRibbon('connecting terrain: ' + destination.name, {
    pathArray: paths, sideOrientation: Mesh.DOUBLESIDE, updatable: false
  }, scene);
  bridge.material = material(scene, 'sandstone connection ' + destination.id, '#c8b48b');
  bridge.isPickable = false;
}

function pad(scene: Scene, name: string, x: number, z: number, radius: number, y: number, mat: StandardMaterial): void {
  const disc = MeshBuilder.CreateCylinder(name, {
    diameter: radius * 2, height: .13, tessellation: 14
  }, scene);
  disc.position.set(x, y, z);
  disc.material = mat;
  disc.isPickable = false;
}

function detailTerrain(scene: Scene, village: VillagePlan): void {
  const sandstone = material(scene, 'land planning sandstone', '#e9d3a6');
  const tilled = material(scene, 'future planting soil', '#9b7856');
  const moss = material(scene, 'woodland ground', '#558b68');
  const water = material(scene, 'coastal shallows', '#78bbcd');
  const pale = material(scene, 'village lots', '#dbe9b5');
  const centerHeight = pointHeight(village, 0, 0, 76);
  switch (village.id) {
    case 'bayanihan':
      // Reserve the center for a public plaza and an uninterrupted north-south
      // church approach. Lots are visual reservations, never prebuilt houses.
      pad(scene, 'future neighborhood green', 0, 0, 14, centerHeight + .05, moss);
      // Two separated rings: 12 inner lots and 18 outer lots = 30 homes.
      // Keep the central street (|x| < 9) and the north church precinct clear.
      let lotNumber = 0;
      for (const [count, radius, offset] of [[12, 34, .5], [18, 57, .5]] as const) {
        for (let i = 0; i < count; i++) {
          const angle = (i + offset) * Math.PI * 2 / count;
          const x = Math.cos(angle) * radius;
          const z = Math.sin(angle) * radius;
          // Church precinct is reserved at the north end of the main street.
          if (z < -24 && Math.abs(x) < 18) continue;
          // Leave a continuous north-south public route.
          if (Math.abs(x) < 9) continue;
          lotNumber++;
          pad(scene, 'future house lot ' + lotNumber, x, z, 4.5,
            pointHeight(village, x, z, 76) + .12, pale);
        }
      }
      pad(scene, 'reserved church precinct (no housing)', 0, -40, 14,
        pointHeight(village, 0, -40, 76) + .13, sandstone);
      break;
    case 'farm':
      for (let i = 0; i < 8; i++) {
        const x = -30 + i * 8.5;
        const strip = MeshBuilder.CreateBox('future planting strip ' + (i + 1),
          { width: 5.8, height: .12, depth: 38 }, scene);
        strip.position.set(x, pointHeight(village, x, 0, 76) + .13, 2);
        strip.material = tilled; strip.isPickable = false;
      }
      break;
    case 'fishing':
      // Ocean edge and a dock footprint, without a built pier or fishing huts.
      pad(scene, 'shorefront gathering area', 0, 21, 13, centerHeight + .09, sandstone);
      pad(scene, 'tidal inlet reservation', 30, -30, 13,
        pointHeight(village, 30, -30, 76) + .07, water);
      break;
    case 'market':
      for (const [x, z] of [[-22, -18], [22, -18], [-22, 20], [22, 20]]) {
        pad(scene, 'future market terrace', x, z, 12,
          pointHeight(village, x, z, 76) + .12, sandstone);
      }
      break;
    case 'enchanted':
      for (const [x, z, r] of [[-23, -15, 13], [23, -12, 16], [1, 26, 17]] as const) {
        const mound = MeshBuilder.CreateSphere('woodland hill', { diameter: 1, segments: 12 }, scene);
        mound.position.set(x, pointHeight(village, x, z, 76) + 2, z);
        mound.scaling.set(r, 6, r * .86);
        mound.material = moss; mound.isPickable = false;
      }
      break;
    case 'festival':
      pad(scene, 'future festival common', 0, 0, 25, centerHeight + .12, sandstone);
      pad(scene, 'future stage land', 0, -35, 13,
        pointHeight(village, 0, -35, 76) + .16, pale);
      break;
    case 'fighting':
      const training = MeshBuilder.CreateCylinder('future practice arena earth', {
        diameter: 52, height: .12, tessellation: 40
      }, scene);
      training.position.y = centerHeight + .13;
      training.scaling.z = .72;
      training.material = sandstone; training.isPickable = false;
      break;
  }
}

function createTerrainScene(engine: Engine, villageId: VillageId | null,
  onVillageTap: (id: VillageId) => void): Scene {
  const scene = new Scene(engine);
  scene.clearColor = Color4.FromHexString('#9dd8e5ff');
  const sky = new HemisphericLight('soft island daylight', new Vector3(.2, 1, -.3), scene);
  sky.intensity = .72;
  const sun = new DirectionalLight('afternoon sun', new Vector3(-.4, -1, .25), scene);
  sun.intensity = .48;
  const ocean = MeshBuilder.CreateGround('surrounding ocean', {
    width: villageId ? 640 : 880, height: villageId ? 640 : 880,
    subdivisions: 1
  }, scene);
  ocean.position.y = -1.35;
  const oceanPaint = material(scene, 'calm turquoise ocean', '#65b8c9');
  oceanPaint.specularColor = new Color3(.22, .43, .46);
  oceanPaint.specularPower = 26;
  ocean.material = oceanPaint; ocean.isPickable = false;

  if (villageId) {
    const plan = villageById(villageId);
    if (!plan) throw new Error('Unknown village terrain: ' + villageId);
    landMesh(scene, plan, false);
    detailTerrain(scene, plan);
  } else {
    for (const village of VILLAGES) landMesh(scene, village, true);
    for (const village of VILLAGES) if (village.id !== BIRTHPLACE) shoreBridge(scene, village);
    // A neutral circular mark identifies the central housing region.
    const bay = VILLAGES[0];
    pad(scene, 'Bayanihan gathering green', 0, 0, 11,
      pointHeight(bay, 0, 0, bay.radius) + .10,
      material(scene, 'bayanihan gathering green paint', '#dce8ad'));
  }

  const camera = new ArcRotateCamera('terrain orbit camera',
    Math.PI / 2, villageId ? .80 : .63,
    villageId ? 128 : 292,
    new Vector3(0, 0, 0), scene);
  camera.attachControl(engine.getRenderingCanvas(), true);
  camera.lowerBetaLimit = .25;
  camera.upperBetaLimit = 1.30;
  camera.lowerRadiusLimit = villageId ? 72 : 195;
  camera.upperRadiusLimit = villageId ? 190 : 375;
  camera.panningSensibility = 0;
  camera.wheelPrecision = 60;
  camera.inputs.removeByType('ArcRotateCameraKeyboardMoveInput');

  if (!villageId) {
    scene.onPointerObservable.add(event => {
      if (event.type !== PointerEventTypes.POINTERPICK) return;
      const id: unknown = event.pickInfo?.pickedMesh?.metadata?.villageId;
      if (typeof id === 'string' && villageById(id)) onVillageTap(id as VillageId);
    });
  }
  return scene;
}

/** Accessible map-and-zone navigation. Each transition disposes the previous scene. */
export function startTerrainPreview(): void {
  enableLandscapeOnStart();
  const canvas = document.querySelector<HTMLCanvasElement>('#game');
  if (!canvas) throw new Error('Terrain canvas missing');
  const engine = new Engine(canvas, true, { adaptToDeviceRatio: false });
  const root = document.createElement('div');
  root.id = 'terrain-ui';
  root.innerHTML = `
    <header class="terrain-heading">
      <div><strong>ISLA FAMILIA</strong><small>Family Day 2027 · Land foundation</small></div>
      <a href="/" class="terrain-existing">Old game prototype</a>
    </header>
    <div class="terrain-context">
      <button class="terrain-back" type="button" hidden>← Island Map</button>
      <strong class="terrain-selected">7 Village Land Areas</strong>
      <small class="terrain-description">Bayanihan is the center. Tap any village land to inspect its terrain.</small>
    </div>
    <nav class="terrain-nav" aria-label="View village land terrain"></nav>
    <div class="terrain-note">Terrain first · Buildings and gameplay come later</div>
  `;
  document.body.appendChild(root);
  const nav = root.querySelector<HTMLElement>('.terrain-nav')!;
  const back = root.querySelector<HTMLButtonElement>('.terrain-back')!;
  const title = root.querySelector<HTMLElement>('.terrain-selected')!;
  const description = root.querySelector<HTMLElement>('.terrain-description')!;
  let activeScene: Scene | null = null;

  const show = (id: VillageId | null) => {
    if (activeScene) activeScene.dispose();
    const plan = id ? villageById(id) : undefined;
    activeScene = createTerrainScene(engine, id, next => show(next));
    back.hidden = id === null;
    title.textContent = plan ? plan.name : '7 Village Land Areas';
    description.textContent = plan ? plan.description :
      'Bayanihan is the center. Tap any village land to inspect its terrain.';
    nav.replaceChildren();
    for (const village of VILLAGES) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'terrain-village' + (village.id === id ? ' selected' : '');
      button.textContent = village.name;
      button.setAttribute('aria-pressed', String(id === village.id));
      button.addEventListener('click', () => show(village.id));
      nav.appendChild(button);
    }
  };
  back.addEventListener('click', () => show(null));
  const resize = () => {
    const density = Math.max(1, window.devicePixelRatio || 1);
    const maxScale = Math.sqrt(1_050_000 / Math.max(1, window.innerWidth * window.innerHeight));
    engine.setHardwareScalingLevel(1 / Math.max(.7, Math.min(1.35, density, maxScale)));
    engine.resize();
  };
  show(null);
  resize();
  window.addEventListener('resize', resize);
  engine.runRenderLoop(() => { if (activeScene) activeScene.render(); });
}
