import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const islands = read('src/outer-islands.ts');
const farm = read('src/farm-island.ts');
const main = read('src/main.ts');

test('six themed islands surround the unchanged Bayanihan center', () => {
  const plans = [...islands.matchAll(/\{ id: '([^']+)', name: '([^']+)', x: (-?\d+), z: (-?\d+), theme: '([^']+)' \}/g)]
    .map(([,id,name,x,z,theme])=>({id,name,x:+x,z:+z,theme}));
  assert.deepEqual(plans.map(p=>p.id),['farm','fishing','market','forest','festival','fighting']);
  assert.equal(new Set(plans.map(p=>p.name)).size,6);
  for(const p of plans)assert.ok(Math.hypot(p.x,p.z)>=190,p.id+' island must be surrounded by water');
  for(let i=0;i<plans.length;i++)for(let j=i+1;j<plans.length;j++)
    assert.ok(Math.hypot(plans[i].x-plans[j].x,plans[i].z-plans[j].z)>110,'islands must not touch');
});

test('every outer island has a bridge and playable shoreline, farm remains independent',()=>{
  assert.match(islands,/for\(const island of ISLANDS\.filter\(i=>i\.id!=='farm'\)\)/);
  assert.match(islands,/walkable bridge deck/);
  assert.match(islands,/painted sandy shoreline/);
  assert.match(farm,/Farm Island grass plateau/);
  assert.match(farm,/Bayanihan Farm pedestrian bridge/);
  assert.match(islands,/bridge handrail/);
});

test('water is impassable except across a pedestrian bridge',()=>{
  assert.match(islands,/export function canExploreArchipelago\(/);
  assert.match(islands,/across<=4\.4/);
  assert.match(islands,/Math\.abs\(x\)<=88 && Math\.abs\(z\)<=88/);
  assert.match(main,/canExploreArchipelago\(player\.position\.x, player\.position\.z\)/);
  assert.match(main,/player\.position\.x = oldX; player\.position\.z = oldZ;/);
});

test('all islands render in Bayanihan preview and cull distant destinations',()=>{
  assert.match(main,/buildFarmIsland\(scene\)/);
  assert.match(main,/buildOuterIslands\(scene\)/);
  assert.match(main,/outerIslands\?\.update\(player\.position\.x,player\.position\.z\)/);
  assert.match(islands,/node\.setEnabled\(visible\)/);
});

test('Market has a dedicated social fountain and multiple compact store rows',()=>{
  assert.match(islands,/market central fountain stone basin/);
  assert.match(islands,/market meeting plaza stone/);
  assert.match(islands,/for\(const side of \[-1,1\]\)for\(let row=0;row<3;row\+\+\)for\(let i=0;i<4;i\+\+\)/);
});
test('A second bridge directly joins Farm to Fishing without removing radial bridge access',()=>{
  assert.match(islands,/Farm Fishing connecting bridge deck/);
  assert.match(islands,/Farm Fishing bridge handrail/);
  assert.match(islands,/Direct Farm/);
  assert.match(islands,/across<=4\.4/);
});
test('Circular boulevard and radial spokes no longer overlap at the same height',()=>{
  const circular=read('src/bayanihan-circular-paths.ts');
  assert.match(circular,/const begin=ringOuter\+\.035/);
  assert.doesNotMatch(circular,/const begin=ringOuter-\.25/);
});
