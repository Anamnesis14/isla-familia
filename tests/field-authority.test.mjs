import test from 'node:test';
import assert from 'node:assert/strict';
import { SharedFieldRoom } from '../worker/shared-field-room.js';
import { fieldCombatHit, applyFieldDamage, fieldDefense, fieldHp } from '../worker/field-combat.js';
import { initialPresence } from '../src/world-protocol.ts';

const hero=(id='p')=>({id,character:'hero-sword-0',level:1,xp:0,coins:0,currencies:{coins:0},achievements:[],friends:[],discovered:[]});
const setup=()=>{
  const room=new SharedFieldRoom([],100000),e=room.enemies.get('uod-bundok');
  const p=hero(),place={...initialPresence({x:e.ai.x-1,z:e.ai.z}),id:p.id,level:1};
  return {room,e,p,place};
};
const hit=(id,e,extras={})=>({id,enemyId:e.ai.def.id,life:e.life,action:'attack',x:999,z:999,...extras});
test('room computes damage from its own target position, ignores fabricated totals and persists shared HP',()=>{
  const {room,e,p,place}=setup();
  const first=room.hit(p,place,hit('a',e,{damage:99999,coins:100000}),100000,40);
  assert.equal(first.ok,true);assert.ok(first.damage>0&&first.damage<40);assert.equal(p.coins,0);
  assert.equal(room.hit(p,place,hit('a',e),102000,40).ok,false);
  assert.equal(room.hit(p,place,hit('b',e),100001,40).ok,false);
  const second=room.hit(p,place,hit('c',e),102100,40);
  assert.equal(second.ok,true);assert.equal(second.hp,first.hp-second.damage);assert.equal(e.ai.hp,second.hp);
});
test('only server-confirmed zero HP pays once; another player and restarted room see the same dead enemy',()=>{
  const {room,e,p,place}=setup();let result,at=100000;
  for(let i=0;i<30;i++){result=room.hit(p,place,hit('hit'+i,e),at,40);at+=1000;if(result.ok&&result.hp===0)break;}
  assert.equal(result.hp,0);assert.ok(p.xp>0&&p.coins>0);const coins=p.coins;
  const restored=new SharedFieldRoom([{id:e.ai.def.id,data:room.serialize(e)}],at);
  const dead=restored.enemies.get(e.ai.def.id);
  assert.equal(restored.hit(p,place,hit('again',dead),at,40).ok,false);
  const b=hero('b');
  assert.equal(restored.hit(b,{...place,id:'b'},hit('steal',dead),at,40).ok,false);
  assert.equal(p.coins,coins);assert.equal(b.coins,0);
});
test('rejects distant, protected, wrong-medium, stale-life, invalid companion and daylight encounters',()=>{
  const {room,e,p,place}=setup();
  const h=hit('protected',e);
  assert.equal(room.hit(p,{...initialPresence({x:0,z:179}),id:p.id},h,100000,40).ok,false);
  assert.equal(room.hit(p,{...initialPresence({x:100,z:-245}),id:p.id},h,100000,40).ok,false);
  assert.equal(room.hit(p,{...place,mode:'boat'},h,100000,40).ok,false);
  assert.equal(room.hit(p,place,hit('stale',e,{life:e.life-1}),100000,40).ok,false);
  assert.equal(room.hit(p,place,hit('pet',e,{action:'companion',petId:'fake',petX:e.ai.x,petZ:e.ai.z}),100000,40).ok,false);
  const night=room.enemies.get('anino-kalsada');
  assert.equal(room.hit(p,{...initialPresence({x:night.ai.x+1,z:night.ai.z}),id:p.id},hit('night',night),600000,40).ok,false);
});
test('first explorer owns a solo encounter, other nearby explorers cannot hit or claim its reward',()=>{
  const {room,e,p,place}=setup();
  assert.equal(room.hit(p,place,hit('first',e),100000,40).ok,true);
  const b=hero('b');const hp=e.ai.hp;
  const denied=room.hit(b,{...place,id:'b'},hit('steal',e),101000,40);
  assert.equal(denied.ok,false);assert.match(denied.error,/solo encounter/);assert.equal(e.ai.hp,hp);assert.equal(b.coins,0);
});
test('guard, dodge and defeat are validated by server resources and cannot be injected by profile HP',()=>{
  const {room,e,p,place}=setup();room.hit(p,place,hit('engage',e),100000,40);
  p.health=100;
  assert.equal(fieldDefense(p,place,{id:'g',action:'guard'},100100,e).ok,true);
  const guarded=applyFieldDamage(p,place,e,20,100400);assert.ok(guarded.damage>0&&guarded.damage<8);
  assert.equal(fieldDefense(p,place,{id:'g',action:'guard'},100500,e).ok,false);
  assert.equal(fieldDefense(p,place,{id:'d',action:'dodge'},102000,e).ok,true);
  const dodged=applyFieldDamage(p,place,e,20,102100);assert.equal(dodged.damage,0);
  assert.equal(fieldDefense(p,place,{id:'d2',action:'dodge'},102200,e).ok,false);
  let out;
  for(let i=0;i<10;i++){out=applyFieldDamage(p,place,e,40,104000+i*3000);if(out.defeated)break;}
  assert.equal(out.defeated,true);assert.equal(fieldHp(p),40);assert.equal(p.health,100);assert.equal(p.coins,0);
});
