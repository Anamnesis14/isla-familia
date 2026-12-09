import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
const src=readFileSync(new URL('../src/graphics-pass.ts',import.meta.url),'utf8');
const main=readFileSync(new URL('../src/main.ts',import.meta.url),'utf8');
test('world art pass uses deterministic procedural painted textures',()=>{
 for(const part of ['painted meadow','sandstone paving','warm road cobblestones','soft cream plaster','terracotta roof tiles','dappled leafy canopy','warm bamboo grain'])assert.ok(src.includes(part),part);
 assert.match(src,/DynamicTexture/);assert.match(src,/rand\(8317\)/);assert.match(src,/paintedMeshes/);
});
test('painted pass is applied after building original world geometry',()=>{
 assert.ok(main.indexOf('createWorldPolish(scene);')<main.indexOf('improveWorldGraphics(scene);'));
 assert.match(main,/import \{ improveWorldGraphics \}/);
});
