import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const layout = read('src/island-layout.ts');
const terrain = read('src/island-terrain.ts');
const entry = read('src/entry.ts');
const html = read('index.html');

test('Bayanihan is central and exactly six named surrounding land areas exist', () => {
  for (const name of ['Bayanihan Village', 'Farm Village', 'Fishing Village',
    'Market Village', 'Enchanted Forest', 'Festival Village', 'Fighting Village'])
    assert.ok(layout.includes("name: '" + name + "'"), name);
  assert.match(layout, /id: 'bayanihan', name: 'Bayanihan Village', x: 0, z: 0/);
  assert.equal((layout.match(/\{ id: '/g) || []).length, 7);
  assert.match(layout, /BIRTHPLACE: VillageId = 'bayanihan'/);
});

test('terrain route is independent of current live prototype', () => {
  assert.match(entry, /view === 'terrain'/);
  assert.match(entry, /import\('\.\/main'\)/);
  assert.match(html, /src="\/src\/entry.ts"/);
  assert.doesNotMatch(terrain, /enhanceWorld|createWorldPolish|createFamilyGarden|createJeepneyMap/);
});

test('overview uses low-poly sculpted terrain and village scenes unload on travel', () => {
  assert.match(terrain, /VertexData.ComputeNormals/);
  assert.match(terrain, /shoreBridge\(scene, village\)/);
  assert.match(terrain, /activeScene.dispose\(\)/);
  assert.match(terrain, /createTerrainScene\(engine, id/);
  assert.match(terrain, /terrain.useVertexColors = false/);
});

test('central village opens playable scene rather than twelve-lot placeholder', () => {
 assert.match(terrain, /if \(id === BIRTHPLACE\) \{ window.location.assign\('\?view=bayanihan'\)/);
 const main=read('src/main.ts');
 assert.match(main, /side<2/);assert.match(main,/row<5/);assert.match(main,/col<3/);
 assert.match(main, /available:true/);assert.match(main,/Sari-sari Store/);assert.match(main,/JEEPNEY STOP/);
 assert.match(main,/BAYANIHAN VILLAGE/);assert.match(main,/islandLink.href = '\?view=terrain'/);
});


test('original village landmarks are bounded, reusable GLB meshes and preserve collision fallback', () => {
 const glb=readFileSync(new URL('../public/models/bayanihan-landmarks.glb',import.meta.url));
 assert.equal(glb.toString('ascii',0,4),'glTF');assert.equal(glb.readUInt32LE(4),2);assert.equal(glb.readUInt32LE(8),glb.length);
 assert.ok(glb.length < 1_800_000,'mobile landmark asset budget');
 const data=JSON.parse(glb.toString('utf8',20,20+glb.readUInt32LE(12)));
 assert.ok(data.meshes.length>=12&&data.meshes.length<=24,'materials grouped for small draw-call budget');
 const bounds=data.meshes.flatMap(m=>m.primitives).map(p=>data.accessors[p.attributes.POSITION]);
 assert.ok(bounds.every(a=>a.min[2]<-45&&a.max[2]<-45));
 assert.ok(bounds.some(a=>a.min[0]<-16)&&bounds.some(a=>a.max[0]>17));
 const art=read('src/bayanihan-art.ts');assert.match(art,/root.scaling.set\(1, 1, -1\)/);
 assert.match(art,/for \(const mesh of fallback\) mesh.isVisible = false/);
 assert.match(art,/buildBayanihanCoast/);assert.match(art,/createRadialGradient/);
});

test('landscape leaves every residential parcel and jeepney arrival point clear', async () => {
 const { HOME_PLOTS,TREE_PLAN,GARDEN_PLAN,BENCH_PLAN,overlapsHome,landscapeRand }=await import('../src/bayanihan-landscape-layout.ts');
 const {STOPS}=await import('../src/travel-routes.ts');
 assert.equal(HOME_PLOTS.length,30);assert.equal(new Set(HOME_PLOTS.map(p=>p.id)).size,30);
 for (const p of [...TREE_PLAN,...GARDEN_PLAN,...BENCH_PLAN]){
   assert.ok(!overlapsHome(p), 'decoration overlaps reserved lot: '+JSON.stringify(p));
   for(const stop of STOPS)assert.ok(Math.hypot(p.x-stop.x,p.z-stop.z)>p.r+1,'decoration blocks arrival');
 }
 assert.equal(new Set(TREE_PLAN.map(p=>p.kind)).size,3);
 const a=landscapeRand(2027),b=landscapeRand(2027);for(let i=0;i<20;i++)assert.equal(a(),b());
 const landscape=read('src/bayanihan-landscape.ts'),main=read('src/main.ts');
 assert.match(landscape,/Mesh.MergeMeshes/);assert.match(landscape,/freezeWorldMatrix/);
 assert.match(landscape,/fountain sculpted basin/);assert.match(landscape,/animated fountain water bead/);
 assert.match(main,/landscape.update\(dt\)/);assert.match(main,/fountain collision boundary/);
});
