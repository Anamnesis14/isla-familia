import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveStick } from '../src/joystick-math.ts';
import { groundCruise, WALK_SPEED, RUN_SPEED } from '../src/locomotion.ts';

test('centered stick and small touches mean stopped and not running', () => {
  assert.deepEqual(resolveStick(0, 0, 150), { x: 0, y: 0, knobX: 0, knobY: 0, running: false, runIntensity: 0 });
  assert.equal(resolveStick(4, 0, 150).x,0);
});

test('inner ring gives gradual walking, no running', () => {
  const m = resolveStick(12, -10, 150);
  assert.equal(m.running, false);
  assert.ok(m.x > 0 && m.y < 0);
  assert.ok(Math.hypot(m.x, m.y) < 1);
  assert.equal(resolveStick(45,0,150).x,1);
});

test('every point inside the visible rim stays walking, including diagonal touches and both phone sizes', () => {
  for(const width of [126,150,180]){
    for(const radius of [.30,.40,.47,.49,.499])
      for(const angle of [0,Math.PI/4,Math.PI/2,Math.PI]){
        const m=resolveStick(width*radius*Math.cos(angle),width*radius*Math.sin(angle),width);
        assert.equal(m.running,false);
        assert.equal(m.runIntensity,0);
        assert.equal(groundCruise(m.runIntensity),WALK_SPEED);
      }
  }
});

test('beyond the outer rim starts a jog and pushing farther smoothly reaches full running speed',()=>{
  for(const width of [126,150,180]){
    const border=resolveStick(width*.501,0,width),mid=resolveStick(width*.55,0,width),full=resolveStick(width*.60,0,width);
    assert.ok(border.running&&mid.running&&full.running);
    assert.equal(border.x,1);
    assert.ok(groundCruise(border.runIntensity)>WALK_SPEED&&groundCruise(border.runIntensity)<RUN_SPEED);
    assert.ok(mid.runIntensity>border.runIntensity&&mid.runIntensity<1);
    assert.equal(full.runIntensity,1);
    assert.equal(groundCruise(full.runIntensity),RUN_SPEED);
  }
});

test('moving outside the circle remains capped to joystick travel', () => {
  const m = resolveStick(-500, 500, 150);
  assert.equal(m.running, true);
  assert.ok(Math.abs(Math.hypot(m.x, m.y) - 1) < 0.00001);
  assert.ok(Math.hypot(m.knobX, m.knobY) <= 150 * 0.43 + 0.001);
});

test('run hysteresis holds through small finger fluctuations at the outer rim', () => {
  assert.equal(resolveStick(73, 0, 150, false).running, false);
  assert.equal(resolveStick(76, 0, 150, false).running, true);
  assert.equal(resolveStick(73, 0, 150, true).running, true);
  assert.equal(resolveStick(69, 0, 150, true).running, false);
});

test('invalid coordinates do not move or run', () => {
  assert.equal(resolveStick(Infinity, 1, 150).running, false);
  assert.equal(resolveStick(20, 10, -100).x, 0);
});
