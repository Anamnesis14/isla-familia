import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  plots,
  openingView,
  gateFrame,
  onGateApproach,
  routes,
  solarTime,
  point,
  distance,
  elevation,
  marketFront,
  lakeSurface,
  stones,
  treehouses,
  docks,
} from '../src/expansion-layout.ts';
import { MOORINGS, onFishingDeck } from '../src/fishing-harbor.ts';
import { reserveBoat } from '../worker/harbor.js';

test('30 stable plot addresses form five separated curved groups with four distinct beds each', () => {
  assert.deepEqual(
    plots.map((p) => p.id),
    Array.from({ length: 30 }, (_, i) => i + 1),
  );
  for (let n = 0; n < 5; n++) {
    const arc = plots.filter((p) => p.group === n);
    assert.equal(arc.length, 6);
    assert.ok(new Set(arc.map((p) => p.z)).size > 2);
    for (const p of arc) {
      assert.equal(new Set(p.beds.map((b) => b.join(','))).size, 4);
      assert.ok(Math.abs(p.x) > 7);
      assert.ok(plots.every((q) => p === q || distance(p, q) > 4.16));
    }
  }
});

test('the consolidated game keeps the official skater while retaining the chibi as an optional character', () => {
  const avatar = readFileSync('src/avatar.ts', 'utf8');
  assert.match(avatar, /let choice:AvatarChoice='skater'/);
  assert.match(avatar, /character-v5/);
  assert.match(avatar, /file:'avatar-skater.glb'/);
  assert.match(avatar, /file:'isla-chibi.glb'/);
});

test('all Farm plots are visibly framed and numbered, and roaming animals are preloaded from the entrance', () => {
  const farmScene = readFileSync('src/village-scenes.ts', 'utf8');
  const life = readFileSync('src/island-life.ts', 'utf8');
  assert.match(farmScene, /for \(const plot of plots\)/);
  assert.match(farmScene, /label\(root, String\(plot\.id\)\.padStart\(2, '0'\)/);
  assert.match(farmScene, /Raise and frame every personal parcel/);
  assert.match(life, /Math\.hypot\(p\.x - x, p\.z - z\) < 72/);
  for (const species of ['Chicken', 'Duck', 'Goat', 'Rabbit', 'Carabao'])
    assert.ok(life.includes("['" + species + "'"), species + ' should roam the Farm');
  for (const plot of plots)
    assert.ok(Math.hypot(plot.x, plot.z - 205) < 48, 'Farm plot must remain on walkable land');
});

test('island time follows one epoch, with a configurable day length and continuous dusk and dawn', () => {
  for (const minutes of [15, 60, 90]) {
    const duration = minutes * 60000;
    for (let i = 0; i < 4; i++) assert.equal(solarTime((duration * i) / 4, minutes).hour, (6 + i * 6) % 24);
    assert.equal(solarTime(duration / 4, minutes).day, 1);
    assert.equal(solarTime((duration * 3) / 4, minutes).day, 0);
    for (const boundary of [0, duration / 2, duration]) {
      assert.ok(
        Math.abs(solarTime(boundary + 1, minutes).day - solarTime(boundary - 1, minutes).day) < 0.001,
      );
    }
  }
  assert.deepEqual(solarTime(900000, -1), solarTime(900000));
});

for (const route of routes)
  test(route.name + ' is traversable at walking and running speeds in both directions', () => {
    for (const path of [route.path, [...route.path].reverse()])
      for (const step of [0.16, 0.475]) {
        let level = path[0].y;
        for (let i = 1; i < path.length; i++) {
          const a = path[i - 1],
            b = path[i],
            n = Math.ceil(distance(a, b) / step);
          for (let j = 1; j <= n; j++) {
            const t = j / n,
              p = point(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t, a.y + (b.y - a.y) * t);
            const next = elevation(p, level);
            assert.ok(next !== null && Math.abs(next - p.y) < 0.22, JSON.stringify({ p, level, next }));
            level = next;
          }
        }
      }
  });
test('ground routes stay on the ground below bridges, and the lake distinguishes stepping stones', () => {
  assert.equal(treehouses.length, 5);
  for (const p of treehouses) assert.equal(elevation(p, 0.11), null);
  assert.equal(lakeSurface(point(116, -181)), 'lake');
  for (const s of stones) assert.equal(lakeSurface(s), 'stone');
  assert.equal(lakeSurface(point(125, -185)), null);
});
test('all twenty shop thresholds have separate interaction zones outside the fountain', () => {
  const fronts = Array.from({ length: 20 }, (_, i) => marketFront(i));
  for (const a of fronts) {
    assert.ok(distance(a, point(176, -115)) > 29);
    assert.ok(fronts.every((b) => a === b || distance(a, b) > 7.9));
  }
});
test('both launches clear the moored scenic craft and land on a pier', () => {
  for (const d of docks) {
    assert.ok(onFishingDeck(d.gate.x - 176, d.gate.z - 115));
    for (let dz = 0; dz < 12; dz += 0.25)
      for (const m of MOORINGS.slice(3))
        assert.ok(distance(point(d.launch.x, d.launch.z + dz), point(176 + m.u, 115 + m.v)) >= 12);
  }
});
test('two pier reservations are exclusive, departure frees the berth, and a disconnected session expires', () => {
  const fleet = {};
  let i = 0;
  const run = (type, dock, token, now = 1) =>
    reserveBoat(fleet, { type, dock, token }, now, () => String(++i));
  assert.ok(run('summon', 9).error);
  const a = run('summon', 0).token;
  assert.ok(run('summon', 0).error);
  assert.ok(run('summon', 1).token);
  assert.ok(run('sail', 0, a).ok);
  assert.ok(run('summon', 0).token);
  assert.ok(run('wait', 1, 'toString').error);
  assert.ok(run('wait', 0, a, 65000).ok);
  assert.ok(run('summon', 1, '', 90002).token);
  assert.equal(Object.keys(fleet).length, 2);
  assert.ok(run('return', 0, a, 90003).ok);
  assert.ok(run('sail', 0, a, 90004).error);
});
test('a full session fleet has room for exactly 30 active boats', () => {
  const fleet = {};
  let id = 0;
  const run = (type, token) => reserveBoat(fleet, { type, dock: 0, token }, 0, () => String(++id));
  for (let i = 0; i < 30; i++) {
    const { token } = run('summon');
    assert.ok(token);
    assert.ok(run('sail', token).ok);
  }
  assert.ok(run('summon').error);
  assert.equal(Object.keys(fleet).length, 30);
  assert.ok(run('return', '7').ok);
  assert.ok(run('summon').token);
});
test('regional animal rigs share a valid skeleton ancestor and only three runtime clips', () => {
  for (const file of ['Deer', 'Horse_White', 'Bull']) {
    const b = readFileSync('public/models/' + file + '.glb');
    assert.ok(b.length < 550000);
    const g = JSON.parse(b.toString('utf8', 20, b.readUInt32LE(12) + 20));
    assert.deepEqual(g.animations.map((a) => a.name.split('|')[1]).sort(), ['Eating', 'Idle', 'Walk']);
    const skin = g.skins[0],
      desc = new Set();
    function visit(id) {
      desc.add(id);
      for (const c of g.nodes[id].children ?? []) visit(c);
    }
    visit(skin.skeleton);
    assert.ok(
      skin.joints.every((j) => desc.has(j)),
      file,
    );
  }
});

test('the back wall hides sanctuary ornament only when both player and lens are behind solid masonry', async () => {
  const { rearWallHidesAltar } = await import('../src/bayanihan-church-state.ts');
  const camera = point(0, -112, 6);
  assert.equal(rearWallHidesAltar(0, -103, camera), true);
  for (const eye of [point(0, -90, 6), point(18, -112, 6), point(0, -112, 13)])
    assert.equal(rearWallHidesAltar(0, -103, eye), false);
  for (const [x, z] of [
    [0, -76],
    [0, -56],
    [16, -103],
    [8.15, -77],
  ])
    assert.equal(rearWallHidesAltar(x, z, camera), false);
});

test('batching bridge railings preserves trim geometry and excludes moving and solid parts', async () => {
  const { batchBridgeTrim } = await import('../src/static-batches.ts');
  const { NullEngine, Scene, MeshBuilder, StandardMaterial, TransformNode } = await import('@babylonjs/core');
  const engine = new NullEngine();
  try {
    const scene = new Scene(engine),
      mat = new StandardMaterial('Wood', scene);
    const pieces = [-5, 5, 0, 9].map((x, i) => {
      const piece = MeshBuilder.CreateBox('post ' + i, { size: 1 }, scene);
      piece.position.x = x;
      piece.material = mat;
      return piece;
    });
    pieces[2].checkCollisions = true;
    pieces[3].parent = new TransformNode('movable', scene);
    batchBridgeTrim(pieces, 'test');
    const batch = scene.getMeshByName('test trim Wood');
    assert.ok(batch?.isWorldMatrixFrozen);
    assert.equal(batch.getTotalIndices(), 72);
    const bounds = batch.getBoundingInfo().boundingBox;
    assert.equal(bounds.minimumWorld.x, -5.5);
    assert.equal(bounds.maximumWorld.x, 5.5);
    assert.ok(!pieces[2].isDisposed() && !pieces[3].isDisposed());
    assert.equal(scene.meshes.length, 3);
  } finally {
    engine.dispose();
  }
});

test('the seven entrance sight lines keep signage clear and restore the HUD beyond the gate', async () => {
  const { VILLAGE_CENTERS } = await import('../src/travel-routes.ts');
  const gates = VILLAGE_CENTERS.map(gateFrame);
  assert.equal(gates.length, 7);
  assert.equal(gates[0].z, 49);
  assert.equal(gates[1].z, 164);
  assert.ok(onGateApproach(gates[0], openingView.x, openingView.z));
  for (const g of gates) {
    assert.ok(Math.abs(Math.sin(g.yaw) - g.dx) < 0.0001);
    assert.ok(Math.abs(Math.cos(g.yaw) - g.dz) < 0.0001);
    const view = (along, across = 0) =>
      onGateApproach(g, g.x + g.dx * along + g.dz * across, g.z + g.dz * along - g.dx * across);
    assert.equal(view(-12), true);
    assert.equal(view(-12, 10), false);
    assert.equal(view(5), false);
  }
});
