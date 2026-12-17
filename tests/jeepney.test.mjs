import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {
  STOPS, VILLAGE_CENTERS, STORAGE_KEY, safeUnlocks, discoverStops,
  canTravel, closestStop, routePosition, toMapPoint, toMiniPoint,
  TRAVEL_DURATION_MS
} from '../src/travel-routes.ts';

test('seven unique village stops lie inside the playable archipelago',async()=>{
  // The playable island source imports Babylon with extensionless paths that
  // Node's standalone test runner cannot resolve; inspect its actual centers.
  const islandsSource=readFileSync(new URL('../src/outer-islands.ts',import.meta.url),'utf8');
  const ISLANDS=[...islandsSource.matchAll(/\\{ id: '(farm|fishing|market|forest|festival|fighting)', name: '[^']+', x: (-?\\d+), z: (-?\\d+)/g)]
    .map(([,id,x,z])=>({id,x:Number(x),z:Number(z)}));
  assert.equal(ISLANDS.length,6);
  assert.equal(STOPS.length,7);
  assert.equal(VILLAGE_CENTERS.length,7);
  assert.deepEqual(STOPS.map(s=>s.id),VILLAGE_CENTERS.map(v=>v.id));
  assert.equal(new Set(STOPS.map(s=>s.id)).size,7);
  assert.equal(STOPS[0].id,'bayanihan');
  for(const stop of STOPS){
    assert.ok(stop.radius>0&&stop.radius<15);
    const origin=VILLAGE_CENTERS.find(v=>v.id===stop.id);
    assert.ok(origin,'missing center for '+stop.id);
    if(stop.id==='bayanihan'){
      assert.ok(Math.abs(stop.x)<=88&&Math.abs(stop.z)<=88);
    }else{
      assert.ok(Math.hypot(stop.x-origin.x,stop.z-origin.z)<48,
        'arrival outside walkable island '+stop.name);
    }
    const map=toMapPoint(stop.x,stop.z);
    assert.ok(map.x>26&&map.x<294&&map.y>18&&map.y<172);
    const mini=toMiniPoint(stop.x,stop.z);
    assert.ok(Math.hypot(mini.x-50,mini.y-50)<43,'stop clipped on minimap '+stop.name);
  }
  for(const island of ISLANDS){
    const center=VILLAGE_CENTERS.find(v=>v.id===island.id);
    assert.deepEqual([center?.x,center?.z],[island.x,island.z]);
    const stop=STOPS.find(v=>v.id===island.id);
    assert.ok(stop,'missing village station: '+island.id);
    assert.ok(Math.hypot(stop.x-island.x,stop.z-island.z)<48);
    assert.ok(Math.hypot(stop.x-island.x,stop.z-island.z)>14);
  }
  assert.equal(TRAVEL_DURATION_MS,2200);
  assert.equal(STORAGE_KEY,'isla-familia:seven-stations-v3');
});
test('only Bayanihan Home is initially unlocked and older town progress cannot unlock outer islands',()=>{
  assert.deepEqual([...safeUnlocks(null)],['bayanihan']);
  assert.deepEqual([...safeUnlocks(['town-plaza','residences','marketplace','farm','forest','forest',null])],
    ['bayanihan','farm','forest']);
});
test('walking near outer stops unlocks them once, not other islands',()=>{
  const known=safeUnlocks(null);
  assert.deepEqual(discoverStops(0,179,known),['farm']);
  known.add('farm');
  assert.deepEqual(discoverStops(0,179,known),[]);
  assert.deepEqual(discoverStops(-154,-101,known),['festival']);
  assert.deepEqual(discoverStops(Infinity,NaN,known),[]);
});
test('travel only to discovered stations, not an already occupied station',()=>{
  const known=safeUnlocks(['farm']);
  assert.equal(canTravel('bayanihan','fishing',known),false);
  assert.equal(canTravel('farm','farm',known),false);
  assert.equal(canTravel('bayanihan','farm',known),true);
});
test('expanded map is north-up and jeepney animation reaches the selected destination',()=>{
  const north=toMapPoint(0,205),south=toMapPoint(100,-205);
  assert.ok(north.y<95&&south.y>95);
  const from={x:13,z:74},to={x:-154,z:101};
  assert.deepEqual(routePosition(from,to,-10),toMapPoint(from.x,from.z));
  assert.deepEqual(routePosition(from,to,1),toMapPoint(to.x,to.z));
  const mid=routePosition(from,to,.5),a=toMapPoint(from.x,from.z),b=toMapPoint(to.x,to.z);
  assert.ok(Math.abs(mid.x-(a.x+b.x)/2)<.000001);
  assert.ok(Math.abs(mid.y-(a.y+b.y)/2)<.000001);
});
test('closest stop identifies each of the seven physical jeepney stations',()=>{
  for(const stop of STOPS)assert.equal(closestStop(stop.x,stop.z).id,stop.id);
});
test('map artwork follows real village centers and station labels do not render mirrored',()=>{
  const ui=readFileSync(new URL('../src/jeepney-map.ts',import.meta.url),'utf8');
  assert.match(ui,/id="isla-mini-world"/);
  assert.match(ui,/id="jeepney-world-land"/);
  assert.match(ui,/VILLAGE_CENTERS\.slice\(1\)/);
  assert.match(ui,/toMiniPoint\(player\.position\.x,player\.position\.z\)/);
  assert.match(ui,/material\.backFaceCulling = true/);
  assert.match(ui,/sign\.rotation\.y=side===1\?Math\.PI:0/);
  assert.match(ui,/nearStation=STOPS\.some/);
  assert.doesNotMatch(ui,/More island locations will be added/);
});

test('Jeepney journeys warm destination geometry while the map ride is still animating',()=>{
  const ui=readFileSync(new URL('../src/jeepney-map.ts',import.meta.url),'utf8');
  const main=readFileSync(new URL('../src/main.ts',import.meta.url),'utf8');
  const farm=readFileSync(new URL('../src/farm-island.ts',import.meta.url),'utf8');
  const outer=readFileSync(new URL('../src/outer-islands.ts',import.meta.url),'utf8');
  assert.match(ui,/onDeparture\?\.\(stop\.x,stop\.z\)/);
  assert.match(main,/farmIsland\?\.preload\(x,z\)/);
  assert.match(main,/outerIslands\?\.preload\(x,z\)/);
  assert.match(farm,/preload\(targetX:number,targetZ:number\)/);
  assert.match(farm,/distance<132\|\|prewarming/);
  assert.match(outer,/preload\(targetX:number,targetZ:number\)/);
  assert.match(outer,/d<132\|\|warming/);
  assert.match(outer,/const visible=group\.built&&d<183/);
});
