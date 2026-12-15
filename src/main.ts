import { Engine, Scene, ArcRotateCamera, HemisphericLight, DirectionalLight, Vector3, MeshBuilder, StandardMaterial, Color3, TransformNode } from '@babylonjs/core';
import { MobileControls } from './mobile-controls';
import { createGameSettings } from './game-settings';
import { enhanceWorld } from './scenery';
import { createWorldPolish } from './world-polish';
import { createWelcomeWalk } from './welcome-walk';
import { createAnimatedAvatar } from './avatar';
import { createFamilyGarden } from './garden-gameplay';
import { createJeepneyMap } from './jeepney-map';
import { enableLandscapeOnStart } from './orientation';
import { improveWorldGraphics } from './graphics-pass';
import { addCozyDetails } from './cozy-details';
import { createCozyCamera } from './cozy-camera';
import { addLicensedNature } from './licensed-nature';
enableLandscapeOnStart();


const canvas = document.querySelector<HTMLCanvasElement>('#game');
if (!canvas) throw new Error('Game canvas missing');
const engine = new Engine(canvas, true, { adaptToDeviceRatio: false });
// Graphics rendering scale is controlled by player preferences.
const scene = new Scene(engine);
scene.clearColor.set(0.64, 0.83, 0.97, 1);
scene.collisionsEnabled = true;
const camera = new ArcRotateCamera('follow-camera', Math.PI / 2, 1.2, 14, new Vector3(0, 2.15, 18), scene);
camera.inputs.removeByType("ArcRotateCameraKeyboardMoveInput");
camera.attachControl(canvas, true);
const gameSettings = createGameSettings(engine, camera);
camera.lowerRadiusLimit = 7;
camera.upperRadiusLimit = 27;
camera.lowerBetaLimit = 0.35;
camera.upperBetaLimit = 1.48;
camera.wheelPrecision = 38;
camera.panningSensibility = 0;
new HemisphericLight('sky-light', new Vector3(0.3, 1, 0.2), scene).intensity = 0.9;
const sun = new DirectionalLight('sun', new Vector3(-0.5, -1, 0.45), scene);
sun.intensity = 0.85;

const material = (name: string, color: string) => { const m = new StandardMaterial(name, scene); m.diffuseColor = Color3.FromHexString(color); return m; };
const grass = material('lush grass', '#7cad72');
const road = material('warm stone road', '#b7a88f');
const path = material('paving', '#d8c8aa');
const stone = material('fountain stone', '#d9d4c8');
stone.specularColor = new Color3(.14, .13, .11);
stone.specularPower = 28;
const water = material('fountain water', '#63b8cf');
water.specularColor = new Color3(.65, .83, .88);
water.specularPower = 72;
water.alpha = 0.82;
const roof = material('terracotta roofs', '#a94e39');
const timber = material('wood', '#754a32');
const leaves = material('tree canopy', '#43895b');
const treeShadow = material('tree ground contact shade', '#3f7444');
treeShadow.alpha = 0.22;
treeShadow.disableLighting = true;
treeShadow.backFaceCulling = false;
const trunk = material('tree trunks', '#70513b');
const cream = material('cream walls', '#f4e1ba');
const homePaints = [
  material('home peach plaster', '#f3bba4'),
  material('home buttercream plaster', '#f5dc9d'),
  material('home mint plaster', '#b2d6bc'),
  material('home lavender plaster', '#cbbde3'),
  material('home sky plaster', '#b3d7e5'),
  material('home rose plaster', '#e8b5c6')
];
const gold = material('golden trim', '#dfae5d');
const playerMat = material('player blue', '#2873c7');

function box(name: string, width: number, height: number, depth: number, x: number, y: number, z: number, mat: StandardMaterial, solid = false) {
  const mesh = MeshBuilder.CreateBox(name, { width, height, depth }, scene);
  mesh.position.set(x, y, z);
  mesh.material = mat;
  mesh.checkCollisions = solid;
  return mesh;
}
function cylinder(name: string, diameter: number, height: number, x: number, y: number, z: number, mat: StandardMaterial, solid = false) {
  const mesh = MeshBuilder.CreateCylinder(name, { diameter, height, tessellation: 32 }, scene);
  mesh.position.set(x, y, z);
  mesh.material = mat;
  mesh.checkCollisions = solid;
  return mesh;
}
// Restore the circular island world around the existing playable Bayanihan.
// Keep the town's original ground collider and all church/gameplay coordinates.
const terrain = MeshBuilder.CreateCylinder('island terrain', {
  diameter: 190, height: .38, tessellation: 96
}, scene);
terrain.position.y = -.21;
terrain.material = grass;
terrain.checkCollisions = true;
const sea = material('isla familia surrounding sea', '#65b8c9');
sea.specularColor = new Color3(.22, .43, .46);
sea.specularPower = 28;
const ocean = MeshBuilder.CreateGround('isla familia ocean', {
  width: 720, height: 720, subdivisions: 1
}, scene);
ocean.position.y = -1.65;
ocean.material = sea;
ocean.isPickable = false;
// Surrounding islands share the established seven-village plan. They remain
// open land for now; the original town, church and controls stay playable.
const satelliteIslands = [
  { name: 'Farm Village', x: 0, z: -188, color: '#a6c47b' },
  { name: 'Fishing Village', x: 164, z: -106, color: '#9cc8ad' },
  { name: 'Market Village', x: 164, z: 106, color: '#c2c790' },
  { name: 'Fighting Village', x: 0, z: 192, color: '#afb887' },
  { name: 'Festival Village', x: -164, z: 106, color: '#bfcb89' },
  { name: 'Enchanted Forest', x: -164, z: -106, color: '#6bad83' }
];
const bridgeStone = material('island connecting causeways', '#c8b48b');
for (const island of satelliteIslands) {
  const land = MeshBuilder.CreateCylinder(island.name + ' island terrain', {
    diameter: 124, height: 2.5, tessellation: 64
  }, scene);
  // Match Bayanihan's ground height so the avatar can enter each island.
  land.position.set(island.x, -1.27, island.z);
  land.material = material(island.name + ' grass', island.color);
  land.checkCollisions = true;
  const distance = Math.hypot(island.x, island.z);
  const ux = island.x / distance, uz = island.z / distance;
  // Join the two shorelines only. A center-to-center bridge would cut
  // straight through Bayanihan's church, fountain and residential roads.
  const innerShore = 94;
  const outerShore = distance - 61;
  const length = outerShore - innerShore + 3;
  const bridgeMid = (innerShore + outerShore) / 2;
  const bridge = MeshBuilder.CreateBox(island.name + ' walkable bridge', {
    width: 9, height: .35, depth: length
  }, scene);
  // Keep bridge deck level with both shores; avoid a collision step.
  bridge.position.set(ux * bridgeMid, -.195, uz * bridgeMid);
  bridge.rotation.y = Math.atan2(ux, uz);
  bridge.material = bridgeStone;
  bridge.checkCollisions = true;
}

// Roads form a cross around the central square, with a smaller perimeter lane.
box('east west road', 160, 0.06, 9, 0, 0.035, 0, road);
// Split the road around the church footprint: no road surface inside its nave.
// The central avenue still reaches the church entrance from the fountain.
box('north south road south approach', 9, 0.07, 105, 0, 0.04, 27.5, road);
box('north south road behind church', 9, 0.07, 31, 0, 0.04, -64.5, road);
box('town square', 29, 0.11, 29, 0, 0.085, 0, path);
for (const z of [-58, 58]) box('outer road', 122, 0.06, 5, 0, 0.04, z, road);
for (const x of [-58, 58]) box('outer road', 5, 0.06, 122, x, 0.04, 0, road);

// Central fountain: stone basin, translucent pool, pedestal, and sculpted tiers.
cylinder('fountain base', 9.2, 0.65, 0, 0.4, 0, stone);
const fountainBoundary = cylinder('fountain collision boundary', 9.2, 4, 0, 1.5, 0, stone, true);
fountainBoundary.isVisible = false;
fountainBoundary.isPickable = false;
cylinder('fountain pool', 7.6, 0.08, 0, 0.76, 0, water);
cylinder('fountain column', 1.3, 3.2, 0, 2.1, 0, stone, true);
cylinder('fountain lower bowl', 4.5, 0.32, 0, 3.45, 0, stone);
cylinder('fountain upper bowl', 2.4, 0.3, 0, 4.5, 0, stone);
cylinder('fountain spout', 0.25, 1, 0, 5.1, 0, water);

function building(name: string, x: number, z: number, w: number, d: number, h: number, civic = false, wallPaint = cream) {
  const group = new TransformNode(name, scene);
  const walls = box(`${name} walls`, w, h, d, x, h / 2, z, wallPaint, true);
  walls.parent = group;
  const cap = box(`${name} roof`, w + 1.5, 0.8, d + 1.5, x, h + 0.35, z, civic ? gold : roof, true);
  cap.parent = group;
  const door = box(`${name} door`, 1.6, 2.5, 0.13, x, 1.25, z + d / 2 + 0.08, timber);
  door.parent = group;
  for (const dx of [-w * 0.3, w * 0.3]) {
    const window = box(`${name} window`, 1.3, 1.3, 0.13, x + dx, h * 0.58, z + d / 2 + 0.09, water);
    window.parent = group;
  }
  // Layered exterior architecture: dimensional window reveals, shutters,
  // door arch and a recessed porch. These are real meshes, not painted decals.
  const trim = material(name + ' ivory trim', '#f9edda');
  const shutter = material(name + ' painted shutters', civic ? '#376a78' : '#57958c');
  const stepMat = material(name + ' entrance stone', '#d1bda0');
  const facade = z + d / 2;
  for (const dx of [-w * .3, w * .3]) {
    const wx = x + dx;
    for (const side of [-1, 1]) {
      const panel = box(name + ' window shutter', .37, 1.53, .15,
        wx + side * .89, h * .58, facade + .24, shutter);
      panel.rotation.y = side * .13;
    }
    box(name + ' window lintel', 2.23, .18, .25, wx, h * .58 + .85, facade + .22, trim);
    box(name + ' window sill', 2.3, .19, .38, wx, h * .58 - .85, facade + .25, trim);
  }
  for (const dx of [-1.12, 1.12]) {
    box(name + ' door surround', .24, 2.95, .3, x + dx, 1.47, facade + .23, trim);
  }
  box(name + ' door lintel', 2.48, .27, .36, x, 2.94, facade + .25, trim);
  for (let step = 0; step < 3; step++) {
    box(name + ' entrance stair', 3.6 + step * .42, .15, .63,
      x, .08 + step * .15, facade + 2.12 - step * .64, stepMat);
  }
  return group;
}
// Enterable church replaces the solid civic block: a broad front opening and
// two side entrances. Collision is applied only to the actual wall segments.
const churchWall = material('church warm limestone', '#f3e7d4');
const churchRoof = material('church terracotta roof', '#bd7765');
const churchFloor = material('church interior stone', '#e8d8bf');
const altarStone = material('church altar marble', '#eee9dd');
const churchZ = -37;
box('church nave floor', 20, .18, 20, 0, .10, churchZ, churchFloor);
for (const x of [-10, 10]) {
  // Side doors centered along each wall, each 4m wide.
  for (const z of [-44, -30]) box('church side wall', .55, 8, 6, x, 4, z, churchWall, true);
  box('church side doorway lintel', .55, 2.5, 8, x, 6.75, churchZ, churchWall, true);
}
// Front entrance faces the central fountain at z=-27.
for (const x of [-6.25, 6.25]) box('church front wall', 7.5, 8, .55, x, 4, -27, churchWall, true);
box('church front arch lintel', 5, 2.4, .55, 0, 6.8, -27, churchWall, true);
box('church rear wall', 20, 8, .55, 0, 4, -47, churchWall, true);
// Roof is elevated to keep the nave fully enterable; no invisible blocking volume.
box('church vaulted roof', 22, .9, 22, 0, 9.1, churchZ, churchRoof);
box('church altar platform', 7, .35, 3.6, 0, .32, -43.5, altarStone);
box('church altar', 3.8, 1.25, 1.3, 0, 1.08, -43.5, altarStone);
box('church crucifix vertical', .33, 3.2, .3, 0, 3.7, -46.58, timber);
box('church crucifix horizontal', 1.8, .3, .3, 0, 4.25, -46.58, timber);
for (const x of [-2.8, 2.8]) {
  cylinder('church candle', .13, .8, x, 1.15, -43.5, gold);
  const flame = MeshBuilder.CreateSphere('church candle flame', { diameter: .17, segments: 8 }, scene);
  flame.position.set(x, 1.65, -43.5);
  flame.material = material('candle flame glow ' + x, '#ffe6a0');
  flame.isPickable = false;
}
// Original stylized devotional sculptures: simplified silhouettes, not copied assets.
const statueStone = material('church sculpture ivory', '#e6ded0');
const maryBlue = material('Mary blue mantle', '#729cbd');
for (const [name, x, cloak] of [
  ['Mary', -6, maryBlue], ['Saint', 6, statueStone]
] as const) {
  cylinder(name + ' pedestal', 1.35, 1.1, x, .65, -44.7, altarStone);
  const body = MeshBuilder.CreateCylinder(name + ' robe', {
    diameterTop: .65, diameterBottom: 1.35, height: 2.1, tessellation: 12
  }, scene);
  body.position.set(x, 2.15, -44.7);
  body.material = cloak;
  body.isPickable = false;
  const head = MeshBuilder.CreateSphere(name + ' sculpted head', {
    diameter: .67, segments: 12
  }, scene);
  head.position.set(x, 3.48, -44.7);
  head.material = statueStone;
  head.isPickable = false;
}
// Original architectural detail for the enterable church. Keep all doorways clear.
const churchIvory = material('church carved ivory trim', '#fff2d8');
const churchAccent = material('church warm sandstone trim', '#c9a779');
const churchGlass = material('church stained teal glass', '#83bfc2');
for (const x of [-9.55, 9.55]) {
  for (const z of [-44, -30]) {
    box('church exterior pilaster', .8, 8.3, .85, x, 4.2, z, churchIvory);
    box('church pilaster foot', 1.18, .55, 1.25, x, .28, z, churchAccent);
    box('church pilaster capital', 1.2, .45, 1.3, x, 8.18, z, churchAccent);
  }
}
for (const x of [-9.1, 9.1]) {
  box('church front buttress', 1.2, 8.5, 1.35, x, 4.25, -26.8, churchIvory);
  box('church front buttress cap', 1.65, .48, 1.8, x, 8.55, -26.8, churchAccent);
}
box('church front decorative frieze', 20.6, .5, .95, 0, 8.6, -26.7, churchAccent);
box('church front ivory cornice', 22.2, .4, 1.25, 0, 9.03, -26.7, churchIvory);
for (const x of [-6.3, 6.3]) {
  box('church front stained window', 2.25, 2.5, .08, x, 5.35, -26.66, churchGlass);
  box('church window stone sill', 2.75, .22, .35, x, 3.98, -26.55, churchIvory);
  box('church window stone lintel', 2.75, .25, .35, x, 6.74, -26.55, churchIvory);
}
for (const z of [-43.8, -30.2]) {
  for (const x of [-10.32, 10.32]) {
    box('church side stone cornice', .45, .35, 6.5, x, 8.28, z, churchIvory);
  }
}
// Church roof and altar are non-blocking above the player's walking height;
// the nave and all three entry openings remain unobstructed.


building('Marketplace', 36, -31, 18, 13, 6);
building('Community Hall', -36, -31, 17, 13, 7);
for (const [i, x, z] of [[1,-38,28],[2,-20,39],[3,20,39],[4,39,28],[5,-38,-5],[6,38,-5]] as const) {
  building(`Family Home ${i}`, x, z, 11, 9, 5.5, false, homePaints[i - 1]);
}
function tree(x: number, z: number) {
  // Soft ground-contact shading anchors the tree in the world without
  // allocating expensive real-time shadow maps on mobile GPUs.
  const shade = MeshBuilder.CreateDisc('tree ground shadow', { radius: 3.2, tessellation: 20 }, scene);
  shade.rotation.x = Math.PI / 2;
  shade.position.set(x + 0.35, 0.115, z + 0.45);
  shade.material = treeShadow;
  shade.isPickable = false;
  // Layered asymmetric crowns read as trees rather than identical green balls.
  // Shared materials and low segment counts keep the mobile draw cost modest.
  cylinder('tree trunk', 0.78, 4.8, x, 2.4, z, trunk, true);
  // Overlapping, asymmetric foliage volumes create an organic crown rather
  // than the former stack of rigid cones. Low segment counts suit mobile.
  const variation = Math.abs(Math.sin(x * 12.9898 + z * 78.233));
  const crown = [
    [-1.3, 5.7, -.3, 3.9, 3.4, 3.6],
    [1.15, 5.95, .35, 4.1, 3.6, 3.8],
    [-.15, 6.85, -.6, 4.5, 3.8, 4.0],
    [.35, 7.3, .75, 3.8, 3.2, 3.7],
    [-.65, 5.45, 1.1, 3.3, 2.9, 3.4]
  ] as const;
  for (const [cx, cy, cz, sx, sy, sz] of crown) {
    const foliage = MeshBuilder.CreateSphere('tree canopy', {
      diameter: 1, segments: 9
    }, scene);
    foliage.position.set(
      x + cx * (.9 + variation * .18),
      cy + variation * .35,
      z + cz * (.9 + variation * .18)
    );
    foliage.scaling.set(sx, sy, sz);
    foliage.material = leaves;
    foliage.isPickable = false;
  }
  for (const side of [-1, 1]) {
    const branch = MeshBuilder.CreateCylinder('tree side branch', {
      diameterTop: .12, diameterBottom: .33, height: 2.5, tessellation: 6
    }, scene);
    branch.position.set(x + side * .75, 4.4, z);
    branch.rotation.z = side * .7;
    branch.material = trunk;
    branch.isPickable = false;
  }
}
for (const x of [-73,-65,-49,-25,25,49,65,73]) {
  for (const z of [-73,-65,65,73]) tree(x,z);
}
for (const z of [-46,-20,20,46]) {
  tree(-70,z); tree(70,z);
}
// Lightweight visual markers and an accessible world title.
const overlay = document.createElement('div');
overlay.setAttribute('aria-label','Isla Familia world information');
overlay.style.cssText = 'position:fixed;left:16px;top:14px;color:white;font:600 16px system-ui;text-shadow:0 2px 5px #233;pointer-events:none';
overlay.textContent = 'ISLA FAMILIA  •  Family Day 2027  •  World Preview';
document.body.appendChild(overlay);
const help = document.createElement('div');
help.style.cssText = 'position:fixed;left:16px;bottom:16px;color:white;background:#153c4baa;padding:10px 12px;border-radius:12px;font:13px system-ui;pointer-events:none';
help.textContent = 'Move: joystick inner ring  •  Run: outer ring  •  Look: swipe';
document.body.appendChild(help);

// Invisible collision capsule plus a simple original, animated family character.
const player = MeshBuilder.CreateCapsule('player collider', { height: 2.15, radius: 0.46 }, scene);
player.position.set(0, 1.12, 18);
// Face the town square and fountain on first entry, not the empty outer road.
player.rotation.y = Math.PI;
 // Isolated Cloudflare branch-preview camera fixture for automated visual QA.
 // This never activates on the production workers.dev hostname.
 if (window.location.hostname.startsWith('batch-') &&
     new URLSearchParams(window.location.search).get('qa') === 'home') {
   player.position.set(38, 1.12, 8);
   camera.alpha = Math.PI / 2;
   camera.radius = 12;
 }
player.isVisible = false;
player.checkCollisions = true;
player.ellipsoid = new Vector3(0.46, 1.05, 0.46);
const skin = material('skin', '#f5bf96');
const shirt = material('shirt', '#3986c6');
const pants = material('pants', '#314b76');
const shoes = material('shoes', '#28364e');
const hair = material('hair', '#423129');
const eyes = material('eyes', '#1b2933');
function characterPart(name: string, shape: 'sphere' | 'box', x: number, y: number, z: number, sx: number, sy: number, sz: number, mat: StandardMaterial) {
  const mesh = shape === 'sphere'
    ? MeshBuilder.CreateSphere(name, { diameter: 1, segments: 12 }, scene)
    : MeshBuilder.CreateBox(name, { size: 1 }, scene);
  mesh.parent = player;
  mesh.position.set(x, y, z);
  mesh.scaling.set(sx, sy, sz);
  mesh.material = mat;
  return mesh;
}
characterPart('torso', 'sphere', 0, -0.08, 0, 0.8, 0.92, 0.54, shirt);
characterPart('head', 'sphere', 0, 0.8, 0, 0.75, 0.78, 0.74, skin);
characterPart('hair', 'sphere', 0, 1.08, -0.035, 0.77, 0.32, 0.76, hair);
characterPart('left eye', 'sphere', -0.16, 0.82, 0.345, 0.09, 0.11, 0.05, eyes);
characterPart('right eye', 'sphere', 0.16, 0.82, 0.345, 0.09, 0.11, 0.05, eyes);
const leftArm = characterPart('left arm', 'sphere', -0.53, -0.08, 0, 0.26, 0.66, 0.27, skin);
const rightArm = characterPart('right arm', 'sphere', 0.53, -0.08, 0, 0.26, 0.66, 0.27, skin);
const leftLeg = characterPart('left leg', 'box', -0.21, -0.73, 0, 0.32, 0.65, 0.32, pants);
const rightLeg = characterPart('right leg', 'box', 0.21, -0.73, 0, 0.32, 0.65, 0.32, pants);
characterPart('left shoe', 'box', -0.21, -1.05, 0.08, 0.36, 0.17, 0.48, shoes);
characterPart('right shoe', 'box', 0.21, -1.05, 0.08, 0.36, 0.17, 0.48, shoes);
enhanceWorld(scene);
const animatedAvatar = createAnimatedAvatar(scene, player);
const cozyCamera = createCozyCamera(camera, player);
// Align the follow target immediately to prevent camera drift during first seconds.
cozyCamera.snap();
const controls = new MobileControls();
createWorldPolish(scene);
improveWorldGraphics(scene);
addCozyDetails(scene);
const welcomeWalk = createWelcomeWalk(scene, player);
const familyGarden = createFamilyGarden(scene, player);
const jeepneyMap = createJeepneyMap(scene, player, (x, z) => {
  // Arrival points are outside building colliders; snap the camera immediately.
  player.position.set(x, 1.12, z);
  cozyCamera.snap();
});
const keys = new Set<string>();
window.addEventListener('keydown', event => {
  keys.add(event.code);
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) event.preventDefault();
});
window.addEventListener('keyup', event => keys.delete(event.code));
window.addEventListener('blur', () => keys.clear());
const isDown = (code: string) => keys.has(code);
let walkCycle = 0;
if (matchMedia('(pointer: fine)').matches) help.textContent = 'WASD: move • Shift: run • Drag: camera';
// Navigation is bounded by the actual islands and connecting causeways,
// not the former 170m square. This makes the six surrounding islands reachable.
function isWalkableIsland(x: number, z: number): boolean {
  if (Math.hypot(x, z) <= 94) return true;
  for (const island of satelliteIslands) {
    if (Math.hypot(x - island.x, z - island.z) <= 61) return true;
    const distance = Math.hypot(island.x, island.z);
    const ux = island.x / distance, uz = island.z / distance;
    const along = x * ux + z * uz;
    const across = Math.abs(-z * ux + x * uz);
    if (along >= 92 && along <= distance - 59 && across <= 4.2) return true;
  }
  return false;
}
engine.runRenderLoop(() => {
  const dt = Math.min(engine.getDeltaTime() / 1000, 0.05);
  gameSettings.adaptiveResolution();
  const joystick = gameSettings.mapMovement(controls.getMovement());
  const horizontal = Math.max(-1, Math.min(1, joystick.x + Number(isDown('KeyD') || isDown('ArrowRight')) - Number(isDown('KeyA') || isDown('ArrowLeft'))));
  const vertical = Math.max(-1, Math.min(1, joystick.y + Number(isDown('KeyS') || isDown('ArrowDown')) - Number(isDown('KeyW') || isDown('ArrowUp'))));
  // Forward follows the visible camera, not the world axes.
  const forward = camera.target.subtract(camera.position);
  forward.y = 0;
  forward.normalize();
  const right = Vector3.Cross(forward, Vector3.Up()).normalize();
  const direction = right.scale(horizontal).add(forward.scale(-vertical));
  const moving = !jeepneyMap.isTraveling() && direction.lengthSquared() > 0.012;
  const running = controls.isRunning() || keys.has('ShiftLeft') || keys.has('ShiftRight');
  if (moving) {
    const speed = running ? 7.5 : 4.2;
    direction.normalize();
    const previousX = player.position.x;
    const previousZ = player.position.z;
    player.moveWithCollisions(direction.scale(speed * dt));
    if (!isWalkableIsland(player.position.x, player.position.z)) {
      player.position.x = previousX;
      player.position.z = previousZ;
    }
    const targetAngle = Math.atan2(direction.x, direction.z);
    const delta = targetAngle - player.rotation.y;
    player.rotation.y += Math.atan2(Math.sin(delta), Math.cos(delta)) * Math.min(1, dt * 12);
    walkCycle += dt * (speed > 5 ? 12 : 8);
  }
  animatedAvatar.update(moving ? (running ? 'run' : 'walk') : 'idle', dt);
  const swing = moving ? Math.sin(walkCycle) * 0.5 : 0;
  leftLeg.rotation.x = swing;
  rightLeg.rotation.x = -swing;
  leftArm.rotation.x = -swing * 0.7;
  rightArm.rotation.x = swing * 0.7;
  // Smoothly follow the avatar without fighting touch camera rotation.
  cozyCamera.update(dt);
  welcomeWalk.update(dt);
  familyGarden.update(dt);
  jeepneyMap.update(dt);
  scene.render();
});
window.addEventListener('resize', gameSettings.updateResolution);

// Non-blocking optional licensed scenery; existing village stays playable.
void addLicensedNature(scene);
