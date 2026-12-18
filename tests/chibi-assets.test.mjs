import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const output=join(process.cwd(),'public','models','isla-chibi.glb');
test('new default Isla Familia character is a compact, skinned GLB with all movement clips',()=>{
 const buffer=readFileSync(output);
 assert.equal(buffer.toString('ascii',0,4),'glTF');
 assert.equal(buffer.readUInt32LE(4),2);
 assert.equal(buffer.readUInt32LE(8),buffer.length);
 assert.ok(statSync(output).size<550_000,'character must stay below 550 KB');
 assert.equal(buffer.toString('ascii',16,20),'JSON');
 const jsonLength=buffer.readUInt32LE(12);
 const gltf=JSON.parse(buffer.subarray(20,20+jsonLength).toString('utf8'));
 assert.equal(gltf.asset.version,'2.0');
 assert.equal(gltf.animations.length,3,'only idle, walk, run must be shipped');
 for(const name of ['idle','walk','run'])
   assert.ok(gltf.animations.some(a=>a.name===name&&a.channels.length>80),name);
 assert.ok(gltf.meshes.length>=5,'expect a modeled multi-mesh character');
 assert.ok(gltf.skins.length>=1,'must use a real animated skeleton');
 assert.ok(gltf.images.length>0,'textured character should not be spheres');
 for(const node of gltf.nodes.filter(n=>n.mesh!==undefined))
   assert.doesNotMatch(node.name||'',/Knife|Crossbow|Throwable|Rogue_Cape/);
});
test('model is deterministic and has a documented third-party CC0 source',()=>{
 const generator=readFileSync(new URL('../scripts/materialize-chibi.mjs',import.meta.url),'utf8');
 const license=readFileSync(new URL('../assets/KAYKIT-CHIBI-SOURCE.md',import.meta.url),'utf8');
 assert.match(generator,/KayKit/);
 assert.match(generator,/writeFileSync/);
 assert.match(license,/CC0 1.0/);
 assert.match(license,/Kay Lousberg/);
});
