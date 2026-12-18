import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
const src=readFileSync(new URL('../src/graphics-pass.ts',import.meta.url),'utf8');
const main=readFileSync(new URL('../src/main.ts',import.meta.url),'utf8');
test('world art pass uses deterministic procedural painted textures',()=>{
 for(const part of ['painted meadow','sandstone paving','warm road cobblestones','soft cream plaster','terracotta roof tiles','dappled leafy canopy','warm bamboo grain'])assert.ok(src.includes(part),part);
 assert.match(src,/DynamicTexture/);assert.match(src,/rand\(8317\)/);assert.match(src,/paintedMeshes/);
});
test('painted pass is applied after building original world geometry',()=>{
 assert.ok(main.indexOf('pitchedRoof(\'store\'')<main.indexOf('improveWorldGraphics(scene);'));
 assert.match(main,/import \{ improveWorldGraphics \}/);
});

test('world defaults to balanced, softly lit daytime across all seven villages',()=>{
 const atmosphere=readFileSync(new URL('../src/island-atmosphere.ts',import.meta.url),'utf8');
 const coast=readFileSync(new URL('../src/bayanihan-art.ts',import.meta.url),'utf8');
 const hemispheric=Number(main.match(/daylight\.intensity\s*=\s*([\d.]+)/)?.[1]);
 const directional=Number(main.match(/sun\.intensity\s*=\s*([\d.]+)/)?.[1]);
 const exposure=Number(main.match(/scene\.imageProcessingConfiguration\.exposure\s*=\s*([\d.]+)/)?.[1]);
 assert.ok(hemispheric>=0.85&&hemispheric<=1.1,'shaded buildings need adequate ambient daylight');
 assert.ok(directional>=0.8&&directional<=1.1,'main sunlight must remain vivid but not overexposed');
 assert.ok(exposure>=0.9&&exposure<=1.05,'daylight exposure should preserve bright surface details');
 assert.match(main,/daylight\.groundColor = new Color3\(\.79,\.82,\.76\)/);
 assert.match(atmosphere,/Isla Familia painted clear midday sky/);
 assert.match(atmosphere,/#dfd9c8/);
 assert.match(atmosphere,/#a9cbdc/);
 assert.match(coast,/scene\.fogColor=new Color3\(\.81,\.91,\.94\)/);
 assert.doesNotMatch(atmosphere,/painted dusk-to-blue sky/);
 assert.doesNotMatch(main,/DefaultRenderingPipeline|GlowLayer|BloomEffect/);
});

test('graphics pass keeps authored colorful building palettes',()=>{
 assert.match(src,/mesh\.material\?\.name==='cream walls'/);
 assert.match(src,/mesh\.material\?\.name==='terracotta roofs'/);
 assert.doesNotMatch(src,/name\.endsWith\(' walls'\) && !name\.startsWith/);
});
test('Bayanihan storefront and station have detailed three-dimensional dressing',()=>{
 for(const name of ['sari-sari hanging lantern','sari-sari outdoor display shelf','sari-sari planter pot','store raised ridge cap','jeepney stop exposed rafter','jeepney shelter raised roof crest'])
  assert.ok(main.includes(name),name);
});
test('basilica retains distinct marble and walnut grain materials',()=>{
 for(const name of ['basilica warm veined marble','basilica carved walnut grain'])
  assert.ok(src.includes(name),name);
});
test('landscape crown details stay in the merged geometry batches',()=>{
 const landscape=readFileSync(new URL('../src/bayanihan-landscape.ts',import.meta.url),'utf8');
 assert.match(landscape,/Offset miniature crown clusters/);
 assert.match(landscape,/Mesh\.MergeMeshes\(meshes,true,true\)/);
});

test('outer villages preserve original landmarks while layering vegetation',()=>{
 const outer=readFileSync(new URL('../src/outer-islands.ts',import.meta.url),'utf8');
 for(const landmark of ['moonflower balete wide trunk','festival raised bamboo performance stage','market fountain carved basin','fishing lighthouse tapered stone tower','fighting arena sculpted sand platform'])
  assert.ok(outer.includes(landmark),landmark);
 assert.match(outer,/forest layered leafy crown/);
 assert.match(outer,/forest floor moonflower cluster/);
});
test('Farm graphics keep barn, cottage and orchard locations',()=>{
 const farm=readFileSync(new URL('../src/farm-island.ts',import.meta.url),'utf8');
 for(const landmark of ['Farm red barn','Farm cottage','Farm windmill tower','Farm orchard layered canopy','Farm barn roof fascia','Farm cottage painted eave'])
  assert.ok(farm.includes(landmark),landmark);
});
