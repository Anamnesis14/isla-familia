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
 assert.match(main, /buildResidentialPlots\(scene\)/);
 assert.match(read('src/bayanihan-residences.ts'), /available:true/);assert.match(main,/Sari-sari Store/);assert.match(main,/JEEPNEY STOP/);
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

test('residential directory has exactly 30 unique walkable plot entrances and accurate steering', async () => {
 const {HOME_PLOTS,directoryRows,findPlot,plotNumber,plotEntrance,plotDistance,nearestPlot,guideAngle,PLOT_ARRIVAL_RADIUS}=await import('../src/bayanihan-landscape-layout.ts');
 const rows=directoryRows();assert.equal(rows.length,5);assert.ok(rows.every(row=>row.length===6));
 assert.deepEqual(rows[0].map(p=>p.id),[3,2,1,16,17,18]);
 assert.deepEqual(rows[4].map(p=>p.id),[15,14,13,28,29,30]);
 assert.equal(new Set(rows.flat().map(p=>p.id)).size,30);
 for(const plot of HOME_PLOTS){
   const e=plotEntrance(plot);assert.equal(findPlot(plot.id),plot);
   assert.ok(e.z===plot.z+10 && [-30,-10,10,30,50].includes(e.z));
   assert.equal(nearestPlot(e.x,e.z)?.id,plot.id);
   assert.equal(plotDistance(plot,e.x,e.z),0);
   assert.equal(plotDistance(plot,e.x+PLOT_ARRIVAL_RADIUS,e.z).toFixed(3),PLOT_ARRIVAL_RADIUS.toFixed(3));
 }
 assert.equal(plotNumber(1),'01');assert.equal(plotNumber(30),'30');
 assert.equal(findPlot(31),undefined);assert.equal(nearestPlot(0,75),undefined);assert.equal(nearestPlot(NaN,0),undefined);
 assert.equal(guideAngle(0,-1,0,-1),0);assert.equal(guideAngle(1,0,0,-1),Math.PI/2);assert.equal(guideAngle(-1,0,0,-1),-Math.PI/2);
 const directory=read('src/residential-directory.ts'),residence=read('src/bayanihan-residences.ts'),main=read('src/main.ts');
 assert.match(directory,/Walk to plot/);assert.match(directory,/PLOT_ARRIVAL_RADIUS/);assert.doesNotMatch(directory,/localStorage|player\.position|fetch\(/);
 assert.match(residence,/all thirty plot signs/);assert.match(residence,/available:true/);assert.match(main,/!residences.isOpen\(\)/);
});
