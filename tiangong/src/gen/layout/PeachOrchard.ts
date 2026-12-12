/**
 * PeachOrchard.ts —— 蟠桃园三段布局｜文档 01 §1.2 K / 文档 02 §2
 *
 * 原著三千六百株，分三段各一千二百株：前段三千年一熟 → 后段九千年一熟。
 * 「左右楼台并馆舍，盘空常见罩云霓」——园在云上，四周一圈彩色云霓。
 *
 * 园内保留三段，每段的近、中、远景各一个实例批次。批次只在玩家
 * 移动或画质改变时更新；中远景不进入动态阴影贴图。
 */
import * as THREE from 'three/webgpu';
import { peachInstances, plant, type PeachSection, type PeachLod } from '../nature/PeachTree';
import { QualityManager } from '../../core/Quality';
import { buildHall } from '../arch/Hall';
import type { HallSpec } from '../arch/params';
import {
  color, mix, mx_fractal_noise_float, positionGeometry, positionWorld, smoothstep,
  texture, time, uv, vec2, vec3, vec4,
} from 'three/tsl';

export interface OrchardResult {
  pavilions: ReturnType<typeof buildHall>[];
  group: THREE.Group;
  /** 前、中、后三段沿 +z 展开，中段宽 sectionDepth，首尾延伸到圆形园界。 */
  sectionDepth: number;
  size: number;
  /** 按玩家世界坐标重新分桶 LOD（内部节流，可以每帧调） */
  updateLod(playerWorld: THREE.Vector3): void;
}

const SECTIONS: PeachSection[] = ['front', 'mid', 'back'];
const LODS: PeachLod[] = [0, 1, 2];
// 近景保留独立枝条和桃果，远景收敛到 41 个三角面。
const RANGES = {
  high: [18 ** 2, 79 ** 2, 34 ** 2],
  mid: [15 ** 2, 63 ** 2, 28 ** 2],
  low: [11 ** 2, 42 ** 2, 18 ** 2],
};
const REBUCKET_MOVE = 5;

// 两条游径经过三处摘桃点、两座亭子，坐标系与 PanTaoYuan 一致。
// 同一张距离场既控制林缘退让，也控制草地与浅色土路的过渡。
const TRAILS = [
  [[-99, -143], [-109, -112], [-120, -100], [-93, -80], [-62, -80], [-45, -53],
    [-55, -17], [-20, 8], [0, 0], [40, -28], [65, -12], [68, 18], [90, 59],
    [100, 76], [96, 101], [110, 110], [107, 141]],
  [[-20, 8], [-54, 33], [-87, 41], [-84, 72], [-33, 103], [22, 92], [53, 104], [88, 99], [96, 101]],
];

const RES = 1024;
const indexOf = (x: number, z: number, scale: number) =>
  Math.floor(z * scale + RES / 2) * RES + Math.floor(x * scale + RES / 2);

function traceTrails(scale: number, size: number) {
  // 每级 10 厘米，最远只保留 8 米。离散点的间隔略小于一个纹素。
  const d = new Uint8Array(RES * RES).fill(255);
  const verges: THREE.Matrix4[] = [];
  const r = Math.ceil(8 * scale);
  const stamp = new Uint8Array((2 * r + 1) ** 2);
  let n = 0;
  for (let y = -r; y <= r; y++) {
    for (let x = -r; x <= r; x++) stamp[n++] = Math.min(255, Math.round(Math.hypot(x, y) * 10 / scale));
  }
  for (const trail of TRAILS) {
    const curve = new THREE.CatmullRomCurve3(trail.map(([x, z]) => new THREE.Vector3(x, 0, z).multiplyScalar(size / 300)));
    // 路两侧错落生长的矮草，中心始终留给行人。复用近树的落花草丛批次。
    const steps = Math.ceil(curve.getLength() / 4.8);
    for (let i = 0; i < steps; i++) {
      const p = curve.getPointAt(i / steps);
      const tangent = curve.getTangentAt(i / steps);
      const dx = (i % 2 ? 1 : -1) * (3.7 + 0.71 * Math.sin(13.94 * i));
      p.x += tangent.z * dx;
      p.z -= tangent.x * dx;
      p.y = 0.25;
      const s = 0.52 + 0.17 * Math.cos(4.6 * i);
      verges.push(new THREE.Matrix4().makeRotationY(2.4 * i).scale(new THREE.Vector3(s, s, s)).setPosition(p));
    }
    const points = curve.getSpacedPoints(Math.ceil(curve.getLength() * scale * 1.3));
    for (const p of points) {
      const center = indexOf(p.x, p.z, scale);
      n = 0;
      for (let dz = -r; dz <= r; dz++) {
        const row = center + dz * RES;
        for (let dx = -r; dx <= r; dx++) {
          const i = row + dx;
          d[i] = Math.min(d[i], stamp[n++]);
        }
      }
    }
  }
  return { distance: d, verges };
}

/** 构建时按五层随机格点插值。只在进入时运行，片元着色器不需要实时计算分形噪声。 */
function grassField(seed: number, trail: Uint8Array): Uint8Array {
  const rgba = new Uint8Array(RES * RES * 4);
  const noise = new Float32Array(RES * RES);
  let state = seed;
  for (const [step, weight] of [[128, 0.43], [64, 0.26], [32, 0.18], [8, 0.09], [2, 0.04]]) {
    const w = RES / step + 1;
    const grid = new Float32Array(w * w);
    for (let i = 0; i < grid.length; i++) {
      state = (state * 1664525 + 1013904223) >>> 0;
      grid[i] = state / 4294967296;
    }
    const factors = Array.from({ length: step }, (_, i) => THREE.MathUtils.smoothstep(i, 0, step));
    for (let z = 0; z < RES; z++) {
      const row = Math.floor(z / step) * w;
      const v = factors[z % step];
      for (let x = 0; x < RES; x++) {
        const k = row + Math.floor(x / step);
        const u = factors[x % step];
        const a = grid[k] * (1 - u) + grid[k + 1] * u;
        const b = grid[k + w] * (1 - u) + grid[k + w + 1] * u;
        noise[z * RES + x] += (a * (1 - v) + b * v) * weight;
      }
    }
  }
  for (let i = 0; i < noise.length; i++) {
    const n = noise[i];
    const warmth = noise[(i % RES) * RES + (RES - 1 - Math.floor(i / RES))];
    state = (state * 1664525 + 1013904223) >>> 0;
    const edge = trail[i] - (n - 0.5) * 23 - state / 4294967296 * 6;
    rgba[4 * i] = Math.round(n * 255);
    rgba[4 * i + 1] = Math.round(warmth * 255);
    rgba[4 * i + 2] = Math.round(255 * (1 - THREE.MathUtils.smoothstep(edge, 7, 21)));
    rgba[4 * i + 3] = 255;
  }
  return rgba;
}

/** 一张 RGBA 图记录草色、枯荣、游径和树荫。飞高后仍能看出林冠投下的柔影。 */
function shadeMeadow(mesh: ReturnType<typeof plant>, scale: number, pixels: Uint8Array, placements: Float32Array[]): void {
  for (const matrices of placements) {
    for (let k = 0; k < matrices.length; k += 16) {
      const x = RES * 0.5 + matrices[k + 12] * scale;
      const z = RES * 0.5 + matrices[k + 14] * scale;
      const r = 4.25 * matrices[k + 5] * scale;
      for (let y = Math.max(0, Math.floor(z - r)); y <= Math.min(RES - 1, z + r); y++) {
        for (let i = Math.max(0, Math.floor(x - r)); i <= Math.min(RES - 1, x + r); i++) {
          const f = Math.max(0, 1 - ((y - z) ** 2 + (i - x) ** 2) / (r * r));
          pixels[(y * RES + i) * 4 + 3] *= 1 - 0.56 * f * f;
        }
      }
    }
  }
  const field = new THREE.DataTexture(pixels, RES, RES);
  field.minFilter = field.magFilter = THREE.LinearFilter;
  field.needsUpdate = true;
  const mask = texture(field, positionGeometry.xz.mul(0.5).add(0.5));
  // Blender 草叶贴图交叉旋转、变比并用低频遮罩扭曲，打破远景的棋盘状重复。
  const map = mesh.material.map!;
  const p = uv().add(mask.rg.sub(0.5).mul(0.76));
  const q = vec2(p.x.mul(0.76).sub(p.y.mul(0.61)), p.y.mul(0.76).add(p.x.mul(0.61))).mul(1.63);
  const a = texture(map, p).rgb;
  const b = texture(map, q).rgb;
  const detail = mix(a, b, mask.g.mul(0.7).add(0.15));
  const tint = mix(vec3(0.61, 0.82, 0.85), vec3(1.58, 1.23, 0.91), smoothstep(0.22, 0.78, mask.g));
  const grass = detail.mul(tint).mul(mask.r.mul(1.38).add(0.34));
  const gravel = color(0xcaae81).mul(detail.g.mul(3.55).add(0.18));
  const mat = new THREE.MeshStandardNodeMaterial({ roughness: 0.96, side: THREE.DoubleSide });
  mat.colorNode = mix(grass, gravel, mask.b).mul(mask.a);
  mesh.material = mat;
}

/** 固定种子在圆形园内分段采样。区域密度随草地疏密起伏，亭前及游径留出空地。 */
export function buildPeachOrchard(size = 300, seed = 505, perSection = 400): OrchardResult {
  const group = new THREE.Group();
  const sectionDepth = size / 3;

  let r = seed;
  const rand = () => {
    r = (r * 1664525 + 1013904223) >>> 0;
    return r / 4294967296;
  };

  const radius = size * 0.62;
  const rasterScale = RES / (2 * radius);
  const { distance: trails, verges } = traceTrails(rasterScale, size);
  const meadow = grassField(seed, trails);
  const grove = radius - 8;
  const centers = new Float32Array(perSection * SECTIONS.length * 2);
  let planted = 0;

  /** 每段：基准矩阵（局部坐标）+ 三级 LOD 的 InstancedMesh */
  const sectionData: {
    base: Float32Array; // perSection * 16
    pos: Float32Array; // perSection * 3，用于距离分桶
    meshes: THREE.InstancedMesh[]; // 按 LOD 序
    n: number;
  }[] = [];

  SECTIONS.forEach((sec, si) => {
    const base = new Float32Array(perSection * 16);
    const pos = new Float32Array(perSection * 3);
    const m4 = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const v = new THREE.Vector3();
    const sc = new THREE.Vector3();
    const z0 = si === 0 ? -grove : (si - 1.5) * sectionDepth;
    const z1 = si === 2 ? grove : (si - 0.5) * sectionDepth;
    // 三处采摘点附近保证有垂果低枝，七仙女两侧留出可进入林中的小径。
    const anchors = [[[-116, -95]], [[-8, 18], [-20, 19], [6, 3], [11, 19]], [[104, 113]]][si];
    // 各段独立选择最小株距，边界处共用已有树位。拥挤时逐步缩小，确保株数。
    for (let i = 0; i < perSection; i++) {
      let x: number, z: number;
      let trials = 0;
      for (let attempt = 0; ; attempt++) {
        if (attempt === 0 && i < anchors.length) {
          x = anchors[i][0] * size / 300;
          z = anchors[i][1] * size / 300;
          break;
        }
        if (attempt >= 512) throw new RangeError('桃园尺寸过小，无法留出栽植空间');
        x = (rand() * 2 - 1) * grove;
        z = z0 + rand() * (z1 - z0);
        if (x * x + z * z > grove * grove) continue;
        const id = indexOf(x, z, rasterScale);
        if (trails[id] < 48 || (Math.abs(z - 10) < 6 && Math.abs(x) < 25)) continue;
        if (Math.hypot(x + size * 0.3, z - sectionDepth * 0.4) < 11 ||
            Math.hypot(x - size * 0.28, z - sectionDepth * 0.9) < 11) continue;
        const density = meadow[id * 4] / 255;
        if (rand() > 0.36 + density * 0.94) continue;
        const spacing = Math.max(2.8, 6.55 - 2.05 * density - trials++ * 0.06);
        let clear = true;
        for (let j = 0; j < planted; j++) {
          if ((centers[j * 2] - x) ** 2 + (centers[j * 2 + 1] - z) ** 2 < spacing * spacing) {
            clear = false;
            break;
          }
        }
        if (clear) break;
      }
      centers[planted * 2] = x;
      centers[planted * 2 + 1] = z;
      planted++;
      q.setFromEuler(new THREE.Euler(0, rand() * Math.PI * 2, 0));
      const s = 0.81 + rand() * 0.59;
      sc.set(s, s * (0.86 + rand() * 0.36), s);
      v.set(x, 0.25, z);
      m4.compose(v, q, sc);
      m4.toArray(base, i * 16);
      pos[i * 3] = x;
      pos[i * 3 + 2] = z;
    }

    // 整段的包围球：分桶后每个 mesh 的实例集合会变，包围球必须固定成"整段"，
    // 否则 three 会按首次分桶的实例算出一个过小的球，转身时整段消失。
    const bs = new THREE.Sphere(new THREE.Vector3(0, 2, -size / 2 + si * sectionDepth + sectionDepth / 2), size * 0.8);

    const meshes = LODS.map((lod) => {
      const im = peachInstances(sec, lod, perSection);
      im.count = 0;
      im.boundingSphere = bs;
      im.frustumCulled = true;
      group.add(im);
      return im;
    });

    sectionData.push({ base, pos, meshes, n: perSection });
  });

  // 树下细草、落花近处单独成批。共用同一实例网格，只上传可见范围内的变换。
  const patch = plant('Understory');
  const herbs = new THREE.InstancedMesh(patch.geometry, patch.material, perSection * SECTIONS.length + verges.length);
  herbs.name = 'Understory';
  herbs.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  herbs.userData.noCast = true;
  group.add(herbs);

  // ── LOD 分桶 ──────────────────────────────────────────
  const localPlayer = new THREE.Vector3();
  let lastTier = QualityManager.current.tier;
  let lastBucketAt: THREE.Vector3 | null = null;

  function rebucket(local: THREE.Vector3): void {
    const [near, mid, grass] = RANGES[lastTier];
    herbs.count = 0;
    for (const sd of sectionData) {
      const arrs = sd.meshes.map((m) => m.instanceMatrix.array as Float32Array);
      const counts = [0, 0, 0];
      for (let i = 0; i < sd.n; i++) {
        const dx = sd.pos[i * 3] - local.x;
        const dy = sd.pos[i * 3 + 1] - local.y;
        const dz = sd.pos[i * 3 + 2] - local.z;
        const d = dx * dx + dy * dy + dz * dz;
        const lod = d < near ? 0 : d < mid ? 1 : 2;
        const dst = arrs[lod];
        const so = i * 16;
        const doff = counts[lod] * 16;
        for (let k = 0; k < 16; k++) dst[doff + k] = sd.base[so + k];
        counts[lod]++;
        if (d < grass) {
          const offset = herbs.count++ * 16;
          for (let k = 0; k < 16; k++) herbs.instanceMatrix.array[offset + k] = sd.base[so + k];
        }
      }
      for (let l = 0; l < 3; l++) {
        sd.meshes[l].count = counts[l];
        sd.meshes[l].visible = counts[l] !== 0;
        if (counts[l]) {
          const matrices = sd.meshes[l].instanceMatrix;
          matrices.clearUpdateRanges();
          matrices.addUpdateRange(0, counts[l] * 16);
          matrices.needsUpdate = true;
        }
      }
    }
    for (const verge of verges) {
      const a = verge.elements;
      if ((a[12] - local.x) ** 2 + (a[13] - local.y) ** 2 + (a[14] - local.z) ** 2 < grass) {
        herbs.setMatrixAt(herbs.count++, verge);
      }
    }
    herbs.visible = herbs.count > 0;
    if (herbs.visible) {
      herbs.instanceMatrix.clearUpdateRanges();
      herbs.instanceMatrix.addUpdateRange(0, herbs.count * 16);
      herbs.instanceMatrix.needsUpdate = true;
      herbs.computeBoundingSphere();
    }
  }

  function updateLod(playerWorld: THREE.Vector3): void {
    localPlayer.copy(playerWorld);
    group.worldToLocal(localPlayer);
    if (lastTier === QualityManager.current.tier && lastBucketAt && lastBucketAt.distanceToSquared(localPlayer) < REBUCKET_MOVE * REBUCKET_MOVE) return;
    lastTier = QualityManager.current.tier;
    lastBucketAt = (lastBucketAt ?? new THREE.Vector3()).copy(localPlayer);
    rebucket(localPlayer);
  }

  // 初始从园心分桶，Streaming 初始化后立即切到实际玩家坐标。
  rebucket(new THREE.Vector3(0, 0, 0));

  // 地面：云上果园（淡草色带落花）
  const ground = plant('Meadow').clone();
  ground.scale.setScalar(radius);
  shadeMeadow(ground, rasterScale, meadow, sectionData.map(sd => sd.base));
  ground.userData.noCast = true;
  // 岛上地板已占 y=0.05，草地和根系同高以免共面闪烁。
  ground.position.y = 0.25;
  group.add(ground);

  // 楼台馆舍：两座攒尖亭（前段、后段各一）
  const pavilion: HallSpec = {
    bays: 3, depths: 3, bayWidth: 3.2, columnHeight: 4.2,
    podiumTiers: 1, podiumHeight: 1.1,
    roof: 'zanjian', eaves: 2, finial: 'baozhu',
    dougongSteps: 5, ridgeBeasts: 3, tileColor: 'huang', doorNails: [5, 5],
  };
  const pav1 = buildHall(pavilion, { name: '蟠桃亭' });
  pav1.group.position.set(-size * 0.3, 0, sectionDepth * 0.4);
  group.add(pav1.group);
  const pav2 = buildHall(pavilion, {});
  pav2.group.position.set(size * 0.28, 0, sectionDepth * 0.9);
  pav2.group.rotation.y = Math.PI / 6;
  group.add(pav2.group);

  // 云霓环带：园子四周一圈低矮、缓流的彩色云带（「盘空常见罩云霓」）
  group.add(buildCloudRing(size * 0.62));

  return { group, pavilions: [pav1, pav2], sectionDepth, size, updateLod };
}

/** 彩色云霓环带（虹霓般的云，把园子和外界隔开） */
export function buildCloudRing(radius: number): THREE.Mesh {
  const geo = new THREE.TorusGeometry(radius, radius * 0.09, 12, 96);
  geo.rotateX(Math.PI / 2);
  const mat = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false });
  const n = mx_fractal_noise_float(positionWorld.xz.mul(0.02).add(time.mul(0.008)), 3, 2.0, 0.6);
  const alpha = smoothstep(0.15, 0.6, n).mul(0.55);
  // 五色祥云：沿环带角度渐变（粉→金→紫→青→白）
  const hue = uv().x; // 环带角度（torus UV.x 即绕环参数）
  const c1 = color(0xe8a0a8);
  const c2 = color(0xffe0a0);
  const c3 = color(0xc9b8e0);
  const c4 = color(0xa9cbd6);
  const col = mix(mix(c1, c2, smoothstep(0.0, 0.33, hue)), mix(c3, c4, smoothstep(0.5, 0.95, hue)), smoothstep(0.3, 0.7, hue));
  mat.colorNode = vec4(col, alpha);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = 2;
  mesh.frustumCulled = false;
  return mesh;
}
