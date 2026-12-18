// 每类人物按距离切换三档 Blender 网格。每帧只提交视野内和近处投影的人物。
import * as THREE from 'three';
import { ROBES, ROBES_RICH, pick } from './palette.js';
import { walkHeight, colliders, BRIDGE, bridgeY, addCollider } from './layout.js';
import { terrainY } from './terrain.js';
import { trunksAtGround } from './trees.js';
import { loadLibrary } from './models.js';
import { peopleMaterials, contactShadows } from './peopleMaterials.js';
import { populateShops, animateShop } from './peopleShops.js';
import { keepClear, updateStreet } from './peopleStreet.js';

let figures;
export async function preparePeople() {
  figures = await loadLibrary('people');
}

// —— 游走区域（n 人数，mix 角色权重覆盖）——
const ZONES = [
  // 郊野
  { n: 14, x0: 25, x1: 295, z0: -7, z1: 7, walkP: 0.85 }, // 官道行人
  { n: 8, x0: 40, x1: 120, z0: -48, z1: -16, mix: 'farm' }, // 田间农夫
  { n: 7, x0: 150, x1: 260, z0: 18, z1: 60, mix: 'farm' },
  { n: 7, x0: 86, x1: 104, z0: 2, z1: 12, walkP: 0.25 }, // 轿队歇脚
  // 汴河码头
  { n: 12, x0: 370, x1: 387, z0: -38.7, z1: -25.5, mix: 'dock', walkP: 0.8 }, // 码头力夫
  { n: 7, x0: 362, x1: 378, z0: -22, z1: -8, walkP: 0.2 }, // 排档歇脚
  { n: 8, x0: 315, x1: 360, z0: 6, z1: 20, walkP: 0.5 }, // 茶肆街
  // 虹桥
  { n: 30, x0: BRIDGE.x0 + 4, x1: BRIDGE.x1 - 4, z0: -4.6, z1: 4.6, walkP: 0.6 }, // 桥上人流
  { n: 8, x0: BRIDGE.x0 + 6, x1: BRIDGE.x1 - 6, z0: -5.2, z1: -4.4, walkP: 0.05, face: -1 }, // 扶栏观船
  { n: 6, x0: 486, x1: 520, z0: -12, z1: -4, walkP: 0.5 }, // 脚店门前
  { n: 10, x0: 488, x1: 552, z0: 4, z1: 14, walkP: 0.7 },
  { n: 6, x0: 370, x1: 386, z0: 2, z1: 12, walkP: 0.6 }, // 西桥头
  // 城门内外
  { n: 10, x0: 620, x1: 700, z0: -6, z1: 6, walkP: 0.9 }, // 穿门人流
  { n: 6, x0: 668, x1: 692, z0: 8, z1: 18, walkP: 0.3, mix: 'tax' }, // 税务所争执
  // 城内
  { n: 38, x0: 700, x1: 940, z0: -9, z1: 9, walkP: 0.85 }, // 大街人流
  { n: 8, x0: 666, x1: 700, z0: -8, z1: 8, walkP: 0.7 }, // 门内广场
  { n: 14, x0: 750, x1: 786, z0: -12, z1: -2, walkP: 0.4 }, // 孙羊正店门前
  { n: 8, x0: 830, x1: 850, z0: -16, z1: -6, walkP: 0.3 }, // 饮子摊
  { n: 5, x0: 852, x1: 862, z0: -14, z1: -8, walkP: 0.15 }, // 卦摊排队
  { n: 8, x0: 845, x1: 860, z0: -60, z1: 60, walkP: 0.8 }, // 十字街南北向
  { n: 8, x0: 900, x1: 940, z0: -14, z1: 6, walkP: 0.5 }, // 赵太丞家候诊
];

// —— 定点人物（位置/朝向固定）——
const FIXED = [
  // 码头监工（发竹签）
  { x: 384, z: -26, yaw: -2.2, role: 'townsman' },
  // 卦摊先生
  { x: 858, z: -13.5, yaw: 0.1, role: 'townsman' },
  // 饮子摊主
  { x: 840, z: -14.2, yaw: 0.2, role: 'townsman' },
  // 孙羊正店门口伙计
  { x: 765, z: -11.5, yaw: 0.3, role: 'worker' },
  { x: 771, z: -11.8, yaw: -0.4, role: 'worker' },
  // 城楼上的更夫
  { x: 654.16, z: -4, yaw: 0.9, role: 'worker', y: 14.47, task: 'watch' },
  // 望火楼下歇脚兵（望火楼在城门内东北侧）
  { x: 691.5, z: 34.5, yaw: 2.2, role: 'worker' },
  // 税吏
  { x: 678, z: 13, yaw: -0.6, role: 'merchant' },
  // 新酒旗下执扇士人（"新酒之谜"旁证）
  { x: 513, z: -9.5, yaw: -0.7, role: 'scholar' },
];

const GUIDES = {
  porter: 0xb35332, boatman: 0x356574, merchant: 0x713a37, keeper: 0x39625a,
  scholar: 0x4d606e, server: 0x886743, worker: 0x826147, woman: 0x995347,
};
const EVERYDAY = [...ROBES, 0x42636b, 0x627586, 0xded2ad, 0xb07045, 0x466857, 0x9b5041];
const ROBE_COLORS = {
  scholar: ROBES_RICH,
  merchant: ROBES_RICH,
  woman: [0xbb655d, 0x74a69a, 0xd49a72, 0xcc9684, 0x9291a4],
  child: [0xa34c37, 0x569483, 0xac773a],
  hu: [0x655044, 0x5d4631, 0x3f534a],
  boatman: [0x617680, 0x425861, 0x845543],
};

function chooseRole(mix) {
  const r = Math.random();
  if (mix === 'farm') return r < 0.7 ? 'farmer' : 'worker';
  if (mix === 'dock' || mix === 'tax') return r < 0.3 ? 'porter' : 'worker';
  if (r < 0.065) return 'porter';
  if (r < 0.31) return 'worker';
  if (r < 0.41) return 'farmer';
  if (r < 0.67) return 'townsman';
  if (r < 0.695) return 'merchant';
  if (r < 0.721) return 'scholar';
  return r < 0.91 ? 'woman' : 'child';
}

function makePerson(role, x, z) {
  const s = role === 'child' ? 0.59 + Math.random() * 0.12 : 0.92 + Math.random() * 0.13;
  return {
    role,
    x,
    z,
    s,
    tx: x,
    tz: z,
    walking: false,
    weight: 0,
    yaw: Math.random() * Math.PI * 2,
    lean: 0,
    phase: Math.random() * 6.28,
    wait: Math.random() * 4,
    seed: Math.random() * 100,
    speed: (0.94 + Math.random() * 0.44) * (role === 'child' ? 1.23 : 1),
    color: new THREE.Color(pick(ROBE_COLORS[role] || EVERYDAY)),
    width: 0.91 + Math.random() * 0.17,
    skin: 0.78 + Math.random() * 0.34,
  };
}

// 按横坐标索引静态障碍。轿队的移动碰撞体和后加入的委托人逐帧另查。
function obstacles() {
  const sectors = new Map();
  function add(x0, x1, item) {
    for (let i = Math.floor(x0 / 10); i <= Math.floor(x1 / 10); i++) {
      if (!sectors.has(i)) sectors.set(i, []);
      sectors.get(i).push(item);
    }
  }
  const count = colliders.length;
  for (const b of colliders) add(b.x0 - 0.25, b.x1 + 0.25, b);
  for (const p of trunksAtGround) add(p.x - p.radius - 0.25, p.x + p.radius + 0.25, p);
  const inside = (b, x, z) => x > b.x0 - 0.25 && x < b.x1 + 0.25 && z > b.z0 - 0.25 && z < b.z1 + 0.25;
  return (x, z) => {
    if (walkHeight(x, z) === null) return true;
    const sector = sectors.get(Math.floor(x / 10));
    if (sector)
      for (const b of sector) {
        if (b.radius ? (x - b.x) ** 2 + (z - b.z) ** 2 < (b.radius + 0.25) ** 2 : inside(b, x, z))
          return true;
      }
    for (let i = count; i < colliders.length; i++) if (inside(colliders[i], x, z)) return true;
    return false;
  };
}

function towpath(scene, people, blocked) {
  // 最后方接上船头伸至西岸的纤绳。排成长队时随堤岸树根微调脚下位置。
  const line = [new THREE.Vector3(389.2, 1.1, -73.5)];
  for (let k = 0; k < 5; k++) {
    const z0 = -70.65 + 3.46 * k;
    for (let attempt = 0; attempt < 60; attempt++) {
      const x = 388.65 - (attempt % 10) * 0.32;
      const z = z0 + [0, 0.35, -0.35, 0.73, -0.73, 1][Math.floor(attempt / 10)];
      if (blocked(x, z)) continue;
      const p = makePerson('worker', x, z);
      const last = line.at(-1);
      p.task = 'haul';
      p.yaw = Math.atan2(x + 0.24 - last.x, z - last.z);
      p.s = p.width = 1;
      const dx = Math.sin(p.yaw),
        dz = Math.cos(p.yaw);
      line.push(
        new THREE.Vector3(x + 0.254 * dz + 0.46 * dx, groundAt(x, z) + 1.265, z - 0.254 * dx + 0.46 * dz),
      );
      people.push(p);
      break;
    }
  }
  if (line.length < 2) return;
  const rope = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(line), line.length * 5, 0.026, 5),
    new THREE.MeshLambertMaterial({ color: 0x8a7a5a }),
  );
  rope.name = '西岸纤绳';
  scene.add(rope);
}

function groundAt(x, z) {
  if (x >= BRIDGE.x0 && x <= BRIDGE.x1 && Math.abs(z) < BRIDGE.deckHalfW) return bridgeY(x) + 0.026;
  if (x >= 369 && x <= 395 && z >= -39 && z <= -25) return 0.5;
  return terrainY(x, z);
}

// 委托交谈位置前留出一条通道，避免穿行的路人遮挡委托人。
function nearGuide(x, z, guide) {
  return x > guide.x - 4.6 && x < guide.x + 1.18 && Math.abs(z - guide.z - 0.2) < 1.06;
}

const matrix = new THREE.Matrix4();
const contact = new THREE.Matrix4();
const view = new THREE.Matrix4();
const frustum = new THREE.Frustum();
const sphere = new THREE.Sphere(new THREE.Vector3(), 1.55);
const scale = new THREE.Vector3();

function batch(scene, name, materials, capacity) {
  const geometry = figures.get(name);
  if (!geometry?.attributes.color || !geometry.attributes.uv) throw new Error('人物网格不完整 ' + name);
  geometry.setAttribute('stride', new THREE.InstancedBufferAttribute(new Float32Array(capacity * 4), 4));
  geometry.setAttribute('expression', new THREE.InstancedBufferAttribute(new Float32Array(capacity * 3), 3));
  geometry.setAttribute('poseCue', new THREE.InstancedBufferAttribute(new Float32Array(capacity * 4), 4));
  const im = new THREE.InstancedMesh(geometry, materials.surface, capacity);
  im.setColorAt(0, new THREE.Color());
  im.name = name;
  im.customDepthMaterial = materials.depth;
  im.castShadow = !name.endsWith('_2');
  im.receiveShadow = true;
  im.frustumCulled = false;
  im.count = 0;
  im.userData.buffers = [
    im.instanceMatrix,
    im.instanceColor,
    geometry.attributes.stride,
    geometry.attributes.expression,
    geometry.attributes.poseCue,
  ];
  for (const buffer of im.userData.buffers) buffer.setUsage(THREE.DynamicDrawUsage);
  scene.add(im);
  return im;
}

function bridgeSlope(p) {
  if (p.parent && !p.legLength) return 0;
  const onBridge = p.x > BRIDGE.x0 && p.x < BRIDGE.x1 && Math.abs(p.z) < BRIDGE.deckHalfW;
  return onBridge ? (bridgeY(p.x + 0.2) - bridgeY(p.x - 0.2)) / 0.4 : 0;
}

function addShadow(patches, p, matrix, y, feet, slope) {
  if (p.role === 'rider' || (p.parent && !p.legLength)) return;
  if (p.legLength) {
    const h = Math.max(0.36, p.legLength);
    contact.copy(matrix).scale(scale.set(h * 2.25, 1, h * 1.22));
  } else {
    contact.makeScale(1.28 * p.s, 1, 1.13 * p.s);
  }
  contact.elements[1] = slope * contact.elements[0];
  contact.elements[9] = slope * contact.elements[8];
  contact.setPosition(p.x, y + 0.008, p.z);
  patches.setMatrixAt(patches.count++, contact);
  if (p.legLength || !feet) return;
  // 近景脚掌落地时另绘窄阴影，提起的脚不做接触遮蔽。
  for (const side of [-1, 1]) {
    if (side * p.weight * Math.cos(p.phase) > 0.64) continue;
    const x = side * 0.085;
    const z = 0.042 + side * 0.246 * p.weight * Math.sin(p.phase);
    const a = matrix.elements;
    const dx = a[0] * x + a[8] * z,
      dz = a[2] * x + a[10] * z;
    contact.copy(matrix).scale(scale.set(0.29, 1, 0.51));
    contact.elements[1] = slope * contact.elements[0];
    contact.elements[9] = slope * contact.elements[8];
    contact.setPosition(p.x + dx, y + 0.006 + slope * dx, p.z + dz);
    patches.setMatrixAt(patches.count++, contact);
  }
}

export class Crowd {
  constructor(scene) {
    this.scene = scene;
    this.materials = peopleMaterials();
    this.batches = new Map();
    this.quality(1);
    this.externals = [];
    this.guides = [];
    this.street = [];
    const blocked = obstacles();
    this.closed = (x, z) => blocked(x, z) || this.guides.some((g) => nearGuide(x, z, g));
    const people = (this.people = FIXED.map((f) => ({
      ...makePerson(f.role, f.x, f.z),
      ...f,
      fixedY: f.y,
      origYaw: f.yaw,
    })));
    towpath(scene, people, blocked);
    populateShops(people, makePerson, blocked);
    this.vendors = people.filter((p) => p.shop?.kind === 'stall');
    // 保存人群间距，避免同时生成在同一点或穿入摊位。
    for (const zone of ZONES) {
      for (let i = 0; i < zone.n; i++) {
        for (let tries = 0; tries < 48; tries++) {
          const x = zone.x0 + Math.random() * (zone.x1 - zone.x0);
          const z = zone.z0 + Math.random() * (zone.z1 - zone.z0);
          if (keepClear(x, z) || blocked(x, z) || people.some((p) => (p.x - x) ** 2 + (p.z - z) ** 2 < 0.9))
            continue;
          const p = makePerson(chooseRole(zone.mix), x, z);
          p.home = zone;
          p.browse = Math.random() > (zone.walkP ?? 0.6);
          if (!p.browse) p.wait *= 0.22;
          if (zone.face) p.yaw = zone.face > 0 ? 0 : Math.PI;
          people.push(p);
          break;
        }
      }
    }

    const shuttle = (role, a, b, speed, wait, lean) => {
      const p = makePerson(role, ...a);
      p.shuttle = { points: [a, b], next: 1, wait, lean };
      p.wait = 0;
      p.speed = speed;
      p.lean = lean;
      p.yaw = Math.PI / 2;
      people.push(p);
    };
    shuttle('server', [504, -7.8], [521, -7.5], 1.75, 1.4, 0);
    for (const z of [-30.5, -35.5]) shuttle('stevedore', [372.5, z], [387.8, z], 1.25, 0.9, 0.18);
    this.patches = contactShadows((people.length + 64) * 3);
    scene.add(this.patches);
  }

  quality(level) {
    this.near = [7, 12, 16][level] ** 2;
    this.middle = [24, 42, 54][level] ** 2;
    this.range = [123, 160, 205][level];
    this.shadowRadius = [10, 20, 30][level] ** 2;
    this.shopRange = [0.59, 1, 1.32][level];
  }

  addGuide(x, z, role) {
    const guide = makePerson(role, x, z);
    guide.guide = true;
    guide.yaw = role === 'porter' ? -1.06 : -Math.PI / 2;
    guide.origYaw = guide.yaw;
    guide.s = 1;
    guide.color.set(GUIDES[role]);
    addCollider(x - 0.14, x + 0.14, z - 0.14, z + 0.14);
    this.guides.push(guide);
    for (const p of this.people) {
      if (!p.home || !nearGuide(p.x, p.z, guide)) continue;
      const { x0, x1, z0, z1 } = p.home;
      for (let i = 0; i < 48; i++) {
        const nx = x0 + Math.random() * (x1 - x0),
          nz = z0 + Math.random() * (z1 - z0);
        if (keepClear(nx, nz) || this.closed(nx, nz)) continue;
        if (this.people.some((q) => (q.x - nx) ** 2 + (q.z - nz) ** 2 < 0.9)) continue;
        p.x = nx;
        p.z = nz;
        break;
      }
    }
    this.people.push(guide);
    return guide;
  }

  // 由动物队伍的既有路线驱动。
  addExternal(role) {
    const p = makePerson(figures.has(role + '_0') ? role : 'worker', 0, 0);
    if (role.startsWith('bearer')) {
      p.s = p.width = 1;
      p.color.set(0x546979);
      p.bearer = true;
    }
    p.external = true;
    this.people.push(p);
    return this.externals.push(p) - 1;
  }

  setExternal(i, x, z, yaw, walking, opts) {
    const p = this.externals[i];
    if (walking) p.phase += (Math.min(0.12, Math.hypot(x - p.x, z - p.z)) * 5.64) / p.s;
    p.x = x;
    p.z = z;
    p.yaw = yaw;
    p.walking = walking;
    if (opts) {
      p.lean = opts.lean ?? 0;
      p.gesture = opts.gesture ?? 0;
      p.nod = opts.nod ?? 0;
      p.fixedY = opts.fixedY;
      p.look = opts.look;
    }
  }

  // 船工与骑手固定于父物体的局部坐标，继承侧倾、升沉和朝向。
  attach(role, parent, x, y, z, yaw) {
    const p = makePerson(role, 0, 0);
    p.parent = parent;
    p.local = new THREE.Matrix4().makeRotationY(yaw).setPosition(x, y, z);
    this.people.push(p);
    return p;
  }

  update(dt, t, camPos, camera) {
    if (camera) {
      camera.updateMatrixWorld();
      frustum.setFromProjectionMatrix(
        view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
      );
    }
    for (const im of this.batches.values()) im.count = 0;
    this.patches.count = 0;
    updateStreet(this, t, dt, camPos, groundAt);
    for (const p of this.people) {
      if (p.parent) {
        p.parent.updateWorldMatrix(true, false);
        matrix.multiplyMatrices(p.parent.matrixWorld, p.local);
        p.x = matrix.elements[12];
        p.fixedY = matrix.elements[13];
        p.z = matrix.elements[14];
      }
      if (Math.abs(p.x - camPos.x) > this.range) continue;
      if (p.shop && !animateShop(p, t, camPos, this.shopRange, dt)) continue;
      const y = p.fixedY ?? groundAt(p.x, p.z);
      const dx = p.x - camPos.x,
        dz = p.z - camPos.z;
      const d2 = dx * dx + dz * dz + (y + 0.8 - camPos.y) ** 2;
      if (d2 > this.range * this.range) continue;
      // 疾跑或从空中落地时，镜头穿入路人的瞬间不要绘制头颅内侧。
      if (dx * dx + dz * dz < 0.34 ** 2 && camPos.y > y && camPos.y < y + 2.08) continue;
      sphere.center.set(p.x, y + 0.9, p.z);
      sphere.radius = p.legLength ? 2.6 : 1.55;
      if (camera && d2 > this.shadowRadius && !frustum.intersectsSphere(sphere)) continue;

      const projected = p.shop ? d2 * 1.8 : d2;
      const lod = projected < this.near ? 0 : projected < this.middle ? 1 : 2;
      const key = p.role + '_' + lod;
      if (!this.batches.has(key))
        this.batches.set(key, batch(this.scene, key, this.materials, this.people.length));
      const im = this.batches.get(key);
      const i = im.count++;
      if (!p.parent) matrix.makeRotationY(p.yaw).setPosition(p.x, y, p.z);
      matrix.scale(scale.set(p.s * p.width, p.s, p.s));
      im.setMatrixAt(i, matrix);
      im.setColorAt(i, p.color);
      p.weight += (Number(p.walking) - p.weight) * Math.min(1, dt * 9);
      const slope = bridgeSlope(p);
      if (d2 < 30 * 30) addShadow(this.patches, p, matrix, y, d2 < this.near, slope);
      const idle = Math.sin(t * 1.95 + p.seed);
      const lean = p.legLength ?? p.lean + (p.bearer ? 0 : 0.05 * p.weight);
      const turn = p.look ?? 0.19 * Math.sin(t * 0.9 + p.seed);
      im.geometry.attributes.stride.setXYZW(
        i,
        Math.sin(p.phase) * p.weight,
        Math.cos(p.phase) * p.weight,
        lean,
        idle,
      );
      im.geometry.attributes.expression.setXYZ(i, turn, p.skin, slope / p.s);
      const handsFull =
        p.role === 'merchant' || p.role === 'server' || p.role === 'keeper' || p.role === 'woman';
      const action = p.bearer ? -2 : (p.gesture || 0) * (handsFull ? -1 : 1);
      const left = p.role === 'boatman' || p.role === 'scholar';
      const grip = p.task === 'haul' ? 2 : left ? -1 : 1;
      im.geometry.attributes.poseCue.setXYZW(i, action, p.nod || 0, p.shop?.interior ? 1 : 0, grip);
    }
    this.patches.visible = this.patches.count > 0;
    if (this.patches.visible) {
      const buffer = this.patches.instanceMatrix;
      buffer.clearUpdateRanges();
      buffer.addUpdateRange(0, this.patches.count * 16);
      buffer.needsUpdate = true;
    }
    for (const im of this.batches.values()) {
      im.visible = im.count > 0;
      if (!im.visible) continue;
      for (const buffer of im.userData.buffers) {
        buffer.clearUpdateRanges();
        buffer.addUpdateRange(0, im.count * buffer.itemSize);
        buffer.needsUpdate = true;
      }
    }
  }
}
