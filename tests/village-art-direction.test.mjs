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
