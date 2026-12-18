// Node 22.15+    node tests/flags.mjs
// Load the shipped GLBs and test the whole wind envelope without a renderer.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { registerHooks } from 'node:module';

registerHooks({
  resolve(name, context, next) {
    if (name === 'three')
      return { shortCircuit: true, url: new URL('../lib/three.module.js', import.meta.url).href };
    return next(name, context);
  },
});
const THREE = await import('three');
const { Box3, Matrix4, Vector3, Triangle } = THREE;
const { GLTFLoader } = await import('../lib/loaders/GLTFLoader.js');
const { GeoBuilder } = await import('../js/geo.js');
const { buildArchitecture, shopBays } = await import('../js/buildings.js');
const { buildVegetation } = await import('../js/trees.js');

// The canvas only supplies plaque dimensions. Each full-width CJK glyph occupies one em.
globalThis.window = { matchMedia: () => ({ matches: false }) };
const context = new Proxy(
  { measureText: (text) => ({ width: 56 * text.length }) },
  {
    get: (target, key) => target[key] ?? (() => {}),
  },
);
globalThis.document = { createElement: () => ({ getContext: () => context }) };
THREE.TextureLoader.prototype.load = function (url, onLoad) {
  const texture = new THREE.Texture();
  onLoad?.(texture);
  return texture;
};
GLTFLoader.prototype.loadAsync = async function (url) {
  const bytes = await readFile(new URL(url));
  return this.parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), '');
};
let seed = Number(process.env.SEED ?? 121003);
Math.random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;

const scene = new THREE.Scene(),
  objects = [];
function collect(name, geometry, matrix, tree = false) {
  if (!geometry.boundingBox) geometry.computeBoundingBox();
  const bounds = geometry.boundingBox.clone().applyMatrix4(matrix);
  if (tree) bounds.expandByScalar(0.45);
  objects.push({ name, geometry, matrix, bounds, tree });
}
// Keep individual non-instanced props separate before GeoBuilder merges each block.
const bake = GeoBuilder.prototype.bake;
GeoBuilder.prototype.bake = function (geometry, color, opts = {}) {
  const { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1 } = opts;
  const pose = new THREE.Object3D();
  pose.position.set(x, y, z);
  pose.rotation.set(rx, ry, rz);
  pose.scale.set(sx, sy, sz);
  pose.updateMatrix();
  collect(geometry.type, geometry, pose.matrix);
  return bake.call(this, geometry, color, opts);
};
const architecture = await buildArchitecture(scene);
GeoBuilder.prototype.bake = bake;
const plants = await buildVegetation(scene);
const signs = scene.children.filter((m) => m.isMesh && m.geometry.type === 'PlaneGeometry');

// Visit near and distant viewpoints so both detailed geometry and low-detail silhouettes are tested.
const seen = new Set();
function capture(group, tree = false) {
  for (const mesh of group.children) {
    if (tree && !/^(Elm|Willow|Pollard|Peach|Pine)/.test(mesh.name)) continue;
    const matrix = new Matrix4();
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, matrix);
      const key = mesh.name + '/' + matrix.elements.join(',');
      if (seen.has(key)) continue;
      seen.add(key);
      collect(mesh.name, mesh.geometry, matrix.clone(), tree);
    }
  }
}
for (const p of [...signs.map((m) => m.position), ...shopBays]) {
  architecture.update(p);
  capture(scene.getObjectByName('Bianjing'));
}
const eye = new THREE.OrthographicCamera(-275, 275, 275, -275, -280, 280);
for (let x = 205; x < 1030; x += 35) {
  eye.position.set(x, 5, 0);
  plants.update(eye);
  capture(scene.getObjectByName('vegetation'), true);
}
for (const name of ['Shop', 'Brackets', 'Gable', 'FarRoof', 'Willow', 'WillowFar']) {
  assert.ok(
    objects.some((o) => o.name === name),
    'Missing geometry ' + name,
  );
}

const problems = [];
function check(label, box, ignore = () => false) {
  const wind = box.clone().expandByVector(new Vector3(0.45, 0, 0.45));
  for (const object of objects) {
    const { name, geometry, matrix, bounds, tree } = object;
    if (!box.intersectsBox(bounds) || ignore(object)) continue;
    const tri = new Triangle(),
      positions = geometry.attributes.position,
      index = geometry.index;
    const vertex = (v, i) => v.fromBufferAttribute(positions, index ? index.getX(i) : i).applyMatrix4(matrix);
    for (let i = 0; i < (index?.count ?? positions.count); i += 3) {
      vertex(tri.a, i);
      vertex(tri.b, i + 1);
      vertex(tri.c, i + 2);
      if ((tree ? wind : box).intersectsTriangle(tri)) {
        problems.push(label + ' vs ' + name + ' ' + matrix.elements.slice(12, 15).join(','));
        break;
      }
    }
  }
}

const pieces = [];
let flags = 0;
// Poles, ties and the back of a wooden frame intentionally touch their own sign.
// Test them against all other signs, architecture, trees and street furniture.
function mount(sign, { name, geometry, matrix }) {
  if (!name.endsWith('Geometry')) return false;
  const { x, y, z } = sign.worldToLocal(new Vector3().setFromMatrixPosition(matrix));
  const { width: w, height: h } = sign.geometry.parameters;
  const { gap, bracket } = sign.userData;
  const near = (n) => Math.abs(n) < 1e-5;
  if (gap) {
    if (!near(z)) return false;
    if (name === 'BoxGeometry') return near(x + w / 2 + gap / 2) && near(Math.abs(y) - h / 2 + 0.063);
    return near(x + w / 2 + gap) && (name === 'CylinderGeometry' || name === 'SphereGeometry');
  }
  if (name !== 'BoxGeometry') return false;
  if (near(x) && near(y) && near(z + 0.055)) return true;
  if (near(x) && near(z + 0.125) && geometry.parameters.width === 0.046) return true;
  return bracket && near(Math.abs(x) - w * 0.34) && near(y + h * 0.2) && near(z + 0.085 + bracket / 2);
}
for (const sign of signs) {
  sign.updateMatrixWorld();
  const { width: w, height: h } = sign.geometry.parameters;
  const label = sign.name + ' @ ' + sign.position.toArray().join(',');
  const wind = sign.geometry.hasAttribute('aWind');
  // Wind displacements in makeFlag never exceed .5*(.5+.22) normal and .5*.12 tangential.
  const box = wind
    ? new Box3(
        new Vector3(-w / 2 - 0.01, -h / 2 - 0.01, -0.365),
        new Vector3(w / 2 + 0.065, h / 2 + 0.01, 0.365),
      )
    : new Box3(
        new Vector3(-w / 2 - 0.05, -h / 2 - 0.05, -0.096),
        new Vector3(w / 2 + 0.05, h / 2 + 0.05, 0.012),
      );
  pieces.push({ sign, label, box: box.applyMatrix4(sign.matrixWorld) });
  if (wind) {
    flags++;
    const p = new Vector3(-w / 2 - sign.userData.gap, 0, 0).applyMatrix4(sign.matrixWorld);
    const box = new Box3(
      new Vector3(p.x - 0.088, 0.02, p.z - 0.088),
      new Vector3(p.x + 0.088, p.y + h / 2 + 0.17, p.z + 0.088),
    );
    pieces.push({ sign, label: label + ' pole', box });
  }
}
assert.ok(flags >= 18 && signs.length - flags >= 22, 'Missing banners or plaques');
for (const [i, p] of pieces.entries()) {
  check(p.label, p.box, (o) => mount(p.sign, o));
  for (const q of pieces.slice(0, i)) {
    if (p.sign !== q.sign && p.box.intersectsBox(q.box)) problems.push(p.label + ' vs ' + q.label);
  }
}
for (const { bays } of shopBays)
  for (const { x, y, z } of bays) {
    const box = new Box3(new Vector3(x - 0.34, y + 0.04, z - 0.34), new Vector3(x + 0.34, y + 1.87, z + 0.34));
    check('Bay ' + [x, z].join(','), box, (o) => o.name.includes('Far'));
  }
assert.deepEqual(problems, []);
console.log('Passed', flags, 'flags,', signs.length - flags, 'plaques,', shopBays.length * 3, 'shop positions');
