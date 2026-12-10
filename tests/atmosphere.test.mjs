import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const code=readFileSync(new URL('../src/island-atmosphere.ts',import.meta.url),'utf8');
const main=readFileSync(new URL('../src/main.ts',import.meta.url),'utf8');
test('festival arch and garden flowers are present',()=>{
 for(const name of ['island welcome arch crossbar','island welcome festival pennant','family flower planter','plaza lantern globe'])assert.ok(code.includes(name));
});
test('atmosphere added after landmarks and is non-interactive',()=>{
 assert.ok(main.indexOf('addVillageLandmarks(scene);')<main.indexOf('addIslandAtmosphere(scene);'));
 assert.ok(!code.includes('checkCollisions = true'));
});
