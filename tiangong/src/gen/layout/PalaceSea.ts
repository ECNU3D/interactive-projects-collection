/**
 * PalaceSea.ts —— 三十三宫七十二殿的布局生成｜文档 02 §3.4
 *
 * 原著只命名了 10 座，其余 95 座未命名 —— 这是程序化生成的合法授权。
 * 算法：主轴 + 递归分形院落；距主轴越远规格越低；固定 seed 保证布局一致。
 * 远处殿宇不生成实体几何——按等级合并为几个 InstancedMesh（等效 impostor 的 draw call 控制）。
 */
import * as THREE from 'three/webgpu';
import type { Collision } from '../../player/Collision';
import { buildHall, farPartName } from '../arch/Hall';
import { palacePart } from '../arch/PalaceKit';
import type { HallSpec } from '../arch/params';

/** 距主轴越远 → 规格越低（文档 02 §3.4 RANK_BY_DISTANCE） */
export function rankByDistance(d: number): Partial<HallSpec> {
  return {
    bays: d < 1 ? 9 : d < 3 ? 7 : 5,
    depths: d < 1 ? 5 : 3,
    eaves: d < 1 ? 2 : 1,
    podiumTiers: d < 1 ? 3 : d < 3 ? 2 : 1,
    dougongSteps: d < 1 ? 9 : d < 3 ? 7 : 5,
    ridgeBeasts: d < 1 ? 9 : d < 3 ? 7 : 5,
    tileColor: d < 2 ? 'huang' : d < 4 ? 'huang-lv-jianbian' : 'lv',
  } as Partial<HallSpec>;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const BASE: HallSpec = {
  bays: 5,
  depths: 3,
  bayWidth: 5.5,
  columnHeight: 8,
  podiumTiers: 1,
  podiumHeight: 2.4,
  roof: 'wudian',
  eaves: 1,
  finial: null,
  dougongSteps: 5,
  ridgeBeasts: 5,
  tileColor: 'huang',
  doorNails: [7, 7],
};

export interface SeaPlacement {
  x: number;
  z: number;
  rotY: number;
  rank: number;
  spec: HallSpec;
}

/**
 * 布局：主轴两侧 L 层院落，极坐标环形排布。
 * @param count 总数（宫 + 殿 = 105）
 */
export function palaceSeaLayout(count = 105, seed = 20260808): SeaPlacement[] {
  const rand = mulberry32(seed);
  const out: SeaPlacement[] = [];
  let ring = 0;
  while (out.length < count) {
    const inRing = Math.min(10 + ring * 8, count - out.length);
    const radius = 130 + ring * 105;
    for (let i = 0; i < inRing; i++) {
      const ang = (i / inRing) * Math.PI * 2 + rand() * 0.25;
      // 主轴（南北向 z）附近留空，给主轴五节点
      const x = Math.cos(ang) * radius * (0.9 + rand() * 0.25);
      const z = Math.sin(ang) * radius * (1.1 + rand() * 0.3);
      if (Math.abs(x) < 70 && z > -450 && z < 450) continue; // 主轴走廊
      const rank = Math.floor(radius / 130);
      out.push({
        x,
        z,
        rotY: Math.atan2(-x, -z) + (rand() - 0.5) * 0.2, // 大致朝向主轴
        rank,
        spec: { ...BASE, ...rankByDistance(rank), seedJitter: rand() } as HallSpec,
      });
    }
    ring++;
  }
  return out;
}

/**
 * 每级远景合成一个实例批次，接近的两座换为完整殿宇。
 * 只在候选发生变化时更新矩阵，不把 105 组细部同时留在场景图中。
 */
export function buildPalaceSea(placements: SeaPlacement[], collision?: Collision) {
  const group = new THREE.Group();
  // 远景殿身靠近时补齐彩枋与槅扇。所有品级共用同一组实例。
  const gallery = palacePart('Gallery');
  const facades = new THREE.InstancedMesh(gallery.geometry, gallery.material, placements.length * 5);
  facades.userData.noCast = true;
  facades.visible = false;
  group.add(facades);
  const bays = Array.from({ length: 5 }, (_, i) =>
    new THREE.Matrix4().makeScale(.96, 7.91, .91).setPosition((i - 2) * 4.8, 2.4, 5.56));
  const transform = new THREE.Matrix4();
  const byRank = new Map<number, SeaPlacement[]>();
  for (const p of placements) {
    const rows = byRank.get(p.rank) ?? [];
    rows.push(p);
    byRank.set(p.rank, rows);
  }
  const banks = [...byRank.values()].map(rows => {
    const spec = rows[0].spec;
    const part = palacePart(farPartName(spec));
    const batch = new THREE.InstancedMesh(part.geometry, part.material, rows.length);
    batch.userData.noCast = true;
    const first = buildHall(spec, { detail: 'low' });
    const slots = [first.group, buildHall(spec, { detail: 'low' }).group];
    for (const slot of slots) slot.visible = false;
    group.add(batch, ...slots);
    // 近景节点会随观察点复用，台阶和台明的碰撞仍应固定在各自岛座上。
    if (collision) {
      const placement = new THREE.Group();
      const platforms = first.colliders.filter(box => box.min.y === 0);
      for (const row of rows) {
        placement.position.set(row.x, 0, row.z);
        placement.rotation.y = row.rotY;
        collision.addPlaced(platforms, placement);
      }
    }
    const size = first.size;
    const scale = new THREE.Vector3(size.width / 29, size.height / (16.9 + (spec.eaves - 1) * 3.29), size.depth / 15.52);
    const matrices = rows.map(p => new THREE.Matrix4().makeRotationY(p.rotY).scale(scale).setPosition(p.x, 0, p.z));
    matrices.forEach((matrix,i) => batch.setMatrixAt(i, matrix));
    batch.computeBoundingSphere();
    const selected: SeaPlacement[] = [];

    return (p: THREE.Vector3) => {
      const dist2 = (a: SeaPlacement) => (p.x - a.x) ** 2 + (p.z - a.z) ** 2 + p.y ** 2;
      const closest = rows.filter(a => dist2(a) < (selected.includes(a) ? 62 : 55) ** 2)
        .sort((a,b) => dist2(a) - dist2(b)).slice(0, slots.length);
      if (Math.abs(p.y) < 112) rows.forEach((row, i) => {
        if (dist2(row) > 182 ** 2 || closest.includes(row)) return;
        for (const bay of bays) facades.setMatrixAt(facades.count++, transform.multiplyMatrices(matrices[i], bay));
      });
      if (selected.length === closest.length && closest.every(a => selected.includes(a))) return;
      selected.splice(0, selected.length, ...closest);
      slots.forEach((slot,i) => {
        const at = selected[i];
        slot.visible = !!at;
        if (!at) return;
        slot.position.set(at.x, 0, at.z);
        slot.rotation.y = at.rotY;
      });
      let n = 0;
      rows.forEach((row,i) => {
        if (!selected.includes(row)) batch.setMatrixAt(n++, matrices[i]);
      });
      batch.count = n;
      batch.instanceMatrix.needsUpdate = true;
    };
  });

  const previous = new THREE.Vector3(Infinity, 0, 0);
  const local = new THREE.Vector3();
  return {
    group,
    lodUpdate(pos: THREE.Vector3) {
      if (pos.distanceToSquared(previous) < 3 ** 2) return;
      previous.copy(pos);
      group.worldToLocal(local.copy(pos));
      facades.count = 0;
      for (const update of banks) update(local);
      facades.visible = facades.count > 0;
      if (facades.visible) {
        facades.instanceMatrix.needsUpdate = true;
        facades.computeBoundingSphere();
      }
    },
  };
}
