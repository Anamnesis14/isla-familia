import { Engine, Scene, ArcRotateCamera, HemisphericLight, DirectionalLight, Vector3, MeshBuilder, StandardMaterial, Color3, TransformNode } from '@babylonjs/core';

const canvas = document.querySelector<HTMLCanvasElement>('#game');
if (!canvas) throw new Error('Game canvas missing');
const engine = new Engine(canvas, true, { adaptToDeviceRatio: true });
const scene = new Scene(engine);
scene.clearColor.set(0.64, 0.83, 0.97, 1);
scene.collisionsEnabled = true;
const camera = new ArcRotateCamera('follow-camera', -Math.PI / 2, 1.12, 16, new Vector3(0, 2, 0), scene);
camera.inputs.removeByType("ArcRotateCameraKeyboardMoveInput");
camera.attachControl(canvas, true);
camera.lowerRadiusLimit = 7;
camera.upperRadiusLimit = 27;
camera.lowerBetaLimit = 0.35;
camera.upperBetaLimit = 1.48;
camera.wheelPrecision = 38;
camera.panningSensibility = 0;
new HemisphericLight('sky-light', new Vector3(0.3, 1, 0.2), scene).intensity = 0.9;
const sun = new DirectionalLight('sun', new Vector3(-0.5, -1, 0.45), scene);
sun.intensity = 0.75;

const material = (name: string, color: string) => { const m = new StandardMaterial(name, scene); m.diffuseColor = Color3.FromHexString(color); return m; };
const grass = material('lush grass', '#6eaa60');
const road = material('warm stone road', '#b7a88f');
const path = material('paving', '#d8c8aa');
const stone = material('fountain stone', '#d9d4c8');
const water = material('fountain water', '#48b8d4');
water.alpha = 0.82;
const roof = material('terracotta roofs', '#a94e39');
const timber = material('wood', '#754a32');
const leaves = material('tree canopy', '#327c46');
const trunk = material('tree trunks', '#70513b');
const cream = material('cream walls', '#f4e1ba');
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
const terrain = MeshBuilder.CreateGround('island terrain', { width: 180, height: 180, subdivisions: 2 }, scene);
terrain.material = grass;
terrain.checkCollisions = true;
// Roads form a cross around the central square, with a smaller perimeter lane.
box('east west road', 160, 0.06, 9, 0, 0.035, 0, road);
box('north south road', 9, 0.07, 160, 0, 0.04, 0, road);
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

function building(name: string, x: number, z: number, w: number, d: number, h: number, civic = false) {
  const group = new TransformNode(name, scene);
  const walls = box(`${name} walls`, w, h, d, x, h / 2, z, cream, true);
  walls.parent = group;
  const cap = box(`${name} roof`, w + 1.5, 0.8, d + 1.5, x, h + 0.35, z, civic ? gold : roof, true);
  cap.parent = group;
  const door = box(`${name} door`, 1.6, 2.5, 0.13, x, 1.25, z + d / 2 + 0.08, timber);
  door.parent = group;
  for (const dx of [-w * 0.3, w * 0.3]) {
    const window = box(`${name} window`, 1.3, 1.3, 0.13, x + dx, h * 0.58, z + d / 2 + 0.09, water);
    window.parent = group;
  }
  return group;
}
building('Town Hall', 0, -37, 20, 12, 9, true);
building('Marketplace', 36, -31, 18, 13, 6);
building('Community Hall', -36, -31, 17, 13, 7);
for (const [i, x, z] of [[1,-38,28],[2,-20,39],[3,20,39],[4,39,28],[5,-38,-5],[6,38,-5]] as const) {
  building(`Family Home ${i}`, x, z, 11, 9, 5.5);
}
function tree(x: number, z: number) {
  cylinder('tree trunk', 0.75, 4, x, 2, z, trunk, true);
  const crown = MeshBuilder.CreateSphere('tree canopy', { diameter: 5.4, segments: 8 }, scene);
  crown.position.set(x, 5.3, z);
  crown.material = leaves;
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
overlay.textContent = 'ISLA FAMILIA  •  Family Day 2027  •  V0.1';
document.body.appendChild(overlay);
const help = document.createElement('div');
help.style.cssText = 'position:fixed;left:16px;bottom:16px;color:white;background:#153c4baa;padding:10px 12px;border-radius:12px;font:13px system-ui;pointer-events:none';
help.textContent = 'WASD / arrows: move  •  Shift: run  •  Drag: rotate camera  •  Scroll: zoom';
document.body.appendChild(help);

const player = MeshBuilder.CreateCapsule('player', { height: 2.1, radius: 0.46 }, scene);
player.position.set(0, 1.12, 18);
player.material = playerMat;
player.checkCollisions = true;
player.ellipsoid = new Vector3(0.46, 1.05, 0.46);
const keys = new Set<string>();
window.addEventListener('keydown', e => { keys.add(e.code); if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code)) e.preventDefault(); });
window.addEventListener('keyup', e => keys.delete(e.code));
const touches = new Map<number, string>();
window.addEventListener('blur', () => { keys.clear(); touches.clear(); });
const isDown = (key: string) => keys.has(key) || Array.from(touches.values()).includes(key);
const pad = document.createElement('div');
pad.id = 'touchpad';
pad.setAttribute('aria-label', 'Movement controls');
for (const [key, label, icon] of [
  ['KeyW', 'Forward', '▲'], ['KeyA', 'Left', '◀'],
  ['KeyS', 'Backward', '▼'], ['KeyD', 'Right', '▶']
]) {
  const button = document.createElement('button');
  button.type = 'button';
  button.setAttribute('aria-label', label);
  button.textContent = icon;
  button.addEventListener('pointerdown', e => {
    e.preventDefault();
    button.setPointerCapture(e.pointerId);
    touches.set(e.pointerId, key);
  });
  const release = (e: PointerEvent) => touches.delete(e.pointerId);
  button.addEventListener('pointerup', release);
  button.addEventListener('pointercancel', release);
  button.addEventListener('lostpointercapture', release);
  pad.appendChild(button);
}
document.body.appendChild(pad);
if (matchMedia('(pointer: coarse)').matches) help.textContent = 'Hold arrows to move • Drag to rotate camera';
const clamp = (n: number) => Math.max(-85, Math.min(85, n));
engine.runRenderLoop(() => {
  const dt = Math.min(engine.getDeltaTime() / 1000, 0.05);
  const horizontal = Number(isDown('KeyD') || isDown('ArrowRight')) - Number(isDown('KeyA') || isDown('ArrowLeft'));
  const vertical = Number(isDown('KeyS') || isDown('ArrowDown')) - Number(isDown('KeyW') || isDown('ArrowUp'));
  const direction = new Vector3(horizontal, 0, vertical);
  if (direction.lengthSquared() > 0) {
    direction.normalize().scaleInPlace((keys.has('ShiftLeft') || keys.has('ShiftRight') ? 8 : 4.5) * dt);
    player.moveWithCollisions(direction);
    player.position.x = clamp(player.position.x);
    player.position.z = clamp(player.position.z);
    const delta = Math.atan2(direction.x, direction.z) - player.rotation.y;
    player.rotation.y += Math.atan2(Math.sin(delta), Math.cos(delta)) * Math.min(1, dt * 12);
  }
  camera.target.copyFrom(player.position).addInPlaceFromFloats(0, 1.1, 0);
  scene.render();
});
window.addEventListener('resize', () => engine.resize());
