import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { destinationPattern } from '../src/destination-materials.ts';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');

test('theme treatments apply to visual surfaces but never signs or collision proxies',()=>{
  for(const [id,mesh,pattern] of [
    ['market','market HALAMANAN shop 0 back wall','capiz'],
    ['market','market fountain top water','ripple'],
    ['market','market PANDAYAN pitched roof panel','woven'],
    ['forest','forest enchanted nipa pavilion cream walls','moss'],
    ['festival','festival bamboo stage proscenium wall','carving'],
    ['festival','festival layered stage theater drapery','woven'],
    ['fighting','fighting arena sculpted sand platform','sand'],
    ['fighting','fighting family tournament embroidered hanging banner','woven'],
    ['farm','Farm freshwater pond','ripple']
  ])assert.equal(destinationPattern(id,mesh),pattern,mesh);
  for(const id of ['market','forest','festival','fighting','farm']){
    for(const name of ['player capsule','vendor','readable storefront name','entrance nameboard','solid training pavilion','passenger cabin','jeepney sign']){
      assert.equal(destinationPattern(id,name),undefined,name);
    }
  }
});
test('destination textures are mipmapped and cached per scene, without extra lights',()=>{
  const s=read('src/destination-materials.ts');
  assert.match(s,/WeakMap<Scene,Map<Pattern,DynamicTexture>>/);
  assert.match(s,/width:size,height:size\},scene,true,Texture.TRILINEAR_SAMPLINGMODE/);
  assert.match(s,/disk\.isPickable=false;disk\.checkCollisions=false/);
  assert.doesNotMatch(s,/new (PointLight|ShadowGenerator|MirrorTexture|ReflectionProbe)/);
});
test('Farm retains opaque tree silhouettes and reduces redundant cutout layers',()=>{
  const s=read('src/island-gardens.ts');
  assert.match(s,/small\?33:id==='farm'\?92:176/);
  assert.match(read('src/farm-island.ts'),/Farm fruit tree crown/);
  assert.match(read('src/farm-island.ts'),/merged\.freezeWorldMatrix\(\)/);
  assert.match(read('src/village-surface-finishes.ts'),/for\(const paint of farmWood\)\{paint\.diffuseTexture=finish\(scene,'wood'\)/);
});
test('Festival shared-path top is distinct from avenue, queue, and ride aprons',()=>{
  const s=read('src/outer-islands.ts');
  assert.match(s,/ride accessible paved connector',3\.7,\.09,length\/tiles-\.015,\s*startX\+\(endX-startX\)\*t,\.21,startZ\+\(endZ-startZ\)\*t,\s*stone,heading/);
  const top=.21+.09/2;
  for(const other of [.08+.13/2,.16+.085/2,.17+.12/2,.14+.30/2]){
    assert.ok(Math.abs(top-other)>.02);
  }
  assert.match(read('src/island-surfaces.ts'),/ride accessible paved connector\/i\.test\(n\)/);
});
test('forest lake water preserves existing footprint, height and noninteractive swimming geometry',()=>{
  const s=read('src/destination-materials.ts');
  assert.match(s,/diameter:17\.2,height:\.2,tessellation:32/);
  assert.match(s,/disk\.position\.set\(x,\.292,z\);disk\.scaling\.z=13\.2\/17\.2/);
  assert.match(read('src/village-scenes.ts'),/enchantedLakeWater\(root,lake\.x,lake\.z\)/);
  assert.match(read('src/village-scenes.ts'),/for \(const p of stones\) c\.round/);
});
