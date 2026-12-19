import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const file=readFileSync(new URL('../src/outer-islands.ts',import.meta.url),'utf8');

test('outer village major structures have cheap, correctly culled physical proxies',()=>{
 assert.match(file,/const obstacle=\(name:string,w:number,h:number,d:number/);
 assert.match(file,/mesh\.parent=group;mesh\.isPickable=false/);
 assert.match(file,/mesh\.isVisible=false;mesh\.checkCollisions=true/);
 assert.match(file,/child\.checkCollisions \|\| child\.skeleton/);
 for(const name of [
  'fishing hut main solid shell','enchanted nipa pavilion solid house',
  'festival stage rear wall','fighting dojo solid training pavilion'
 ])assert.ok(file.includes(name),name);
 assert.match(file,/obstacle\('market '\+shop\+' rear barrier'/);
 assert.match(file,/obstacle\('market '\+shop\+' customer counter'/);
});
test('market counter collision follows shop rotation and keeps plaza aisle open',()=>{
 assert.match(file,/const rearBarrier=at\(0,-2\.6\)/);
 assert.match(file,/const counterBarrier=at\(0,1\.3\)/);
 assert.match(file,/counterBarrier\.x,\.92,counterBarrier\.z,faceAngle/);
 assert.match(file,/rearBarrier\.x,1\.83,rearBarrier\.z,faceAngle/);
 assert.match(file,/stall\.checkCollisions=false/);
});
