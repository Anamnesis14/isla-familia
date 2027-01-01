import test from 'node:test';
import assert from 'node:assert/strict';
import { blendCamera, clampView, combatView, enemyObstructs, midpoint, shortestArc } from '../src/combat-camera.ts';

const limits = { lowerRadius: 7, upperRadius: 32, lowerBeta: 0.35, upperBeta: 1.48 };

test('camera target stays between player and enemy', () => {
  const p = { x: 0, y: 0, z: 0 }, e = { x: 10, y: 0, z: 0 };
  const m = midpoint(p, e, 0.55, 1.3);
  assert.equal(m.x, 5.5);
  assert.equal(m.z, 0);
  assert.equal(m.y, 1.3);
});

test('combat view keeps both fighters in frame without resetting user rotation', () => {
  const p = { x: 0, y: 0, z: 0 }, e = { x: 8, y: 0, z: 0 };
  const current = { alpha: 1.23, beta: 1.1, radius: 9, target: { x: 0, y: 2, z: 0 } };
  const { view } = combatView(p, e, current, limits, 1);
  assert.equal(view.alpha, current.alpha, 'orbit angle stays where the player put it');
  assert.equal(view.beta, current.beta);
  assert.ok(view.radius >= 9, 'zoom opens enough to show both');
  assert.ok(view.target.x > 0 && view.target.x < 8);
  assert.ok(view.radius <= limits.upperRadius);
  const wide = combatView(p, { x: 100, y: 0, z: 0 }, current, limits, 1);
  assert.equal(wide.view.radius, limits.upperRadius, 'radius stays within camera limits');
  const low = clampView({ alpha: 0, beta: 0.1, radius: 1, target: { x: 0, y: 0, z: 0 } }, limits);
  assert.equal(low.beta, limits.lowerBeta);
  assert.equal(low.radius, limits.lowerRadius);
});

test('enemy blocking the sight line nudges the camera angle', () => {
  const camera = { x: 0, y: 3, z: -5 };
  const target = { x: 0, y: 1.5, z: 0 };
  const enemy = { x: 0, y: 1, z: -2.5 };
  assert.equal(enemyObstructs(camera, target, enemy, 1.1), true);
  const clear = { x: 5, y: 1, z: -2.5 };
  assert.equal(enemyObstructs(camera, target, clear, 1.1), false);
  const current = { alpha: 1, beta: 1.1, radius: 8, target: { x: 0, y: 1.3, z: 0 } };
  const { view, obstructed } = combatView({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: -2.5 }, current, limits, 1, camera);
  assert.equal(obstructed, true);
  assert.notEqual(view.alpha, current.alpha);
});

test('camera changes ease smoothly and take the shortest arc', () => {
  const from = { alpha: 0.1, beta: 1.0, radius: 8, target: { x: 0, y: 1, z: 0 } };
  const to = { alpha: 0.8, beta: 1.2, radius: 12, target: { x: 2, y: 1.3, z: 1 } };
  const step = blendCamera(from, to, 1 / 60, 6);
  assert.ok(step.alpha > from.alpha && step.alpha < to.alpha);
  assert.ok(step.radius > from.radius && step.radius < to.radius);
  let settled = from;
  for (let i = 0; i < 120; i++) settled = blendCamera(settled, to, 1 / 60, 6);
  assert.ok(Math.abs(settled.radius - to.radius) < 0.01);
  assert.ok(Math.abs(shortestArc(3.1, -3.1)) < 0.2, 'wrap around 360 degrees stays short');
});
