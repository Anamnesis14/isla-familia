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
import { addVillageLandmarks } from './village-landmarks';
import { addIslandAtmosphere } from './island-atmosphere';
import { createVillageArtRebuild } from './village-art-rebuild';
import { createSkyAtmosphere } from './sky-atmosphere';
import { createSourcedLandscape } from './sourced-landscape';
import { addPlazaBlooms } from './plaza-blooms';
enableLandscapeOnStart();


const canvas = document.querySelector<HTMLCanvasElement>('#game');
if (!canvas) throw new Error('Game canvas missing');
const engine = new Engine(canvas, true, { adaptToDeviceRatio: false });
// Graphics rendering scale is controlled by player preferences.
const scene = new Scene(engine);
// Test-only world diagnostics are enabled by an explicit query parameter.
// Real player sessions don't expose the Babylon scene on window.
if (new URLSearchParams(location.search).has('islaDiagnostics')) {
  (window as Window & { __islaScene?: Scene }).__islaScene = scene;
}
scene.clearColor.set(0.64, 0.83, 0.97, 1);
scene.collisionsEnabled = true;
const camera = new ArcRotateCamera('follow-camera', 1.7, 1.15, 9, new Vector3(-7, 2.15, 15), scene);
camera.inputs.removeByType("ArcRotateCameraKeyboardMoveInput");
camera.attachControl(canvas, true);
const gameSettings = createGameSettings(engine, camera);
camera.lowerRadiusLimit = 5.8;
camera.upperRadiusLimit = 19;
camera.lowerBetaLimit = 0.35;
camera.upperBetaLimit = 1.48;
camera.wheelPrecision = 38;
camera.panningSensibility = 0;
new HemisphericLight('sky-light', new Vector3(0.3, 1, 0.2), scene).intensity = 1.05;
const sun = new DirectionalLight('sun', new Vector3(-0.5, -1, 0.45), scene);
sun.intensity = 1.18;
sun.diffuse = Color3.FromHexString('#fff0cf');
scene.ambientColor = Color3.FromHexString('#a4c9d0').scale(.28);
scene.fogMode = Scene.FOGMODE_EXP2;
scene.fogDensity = .0024;
scene.fogColor = Color3.FromHexString('#b4d6d5');

const material = (name: string, color: string) => { const m = new StandardMaterial(name, scene); m.diffuseColor = Color3.FromHexString(color); return m; };
const grass = material('lush grass', '#76b86c');
const road = material('warm stone road', '#d6b99a');
const path = material('paving', '#efddbb');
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
// A softened circular village heart replaces the severe square slab.
const plaza = MeshBuilder.CreateCylinder('round village plaza', { diameter: 34, height: .11, tessellation: 64 }, scene);
plaza.position.set(0,.086,0); plaza.material = path;
const plazaEdge = MeshBuilder.CreateTorus('plaza sandstone edging', { diameter: 34, thickness: .24, tessellation: 64 }, scene);
plazaEdge.position.y=.17; plazaEdge.material=road;
for(let i=0;i<12;i++){
 const angle=i*Math.PI/6, radius=12.6;
 const paving=MeshBuilder.CreateCylinder('plaza radial stepping stone '+i,{diameter:2.7,height:.13,tessellation:12},scene);
 paving.position.set(Math.cos(angle)*radius,.16,Math.sin(angle)*radius);paving.material=path;
}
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
// Rounded carved basin rims and thin water streams give the fountain a finished silhouette.
for (const [diameter, y, thickness] of [[9.15,.78,.34],[7.75,.79,.18],[4.5,3.64,.23],[2.4,4.7,.17]] as const) {
  const rim = MeshBuilder.CreateTorus('sculpted fountain rim', { diameter, thickness, tessellation: 48 }, scene);
  rim.position.y=y; rim.material=stone; rim.isPickable=false;
}
const spray = material('fountain spray', '#b8edf4');
spray.alpha=.72; spray.emissiveColor=Color3.FromHexString('#1d7185').scale(.16);
for(let i=0;i<12;i++){
  const a=i*Math.PI/6;
  const x=Math.cos(a)*1.72,z=Math.sin(a)*1.72;
  const jet=MeshBuilder.CreateTube('fountain falling water '+i,{
    path:[new Vector3(x*.45,3.48,z*.45),new Vector3(x*.78,2.65,z*.78),new Vector3(x,1.45,z),new Vector3(x*1.2,.9,z*1.2)],
    radius:.055,tessellation:6
  },scene);
  jet.material=spray;jet.isPickable=false;
}

function building(name: string, x: number, z: number, w: number, d: number, h: number, civic = false) {
  const group = new TransformNode(name, scene);
  const walls = box(`${name} walls`, w, h, d, x, h / 2, z, cream, true);
  walls.parent = group;
  // The rebuilt art facades replace the featureless original wall surface.
  walls.isVisible = false;
  // Preserve the old collision cap without rendering a flat rectangular roof.
  const cap = box(`${name} roof collision`, w + 1.5, 0.8, d + 1.5, x, h + 0.35, z, civic ? gold : roof, true);
  cap.parent = group;
  cap.isVisible = false;
  cap.isPickable = false;
  const door = box(`${name} door`, 1.6, 2.5, 0.13, x, 1.25, z + d / 2 + 0.08, timber);
  door.parent = group;
  door.isVisible = false;
  for (const dx of [-w * 0.3, w * 0.3]) {
    const window = box(`${name} window`, 1.3, 1.3, 0.13, x + dx, h * 0.58, z + d / 2 + 0.09, water);
    window.parent = group;
    window.isVisible = false;
  }
  return group;
}
building('Town Hall', 0, -37, 20, 12, 9, true);
building('Marketplace', 36, -31, 18, 13, 6);
building('Community Hall', -36, -31, 17, 13, 7);
for (const [i, x, z] of [[1,-38,28],[2,-20,39],[3,20,39],[4,39,28],[5,-38,-5],[6,38,-5]] as const) {
  building(`Family Home ${i}`, x, z, 11, 9, 5.5);
}
// The original sphere-on-cylinder placeholder trees have been removed.
// Detailed GLB foliage is instantiated in scenery.ts instead.
// Lightweight visual markers and an accessible world title.
const overlay = document.createElement('div');
overlay.setAttribute('aria-label','Isla Familia world information');
overlay.style.cssText = 'position:fixed;left:max(12px,env(safe-area-inset-left));top:max(9px,env(safe-area-inset-top));color:#fff9e7;font:800 12px system-ui;letter-spacing:.06em;text-shadow:0 2px 6px #234;pointer-events:none;z-index:11';
overlay.textContent = 'ISLA FAMILIA';
document.body.appendChild(overlay);
const help = document.createElement('div');
help.style.cssText = 'position:fixed;left:16px;bottom:16px;color:white;background:#153c4baa;padding:10px 12px;border-radius:12px;font:13px system-ui;pointer-events:none';
help.textContent = 'Left: move / run  •  Swipe: look';
help.style.display = 'none';
document.body.appendChild(help);

// Invisible collision capsule plus a simple original, animated family character.
const player = MeshBuilder.CreateCapsule('player collider', { height: 2.15, radius: 0.46 }, scene);
player.position.set(-7, 1.12, 15);
// Start beside the plaza, looking toward the fountain and Town Hall without the arch blocking the camera.
player.rotation.y = Math.PI;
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
// Players can orbit freely, then return to a clear behind-the-character view.
const recenterButton = document.createElement('button');
recenterButton.className = 'camera-recenter';
recenterButton.type = 'button';
recenterButton.textContent = '↻';
recenterButton.title = 'Camera behind player';
recenterButton.setAttribute('aria-label', 'Camera behind player');
recenterButton.addEventListener('click', () => {
  camera.alpha = Math.atan2(-Math.cos(player.rotation.y), -Math.sin(player.rotation.y));
  camera.beta = 1.15;
  camera.radius = 9;
  cozyCamera.snap();
});
document.body.appendChild(recenterButton);
const controls = new MobileControls();
createWorldPolish(scene);
createSkyAtmosphere(scene);
improveWorldGraphics(scene);
addCozyDetails(scene);
addVillageLandmarks(scene);
addIslandAtmosphere(scene);
createVillageArtRebuild(scene);
createSourcedLandscape(scene);
addPlazaBlooms(scene);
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
const clamp = (n: number) => Math.max(-85, Math.min(85, n));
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
    player.moveWithCollisions(direction.scale(speed * dt));
    player.position.x = clamp(player.position.x);
    player.position.z = clamp(player.position.z);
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
