import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const src=readFileSync(new URL('../src/bayanihan-art.ts',import.meta.url),'utf8');
test('painted coastal layers use one static mesh and bridge-safe heights',()=>{
 assert.match(src,/const steps=128, rings=18/);
 assert.match(src,/bridgeShoreHeight\(x,z,coastHeight,ISLANDS\)/);
 assert.match(src,/new Mesh\('sculpted island shoreline'/);
 assert.match(src,/coast.freezeWorldMatrix\(\)/);
 assert.match(src,/Color3.Lerp\(grassLight,sand/);
});
test('ocean watercolor uses a small procedural texture rather than geometry waves',()=>{
 assert.match(src,/new DynamicTexture\('ocean watercolor texture',\{width:512,height:512\}/);
 assert.match(src,/seaTexture.uScale=20/);
 assert.match(src,/ocean.freezeWorldMatrix\(\)/);
});
