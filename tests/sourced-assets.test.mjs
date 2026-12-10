import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
const names=[
  "kenney-home-a.glb",
  "kenney-home-b.glb",
  "kenney-home-c.glb",
  "kenney-home-d.glb",
  "kenney-home-e.glb",
  "kenney-home-f.glb",
  "quaternius-commontree-1.glb",
  "quaternius-commontree-3.glb",
  "quaternius-birchtree-2.glb",
  "quaternius-palmtree-2.glb",
  "quaternius-bush-1.glb",
  "quaternius-bushberries-1.glb",
  "quaternius-flowers.glb",
  "quaternius-grass.glb",
  "quaternius-rock-moss-2.glb"
];
test('sourced CC0 asset provenance is documented',()=>{
  const manifest=readFileSync(new URL('../ASSET_PROVENANCE.md',import.meta.url),'utf8');
  assert.match(manifest,/Kenney/);assert.match(manifest,/Quaternius/);
  assert.match(manifest,/CC0 1.0/);
});
for(const name of names){
 test('authentic local GLB: '+name,()=>{
  const f=new URL('../public/models/sourced/'+name,import.meta.url);
  const b=readFileSync(f);
  assert.equal(b.toString('ascii',0,4),'glTF');
  assert.equal(b.readUInt32LE(4),2);
  assert.equal(b.readUInt32LE(8),b.length);
  assert.equal(b.toString('ascii',16,20),'JSON');
  const json=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)).toString('utf8'));
  assert.equal(json.asset.version,'2.0');
  assert.ok(json.meshes?.length>0,'sourced asset must contain model geometry');
  assert.ok(statSync(f).size<350_000,'asset must remain phone-friendly');
 });
}
test('sourced 3D models total less than 1.6MB for initial landscape',()=>{
  const bytes=names.reduce((sum,name)=>sum+statSync(new URL('../public/models/sourced/'+name,import.meta.url)).size,0);
  assert.ok(bytes<1_600_000,'budget exceeded: '+bytes);
});
