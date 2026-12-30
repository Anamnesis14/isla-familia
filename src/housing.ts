import { Color3, DynamicTexture, Mesh, MeshBuilder, Scene, StandardMaterial, TransformNode, Vector3, VertexData } from '@babylonjs/core';
import { HOME_PLOTS, plotEntrance, plotDoorApproach, findPlot, plotNumber, houseFacingAngle } from './bayanihan-landscape-layout';
import { HOUSE_DESIGNS, HOUSE_BY_ID, type HouseDesign } from './item-catalog';

type Economy = any;

export function createHousing(scene: Scene, player: any, camera: any, economy: Economy, resetMovement: () => void, onSignIn?: () => void) {
  const root = document.createElement('div');
  root.className = 'housing-ui';
  root.innerHTML = `
    <div class="housing-nearby-row" hidden>
      <button type="button" class="housing-nearby"></button>
      <button type="button" class="housing-nearby-enter" hidden></button>
    </div>
    <div class="housing-inside" hidden>
      <span class="housing-inside-title">Inside home</span>
      <button type="button" class="housing-btn housing-inside-furnish">Furnish</button>
      <button type="button" class="housing-btn housing-inside-exit">Exit home</button>
    </div>
    <div class="housing-shade" hidden>
      <section class="housing-dialog" role="dialog" aria-modal="true" aria-labelledby="housing-title">
        <header><div><small>HOME PLOTS</small><h2 id="housing-title">Plot details</h2></div><button type="button" class="housing-close" aria-label="Close">×</button></header>
        <div class="housing-body"></div>
      </section>
    </div>
    <div class="housing-toast" hidden></div>`;
  document.body.appendChild(root);
  const shade = root.querySelector<HTMLElement>('.housing-shade')!;
  const body = root.querySelector<HTMLElement>('.housing-body')!;
  const nearbyRow = root.querySelector<HTMLElement>('.housing-nearby-row')!;
  const nearby = root.querySelector<HTMLButtonElement>('.housing-nearby')!;
  const nearbyEnter = root.querySelector<HTMLButtonElement>('.housing-nearby-enter')!;
  const insideBar = root.querySelector<HTMLElement>('.housing-inside')!;
  const insideFurnish = root.querySelector<HTMLButtonElement>('.housing-inside-furnish')!;
  const insideExit = root.querySelector<HTMLButtonElement>('.housing-inside-exit')!;
  const closeBtn = root.querySelector<HTMLButtonElement>('.housing-close')!;
  const toast = root.querySelector<HTMLElement>('.housing-toast')!;
  let lots: any[] = [];
  let selectedPlot: number | null = null;
  let interiorMode = false;
  let activeInteriorPlot: number | null = null;
  let outdoorState: { x: number; y: number; z: number; rot: number } | null = null;
  const houseMeshes = new Map<number, TransformNode>();
  const houseSignatures = new Map<number, string>();
  const interiorMeshes = new Map<number, TransformNode>();
  const interiorFurniture = new Map<number, TransformNode[]>();
  const interiorShell = new Map<number, { walls: { axis: 'x' | 'z'; side: number; mesh: Mesh }[]; ceiling: Mesh; w: number; d: number; h: number }>();

  function showToast(msg: string) { toast.textContent = msg; toast.hidden = false; window.setTimeout(() => { toast.hidden = true; }, 3200); }
  function lotById(id: number) { return lots.find(l => l.plotId === id) || null; }
  function canAccess(lot: any): boolean {
    if (!lot) return false;
    if (typeof lot.canVisit === 'boolean') return lot.canVisit;
    if (!lot.ownerId) return true;
    if (economy?.state?.session?.player?.id === lot.ownerId) return true;
    const mode = lot.visitor || 'public';
    if (mode === 'public') return true;
    if (mode === 'owner') return false;
    const pid = economy?.state?.session?.player?.id;
    if (mode === 'friends') return Array.isArray(lot.friends) ? lot.friends.includes(pid) : false;
    if (mode === 'invitees') return Array.isArray(lot.invites) ? lot.invites.includes(pid) : false;
    return false;
  }

  async function refreshLots() {
    try { lots = await economy.getLots(); } catch { lots = []; }
    rebuildHouses();
  }
  void refreshLots();
  window.setInterval(() => { void refreshLots(); }, 30000);

  function material(name: string, color: string) {
    const m = new StandardMaterial(name, scene); m.diffuseColor = Color3.FromHexString(color); return m;
  }
  function buildHouseModel(plotId: number, designId: string): TransformNode {
    const design = HOUSE_BY_ID[designId] || HOUSE_DESIGNS[0];
    const lot = HOME_PLOTS.find(p => p.id === plotId)!;
    const root = new TransformNode('house-' + plotId, scene);
    root.position.set(lot.x, 0, lot.z);
    // Model's entrance is on local +Z; radial plot angles point away from
    // Bayanihan's fountain. Face each default house inward instead.
    root.rotation.y = houseFacingAngle(lot);
    const wallMat = material('house wall ' + plotId, design.wall);
    const roofMat = material('house roof ' + plotId, design.roof);
    roofMat.specularColor = new Color3(0.11, 0.1, 0.09);
    roofMat.specularPower = 26;
    const trimMat = material('house trim ' + plotId, design.accent);
    const doorMat = material('house door ' + plotId, '#754a32');
    const glassMat = material('house glass ' + plotId, '#6a9b9b');
    glassMat.specularColor = new Color3(.55, .72, .78);
    glassMat.specularPower = 64;
    const stoneMat = material('house plinth ' + plotId, '#cfc8ba');
    const ivoryMat = material('house ivory trim ' + plotId, '#f9edda');
    const shutterMat = material('house shutters ' + plotId, design.theme === 'japanese' ? '#5a3624' : '#57958c');
    const isPalace = design.theme === 'royal' || design.theme === 'arabian';
    const isEnchanted = design.theme === 'magic' || design.theme === 'fairy';
    if (isEnchanted) {
      glassMat.emissiveColor = new Color3(.42, .34, .18);
      trimMat.emissiveColor = new Color3(.12, .1, .14);
    }
    const w = 7.2, d = 8.4, h = 3.6;
    // Decorative house meshes have no collision. Without a separate proxy,
    // players can walk straight through every home's solid exterior facade.
    // One invisible child follows house rotation and saved placement offsets.
    // Home entry uses the existing authorized Enter button / interior scene,
    // rather than letting the player clip through an opaque exterior door.
    const solid = MeshBuilder.CreateBox('house collision envelope ' + plotId,
      { width: w, height: h, depth: d }, scene);
    solid.parent = root;
    solid.position.set(0, h / 2, 0);
    // Babylon still tests invisible checkCollisions meshes. Keep the proxy
    // out of rendering and picking; its world transform follows the house.
    solid.isVisible = false;
    solid.isPickable = false;
    solid.checkCollisions = true;
    const box = (name: string, width: number, height: number, depth: number, x: number, y: number, z: number, mat: StandardMaterial) => {
      const b = MeshBuilder.CreateBox(name, { width, height, depth }, scene);
      b.position.set(x, y, z); b.material = mat; b.parent = root; return b;
    };
    // Foundation and a raised plinth band give the house a settled base.
    box('foundation', w + 0.7, 0.3, d + 0.7, 0, 0.15, 0, stoneMat);
    box('plinth band', w + 0.18, 0.14, d + 0.18, 0, 0.37, 0, trimMat);
    // walls
    const walls = box('walls', w, h, d, 0, h / 2 + 0.3, 0, wallMat);
    // The invisible envelope is the sole exterior collider. The rendered wall
    // shares the footprint and must not trigger a second collision response.
    walls.checkCollisions = false;
    // Pitched roof: deep panels with overhanging eaves, a ridge cap with
    // finials, and solid gable triangles so no hollow gap shows from outside.
    const rise = 2.05, roofBase = h + 0.3, slope = Math.atan2(rise, w / 2);
    for (const side of [-1, 1]) {
      const half = w / 2 + 0.62;
      const panel = box('roof panel', Math.hypot(half, rise) + 0.2, 0.22, d + 0.95,
        side * half / 2, roofBase + rise / 2, 0, roofMat);
      panel.rotation.z = -side * slope;
      box('roof eave fascia', 0.2, 0.24, d + 1.0, side * (half + 0.05), roofBase + 0.05, 0, ivoryMat);
    }
    box('ridge', 0.42, 0.28, d + 1.04, 0, roofBase + rise + 0.05, 0, roofMat);
    wallMat.backFaceCulling = false;
    for (const end of [-1, 1]) {
      box('ridge end finial', 0.58, 0.42, 0.34, 0, roofBase + rise + 0.08, end * (d / 2 + 0.48), trimMat);
      const positions = [-w / 2, roofBase - 0.04, end * (d / 2 + 0.02),
        w / 2, roofBase - 0.04, end * (d / 2 + 0.02),
        0, roofBase + rise - 0.04, end * (d / 2 + 0.02)];
      const indices = [0, 1, 2];
      const normals: number[] = [];
      VertexData.ComputeNormals(positions, indices, normals);
      const gable = new Mesh('gable', scene);
      const data = new VertexData();
      data.positions = positions; data.indices = indices; data.normals = normals;
      data.applyToMesh(gable);
      gable.material = wallMat; gable.parent = root; gable.checkCollisions = false;
    }
    // Small round attic vent on the street-facing gable.
    const vent = MeshBuilder.CreateCylinder('gable vent', { diameter: 0.62, height: 0.16, tessellation: 18 }, scene);
    vent.rotation.x = Math.PI / 2;
    vent.position.set(0, roofBase + rise * 0.42, d / 2 + 0.11);
    vent.material = trimMat; vent.parent = root;
    // Door with frame, knob, sloped canopy and entrance step.
    box('door', 1.4, 2.4, 0.15, 0, 1.55, d / 2 + 0.08, doorMat);
    for (const side of [-1, 1]) box('door surround', 0.18, 2.62, 0.24, side * 0.79, 1.6, d / 2 + 0.12, trimMat);
    box('door lintel', 2.0, 0.22, 0.28, 0, 2.96, d / 2 + 0.13, trimMat);
    const knob = MeshBuilder.CreateSphere('door knob', { diameter: 0.15, segments: 10 }, scene);
    knob.position.set(0.46, 1.5, d / 2 + 0.19); knob.material = isPalace ? trimMat : ivoryMat; knob.parent = root;
    const canopy = box('door canopy', 2.4, 0.14, 1.1, 0, 3.22, d / 2 + 0.5, trimMat);
    canopy.rotation.x = 0.14;
    for (const side of [-1, 1]) box('canopy bracket', 0.12, 0.12, 0.9, side * 1.02, 3.06, d / 2 + 0.42, ivoryMat);
    box('entrance step', 2.3, 0.14, 0.54, 0, 0.07, d / 2 + 0.36, stoneMat);
    // Framed windows with mullions, shutters, sills and a flower box.
    for (const dx of [-w * 0.28, w * 0.28]) {
      const wy = h * 0.56 + 0.3;
      box('window', 1.16, 1.16, 0.14, dx, wy, d / 2 + 0.09, glassMat);
      for (const side of [-1, 1]) box('window jamb', 0.12, 1.44, 0.2, dx + side * 0.64, wy, d / 2 + 0.11, ivoryMat);
      box('window lintel', 1.46, 0.12, 0.22, dx, wy + 0.66, d / 2 + 0.12, ivoryMat);
      box('window sill', 1.62, 0.14, 0.36, dx, wy - 0.67, d / 2 + 0.16, ivoryMat);
      box('window mullion', 0.07, 1.18, 0.16, dx, wy, d / 2 + 0.17, ivoryMat);
      box('window transom', 1.18, 0.07, 0.16, dx, wy, d / 2 + 0.17, ivoryMat);
      for (const side of [-1, 1]) {
        const shutter = box('window shutter', 0.42, 1.46, 0.15, dx + side * 1.02, wy, d / 2 + 0.13, shutterMat);
        shutter.rotation.y = side * 0.1;
      }
      box('window flower box', 1.24, 0.24, 0.34, dx, wy - 0.86, d / 2 + 0.26, doorMat);
      for (let i = 0; i < 3; i++) {
        const bloom = MeshBuilder.CreateSphere('window bloom', { diameter: 0.28, segments: 8 }, scene);
        bloom.position.set(dx + (i - 1) * 0.36, wy - 0.68, d / 2 + 0.28);
        bloom.material = trimMat; bloom.parent = root;
      }
    }
    // Corner boards finish the wall edges.
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      box('corner board', 0.2, h, 0.2, sx * (w / 2 - 0.02), h / 2 + 0.3, sz * (d / 2 - 0.02), isPalace ? trimMat : ivoryMat);
    }
    // Chimney for the everyday and woodland homes.
    if (['modern', 'tropical', 'villa', 'woodland'].includes(design.theme)) {
      box('chimney', 0.72, 1.5, 0.72, w * 0.22, roofBase + rise * 0.62 + 0.55, -d * 0.18, stoneMat);
      box('chimney cap', 0.94, 0.16, 0.94, w * 0.22, roofBase + rise * 0.62 + 1.36, -d * 0.18, trimMat);
    }
    // theme extras
    if (isEnchanted) {
      for (let i = 0; i < 4; i++) {
        const orb = MeshBuilder.CreateSphere('orb', { diameter: 0.35, segments: 8 }, scene);
        orb.position.set((i - 1.5) * 1.6, 0.6, d / 2 + 0.6); orb.material = trimMat; orb.parent = root;
      }
    }
    if (design.theme === 'tree-house' || design.theme === 'woodland') {
      const trunk = MeshBuilder.CreateCylinder('trunk', { diameter: 0.9, height: h + 1, tessellation: 8 }, scene);
      trunk.position.set(-w / 2 - 0.6, (h + 1) / 2, 0); trunk.material = material('trunk ' + plotId, '#70513b'); trunk.parent = root;
    }
    if (isPalace) {
      for (const side of [-1, 1]) {
        const tower = MeshBuilder.CreateCylinder('tower', { diameter: 1.6, height: h + 2, tessellation: 12 }, scene);
        tower.position.set(side * (w / 2 + 0.5), (h + 2) / 2, -d / 2 + 0.5); tower.material = wallMat; tower.parent = root;
        const dome = MeshBuilder.CreateSphere('dome', { diameter: 1.8, segments: 12 }, scene);
        dome.scaling.y = 0.85;
        dome.position.set(side * (w / 2 + 0.5), h + 2.2, -d / 2 + 0.5); dome.material = roofMat; dome.parent = root;
        const finial = MeshBuilder.CreateCylinder('tower finial', { diameterTop: 0, diameterBottom: 0.22, height: 0.5, tessellation: 8 }, scene);
        finial.position.set(side * (w / 2 + 0.5), h + 3.1, -d / 2 + 0.5); finial.material = trimMat; finial.parent = root;
      }
    }
    if (design.theme === 'mushroom') {
      const cap = MeshBuilder.CreateSphere('cap', { diameter: w + 2, segments: 16 }, scene);
      cap.scaling.y = 0.5; cap.position.set(0, h + 0.7, 0); cap.material = roofMat; cap.parent = root;
      const rim = MeshBuilder.CreateTorus('cap rim', { diameter: w + 1.62, thickness: 0.16, tessellation: 24 }, scene);
      rim.position.set(0, h + 0.72, 0); rim.material = trimMat; rim.parent = root;
    }
    // owner nameplate
    const plate = MeshBuilder.CreatePlane('nameplate', { width: 3.2, height: 0.7 }, scene);
    plate.position.set(0, h + 2.2, 0); plate.billboardMode = 7; plate.parent = root;
    const tex = new DynamicTexture('name-' + plotId, { width: 256, height: 64 }, scene, false);
    tex.hasAlpha = true;
    const lotData = lotById(plotId);
    const ownerName = lotData?.ownerName || '';
    tex.drawText(ownerName ? ownerName : 'Vacant', null, 44, 'bold 30px Arial', '#ffffff', 'transparent', true);
    const mat = new StandardMaterial('nameMat ' + plotId, scene);
    mat.diffuseTexture = tex; mat.emissiveColor = new Color3(1, 1, 1); mat.backFaceCulling = false;
    plate.material = mat;
    return root;
  }

  function rebuildHouses() {
    for (const [id, mesh] of houseMeshes) {
      if (!lots.find(l => l.plotId === id && l.houseId)) { mesh.dispose(); houseMeshes.delete(id); houseSignatures.delete(id); }
    }
    for (const lot of lots) {
      if (!lot.houseId) continue;
      const sig = [lot.houseId, lot.rotation || 0, lot.offsetX || 0, lot.offsetZ || 0, lot.ownerName || ''].join('|');
      const existing = houseMeshes.get(lot.plotId);
      if (existing && houseSignatures.get(lot.plotId) === sig) continue;
      if (existing) { existing.dispose(); houseMeshes.delete(lot.plotId); }
      const m = buildHouseModel(lot.plotId, lot.houseId);
      if (lot.rotation) m.rotation.y += (lot.rotation * Math.PI) / 180;
      m.position.x += lot.offsetX || 0;
      m.position.z += lot.offsetZ || 0;
      houseMeshes.set(lot.plotId, m);
      houseSignatures.set(lot.plotId, sig);
    }
  }

  function buildInterior(plotId: number, designId: string): TransformNode {
    const design = HOUSE_BY_ID[designId] || HOUSE_DESIGNS[0];
    const root = new TransformNode('interior-' + plotId, scene);
    root.position.set(0, 0, 500);
    const wallMat = material('int wall ' + plotId, design.wall);
    const floorMat = material('int floor ' + plotId, '#d8c8aa');
    const roofMat = material('int ceil ' + plotId, design.accent);
    const w = 12, d = 10, h = 3.2;
    const floor = MeshBuilder.CreateBox('floor', { width: w, height: 0.15, depth: d }, scene);
    floor.position.set(0, 0.075, 0); floor.material = floorMat; floor.parent = root; floor.checkCollisions = true;
    const shell = { walls: [] as { axis: 'x' | 'z'; side: number; mesh: Mesh }[], ceiling: null as unknown as Mesh, w, d, h };
    const wallSpecs: { axis: 'x' | 'z'; side: number; x: number; z: number; width: number; depth: number }[] = [
      { axis: 'z', side: -1, x: 0, z: -d / 2, width: w, depth: 0.15 },
      { axis: 'z', side: 1, x: 0, z: d / 2, width: w, depth: 0.15 },
      { axis: 'x', side: -1, x: -w / 2, z: 0, width: 0.15, depth: d },
      { axis: 'x', side: 1, x: w / 2, z: 0, width: 0.15, depth: d },
    ];
    for (const spec of wallSpecs) {
      const wall = MeshBuilder.CreateBox('wall', { width: spec.width, height: h, depth: spec.depth }, scene);
      wall.position.set(spec.x, h / 2, spec.z); wall.material = wallMat; wall.parent = root; wall.checkCollisions = true;
      shell.walls.push({ axis: spec.axis, side: spec.side, mesh: wall });
    }
    const ceil = MeshBuilder.CreateBox('ceil', { width: w, height: 0.15, depth: d }, scene);
    ceil.position.set(0, h, 0); ceil.material = roofMat; ceil.parent = root;
    shell.ceiling = ceil;
    interiorShell.set(plotId, shell);
    // Skirting boards and a beam across the ceiling give the room depth.
    const intTrim = material('int trim ' + plotId, design.accent);
    for (const side of [-1, 1]) {
      const skirtingZ = MeshBuilder.CreateBox('int skirting', { width: w - 0.3, height: 0.22, depth: 0.12 }, scene);
      skirtingZ.position.set(0, 0.26, side * (d / 2 - 0.14)); skirtingZ.material = intTrim; skirtingZ.parent = root;
      const skirtingX = MeshBuilder.CreateBox('int skirting', { width: 0.12, height: 0.22, depth: d - 0.3 }, scene);
      skirtingX.position.set(side * (w / 2 - 0.14), 0.26, 0); skirtingX.material = intTrim; skirtingX.parent = root;
    }
    const beam = MeshBuilder.CreateBox('int ceiling beam', { width: w - 0.2, height: 0.16, depth: 0.2 }, scene);
    beam.position.set(0, h - 0.14, 0); beam.material = intTrim; beam.parent = root;
    // door opening at front
    const door = MeshBuilder.CreateBox('door', { width: 1.4, height: 2.4, depth: 0.2 }, scene);
    door.position.set(0, 1.2, -d / 2 - 0.1); door.material = material('door ' + plotId, '#754a32'); door.parent = root;
    // window
    const win = MeshBuilder.CreateBox('win', { width: 2.2, height: 1.4, depth: 0.15 }, scene);
    win.position.set(0, 2, d / 2 - 0.1); win.material = material('glass ' + plotId, '#6a9b9b'); win.parent = root;
    // rug
    const rug = MeshBuilder.CreateBox('rug', { width: 4, height: 0.05, depth: 3 }, scene);
    rug.position.set(0, 0.1, 0); rug.material = material('rug ' + plotId, design.accent); rug.parent = root;
    // storage chest
    const chest = MeshBuilder.CreateBox('chest', { width: 1.2, height: 0.9, depth: 0.8 }, scene);
    chest.position.set(-4, 0.45, -3.5); chest.material = material('chest ' + plotId, '#986445'); chest.parent = root; chest.checkCollisions = true;
    interiorFurniture.set(plotId, []);
    return root;
  }

  function buildFurnitureMesh(plotId: number, item: string, x: number, z: number, rot: number): TransformNode {
    const root = new TransformNode('furn-' + plotId + '-' + Math.random().toString(36).slice(2), scene);
    const interior = interiorMeshes.get(plotId);
    if (interior) root.parent = interior;
    root.position.set(x, 0, z);
    root.rotation.y = (rot * Math.PI) / 180;
    const mat = (name: string, color: string) => { const m = new StandardMaterial(name, scene); m.diffuseColor = Color3.FromHexString(color); return m; };
    if (item === 'garden-rug' || item === 'bamboo-lantern') {
      // rug-like flat box
      if (item === 'garden-rug') {
        const rug = MeshBuilder.CreateBox('rug', { width: 2.6, height: 0.06, depth: 1.8 }, scene);
        rug.position.y = 0.03; rug.material = mat('rug ' + plotId, '#b9a6e6'); rug.parent = root;
      } else {
        const base = MeshBuilder.CreateCylinder('lantern base', { diameter: 0.5, height: 0.15, tessellation: 12 }, scene);
        base.position.y = 0.075; base.material = mat('lantern base ' + plotId, '#986445'); base.parent = root;
        const pole = MeshBuilder.CreateCylinder('lantern pole', { diameter: 0.12, height: 1.2, tessellation: 8 }, scene);
        pole.position.y = 0.75; pole.material = mat('lantern pole ' + plotId, '#754a32'); pole.parent = root;
        const glow = MeshBuilder.CreateSphere('lantern glow', { diameter: 0.45, segments: 10 }, scene);
        glow.position.y = 1.45; glow.material = mat('lantern glow ' + plotId, '#ffe099'); glow.parent = root;
      }
    } else if (item === 'house-plant' || item === 'flower-pot') {
      const pot = MeshBuilder.CreateCylinder('pot', { diameter: 0.7, height: 0.5, tessellation: 12 }, scene);
      pot.position.y = 0.25; pot.material = mat('pot ' + plotId, '#b77d58'); pot.parent = root;
      const plant = MeshBuilder.CreateSphere('plant', { diameter: 0.9, segments: 10 }, scene);
      plant.position.y = 0.85; plant.material = mat('plant ' + plotId, '#5c9a62'); plant.parent = root;
      plant.scaling.y = 1.2;
    } else if (item === 'wall-art' || item === 'family-photo') {
      const frame = MeshBuilder.CreateBox('frame', { width: 1.6, height: 1.2, depth: 0.08 }, scene);
      frame.position.set(0, 1.6, -4.6); frame.material = mat('frame ' + plotId, '#754a32'); frame.parent = root;
      const art = MeshBuilder.CreateBox('art', { width: 1.4, height: 1.0, depth: 0.05 }, scene);
      art.position.set(0, 1.6, -4.55); art.material = mat('art ' + plotId, item === 'family-photo' ? '#ffe0f0' : '#b3d7e5'); art.parent = root;
    } else if (item === 'storage-chest') {
      const chest = MeshBuilder.CreateBox('chest', { width: 1.2, height: 0.9, depth: 0.8 }, scene);
      chest.position.y = 0.45; chest.material = mat('chest ' + plotId, '#986445'); chest.parent = root; chest.checkCollisions = true;
      const lid = MeshBuilder.CreateBox('lid', { width: 1.2, height: 0.15, depth: 0.8 }, scene);
      lid.position.y = 0.98; lid.material = mat('lid ' + plotId, '#7a5236'); lid.parent = root;
    } else if (item === 'wooden-table') {
      const wood = mat('table wood ' + plotId, '#8a5a3b');
      const top = MeshBuilder.CreateBox('table top', { width: 1.6, height: 0.12, depth: 0.9 }, scene);
      top.position.y = 0.78; top.material = wood; top.parent = root;
      for (const sx of [-0.65, 0.65]) for (const sz of [-0.33, 0.33]) {
        const leg = MeshBuilder.CreateBox('table leg', { width: 0.12, height: 0.72, depth: 0.12 }, scene);
        leg.position.set(sx, 0.36, sz); leg.material = wood; leg.parent = root;
      }
    } else if (item === 'wooden-chair') {
      const wood = mat('chair wood ' + plotId, '#8a5a3b');
      const seat = MeshBuilder.CreateBox('chair seat', { width: 0.68, height: 0.1, depth: 0.68 }, scene);
      seat.position.y = 0.5; seat.material = wood; seat.parent = root;
      for (const sx of [-0.26, 0.26]) for (const sz of [-0.26, 0.26]) {
        const leg = MeshBuilder.CreateBox('chair leg', { width: 0.09, height: 0.5, depth: 0.09 }, scene);
        leg.position.set(sx, 0.25, sz); leg.material = wood; leg.parent = root;
      }
      const back = MeshBuilder.CreateBox('chair back', { width: 0.68, height: 0.72, depth: 0.09 }, scene);
      back.position.set(0, 0.9, -0.3); back.material = wood; back.parent = root;
    } else if (item === 'oil-lamp') {
      const base = MeshBuilder.CreateCylinder('lamp base', { diameter: 0.4, height: 0.14, tessellation: 14 }, scene);
      base.position.y = 0.07; base.material = mat('lamp base ' + plotId, '#986445'); base.parent = root;
      const stem = MeshBuilder.CreateCylinder('lamp stem', { diameter: 0.1, height: 0.85, tessellation: 8 }, scene);
      stem.position.y = 0.56; stem.material = mat('lamp stem ' + plotId, '#754a32'); stem.parent = root;
      const glowMat = mat('lamp glow ' + plotId, '#ffe099');
      glowMat.emissiveColor = new Color3(.62, .45, .18);
      const globe = MeshBuilder.CreateSphere('lamp globe', { diameter: 0.42, segments: 12 }, scene);
      globe.position.y = 1.14; globe.material = glowMat; globe.parent = root;
      const cap = MeshBuilder.CreateCylinder('lamp cap', { diameterTop: 0.16, diameterBottom: 0.32, height: 0.18, tessellation: 12 }, scene);
      cap.position.y = 1.42; cap.material = mat('lamp cap ' + plotId, '#986445'); cap.parent = root;
    } else if (item === 'wooden-fence') {
      const wood = mat('fence wood ' + plotId, '#b0824f');
      for (const y of [0.42, 0.78]) {
        const rail = MeshBuilder.CreateBox('fence rail', { width: 1.8, height: 0.11, depth: 0.08 }, scene);
        rail.position.y = y; rail.material = wood; rail.parent = root;
      }
      for (const x of [-0.82, 0, 0.82]) {
        const post = MeshBuilder.CreateBox('fence post', { width: 0.13, height: 0.95, depth: 0.13 }, scene);
        post.position.set(x, 0.475, 0); post.material = wood; post.parent = root;
      }
    } else if (item === 'pet-bowl') {
      const bowl = MeshBuilder.CreateCylinder('pet bowl', { diameter: 0.56, height: 0.2, tessellation: 16 }, scene);
      bowl.position.y = 0.1; bowl.material = mat('pet bowl ' + plotId, '#d8c8aa'); bowl.parent = root;
      const water = MeshBuilder.CreateCylinder('pet bowl water', { diameter: 0.44, height: 0.05, tessellation: 16 }, scene);
      water.position.y = 0.19; water.material = mat('pet bowl water ' + plotId, '#63b8cf'); water.parent = root;
    } else {
      const box = MeshBuilder.CreateBox('furn', { width: 0.8, height: 0.8, depth: 0.8 }, scene);
      box.position.y = 0.4; box.material = mat('furn ' + plotId, '#d8c8aa'); box.parent = root;
    }
    return root;
  }

  async function rebuildInteriorFurniture(plotId: number) {
    const meshes = interiorFurniture.get(plotId) || [];
    meshes.forEach(m => m.dispose());
    interiorFurniture.set(plotId, []);
    const root = interiorMeshes.get(plotId);
    if (!root) return;
    let items: any[] = [];
    try { items = await economy.listFurniture(plotId); } catch { items = []; }
    const built: TransformNode[] = [];
    for (const f of items) {
      const m = buildFurnitureMesh(plotId, f.itemId, f.x, f.z, f.rot);
      built.push(m);
    }
    interiorFurniture.set(plotId, built);
  }

  // Cutaway: hide the wall between the camera and the room, and the ceiling
  // when the camera is above it, so the inside of the house is always visible.
  function updateInteriorView() {
    if (activeInteriorPlot === null) return;
    const shell = interiorShell.get(activeInteriorPlot);
    const root = interiorMeshes.get(activeInteriorPlot);
    if (!shell || !root) return;
    const lx = camera.position.x - root.position.x;
    const lz = camera.position.z - root.position.z;
    const ly = camera.position.y - root.position.y;
    for (const wall of shell.walls) {
      const local = wall.axis === 'x' ? lx : lz;
      const half = (wall.axis === 'x' ? shell.w : shell.d) / 2;
      const hidden = wall.side > 0 ? local > half : local < -half;
      wall.mesh.setEnabled(!hidden);
    }
    shell.ceiling.setEnabled(ly < shell.h - 0.1);
  }
  function resetInteriorView() {
    if (activeInteriorPlot === null) return;
    const shell = interiorShell.get(activeInteriorPlot);
    if (!shell) return;
    for (const wall of shell.walls) wall.mesh.setEnabled(true);
    shell.ceiling.setEnabled(true);
  }
  function enterInterior(plotId: number) {
    const lot = lotById(plotId);
    if (!lot || !lot.houseId) { showToast('No house here yet.'); return; }
    if (!canAccess(lot)) { showToast('This home is private.'); return; }
    if (!interiorMeshes.has(plotId)) {
      interiorMeshes.set(plotId, buildInterior(plotId, lot.houseId));
    }
    void rebuildInteriorFurniture(plotId);
    outdoorState = { x: player.position.x, y: player.position.y, z: player.position.z, rot: player.rotation.y };
    interiorMode = true;
    activeInteriorPlot = plotId;
    player.position.set(0, 1.12, 500);
    camera.alpha = 0; camera.radius = 12; camera.beta = 1.2;
    // The follow camera is paused indoors, so point its target at the room.
    camera.target.set(0, 2.15, 500);
    resetMovement();
    shade.hidden = true;
    nearbyRow.hidden = true;
    insideBar.hidden = false;
    updateInteriorView();
  }
  function exitInterior() {
    if (!outdoorState) return;
    resetInteriorView();
    activeInteriorPlot = null;
    interiorMode = false;
    player.position.set(outdoorState.x, outdoorState.y, outdoorState.z);
    player.rotation.y = outdoorState.rot;
    camera.target.set(outdoorState.x, outdoorState.y + 1.03, outdoorState.z);
    outdoorState = null;
    hidePanels();
  }

  function hidePanels() { shade.hidden = true; nearbyRow.hidden = true; insideBar.hidden = true; }

  function showPlotDialog(plotId: number) {
    selectedPlot = plotId;
    const lot = lotById(plotId);
    const plot = HOME_PLOTS.find(p => p.id === plotId)!;
    body.innerHTML = '';
    const title = document.createElement('h3'); title.textContent = 'Plot ' + plotNumber(plotId); body.appendChild(title);
    const info = document.createElement('p'); info.textContent = (lot?.ownerName ? 'Home of ' + lot.ownerName : 'Vacant') + ' · ' + (lot?.houseId ? (HOUSE_BY_ID[lot.houseId]?.name || lot.houseId) : 'No house yet');
    body.appendChild(info);

    if (lot?.houseId && lot.ownerId === economy.state.session?.player?.id) {
      const enterBtn = document.createElement('button'); enterBtn.className = 'housing-btn housing-enter-home'; enterBtn.textContent = 'Enter home';
      enterBtn.onclick = () => { shade.hidden = true; enterInterior(plotId); };
      body.appendChild(enterBtn);
    }

    if (!lot?.ownerId) {
      const claimBtn = document.createElement('button'); claimBtn.className = 'housing-btn'; claimBtn.textContent = 'Claim this lot';
      claimBtn.onclick = async () => {
        const ok = await economy.claimLot(plotId);
        if (ok) { showToast('Plot claimed.'); await refreshLots(); showPlotDialog(plotId); }
        else showToast(economy.state.message || 'Claim failed.');
      };
      if (economy.state.session?.player?.lot && economy.state.session.player.lot !== plotId) claimBtn.disabled = true;
      body.appendChild(claimBtn);
    } else if (lot.ownerId === economy.state.session?.player?.id) {
      // house selector (visual cards)
      const sel = document.createElement('select'); sel.className = 'housing-select'; sel.hidden = true;
      for (const h of HOUSE_DESIGNS) {
        const opt = document.createElement('option'); opt.value = h.id; opt.textContent = h.name + ' — ' + h.price + ' coins'; sel.appendChild(opt);
      }
      if (lot.houseId) sel.value = lot.houseId;
      body.appendChild(sel);
      const houseGrid = document.createElement('div'); houseGrid.className = 'housing-house-grid';
      const houseCards = new Map<string, HTMLButtonElement>();
      for (const h of HOUSE_DESIGNS) {
        const card = document.createElement('button'); card.type = 'button'; card.className = 'housing-house-card';
        card.dataset.id = h.id;
        const owned = economy.state.session?.player?.ownedHouses?.includes(h.id);
        card.innerHTML =
          '<svg class="housing-house-art" viewBox="0 0 40 30" aria-hidden="true"><polygon points="20,2 38,16 2,16" fill="' + h.roof + '"/><rect x="4" y="16" width="32" height="12" fill="' + h.wall + '"/><rect x="16" y="20" width="8" height="8" fill="#754a32"/></svg>' +
          '<span class="housing-house-swatch" style="background:linear-gradient(135deg,' + h.wall + ',' + h.roof + ')"></span>' +
          '<span class="housing-house-name">' + h.name + '</span>' +
          '<span class="housing-house-meta">' + h.price + ' coins' + (owned ? ' · owned' : '') + '</span>' +
          '<span class="housing-house-desc">' + h.description + '</span>';
        card.addEventListener('click', () => {
          sel.value = h.id;
          for (const [id, c] of houseCards) c.classList.toggle('is-selected', id === h.id);
        });
        houseCards.set(h.id, card);
        houseGrid.appendChild(card);
      }
      if (sel.value) { const c = houseCards.get(sel.value); if (c) c.classList.add('is-selected'); }
      body.appendChild(houseGrid);
      // placement controls (created first so the buttons can read them)
      const rotLabel = document.createElement('label'); rotLabel.textContent = 'House rotation (0° faces fountain; 15° steps)';
      const rot = document.createElement('input'); rot.type = 'range'; rot.min = '-180'; rot.max = '180'; rot.step = '15'; rot.value = String(lot.rotation || 0);
      const oxLabel = document.createElement('label'); oxLabel.textContent = 'Side offset';
      const ox = document.createElement('input'); ox.type = 'range'; ox.min = '-1.5'; ox.max = '1.5'; ox.step = '0.25'; ox.value = String(lot.offsetX || 0);
      const ozLabel = document.createElement('label'); ozLabel.textContent = 'Forward offset';
      const oz = document.createElement('input'); oz.type = 'range'; oz.min = '-2'; oz.max = '2'; oz.step = '0.25'; oz.value = String(lot.offsetZ || 0);

      const buyBtn = document.createElement('button'); buyBtn.className = 'housing-btn'; buyBtn.textContent = 'Buy & build here';
      buyBtn.onclick = async () => {
        const ok = await economy.buyHouse(sel.value);
        if (!ok) { showToast(economy.state.message || 'Buy failed.'); return; }
        const placeOk = await economy.placeHouse(plotId, 0, 0, 0, sel.value);
        if (placeOk) { showToast('House built.'); await refreshLots(); showPlotDialog(plotId); }
        else showToast(economy.state.message || 'Place failed.');
      };
      body.appendChild(buyBtn);

      const buildBtn = document.createElement('button'); buildBtn.className = 'housing-btn'; buildBtn.textContent = 'Rebuild selected design here';
      buildBtn.onclick = async () => {
        if (!economy.state.session?.player?.ownedHouses?.includes(sel.value)) { showToast('Buy this design first.'); return; }
        const placeOk = await economy.placeHouse(plotId, Number(rot.value), Number(ox.value), Number(oz.value), sel.value);
        if (placeOk) { showToast('House placed.'); await refreshLots(); showPlotDialog(plotId); }
        else showToast(economy.state.message || 'Place failed.');
      };
      body.appendChild(buildBtn);

      body.appendChild(rotLabel); body.appendChild(rot);
      body.appendChild(oxLabel); body.appendChild(ox);
      body.appendChild(ozLabel); body.appendChild(oz);
      const savePlace = document.createElement('button'); savePlace.className = 'housing-btn'; savePlace.textContent = 'Save placement';
      savePlace.onclick = async () => {
        const ok = await economy.placeHouse(plotId, Number(rot.value), Number(ox.value), Number(oz.value));
        if (ok) { showToast('Placement saved.'); await refreshLots(); showPlotDialog(plotId); }
        else showToast(economy.state.message || 'Save failed.');
      };
      body.appendChild(savePlace);

      // visitor mode
      const vLabel = document.createElement('label'); vLabel.textContent = 'Visitor access';
      const vSel = document.createElement('select'); vSel.className = 'housing-select';
      for (const m of ['owner', 'friends', 'invitees', 'public']) { const o = document.createElement('option'); o.value = m; o.textContent = m; vSel.appendChild(o); }
      vSel.value = lot.visitor || 'public';
      body.appendChild(vLabel); body.appendChild(vSel);
      const vBtn = document.createElement('button'); vBtn.className = 'housing-btn'; vBtn.textContent = 'Save access';
      vBtn.onclick = async () => {
        const ok = await economy.setVisitor(vSel.value);
        if (ok) { showToast('Access saved.'); await refreshLots(); showPlotDialog(plotId); }
        else showToast(economy.state.message || 'Save failed.');
      };
      body.appendChild(vBtn);

      // invite
      const invInput = document.createElement('input'); invInput.className = 'housing-input'; invInput.placeholder = 'Invite player name';
      const invBtn = document.createElement('button'); invBtn.className = 'housing-btn'; invBtn.textContent = 'Invite';
      invBtn.onclick = async () => {
        if (!invInput.value.trim()) { showToast('Type a player name first.'); return; }
        const ok = await economy.invite(plotId, invInput.value.trim(), true);
        if (ok) { showToast('Invited.'); await refreshLots(); showPlotDialog(plotId); }
        else showToast(economy.state.message || 'Invite failed.');
      };
      body.appendChild(invInput); body.appendChild(invBtn);

      // friends who may visit when access mode is 'friends'
      const fLabel = document.createElement('label'); fLabel.textContent = 'Friends (can visit in friends mode)';
      body.appendChild(fLabel);
      const fInput = document.createElement('input'); fInput.className = 'housing-input'; fInput.placeholder = 'Friend player name';
      const fBtn = document.createElement('button'); fBtn.className = 'housing-btn'; fBtn.textContent = 'Add friend';
      fBtn.onclick = async () => {
        if (!fInput.value.trim()) { showToast('Type a player name first.'); return; }
        const ok = await economy.setFriend(fInput.value.trim(), true);
        if (ok) { showToast('Friend added.'); showPlotDialog(plotId); }
        else showToast(economy.state.message || 'Friend update failed.');
      };
      body.appendChild(fInput); body.appendChild(fBtn);
      const fList = document.createElement('div'); fList.style.cssText = 'display:grid;gap:4px';
      body.appendChild(fList);
      void (async () => {
        const list = await economy.friends();
        for (const friend of list) {
          const row = document.createElement('div'); row.style.cssText = 'display:flex;justify-content:space-between;align-items:center;gap:8px';
          const who = document.createElement('span'); who.textContent = friend.name;
          const rmFriend = document.createElement('button'); rmFriend.className = 'housing-btn'; rmFriend.textContent = 'Remove';
          rmFriend.onclick = async () => {
            const ok = await economy.setFriend(friend.name, false);
            if (ok) { showToast('Friend removed.'); showPlotDialog(plotId); }
            else showToast(economy.state.message || 'Friend update failed.');
          };
          row.append(who, rmFriend); fList.appendChild(row);
        }
      })();

      // Leave a lot: clears the plot, keeps owned house designs, returns furniture.
      const leaveBtn = document.createElement('button'); leaveBtn.className = 'housing-btn'; leaveBtn.textContent = 'Leave this lot';
      const leaveNote = document.createElement('p'); leaveNote.textContent = 'Leaving frees the plot and returns placed furniture to your bag.'; leaveNote.hidden = true;
      const leaveYes = document.createElement('button'); leaveYes.className = 'housing-btn'; leaveYes.textContent = 'Yes, leave lot'; leaveYes.hidden = true;
      leaveBtn.onclick = () => { leaveNote.hidden = false; leaveYes.hidden = false; };
      leaveYes.onclick = async () => {
        const ok = await economy.releaseLot(plotId);
        if (ok) { showToast('Lot left.'); await refreshLots(); showPlotDialog(plotId); }
        else showToast(economy.state.message || 'Leave lot failed.');
      };
      body.append(leaveBtn, leaveNote, leaveYes);
    } else {
      const visitBtn = document.createElement('button'); visitBtn.className = 'housing-btn'; visitBtn.textContent = 'Visit home';
      visitBtn.disabled = !canAccess(lot);
      visitBtn.onclick = () => { shade.hidden = true; enterInterior(plotId); };
      body.appendChild(visitBtn);
      const msg = document.createElement('p'); msg.textContent = canAccess(lot) ? 'You may enter.' : 'This home is private.';
      body.appendChild(msg);
    }
    shade.hidden = false;
  }

  function showInteriorPanel(plotId: number) {
    body.innerHTML = '';
    const title = document.createElement('h3'); title.textContent = 'Inside Plot ' + plotNumber(plotId); body.appendChild(title);
    const info = document.createElement('p'); info.textContent = 'Place, move, rotate or remove furniture. Only the owner can change the layout.';
    body.appendChild(info);
    const hint = document.createElement('p'); hint.textContent = 'Furniture stands on the 8 floor slots. Items stay at least 1.4 m apart.';
    body.appendChild(hint);
    const isOwner = lotById(plotId)?.ownerId === economy.state.session?.player?.id;
    if (isOwner) {
      // furniture items only
      const furnItems = Object.entries(economy.inventory() || {}).filter(([id, n]) => (n as number) > 0 && economy.itemDef(id)?.category === 'furniture');
      const sel = document.createElement('select'); sel.className = 'housing-select';
      if (furnItems.length === 0) { const o = document.createElement('option'); o.value = ''; o.textContent = 'No furniture in bag'; sel.appendChild(o); }
      for (const [id] of furnItems) { const o = document.createElement('option'); o.value = id; o.textContent = economy.itemDef(id).name; sel.appendChild(o); }
      body.appendChild(sel);
      const slotLabel = document.createElement('p'); slotLabel.textContent = 'Place new item on a floor slot (8):';
      body.appendChild(slotLabel);
      const slots = document.createElement('div'); slots.style.cssText = 'display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin:6px 0';
      for (let i = 0; i < 8; i++) {
        const x = (i % 4) * 2.5 - 3.75;
        const z = Math.floor(i / 4) * 2.5 - 1.25;
        const btn = document.createElement('button'); btn.className = 'housing-btn'; btn.textContent = 'Slot ' + (i + 1);
        btn.onclick = async () => {
          if (!sel.value) { showToast('Buy furniture at the market first.'); return; }
          const ok = await economy.furniture('place', { plotId, itemId: sel.value, x, z, rot: 0 });
          if (ok) { showToast('Placed.'); await rebuildInteriorFurniture(plotId); await refreshLots(); showInteriorPanel(plotId); }
          else showToast(economy.state.message || 'Place failed.');
        };
        slots.appendChild(btn);
      }
      body.appendChild(slots);

      // list placed furniture with move, rotate and remove options
      const listTitle = document.createElement('p'); listTitle.textContent = 'Placed furniture:'; body.appendChild(listTitle);
      const furnList = document.createElement('div'); furnList.style.cssText = 'display:grid;gap:6px';
      body.appendChild(furnList);
      void (async () => {
        const items = await economy.listFurniture(plotId);
        if (items.length === 0) { const p = document.createElement('p'); p.textContent = 'None yet.'; furnList.appendChild(p); return; }
        for (const f of items) {
          const wrap = document.createElement('div'); wrap.style.cssText = 'display:grid;gap:6px;padding:6px 8px;border:1px solid #aac0a1;border-radius:10px';
          const row = document.createElement('div'); row.style.cssText = 'display:flex;justify-content:space-between;align-items:center;gap:8px';
          const label = document.createElement('span'); label.textContent = (economy.itemDef(f.itemId)?.name || f.itemId) + ' @ ' + f.x.toFixed(1) + ', ' + f.z.toFixed(1) + ' · ' + Math.round(f.rot) + '°';
          const tools = document.createElement('div'); tools.style.cssText = 'display:flex;gap:4px';
          const edit = document.createElement('button'); edit.className = 'housing-btn'; edit.textContent = 'Move / rotate';
          const rm = document.createElement('button'); rm.className = 'housing-btn'; rm.textContent = 'Remove';
          tools.append(edit, rm); row.append(label, tools);
          const pad = document.createElement('div'); pad.hidden = true; pad.style.cssText = 'display:grid;grid-template-columns:repeat(3,2.4rem);gap:4px;justify-content:start';
          const step = 0.5;
          const apply = async (x: number, z: number, rot: number) => {
            const cx = Math.max(-5, Math.min(5, x));
            const cz = Math.max(-4, Math.min(4, z));
            const ok = await economy.furniture('move', { plotId, id: f.id, x: cx, z: cz, rot: ((rot % 360) + 360) % 360 });
            if (ok) { showToast('Furniture moved.'); await rebuildInteriorFurniture(plotId); showInteriorPanel(plotId); }
            else showToast(economy.state.message || 'Move failed.');
          };
          const nudge = (text: string, dx: number, dz: number, col: number, rowNum: number) => {
            const b = document.createElement('button'); b.className = 'housing-btn'; b.textContent = text;
            b.setAttribute('aria-label', 'Move ' + text);
            b.style.gridColumn = String(col); b.style.gridRow = String(rowNum);
            b.onclick = () => { void apply(f.x + dx, f.z + dz, f.rot); };
            pad.appendChild(b);
          };
          nudge('▲', 0, -step, 2, 1);
          nudge('◀', -step, 0, 1, 2);
          nudge('▶', step, 0, 3, 2);
          nudge('▼', 0, step, 2, 3);
          const rotBtn = document.createElement('button'); rotBtn.className = 'housing-btn'; rotBtn.textContent = 'Rotate 90°';
          rotBtn.style.gridColumn = '1 / span 3';
          rotBtn.onclick = () => { void apply(f.x, f.z, f.rot + 90); };
          pad.appendChild(rotBtn);
          edit.onclick = () => { pad.hidden = !pad.hidden; };
          rm.onclick = async () => {
            const ok = await economy.furniture('remove', { id: f.id });
            if (ok) { showToast('Removed.'); await rebuildInteriorFurniture(plotId); showInteriorPanel(plotId); }
            else showToast(economy.state.message || 'Remove failed.');
          };
          wrap.append(row, pad);
          furnList.appendChild(wrap);
        }
      })();

      const exitBtn = document.createElement('button'); exitBtn.className = 'housing-btn'; exitBtn.textContent = 'Exit home';
      exitBtn.onclick = () => { shade.hidden = true; exitInterior(); };
      body.appendChild(exitBtn);
    } else {
      const exitBtn = document.createElement('button'); exitBtn.className = 'housing-btn'; exitBtn.textContent = 'Exit home';
      exitBtn.onclick = () => { shade.hidden = true; exitInterior(); };
      body.appendChild(exitBtn);
    }
    shade.hidden = false;
  }

  // nearby interaction
  let lastNear = 0;
  function updateNearby() {
    let nearest: any = null; let best = 4.5;
    for (const plot of HOME_PLOTS) {
      const e = plotEntrance(plot), door = plotDoorApproach(plot);
      // A house must be enterable while standing at its front door, not only
      // near a side plot marker (especially Plot 01 by the jeepney bay).
      const d = Math.min(Math.hypot(player.position.x - e.x, player.position.z - e.z),
        Math.hypot(player.position.x - door.x, player.position.z - door.z));
      if (d < best) { best = d; nearest = plot; }
    }
    if (!nearest) { nearbyRow.hidden = true; return; }
    const lot = lotById(nearest.id);
    nearbyRow.hidden = false;
    nearby.textContent = 'Plot ' + plotNumber(nearest.id) + ' · ' + (lot?.ownerName ? lot.ownerName + ' home' : 'Vacant');
    nearby.onclick = () => showPlotDialog(nearest.id);
    const canEnter = !!(lot?.houseId && canAccess(lot));
    nearbyEnter.hidden = !canEnter;
    if (canEnter) {
      const own = lot.ownerId === economy.state.session?.player?.id;
      nearbyEnter.textContent = own ? 'Enter home' : 'Visit home';
      nearbyEnter.onclick = () => { nearbyRow.hidden = true; enterInterior(nearest.id); };
    }
  }

  insideFurnish.onclick = () => { if (activeInteriorPlot !== null) showInteriorPanel(activeInteriorPlot); };
  insideExit.onclick = () => { exitInterior(); };
  closeBtn.onclick = () => { shade.hidden = true; };
  shade.addEventListener('click', e => { if (e.target === shade) shade.hidden = true; });

  return {
    update(dt: number) {
      if (interiorMode) { updateInteriorView(); return; }
      updateNearby();
    },
    isOpen: () => !shade.hidden,
    isInterior: () => interiorMode,
    enterExterior: () => { if (interiorMode) exitInterior(); },
    // Outdoor position to save, even while the player stands inside a home.
    savedPosition: () => outdoorState ? { x: outdoorState.x, z: outdoorState.z } : { x: player.position.x, z: player.position.z },
    refreshLots,
  };
}

// CSS
const style = document.createElement('style');
style.textContent = `
.housing-ui [hidden]{display:none!important}
.housing-nearby-row{position:fixed;left:50%;bottom:18%;transform:translateX(-50%);z-index:24;display:flex;gap:8px;align-items:center;justify-content:center;max-width:94vw}
.housing-nearby,.housing-nearby-enter{padding:9px 16px;border:2px solid #f4d396;border-radius:22px;background:#315d58ee;color:#fff8e6;font:700 13px system-ui;touch-action:manipulation;cursor:pointer;white-space:nowrap}
.housing-nearby-enter{background:#d9952fee;border-color:#fff0c4;color:#2b1c07}
.housing-inside{position:fixed;left:50%;bottom:18%;transform:translateX(-50%);z-index:25;display:flex;gap:8px;align-items:center;padding:6px 8px 6px 14px;border:2px solid #f4d396;border-radius:22px;background:#1c3b46e6;color:#fff8e6;font:700 12px system-ui;max-width:94vw}
.housing-inside-title{white-space:nowrap}
.housing-enter-home{font-size:14px;padding:11px 14px;background:#b97a1f}
.housing-shade{position:fixed;inset:0;z-index:46;background:#123f4d78;display:grid;place-items:center;padding:10px}
.housing-dialog{width:min(420px,94vw);box-sizing:border-box;max-height:calc(100vh - 20px);max-height:calc(100dvh - 20px);overflow:auto;overscroll-behavior:contain;touch-action:pan-y;background:#fff6dd;border:2px solid #dbbe8e;border-radius:20px;padding:14px 18px;color:#284d46}
.housing-dialog header{display:flex;justify-content:space-between;align-items:center}
.housing-dialog h2{margin:0;font-size:20px}
.housing-dialog h3{margin:0 0 6px;font-size:18px}
.housing-body{display:grid;gap:8px;margin-top:8px}
.housing-body p{margin:0;font-size:12px;color:#5a7970}
.housing-btn{padding:9px 12px;border:0;border-radius:10px;background:#367b69;color:white;font:700 12px system-ui;cursor:pointer;touch-action:manipulation}
.housing-btn:disabled{opacity:.5}
.housing-select,.housing-input{padding:8px;border-radius:10px;border:1px solid #aac0a1;background:#fffdf2;color:#284d46;font:13px system-ui}
.housing-house-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:6px 0}
.housing-house-card{display:grid;gap:2px;padding:8px;border:1px solid #c9d9c4;border-radius:12px;background:#fffdf2;color:#284d46;font:600 11px system-ui;cursor:pointer;text-align:left;touch-action:manipulation}
.housing-house-card .housing-house-art{width:100%;height:34px;border-radius:8px;border:1px solid #b9a98a;margin-bottom:2px;background:#fffdf2}
.housing-house-card .housing-house-swatch{width:100%;height:8px;border-radius:4px;border:1px solid #b9a98a;margin-bottom:2px}
.housing-house-card .housing-house-name{font:700 12px system-ui}
.housing-house-card .housing-house-meta{font:600 10px system-ui;color:#5a7970}
.housing-house-card .housing-house-desc{font:500 10px system-ui;color:#5a7970;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.housing-house-card.is-selected{border-color:#367b69;background:#e8f3ee;box-shadow:0 0 0 2px #367b69 inset}
.housing-body label{font-size:12px;font-weight:700}
.housing-body input[type=range]{width:100%;margin:0;accent-color:#367b69}
.housing-toast{position:fixed;left:50%;bottom:26%;transform:translateX(-50%);z-index:50;padding:9px 16px;border-radius:16px;background:#fff0b9f5;border:2px solid #fff7dd;color:#174052;font:700 13px system-ui}
`;
document.head.appendChild(style);
