import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const files = ['kaykit-knight.glb', 'kaykit-mage.glb', 'kaykit-barbarian.glb', 'kaykit-rogue.glb'];

for (const filename of files) {
  test(filename + ' is a compact KayKit class motion rig with idle, walk, run and action clips', () => {
    const path = join(process.cwd(), 'public', 'models', filename);
    const buffer = readFileSync(path);
    assert.equal(buffer.toString('ascii', 0, 4), 'glTF');
    assert.equal(buffer.readUInt32LE(4), 2);
    assert.equal(buffer.readUInt32LE(8), buffer.length);
    assert.ok(statSync(path).size < 550_000, 'rig must stay below 550 KB');
    assert.equal(buffer.toString('ascii', 16, 20), 'JSON');
    const length = buffer.readUInt32LE(12);
    const gltf = JSON.parse(buffer.subarray(20, 20 + length).toString('utf8'));
    assert.equal(gltf.asset.version, '2.0');
    const names = gltf.nodes.map(node => node.name);
    for (const joint of ['upperarm.l', 'lowerarm.l', 'hand.l', 'upperarm.r', 'hand.r',
      'upperleg.l', 'lowerleg.l', 'foot.l', 'upperleg.r', 'foot.r', 'head', 'hips', 'root']) {
      assert.ok(names.includes(joint), 'missing joint ' + joint);
    }
    for (const clip of ['idle', 'walk', 'run', 'emote-yes', 'attack', 'spell', 'guard', 'sit']) {
      const animation = gltf.animations?.find(a => a.name === clip);
      assert.ok(animation && animation.channels.length >= 20, 'missing clip ' + clip);
      assert.ok(animation.channels.every(channel => channel.target.path === 'rotation'));
    }
    assert.equal(gltf.meshes, undefined, 'motion rig ships no visible mesh');
    assert.equal(gltf.images, undefined, 'motion rig ships no texture');
  });
}

test('class motion rigs are wired to the matching classes and documented as CC0', () => {
  const avatar = readFileSync(new URL('../src/avatar.ts', import.meta.url), 'utf8');
  const styles = readFileSync(new URL('../src/hero-styles.ts', import.meta.url), 'utf8');
  const wizard = readFileSync(new URL('../src/wizard.ts', import.meta.url), 'utf8');
  const opening = readFileSync(new URL('../src/opening.ts', import.meta.url), 'utf8');
  const license = readFileSync(new URL('../assets/KAYKIT-RIG-SOURCE.md', import.meta.url), 'utf8');
  const thirdParty = readFileSync(new URL('../THIRD_PARTY_ASSETS.md', import.meta.url), 'utf8');
  const script = readFileSync(new URL('../scripts/optimize-kaykit-rigs.mjs', import.meta.url), 'utf8');
  for (const filename of files) {
    assert.match(avatar, new RegExp(filename.replace('.', '\\.')));
    assert.match(license, new RegExp(filename.replace('.', '\\.')));
  }
  assert.match(styles, /CLASS_RIGS/);
  assert.match(styles, /wizard:'kaykit-mage'/);
  assert.match(styles, /sword:'kaykit-knight'/);
  assert.match(styles, /brawler:'kaykit-barbarian'/);
  assert.match(styles, /ninja:'kaykit-rogue'/);
  assert.match(opening, /chooseClassRig/);
  assert.match(wizard, /upperarm/);
  assert.match(wizard, /upperleg/);
  assert.match(script, /KayKit/);
  assert.match(license, /CC0 1\.0/);
  assert.match(license, /Kay Lousberg/);
  assert.match(license, /Rogue_Hooded\.glb/);
  assert.match(thirdParty, /KAYKIT-RIG-SOURCE/);
});
