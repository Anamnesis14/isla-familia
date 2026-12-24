import { Color3, DynamicTexture, MeshBuilder, Scene, StandardMaterial, TransformNode, Vector3 } from '@babylonjs/core';
import { HOME_PLOTS, plotEntrance, findPlot, plotNumber } from './bayanihan-landscape-layout';
import { HOUSE_DESIGNS, HOUSE_BY_ID, type HouseDesign } from './item-catalog';

type Economy = any;

export function createHousing(scene: Scene, player: any, camera: any, economy: Economy, resetMovement: () => void, onSignIn?: () => void) {
  const root = document.createElement('div');
  root.className = 'housing-ui';
  root.innerHTML = `
    <button type="button" class="housing-nearby" hidden></button>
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
  const nearby = root.querySelector<HTMLButtonElement>('.housing-nearby')!;
  const closeBtn = root.querySelector<HTMLButtonElement>('.housing-close')!;
  const toast = root.querySelector<HTMLElement>('.housing-toast')!;
  let lots: any[] = [];
  let selectedPlot: number | null = null;
  let interiorMode = false;
  let outdoorState: { x: number; z: number; rot: number } | null = null;
  const houseMeshes = new Map<number, TransformNode>();
  const houseSignatures = new Map<number, string>();
  const interiorMeshes = new Map<number, TransformNode>();
  const interiorFurniture = new Map<number, TransformNode[]>();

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
    const angle = lot.angle;
    const cx = lot.x + (lot as any).frontX * 0; // center of lot
    const cz = lot.z;
    root.position.set(cx, 0, cz);
    root.rotation.y = angle;
    const wallMat = material('house wall ' + plotId, design.wall);
    const roofMat = material('house roof ' + plotId, design.roof);
    const trimMat = material('house trim ' + plotId, design.accent);
    const doorMat = material('house door ' + plotId, '#754a32');
    const glassMat = material('house glass ' + plotId, '#6a9b9b');
    const w = 7.2, d = 8.4, h = 3.6;
    // foundation
    const foundation = MeshBuilder.CreateBox('foundation', { width: w + 0.6, height: 0.3, depth: d + 0.6 }, scene);
    foundation.position.set(0, 0.15, 0); foundation.material = material('foundation ' + plotId, '#d9d4c8'); foundation.parent = root;
    // walls
    const walls = MeshBuilder.CreateBox('walls', { width: w, height: h, depth: d }, scene);
    walls.position.set(0, h / 2 + 0.3, 0); walls.material = wallMat; walls.parent = root;
    walls.checkCollisions = true;
    // roof (pitched)
    for (const side of [-1, 1]) {
      const panel = MeshBuilder.CreateBox('roof panel', { width: w / 2 + 0.4, height: 0.2, depth: d + 0.6 }, scene);
      panel.position.set(side * w / 4, h + 0.9, 0); panel.rotation.z = -side * 0.55; panel.material = roofMat; panel.parent = root;
    }
    const ridge = MeshBuilder.CreateBox('ridge', { width: 0.3, height: 0.3, depth: d + 0.6 }, scene);
    ridge.position.set(0, h + 1.5, 0); ridge.material = roofMat; ridge.parent = root;
    // door
    const door = MeshBuilder.CreateBox('door', { width: 1.4, height: 2.4, depth: 0.15 }, scene);
    door.position.set(0, 1.5, d / 2 + 0.08); door.material = doorMat; door.parent = root;
    // windows
    for (const dx of [-w * 0.28, w * 0.28]) {
      const win = MeshBuilder.CreateBox('window', { width: 1.2, height: 1.2, depth: 0.15 }, scene);
      win.position.set(dx, h * 0.55, d / 2 + 0.09); win.material = glassMat; win.parent = root;
    }
    // accent trim
    const trim = MeshBuilder.CreateBox('trim', { width: w + 0.2, height: 0.15, depth: 0.15 }, scene);
    trim.position.set(0, h + 0.3, d / 2 + 0.1); trim.material = trimMat; trim.parent = root;
    // theme extras
    if (design.theme === 'magic' || design.theme === 'fairy') {
      for (let i = 0; i < 4; i++) {
        const orb = MeshBuilder.CreateSphere('orb', { diameter: 0.35, segments: 8 }, scene);
        orb.position.set((i - 1.5) * 1.6, 0.6, d / 2 + 0.6); orb.material = trimMat; orb.parent = root;
      }
    }
    if (design.theme === 'tree-house' || design.theme === 'woodland') {
      const trunk = MeshBuilder.CreateCylinder('trunk', { diameter: 0.9, height: h + 1, tessellation: 8 }, scene);
      trunk.position.set(-w / 2 - 0.6, (h + 1) / 2, 0); trunk.material = material('trunk ' + plotId, '#70513b'); trunk.parent = root;
    }
    if (design.theme === 'royal' || design.theme === 'arabian') {
      for (const side of [-1, 1]) {
        const tower = MeshBuilder.CreateCylinder('tower', { diameter: 1.6, height: h + 2, tessellation: 12 }, scene);
        tower.position.set(side * (w / 2 + 0.5), (h + 2) / 2, -d / 2 + 0.5); tower.material = wallMat; tower.parent = root;
        const dome = MeshBuilder.CreateSphere('dome', { diameter: 1.8, segments: 12 }, scene);
        dome.position.set(side * (w / 2 + 0.5), h + 2.2, -d / 2 + 0.5); dome.material = roofMat; dome.parent = root;
      }
    }
    if (design.theme === 'mushroom') {
      const cap = MeshBuilder.CreateSphere('cap', { diameter: w + 2, segments: 12 }, scene);
      cap.scaling.y = 0.5; cap.position.set(0, h + 0.6, 0); cap.material = roofMat; cap.parent = root;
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
    for (const [x, z, ww, dd] of [[0, -d / 2, w, 0.15], [0, d / 2, w, 0.15], [-w / 2, 0, 0.15, d], [w / 2, 0, 0.15, d]] as any[]) {
      const wall = MeshBuilder.CreateBox('wall', { width: ww === 0.15 ? 0.15 : ww, height: h, depth: ww === 0.15 ? d : 0.15 }, scene);
      wall.position.set(x, h / 2, z); wall.material = wallMat; wall.parent = root; wall.checkCollisions = true;
    }
    const ceil = MeshBuilder.CreateBox('ceil', { width: w, height: 0.15, depth: d }, scene);
    ceil.position.set(0, h, 0); ceil.material = roofMat; ceil.parent = root;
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

  function enterInterior(plotId: number) {
    const lot = lotById(plotId);
    if (!lot || !lot.houseId) { showToast('No house here yet.'); return; }
    if (!canAccess(lot)) { showToast('This home is private.'); return; }
    if (!interiorMeshes.has(plotId)) {
      interiorMeshes.set(plotId, buildInterior(plotId, lot.houseId));
    }
    void rebuildInteriorFurniture(plotId);
    outdoorState = { x: player.position.x, z: player.position.z, rot: player.rotation.y };
    interiorMode = true;
    player.position.set(0, 1.12, 500);
    camera.alpha = 0; camera.radius = 12; camera.beta = 1.2;
    resetMovement();
    showInteriorPanel(plotId);
  }
  function exitInterior() {
    if (!outdoorState) return;
    interiorMode = false;
    player.position.set(outdoorState.x, 1.12, outdoorState.z);
    player.rotation.y = outdoorState.rot;
    outdoorState = null;
    hidePanels();
  }

  function hidePanels() { shade.hidden = true; nearby.hidden = true; }

  function showPlotDialog(plotId: number) {
    selectedPlot = plotId;
    const lot = lotById(plotId);
    const plot = HOME_PLOTS.find(p => p.id === plotId)!;
    body.innerHTML = '';
    const title = document.createElement('h3'); title.textContent = 'Plot ' + plotNumber(plotId); body.appendChild(title);
    const info = document.createElement('p'); info.textContent = (lot?.ownerName ? 'Home of ' + lot.ownerName : 'Vacant') + ' · ' + (lot?.houseId ? (HOUSE_BY_ID[lot.houseId]?.name || lot.houseId) : 'No house yet');
    body.appendChild(info);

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
      const rotLabel = document.createElement('label'); rotLabel.textContent = 'Rotation (15° steps)';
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

      if (lot.houseId) {
        const enterBtn = document.createElement('button'); enterBtn.className = 'housing-btn'; enterBtn.textContent = 'Enter home';
        enterBtn.onclick = () => { shade.hidden = true; enterInterior(plotId); };
        body.appendChild(enterBtn);
      }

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
      const e = plotEntrance(plot);
      const d = Math.hypot(player.position.x - e.x, player.position.z - e.z);
      if (d < best) { best = d; nearest = plot; }
    }
    if (!nearest) { nearby.hidden = true; return; }
    const lot = lotById(nearest.id);
    nearby.hidden = false;
    nearby.textContent = 'Plot ' + plotNumber(nearest.id) + ' · ' + (lot?.ownerName ? lot.ownerName + ' home' : 'Vacant');
    nearby.onclick = () => showPlotDialog(nearest.id);
  }

  closeBtn.onclick = () => { shade.hidden = true; };
  shade.addEventListener('click', e => { if (e.target === shade) shade.hidden = true; });

  return {
    update(dt: number) {
      if (interiorMode) return;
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
.housing-nearby{position:fixed;left:50%;bottom:18%;transform:translateX(-50%);z-index:24;padding:9px 16px;border:2px solid #f4d396;border-radius:22px;background:#315d58ee;color:#fff8e6;font:700 13px system-ui;touch-action:manipulation;cursor:pointer}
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
