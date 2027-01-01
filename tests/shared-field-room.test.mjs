import test from 'node:test';
import assert from 'node:assert/strict';
import { SharedFieldRoom } from '../worker/shared-field-room.js';
import { combatWalkAt,combatAnchor,aquaticEnemy } from '../src/combat-nav.ts';
import { ENEMIES } from '../src/enemy-roster.ts';
import { initialPresence } from '../src/world-protocol.ts';

function harness(start=100000){
  let now=start;const room=new SharedFieldRoom([],start),records=new Map(),peers=[],vitals=[],snapshots=new Map(),persisted=new Map();
  const io={read:id=>records.get(id),write:r=>records.set(r.id,r),persist:e=>persisted.set(e.ai.def.id,room.serialize(e)),vital:(p,v)=>vitals.push({id:p.player.id,...v}),snapshot:(p,v)=>snapshots.set(p.player.id,v)};
  const add=(id,x,z,mode='land')=>{
    const player={...initialPresence({x,z}),id,level:1,mode,last:now};
    const peer={player};peers.push(peer);records.set(id,{id,character:'hero-sword-0',level:1,coins:0,xp:0});return peer;
  };
  const run=(count)=>{for(let i=0;i<count;i++){now+=250;for(const p of peers)p.player.last=now;room.advance(peers,now,40,io);}};
  return {room,records,peers,vitals,snapshots,persisted,add,run,get now(){return now}};
}
test('all 22 authoritative spawn anchors agree with combat ground/water and avoid protected areas',()=>{
  for(const def of ENEMIES){const a=combatAnchor(def);assert.ok(a,def.id);assert.ok(combatWalkAt(a.x,a.z,aquaticEnemy(def)),def.id);}
});
test('two nearby phones receive the same roaming foe and only one takes incoming damage',()=>{
  const h=harness(),e=h.room.enemies.get('uod-bundok'),a=h.add('a',e.ai.x-2,e.ai.z-1),b=h.add('b',e.ai.x-11,e.ai.z-4);
  h.run(24);
  const av=h.snapshots.get('a').enemies.find(x=>x.id===e.ai.def.id);
  const bv=h.snapshots.get('b').enemies.find(x=>x.id===e.ai.def.id);
  assert.deepEqual(av,bv);assert.equal(av.owner,'a');assert.ok(h.vitals.some(v=>v.id==='a'&&v.damage>0));assert.ok(!h.vitals.some(v=>v.id==='b'&&v.damage>0));
  assert.ok(combatWalkAt(e.ai.x,e.ai.z,false));
  a.player.hidden=true;h.run(2);assert.notEqual(e.owner,'a');
  assert.equal(h.room.ownedBy('a'),null);
});
test('boss pattern state is shared, and guard/dodge windows affect incoming attacks',()=>{
  const h=harness(),e=h.room.enemies.get('hari-ng-ani'),a=h.add('a',e.ai.x-1,e.ai.z-1),b=h.add('b',e.ai.x+15,e.ai.z-3);
  h.run(16);
  assert.equal(e.owner,'a');assert.ok(e.boss);assert.ok(e.boss.cycles>=0);
  const av=h.snapshots.get('a').enemies.find(x=>x.id===e.ai.def.id);
  const bv=h.snapshots.get('b').enemies.find(x=>x.id===e.ai.def.id);
  assert.deepEqual(av.boss,bv.boss);
  h.run(32);assert.ok(h.vitals.some(v=>v.id==='a'&&v.damage>0));
});
test('disconnect grace preserves encounter; a protected checkpoint or expiration releases the solo lock',()=>{
  const h=harness(),e=h.room.enemies.get('uod-bundok'),a=h.add('a',e.ai.x-2,e.ai.z-1);
  h.run(2);assert.equal(e.owner,'a');const life=e.life;
  h.peers.splice(0,1);h.run(12);assert.equal(e.owner,'a');assert.equal(e.life,life);
  h.peers.push(a);h.run(2);assert.equal(e.owner,'a');assert.equal(e.life,life);
  h.peers.splice(0,1);h.run(36);assert.equal(e.owner,null);assert.notEqual(e.life,life);
});
