// Pack Blender GLBs in place using lossless meshoptimizer streams.
// Refuse to write until every buffer has passed a byte-for-byte round trip.
import { readFileSync, writeFileSync, renameSync } from 'node:fs';
import assert from 'node:assert/strict';
import { MeshoptEncoder } from './meshopt_encoder.mjs';
import { MeshoptDecoder } from '../lib/meshopt_decoder.module.js';

const EXT = 'EXT_meshopt_compression';
const pad = (n) => (n + 3) & ~3;
const u32 = (n) => {
  const b = Buffer.alloc(4);
  b.writeUInt32LE(n);
  return b;
};
function chunk(src, type) {
  const n = pad(src.length);
  return Buffer.concat([u32(n), Buffer.from(type), src, Buffer.alloc(n - src.length, 32)]);
}
await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready]);
for (const name of ['architecture', 'people', 'boats', 'botany', 'shops']) {
  if (process.argv.length > 2 && !process.argv.slice(2).includes(name)) continue;
  const file = new URL('../assets/' + name + '.glb', import.meta.url);
  const src = readFileSync(file),
    end = 20 + src.readUInt32LE(12);
  const doc = JSON.parse(src.subarray(20, end).toString());
  if (doc.extensionsRequired?.includes(EXT)) continue;
  const bin = src.subarray(end + 8);
  assert.equal(doc.buffers.length, 1);
  const packed = [];
  let offset = 0;
  for (const [i, view] of doc.bufferViews.entries()) {
    const refs = doc.accessors.filter((a) => a.bufferView === i);
    assert.equal(refs.length, 1);
    const count = refs[0].count;
    const byteStride = view.byteLength / count;
    const start = view.byteOffset ?? 0;
    const raw = bin.subarray(start, start + view.byteLength);
    const mode = view.target === 34963 ? 'INDICES' : 'ATTRIBUTES';
    const data = MeshoptEncoder.encodeGltfBuffer(raw, count, byteStride, mode);
    const check = Buffer.alloc(raw.length);
    MeshoptDecoder.decodeGltfBuffer(check, count, byteStride, data, mode);
    assert.ok(check.equals(raw), name + ' failed round trip');
    view.buffer = 1;
    view.extensions = {
      [EXT]: { buffer: 0, byteOffset: offset, byteLength: data.length, byteStride, count, mode },
    };
    packed.push(data, Buffer.alloc(pad(data.length) - data.length));
    offset += pad(data.length);
  }
  doc.buffers[0].extensions = { [EXT]: { fallback: true } };
  doc.buffers.unshift({ byteLength: offset });
  (doc.extensionsUsed ??= []).push(EXT);
  (doc.extensionsRequired ??= []).push(EXT);
  const json = chunk(Buffer.from(JSON.stringify(doc)), 'JSON');
  const data = chunk(Buffer.concat(packed), 'BIN\0');
  const out = Buffer.concat([src.subarray(0, 8), u32(12 + json.length + data.length), json, data]);
  const temp = new URL(file.href + '.tmp');
  writeFileSync(temp, out);
  renameSync(temp, file);
  console.log(name, doc.meshes.length, 'meshes', src.length, '->', out.length, 'bytes');
}
