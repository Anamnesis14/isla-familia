import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveStick } from '../src/joystick-math.ts';

test('centered stick means stopped and not running', () => {
  assert.deepEqual(resolveStick(0, 0, 150), { x: 0, y: 0, knobX: 0, knobY: 0, running: false });
});

test('inner ring gives gradual walking, no running', () => {
  const m = resolveStick(12, -10, 150);
  assert.equal(m.running, false);
  assert.ok(m.x > 0 && m.y < 0);
  assert.ok(Math.hypot(m.x, m.y) < 1);
});

test('outer ring triggers running at maximum directional speed', () => {
  const m = resolveStick(52, 0, 150);
  assert.equal(m.running, true);
  assert.equal(m.x, 1);
  assert.equal(m.y, 0);
});

test('moving outside the circle remains capped to joystick travel', () => {
  const m = resolveStick(-500, 500, 150);
  assert.equal(m.running, true);
  assert.ok(Math.abs(Math.hypot(m.x, m.y) - 1) < 0.00001);
  assert.ok(Math.hypot(m.knobX, m.knobY) <= 150 * 0.385 + 0.001);
});

test('run hysteresis holds through small finger fluctuations', () => {
  assert.equal(resolveStick(46, 0, 150, false).running, false);
  assert.equal(resolveStick(51, 0, 150, false).running, true);
  assert.equal(resolveStick(46, 0, 150, true).running, true);
  assert.equal(resolveStick(41, 0, 150, true).running, false);
});

test('invalid coordinates do not move or run', () => {
  assert.equal(resolveStick(Infinity, 1, 150).running, false);
  assert.equal(resolveStick(20, 10, -100).x, 0);
});
