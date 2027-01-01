import test from 'node:test';
import assert from 'node:assert/strict';
import {worldCycle, worldCycleAtHour, NIGHT_SITES, nightDisposition, nightTerritory, nightEncounterAllowed} from '../src/night-world.ts';
import {STOPS} from '../src/travel-routes.ts';
const ms=m=>m*60000;
test('40 minute shared cycle has exactly five minutes sunrise, twenty day, five sunset and ten night',()=>{
  for(const [minute,phase] of [[0,'sunrise'],[4.99,'sunrise'],[5,'day'],[24.99,'day'],[25,'sunset'],[29.99,'sunset'],[30,'night'],[39.99,'night'],[40,'sunrise']]){
    const state=worldCycle(ms(minute));assert.equal(state.phase,phase);assert.equal(state.hostile,phase==='night');
  }
  assert.equal(worldCycle(ms(12)).day,1);
  assert.equal(worldCycle(ms(35)).day,0);
  assert.equal(worldCycle(ms(40+35)).hour,worldCycle(ms(35)).hour);
  assert.equal(worldCycleAtHour(12).phase,'day');
  assert.equal(worldCycleAtHour(22).phase,'night');
  assert.equal(worldCycleAtHour(6).phase,'sunrise');
});
test('lighting transitions continuously without a dawn or dusk flash',()=>{
 for(const t of [0,5,25,30,40]){
  assert.ok(Math.abs(worldCycle(ms(t)-1).day-worldCycle(ms(t)+1).day)<.002);
 }
 assert.equal(worldCycleAtHour(0).hostile,true);
 assert.equal(worldCycleAtHour(18).hostile,false);
});
test('night sites are outside protected arrival stations and never in Bayanihan',()=>{
 for(const site of NIGHT_SITES){
  assert.notEqual(site.village,'bayanihan');
  assert.ok(nightTerritory(site,site));
  assert.ok(Math.hypot(site.x,site.z)>125);
  for(const stop of STOPS)assert.equal(nightTerritory(site,stop),false);
 }
 assert.deepEqual([...new Set(NIGHT_SITES.map(s=>s.village))].sort(),['farm','fighting','forest']);
});
const site=NIGHT_SITES[0],foe={x:site.x,z:site.z},near={x:site.x+2,z:site.z};
const context={night:true,allowed:true,hasPartner:true,heroHp:100,clear:true,grounded:true,grace:0};
test('night enemies hide by day and only engage a nearby eligible explorer',()=>{
 assert.equal(nightDisposition(site,foe,near,context),'engage');
 assert.equal(nightDisposition(site,foe,{x:site.x+5,z:site.z},context),'approach');
 assert.equal(nightDisposition(site,foe,near,{...context,night:false}),'hidden');
 for(const change of [{allowed:false},{hasPartner:false},{heroHp:0},{clear:false},{grounded:false},{grace:10}])
   assert.equal(nightDisposition(site,foe,near,{...context,...change}),'patrol');
 assert.equal(nightDisposition(site,foe,{x:site.x+40,z:site.z},context),'hidden');
});
test('all night pursuits stop outside their territory, on dawn, or when entering a protected activity',()=>{
 assert.equal(nightEncounterAllowed(site,near,context),true);
 assert.equal(nightEncounterAllowed(site,{x:site.x+13,z:site.z},context),false);
 for(const change of [{night:false},{allowed:false},{hasPartner:false},{heroHp:0},{grounded:false}])
   assert.equal(nightEncounterAllowed(site,near,{...context,...change}),false);
});
