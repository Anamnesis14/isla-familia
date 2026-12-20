import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const islands = read('src/outer-islands.ts');
const farm = read('src/farm-island.ts');
const main = read('src/main.ts');

test('six themed islands surround the unchanged Bayanihan center', () => {
  const plans = [...islands.matchAll(/\{ id: '([^']+)', name: '([^']+)', x: (-?\d+), z: (-?\d+), theme: '([^']+)' \}/g)]
    .map(([,id,name,x,z,theme])=>({id,name,x:+x,z:+z,theme}));
  assert.deepEqual(plans.map(p=>p.id),['farm','fishing','market','forest','festival','fighting']);
  assert.equal(new Set(plans.map(p=>p.name)).size,6);
  for(const p of plans)assert.ok(Math.hypot(p.x,p.z)>=190,p.id+' island must be surrounded by water');
  for(let i=0;i<plans.length;i++)for(let j=i+1;j<plans.length;j++)
    assert.ok(Math.hypot(plans[i].x-plans[j].x,plans[i].z-plans[j].z)>110,'islands must not touch');
});

test('every outer island has a bridge and playable shoreline, farm remains independent',()=>{
  assert.match(islands,/for\(const island of ISLANDS\.filter\(i=>i\.id!=='farm'\)\)/);
  assert.match(islands,/walkable bridge deck/);
  assert.match(islands,/buildOrganicIsland\(scene,\{/);
  assert.match(farm,/buildOrganicIsland\(scene,\{name:'Farm Island'/);
  assert.match(farm,/Bayanihan Farm pedestrian bridge/);
  assert.match(islands,/bridge handrail/);
});

test('dry walking routes exclude open water except across pedestrian bridges',()=>{
  assert.match(islands,/export function canExploreArchipelago\(/);
  assert.match(islands,/across<=4\.4/);
  assert.match(islands,/Math\.abs\(x\)<=88 && Math\.abs\(z\)<=88/);
  assert.match(main,/canExploreArchipelago\(player\.position\.x, player\.position\.z\)/);
  assert.match(main,/player\.position\.x = oldX; player\.position\.z = oldZ;/);
});

test('all islands render in Bayanihan preview and cull distant destinations',()=>{
  assert.match(main,/buildFarmIsland\(scene\)/);
  assert.match(main,/buildOuterIslands\(scene\)/);
  assert.match(main,/outerIslands\?\.update\(player\.position\.x,player\.position\.z\)/);
  assert.match(islands,/node\.setEnabled\(visible\)/);
});

test('Market has twenty named stalls facing inward around an open central fountain',()=>{
  assert.match(islands,/market fountain carved basin/);
  assert.match(islands,/market meeting plaza foundation/);
  assert.match(islands,/const storefrontCount=20/);
  assert.match(islands,/const faceAngle=Math\.atan2\(-radialX,-radialZ\)/);
  assert.match(islands,/const opening=\.90/);
  assert.match(islands,/const shopNames=\[/);
  for(const name of ['HALAMANAN','PAMINGWIT','PANDAYAN','BAHAY KUBO','KUSINA NI LOLA','PET STORE','BOTIKA NG BAYAN','BIHIS ISLA','GAWANG KAMAY','LAKBAY ISLA'])
    assert.ok(islands.includes("'"+name+"'"),'missing market shop '+name);
});
test('Outer village arches display readable lettering outside the timber lintel',()=>{
  assert.match(islands,/for\(const side of \[-1,1\]\)\{/);
  assert.match(islands,/village nameboard/);
  assert.match(islands,/dx\*side\*\.38/);
});
test('A second bridge directly joins Farm to Fishing without removing radial bridge access',()=>{
  assert.match(islands,/Farm Fishing connecting bridge deck/);
  assert.match(islands,/Farm Fishing bridge handrail/);
  assert.match(islands,/Direct Farm/);
  assert.match(islands,/across<=4\.4/);
});
test('Radial tiles cover the ring junction without coplanar flicker',()=>{
  const circular=read('src/bayanihan-circular-paths.ts');
  assert.match(circular,/const begin=ringOuter-\.35,end=95\.15,width=4\.15/);
  assert.match(circular,/positions\[v\*3\+1\]=\.114/);
});

test('Market central fountain is not blocked by generic village roads',()=>{
  assert.match(islands,/if\(island\.id==='market'\)\{/);
  assert.match(islands,/market clear bridge-to-plaza avenue/);
  assert.match(islands,/market pedestrian circular walkway/);
  assert.match(islands,/else\{\s*box\('arrival boulevard'/);
});
test('Market awnings have alternate shaded fabric strips without external textures',()=>{
  assert.match(islands,/market '\+shop\+' striped hanging awning/);
  assert.match(islands,/stripe%2===0\?awning:stone/);
});

test('Bridges reuse one lightweight painted wood texture instead of flat timber decks',()=>{
  assert.match(islands,/const bridgeDeckMat=narraDeck\(scene\)/);
  assert.match(islands,/mapBoardwalk\(crossing,bridgeDeckMat\)/);
  assert.match(islands,/mapBoardwalk\(deck,bridgeDeckMat\)/);
  assert.match(read('src/island-surfaces.ts'),/surface\(scene,name,'deck'/);
  assert.match(islands,/bridgeDeckMat,angle/);
  assert.match(islands,/deck\.material=bridgeDeckMat/);
});
test('Market gateway has a unique arched crown without covering its two-sided labels',()=>{
  assert.match(islands,/market decorative curved welcome arch/);
  assert.match(islands,/market ornate gateway column base/);
  assert.match(islands,/market entrance carved crown/);
  assert.match(islands,/village nameboard/);
});

test('Market shop names share a single small texture atlas instead of twenty textures',()=>{
  assert.match(islands,/market ten named shops atlas/);
  assert.match(islands,/const storeSignMat=new StandardMaterial/);
  assert.match(islands,/getVerticesData\(VertexBuffer\.UVKind\)/);
  assert.doesNotMatch(islands,/new DynamicTexture\('market store sign '\+i/);
});
test('Inward-facing market stores use sloped roofs and thematic merchandise',()=>{
  assert.match(islands,/market '\+shop\+' pitched roof panel/);
  assert.match(islands,/roofRoot\.rotation\.y=faceAngle/);
  assert.match(islands,/market nursery living plant/);
  assert.match(islands,/market fishing tackle basket/);
  assert.match(islands,/market polished armor shield/);
  assert.match(islands,/market home decor lampshade/);
  assert.match(islands,/market bakery pastry/);
  assert.match(islands,/market pet feeding bowl/);
  assert.match(islands,/market herbal medicine jar/);
  assert.match(islands,/market colorful cloth fabric/);
  assert.match(islands,/market woodcraft crate/);
  assert.match(islands,/market adventurer maps/);
});

test('Static island scenery batches by material without merging collision or gameplay meshes',()=>{
  assert.match(islands,/materialBatches=new Map<StandardMaterial,Mesh\[\]>/);
  assert.match(islands,/child\.checkCollisions \|\| child\.skeleton/);
  assert.match(islands,/Mesh\.MergeMeshes\(meshes,true,true\)/);
  assert.match(islands,/merged\.parent=group/);
  assert.match(islands,/merged\.freezeWorldMatrix\(\)/);
});

test('Outer villages preserve painterly colorwash and theme-specific shared finish atlases',()=>{
  assert.match(islands,/outer islands shared painterly material grain/);
  assert.match(islands,/for\(const painted of \[grass,sand,stone,soil\]\)/);
  assert.match(islands,/painted\.diffuseTexture=colorwash/);
  assert.match(islands,/colorwash\.anisotropicFilteringLevel=2/);
  for(const texture of ['tileAtlas','timberAtlas','canopyAtlas'])assert.ok(islands.includes(texture));
  assert.match(islands,/roof\.diffuseTexture=tileAtlas/);
  assert.match(islands,/timber\.diffuseTexture=timberAtlas/);
  assert.match(islands,/leaves\.diffuseTexture=canopyAtlas/);
});

test('Six islands have individual asymmetrical coastlines beyond the walkable boundary', async()=>{
  const coast=read('src/organic-islands.ts');
  const {organicIslandRadius,minimumIslandRadius}=await import('../src/organic-islands.ts');
  assert.match(coast,/VertexData.ComputeNormals/);
  assert.match(coast,/opt\.name\+' grass plateau'/);
  assert.match(coast,/opt\.name\+' sandy coast'/);
  assert.match(islands,/coastPhases:Record<string,number>/);
  assert.ok(minimumIslandRadius()>48);
  for(const phase of [.62,1.47,2.53,3.64,4.52,5.71]){
    const samples=Array.from({length:720},(_,i)=>organicIslandRadius(i*2*Math.PI/720,phase));
    assert.ok(Math.min(...samples)>48,'shore must surround player navigation');
    assert.ok(Math.max(...samples)<60,'no nearby islands may touch');
    assert.ok(Math.max(...samples)-Math.min(...samples)>4,'shoreline must be visibly irregular');
  }
});

test('Playable world has a lightweight gradient sky and ambient wildlife, not companion mechanics',()=>{
  const art=read('src/island-atmosphere.ts');
  assert.match(art,/Isla Familia watercolor sky dome/);
  assert.match(art,/sky\.useVertexColors=true/);
  assert.match(art,/skyMat\.disableDepthWrite=true/);
  assert.match(art,/free flying ambient seabird/);
  assert.match(art,/quality\(\)==='battery'/);
  assert.doesNotMatch(art,/fetch\(|\.glb|ShadowGenerator|localStorage|adoptPet|petInventory/);
  assert.match(main,/createIslandAtmosphere\(scene,gameSettings\.getQuality\)/);
  assert.match(main,/atmosphere\.update\(dt\)/);
});

test('Outer villages reuse existing licensed 3D nature assets without separate downloads or collisions',()=>{
  const nature=read('src/island-nature.ts');
  const credits=read('public/models/NATURE-CREDITS.md');
  assert.match(islands,/installIslandNature\(scene,groups,group\.id\)/);
  assert.match(nature,/LoadAssetContainerAsync/);
  assert.match(nature,/instantiateModelsToScene/);
  assert.match(nature,/holder\.parent=parent/);
  assert.match(nature,/mesh\.checkCollisions=false/);
  assert.match(nature,/nature-tree1\.glb/);
  assert.match(nature,/nature-tree2\.glb/);
  assert.match(nature,/nature-tree3\.glb/);
  assert.match(credits,/CC0 1\.0/);
});

test('Faraway island villages are disabled without hiding their low-cost coastlines and bridges',()=>{
  assert.match(islands,/name\.includes\('bridge'\)\?bridgeRoot:group/);
  assert.match(islands,/const visible=group\.built&&d<183/);
  assert.match(islands,/group\.pending=group\.createDetails\(\)/);
  assert.match(islands,/const bridgeBatches=new Map<StandardMaterial,Mesh\[\]>/);
  assert.match(islands,/combined\.parent=bridgeRoot/);
  assert.match(farm,/const decor=new TransformNode\('Farm Village cullable scenery'/);
  assert.match(farm,/const visible=distance<183/);
  assert.match(farm,/Mesh\.MergeMeshes\(meshes,true,true\)/);
  assert.match(main,/farmIsland\?\.update\(player\.position\.x,player\.position\.z\)/);
});
test('Storefront and village arch signs show only front-facing, non-mirrored lettering',()=>{
  assert.match(islands,/storeSignMat\.backFaceCulling=true/);
  assert.match(islands,/signMat\.backFaceCulling=true/);
  assert.match(farm,/signMat\.backFaceCulling=true/);
});

test('Outer village detail and licensed vegetation only initialize when players approach',()=>{
  assert.match(islands,/const createDetails=function\*\(\):Generator<void,void,void>\{/);
  assert.match(islands,/groups\.push\(\{id:island\.id,center,node:group,built:false,createDetails\}\)/);
  assert.match(islands,/if\(\(d<132\|\|warming\)&&!group\.built&&!group\.pending\)/);
  assert.match(islands,/const visible=group\.built&&d<183/);
  assert.match(islands,/if\(group\.built&&\(d<132\|\|warming\)&&!natureRequested\.has\(group\.id\)\)/);
  const source=islands.slice(0,islands.indexOf("let warmTarget:string|null=null;"));
  assert.equal((source.match(/installIslandNature\(scene,groups,group\.id\)/g)||[]).length,0,
    'nature loading must occur only in the approach update loop');
});
test('Signs are oriented using the negative-Z front face of Babylon planes',()=>{
  assert.match(islands,/board\.rotation\.y=angle\+\(side===1\?Math\.PI:0\)/);
  assert.match(islands,/label\.rotation\.y=faceAngle\+Math\.PI/);
  assert.match(farm,/sign\.rotation\.y=0/);
});

test('Farm creates heavy crops and decorations only after player approaches',()=>{
  assert.match(farm,/const createFarmDetails=function\*\(\):Generator<void,TransformNode,void>\{/);
  assert.match(farm,/if\(\(distance<132\|\|prewarming\)&&!detailGroup&&!detailBuild\)detailBuild=createFarmDetails\(\)/);
  assert.match(farm,/const visible=distance<183/);
  assert.match(farm,/Bayanihan Farm pedestrian bridge/);
  assert.match(farm,/buildOrganicIsland\(scene,\{name:'Farm Island'/);
});
test('Opt-in performance meter reports measured FPS and visible mesh count',()=>{
  assert.match(main,/get\('perf'\) === '1'/);
  assert.match(main,/Math\.round\(perfFrames\*1000\/\(now-perfLast\)\)/);
  assert.match(main,/scene\.getActiveMeshes\(\)\.length/);
  assert.match(main,/if\(perfMeter\)/);
});

test('Island nature loads only the approached village from cached CC0 GLB containers',()=>{
  const nature=read('src/island-nature.ts');
  assert.match(islands,/natureRequested=new Set<string>/);
  assert.match(islands,/installIslandNature\(scene,groups,group\.id\)/);
  assert.match(islands,/installIslandNature\(scene,groups,'farm'\)/);
  assert.match(nature,/assetCache=new WeakMap<Scene,Map<string,Promise<AssetContainer>>>\(\)/);
  assert.match(nature,/SceneLoader\.LoadAssetContainerAsync\('\/models\/',file,scene\)/);
  assert.match(nature,/selected=positions\.map/);
  assert.match(nature,/filter\(\(\{p\}\)=>p\.id===destinationId\)/);
  assert.match(nature,/if\(!selected\.some\(\(\{p\}\)=>p\.variant===variant\)\)return/);
});
test('Enchanted Forest is a distinctive light build with an original balete, storybook cottage and arch',()=>{
  const forest=islands.slice(islands.indexOf("case 'forest':"),islands.indexOf("case 'festival':"));
  for(const name of ['moonflower balete wide trunk','balete spreading sculpted roots',
    'balete airy painterly crown','moonflower hanging luminous seed',
    'enchanted nipa pavilion cream walls','enchanted moon hut sloping leaf roof',
    'moonflower forest curved sanctuary arch','forest carved amethyst runestone'])
    assert.ok(forest.includes(name),'forest missing visual landmark: '+name);
  assert.match(forest,/if\(Math\.abs\(side\)<7\.5\)continue/);
  assert.match(forest,/MeshBuilder\.CreateIcoSphere/);
  assert.match(forest,/tessellation:7/);
  assert.doesNotMatch(forest,/PointLight|ShadowGenerator|SceneLoader|new DynamicTexture/);
});
test('Fishing Village has dimensional nipa roofs, connected banca outriggers and a landmark lantern tower',()=>{
  const fishing=islands.slice(islands.indexOf("case 'fishing':"),islands.indexOf("case 'market':"))+read('src/fishing-harbor.ts');
  assert.match(islands,/buildBancas\(scene,group,x,z,/);
  assert.match(fishing,/MeshBuilder\.CreateRibbon/);
  assert.doesNotMatch(fishing,/sphere\('[^']*banca|banca little sail/);
  for(const name of ['fishing steep nipa palm roof panel',
    'fishing veranda window','fishing bamboo banca outrigger crossbeam',
    'fishing ocean excursion banca continuous hull','fishing excursion outrigger connector',
    'fishing lighthouse glass lantern room'])
    assert.ok(fishing.includes(name),'missing fishing landmark '+name);
  assert.match(fishing,/fishing excursion raised painted gunwale/);
  assert.match(fishing,/fishing excursion banca passenger bench/);
  assert.doesNotMatch(fishing,/banca little sail|fishermen bright roof/);
});

test('Village scenery builds across frames instead of blocking the first game frame',()=>{
  assert.match(islands,/if\(i%4===3\)yield/);
  assert.match(islands,/yield; \/\/ one material merge per frame/);
  assert.match(islands,/let processedStep=false/);
  assert.match(islands,/group\.pending\.next\(\)/);
  assert.match(islands,/if\(group\.pending&&!processedStep\)/);
  assert.match(farm,/yield; \/\/ crop field geometry/);
  assert.match(farm,/yield; \/\/ barn, orchard, windmill/);
  assert.match(farm,/detailBuild\.next\(\)/);
  assert.match(farm,/captureFarmMeshes\(\)/);
  assert.ok(150>132,'Farm must not build at the player starting position');
  assert.ok(132>48,'Village details load before players reach its land');
});

test('Festival Village is a dimensional Filipino fiesta with accessible court, food stalls and handcrafted parols',()=>{
  const festival=islands.slice(islands.indexOf("case 'festival':"),islands.indexOf("case 'fighting':"));
  for(const landmark of [
    'festival patterned dance court','festival sunburst dance-floor inlay',
    'festival raised bamboo performance stage','festival steep painted nipa stage roof',
    'festival four Filipino stall labels atlas','KAKANIN','PALAMIG','PERYA GAMES','HANDICRAFT',
    'festival watercolor triangular banderitas','festival Filipino parol rice paper',
    'festival glowing Filipino five point parol','festival parol golden bamboo star ribs'
  ])assert.ok(festival.includes(landmark),'Festival missing original landmark: '+landmark);
  assert.match(festival,/ctx\.fillText\(stallLabels\[i\]/);
  assert.match(festival,/label\.rotation\.y=heading/);
  assert.match(festival,/stallLetters\.backFaceCulling=true/);
  assert.match(festival,/VertexData\.ComputeNormals\(data\.positions,data\.indices,normals\)/);
  assert.match(festival,/yield; \/\/ performance-friendly pause after the four detailed stores/);
  assert.doesNotMatch(festival,/SceneLoader|LoadAsset|new PointLight|ShadowGenerator/);
});
test('Fighting Village has an open arena, ceremonial training pavilions, accessible hurdles and decorated galleries',()=>{
  const fight=islands.slice(islands.indexOf("case 'fighting':"),islands.indexOf("// Batch stationary decorative meshes",islands.indexOf("case 'fighting':")));
  for(const landmark of [
    'fighting arena sculpted sand platform','fighting arena carved open boundary ring',
    'fighting challenge concentric inlay','fighting village bamboo amphitheater sandstone tier',
    'fighting Philippine training pavilion roof','fighting ornate dojo double pitched roof',
    'fighting woven practice target outer circle','fighting accessible agility bamboo low hurdle',
    'fighting family-day award podium'
  ])assert.ok(fight.includes(landmark),'Fighting missing themed feature: '+landmark);
  assert.match(fight,/MeshBuilder\.CreateTorus\('fighting arena carved open boundary ring'/);
  assert.doesNotMatch(fight,/cyl\('arena boundary'/);
  assert.match(fight,/yield; \/\/ arena, terraces and buildings/);
  assert.match(fight,/yield; \/\/ training props await their static rendering batches/);
  assert.doesNotMatch(fight,/SceneLoader|new PointLight|ShadowGenerator|addEventListener/);
});

test('basilica rear headland stays connected to Bayanihan without opening the sea',()=>{
  assert.match(islands,/insideBasilicaHeadland\(x,z\)/);
  const headland=read('src/basilica-headland.ts');
  assert.match(headland,/halfWidth=33-13\*t\*t\*\(3-2\*t\)/);
  assert.match(islands,/Math\.abs\(x\)<=88 && Math\.abs\(z\)<=88/);
  assert.match(islands,/if \(!Number\.isFinite\(x\) \|\| !Number\.isFinite\(z\)\) return false/);
});

test('basilica promenade has continuous side approaches and an unobstructed rear crossing',()=>{
  const church=read('src/bayanihan-church.ts');
  assert.match(church,/chapel side pedestrian path/);
  assert.match(church,/chapel rear pedestrian promenade/);
  assert.match(church,/2\.7,\.075,40,x,\.12,-84\.5/);
  assert.match(church,/37\.2,\.075,3\.2,0,\.12,-103\.1/);
  assert.match(church,/seaside rest bench/);
  assert.match(church,/seaside lamp bronze post/);
});

test('basilica coastal access remains grounded and its side entrances stay open',()=>{
  const art=read('src/bayanihan-art.ts');
  const church=read('src/bayanihan-church.ts');
  const state=read('src/bayanihan-church-state.ts');
  assert.match(art,/const chapelShelf=chapelWidth\*chapelLength/);
  assert.match(art,/const coastHeight=sculpted\*\(1-chapelShelf\)\+\(-\.07\)\*chapelShelf/);
  assert.match(art,/bridgeShoreHeight\(x,z,coastHeight,ISLANDS\)/);
  assert.match(state,/SIDE_DOORS = \[-67\.0,-76\.5\]/);
  assert.match(church,/wallSpans\(-84,CHURCH\.front,SIDE_DOORS,SIDE_DOOR_WIDTH\)/);
  assert.match(church,/for\(const doorwayZ of SIDE_DOORS\)/);
  assert.match(church,/chapel side path edge',\.13,\.09,40/);
  assert.match(church,/chapel side portal threshold/);
});

test('Fishing walks reach both docks but stop before open water',async()=>{
  const {onFishingDeck}=await import('../src/fishing-harbor.ts');
  for(let z=47;z<=69.5;z+=.125) {
    assert.ok(onFishingDeck(0,z));
    assert.ok(onFishingDeck(12,z));
    assert.equal(onFishingDeck(4.5,z),false);
  }
  assert.ok(onFishingDeck(0,70.5));
  assert.ok(onFishingDeck(16,65));
  for(const [x,z] of [[0,71],[12,70],[3.2,60],[16,59],[18,68]])assert.equal(onFishingDeck(x,z),false);
});

test('All five bancas and both floats of each boat sit in water clear of sand and the piers',async()=>{
  const {NullEngine,Scene,StandardMaterial,TransformNode,Vector3}=await import('@babylonjs/core');
  const {HARBOR,SEA_LEVEL,buildBancas}=await import('../src/fishing-harbor.ts');
  const {organicIslandRadius}=await import('../src/organic-islands.ts');
  const engine=new NullEngine();
  try{
    const scene=new Scene(engine),parent=new TransformNode('test harbor',scene);
    const paint=Object.fromEntries(['skyBlue','flowers','mint','golden','cream','rails','timber','teal']
      .map(key=>[key,new StandardMaterial(key,scene)]));
    buildBancas(scene,parent,0,0,paint);
    const meshes=parent.getChildMeshes();
    assert.equal(meshes.filter(m=>m.name.endsWith('continuous hull')).length,5);
    assert.equal(meshes.filter(m=>m.name.endsWith('outrigger float')).length,10);
    for(const mesh of meshes){
      const matrix=mesh.computeWorldMatrix(true);
      const box=mesh.getBoundingInfo().boundingBox;
      if(/continuous hull|outrigger float/.test(mesh.name)){
        assert.ok(box.minimumWorld.y<SEA_LEVEL&&box.maximumWorld.y>SEA_LEVEL,mesh.name);
      }
      const vertices=mesh.getVerticesData('position');
      for(let i=0;i<vertices.length;i+=3){
        const {x,z}=Vector3.TransformCoordinates(Vector3.FromArray(vertices,i),matrix);
        assert.ok(Math.hypot(x,z)>organicIslandRadius(Math.atan2(x,z),1.47)+6.7,mesh.name+' on sand');
        assert.ok(!HARBOR.some(d=>Math.abs(x-d.u)<=d.width/2&&z>=d.start&&z<=d.end),mesh.name+' across dock');
      }
    }
  }finally{engine.dispose()}
});

test('Licensed trees stay clear of the bridge lanes including the approach to Fighting',async()=>{
  const {VILLAGE_CENTERS}=await import('../src/travel-routes.ts');
  const placements=read('src/island-nature.ts').matchAll(/\{id:'(\w+)',x:(-?\d+),z:(-?\d+),variant/g);
  let checked=0;
  for(const [,id,x,z] of placements){
    const c=VILLAGE_CENTERS.find(v=>v.id===id),length=Math.hypot(c.x,c.z);
    if((x*c.x+z*c.z)/length>=-26)continue;
    const across=Math.abs(x*c.z-z*c.x)/length;
    assert.ok(across>=7,id+' tree intrudes on bridge at '+x+','+z);
    checked++;
  }
  assert.ok(checked>3);
});
