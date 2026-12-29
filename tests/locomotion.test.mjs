import test from 'node:test';
import assert from 'node:assert/strict';
import { JUMP, GAIT_SPEED, createLocomotion, stepLocomotion } from '../src/locomotion.ts';

function run(fps, seconds, jumpAt = 0, extraJump) {
  const dt = 1 / fps;
  const state = createLocomotion();
  let peak = 0;
  let landed = 0;
  let launched = 0;
  for (let i = 0; i < Math.round(fps * seconds); i++) {
    const t = i * dt;
    const want = (extraJump ? extraJump(state, t) : t < dt * 1.5) || (i === Math.round(jumpAt * fps));
    const step = stepLocomotion(state, dt, want);
    if (step.launched) launched++;
    if (step.landed > 0) landed = step.landed;
    peak = Math.max(peak, state.y);
  }
  return { state, peak, landed, launched };
}

test('a jump rises about one metre and lands back on the ground', () => {
  const result = run(60, 1.4);
  assert.ok(result.peak > 1.0 && result.peak < 1.12, 'peak ' + result.peak);
  assert.equal(result.state.grounded, true);
  assert.equal(result.state.y, 0);
  assert.ok(result.landed > 0.6, 'landing impact ' + result.landed);
});

test('jump height and air time do not depend on frame rate', () => {
  const slow = run(30, 1.4);
  const fast = run(120, 1.4);
  assert.ok(Math.abs(slow.peak - fast.peak) < 0.01, `${slow.peak} vs ${fast.peak}`);
  assert.ok(Math.abs(slow.state.y - fast.state.y) < 0.001);
});

test('a jump pressed just before landing is buffered and fires on contact', () => {
  const state = createLocomotion();
  const dt = 1 / 60;
  stepLocomotion(state, dt, true);
  let buffered = false;
  for (let i = 0; i < 200; i++) {
    const nearGround = !state.grounded && state.vy < 0 && state.y < 0.25;
    const want = nearGround && !buffered;
    if (want) buffered = true;
    const step = stepLocomotion(state, dt, want);
    if (step.landed > 0) {
      assert.equal(step.launched, true, 'buffered jump must fire on the landing frame');
      assert.equal(state.grounded, false);
      return;
    }
  }
  assert.fail('expected a landing within 200 frames');
});

test('the character never leaves the ground without a jump request', () => {
  const state = createLocomotion();
  for (let i = 0; i < 120; i++) {
    const step = stepLocomotion(state, 1 / 60, false);
    assert.equal(step.launched, false);
    assert.equal(state.y, 0);
    assert.equal(state.grounded, true);
  }
  assert.ok(GAIT_SPEED.walk < GAIT_SPEED.run);
  assert.ok(JUMP.buffer > 0.1 && JUMP.buffer < 0.2);
});
