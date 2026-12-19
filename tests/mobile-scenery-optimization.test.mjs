import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {detailDrawDistance,shouldShowDetail} from '../src/mobile-scenery-optimization.ts';

const src=readFileSync(new URL('../src/mobile-scenery-optimization.ts',import.meta.url),'utf8');
const main=readFileSync(new URL('../src/main.ts',import.meta.url),'utf8');

test('small decorative geometry culls earlier; buildings and world terrain stay visible',()=>{
 assert.equal(detailDrawDistance(.20),48);
 assert.equal(detailDrawDistance(.7),72);
 assert.equal(detailDrawDistance(1.2),105);
 assert.equal(detailDrawDistance(3),145);
 assert.equal(detailDrawDistance(4),Infinity);
 assert.equal(detailDrawDistance(Infinity),Infinity);
});
test('8m distance hysteresis avoids flickering while crossing a LOD boundary',()=>{
 assert.equal(shouldShowDetail(101,100,true),true);
 assert.equal(shouldShowDetail(109,100,true),false);
 assert.equal(shouldShowDetail(95,100,false),false);
 assert.equal(shouldShowDetail(91,100,false),true);
 assert.equal(shouldShowDetail(NaN,100,true),true);
});
test('avenue batching is split into districts, retains materials and collision-safe meshes',()=>{
 assert.match(src,/const district=mesh\.position\.z>15\?'north'/);
 assert.match(src,/const key=district\+':'\+id/);
 assert.match(src,/mesh\.checkCollisions \|\| mesh\.parent/);
 assert.match(src,/Mesh\.MergeMeshes\(meshes,true,true\)/);
 assert.match(src,/combined\.freezeWorldMatrix\(\)/);
 assert.match(src,/combined\.material=material/);
 assert.match(main,/const streetArtFirst=scene\.meshes\.length/);
 assert.match(main,/const streetArt=scene\.meshes\.slice\(streetArtFirst\)/);
 assert.match(main,/batchBayanihanStreet\(scene,streetArt\)/);
});
test('dynamic characters, water, church, signs, roads, and physical collisions are exempt',()=>{
 assert.match(src,/mesh\.parent\|\|mesh\.isDisposed\(\)/);
 assert.match(src,/mesh\.checkCollisions\|\|/);
 assert.match(src,/mesh\.skeleton\|\|mesh\.morphTargetManager\|\|mesh\.actionManager/);
 assert.match(src,/ocean\|sea\\b\|shore\|coast\|terrain\|ground\|bridge/);
 assert.match(src,/basilica\|church\|chapel/);
 assert.match(src,/mesh\.thinInstanceCount>0/);
 assert.match(src,/Math\.hypot\(center\.x,center\.z\)>119/);
});
test('distance LOD scans only after walking 3 meters and integrates into render loop',()=>{
 assert.match(src,/Math\.hypot\(x-lastX,z-lastZ\)<3/);
 assert.match(src,/item\.mesh\.setEnabled\(show\)/);
 assert.match(src,/mobileSceneryHidden:hidden/);
 assert.match(main,/sceneryLod\?\.update\(player\.position\.x,player\.position\.z\)/);
 assert.match(main,/\+' details hidden'/);
});
