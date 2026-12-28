// Asset pipeline audit: node scripts/audit-model-assets.mjs
// Read-only validation of bundled glTF/GLB files. No external dependencies.
import { readdir, readFile, stat } from 'node:fs/promises';
import { join, relative, extname } from 'node:path';

const root = new URL('../public/models/', import.meta.url);
const maxBytes = Number(process.env.ISLA_MAX_MODEL_BYTES || 8 * 1024 * 1024);
const files = [];
async function walk(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const file = join(dir, entry.name);
    if (entry.isDirectory()) await walk(file);
    else if (['.glb', '.gltf'].includes(extname(entry.name).toLowerCase())) files.push(file);
  }
}
await walk(root.pathname);
const errors = [], warnings = [];
let total = 0;
for (const file of files) {
  const name = relative(root.pathname, file);
  const bytes = (await stat(file)).size;
  total += bytes;
  if (bytes > maxBytes) warnings.push(`${name}: ${(bytes / 1048576).toFixed(2)} MiB exceeds per-model budget`);
  if (extname(file).toLowerCase() === '.glb') {
    const header = Buffer.alloc(12);
    const handle = await import('node:fs/promises').then(m => m.open(file, 'r'));
    try { await handle.read(header, 0, 12, 0); } finally { await handle.close(); }
    if (header.toString('ascii', 0, 4) !== 'glTF') errors.push(`${name}: invalid GLB signature`);
    if (header.readUInt32LE(4) !== 2) errors.push(`${name}: expected GLB version 2`);
    if (header.readUInt32LE(8) !== bytes) errors.push(`${name}: GLB header length differs from file size`);
  } else {
    try {
      const json = JSON.parse(await readFile(file, 'utf8'));
      if (json.asset?.version !== '2.0') errors.push(`${name}: expected glTF version 2.0`);
      for (const buffer of json.buffers || []) {
        if (buffer.uri && !buffer.uri.startsWith('data:') && (buffer.uri.startsWith('/') || buffer.uri.includes('..'))) {
          errors.push(`${name}: unsafe external buffer URI ${buffer.uri}`);
        }
      }
    } catch (e) { errors.push(`${name}: cannot parse glTF JSON: ${e.message}`); }
  }
}
console.log(`Audited ${files.length} models; total ${(total / 1048576).toFixed(2)} MiB (uncompressed source files).`);
for (const warning of warnings) console.warn('WARNING:', warning);
for (const error of errors) console.error('ERROR:', error);
if (errors.length) process.exitCode = 1;
