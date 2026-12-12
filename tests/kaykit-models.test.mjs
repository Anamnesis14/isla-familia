import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,statSync} from 'node:fs';
const root=new URL('../public/models/kaykit-city/',import.meta.url);
const art=readFileSync(new URL('../src/bayanihan-art.ts',import.meta.url),'utf8');
const expected=['building_A','building_B','building_C','building_D','building_E','building_F','building_G','building_H'];
test('eight genuine bundled KayKit models have complete glTF resources',()=>{
 for(const name of expected){
  const model=JSON.parse(readFileSync(new URL(name+'.gltf',root),'utf8'));
  assert.equal(model.asset.version,'2.0');
  for(const buffer of model.buffers){assert.ok(statSync(new URL(buffer.uri,root)).size>=buffer.byteLength);}
  for(const image of model.images){assert.ok(statSync(new URL(image.uri,root)).size>0);}
  assert.ok(art.includes(name+'.gltf'));
 }
});
test('KayKit imports are local and do not block game startup',()=>{
 assert.match(art,/SceneLoader.ImportMeshAsync\('', '\/models\/kaykit-city\/'/);
 assert.match(art,/catch\(error\)/);
});
