import test from 'node:test';
import assert from 'node:assert/strict';
import {fieldCombatHit} from '../worker/field-combat.js';
import {initialPresence} from '../src/world-protocol.ts';
const hero=()=>({id:'p',character:'hero-sword-0',level:1,xp:0,coins:0,currencies:{coins:0},achievements:[],friends:[],discovered:[]});
const place=initialPresence({x:37,z:230});
const hit=(id,extras={})=>({id,enemyId:'uod-bundok',action:'attack',x:38,z:230,...extras});
test('server calculates damage, ignores fabricated totals and persists enemy HP',()=>{
  const p=hero();const first=fieldCombatHit(p,place,hit('a',{damage:99999,coins:100000}),100000);
  assert.equal(first.ok,true);assert.ok(first.damage>0&&first.damage<40);assert.equal(p.coins,0);
  assert.equal(fieldCombatHit(p,place,hit('a'),102000).ok,false);
  assert.equal(fieldCombatHit(p,place,hit('b'),100001).ok,false);
  const second=fieldCombatHit(p,place,hit('c'),102100);
  assert.equal(second.ok,true);assert.equal(second.hp,first.hp-second.damage);
});
test('only server-confirmed zero HP pays once and respawn survives reconnection',()=>{
  const p=hero();let result,at=100000;
  for(let i=0;i<30;i++){result=fieldCombatHit(p,place,hit('hit'+i),at);at+=2200;if(result.ok&&result.hp===0)break;}
  assert.equal(result.hp,0);assert.ok(p.xp>0&&p.coins>0);const coins=p.coins;
  const reconnect=JSON.parse(JSON.stringify(p));
  assert.equal(fieldCombatHit(reconnect,place,hit('again'),at).ok,false);assert.equal(reconnect.coins,coins);
});
test('rejects distant, protected, wrong-medium, invalid companion and daylight encounters',()=>{
  const p=hero();
  assert.equal(fieldCombatHit(p,initialPresence({x:0,z:179}),hit('protected'),100000).ok,false);
  assert.equal(fieldCombatHit(p,initialPresence({x:100,z:-245}),hit('far'),100000).ok,false);
  assert.equal(fieldCombatHit(p,{...place,mode:'boat'},hit('boat'),100000).ok,false);
  assert.equal(fieldCombatHit(p,place,hit('pet',{action:'companion',petId:'fake',petX:38,petZ:230}),100000).ok,false);
  assert.equal(fieldCombatHit(p,initialPresence({x:-85,z:70}),hit('night',{enemyId:'anino-kalsada',x:-86,z:70}),600000).ok,false);
});
