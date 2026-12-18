import * as THREE from 'three';
import { GeoBuilder } from './geo.js';

const brass = 0xe39844,
  red = 0xae3424,
  wood = 0x682814;
const batched = (gb) => gb.buildMeshes({ chunks: false, cull: false, shadows: false }).children[0];

function carp(side) {
  const g = new GeoBuilder();
  const color = side < 0 ? 0xff9833 : 0xff5530;
  const y = -0.39;
  // Translucent paper panels on bamboo ribs, a forked tail and silk tassel.
  g.cyl(0.002, 0.002, -y, brass, { y: y / 2 });
  g.sphere(0.102, color, { y, sx: 1.57, sz: 0.75, w: 24, h: 14 });
  for (let i = -3; i <= 3; i++) {
    const radius = 0.103 * Math.sqrt(1 - (i * 0.23) ** 2);
    const rib = new THREE.TorusGeometry(radius, 0.0024, 4, 24);
    g.bake(rib, 0xffda74, { x: i * 0.037, y, ry: Math.PI / 2, sx: 0.75 });
    rib.dispose();
  }
  for (const d of [-1, 1]) {
    g.sphere(0.048, red, {
      x: -0.19,
      y: y + d * 0.045,
      rz: -d * 0.61,
      sx: 1.95,
      sy: 0.79,
      sz: 0.22,
      w: 10,
      h: 6,
    });
    g.sphere(0.046, color, {
      x: -0.185,
      y: y + d * 0.044,
      z: d * 0.006,
      rz: -d * 0.61,
      sx: 1.74,
      sy: 0.53,
      sz: 0.28,
    });
    g.sphere(0.021, 0xfff5ae, { x: 0.104, y: y + 0.021, z: d * 0.057, w: 10, h: 7 });
    g.sphere(0.013, 0x27100c, { x: 0.106, y: y + 0.022, z: d * 0.071, w: 10, h: 7 });
    g.sphere(0.038, 0xffce51, {
      x: -0.015,
      y: y - 0.027,
      z: d * 0.079,
      rz: 0.39,
      sx: 1.43,
      sy: 0.57,
      sz: 0.16,
    });
  }
  g.sphere(0.033, red, { x: -0.02, y: y + 0.093, rz: 0.26, sx: 1.8, sz: 0.38 });
  g.cyl(0.004, 0.004, 0.065, 0xe47830, { y: y - 0.13 });
  g.sphere(0.019, brass, { y: y - 0.153 });
  g.cyl(0.009, 0.021, 0.102, red, { y: y - 0.221 });
  const fish = batched(g);
  fish.material = new THREE.MeshBasicMaterial({
    vertexColors: true,
    color: new THREE.Color(2.95, 2.6, 1.92),
  });
  fish.position.set(side * 0.24, 1.69, 0.064);
  fish.rotation.y = side < 0 ? 0 : Math.PI;
  return fish;
}

export function twinCarp(scene) {
  const g = new GeoBuilder();
  g.cyl(0.025, 0.035, 1.79, wood, { y: 0.895, seg: 10 });
  g.cyl(0.07, 0.16, 0.11, wood, { y: 0.055, seg: 10 });
  g.box(0.83, 0.033, 0.04, wood, { y: 1.7, z: 0.035 });
  g.sphere(0.05, brass, { y: 1.81 });
  for (const side of [-1, 1]) {
    g.sphere(0.032, brass, { x: side * 0.416, y: 1.7, z: 0.035 });
    g.box(0.26, 0.021, 0.023, brass, { x: side * 0.09, y: 1.6, rz: side * 0.785 });
  }
  const stand = batched(g);
  stand.position.set(375.33, 0, -8.25);
  stand.rotation.y = -Math.PI / 2;
  const a = carp(-1),
    b = carp(1);
  stand.add(a, b);
  scene.add(stand);
  return {
    stand,
    update(t) {
      a.rotation.z = 0.083 * Math.sin(2.1 * t);
      b.rotation.z = 0.083 * Math.sin(2.1 * t + 0.52);
      a.rotation.y = 0.21 * Math.sin(t * 1.4);
      b.rotation.y = Math.PI - 0.23 * Math.sin(t * 1.4 + 0.78);
    },
  };
}
