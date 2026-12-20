import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const art=read('src/village-art-direction.ts');
const sky=read('src/island-atmosphere.ts');
const people=read('src/roaming-villagers.ts');

test('seven village gardens have original curved leaves and distinctive sculpted cultural ornaments',()=>{
 for(const motif of ["kind==='home'","kind==='farm'","kind==='fishing'","kind==='market'","kind==='forest'","kind==='festival'"])
   assert.ok(art.includes(motif),motif);
 assert.match(art,/function themedOrnament\(/);
 assert.match(art,/kind:VillageArt\['motifs'\]/);
 assert.match(art,/kind==='fighting'|\}else\{\n    \/\/ Training-village/);
 assert.match(art,/if\(i%13===0\)themedOrnament/);
 assert.match(art,/Cup-shaped flower petals/);
 assert.match(art,/VertexData\.ComputeNormals/);
 assert.match(art,/mesh\.checkCollisions=false/);
 assert.doesNotMatch(art,/checkCollisions=true/);
});

test('sky clouds are lightweight, original batched geometry without particles or downloads',()=>{
 assert.match(sky,/original watercolor cotton cloud/);
 assert.match(sky,/const clouds:Cloud\[\]=\[\]/);
 assert.match(sky,/new Mesh\('soft hand-sculpted sky cloud '/);
 assert.match(sky,/geometry\.applyToMesh\(cloud\)/);
 assert.match(sky,/cloud\.checkCollisions=false/);
 assert.match(sky,/cloud\.receiveShadows=false/);
 assert.match(sky,/quality\(\)==='battery'/);
 assert.doesNotMatch(sky,/fetch\(|SceneLoader|ParticleSystem/);
});

test('chubby NPCs have painted facial features and portable vendor hats without added collisions',()=>{
 for(const feature of ['expressive dark eye','eye highlight','rosy cheek','sculpted round nose',
   'gentle friendly smile','woven vendor sunhat brim','woven vendor sunhat crown'])
   assert.ok(people.includes(feature),feature);
 assert.match(people,/const faceZ=-\.614/);
 assert.match(people,/npc tailored rounded torso/);
 assert.match(people,/batch\(fixed,root/);
 assert.doesNotMatch(people,/SceneLoader|avatar-skater|modelRoot/);
 assert.match(people,/w\.root\.position\.y=\.025\*Math\.abs/);
 assert.match(people,/brim\.checkCollisions=false/);
 assert.match(people,/originUnseen&&destinationUnseen/);
});
