import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile, copyFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const output = path.join(root, 'public/background-removal');
const version = '1.7.0';
const base = `https://staticimgly.com/@imgly/background-removal-data/${version}/dist/`;
const keys = ['/models/isnet_quint8', '/onnxruntime-web/ort-wasm-simd-threaded.wasm', '/onnxruntime-web/ort-wasm-simd-threaded.mjs'];
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex');

async function download(name) {
  const response = await fetch(new URL(name, base), { signal: AbortSignal.timeout(60000) });
  if (!response.ok) throw new Error(`Could not download background-removal asset: HTTP ${response.status}`);
  return Buffer.from(await response.arrayBuffer());
}

await mkdir(output, { recursive: true });
let manifest;
try { manifest = JSON.parse(await readFile(path.join(output, 'resources.json'), 'utf8')); }
catch { manifest = JSON.parse((await download('resources.json')).toString('utf8')); }
const selected = {};
let downloaded = 0;
for (const key of keys) {
  const resource = manifest[key];
  if (!resource?.chunks?.length) throw new Error(`Missing background-removal resource: ${key}`);
  selected[key] = resource;
  for (const chunk of resource.chunks) {
    if (!/^[a-f0-9]{64}$/.test(chunk.name) || chunk.hash !== chunk.name) throw new Error('Invalid asset filename');
    const target = path.join(output, chunk.name);
    let bytes = await readFile(target).catch(() => null);
    if (!bytes || hash(bytes) !== chunk.hash) {
      bytes = await download(chunk.name);
      if (hash(bytes) !== chunk.hash) throw new Error('Background-removal asset checksum mismatch');
      await writeFile(target, bytes);
      downloaded++;
    }
  }
}
await writeFile(path.join(output, 'resources.json'), JSON.stringify(selected));
await copyFile(path.join(root, 'node_modules/@imgly/background-removal/LICENSE.md'), path.join(output, 'LICENSE.md'));
console.log(`Background-removal assets ready (${downloaded} downloaded chunks).`);
