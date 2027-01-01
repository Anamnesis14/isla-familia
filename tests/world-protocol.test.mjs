import test from 'node:test';
import assert from 'node:assert/strict';
import {initialPresence,movePresence,travelPresence,combatPresence,duelRange,worldPosition,MAX_PLAYERS,ORIGIN} from '../src/world-protocol.ts';
import {STOPS} from '../src/travel-routes.ts';

test('all seven villages, sea and landscape height are representable, interiors are not world coordinates',()=>{
  for(const s of STOPS)assert.equal(worldPosition(s.x,s.z),true);
  assert.equal(worldPosition(292,-292),true);
  assert.equal(worldPosition(999,0),false);
  assert.equal(worldPosition(NaN,0),false);
  assert.equal(worldPosition('21',0),false);
});
test('movement accepts legal strides outside Bayanihan, rejects jumps and invalid numbers',()=>{
  let p=initialPresence({x:0,z:179});
  let r=movePresence(p,{x:1,y:1.12,z:179,rot:3600,mode:'land'},1000);
  assert.equal(r.ok,true);p=r.state;assert.ok(p.discovered.includes('farm'));
  assert.equal(movePresence(p,{x:155,y:1,z:-101,rot:0,mode:'land'},1250).ok,false);
  assert.equal(movePresence(p,{x:2,y:1,z:179,rot:0,mode:'land'},1050).ok,false);
  assert.equal(movePresence(p,{x:2,y:Infinity,z:179,rot:0,mode:'land'},1250).ok,false);
});
test('server discovers stations and grants only named unlocked travel destinations',()=>{
  const p=initialPresence({x:0,z:179});
  assert.equal(travelPresence(p,'farm',1000).ok,false);
  const found=movePresence(p,{x:0,y:1.12,z:179,rot:0,mode:'land'},1000).state;
  const home=travelPresence(found,'bayanihan',4000);
  assert.equal(home.ok,true);assert.equal(home.state.x,13);
  assert.equal(travelPresence(home.state,'farm',4010).ok,false);
  const farm=travelPresence(home.state,'farm',6800);assert.equal(farm.ok,true);assert.equal(farm.state.z,179);
  assert.equal(travelPresence(farm.state,'unknown',10000).ok,false);
});
test('private interior hides presence and defeat recalls to a server-recorded safe point',()=>{
  const at=initialPresence({x:0,z:179});
  const hide=movePresence(at,{mode:'interior'},1000);
  assert.equal(hide.state.hidden,true);assert.equal(hide.state.z,179);
  assert.equal(combatPresence(hide.state),false);
  const recover=travelPresence(hide.state,null,5000,true);
  assert.equal(recover.ok,true);assert.equal(recover.state.z,179);
  assert.equal(recover.state.hidden,false);
});
test('30 independent movement states and discovery ledgers do not leak',()=>{
  const states=Array.from({length:MAX_PLAYERS},(_,i)=>initialPresence({x:i/10,z:179}));
  for(let tick=1;tick<=80;tick++)for(let i=0;i<states.length;i++){
    const old=states[i],r=movePresence(old,{x:old.x+.25,y:1.12,z:old.z,rot:0,mode:'land'},1000+tick*250);
    assert.equal(r.ok,true);states[i]=r.state;
  }
  assert.equal(states.length,30);assert.ok(states.every(p=>p.x>=20&&p.discovered.includes('farm')));
  assert.notEqual(states[0].discovered,states[1].discovered);
});
test('PvP rejects safe zones, separated villages, and transportation',()=>{
  const a=initialPresence({x:24,z:230}),b=initialPresence({x:25,z:230});
  assert.equal(duelRange(a,b),true);
  assert.equal(duelRange(a,initialPresence({x:0,z:179})),false);
  assert.equal(duelRange(a,{...b,mode:'boat'}),false);
  assert.equal(duelRange(initialPresence(ORIGIN),initialPresence(ORIGIN)),false);
});
