/** Materialize optimized CC0 KayKit Rogue for offline-first/mobile playback.
 * The source is a compact glTF 2.0 binary encoded as plain text only because
 * the GitHub connector's normal file-writing API is UTF-8 only.
 * Original: KayKit-Game-Assets/KayKit-Character-Pack-Adventures-1.0
 * Source file: addons/kaykit_character_pack_adventures/Characters/gltf/Rogue.glb
 * License: CC0 1.0 Universal.
 * From 3.6 MB to ~369 KB: retain visible body, texture, and idle/walk/run.
 */
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const source = join(process.cwd(), 'assets', 'kaykit-rogue-chibi.glb.base64');
const outputDir = join(process.cwd(), 'public', 'models');
const binary = Buffer.from(readFileSync(source, 'utf8').replace(/\\s+/g, ''), 'base64');
if (binary.toString('ascii', 0, 4) !== 'glTF' || binary.readUInt32LE(4) !== 2)
  throw new Error('Invalid chibi GLB header');
if (binary.readUInt32LE(8) !== binary.length)
  throw new Error('Incomplete chibi GLB');
const jsonLength = binary.readUInt32LE(12);
const json = JSON.parse(binary.subarray(20, 20 + jsonLength).toString('utf8'));
for (const name of ['idle', 'walk', 'run']) {
  if (!json.animations?.some(clip => clip.name === name && clip.channels?.length > 0))
    throw new Error('Chibi GLB missing ' + name);
}
if (!json.meshes?.length || !json.skins?.length || binary.length > 550_000)
  throw new Error('Chibi GLB is not a compact, rigged character');
mkdirSync(outputDir, { recursive: true });
writeFileSync(join(outputDir, 'isla-chibi.glb'), binary);
console.log('Generated compact original-style chibi:', binary.length, 'bytes, 3 animations');
