import test from 'node:test';
import assert from 'node:assert/strict';
import { advanceGait, attackPose, blockPose, castPose, clothFollow, dodgePose, footfall, gaitPose, hitPose, trailStrength, turnToward, weaponDraw } from '../src/combat-motion.ts';

test('gait phase follows actual travel distance, not time', () => {
  const a = advanceGait(0, 0.5, 1);
  const b = advanceGait(0, 1, 1);
  assert.notEqual(a, 0);
  assert.ok(Math.abs(b - advanceGait(a, 0.5, 1)) < 1e-9);
  assert.ok(b > a);
  assert.equal(advanceGait(0, 0, 1), 0);
  const pose = gaitPose(Math.PI / 2, 1);
  assert.ok(pose.leftLeg > 0 && pose.rightLeg < 0, 'legs oppose each other');
  assert.ok(pose.leftArm < 0 && pose.rightArm > 0, 'arms swing opposite the legs');
  assert.ok(pose.kneeBend >= 0 && pose.kneeBend < 1);
  assert.ok(footfall(0.5, 0.6) || footfall(3.0, 3.2), 'footfalls follow phase crossings');
});

test('attack, cast, block, dodge and hit poses are bounded curves', () => {
  const wind = attackPose(0.1), peak = attackPose(0.45), end = attackPose(1);
  assert.ok(peak.forward > wind.forward && peak.forward > end.forward);
  assert.ok(peak.forward <= 0.5);
  assert.ok(castPose(0.5).glow > castPose(0).glow && castPose(0.5).glow > castPose(1).glow);
  assert.ok(blockPose(1).armRaise === 1 && blockPose(1).crouch <= 0.2);
  const dodge = dodgePose(0.5);
  assert.ok(Math.abs(dodge.roll) > 0 && Math.abs(dodge.lean) <= 0.7);
  const hit = hitPose(0.2);
  assert.ok(hit.recoil > 0 && hit.recoil <= 0.3);
  assert.equal(hitPose(1).recoil, 0);
});

test('turning eases toward the target through the shortest angle', () => {
  const next = turnToward(3.1, -3.1, 1 / 60, 10);
  assert.ok(Math.abs(next) > 3.0, 'turn continues across the wrap, not the long way');
  const far = turnToward(0, Math.PI / 2, 1 / 60, 10);
  assert.ok(far > 0 && far < Math.PI / 2);
});

test('cloth and hair trail speed and turns, then settle', () => {
  let state = { pitch: 0, roll: 0 };
  for (let i = 0; i < 60; i++) state = clothFollow(state, 8, 2, i * 0.1, 1 / 60);
  assert.ok(state.pitch > 0.2 && state.roll < 0);
  let calm = state;
  for (let i = 0; i < 120; i++) calm = clothFollow(calm, 0, 0, 0, 1 / 60);
  assert.ok(calm.pitch < 0.1 && Math.abs(calm.roll) < 0.05);
});

test('weapon draw and stow move smoothly and blade trail needs a real swing', () => {
  let draw = 0;
  for (let i = 0; i < 4; i++) draw = weaponDraw(draw, true, 1 / 60);
  assert.ok(draw > 0 && draw < 1);
  for (let i = 0; i < 30; i++) draw = weaponDraw(draw, true, 1 / 60);
  assert.equal(draw, 1);
  for (let i = 0; i < 10; i++) draw = weaponDraw(draw, false, 1 / 60);
  assert.ok(draw > 0 && draw < 1);
  for (let i = 0; i < 40; i++) draw = weaponDraw(draw, false, 1 / 60);
  assert.equal(draw, 0);
  assert.equal(trailStrength(0, 0.5), 0);
  assert.ok(trailStrength(1, 0.5) > 0.9);
});
