import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const settings=readFileSync(new URL('../src/game-settings.ts',import.meta.url),'utf8');
const avatar=readFileSync(new URL('../src/avatar.ts',import.meta.url),'utf8');
const main=readFileSync(new URL('../src/main.ts',import.meta.url),'utf8');
test('mobile render pixel budget protects high DPI phones',()=>{
 assert.match(settings,/MAX_RENDER_PIXELS/);
 assert.match(settings,/pixelCapScale/);
 assert.match(settings,/MIN_RENDER_SCALE/);
});
test('sustained low FPS lowers quality while preserving selectable joystick side',()=>{
 assert.match(settings,/slowIntervals >= 2/);
 assert.match(settings,/fps < 24/);
 assert.match(settings,/joystickSide: 'right'/);
 assert.match(settings,/stored.joystickSide === 'right' \? stored.joystickSide : defaults.joystickSide/);
 assert.match(main,/gameSettings.adaptiveResolution\(\)/);
});
test('animated avatars do not intercept picking or collide',()=>{
 assert.match(avatar,/mesh.isPickable = false/);
 assert.match(avatar,/mesh.checkCollisions = false/);
 assert.match(avatar,/previousMotion/);
});

test('mobile shadows use stable contact shading rather than a snapping dynamic shadow frustum',()=>{
 const art=readFileSync(new URL('../src/bayanihan-scene-art.ts',import.meta.url),'utf8');
 assert.match(art,/matchMedia\?\.\('\(pointer: coarse\)'\)/);
 assert.match(art,/scene\.shadowsEnabled=false/);
 assert.match(art,/return \{update\(_dt:number\)\{\}\}/);
});

test('touch camera movement skips expensive mesh picking without changing tap interactions',()=>{
  assert.match(main,/scene\.skipPointerMovePicking = true/);
  assert.doesNotMatch(main,/skipPointerDownPicking\s*=\s*true/);
  assert.doesNotMatch(main,/skipPointerUpPicking\s*=\s*true/);
});
test('Bayanihan keeps sculpted flowers but builds one geometry buffer per color',()=>{
  const landscape=readFileSync(new URL('../src/bayanihan-landscape.ts',import.meta.url),'utf8');
  assert.match(landscape,/flowersByColor=new Map<string,PetalGeometry>\(\)/);
  assert.match(landscape,/for\(const \[key,\{positions,indices,uvs\}\] of flowersByColor\)/);
  assert.match(landscape,/bloom\(key,fx,fy,fz\)/);
  assert.doesNotMatch(landscape,/new Mesh\('five sculpted flower petals'/);
  assert.match(landscape,/subdivisions:Math\.max\(\.\.\.s\)<\.7\?1:2/);
});
test('Painted meadow uses batched watercolor strokes rather than 42k separate draw calls',()=>{
  const art=readFileSync(new URL('../src/bayanihan-visual-upgrade.ts',import.meta.url),'utf8');
  const surfaces=readFileSync(new URL('../src/island-surfaces.ts',import.meta.url),'utf8');
  assert.match(surfaces,/for\(const \[shade,color\] of /);
  assert.match(surfaces,/for\(let layer=0;layer<3;layer\+\+\)/);
  assert.match(surfaces,/for\(let i=0;i<1600;i\+\+\)/);
  assert.doesNotMatch(art+surfaces,/for\(let i=0;i<42000;i\+\+\)/);
  assert.match(art,/grassBladeCount/);
});

test('Farm on-demand batching never captures Bayanihan or player meshes',()=>{
  const farm=readFileSync(new URL('../src/farm-island.ts',import.meta.url),'utf8');
  const detailStart=farm.search(/const createFarmDetails=/);
  const snapshot=farm.search(/(?:const|let) originalMeshCount=scene\.meshes\.length;/);
  assert.ok(detailStart>=0&&snapshot>detailStart,
    'capture starting mesh index inside the farm-only detail function');
  assert.match(farm,/scene\.meshes\.slice\(originalMeshCount\)/);
  assert.match(farm,/merged\.parent=decor/);
});
test('Farm crops use three shared thin-instance meshes instead of 336 separate meshes',()=>{
  const farm=readFileSync(new URL('../src/farm-island.ts',import.meta.url),'utf8');
  assert.match(farm,/for\(let side of \[-1,1\]\)for\(let row=0;row<4;row\+\+\)/);
  assert.match(farm,/for\(let line=0;line<3;line\+\+\)for\(let j=0;j<7;j\+\+\)/);
  assert.match(farm,/stem\.thinInstanceSetBuffer\('matrix'/);
  assert.match(farm,/head\.thinInstanceSetBuffer\('matrix'/);
  assert.match(farm,/mesh\.thinInstanceCount>0/);
  assert.doesNotMatch(farm,/cyl\('Farm vegetable stem',\.22/);
});

test('Farm textured nature shares the same 183m distance-culling boundary as its built scenery',()=>{
  const farm=readFileSync(new URL('../src/farm-island.ts',import.meta.url),'utf8');
  assert.match(farm,/getTransformNodeByName\('Farm Village textured nature'\)/);
  assert.match(farm,/if\(natureGroup\.isEnabled\(\)!==visible\)natureGroup\.setEnabled\(visible\)/);
});

test('Opt-in mobile telemetry reports CPU frame hitches without collecting external analytics',()=>{
  assert.match(main,/perfPeakCpuFrame=Math\.max\(perfPeakCpuFrame,now-perfCpuStart\)/);
  assert.match(main,/Math\.round\(perfPeakCpuFrame\)\+'ms CPU/);
  assert.match(main,/perfPeakCpuFrame=0/);
});

test('Farm gables and textured porches sharing paint stay in compatible merge batches',async()=>{
  const {compatibleBatches}=await import('../src/static-batches.ts');
  const mesh=(...kinds)=>({getVerticesDataKinds:()=>kinds.slice()});
  const red={},white={};
  const gable=mesh('position','normal'),porch=mesh('position','normal','uv');
  const beam=mesh('normal','uv','position'),trim=mesh('normal','position','uv');
  const batches=new Map([[red,[porch,gable,beam]],[white,[trim]]]);
  const groups=[...compatibleBatches(batches)];
  assert.deepEqual(groups,[[red,[porch,beam]],[red,[gable]],[white,[trim]]]);
  for(const file of ['farm-island','outer-islands','bayanihan-church']){
    const code=readFileSync(new URL('../src/'+file+'.ts',import.meta.url),'utf8');
    assert.match(code,/of compatibleBatches\(/);
  }
});

test('ground and crop paint paths work without native rounded rectangles',async()=>{
  const {roundedPath}=await import('../src/paint-path.ts');
  const calls=[];
  const canvas={rect:(...args)=>calls.push(args)};
  roundedPath(canvas,3,4,21,26,[2,2,5,5]);
  assert.deepEqual(calls,[[3,4,21,26]]);
  canvas.roundRect=(...args)=>calls.push(args);
  roundedPath(canvas,3,4,21,26,6);
  assert.deepEqual(calls[1],[3,4,21,26,6]);
});
