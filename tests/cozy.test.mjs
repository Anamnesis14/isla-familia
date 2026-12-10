import test from 'node:test';import assert from 'node:assert/strict';import{readFileSync}from'node:fs';
const code=readFileSync(new URL('../src/cozy-details.ts',import.meta.url),'utf8');
const main=readFileSync(new URL('../src/main.ts',import.meta.url),'utf8');
test('cozy pass includes fountain and flowers without duplicate facades',()=>{for(const name of ['fountain decorative ripple','flowering hedge','cozyBuildings'])assert.ok(code.includes(name));assert.ok(!code.includes("makeBox(name+' porch canopy'"));});
test('cozy art applied after world and texture setup',()=>{assert.ok(main.indexOf('createWorldPolish(scene);')<main.indexOf('improveWorldGraphics(scene);'));assert.ok(main.indexOf('improveWorldGraphics(scene);')<main.indexOf('addCozyDetails(scene);'));});
