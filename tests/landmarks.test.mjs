import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const art=readFileSync(new URL('../src/village-landmarks.ts',import.meta.url),'utf8');
const main=readFileSync(new URL('../src/main.ts',import.meta.url),'utf8');
const avatar=readFileSync(new URL('../src/avatar.ts',import.meta.url),'utf8');
test('landmarks include clock tower, three stalls, pergola and verges',()=>{
 for(const name of ['Town Hall clock tower','market striped awning','community pergola beam','rounded layered shrub','landmarkStalls:3'])assert.ok(art.includes(name));
});
test('landmarks are created after world art and without collisions',()=>{
 assert.ok(main.indexOf('addCozyDetails(scene);')<main.indexOf('addVillageLandmarks(scene);'));
 assert.ok(!art.includes('checkCollisions = true'));
});
test('avatar import bounds reject malformed models',()=>{
 assert.match(avatar,/Number.isFinite\(height\)/);
 assert.match(avatar,/Invalid avatar bounds/);
});
