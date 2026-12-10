import test from 'node:test';import assert from 'node:assert/strict';import{readFileSync}from'node:fs';
const code=readFileSync(new URL('../src/cozy-details.ts',import.meta.url),'utf8');
const main=readFileSync(new URL('../src/main.ts',import.meta.url),'utf8');
test('cozy pass includes fountain and flowers without duplicate facades',()=>{for(const name of ['fountain decorative ripple','flowering hedge','cozyBuildings'])assert.ok(code.includes(name));assert.ok(!code.includes("makeBox(name+' porch canopy'"));});
test('Bayanihan uses its own fountain and planters without old duplicate scenery',()=>{assert.match(readFileSync(new URL('../src/bayanihan-landscape.ts',import.meta.url),'utf8'),/fountain lower bowl/);assert.match(main,/planter blossom/);assert.doesNotMatch(main,/addCozyDetails\(scene\)|createWorldPolish\(scene\)/);});

