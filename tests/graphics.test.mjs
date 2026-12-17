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

test('world defaults to bright, softly lit daytime across all seven villages',()=>{
 const atmosphere=readFileSync(new URL('../src/island-atmosphere.ts',import.meta.url),'utf8');
 const coast=readFileSync(new URL('../src/bayanihan-art.ts',import.meta.url),'utf8');
 const hemispheric=Number(main.match(/daylight\.intensity\s*=\s*([\d.]+)/)?.[1]);
 const directional=Number(main.match(/sun\.intensity\s*=\s*([\d.]+)/)?.[1]);
 const exposure=Number(main.match(/scene\.imageProcessingConfiguration\.exposure\s*=\s*([\d.]+)/)?.[1]);
 assert.ok(hemispheric>=1.1&&hemispheric<1.6,'shaded buildings need adequate ambient daylight');
 assert.ok(directional>=1&&directional<1.5,'main sunlight must remain vivid but not overexposed');
 assert.ok(exposure>=1.1&&exposure<=1.3,'daylight exposure should lift the full scene');
 assert.match(main,/daylight\.groundColor = new Color3\(\.79,\.82,\.76\)/);
 assert.match(atmosphere,/Isla Familia painted clear midday sky/);
 assert.match(atmosphere,/#fff0d9/);
 assert.match(atmosphere,/#d1edf7/);
 assert.match(coast,/scene\.fogColor=new Color3\(\.81,\.91,\.94\)/);
 assert.doesNotMatch(atmosphere,/painted dusk-to-blue sky/);
 assert.doesNotMatch(main,/DefaultRenderingPipeline|GlowLayer|BloomEffect/);
});
