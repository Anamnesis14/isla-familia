import { heroProfile } from './field-combat';
import { createParolTrail } from './parol-trail';
import {createStudio} from './studio';
import {heroVisual} from './character-look';
import { fieldSkills } from './field-skills';
import { DASH_SPEED, Drive, Leap, WALK_SPEED, arc, groundCruise } from './locomotion';
import { openingView } from './expansion-layout';
import { createExpedition } from './expedition';
import { createPetBattle } from './pet-battle';
import { createEnemyWorld } from './enemy-world';
import { isProtectedPlace } from './enemy-roster';
import { combatMedium, encounterOwner, recoveryEligible } from './combat-coordination';
import {oceanEdge,shoreline} from './sea-travel';
import { Engine, Scene, ArcRotateCamera, HemisphericLight, DirectionalLight, Vector3, Mesh, MeshBuilder, StandardMaterial, Color3, TransformNode, DynamicTexture } from '@babylonjs/core';
import { MobileControls } from './mobile-controls';
import { createGameSettings } from './game-settings';
import { createAnimatedAvatar, CHARACTER_OPTIONS } from './avatar';
import { createOpening, readProfile, saveProfile, type Profile } from './opening';
import { createIslandAudio } from './audio';
import { createFootstepSurface, walkingSurface } from './footsteps';
import { practiceHealth } from './explorer-state';
import { createAdventureHud } from './adventure-hud';
import { createJeepneyMap } from './jeepney-map';
import { enableLandscapeOnStart } from './orientation';
import { createVillageShadows, dressBayanihanScene } from './bayanihan-scene-art';
import { enhanceBayanihanOutdoors } from './bayanihan-visual-upgrade';
import { improveWorldGraphics } from './graphics-pass';
import { createCozyCamera } from './cozy-camera';
import { installBayanihanLandmarks, buildBayanihanCoast, addLandmarkContactShadows } from './bayanihan-art';
import { createBayanihanLandscape } from './bayanihan-landscape';
import { buildResidentialPlots } from './bayanihan-residences';
import { buildBayanihanCircularPaths } from './bayanihan-circular-paths';
import { buildBayanihanJeepney } from './bayanihan-jeepney';
import { createBayanihanGuide } from './bayanihan-guide';
import { createResidentialDirectory } from './residential-directory';
import { createBayanihanChurch } from './bayanihan-church';
import { buildFarmIsland } from './farm-island';
import { buildOuterIslands, canExploreArchipelago } from './outer-islands';
import { createMarketVendors } from './market-vendors';
import { createHousing } from './housing';
import { createFamilyGarden } from './garden-gameplay';
import { createCoinRewards } from './coin-rewards';
import { MultiplayerWorld, getGuestName } from './multiplayer';
import { worldPosition } from './world-protocol';
import { createEconomy } from './economy';
import { createAdventuresClient } from './adventures';
import { createRoamingVillagers } from './roaming-villagers';
import { polishRecoveredBayanihan } from './bayanihan-graphics-upgrade';
import { createIslandAtmosphere } from './island-atmosphere';
import { createVillageArtDirection } from './village-art-direction';
import { batchBayanihanStreet, createBayanihanDetailLod } from './mobile-scenery-optimization';
import { STOPS, VILLAGE_CENTERS } from './travel-routes';
enableLandscapeOnStart();


const canvas = document.querySelector<HTMLCanvasElement>('#game');
if (!canvas) throw new Error('Game canvas missing');
const engine = new Engine(canvas, true, { adaptToDeviceRatio: false });
// Graphics rendering scale is controlled by player preferences.
const scene = new Scene(engine);
// Surface mobile GPU failures instead of silently displaying a blank canvas.
const showRenderError = (message: string) => {
  let notice = document.getElementById('isla-render-error');
  if (!notice) {
    notice = document.createElement('div');
    notice.id = 'isla-render-error';
    notice.setAttribute('role', 'alert');
    notice.style.cssText = 'position:fixed;z-index:99999;top:24%;left:5%;width:90%;box-sizing:border-box;background:#492a2a;color:#fff;padding:16px;border:2px solid #ffc36a;border-radius:12px;font:14px system-ui;white-space:pre-wrap';
    document.body.appendChild(notice);
  }
  notice.textContent = '3D rendering problem: ' + message + '\\nTry low graphics mode: add &safe=1 to the game URL.';
};
window.addEventListener('error', event => showRenderError(event.message || 'Unknown script error'));
window.addEventListener('unhandledrejection', event => showRenderError(String(event.reason || 'Unknown loading error')));
engine.onContextLostObservable.add(() => showRenderError('Your device lost the WebGL graphics context.'));
const safeMode = new URLSearchParams(location.search).get('safe') === '1';
// A clear Philippine morning, not an evening-blue fallback background.
scene.clearColor.set(0.80, 0.91, 0.97, 1);
scene.collisionsEnabled = true;
// Walking/camera touch moves never need mesh raycasts; taps and UI remain intact.
scene.skipPointerMovePicking = true;
const camera = new ArcRotateCamera('follow-camera', Math.PI / 2, openingView.beta, openingView.radius,
  new Vector3(openingView.x, 2.15, openingView.z), scene);
camera.inputs.removeByType("ArcRotateCameraKeyboardMoveInput");
camera.attachControl(canvas, true);
const gameSettings = createGameSettings(engine, camera);

 // Opt-in on-device performance readout (?perf=1), no external analytics.
 // This shows the phone's actual FPS and active mesh count, not CI estimates.
 const perfToggle = document.querySelector<HTMLInputElement>('#show-performance')!;
 let perfMeter: HTMLOutputElement | null = null;
 const meterOutput = document.createElement('output');
 meterOutput.setAttribute('aria-label','3D rendering performance');
 meterOutput.setAttribute('aria-live','off');
 meterOutput.style.cssText='position:fixed;right:calc(12px + env(safe-area-inset-right));top:31%;z-index:110;pointer-events:none;'+
   'padding:4px 7px;border-radius:7px;background:#14252bda;color:#f5f6eb;'+
   'font:600 11px/1.4 system-ui;white-space:pre;text-align:right';
 let perfLast = 0, perfFrames = 0, perfPeakCpuFrame = 0;
 const resetMeter = () => {
   perfLast = performance.now();
   perfFrames = perfPeakCpuFrame = 0;
   meterOutput.hidden = !perfToggle.checked;
   perfMeter = perfToggle.checked && !document.hidden ? meterOutput : null;
   meterOutput.textContent = 'Measuring…';
 };
 perfToggle.checked = new URLSearchParams(location.search).get('perf') === '1';
 perfToggle.addEventListener('change',resetMeter);
 document.addEventListener('visibilitychange',resetMeter);
 resetMeter();
 document.body.appendChild(meterOutput);

camera.lowerRadiusLimit = 7;
camera.upperRadiusLimit = 32;
camera.lowerBetaLimit = 0.35;
camera.upperBetaLimit = 1.48;
camera.wheelPrecision = 38;
camera.panningSensibility = 0;
// Consistent daylight across *every* independently loaded village. The earlier
// .82 hemispheric and .86 sun made cream houses/trees appear muddy on phones.
// Brighter ground bounce lifts shaded doorways without expensive extra lights.
const daylight = new HemisphericLight('sky-light', new Vector3(0.25, 1, 0.15), scene);
// Richer greens and warmer sunlight without the overexposed pale look.
// A slightly darker sky fill lets roof and foliage colors retain depth.
daylight.intensity = 0.82;
daylight.diffuse = new Color3(.88, .96, 1);
daylight.groundColor = new Color3(.66,.74,.65);
const sun = new DirectionalLight('sun', new Vector3(-0.74, -1, 0.43), scene);
sun.intensity = 0.88;
sun.diffuse = new Color3(1,.87,.68);
// Mobile-friendly global correction. No bloom/post-processing passes, HDR
// asset downloads or dynamic per-frame lighting calculations are introduced.
scene.imageProcessingConfiguration.exposure = 0.94;
scene.imageProcessingConfiguration.contrast = 1.12;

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
buildBayanihanCoast(scene);
const farmIsland = safeMode ? null : buildFarmIsland(scene);
const outerIslands = safeMode ? null : buildOuterIslands(scene);
// Roads form a cross around the central square, with a smaller perimeter lane.
// The central avenue and residential lanes keep all home parcels unobstructed.
buildBayanihanCircularPaths(scene);
// The circular plaza is sculpted in the new landscape module.
// Radial paths replace the old square perimeter roads.



const gateFirst = scene.meshes.length;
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


const gateFallback = scene.meshes.slice(gateFirst);

 // Residential sidewalks follow the space between lots.
 for(const side of [-1,1]) box('residential sidewalk',2.8,.08,106,side*14,.07,0,path);

// The sculpted visual fountain is in the landscape module; keep the physical blocker.
const fountainBoundary = cylinder('fountain collision boundary', 9.2, 4, 0, 1.5, 0, stone, true);
fountainBoundary.isVisible = false;
fountainBoundary.isPickable = false;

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

const residentialScenery=buildResidentialPlots(scene);
// House lots are now oriented toward the circular boulevard.
const shopFirst = scene.meshes.length;
function villageSign(label:string,x:number,y:number,z:number,w:number){
 const texture=new DynamicTexture(label,{width:1024,height:192},scene,false);
 texture.drawText(label,null,125,'bold 85px Arial','#fff5db','#765035',true);
 const mat=new StandardMaterial(label+' sign material',scene);mat.diffuseTexture=texture;mat.emissiveColor=new Color3(.4,.4,.4);mat.backFaceCulling=true;
 const sign=MeshBuilder.CreatePlane(label,{width:w,height:1.1},scene);sign.position.set(x,y,z);sign.rotation.y=Math.PI;sign.material=mat;
}
building('Sari-sari Store',-12,67,9,6,4,false,homePaints[1]);
villageSign('SARI-SARI STORE',-12,4.6,70.9,8);
for(let i=0;i<6;i++)box('striped store awning',1.6,.18,2.3,-16+i*1.6,3.4,71.3,i%2?cream:roof);
box('store service counter',7,1.05,.85,-12,.53,71.2,timber,true);
// Storefront visual dressing: original low-cost meshes, no new colliders.
// The awning is framed with timber, shelves, hanging lanterns and planters.
const storefrontGreen=material('storefront foliage','#5c9a62');
const storefrontClay=material('storefront terracotta','#b77d58');
const storefrontGold=material('storefront lantern brass','#d6a65d');
for(const dx of [-4.65,4.65]){
  box('sari-sari awning timber bracket',.23,.24,2.8,-12+dx,3.29,71.35,timber);
  cylinder('sari-sari planter pot',.88,.65,-12+dx,.36,71.65,storefrontClay);
  const shrub=MeshBuilder.CreateSphere('sari-sari flowering shrub',{diameter:1.25,segments:10},scene);
  shrub.scaling.set(1,.72,.9);shrub.position.set(-12+dx,1.02,71.65);shrub.material=storefrontGreen;
}
for(const dx of [-3.4,0,3.4]){
  const lamp=MeshBuilder.CreateSphere('sari-sari hanging lantern',{diameter:.52,segments:10},scene);
  lamp.position.set(-12+dx,2.9,72.2);lamp.material=storefrontGold;
  box('sari-sari lantern cord',.055,.35,.055,-12+dx,3.23,72.2,timber);
}
for(let tier=0;tier<2;tier++){
  box('sari-sari outdoor display shelf',5.4,.14,.62,-12,1.4+tier*.7,71.12,timber);
}

box('jeepney shelter platform',10,.18,6,13,.09,67,path);
for(const dx of [-4,4])for(const dz of [-2,2])box('shelter timber post',.35,3.6,.35,13+dx,1.8,67+dz,timber,true);
box('jeepney shelter roof',10,.45,6,13,3.8,67,roof);
// Cozy Philippine jeepney stop: raised fascia, exposed timber rafters,
// and shaded planter corners. Decorative meshes do not obstruct players.
for(const side of [-1,1]){
  box('jeepney stop roof fascia',.24,.52,6.8,13+side*5.1,4.02,67,timber);
  box('jeepney stop hanging flower box',1.3,.42,.75,13+side*4.25,1.2,64.3,timber);
  const foliage=MeshBuilder.CreateSphere('jeepney stop hanging foliage',{diameter:1.15,segments:9},scene);
  foliage.scaling.set(1,.55,.7);foliage.position.set(13+side*4.25,1.56,64.3);foliage.material=leaves;
}
for(let i=0;i<5;i++){
  box('jeepney stop exposed rafter',.15,.18,6.65,9+i*2,3.58,67,timber);
}
box('jeepney stop rear bench back',6,.85,.16,13,1.18,64.6,timber);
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
// Store roof gets dimensional timber eaves and a raised ridge cap.
for(const side of [-1,1]){
  box('store timber eave fascia',.24,.3,8.6,-12+side*5.45,4.57,67,timber);
  box('store carved gable beam',5.5,.18,.22,-12+side*2.75,5.65,71.13,timber).rotation.z=-side*Math.atan2(2.1,5.5);
}
box('store raised ridge cap',.32,.25,8.5,-12,6.82,67,roof);
pitchedRoof('jeepney shelter',13,67,10.5,6.5,4.05,1.4);
for(const side of [-1,1]){
  box('jeepney roof decorative eave',.2,.24,7.1,13+side*5.22,4.06,67,timber);
}
box('jeepney shelter raised roof crest',.28,.22,7.1,13,5.56,67,roof);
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

const landmarkFallback = [...gateFallback, ...scene.meshes.slice(shopFirst)];
// Only static street ornaments are captured; their original meshes remain
// intact until the material and lighting passes have finished.
const streetArtFirst=scene.meshes.length;

// Village streetscape batch: original low-poly props, shared materials.
const streetIron=material('street iron','#304c50');
const lanternGlass=material('lantern warm glass','#ffe1a0');
lanternGlass.emissiveColor=new Color3(.65,.43,.12);
const flowerColors=['#f7b5b7','#ffdc83','#f6f1df','#b9a6e6'].map((c,i)=>material('avenue flower '+i,c));
for(const side of [-1,1]){
 for(const z of [-52,-38,-24,24,38,52]){
  const x=side*7.8;
  cylinder('avenue lamp base',.65,.25,x,.125,z,streetIron);
  cylinder('avenue lamp post',.16,3.5,x,1.75,z,streetIron);
  box('lantern housing',.46,.62,.46,x,3.65,z,lanternGlass);
  cylinder('lantern crown',.66,.15,x,4.04,z,streetIron);
  cylinder('lantern foot',.57,.13,x,3.31,z,streetIron);
  for(let j=0;j<4;j++){
   const a=j*Math.PI/2+Math.PI/4;
   box('lantern frame',.055,.65,.055,x+.29*Math.cos(a),3.65,z+.29*Math.sin(a),streetIron);
  }
 }
 for(const z of [-45,-31,31,45]){
  const x=side*9.4;
  box('avenue flower bed',1.7,.22,3.2,x,.11,z,stone);
  box('flower bed soil',1.48,.05,2.95,x,.25,z,timber);
  for(let i=0;i<8;i++){
   const fx=x+(i%2? .4:-.4),fz=z-1.1+Math.floor(i/2)*.73;
   const bloom=MeshBuilder.CreateSphere('avenue blossom',{diameter:.34,segments:6},scene);
   bloom.position.set(fx,.56,fz);bloom.scaling.y=.65;bloom.material=flowerColors[i%4];
   cylinder('flower stem',.045,.32,fx,.39,fz,leaves);
  }
 }
}
// Filipino street-market details near the existing shop, outside its doorway.
for(let i=0;i<3;i++){
 const x=-18.6+i*.72;
 box('produce crate',.65,.52,.65,x,.26,70.7,timber);
 for(let j=0;j<4;j++){
  const fruit=MeshBuilder.CreateSphere('market produce',{diameter:.24,segments:6},scene);
  fruit.position.set(x+(j%2-.5)*.25,.59,70.7+(Math.floor(j/2)-.5)*.25);
  fruit.material=flowerColors[(i+j)%4];
 }
}
const streetArt=scene.meshes.slice(streetArtFirst).filter((mesh):mesh is Mesh=>mesh instanceof Mesh);
const landscape = createBayanihanLandscape(scene);
// A unique batch of decorative art per village, loaded only when nearby.
const villageArt = safeMode ? null : createVillageArtDirection(scene);
// Lightweight visual markers and an accessible world title.
const overlay = document.createElement('div');
overlay.setAttribute('aria-label','Isla Familia world information');
overlay.className = 'isla-old-overlay';
overlay.style.cssText = 'position:fixed;left:16px;top:14px;color:white;font:600 16px system-ui;text-shadow:0 2px 5px #233;pointer-events:none';
overlay.textContent = 'ISLA FAMILIA  •  Bayanihan Village';
document.body.appendChild(overlay);
const islandLink = document.createElement('a');
islandLink.href = '?view=terrain';
islandLink.className = 'isla-old-map-link';
islandLink.textContent = '‹ Island map';
islandLink.style.cssText = 'position:fixed;left:max(14px,env(safe-area-inset-left));top:43px;z-index:24;padding:7px 12px;border-radius:18px;background:#17465ae8;color:white;text-decoration:none;font:700 12px system-ui;touch-action:manipulation';
document.body.appendChild(islandLink);
const help = document.createElement('div');
help.className = 'isla-controls-hint';
help.style.cssText = 'position:fixed;left:16px;bottom:16px;color:white;background:#153c4baa;padding:10px 12px;border-radius:12px;font:13px system-ui;pointer-events:none';
help.textContent = 'Walk: inside joystick circle  •  Run: beyond the rim  •  Look: swipe';
document.body.appendChild(help);
// The tutorial bar covered the landscape-phone movement joystick.
// Desktop retains keyboard instructions; mobile already has joystick labels.
if (matchMedia('(pointer: coarse)').matches) help.style.display = 'none';

// Invisible collision capsule plus a simple original, animated family character.
const player = MeshBuilder.CreateCapsule('player collider', { height: 2.15, radius: 0.46 }, scene);
const economy = createEconomy();
const adventures = createAdventuresClient(economy);
const coinRewards = createCoinRewards(economy);
const DELIVERY_KEY = 'isla-familia:delivery-v1';
let delivery: 'none' | 'to-farm' | 'done' = 'none';
try { const saved = localStorage.getItem(DELIVERY_KEY); if (saved === 'to-farm' || saved === 'done') delivery = saved; } catch { /* no storage */ }
const marketVendors = safeMode ? null : createMarketVendors(scene,player,economy);
const familyGarden = safeMode ? null : createFamilyGarden(scene, player, undefined, economy);
let openAccount = () => {};
const housing = safeMode ? null : createHousing(scene,player,camera,economy,()=>controls.reset(), () => openAccount());
const multiplayer = safeMode ? null : new MultiplayerWorld(scene,player,economy);
const roamingVillagers = safeMode ? null : createRoamingVillagers(scene,player);
player.position.set(openingView.x, 1.12, openingView.z);
// Face the town square and fountain on first entry, not the empty outer road.
player.rotation.y = Math.PI;
player.isVisible = false;
player.checkCollisions = true;
player.ellipsoid = new Vector3(0.46, 1.05, 0.46);
// The kinetic capsule drives a single visible costume and its underlying animation rig.
const leap = new Leap();
const animatedAvatar = createAnimatedAvatar(scene, player, leap);
animatedAvatar.gait.sample = walkingSurface;
const cozyCamera = createCozyCamera(camera, player);
// Align the follow target immediately to prevent camera drift during first seconds.
cozyCamera.snap();
// LOCAL-ONLY rendering fixture for real browser screenshots. This never
// activates on public Cloudflare URLs and cannot unlock jeepney destinations.
const qaVillage=new URLSearchParams(location.search).get('qaVillage');
if((location.hostname==='127.0.0.1'||location.hostname==='localhost')&&qaVillage){
  const stop=STOPS.find(s=>s.id===qaVillage);
  if(stop){
    player.position.set(stop.x,1.12,stop.z);
    const center=VILLAGE_CENTERS.find(v=>v.id===stop.id);
    if(center && stop.id!=='bayanihan'){
      camera.alpha=Math.atan2(-center.z,-center.x);
      player.rotation.y=Math.atan2(center.x,center.z);
    }
    cozyCamera.snap();
    farmIsland?.preload(stop.x,stop.z);
    outerIslands?.preload(stop.x,stop.z);
  }else if(qaVillage==='church' || qaVillage==='churchRear'){
    // Separate local visual fixtures cover the entrance and formerly inaccessible
    // seaside promenade without exposing teleport shortcuts in public gameplay.
    player.position.set(0,1.12,qaVillage==='churchRear'?-103:-54);
    if(qaVillage==='churchRear'){
      player.rotation.y=0;
      camera.alpha=-Math.PI/2;
      camera.radius=14;
    }
    cozyCamera.snap();
  }
  // Signal an actual rendered frame after streaming finishes. Reading
  // WebGL pixels in this callback avoids relying on a preserved back buffer.
  const group=qaVillage==='farm'?'Farm Village cullable scenery':
    stop&&stop.id!=='bayanihan'?stop.id+' destination':null;
  let readyFrames=0;
  const capture=scene.onAfterRenderObservable.add(()=>{
    if(group&&!scene.getTransformNodeByName(group)?.isEnabled())return;
    if(document.querySelector('.isla-character-curtain')||++readyFrames<6)return;
    canvas.dispatchEvent(new CustomEvent('isla-qa-frame',{
      detail:{player,animatedAvatar,leap,skills,petBattle,enemyWorld,combatSafe,canExploreArchipelago,expedition,scene,camera,cozyCamera,center:VILLAGE_CENTERS.find(v=>v.id===qaVillage)}
    }));
    scene.onAfterRenderObservable.remove(capture);
  });
}
// Stage 02 opening and first-play flow. Local QA fixtures skip it so they can
// reach gameplay directly; normal players always see the welcome screen.
const audio = createIslandAudio(() => ({
  music: gameSettings.getOptions().musicVolume,
  effects: gameSettings.getOptions().effectsVolume,
  volume: gameSettings.getOptions().audioVolume,
  muted: gameSettings.getOptions().muted
}));
gameSettings.onChange(() => audio.applyVolumes());
// Surface-aware footsteps and footstep dust share the same probe.
const footstepSurface = createFootstepSurface(scene);
animatedAvatar.setSurfaceProbe((x, y, z) => footstepSurface.at(x, y, z));
animatedAvatar.setStepHandler((surface, running) => { audio.step(surface, running); });
let currentProfile: Profile | null = readProfile();
if (currentProfile) animatedAvatar.setCharacter(currentProfile.character);
const openingParam = new URLSearchParams(location.search);
const skipOpening = openingParam.get('skipWelcome') === '1' ||
  ((location.hostname === '127.0.0.1' || location.hostname === 'localhost') && !!openingParam.get('qaVillage'));
let studio:ReturnType<typeof createStudio>|undefined;
let badgeLook:ReturnType<typeof animatedAvatar.getLook>|undefined;
let badgeCharacter='',badgeAttempts=0;
let portraitRadius=4.25;
let portraitPose:{alpha:number;beta:number;radius:number;yaw:number}|null=null;
const opening = skipOpening ? null : createOpening({
  characters: CHARACTER_OPTIONS,
  currentCharacter: () => animatedAvatar.getCharacter(),
  chooseCharacter: key => animatedAvatar.setCharacter(key),
  characterReady: () => animatedAvatar.ready(),
  resetPreview: () => { player.rotation.y=0; portraitRadius=4.25; },
  rotatePreview: dx => { player.rotation.y += dx * 0.01; },
  look: () => animatedAvatar.getLook(),
  chooseLook: look => animatedAvatar.setLook(look),
  zoomPreview: delta => {
    portraitRadius=Math.max(2.5,Math.min(5.5,portraitRadius-delta));
  },
  audio,
  onBegin: profile => {
    currentProfile = profile;
    if (profile.look) animatedAvatar.setLook(profile.look);
    camera.lowerRadiusLimit = 7;
    camera.radius = openingView.radius;
    player.position.set(openingView.x, 1.12, openingView.z);
    cozyCamera.snap();
    if (economy.isSignedIn()) void economy.sync({name:profile.name,character:profile.character,look:profile.look,health:100,energy:100,discovered:[],preferences:{},x:player.position.x,z:player.position.z});
  },
  onContinue: profile => {
    currentProfile = profile;
    if (profile.look) animatedAvatar.setLook(profile.look);
    camera.lowerRadiusLimit = 7;
    camera.radius = openingView.radius;
    if (profile.x !== undefined && profile.z !== undefined && worldPosition(profile.x,profile.z)&&canExploreArchipelago(profile.x,profile.z)) player.position.set(profile.x, 1.12, profile.z);
    cozyCamera.snap();
    if (economy.isSignedIn()) void economy.sync({name:profile.name,character:profile.character,look:profile.look,preferences:{},x:player.position.x,z:player.position.z});
  }
});
document.addEventListener('pagehide', () => {
  if (!currentProfile || opening?.isOpen()) return;
  // Step outside first so a home interior never overwrites the outdoor position.
  if (housing?.isInterior()) housing.enterExterior();
  saveProfile({ ...currentProfile, x: player.position.x, z: player.position.z });
  if (economy.isSignedIn()) void economy.sync({ x: player.position.x, z: player.position.z });
});
// Open play: restore the saved profile, or make a device guest profile.
void (async () => {
  const restored = await economy.restore();
  if (!restored) await economy.ensureGuest(getGuestName(), animatedAvatar.getCharacter(), animatedAvatar.getLook());
})();
const controls = new MobileControls();
const residences = createResidentialDirectory(scene,camera,()=>controls.reset(),economy);

const keys = new Set<string>();
// Keep the village playable even if an optional landmark fails on a mobile GPU.
let church: ReturnType<typeof createBayanihanChurch> = { isPraying: () => false, update: (_dt: number) => {} };
try {
  if (!safeMode) church = createBayanihanChurch(scene,player,camera,()=>{controls.reset();keys.clear();},()=>residences.isOpen());
} catch (error) {
  console.error('Bayanihan basilica initialization failed:', error);
  const notice = document.createElement('div');
  notice.setAttribute('role','status');
  notice.style.cssText = 'position:fixed;top:210px;left:12px;z-index:9999;background:#532b26;color:white;padding:10px;border-radius:10px;max-width:290px;font:13px system-ui';
  notice.textContent = 'The church could not load on this device. The village is still available.';
  document.body.appendChild(notice);
}

improveWorldGraphics(scene);
if (!safeMode) polishRecoveredBayanihan(scene);
const outdoorArt = safeMode ? { update: (_dt: number) => {} } : enhanceBayanihanOutdoors(scene,player);
const sceneArt = safeMode ? { update: (_dt: number) => {} } : dressBayanihanScene(scene);
// Scenery only: original gradient sky and distant bird flocks, no pet systems.
const skipEffects = safeMode || gameSettings.isReducedEffects();
const atmosphere = skipEffects ? { update: (_dt: number) => {} } : createIslandAtmosphere(scene,gameSettings.getQuality);
const shadows = skipEffects ? { update: (_dt: number) => {} } : createVillageShadows(scene,sun,player,gameSettings.getQuality);
addLandmarkContactShadows(scene);
void installBayanihanLandmarks(scene, landmarkFallback);
buildBayanihanJeepney(scene);



const jeepneyMap = createJeepneyMap(scene, player, (x, z) => {
  // Arrival points are on village approach roads; snap the camera to avoid reset.
  expedition?.leave();
  player.position.set(x, 1.12, z);
  const stop=STOPS.find(s=>Math.hypot(s.x-x,s.z-z)<1);if(stop)multiplayer?.travel(stop.id);
  void adventures.recordRide('village-jeepney');
  cozyCamera.snap();
}, (x, z) => {
  // The whole 3D village is staged while the map's jeepney animation runs.
  farmIsland?.preload(x,z);
  outerIslands?.preload(x,z);
}, (stopId) => {
  const stop = STOPS.find(s => s.id === stopId);
  void coinRewards.earn('jeepney-discovery', { key: stopId, label: (stop?.name ?? 'New jeepney stop') });
});
const guide = createBayanihanGuide(scene, player, () => { controls.reset(); keys.clear(); }, () => residences.isOpen() || jeepneyMap.isOpen() || church.isPraying(), () => {
  if (delivery === 'none') {
    delivery = 'to-farm';
    try { localStorage.setItem(DELIVERY_KEY, delivery); } catch { /* no storage */ }
    expedition?.pinGuide('farm', true);
    void coinRewards.earn('errand-vendor', { label: 'Errand for Aling Nena' });
    coinRewards.note('Aling Nena asks you to bring her letter to Lolo Ambo at the Farm.');
  } else if (delivery === 'to-farm') {
    coinRewards.note('Bring the letter to Lolo Ambo at the Farm Village.');
  } else {
    void coinRewards.earn('errand-vendor', { label: 'Errand for Aling Nena' });
  }
});
let openWorldCamera = gameSettings.getOptions().cameraMode !== 'follow';
let followCameraRadius = camera.radius;
let followCameraBeta = camera.beta;
let expedition:ReturnType<typeof createExpedition>|null=null;
const hpKey='isla-familia:practice-hp-v1';
let savedHP:unknown;
try { savedHP=JSON.parse(localStorage.getItem(hpKey) || 'null'); } catch {}
const health=practiceHealth(savedHP,hp=>{
  try { localStorage.setItem(hpKey,JSON.stringify(hp)); } catch {}
});
const skills=fieldSkills(scene,player,adventures);
const trail=safeMode?null:createParolTrail(scene,player.position,
  message=>coinRewards.note(message),()=>{audio.chime();animatedAvatar.playAction('celebrate');});
const petBattle=safeMode?null:createPetBattle(scene,player,skills,{
  hero:()=>heroProfile(animatedAvatar.getLook().archetype,health.hp),
  canFight:()=>!enemyWorld?.cameraEngaged && !enemyWorld?.sharedThreat && !leap.active && (!expedition || expedition.state.mode==='land') && !housing?.isInterior(),
  action:name=>{const played=animatedAvatar.playAction(name);if(played)audio.action(name);return played;},
  damage:amount=>health.battleDamage(amount),
  reset:()=>{controls.reset();keys.clear();},
  walkable:(x,z)=>canExploreArchipelago(x,z),
  nightWalkable:(x,z)=>canExploreArchipelago(x,z)&&shoreline({x,z})!==null
},(wild)=>coinRewards.note('Victory! '+wild.name+' was driven away.'));
const combatSafe={x:openingView.x,z:openingView.z};
const enemyWorld=safeMode?null:createEnemyWorld(scene,player,camera,{
  role:()=>animatedAvatar.getLook().archetype,
  level:()=>economy.state.session?.player.level??1,
  guarding:()=>skills.guarding,
  health,
  getPet:()=>skills.following?skills.pet:null,
  safePoint:()=>({...combatSafe}),
  teleport:(x,z)=>{expedition?.leave();controls.reset();keys.clear();drive.reset();leap.reset();player.position.set(x,walkingSurface(x,z,.12)+1,z);multiplayer?.recover();cozyCamera.snap();},
  verifiedCombat:()=>!!multiplayer?.verifiedCombat,
  onHit:intent=>multiplayer?.hit(intent)??Promise.resolve(null),
  sharedField:()=>!!multiplayer?.sharedField,
  sharedState:()=>multiplayer?.sharedFieldState??null,
  localId:()=>multiplayer?.getLocalId()??'',
  fieldVitals:()=>multiplayer?.takeFieldVitals()??[],
  onDefense:(action,petId)=>multiplayer?.defend(action,petId),
  onCompanionAction:kind=>skills.combatMove(kind),
  onAction:(kind,attack)=>{
    if(kind==='dodge')return;
    const anim=kind==='guard'?'defend':attack?.projectile?'cast':'attack';
    if(animatedAvatar.playAction(anim)){audio.action(anim);multiplayer?.sendAnim?.(anim);}
  },
  onReward:(enemy,reward)=>{
    const text='Victory! '+enemy.name+' was driven away.';
    if(reward&&reward.xp>0)coinRewards.note(text+' +'+reward.xp+' XP, +'+reward.coins+' coins.');
    else coinRewards.note(text+(reward?.reason?' '+reward.reason:' Practice only — connect to earn rewards.'));
  },
  onMessage:text=>coinRewards.note(text),
});
const adventureHud = createAdventureHud(() => {
  openWorldCamera = !openWorldCamera;
  if(openWorldCamera){
    // Preserve the existing free-orbit camera: no forced high angle or zoom.
    camera.radius = followCameraRadius;
    camera.beta = followCameraBeta;
  } else {
    // Return to the player's previous close-up zoom and pitch.
    camera.radius = followCameraRadius;
    camera.beta = followCameraBeta;
    camera.alpha = Math.atan2(-Math.cos(player.rotation.y), -Math.sin(player.rotation.y));
  }
  cozyCamera.snap();
  return openWorldCamera;
},()=>expedition?.activity??null,{
  skills, train:(wide)=>expedition?.train(wide), health,   market:marketVendors, economy, multiplayer,
  parols:trail?.destinations,
  guideDone:guide.completed,
  discoveries:jeepneyMap.discoveries, alpha:()=>camera.alpha,
  reset:()=>{controls.reset();keys.clear()},
  playerName:()=>currentProfile?.name ?? '',
  currentCharacter:()=>animatedAvatar.getCharacter(),
  look:()=>animatedAvatar.getLook(),
  position:()=> housing ? housing.savedPosition() : { x: player.position.x, z: player.position.z },
  fieldCombat:enemyWorld,
  action:name=>{animatedAvatar.playAction(name as Parameters<typeof animatedAvatar.playAction>[0])&&audio.action(name);}
});
openAccount = () => adventureHud.open('account');
// A camera mode change in Settings updates the existing HUD toggle state.
gameSettings.onChange(() => {
  const world = gameSettings.getOptions().cameraMode !== 'follow';
  if (world === openWorldCamera) return;
  openWorldCamera = world;
  const look = document.querySelector<HTMLButtonElement>('.isla-hud-action-look');
  look?.setAttribute('aria-pressed', String(world));
  look?.setAttribute('aria-label', world ? 'World camera, switch to Follow' : 'Follow camera, switch to World');
});
if(!safeMode&&marketVendors)expedition=createExpedition(scene,player,camera,daylight,sun,cozyCamera.snap,
  ()=>{controls.reset();keys.clear()},marketVendors.setInterior,
  ()=>health.strike(skills.guarding || marketVendors.wallet.items['Training shield']>0),
  (source) => {
    if (source === 'arnis-practice') void coinRewards.earn('arnis-practice', { label: 'Arnis practice' });
    else if (source === 'reef-dive') void coinRewards.earn('reef-dive', { label: 'Reef dive' });
    else void coinRewards.earn('fishing-catch', { label: 'Fishing catch' });
  },
  offer => {const owner=encounterOwner(!!petBattle?.isOpen,!!enemyWorld?.cameraEngaged);if(owner!=='field')petBattle?.offers(offer);trail?.offers(offer);if(owner!=='classic')enemyWorld?.offers(offer);},leap,
  (rideId)=>void adventures.recordRide(rideId));
// Batch the established handmade avenue props after all material passes have
// read their original names. Optional GLB landmarks and home plots are untouched.
if(!safeMode)batchBayanihanStreet(scene,streetArt);
const sceneryLod=safeMode?null:createBayanihanDetailLod(scene);
sceneryLod?.update(player.position.x,player.position.z);
window.addEventListener('keydown', event => {
  if (event.target instanceof HTMLElement && event.target.matches('input, textarea, [contenteditable]')) return;
  if (event.code==='Space' && !event.repeat && !document.querySelector('dialog[open]') && !opening?.isOpen() && !petBattle?.isOpen) {
    if (animatedAvatar.playAction('jump')) audio.action('jump');
  }
  if (!event.repeat && !document.querySelector('dialog[open]') && !opening?.isOpen() && !petBattle?.isOpen) {
    if (event.code==='KeyF') enemyWorld?.strike('attack');
    if (event.code==='KeyG') enemyWorld?.strike('skill');
    if (event.code==='KeyH') enemyWorld?.strike('guard');
    if (event.code==='KeyV') enemyWorld?.strike('dodge');
  }
  keys.add(event.code);
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) event.preventDefault();
});
window.addEventListener('keyup', event => keys.delete(event.code));
window.addEventListener('blur', () => keys.clear());
const isDown = (code: string) => keys.has(code);
let avatarYaw = player.rotation.y, avatarTurn = 0;
const drive = new Drive();
const deltaMove = Vector3.Zero();
let lastStrike = 0;
if (matchMedia('(pointer: fine)').matches) help.textContent = 'WASD: move • Shift: run • Space: jump • F: attack • G: skill • H: guard • V: dodge • Drag: camera';
const clamp = (n: number) => Math.max(-oceanEdge, Math.min(oceanEdge, n));
engine.runRenderLoop(() => {
  const perfCpuStart=perfMeter?performance.now():0;
  try {
  const dt = Math.min(engine.getDeltaTime() / 1000, 0.05);
  if (opening?.isOpen()) gameSettings.resetSampling();
  else gameSettings.adaptiveResolution();
  const joystick = gameSettings.mapMovement(controls.getMovement());
  const horizontal = Math.max(-1, Math.min(1, joystick.x + Number(isDown('KeyD') || isDown('ArrowRight')) - Number(isDown('KeyA') || isDown('ArrowLeft'))));
  const vertical = Math.max(-1, Math.min(1, joystick.y + Number(isDown('KeyS') || isDown('ArrowDown')) - Number(isDown('KeyW') || isDown('ArrowUp'))));
  // Forward follows the visible camera, not the world axes.
  const forward = camera.target.subtract(camera.position);
  forward.y = 0;
  forward.normalize();
  const right = Vector3.Cross(forward, Vector3.Up()).normalize();
  const direction = right.scale(horizontal).add(forward.scale(-vertical));
  // While the opening is visible the world is a living wallpaper: slow drift, no input.
  const creating=opening?.phase==='create'||opening?.phase==='confirm';
  if(creating && !portraitPose){
    portraitPose={alpha:camera.alpha,beta:camera.beta,radius:camera.radius,yaw:player.rotation.y};
    camera.lowerRadiusLimit=2.5;
    player.rotation.y=0;
  }else if(!creating && portraitPose){
    camera.lowerRadiusLimit=7;
    camera.alpha=portraitPose.alpha;camera.beta=portraitPose.beta;camera.radius=portraitPose.radius;
    player.rotation.y=portraitPose.yaw;
    portraitPose=null;cozyCamera.snap();
  }
  if (opening?.isOpen()) { if(!creating)camera.alpha += dt * 0.06; controls.reset(); }
  const controlsActive = !opening?.isBlocking() && !residences.isOpen() && !jeepneyMap.isOpen() && !guide.isOpen() && !church.isPraying() &&
    !marketVendors?.isOpen() && !expedition?.isModal && !adventureHud.isOpen() && !housing?.isOpen() && !housing?.isInterior();
  const blocked=!controlsActive;
  const battlePlant=!!petBattle?.movementLocked;
  skills.update(dt,!blocked && (!expedition || (expedition.state.mode==='land' && !expedition.carried)));
  const dodge=!!enemyWorld?.combat.dodgeTime&&!petBattle?.isOpen&&!blocked;
  const dashing=skills.dashing||dodge;
  if(dashing && direction.lengthSquared()<=.012)direction.copyFrom(forward);
  const moving = !blocked && !battlePlant && !expedition?.carried && direction.lengthSquared() > 0.012;
  const keyboardRun = keys.has('ShiftLeft') || keys.has('ShiftRight');
  const running = controls.isRunning() || keyboardRun;
  const cruise = dashing ? DASH_SPEED : groundCruise(keyboardRun?1:controls.getRunIntensity());
  const strength = dashing ? 1 : Math.min(1, direction.length());
  let pivotScale = 1;
  if (moving) {
    direction.normalize();
    const heading = Math.atan2(direction.x, direction.z);
    const delta = heading - player.rotation.y;
    const diff = Math.atan2(Math.sin(delta), Math.cos(delta));
    const pivot = Math.max(0, Math.min(1, (Math.abs(diff) - 0.35) / 1.2));
    pivotScale = 1 - (running?.76:.70) * pivot;
    if (pivot > 0.5) animatedAvatar.pivotDust?.();
  }
  const targetSpeed = moving ? (expedition?.speed || cruise)*strength*pivotScale : 0;
  if (blocked || battlePlant || expedition?.carried) drive.reset();
  else drive.advance(dt,direction.x*targetSpeed,direction.z*targetSpeed,leap.height>0);
  const oldX = player.position.x, oldZ = player.position.z;
  if (drive.dx || drive.dz) {
    deltaMove.set(drive.dx,0,drive.dz);
    if(expedition?.pose==='dive'||expedition?.pose==='swim')player.position.addInPlace(deltaMove);
    else player.moveWithCollisions(deltaMove);
    if (!housing?.isInterior()) { player.position.x = clamp(player.position.x); player.position.z = clamp(player.position.z); }
    if (!safeMode && !canExploreArchipelago(player.position.x, player.position.z) && !expedition?.walkable(oldX,oldZ)) {
      player.position.x = oldX; player.position.z = oldZ;
    } else if (safeMode) {
      player.position.x = Math.max(-85,Math.min(85,player.position.x));
      player.position.z = Math.max(-85,Math.min(85,player.position.z));
    }
    expedition?.walk(oldX,oldZ);
  }
  const actualX = player.position.x-oldX, actualZ = player.position.z-oldZ;
  drive.resolve(actualX,actualZ);
  const speed = Math.hypot(actualX,actualZ)/Math.max(.001,dt);
  if (moving) {
    const heading = Math.atan2(direction.x,direction.z);
    const diff = Math.atan2(Math.sin(heading-player.rotation.y), Math.cos(heading-player.rotation.y));
    const pivot = Math.max(0, Math.min(1, (Math.abs(diff) - 0.35) / 1.2));
    const rate = leap.height ? 7 : Math.max(4, 12 - 4 * pivot);
    player.rotation.y += arc(heading-player.rotation.y)*(1-Math.exp(-rate*dt));
    // Sharp reversals bleed a little speed while the body pivots around.
    if (Math.abs(diff) > 2.1) { const brake=Math.exp(-8*dt); drive.vx*=brake; drive.vz*=brake; }
  }
  // Turn rate feeds character lean and cloth swing.
  const yawStep = Math.atan2(Math.sin(player.rotation.y - avatarYaw), Math.cos(player.rotation.y - avatarYaw));
  avatarYaw = player.rotation.y;
  avatarTurn += (Math.max(-6, Math.min(6, yawStep / Math.max(dt, 0.001))) - avatarTurn) * (1 - Math.exp(-9 * dt));
  expedition?.update(dt,blocked||battlePlant?Vector3.Zero():direction,blocked,running);
  if (!expedition && leap.active) {
    player.position.y -= leap.height;
    leap.step(dt);
    player.position.y += leap.height;
  }
  trail?.update(dt);
  const medium=combatMedium(blocked,expedition?.state.mode??'land',leap.active);
  const sharedNight=expedition?.night??false;
  const owner=encounterOwner(!!petBattle?.isOpen,!!enemyWorld?.cameraEngaged);
  petBattle?.update(dt,player.position,medium==='land' && owner!=='field',sharedNight);
  enemyWorld?.update(dt,blocked || !!petBattle?.isOpen,sharedNight,medium);
  skills.follow(dt,expedition?.pose??'land',speed,leap.height,enemyWorld?.companionPoint()??null,enemyWorld?.companionTarget()??null);
  if(recoveryEligible(medium,isProtectedPlace(player.position.x,player.position.z),
    canExploreArchipelago(player.position.x,player.position.z)&&shoreline(player.position)!==null,
    player.position.y<2&&player.position.y>.65)&&!petBattle?.isOpen){
    combatSafe.x=player.position.x;combatSafe.z=player.position.z;
  }
  health.recover(dt,!petBattle?.isOpen && !enemyWorld?.cameraEngaged && !moving && !expedition?.carried && !expedition?.striking && (!expedition || expedition.pose==='land'));
  animatedAvatar.setPose(expedition?.pose??'land',expedition?.striking||0,skills.guarding||!!enemyWorld?.combat.guarding);
  const strikeNow = expedition?.striking ?? 0;
  if (strikeNow > lastStrike && strikeNow > 0.1) audio.strike();
  lastStrike = strikeNow;
  // Mounted, boating and carnival travel happens inside expedition.update.
  // The on-foot movement speed is zero on a carrier; use actual seat motion.
  const avatarSpeed=expedition?.carried?expedition.rideSpeed:speed;
  const avatarSpin=expedition?.carried?expedition.rideTurn:avatarTurn;
  animatedAvatar.update(speed > WALK_SPEED*1.15 ? 'run' : speed > .12 ? 'walk' : 'idle', dt, avatarSpeed, avatarSpin);
  if(creating){
    camera.setTarget(new Vector3(player.position.x,portraitRadius<3.5?1.64:1.30,player.position.z));
    camera.alpha=Math.PI/2;camera.beta=1.44;camera.radius=portraitRadius*1.08;
  }else if (!housing?.isInterior() && !enemyWorld?.cameraEngaged) cozyCamera.update(dt,petBattle?.focus);
  if(!creating&&!openWorldCamera&&!expedition?.cameraLocked&&!petBattle?.isOpen&&!enemyWorld?.cameraEngaged){
    // Follow: keep the view behind the character's current facing direction.
    // Shortest-arc easing avoids a snap when turning across 360 degrees.
    const desiredAlpha=Math.atan2(-Math.cos(player.rotation.y),-Math.sin(player.rotation.y));
    const turn=Math.atan2(Math.sin(desiredAlpha-camera.alpha),Math.cos(desiredAlpha-camera.alpha));
    camera.alpha+=turn*(1-Math.exp(-5.5*Math.max(0,dt)));
  }

  if (!housing?.isInterior()) {
  residences.update(player.position.x,player.position.z,dt);
  residentialScenery.update(player.position.x,player.position.z);
  landscape.update(dt);
  farmIsland?.update(player.position.x,player.position.z);
  outerIslands?.update(player.position.x,player.position.z);
  marketVendors?.update(dt);
  familyGarden?.update(dt);
  roamingVillagers?.update(dt);
  villageArt?.update(player.position.x,player.position.z);
  }
  housing?.update(dt);
  multiplayer?.update(dt,housing?.isInterior()||expedition?.state.mode==='room'?'interior':expedition?.state.mode??'land',!opening?.isBlocking(),point=>{
    expedition?.leave();controls.reset();keys.clear();drive.reset();leap.reset();
    player.position.set(point.x,point.y,point.z);player.rotation.y=point.rot;cozyCamera.snap();
  });
  sceneryLod?.update(player.position.x,player.position.z);
  outdoorArt.update(dt);
  sceneArt.update(dt);
  atmosphere.update(dt);
  shadows.update(dt);
  if(multiplayer?.verifiedCombat)jeepneyMap.mergeServerDiscoveries(multiplayer.discoveredStops);
  jeepneyMap.update(dt);
  adventureHud.update(player.position.x, player.position.z);
  guide.update(dt);
  if (delivery === 'to-farm' && Math.hypot(player.position.x + 3, player.position.z - 184) < 6) {
    delivery = 'done';
    try { localStorage.setItem(DELIVERY_KEY, delivery); } catch { /* no storage */ }
    expedition?.pinGuide('farm', false);
    coinRewards.note('Letter delivered to Lolo Ambo.');
    void coinRewards.earn('delivery-complete', { label: 'Delivery to Lolo Ambo' });
  }
  church.update(dt);
  if(creating){
    studio??=createStudio(engine);
    studio.render(animatedAvatar.getLook(),document.documentElement.dataset.heroGender==='female',player.rotation.y,portraitRadius,dt,opening?.phase==='confirm');
  }else{
    const outfit=animatedAvatar.getLook(),character=animatedAvatar.getCharacter();
    if(!opening?.isOpen()&&(badgeLook!==outfit||badgeCharacter!==character)){
      const female=CHARACTER_OPTIONS.find(c=>c.key===character)?.gender==='female';
      let image:string|null=null;
      const visual=heroVisual(outfit);
      if(visual){
        studio??=createStudio(engine);
        image=studio.badge(visual,female);
      }
      // A missing costume texture must never keep a second scene alive.
      if(!visual||image||++badgeAttempts>=12){
        adventureHud.setPortrait(image);
        badgeLook=outfit;badgeCharacter=character;badgeAttempts=0;
      }
    }
    if(studio&&!badgeAttempts){studio.dispose();studio=undefined;portraitRadius=4.25;}
    scene.render();
  }
  if(perfMeter){
    perfFrames++;
    const now=performance.now();
    perfPeakCpuFrame=Math.max(perfPeakCpuFrame,now-perfCpuStart);
    if(now-perfLast>1200){
      const fps=Math.round(perfFrames*1000/(now-perfLast));
      perfMeter.textContent=fps+' FPS · '+gameSettings.getQuality()+'\n'+
        engine.getRenderWidth()+' × '+engine.getRenderHeight()+'\n'+
        (creating?'Studio':scene.getActiveMeshes().length+' visible meshes\n'+(sceneryLod?.stats().hidden??0)+' details hidden')+'\npeak '+Math.round(perfPeakCpuFrame)+'ms CPU';
      perfLast=now;perfFrames=0;perfPeakCpuFrame=0;
    }
  }
  } catch (error) { showRenderError(String(error)); engine.stopRenderLoop(); }
});
window.addEventListener('resize', gameSettings.updateResolution);



