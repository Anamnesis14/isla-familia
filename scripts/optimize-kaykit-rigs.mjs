/** Build compact class animation rigs from the CC0 KayKit Adventurers pack.
 * Usage: node scripts/optimize-kaykit-rigs.mjs <path-to-Characters/gltf>
 * Source: KayKit-Game-Assets/KayKit-Character-Pack-Adventures-1.0 (CC0 1.0).
 * Each output keeps the skeleton hierarchy that drives the Isla Familia hero
 * and a small set of animation clips. Meshes, textures and unused bones are
 * removed so the mobile bundle stays small. See assets/KAYKIT-RIG-SOURCE.md.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const sourceDir = process.argv[2];
if (!sourceDir) throw new Error('Pass the KayKit Characters/gltf folder');
const outDir = join(process.cwd(), 'public', 'models');
const RIGS = [
  ['Knight', 'kaykit-knight.glb'],
  ['Mage', 'kaykit-mage.glb'],
  ['Barbarian', 'kaykit-barbarian.glb'],
  ['Rogue_Hooded', 'kaykit-rogue.glb']
];
const CLIPS = {
  Idle: 'idle', Walking_A: 'walk', Running_A: 'run',
  Cheer: 'emote-yes', '2H_Melee_Attack_Chop': 'attack',
  Unarmed_Melee_Attack_Punch_A: 'punch', Spellcast_Raise: 'spell',
  Blocking: 'guard', PickUp: 'pick-up', Interact: 'interact-right',
  Sit_Chair_Idle: 'sit', '1H_Ranged_Shoot': 'shoot'
};
const BONES = /^(wrist|hand|lowerarm|upperarm|toes|foot|lowerleg|upperleg)\.[lr]$|^head$/;

function parseGlb(buffer) {
  if (buffer.toString('ascii', 0, 4) !== 'glTF' || buffer.readUInt32LE(4) !== 2)
    throw new Error('Not a glTF 2.0 binary');
  const jsonLength = buffer.readUInt32LE(12);
  const json = JSON.parse(buffer.subarray(20, 20 + jsonLength).toString('utf8'));
  const binStart = 20 + jsonLength + 8;
  return { json, bin: buffer.subarray(binStart) };
}

function buildRig(source) {
  const { json, bin } = parseGlb(source);
  // Ancestors of the animated limb and head joints.
  const parent = new Int32Array(json.nodes.length).fill(-1);
  json.nodes.forEach((node, i) => (node.children || []).forEach(c => (parent[c] = i)));
  const keep = new Set();
  json.nodes.forEach((node, i) => {
    if (!BONES.test(node.name || '')) return;
    for (let at = i; at >= 0 && !keep.has(at); at = parent[at]) keep.add(at);
  });
  for (const root of json.scenes[json.scene ?? 0].nodes) keep.add(root);
  const order = [...keep].sort((a, b) => a - b);
  const remap = new Map(order.map((old, i) => [old, i]));
  const nodes = order.map(old => {
    const node = { ...json.nodes[old] };
    delete node.mesh; delete node.skin;
    if (node.children) node.children = node.children.filter(c => remap.has(c)).map(c => remap.get(c));
    if (!node.children?.length) delete node.children;
    return node;
  });

  // Rebuild accessors and binary views for the retained rotation channels.
  const accessors = [], views = [], chunks = [];
  let byteLength = 0;
  const copyAccessor = (oldIndex) => {
    const old = json.accessors[oldIndex];
    const view = json.bufferViews[old.bufferView];
    const start = (view.byteOffset || 0) + (old.byteOffset || 0);
    const size = old.count * { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[old.type] * 4;
    const padding = (4 - (byteLength % 4)) % 4;
    if (padding) { chunks.push(Buffer.alloc(padding)); byteLength += padding; }
    const viewIndex = views.length;
    views.push({ buffer: 0, byteOffset: byteLength, byteLength: size });
    chunks.push(bin.subarray(start, start + size));
    byteLength += size;
    const next = { bufferView: viewIndex, componentType: old.componentType, count: old.count, type: old.type };
    if (old.min) next.min = old.min;
    if (old.max) next.max = old.max;
    accessors.push(next);
    return accessors.length - 1;
  };

  const animations = [];
  for (const [oldName, name] of Object.entries(CLIPS)) {
    const clip = json.animations?.find(a => a.name === oldName);
    if (!clip) throw new Error('Missing clip ' + oldName);
    const samplers = [], channels = [];
    for (const channel of clip.channels) {
      if (channel.target.path !== 'rotation') continue;
      const target = remap.get(channel.target.node);
      if (target === undefined) continue;
      const sampler = clip.samplers[channel.sampler];
      samplers.push({
        input: copyAccessor(sampler.input),
        output: copyAccessor(sampler.output),
        interpolation: sampler.interpolation || 'LINEAR'
      });
      channels.push({ sampler: samplers.length - 1, target: { node: target, path: 'rotation' } });
    }
    animations.push({ name, samplers, channels });
  }

  const binPad = (4 - (byteLength % 4)) % 4;
  if (binPad) { chunks.push(Buffer.alloc(binPad)); byteLength += binPad; }
  const body = Buffer.concat(chunks);
  const out = {
    asset: { version: '2.0', generator: 'Isla Familia KayKit rig optimizer' },
    scene: 0,
    scenes: [{ nodes: json.scenes[json.scene ?? 0].nodes.filter(n => remap.has(n)).map(n => remap.get(n)) }],
    nodes, accessors, bufferViews: views, buffers: [{ byteLength: body.length }], animations
  };
  let text = Buffer.from(JSON.stringify(out), 'utf8');
  const textPad = (4 - (text.length % 4)) % 4;
  if (textPad) text = Buffer.concat([text, Buffer.alloc(textPad, 0x20)]);
  const header = Buffer.alloc(12);
  header.write('glTF', 0, 'ascii'); header.writeUInt32LE(2, 4);
  header.writeUInt32LE(12 + 8 + text.length + 8 + body.length, 8);
  const jsonHead = Buffer.alloc(8);
  jsonHead.writeUInt32LE(text.length, 0); jsonHead.write('JSON', 4, 'ascii');
  const binHead = Buffer.alloc(8);
  binHead.writeUInt32LE(body.length, 0); binHead.write('BIN\0', 4, 'ascii');
  return Buffer.concat([header, jsonHead, text, binHead, body]);
}

mkdirSync(outDir, { recursive: true });
for (const [sourceName, target] of RIGS) {
  const source = readFileSync(join(sourceDir, sourceName + '.glb'));
  const rig = buildRig(source);
  if (rig.length > 550_000) throw new Error(target + ' is too large: ' + rig.length);
  writeFileSync(join(outDir, target), rig);
  console.log(target, rig.length, 'bytes');
}
