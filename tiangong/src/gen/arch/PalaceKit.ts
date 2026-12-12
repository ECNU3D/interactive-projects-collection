/**
 * Blender 构件的局部原点在柱脚、檐口或构件中心，尺寸以米计。
 * 同一建筑内按构件合批。各地殿宇共用网格与材质，只复制实例矩阵。
 */
import * as THREE from 'three/webgpu';
import { Staircase } from '../../player/Collision';
import { surface } from '../../core/Surfaces';
import { model } from '../../core/Assets';
import { buildPlaque } from './Column';
import { buildPodium } from './Podium';
import { marbleMaterial, dougongMaterial } from './materials';

const parts = new Map<string, THREE.Mesh>();
const finishes = new Map<string, THREE.MeshStandardMaterial>();
const glazes = new Map<number, THREE.MeshStandardMaterial>();

export function palacePart(name: string): THREE.Mesh {
  const key = 'TG' + name;
  let part = parts.get(key);
  if (!part) {
    const node = model(key)?.children[0];
    if (!(node instanceof THREE.Mesh)) throw new Error('palaces.glb 缺少构件 ' + key);
    if (node.geometry.attributes.uv && !name.startsWith('Tiles')) {
      const finish = name === 'Steps' || name === 'Rail' || name === 'Wall' ? 'jade' : 'timber';
      if (!finishes.has(finish)) {
        const mat = node.material.clone() as THREE.MeshStandardMaterial;
        mat.map = surface(finish);
        mat.color.setScalar(finish === 'jade' ? 1.23 : 1.04);
        mat.roughness = finish === 'jade' ? .48 : .45;
        finishes.set(finish, mat);
      }
      node.material = finishes.get(finish)!;
    }
    part = node;
    parts.set(key, part);
  }
  return part;
}

function glazeFor(source: THREE.Mesh, tint: number) {
  let mat = glazes.get(tint);
  if (mat) return mat;
  mat = (source.material as THREE.MeshStandardMaterial).clone();
  mat.color.setHex(tint);
  if (mat.map) mat.map.anisotropy = 4;
  if (mat.normalMap) mat.normalMap.anisotropy = 4;
  glazes.set(tint, mat);
  return mat;
}

export class PalaceKit {
  private batches = new Map<string, { name: string; tint?: number; matrices: THREE.Matrix4[] }>();

  add(name: string, x: number, y: number, z: number, sx = 1, sy = sx, sz = sx, yaw = 0, tint?: number): void {
    const key = name + (tint ?? '');
    let batch = this.batches.get(key);
    if (!batch) {
      batch = { name, tint, matrices: [] };
      this.batches.set(key, batch);
    }
    batch.matrices.push(new THREE.Matrix4().makeRotationY(yaw)
      .scale(new THREE.Vector3(sx, sy, sz)).setPosition(x, y, z));
  }

  roof(style: 'Hip' | 'Gable' | 'Pyramid' | 'Open' | 'Apron', y: number, w: number, d: number, color: number, guardians = 3) {
    const h = d / 14;
    this.add('Tiles' + style, 0, y, 0, w / 28, h, h, 0, color);
    this.add('Frame' + style, 0, y, 0, w / 28, h, h);
    this.add('Crest' + style, 0, y, 0, w / 28, h, h);
    if (style !== 'Apron') {
      const ridge = { Hip: 7.45, Gable: 10.4, Pyramid: 0, Open: 14 }[style];
      const stop = style === 'Gable' ? .51 : 1;
      const size = Math.min(1.65, h, w / 21);
      for (const a of [-1, 1]) for (const b of [-1, 1]) {
        const yaw = Math.atan2(a * (14 - ridge) * w / 28 / stop, b * 7 * h);
        for (let i = 0; i < guardians; i++) {
          // 与 Blender 的翼角剖面一致。脊兽高度按各自位置单独求值。
          const t = .074 + i * (.41 / Math.max(6, guardians));
          const lift = (1 - t / stop) ** 2 * (style === 'Open' ? .19 : 1);
          const x = (14 - (14 - ridge) * t / stop + .44 * lift) * w / 28;
          const z = (7 * (1 - t) + .33 * lift) * h;
          const rise = (4.8 * (.53 * t + .47 * t * t) + 1.12 * lift + .322) * h;
          this.add('Beast', a * x, y + rise, b * z, size, size * 1.35, size, yaw);
        }
      }
    }
    return 4.8 * h;
  }

  stairs(width: number, height: number, top: number, run: number, reverse = false): Staircase {
    const flights = Math.max(1, Math.round(height / 2));
    const s = reverse ? -1 : 1;
    for (let i = 0; i < flights; i++) {
      this.add('Steps', 0, height * (1 - (i + 1) / flights), s * (top + run * i / flights),
        width / 6, height / 1.6 / flights, run / 3.3 / flights, reverse ? Math.PI : 0);
    }
    return stairCollider(width, height, top, run, reverse);
  }

  lamp(x: number, y: number, z: number, scale: number) {
    this.add('Lantern', x, y, z, scale);
    this.add('Silk', x, y, z, scale);
  }

  rail(x: number, y: number, z: number, span: number, yaw: number) {
    const n = Math.max(1, Math.round(span / 2.5));
    for (let i = 0; i < n; i++) {
      const offset = ((i + .5) / n - .5) * span;
      this.add('Rail', x + Math.cos(yaw) * offset, y, z - Math.sin(yaw) * offset, span / n / 2.5, 1, 1, yaw);
    }
  }

  build(group: THREE.Group) {
    for (const { name, tint, matrices } of this.batches.values()) {
      const source = palacePart(name);
      const material = tint == null ? source.material : glazeFor(source, tint);
      let mesh: THREE.Mesh;
      if (matrices.length > 1) {
        const batch = new THREE.InstancedMesh(source.geometry, material, matrices.length);
        matrices.forEach((mat, i) => batch.setMatrixAt(i, mat));
        mesh = batch;
      } else {
        mesh = new THREE.Mesh(source.geometry, material);
        mesh.applyMatrix4(matrices[0]);
      }
      mesh.name = source.name;
      if (name === 'Beast' || name === 'Silk' || name === 'Rail') mesh.userData.noCast = true;
      group.add(mesh);
    }
  }
}

// 同一座建筑的近、远模型共同遵循观察相机，避免光源相机反复切换几何。
export class BuildingLOD extends THREE.LOD {
  override update(camera: THREE.Camera) {
    if ((camera as THREE.PerspectiveCamera).isPerspectiveCamera) super.update(camera);
  }
}

function stairCollider(width: number, height: number, top: number, run: number, reverse: boolean) {
  return new Staircase(reverse).set(
    new THREE.Vector3(-width / 2, 0, reverse ? -top - run : top),
    new THREE.Vector3(width / 2, height, reverse ? -top : top + run),
  );
}

export function gateColliders(scale: number) {
  return [
    ...[false, true].map(reverse => stairCollider(13.8 * scale, 3 * scale, 15.2 * scale, 5.94 * scale, reverse)),
    new THREE.Box3(new THREE.Vector3(-28, 0, -15.2).multiplyScalar(scale),
      new THREE.Vector3(28, 3, 15.2).multiplyScalar(scale)),
  ];
}

export function buildSkyGate(scale: number, blue: boolean, label: string) {
  const root = new THREE.Group();
  const body = new PalaceKit();
  const detail = new PalaceKit();
  const color = blue ? 0x4e95b5 : 0x469573;
  const slab = new THREE.Mesh(buildPodium(56, 31, 1, 3).geometry, marbleMaterial());
  root.add(slab);
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * 46 / 3;
    body.add('GateColumn', x, 3, 0);
    detail.add('Coil', x, 3, 0);
    if (i < 3) {
      // 一道门洞下设三攒彩枋，留出上方二神立足的通廊。
      for (let j = 0; j < 3; j++) {
        for (const s of [-1, 1]) {
          body.add('Lintel', x + (j + .5) * 46 / 9, 14.25, s * 1.22, 46 / 45, 1.93, 1.5, s > 0 ? 0 : Math.PI);
        }
      }
    }
  }
  const floor = new THREE.Mesh(new THREE.BoxGeometry(49, 1, 9), dougongMaterial());
  floor.position.y = 30.5;
  root.add(floor);
  for (const s of [-1, 1]) {
    for (const x of [-22.8, -15.3, 0, 15.3, 22.8]) {
      detail.add('Column', x, 31, s * 2.97, 1.1, .69, 1.1);
    }
    for (const x of [-23, -7.67, 7.67, 23]) {
      detail.lamp(x, 30.45, s * 3.52, 2.35);
    }
    for (const x of [-19.05, -11.5, -3.83, 3.83, 11.5, 19.05]) {
      detail.add('Lintel', x, 31, s * 3, 1.535, .69, 2.28, s > 0 ? 0 : Math.PI);
    }
    for (const x of [-17.5, 17.5]) detail.rail(x, 3, s * 14.92, 19.6, s > 0 ? 0 : Math.PI);
  }
  // 一块双面匾，底部伸入正中门洞。
  const plaque = buildPlaque(label, 11.9);
  plaque.position.set(0, 25.78, 0);
  root.add(plaque);
  body.roof('Apron', 30.65, 60, 22, color);
  body.roof('Hip', 36.59, 55.3, 17.8, color);
  for (const reverse of [false, true]) detail.stairs(13.8, 3, 15.2, 5.94, reverse);
  body.build(root);
  detail.build(root);
  const far = palacePart(blue ? 'FarGate' : 'FarGreenGate').clone();
  far.userData.noCast = true;
  const lod = new BuildingLOD();
  lod.addLevel(root, 0);
  lod.addLevel(far, 207 * scale, .1);
  const group = new THREE.Group();
  group.add(lod);
  group.scale.setScalar(scale);
  return group;
}

// 齐天府院墙与院门，南向留净宽 6 米的门洞。
export function courtyard() {
  const root = new THREE.Group();
  const kit = new PalaceKit();
  for (let i = 0; i < 14; i++) {
    const x = (i - 6.5) * 5;
    kit.add('Wall', x, 0, -60);
    if (Math.abs(x) > 5) kit.add('Wall', x, 0, 0);
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 12; i++) kit.add('Wall', 35 * s, 0, -2.5 - i * 5, 1, 1, 1, s * Math.PI / 2);
    kit.add('Wall', s * 4.2, 0, 0, .32, 1, 1);
    kit.add('Column', s * 3.43, 0, 0, 1.1, .78, 1.1);
    kit.lamp(s * 3.45, 6.26, 1.16, .82);
    kit.lamp(s * 3.45, 6.26, -1.16, .82);
    kit.add('Lintel', 0, 0, s * .38, 1.41, .78, 1, s > 0 ? 0 : Math.PI);
  }
  const plaque = buildPlaque('齐天府', 3.53);
  plaque.position.set(0, 4.78, 0);
  root.add(plaque);
  kit.roof('Hip', 6.56, 11.9, 5.32, 0xdf9b34);
  kit.build(root);
  return root;
}

