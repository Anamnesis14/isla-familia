/**
 * Browser acceptance for the actual housing meshes and arrival paths.
 * Uses localhost QA only and intercepts the plot directory in the browser.
 * No persistent accounts, saved homes, or Cloudflare data are modified.
 */
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { HOME_PLOTS, plotEntrance } from '../src/bayanihan-landscape-layout.ts';

const base = 'http://127.0.0.1:' + (process.env.PORT || '4173');
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
  headless: true,
  args: ['--use-gl=angle','--use-angle=swiftshader',
    '--enable-unsafe-swiftshader','--disable-dev-shm-usage'],
});
const context = await browser.newContext({
  viewport: { width: 780, height: 360 },
  isMobile: true, hasTouch: true, deviceScaleFactor: 1,
});
const page = await context.newPage();
const errors = [];
page.on('pageerror', error => errors.push(error.message));
const selected = [1, 9, 18, 27, 30];
const lots = selected.map(id => ({
  plotId: id, ownerId: 'local-qa-owner', ownerName: 'Browser QA',
  houseId: 'regular', rotation: id === 30 ? 90 : 0,
  offsetX: id === 30 ? .5 : 0, offsetZ: id === 30 ? .25 : 0,
  visitor: 'public', canVisit: true,
}));
// A browser-local mocked API. Never create, buy, claim or alter real player homes.
await page.route('**/api/housing/plots', route => route.fulfill({
  status: 200, contentType: 'application/json', body: JSON.stringify({ plots: lots }),
}));
await page.addInitScript(() => {
  document.addEventListener('isla-qa-frame', ({ detail }) => {
    window.worldFixture = detail;
  }, { capture: true, once: true });
});
const folder = 'artifacts/houses';
mkdirSync(folder, { recursive: true });
try {
  await page.goto(base + '/?qaVillage=bayanihan&qaTime=12', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(
    () => window.worldFixture || document.getElementById('isla-render-error'),
    undefined, { timeout: 90000 },
  );
  assert.equal(await page.locator('#isla-render-error').count(), 0, '3D render error');
  await page.waitForFunction(
    n => n.every(id => !!window.worldFixture?.scene.getTransformNodeByName('house-' + id)),
    selected, { timeout: 60000 },
  );

  // Verify actual rendered Babylon child door meshes, not just rotation math.
  const results = await page.evaluate(ids => {
    const { scene } = window.worldFixture;
    return ids.map(id => {
      const root = scene.getTransformNodeByName('house-' + id);
      const door = root.getChildMeshes().find(mesh => mesh.name === 'door');
      const step = root.getChildMeshes().find(mesh => mesh.name === 'entrance step');
      if (!door || !step) return { id, hasDoor: !!door, hasStep: !!step };
      root.computeWorldMatrix(true);
      door?.computeWorldMatrix(true);
      step?.computeWorldMatrix(true);
      const pos = root.getAbsolutePosition(), dp = door?.getAbsolutePosition(), sp = step?.getAbsolutePosition();
      return {
        id, hasDoor: !!door, hasStep: !!step,
        center: { x: pos.x, z: pos.z },
        door: dp && { x: dp.x, z: dp.z },
        step: sp && { x: sp.x, z: sp.z },
        yaw: root.rotation.y,
      };
    });
  }, selected);
  for (const row of results) {
    assert.ok(row.hasDoor && row.hasStep, 'Missing front door / step on plot ' + row.id);
    const lot = HOME_PLOTS.find(p => p.id === row.id);
    const centerDistance = Math.hypot(row.center.x,row.center.z);
    const doorDistance = Math.hypot(row.door.x,row.door.z);
    if (row.id !== 30) {
      assert.ok(doorDistance < centerDistance - 3.7,
        'Actual rendered door of plot ' + row.id + ' does not face fountain');
      assert.ok(Math.hypot(row.step.x,row.step.z) < doorDistance - .25,
        'Entrance step of plot ' + row.id + ' is not in front of door');
    } else {
      // Existing custom rotation must be added to inward facing, not erased.
      const expected = Math.atan2(-lot.x,-lot.z) + Math.PI / 2;
      assert.ok(Math.abs(Math.atan2(Math.sin(row.yaw-expected),Math.cos(row.yaw-expected))) < 1e-7,
        'Existing user rotation was lost');
      // Babylon packs world-matrix translation into Float32 elements, so
      // absolute positions at ~80 metres can differ by a few micrometres.
      const dx = row.center.x-(lot.x+.5), dz = row.center.z-(lot.z+.25);
      assert.ok(Math.abs(dx) < .002 && Math.abs(dz) < .002,
        'Placement offsets were lost: ' + JSON.stringify({dx,dz,actual:row.center,expected:{x:lot.x+.5,z:lot.z+.25}}));
    }
  }
  console.log('PASS actual Babylon door + step orientation on plots:', selected.join(', '));

  // Simulate capsule movement from existing reserved lot access to just outside
  // the actual door. Do not cross a building or the fountain collider.
  for (const id of [1, 9, 18, 27]) {
    const p = HOME_PLOTS.find(plot => plot.id === id);
    const start = plotEntrance(p);
    const inward = { x: -p.x / Math.hypot(p.x,p.z), z: -p.z / Math.hypot(p.x,p.z) };
    const goal = { x: p.x + inward.x*6.5, z: p.z + inward.z*6.5 };
    const reached = await page.evaluate(({start,goal}) => {
      const { player, expedition, cozyCamera } = window.worldFixture;
      player.position.set(start.x,1.12,start.z);
      player.computeWorldMatrix(true);
      cozyCamera.snap();
      const count = Math.ceil(Math.hypot(goal.x-start.x,goal.z-start.z)/.12);
      for (let i=0;i<count;i++) {
        const dx=(goal.x-start.x)/count,dz=(goal.z-start.z)/count;
        const before = player.position.clone();
        player.moveWithCollisions(before.clone().set(dx,0,dz));
        expedition.walk(before.x,before.z);
      }
      return {
        x: player.position.x, z: player.position.z,
        distance: Math.hypot(player.position.x-goal.x,player.position.z-goal.z),
      };
    }, {start,goal});
    assert.ok(reached.distance < .65,
      'Lot ' + id + ' doorway approach blocked: ' + JSON.stringify(reached));
    console.log('PASS unobstructed house approach',id);
  }
  // Exterior walls must now stop the capsule, even when they are decorative
  // render meshes. The player enters through the existing authorized home UI.
  // Check both default and manually rotated/offset house envelopes.
  for (const id of [9, 30]) {
    const hit = await page.evaluate(id => {
      const { scene, player } = window.worldFixture;
      const root = scene.getTransformNodeByName('house-' + id);
      const solid = root.getChildMeshes().find(mesh =>
        mesh.name === 'house collision envelope ' + id);
      if (!solid) return { valid: false };
      root.computeWorldMatrix(true);
      solid.computeWorldMatrix(true);
      let collisionChecks = 0, broadphaseHits = 0, triangleHits = 0;
      let firstCollider = null;
      const originalCheck = solid._checkCollision.bind(solid);
      solid._checkCollision = (collider) => {
        collisionChecks++;
        if (!firstCollider) {
          firstCollider = {
            base: collider._basePointWorld && {
              x:collider._basePointWorld.x,y:collider._basePointWorld.y,z:collider._basePointWorld.z},
            velocity:collider._velocityWorld && {
              x:collider._velocityWorld.x,y:collider._velocityWorld.y,z:collider._velocityWorld.z},
            radius:collider._radius && {
              x:collider._radius.x,y:collider._radius.y,z:collider._radius.z},
          };
        }
        if(solid.getBoundingInfo()._checkCollision(collider))broadphaseHits++;
        const result=originalCheck(collider);
        if(collider.collisionFound)triangleHits++;
        return result;
      };
      const bounds = solid.getBoundingInfo().boundingBox;
      const yaw = root.rotation.y, fx = Math.sin(yaw), fz = Math.cos(yaw);
      const p = root.getAbsolutePosition();
      player.position.set(p.x + fx * 6.8, 1.12, p.z + fz * 6.8);
      player.computeWorldMatrix(true);
      for (let i = 0; i < 45; i++) {
        const delta = player.position.clone().set(-fx * .09, 0, -fz * .09);
        player.moveWithCollisions(delta);
      }
      const signed = (player.position.x - p.x)*fx +
        (player.position.z - p.z)*fz;
      solid._checkCollision = originalCheck;
      return {
        valid: solid.checkCollisions && solid.isVisible && solid.visibility === 0 && !solid.isPickable,
        signed, yaw, collisionChecks, broadphaseHits, triangleHits, firstCollider,
        collisionEnabled: scene.collisionsEnabled, playerCheck: player.checkCollisions,
        collisionMask: player.collisionMask, collisionGroup: solid.collisionGroup,
        submeshes: solid.subMeshes?.length,
        boundingCenter: { x: bounds.centerWorld.x, y: bounds.centerWorld.y, z: bounds.centerWorld.z },
        boundingMin: {x:bounds.minimumWorld.x,y:bounds.minimumWorld.y,z:bounds.minimumWorld.z},
        boundingMax: {x:bounds.maximumWorld.x,y:bounds.maximumWorld.y,z:bounds.maximumWorld.z},
        root: {x:p.x,y:p.y,z:p.z},
      };
    }, id);
    assert.ok(hit.valid,'Missing or invalid collision envelope on lot ' + id);
    assert.ok(hit.signed > 4.5 && hit.signed < 6.7,
      'House ' + id + ' exterior wall does not stop player: ' + JSON.stringify(hit));
    console.log('PASS solid exterior collision, plot', id);
  }
  // Capture one actual WebGL frame for visual review.
  await page.evaluate(() => {
    const { player, camera, cozyCamera, scene } = window.worldFixture;
    const root = scene.getTransformNodeByName('house-9');
    const pos = root.getAbsolutePosition();
    const yaw = root.rotation.y;
    player.position.set(pos.x+Math.sin(yaw)*9,1.12,pos.z+Math.cos(yaw)*9);
    player.rotation.y = yaw + Math.PI;
    camera.alpha = Math.atan2(-Math.cos(yaw),-Math.sin(yaw));
    camera.beta = 1.15;
    camera.radius = 13;
    cozyCamera.snap();
  });
  await page.evaluate(() => new Promise(resolve =>
    window.worldFixture.scene.onAfterRenderObservable.addOnce(() => resolve(null))));
  const screenshot = await page.evaluate(() => new Promise(resolve =>
    window.worldFixture.scene.onAfterRenderObservable.addOnce(
      () => resolve(document.querySelector('#game').toDataURL('image/jpeg',.92)))));
  writeFileSync(folder+'/plot-09-front.jpg',Buffer.from(screenshot.split(',')[1],'base64'));
  assert.deepEqual(errors,[], 'Uncaught browser errors');
  console.log('PASS house entrance browser QA, screenshot archived');
} finally {
  await browser.close();
}
