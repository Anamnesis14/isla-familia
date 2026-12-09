import test from 'node:test';
import assert from 'node:assert/strict';
import {
  STOPS, safeUnlocks, discoverStops, canTravel, closestStop,
  routePosition, toMapPoint, TRAVEL_DURATION_MS
} from '../src/travel-routes.ts';

test('seven stops map to already built places and all safe landing points', () => {
  assert.equal(STOPS.length, 7);
  assert.equal(new Set(STOPS.map(stop => stop.id)).size, 7);
  for (const stop of STOPS) {
    assert.ok(Math.abs(stop.x) <= 85 && Math.abs(stop.z) <= 85);
    assert.ok(stop.radius > 0 && stop.radius < 15);
    const point = toMapPoint(stop.x, stop.z);
    assert.ok(point.x >= 26 && point.x <= 294 && point.y >= 18 && point.y <= 172);
  }
  assert.equal(TRAVEL_DURATION_MS, 2200);
});
test('home is unlocked at first launch; invalid stored values are ignored', () => {
  assert.deepEqual([...safeUnlocks(null)], ['residences']);
  const unlocked = safeUnlocks(['marketplace','malicious',null,'marketplace','dubai-creek']);
  assert.deepEqual([...unlocked], ['residences','marketplace','dubai-creek']);
});
test('nearby walking discovers stations once without unlocking other places', () => {
  const known = safeUnlocks(null);
  assert.deepEqual(discoverStops(-50, -12, known), ['barangay']);
  known.add('barangay');
  assert.deepEqual(discoverStops(-50, -12, known), []);
  assert.deepEqual(discoverStops(Infinity, NaN, known), []);
});
test('cannot travel to locked stations or to same station', () => {
  const known = safeUnlocks(['town-plaza']);
  assert.equal(canTravel('residences','dubai-creek',known), false);
  assert.equal(canTravel('town-plaza','town-plaza',known), false);
  assert.equal(canTravel('residences','town-plaza',known), true);
});
test('route jeepney starts at boarding point and ends at station', () => {
  const from = { x:0,z:19 }, to={x:46,z:-18};
  assert.deepEqual(routePosition(from,to,-10),toMapPoint(from.x,from.z));
  assert.deepEqual(routePosition(from,to,1),toMapPoint(to.x,to.z));
  const mid=routePosition(from,to,.5), a=toMapPoint(from.x,from.z), b=toMapPoint(to.x,to.z);
  assert.ok(Math.abs(mid.x-(a.x+b.x)/2)<.000001);
  assert.ok(Math.abs(mid.y-(a.y+b.y)/2)<.000001);
});
test('closest stop identifies current nearby location', () => {
  assert.equal(closestStop(-50,-12).id,'barangay');
  assert.equal(closestStop(0,19).id,'residences');
  assert.equal(closestStop(46,-18).id,'dubai-creek');
});
