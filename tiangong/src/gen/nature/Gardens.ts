/** 庭院花木。坐标在各处庭院的局部空间中，分物种、距离批量绘制。 */
import * as THREE from 'three/webgpu';
import { plant, type Tree } from './PeachTree';

type Plant = Tree | 'PineUnderstory' | 'Peony' | 'Sedge' | 'Tribute' | 'Lotus' | 'MossRock';
type Site = [x: number, z: number, scale: number, yaw: number, height: number];

// 正交的日照阴影相机沿用玩家所见的植被层级，避免它按光源距离切走近景。
class GardenLOD extends THREE.LOD {
  override update(camera: THREE.Camera): void {
    if (camera instanceof THREE.PerspectiveCamera) super.update(camera);
  }
}

class Planting {
  private readonly sites = new Map<Plant, Site[]>();

  add(kind: Plant, x: number, z: number, s: number, yaw: number, y = 0.05): void {
    const list = this.sites.get(kind) ?? [];
    list.push([x, z, s, yaw, y]);
    this.sites.set(kind, list);
  }

  /** 肩部留出土丘的根基，石峰与花丛分列树干两边。 */
  bed(kind: Tree, x: number, z: number, scale: number, a: number, flowers = true): void {
    this.add(kind, x, z, scale, a, 0.05 + scale * 0.15);
    this.add('MossRock', x, z, scale, a);
    for (let i = 0; i < 7; i++) {
      const t = a + i * 2.4;
      const r = (1.35 + 0.35 * Math.sin(t * 4)) * scale;
      const flower = flowers && i % 3 === 2;
      this.add(flower ? 'Peony' : 'Sedge', x + r * Math.cos(t), z + r * Math.sin(t),
        scale * (0.8 + 0.21 * Math.cos(7 * t)), t, 0.05 + scale * 0.04);
    }
  }

  build(x: number, z: number, extent = 0): THREE.Group {
    const root = new THREE.Group();
    root.position.set(x, 0, z);
    if (!this.sites.size) return root;
    const lod = new GardenLOD();
    const levels = [new THREE.Group(), new THREE.Group(), new THREE.Group()];
    const matrix = new THREE.Matrix4();
    const scale = new THREE.Vector3();
    for (const [kind, list] of this.sites) {
      const isTree = kind === 'Pine' || kind === 'Osmanthus' ||
        kind === 'PeachFront' || kind === 'PeachMid' || kind === 'PeachBack';
      for (const level of [0, 1, 2] as const) {
        if (!isTree && level > 0) break;
        const { geometry, material } = plant(isTree ? `${kind}${level}` : kind === 'PineUnderstory' ? 'Pine1' : kind);
        const batch = new THREE.InstancedMesh(geometry, material, list.length);
        batch.name = kind;
        batch.userData.noCast = level > 0 || kind === 'Sedge' || kind === 'Tribute' || kind === 'PineUnderstory';
        list.forEach(([px, pz, s, yaw, y], i) => {
          matrix.makeRotationY(yaw).scale(scale.setScalar(s));
          matrix.setPosition(px, y, pz);
          batch.setMatrixAt(i, matrix);
        });
        batch.computeBoundingSphere();
        levels[level].add(batch);
      }
    }
    lod.addLevel(levels[0], 0);
    lod.addLevel(levels[1], extent + 64, 0.09);
    lod.addLevel(levels[2], extent + 145, 0.08);
    lod.addLevel(new THREE.Group(), extent + 400, 0.08);
    root.add(lod);
    return root;
  }
}

export function buildCourtGarden(cx: number, cz: number): THREE.Group {
  const g = new Planting();
  // 中轴与二司前的行走通道留空。南院以松压景，北院的双桃夹出正厅。
  g.bed('PeachBack', -9.4, -10.2, 1.58, 1.7);
  g.bed('PeachMid', 10.2, -11.8, 1.5, 3.8);
  g.bed('Pine', -16.8, -8.1, 1.36, 1.2);
  g.bed('Pine', 16.7, -6, 1.54, 4.5);
  for (const sign of [-1, 1]) {
    g.bed('Pine', 28.7 * sign, 5, 1.33, 2.3 * sign);
    g.bed('PeachMid', 24 * sign, 8, 1.28, 1.5 * sign);
    g.bed('Pine', 30.8 * sign, -15, 1.16, 0.5 * sign);
    for (let i = 0; i < 5; i++) {
      g.add('Peony', sign * (7.25 + i * 0.65), -8.4 + 0.39 * Math.sin(i * 2.6 + sign),
        0.8 + 0.22 * Math.sin(i * 1.7), i * 5);
    }
  }
  for (let i = 0; i < 10; i++) {
    g.add('Tribute', -1.08 + i * 0.24, -11.6 + 0.034 * Math.sin(i * 3), 1, i * 1.27, 0.989);
  }
  return g.build(cx, cz, 34);
}

export function buildLongevityGarden(): THREE.Group {
  const g = new Planting();
  for (let i = 0; i < 60; i++) {
    const a = i / 60 * Math.PI * 2;
    const r = 3.5 + Math.sin(i * 7) * 1.2;
    // 让开亭门。
    if (Math.abs(Math.cos(a)) < 0.24) continue;
    g.add('Peony', -40 + Math.cos(a) * r, Math.sin(a) * r, 0.92 + Math.sin(i * 3) * 0.3, a * 7, 2.6);
  }
  for (let i = 0; i < 80; i++) {
    const a = i * 2.4;
    const r = 3 + Math.abs(Math.sin(i * 11)) * 6;
    g.add('Sedge', 18 + Math.cos(a) * r, -12 + Math.sin(a) * r, 0.8 + Math.cos(i * 5) * 0.3, a);
  }
  return g.build(0, 300, 44);
}

export function buildLotusGarden(cx: number, cz: number): THREE.Group {
  const g = new Planting();
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 42; i++) {
      const a = i * 2.4 + sign;
      const r = 0.55 + 0.27 * Math.sin(i * 1.72);
      g.add('Lotus', 35 * sign + 10 * Math.cos(a) * r, 3 + 20 * Math.sin(a) * r,
        1.15 + 0.48 * Math.cos(i * 2.76), i * 3.6, 0.17);
    }
  }
  for (const x of [-3, 0, 3]) g.add('Peony', x, -19, 0.82, x * 2.4, 4);
  return g.build(cx, cz, 47);
}

export function buildMoonGarden(cx: number, cz: number): THREE.Group {
  const g = new Planting();
  g.bed('Osmanthus', -26, 18, 1.53, 1.3, false);
  g.bed('Osmanthus', -32, 20, 0.81, 4.4, false);
  return g.build(cx, cz, 40);
}

/** 按各云岛实际台面半径植树，避开轴线、楼座、码头与池岸。 */
export function buildIslandGarden(id: string, x: number, z: number, radius: number): THREE.Group {
  const g = new Planting();
  if (id === 'gongdianhai') {
    // 合并丹墀八个分园。外侧小树只绘制中景轮廓，通道一侧保留花木与山石。
    for (const sign of [-1, 1]) {
      for (let row = 0; row < 4; row++) {
        const cx = sign * 48, cz = row * 83 - 135;
        for (const end of [-1, 1]) {
          const t = row * 1.8 + sign + end * 1.57;
          g.bed('Pine', cx + sign * 3, cz + end * 23, 1.84 + .26 * Math.cos(t), t);
          g.bed('PeachMid', cx - sign * 4, cz + end * 15, 1.49, t + .44, false);
          g.add('PineUnderstory', cx - sign * 5, cz + end * 26, 1.27 + .22 * Math.sin(t), t + .91);
          g.add('PineUnderstory', cx + sign * 6, cz + end * 10, .94, -t);
        }
      }
    }
  } else if (!['pantaoyuan', 'qitian-fu', 'zhanyaotai'].includes(id)) {
    const species = id === 'guanghangong' ? 'Osmanthus' : 'Pine';
    for (const sign of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        const a = -0.64 + i * 0.38 + Math.sin(x + z + i) * 0.085;
        const r = radius * (0.8 + 0.06 * Math.sin(i * 1.9 + x + z));
        let dx = sign * r * Math.cos(a);
        let dz = r * Math.sin(a);
        if (id === 'tianhe') { dx *= 0.85; dz = -radius * 0.44 + 0.44 * dz; }
        if (id === 'yaochi') dx = sign * (radius - 8 - i * 0.8);
        if (id === 'lingxiaodian') dx = sign * (radius - 9 + Math.sin(i * 7));
        if (id === 'dongtianmen' || id === 'xitianmen') [dx, dz] = [dz, dx];
        const limit = Math.min(1, (radius - 4.2) / Math.hypot(dx, dz));
        g.bed(species, dx * limit, dz * limit, 1.2 + Math.cos(i * 1.5 + x + z) * 0.32, a * 4 + sign, species === 'Pine');
      }
    }
  }
  return g.build(x, z, radius);
}
