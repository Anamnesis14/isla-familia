import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const art=read('src/village-art-direction.ts');
const main=read('src/main.ts');

test('original visual identities exist for all seven named villages',()=>{
 for(const village of ['bayanihan','farm','fishing','market','forest','festival','fighting']){
   assert.match(art,new RegExp("id:'"+village+"'"));
 }
 for(const motif of ["'home'","'farm'","'fishing'","'market'","'forest'","'festival'","'fighting'"])
   assert.ok(art.includes(motif),motif);
});
test('mobile art motifs share batched geometry and unload outside village radius',()=>{
 assert.match(art,/new TransformNode\('Isla Familia '/);
 assert.match(art,/VertexData\.ComputeNormals/);
 assert.match(art,/mesh\.checkCollisions=false/);
 assert.match(art,/mesh\.isPickable=false/);
 assert.match(art,/Math\.hypot\(x-g\.x,z-g\.z\)<155/);
 assert.match(art,/root\.setEnabled\(false\)/);
 assert.match(main,/createVillageArtDirection\(scene\)/);
 assert.match(main,/villageArt\?\.update\(player\.position\.x,player\.position\.z\)/);
});
test('art does not pre-place homes or alter established gameplay navigation',()=>{
 assert.doesNotMatch(art,/HOME_PLOTS|checkCollisions=true|canExploreArchipelago|player\.position\.set/);
 assert.match(art,/purely decorative/);
});

test('Farm architecture keeps an original pitched tile roof, dormer detailing, and playable paths',()=>{
 const farm=read('src/farm-island.ts');
 for(const detail of [
  'Farm hand-painted terracotta tile atlas',
  'Farm red barn roof','Farm cottage roof',
  'tiled sloping roof','handmade triangular gable',
  'Farm cottage shuttered front window',
  'Farm cottage porch decking','Farm barn cross-braced door slat',
  'Farm village main path','Farm village cross path',
  'captureFarmMeshes()'
 ])assert.ok(farm.includes(detail),detail);
 assert.match(farm,/roof\.rotation\.z=-side\*slope/);
 assert.match(farm,/box\('Farm cottage',11,6,9,16,3,235,cream\)/);
 assert.match(farm,/box\('Farm red barn',14,8,11,-28,4,237,cream\)/);
});

test('outer villages share original painted tile, wood and foliage materials',()=>{
 const outer=read('src/outer-islands.ts');
 for(const detail of [
  'Isla villages hand-painted terracotta roof tiles',
  'Isla villages weathered honey timber grain',
  'Isla villages painterly foliage pigment',
  'roof.diffuseTexture=tileAtlas',
  'timber.diffuseTexture=timberAtlas',
  'leaves.diffuseTexture=canopyAtlas',
  'darkLeaves.diffuseTexture=canopyAtlas'
 ])assert.ok(outer.includes(detail),detail);
 assert.match(outer,/for\(const painted of \[grass,sand,stone,soil\]\)/);
 assert.match(outer,/groups:\{ id:string;center:Vector3;node:TransformNode;built:boolean/);
});

test('Fishing houses and Market storefronts have distinct architectural joinery',()=>{
 const outer=read('src/outer-islands.ts');
 for(const term of [
  'fishing carved oyster-shell nipa gable',
  'fishing bamboo gable ventilation louver',
  'fishing porch baluster',
  'fishing oyster-white window lintel',
  'fishing door painted center panel',
  'market '+ "'+shop+'" +' rendered plaster storefront pier',
  'hand-painted fascia',
  'carved shop entrance threshold',
  'painted ceramic hanging pot'
 ])assert.ok(outer.includes(term),term);
 assert.match(outer,/gable\.checkCollisions=false/);
 assert.match(outer,/const storefrontCount=20/);
});

test('Festival stage and Fighting dojos include detailed original architectural layers',()=>{
 const outer=read('src/outer-islands.ts');
 for(const feature of [
  'festival carved stage proscenium bracket',
  'festival layered stage theater drapery',
  'festival performance bamboo backdrop lattice',
  'festival performance stage horizontal bamboo weaving',
  'fighting dojo carved temple door surround',
  'fighting dojo gold entrance lintel',
  'fighting dojo blue-green lacquered entrance',
  'fighting dojo shoji carved timber slat',
  'fighting dojo upper crossbeam'
 ])assert.ok(outer.includes(feature),feature);
 assert.match(outer,/festival raised bamboo performance stage/);
 assert.match(outer,/fighting arena sculpted sand platform/);
 assert.match(outer,/const createDetails=function\*\(\):Generator<void,void,void>/);
});

test('Enchanted Forest cottage keeps moonstone detailing without blocking the glade',()=>{
 const outer=read('src/outer-islands.ts');
 for(const name of [
  'enchanted cottage moonstone window lintel',
  'enchanted cottage carved window shutter',
  'enchanted cottage window flowerbox',
  'enchanted cottage flowerbox moonblossom',
  'enchanted cottage curved roof edge timber fascia',
  'enchanted cottage doorway carved moonstone lintel',
  'moonflower forest curved sanctuary arch',
  'moonflower balete wide trunk'
 ])assert.ok(outer.includes(name),name);
});

test('Bayanihan Basilica retains open entrances while adding crafted facade detail',()=>{
 const church=read('src/bayanihan-church.ts');
 for(const feature of [
  'basilica sculpted rose-window stone ring',
  'basilica rose-window inner bronze filigree',
  'basilica carved facade rose petal',
  'facade hand-cut limestone quoin',
  'basilica exterior lantern amber glass',
  'const doorIntervals=',
  'FRONT_SIDE_DOORS[0]',
  'FRONT_SIDE_DOORS[1]',
  'sculptSanctuary(scene'
 ])assert.ok(church.includes(feature),feature);
 assert.match(church,/layer='front'/);
});

test('Mobile roof atlas avoids unsupported Canvas roundRect and preserves painting',()=>{
 const outer=read('src/outer-islands.ts');
 assert.doesNotMatch(outer,/tileCtx\.roundRect\(/);
 assert.match(outer,/tileCtx\.quadraticCurveTo\(/);
 assert.match(outer,/tileCtx\.closePath\(\);tileCtx\.fill\(\)/);
 assert.match(outer,/roof\.diffuseTexture=tileAtlas/);
});

test('Character startup defaults to official local skater without legacy selection migration',()=>{
 const avatar=read('src/avatar.ts');
 const main=read('src/main.ts');
 assert.match(avatar,/let choice:AvatarChoice='skater'/);
 assert.match(avatar,/const selected=localStorage\.getItem\(STORAGE\)/);
 assert.doesNotMatch(avatar,/LEGACY_STORAGE/);
 assert.match(avatar,/curtain\.remove\(\)/);
 assert.match(main,/player\.isVisible = false/);
});
