import { Engine, Scene, ArcRotateCamera, HemisphericLight, DirectionalLight, Vector3, MeshBuilder, StandardMaterial, Color3, TransformNode, DynamicTexture } from '@babylonjs/core';
import { MobileControls } from './mobile-controls';
import { createGameSettings } from './game-settings';
import { createAnimatedAvatar } from './avatar';
import { createJeepneyMap } from './jeepney-map';
import { enableLandscapeOnStart } from './orientation';
import { improveWorldGraphics } from './graphics-pass';
import { createCozyCamera } from './cozy-camera';
enableLandscapeOnStart();


const canvas = document.querySelector<HTMLCanvasElement>('#game');
if (!canvas) throw new Error('Game canvas missing');
const engine = new Engine(canvas, true, { adaptToDeviceRatio: false });
// Graphics rendering scale is controlled by player preferences.
const scene = new Scene(engine);
scene.clearColor.set(0.64, 0.83, 0.97, 1);
scene.collisionsEnabled = true;
const camera = new ArcRotateCamera('follow-camera', Math.PI / 2, 1.2, 14, new Vector3(0, 2.15, 75), scene);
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
const terrain = MeshBuilder.CreateGround('island terrain', { width: 180, height: 180, subdivisions: 2 }, scene);
terrain.material = grass;
terrain.checkCollisions = true;
// Roads form a cross around the central square, with a smaller perimeter lane.
box('east west road', 160, 0.06, 9, 0, 0.035, 0, road);
box('north south road', 9, 0.07, 160, 0, 0.04, 0, road);
box('town square', 29, 0.11, 29, 0, 0.085, 0, path);
for (const z of [-58, 58]) box('outer road', 122, 0.06, 5, 0, 0.04, z, road);
for (const x of [-58, 58]) box('outer road', 5, 0.06, 122, x, 0.04, 0, road);


const gateZ=49;
const gateWood=material('gateway timber','#a66b40');
for(const side of [-1,1]){
 cylinder('gateway footing',2.8,.65,side*5.5,.325,gateZ,stone,true);
 box('gateway post',1.25,5.6,1.25,side*5.5,3.15,gateZ,gateWood,true);
 box('gateway cap',1.65,.35,1.65,side*5.5,5.9,gateZ,cream);
 const lamp=MeshBuilder.CreateSphere('gateway lantern',{diameter:.85,segments:12},scene);
 lamp.position.set(side*5.5,4.5,gateZ+1);lamp.material=gold;
 for(let i=0;i<6;i++){
 const x=side*(8+i*1.65),z=gateZ+Math.sin(i*.65)*2;
 const bed=MeshBuilder.CreateSphere('garden mound',{diameter:1,segments:10},scene);
 bed.scaling.set(2.2,.65,2);bed.position.set(x,.2,z);bed.material=leaves;
 const bloom=MeshBuilder.CreateSphere('garden bloom',{diameter:.52,segments:8},scene);
 bloom.position.set(x,.65,z);bloom.material=homePaints[i%homePaints.length];
 }
}
const archPoints=Array.from({length:33},(_,i)=>{const a=Math.PI*i/32;return new Vector3(5.5*Math.cos(a),5.9+2.8*Math.sin(a),gateZ);});
const arch=MeshBuilder.CreateTube('Bayanihan curved arch',{path:archPoints,radius:.48,tessellation:12},scene);arch.material=gateWood;
box('gateway name board',8.8,1.45,.38,0,6.45,gateZ,gateWood);
const gateText=new DynamicTexture('gateway lettering',{width:1024,height:192},scene,false);
gateText.drawText('BAYANIHAN VILLAGE',null,124,'bold 76px Arial','#fff3d3','#855331',true);
const gateLabel=new StandardMaterial('gateway sign',scene);gateLabel.diffuseTexture=gateText;gateLabel.emissiveColor=new Color3(.35,.35,.35);
for(const side of [-1,1]){
 const sign=MeshBuilder.CreatePlane('Bayanihan sign',{width:8.5,height:1.4},scene);
 sign.position.set(0,6.45,gateZ+side*.21);sign.rotation.y=side===1?Math.PI:0;sign.material=gateLabel;
}


 // Rounded landscaped perimeter, kept outside existing walkable roads and homes.
 const hillMats=['#86b879','#91c582','#76a96d'].map((c,i)=>material('meadow hill '+i,c));
 for(let i=0;i<24;i++){
   const a=i*Math.PI/12;
   const hill=MeshBuilder.CreateSphere('rounded perimeter hill',{diameter:1,segments:16},scene);
   hill.position.set(Math.cos(a)*86,-1.7,Math.sin(a)*86);
   hill.scaling.set(19+5*Math.sin(i*2.1),7+3*Math.cos(i*1.7),17+4*Math.cos(i));
   hill.material=hillMats[i%3];hill.isPickable=false;
 }
 // Curved garden walks join the residential plots to the central road.
 for(const side of [-1,1]){
   const points=Array.from({length:41},(_,i)=>{
     const t=i/40;return new Vector3(side*(5+32*t),.14,17+19*t+4*Math.sin(t*Math.PI));
   });
   const left=points.map((p,i)=>{const d=points[Math.min(i+1,40)].subtract(points[Math.max(i-1,0)]).normalize();return p.add(new Vector3(-d.z*1.45,0,d.x*1.45));});
   const right=points.map((p,i)=>{const d=points[Math.min(i+1,40)].subtract(points[Math.max(i-1,0)]).normalize();return p.add(new Vector3(d.z*1.45,0,-d.x*1.45));});
   const walk=MeshBuilder.CreateRibbon('curved residential walk',{pathArray:[left,right],sideOrientation:2},scene);walk.material=path;
 }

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

const plotGrass=material('vacant residential lawn','#a8c78a');
const plotEdge=material('plot boundary sandstone','#e1c9a0');
for(let side=0;side<2;side++){
 for(let row=0;row<5;row++){
  for(let col=0;col<3;col++){
   const id=side*15+row*3+col+1;
   const x=(side===0?-1:1)*(14+col*15),z=-40+row*20;
   const lot=box('Vacant residential plot '+id,12,.08,14,x,.065,z,plotGrass);
   lot.metadata={plotId:id,available:true};
   for(const edge of [-1,1]){
    box('plot border',12,.12,.22,x,.12,z+edge*7,plotEdge);
    box('plot border',.22,.12,14,x+edge*6,.12,z,plotEdge);
   }
   box('plot access path',2.4,.07,3,x,.08,z+8.5,path);
  }
 }
}
for(const z of [-50,-30,-10,10,30,50]) for(const side of [-1,1]) box('residential lane',48,.08,3,side*29,.07,z,path);
function villageSign(label:string,x:number,y:number,z:number,w:number){
 const texture=new DynamicTexture(label,{width:1024,height:192},scene,false);
 texture.drawText(label,null,125,'bold 85px Arial','#fff5db','#765035',true);
 const mat=new StandardMaterial(label+' sign material',scene);mat.diffuseTexture=texture;mat.emissiveColor=new Color3(.4,.4,.4);mat.backFaceCulling=false;
 const sign=MeshBuilder.CreatePlane(label,{width:w,height:1.1},scene);sign.position.set(x,y,z);sign.rotation.y=Math.PI;sign.material=mat;
}
building('Sari-sari Store',-12,67,9,6,4,false,homePaints[1]);
villageSign('SARI-SARI STORE',-12,4.6,70.9,8);
for(let i=0;i<6;i++)box('striped store awning',1.6,.18,2.3,-16+i*1.6,3.4,71.3,i%2?cream:roof);
box('store service counter',7,1.05,.85,-12,.53,71.2,timber,true);
box('jeepney shelter platform',10,.18,6,13,.09,67,path);
for(const dx of [-4,4])for(const dz of [-2,2])box('shelter timber post',.35,3.6,.35,13+dx,1.8,67+dz,timber,true);
box('jeepney shelter roof',10,.45,6,13,3.8,67,roof);
box('waiting bench',6,.35,.9,13,.7,65,timber,true);
villageSign('JEEPNEY STOP',13,4.25,70.1,8);


function pitchedRoof(name:string,x:number,z:number,w:number,d:number,y:number,rise:number){
 const angle=Math.atan2(rise,w/2);
 for(const side of [-1,1]){
 const panel=box(name+' sloped roof',Math.hypot(w/2,rise)+.3,.25,d,x+side*w/4,y+rise/2,z,roof);
 panel.rotation.z=-side*angle;
 for(let i=0;i<Math.floor(d/.65);i++){
 const rib=box(name+' roof tile ridge',Math.hypot(w/2,rise),.09,.12,x+side*w/4,y+rise/2+.16,z-d/2+.3+i*.65,roof);
 rib.rotation.z=-side*angle;
 }
 }
}
pitchedRoof('store',-12,67,11,8,4.65,2.1);
pitchedRoof('jeepney shelter',13,67,10.5,6.5,4.05,1.4);
const shopGlass=material('shop display glass','#6a9b9b');
box('store display opening',6.8,1.6,.15,-12,2.05,70.15,shopGlass);
for(const dx of [-3.5,0,3.5])box('store display timber frame',.15,1.9,.22,-12+dx,2.05,70.3,timber);
for(let i=0;i<9;i++){
 const x=-15+i*.75;
 box('store colorful merchandise',.42,.45+(i%3)*.12,.38,x,1.45,71.1,homePaints[i%6]);
}
for(const x of [-17.5,-6.5,7.5,18.5]){
 cylinder('flower planter',1.35,.65,x,.325,72,roof);
 const shrub=MeshBuilder.CreateSphere('planter greenery',{diameter:1.2,segments:10},scene);
 shrub.position.set(x,.95,72);shrub.material=leaves;
 for(let i=0;i<3;i++){
 const flower=MeshBuilder.CreateSphere('planter blossom',{diameter:.28,segments:8},scene);
 flower.position.set(x+Math.cos(i*2.1)*.4,1.45,72+Math.sin(i*2.1)*.4);flower.material=homePaints[(i+2)%6];
 }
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
overlay.textContent = 'ISLA FAMILIA  •  Bayanihan Village';
document.body.appendChild(overlay);
const help = document.createElement('div');
help.style.cssText = 'position:fixed;left:16px;bottom:16px;color:white;background:#153c4baa;padding:10px 12px;border-radius:12px;font:13px system-ui;pointer-events:none';
help.textContent = 'Move: joystick inner ring  •  Run: outer ring  •  Look: swipe';
document.body.appendChild(help);

// Invisible collision capsule plus a simple original, animated family character.
const player = MeshBuilder.CreateCapsule('player collider', { height: 2.15, radius: 0.46 }, scene);
player.position.set(0, 1.12, 75);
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

const animatedAvatar = createAnimatedAvatar(scene, player);
const cozyCamera = createCozyCamera(camera, player);
// Align the follow target immediately to prevent camera drift during first seconds.
cozyCamera.snap();
const controls = new MobileControls();

improveWorldGraphics(scene);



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


  jeepneyMap.update(dt);
  scene.render();
});
window.addEventListener('resize', gameSettings.updateResolution);
