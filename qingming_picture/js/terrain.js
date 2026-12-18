// 地形：大地、汴河水面、缓坡、天光
import * as THREE from 'three';

import { WORLD, RIVER } from './layout.js';
import { skyDome } from './daylight.js';
import { pathMaterial, bianRiver } from './surfaces.js';

// ---- 简易值噪声 ----
function hash2(x, y) {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
}
export function noise2(x, y) {
  const ix = Math.floor(x),
    iy = Math.floor(y);
  const fx = x - ix,
    fy = y - iy;
  const sx = fx * fx * (3 - 2 * fx),
    sy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy),
    b = hash2(ix + 1, iy);
  const c = hash2(ix, iy + 1),
    d = hash2(ix + 1, iy + 1);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}

// 地面高度（纯视觉；行走高度见 layout.walkHeight）
export function terrainY(x, z) {
  let y = 0;
  // 汴河河槽
  if (x > RIVER.bank0 && x < RIVER.bank1) {
    // Water never climbs the hills at either end of the map. Irregular banks
    // preserve the flat towpaths while varying the submerged beach width.
    const jitter = 1.3 * Math.sin(0.079 * z) + 0.8 * Math.sin(0.49 * z + 0.67) + 0.58 * Math.sin(z * 1.13);
    const t0 = Math.min(1, (x - RIVER.bank0) / (9 + jitter));
    const t1 = Math.min(1, (RIVER.bank1 - x) / (9 - 0.76 * jitter));
    const t = Math.min(t0, t1);
    return RIVER.bedY * (t < 1 ? t * t * (3 - 2 * t) : 1);
  }
  // 远处缓坡与起伏
  const az = Math.abs(z);
  if (az > 150) {
    const edge = THREE.MathUtils.smoothstep(Math.abs(x - 436), 48, 91);
    y += edge * (az - 150) * (0.05 + noise2(x * 0.02, z * 0.02) * 0.04);
  }
  if (x < -20) y += (-20 - x) * 0.04;
  if (x > 1000) y += (x - 1000) * 0.04;
  if (az > 24 && !(x > RIVER.bank0 - 8 && x < RIVER.bank1 + 8)) {
    y += noise2(x * 0.05, z * 0.05) * 0.55 * Math.min(1, (az - 24) / 30);
  }
  return y;
}

export function buildTerrain(scene) {
  const W = WORLD.x1 - WORLD.x0,
    D = WORLD.z1 - WORLD.z0 + 410;
  const segX = 309,
    segZ = 217;
  const geo = new THREE.PlaneGeometry(W, D, segX, segZ);
  geo.rotateX(-Math.PI / 2);
  geo.translate(WORLD.x0 + W / 2, 0, 0);

  const pos = geo.attributes.position;

  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    // One-metre cells at the waterline, broad cells elsewhere.
    const col = i % (segX + 1);
    const x =
      col <= 117
        ? -80 + col * 4
        : col <= 133
          ? 388 + col - 117
          : col <= 149
            ? 404 + (col - 133) * 4
            : col <= 165
              ? 468 + col - 149
              : 484 + (col - 165) * 4;
    const z = pos.getZ(i);
    pos.setX(i, x);
    pos.setY(i, terrainY(x, z));
    uv.setXY(i, x, z);
  }
  geo.computeVertexNormals();
  const ground = new THREE.Mesh(geo, pathMaterial());
  ground.receiveShadow = true;
  ground.name = 'ground';
  scene.add(ground);
  const water = bianRiver(scene, terrainY);

  // ---- 天空 ----
  scene.add(skyDome());

  return { ground, water };
}
