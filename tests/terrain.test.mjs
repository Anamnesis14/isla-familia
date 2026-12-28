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
 assert.deepEqual(rows[0].map(p=>p.id),[1,2,3,4,5,6]);
 assert.deepEqual(rows[4].map(p=>p.id),[25,26,27,28,29,30]);
 assert.equal(new Set(rows.flat().map(p=>p.id)).size,30);
 for(const plot of HOME_PLOTS){
   const e=plotEntrance(plot);assert.equal(findPlot(plot.id),plot);
   assert.ok(Math.hypot(e.x,e.z)<Math.hypot(plot.x,plot.z),'plot entrance faces fountain');
   assert.equal(nearestPlot(e.x,e.z)?.id,plot.id);
   assert.equal(plotDistance(plot,e.x,e.z),0);
   assert.equal(plotDistance(plot,e.x+PLOT_ARRIVAL_RADIUS,e.z).toFixed(3),PLOT_ARRIVAL_RADIUS.toFixed(3));
 }
 assert.equal(plotNumber(1),'01');assert.equal(plotNumber(30),'30');
 assert.equal(findPlot(31),undefined);assert.equal(nearestPlot(0,0),undefined);assert.equal(nearestPlot(NaN,0),undefined);
 assert.equal(guideAngle(0,-1,0,-1),0);assert.equal(guideAngle(1,0,0,-1),Math.PI/2);assert.equal(guideAngle(-1,0,0,-1),-Math.PI/2);
 const directory=read('src/residential-directory.ts'),residence=read('src/bayanihan-residences.ts'),main=read('src/main.ts');
 assert.match(directory,/Walk to plot/);assert.match(directory,/PLOT_ARRIVAL_RADIUS/);assert.doesNotMatch(directory,/localStorage|player\.position|fetch\(/);
 assert.match(residence,/all thirty plot signs/);assert.match(residence,/available:true/);assert.match(main,/!residences.isOpen\(\)/);
});

test('original jeepney asset stays within mobile budget and outside every home and arrival point', async () => {
 const {JEEPNEY_BAY:b,JEEPNEY_BOARDING:p,isNearJeepneyBoardingPoint,HOME_PLOTS,TREE_PLAN,GARDEN_PLAN}=await import('../src/bayanihan-landscape-layout.ts');
 const {STOPS}=await import('../src/travel-routes.ts');
 const model=readFileSync(new URL('../public/models/bayanihan-jeepney.glb',import.meta.url));
 assert.equal(model.toString('ascii',0,4),'glTF');assert.equal(model.readUInt32LE(4),2);assert.equal(model.readUInt32LE(8),model.length);
 assert.ok(model.length<850000,'mobile asset budget');
 const data=JSON.parse(model.toString('utf8',20,20+model.readUInt32LE(12)));
 assert.ok(data.meshes.length>=8&&data.meshes.length<=14);
 const bounds=data.meshes.flatMap(m=>m.primitives).map(p=>data.accessors[p.attributes.POSITION]);
 const min=[0,1,2].map(i=>Math.min(...bounds.map(a=>a.min[i])));
 const max=[0,1,2].map(i=>Math.max(...bounds.map(a=>a.max[i])));
 assert.ok(min[1]>=-.02&&max[1]<3.3);
 assert.ok(max[0]-min[0]<b.width&&max[2]-min[2]<b.vehicleLength);
 for(const plot of HOME_PLOTS)assert.ok(Math.abs(plot.x-b.x)>plot.w/2+b.width/2||Math.abs(plot.z-b.z)>plot.d/2+b.length/2);
 for(const stop of STOPS)assert.ok(Math.hypot(Math.max(0,Math.abs(stop.x-b.x)-b.vehicleWidth/2),Math.max(0,Math.abs(stop.z-b.z)-b.vehicleLength/2))>2);
 for(const bed of GARDEN_PLAN)assert.ok(Math.hypot(Math.max(0,Math.abs(bed.x-b.x)-b.vehicleWidth/2),Math.max(0,Math.abs(bed.z-b.z)-b.vehicleLength/2))>bed.r);
 for(const tree of TREE_PLAN)assert.ok(Math.hypot(Math.max(0,Math.abs(tree.x-b.x)-b.vehicleWidth/2),Math.max(0,Math.abs(tree.z-b.z)-b.vehicleLength/2))>.65);
 assert.equal(isNearJeepneyBoardingPoint(p.x,p.z),true);assert.equal(isNearJeepneyBoardingPoint(b.x-3,b.z),true);assert.equal(isNearJeepneyBoardingPoint(0,0),false);assert.equal(isNearJeepneyBoardingPoint(NaN,p.z),false);
 const code=read('src/bayanihan-jeepney.ts'),map=read('src/jeepney-map.ts');
 assert.match(code,/parked jeepney collision/);assert.match(code,/bayanihan-jeepney\.glb/);assert.match(code,/mesh.setEnabled\(false\)/);
 assert.match(map,/nearbyBoard.addEventListener\('click'/);assert.match(map,/isNearJeepneyBoardingPoint/);
});

test('village NPC tutorial is sequential, resumable and reviewable without assigning homes', async () => {
 const {GUIDE,GUIDE_STEPS,readGuideProgress,nextGuideStep,canTalkToGuide}=await import('../src/bayanihan-guide-state.ts');
 const {STOPS}=await import('../src/travel-routes.ts');
 const {HOME_PLOTS,TREE_PLAN,GARDEN_PLAN,BENCH_PLAN}=await import('../src/bayanihan-landscape-layout.ts');
 assert.equal(GUIDE_STEPS.length,6);
 for(const invalid of [null,{}, {version:2,step:3,completed:false},{version:1,step:99,completed:false},{version:1,step:2.5,completed:false}])assert.deepEqual(readGuideProgress(invalid),{version:1,step:0,completed:false});
 let p=readGuideProgress(null);
 for(let i=0;i<GUIDE_STEPS.length;i++){assert.equal(p.step,i);assert.equal(p.completed,false);assert.deepEqual(readGuideProgress(JSON.parse(JSON.stringify(p))),p);p=nextGuideStep(p);}
 assert.equal(p.completed,true);assert.equal(p.step,5);
 assert.deepEqual(nextGuideStep(p),p);
 // Aling Nena's sari-sari store remains near the guide; the world station map
 // now correctly has one stop per village rather than an extra town shop stop.
 const shop={x:-12,z:76};
 assert.ok(STOPS.some(stop=>stop.id==='bayanihan'));
 assert.ok(Math.hypot(GUIDE.x-shop.x,GUIDE.z-shop.z)>2);assert.ok(canTalkToGuide(shop.x,shop.z));
 assert.ok(canTalkToGuide(GUIDE.x,GUIDE.z));assert.ok(!canTalkToGuide(GUIDE.x+GUIDE.radius+.01,GUIDE.z));assert.ok(!canTalkToGuide(NaN,0));
 for(const plot of HOME_PLOTS)assert.ok(Math.abs(GUIDE.x-plot.x)>plot.w/2+1||Math.abs(GUIDE.z-plot.z)>plot.d/2+1);
 for(const d of [...TREE_PLAN,...GARDEN_PLAN,...BENCH_PLAN])assert.ok(Math.hypot(GUIDE.x-d.x,GUIDE.z-d.z)>d.r+.7,JSON.stringify(d));
 const model=readFileSync(new URL('../public/models/bayanihan-guide.glb',import.meta.url));
 assert.equal(model.toString('ascii',0,4),'glTF');assert.equal(model.readUInt32LE(4),2);assert.equal(model.readUInt32LE(8),model.length);
 assert.ok(model.length<500000,'mobile NPC budget');
 const data=JSON.parse(model.toString('utf8',20,20+model.readUInt32LE(12)));
 assert.ok(data.meshes.length<=16);
 const bounds=data.meshes.flatMap(m=>m.primitives).map(p=>data.accessors[p.attributes.POSITION]);
 assert.ok(bounds.every(a=>a.min[1]>=-.02&&a.max[1]<2.5));
 const guide=read('src/bayanihan-guide.ts'),main=read('src/main.ts');
 assert.match(guide,/bayanihan-guide\.glb/);assert.match(guide,/localStorage.setItem/);assert.match(guide,/progress.completed\?0:progress.step/);assert.match(guide,/mesh.setEnabled\(false\)/);
 assert.match(main,/!guide.isOpen\(\)/);assert.match(main,/guide.update\(dt\)/);
});

test('CC0 textured nature assets have complete glTF headers, provenance and bounded sizes', () => {
 const credits=read('public/models/NATURE-CREDITS.md');
 let total=0;
 for(const file of ['nature-tree1.glb','nature-tree2.glb','nature-tree3.glb']){
  const b=readFileSync(new URL('../public/models/'+file,import.meta.url));total+=b.length;
  assert.equal(b.toString('ascii',0,4),'glTF');assert.equal(b.readUInt32LE(4),2);assert.equal(b.readUInt32LE(8),b.length);
  const gltf=JSON.parse(b.toString('utf8',20,20+b.readUInt32LE(12)));
  assert.ok(gltf.images.length>=1);assert.ok(gltf.meshes.length>=1);assert.ok(credits.includes(file));
 }
 assert.ok(total<1_500_000);assert.match(credits,/CC0 1.0/);assert.match(credits,/Quaternius/);
 assert.match(read('src/bayanihan-nature.ts'),/gumamela\.glb/);
 const nature=read('src/bayanihan-nature.ts');assert.match(nature,/LoadAssetContainerAsync/);assert.match(nature,/instantiateModelsToScene/);assert.match(nature,/m.setEnabled\(false\)/);
 assert.match(nature,/m.checkCollisions=false/);assert.match(read('src/bayanihan-landscape.ts'),/installTexturedNature\(scene,natureFallbacks\)/);
});
test('outdoor art is render-only and keeps residential parcels and navigation intact', () => {
 const art=read('src/bayanihan-visual-upgrade.ts'),main=read('src/main.ts');
 assert.match(art,/overlapsHome/);assert.match(art,/bladeMesh.checkCollisions=false/);assert.match(read('src/island-surfaces.ts'),/mesh.setVerticesData\(VertexBuffer.UVKind,uv\)/);assert.match(art,/nearFoot/);
 assert.doesNotMatch(art,/player moving soft shadow/);
 assert.match(read('src/avatar.ts'),/contactShadow\(scene,'look contact shadow'/);
 assert.match(main,/enhanceBayanihanOutdoors\(scene,player\)/);assert.match(main,/outdoorArt.update\(dt\)/);
});

test('KayKit village props have embedded textures, verified source paths and no external decoders', () => {
 const credits=read('public/models/VILLAGE-CREDITS.md');let total=0;
 for(const name of ['building_market_green','crate_open','barrel','sack','cloud_big']){
  const b=readFileSync(new URL('../public/models/kaykit-'+name+'.glb',import.meta.url));total+=b.length;
  assert.equal(b.toString('ascii',0,4),'glTF');assert.equal(b.readUInt32LE(8),b.length);
  const j=JSON.parse(b.toString('utf8',20,20+b.readUInt32LE(12)));
  assert.ok(j.images.every(i=>Number.isInteger(i.bufferView)&&!i.uri));assert.ok(j.buffers.every(i=>!i.uri));assert.ok(!j.extensionsRequired);
  assert.ok(credits.includes(name+'.gltf'));
 }
 assert.ok(total<350000);assert.match(credits,/CC0 1.0 Universal/);
 const art=read('src/bayanihan-scene-art.ts');assert.match(art,/instantiateModelsToScene/);assert.match(art,/shop-side stall collision/);assert.match(art,/handcrafted Filipino parol/);
});
test('local shadows are quality-gated and preserve the original contact-shadow fallback',()=>{
 const art=read('src/bayanihan-scene-art.ts'),main=read('src/main.ts');
 assert.match(art,/new ShadowGenerator\(1024,sun\)/);assert.match(art,/quality\(\)==='sharp'/);assert.match(art,/shadowFrustumSize=56/);assert.match(art,/Math.hypot\(dx,dz\)>33/);
 assert.match(main,/addLandmarkContactShadows\(scene\)/);assert.match(main,/shadows.update\(dt\)/);
});

test('Little Vatican occupies the north avenue without consuming home plots or obstructing the crossroad', async () => {
 const {CHURCH,isInsideChurch,canPrayAtChurch,CHURCH_PRAYER}=await import('../src/bayanihan-church-state.ts');
 const {HOME_PLOTS,TREE_PLAN}=await import('../src/bayanihan-landscape-layout.ts');
 assert.equal(HOME_PLOTS.length,30);
 assert.ok(CHURCH.back<=-95&&CHURCH.back>=-110&&CHURCH.front<-60.5&&CHURCH.doorHalfWidth>1);
 assert.ok(HOME_PLOTS.every(p=>Math.hypot(p.x,p.z)>60));
 assert.ok(TREE_PLAN.filter(t=>t.z<-58).every(t=>Math.abs(t.x)-t.r>19));
 assert.equal(isInsideChurch(0,-62),false);
 assert.equal(isInsideChurch(0,-66),true);
 assert.equal(isInsideChurch(15.1,-70),false);
 assert.equal(canPrayAtChurch(0,-77),true);
 assert.equal(canPrayAtChurch(5,-77),false);
 assert.equal(canPrayAtChurch(0,-60),false);
 assert.equal(canPrayAtChurch(NaN,-77),false);
 assert.match(CHURCH_PRAYER,/Amen\.$/);
 const church=read('src/bayanihan-church.ts'),main=read('src/main.ts');
 assert.match(church,/collider\('facade pier'/);
 assert.match(church,/show\('roof',!inside\)/);
 assert.match(church,/Mesh\.MergeMeshes/);
 assert.match(main,/createBayanihanChurch\(scene,player,camera/);
 assert.match(main,/!church\.isPraying\(\)/);
 assert.match(main,/church\.update\(dt\)/);
});

test('expanded nave provides unobstructed multiple portals and optional votive prayer',async()=>{
 const {CHURCH,SIDE_DOORS,SIDE_DOOR_WIDTH,FRONT_SIDE_DOORS,FRONT_SIDE_DOOR_WIDTH,wallSpans,isInsideChurch,canLightCandle}=await import('../src/bayanihan-church-state.ts');
 assert.equal(CHURCH.halfWidth,15);assert.ok(isInsideChurch(13,-70));assert.equal(SIDE_DOORS.length,2);assert.equal(FRONT_SIDE_DOORS.length,2);
 const spans=wallSpans(CHURCH.back,CHURCH.front,SIDE_DOORS,SIDE_DOOR_WIDTH);
 assert.equal(spans.length,3);
 for(const z of SIDE_DOORS) assert.ok(spans.every(s=>Math.abs(z-s.center)>=s.length/2+SIDE_DOOR_WIDTH/2-.001));
 assert.equal(canLightCandle(8.15,-77),true);assert.equal(canLightCandle(0,-77),false);
 const church=read('src/bayanihan-church.ts'),art=read('src/bayanihan-sanctuary.ts');
 assert.match(church,/open front door leaf/);assert.match(church,/open side door leaf/);assert.match(church,/wallSpans/);
 for(const name of ['Mary','Joseph','Francis','Therese'])assert.ok(art.includes(name));
 assert.match(art,/Christ sculpted chest/);assert.match(art,/altar white linen/);assert.match(art,/liveFlame/);assert.match(art,/PointLight/);
 assert.match(church,/sanctuary.lightVotive/);assert.match(church,/sanctuary.update\(dt,/);
});
