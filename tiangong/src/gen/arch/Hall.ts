/**
 * 在原柱网和台明上装配 Blender 资产。屋顶、檐下彩画、镂窗与门扇
 * 每一类均共用 GLB 网格。台基和碰撞尺寸仍与各地的 HallSpec 一致。
 */
import * as THREE from 'three/webgpu';
import { buildPlaque, columnGrid, type DoorHole } from './Column';
import { buildPodium } from './Podium';
import { marbleMaterial, dougongMaterial } from './materials';
import { tileColorOf, type HallSpec } from './params';
import { BuildingLOD, palacePart, PalaceKit } from './PalaceKit';

export interface HallOptions {
  name?: string;
  detail?: 'high' | 'low';
  gilt?: boolean;
}

export interface HallResult {
  group: THREE.Group;
  colliders: THREE.Box3[];
  doorHoles: DoorHole[];
  size: { width: number; depth: number; height: number };
  floorY: number;
}

const forms = { wudian: 'Hip', xieshan: 'Gable', zanjian: 'Pyramid', yingshan: 'Open', xuanshan: 'Open' } as const;

export function farPartName(spec: HallSpec) {
  if (spec.roof === 'zanjian') return ['FarTower', 'FarPavilion', 'FarAlchemy'][spec.eaves - 1];
  if (spec.eaves === 3) return 'FarImperial';
  if (spec.tileColor === 'hei') return 'FarSlate';
  if (spec.tileColor === 'lan') return 'FarMoon';
  if (spec.tileColor === 'lv') return 'FarJade';
  return spec.eaves > 1 ? 'FarDouble' : 'FarGold';
}

export function buildHall(spec: HallSpec, opts: HallOptions = {}): HallResult {
  const group = new THREE.Group();
  const near = new THREE.Group();
  const kit = new PalaceKit();
  const grid = columnGrid(spec);
  const { width: w, depth: d } = grid;
  const { columnHeight: h, podiumHeight: floorY, podiumTiers: tiers } = spec;
  const halfW = w / 2, halfD = d / 2;
  const roofW = w + h * .64, roofD = d + h * .64;
  const topW = w + 6, topD = d + 6;
  const colliders: THREE.Box3[] = [];
  const holes: DoorHole[] = [];
  const openPavilion = spec.roof === 'zanjian' && spec.bayWidth <= 4;
  const solid = (x0: number, z0: number, x1: number, z1: number, bottom = floorY, top = floorY + h) => {
    colliders.push(new THREE.Box3(new THREE.Vector3(x0, bottom, z0), new THREE.Vector3(x1, top, z1)));
  };

  const podium = buildPodium(topW, topD, tiers, floorY);
  near.add(new THREE.Mesh(podium.geometry, marbleMaterial()));
  const grow = Math.max(0, tiers - 1) * 4;
  solid(-topW / 2 - grow, -topD / 2 - grow, topW / 2 + grow, topD / 2 - .29, 0, floorY);
  if (tiers) {
    const rw = topW / 2 - .59, rd = topD / 2 - .59;
    const frontGap = Math.min(spec.bayWidth * (spec.bays >= 7 ? 2.7 : 1.18), rw * 1.5);
    for (const s of [-1, 1]) {
      kit.rail(s * rw, floorY, 0, rd * 2, s * Math.PI / 2);
      kit.rail(s * (rw + frontGap / 2) / 2, floorY, rd, rw - frontGap / 2, 0);
    }
    kit.rail(0, floorY, -rd, rw * 2, Math.PI);
    if (!opts.gilt) {
      colliders.unshift(kit.stairs(frontGap, floorY, topD / 2 - .29, grow + 1.8 * floorY));
    }
  }

  for (const p of grid.positions) {
    const r = Math.min(h / 7, spec.bayWidth / 5);
    kit.add('Column', p.x, floorY, p.z, r, h / 7, r);
    if (opts.gilt) kit.add('Coil', p.x, floorY, p.z, r * .32, h / 26, r * .32);
    if (openPavilion) solid(p.x - .24, p.z - .24, p.x + .24, p.z + .24);
  }

  for (const s of [-1, 1]) {
    let z = -halfD;
    for (const width of grid.depthBays) {
      for (const part of openPavilion ? ['Lintel'] : ['Lintel','Inside']) {
        kit.add(part, halfW * s, floorY, z + width / 2, width / 5, h / 7, h / 7, s * Math.PI / 2);
      }
      z += width;
    }
    if (!openPavilion) solid(halfW * s - .54, -halfD, halfW * s + .54, halfD);

    let x = -halfW;
    for (let i = 0; i < spec.bays; i++) {
      const width = grid.bayWidths[i];
      const portal = s > 0 && Math.abs(i - (spec.bays - 1) / 2) <= (spec.bays >= 7 ? 1 : 0);
      const yaw = s > 0 ? 0 : Math.PI;
      const mid = x + width / 2;
      kit.add('Lintel', mid, floorY, halfD * s, width / 5, h / 7, h / 7, yaw);
      if (!openPavilion) {
        kit.add(portal ? 'Portal' : s > 0 ? 'Screen' : 'Inside', mid, floorY, halfD * s, width / 5, h / 7, h / 7, yaw);
        if (portal) {
          const radius = width * .302;
          holes.push({ x: mid, z: halfD, width: radius * 2, face: 'front' });
          solid(x, halfD - .55, mid - radius, halfD + .45);
          solid(mid + radius, halfD - .55, x + width, halfD + .45);
        } else solid(x, halfD * s - .55, x + width, halfD * s + .55);
      }
      if (s > 0 && (i === 0 || i === spec.bays - 1 || (spec.bays > 5 && i % 2 === 1 && !portal))) {
        kit.lamp(mid, floorY + h * 1.174, halfD + h * .18, h / 6.8);
      }
      x += width;
    }
  }

  let y = floorY + h * 1.2;
  const ceiling = new THREE.Mesh(new THREE.BoxGeometry(w + .5, .34, d + .5), dougongMaterial());
  ceiling.position.y = y - .28;
  near.add(ceiling);
  let width = roofW, depth = roofD;
  const tint = tileColorOf(spec);
  for (let i = 0; i < spec.eaves; i++) {
    const last = i + 1 === spec.eaves;
    const rise = kit.roof(last ? forms[spec.roof] : 'Apron', y, width, depth, tint, spec.ridgeBeasts);
    if (last) {
      y += rise;
    } else {
      const delta = rise * .636;
      // 下檐开口处宽 87.5%，深 50%。内圈墙应接到檐下，不越过外圈翼角。
      const gw = width * .814, gd = depth * .565;
      for (const s of [-1, 1]) {
        const count = spec.bays;
        for (let j = 0; j < count; j++) {
          kit.add('Gallery', gw * ((j + .5) / count - .5), y, s * gd / 2, gw / count / 5,
            delta, depth / 14, s > 0 ? 0 : Math.PI);
        }
        for (let j = 0; j < spec.depths; j++) {
          kit.add('Gallery', gw * s / 2, y, gd * ((j + .5) / spec.depths - .5), gd / spec.depths / 5,
            delta, depth / 14, s * Math.PI / 2);
        }
      }
      y += delta;
      width *= .923;
      depth *= .873;
    }
  }
  if (spec.finial) {
    const scale = Math.max(.78, depth / 17);
    kit.add(spec.finial === 'jinhulu' ? 'Hulu' : 'Moon', 0, y + (spec.roof === 'zanjian' ? 0 : depth / 29), 0, scale);
    y += (spec.finial === 'jinhulu' ? 4.33 : 2.19) * scale;
  }
  kit.build(near);
  if (opts.name) {
    const plaque = buildPlaque(opts.name, Math.min(8.1, spec.bayWidth * (spec.bays >= 7 ? 1.1 : .852)));
    plaque.position.set(0, floorY + h * .963, halfD + h * .138);
    near.add(plaque);
  }

  const source = palacePart(farPartName(spec));
  const far = new THREE.Mesh(source.geometry, source.material);
  far.userData.noCast = true;
  const farRise = 16.9 + (spec.eaves - 1) * 3.29 + (spec.finial === 'jinhulu' ? 2.85 : spec.roof === 'zanjian' ? 1.5 : 0);
  far.scale.set(roofW / 29, y / farRise, roofD / 15.52);
  const lod = new BuildingLOD();
  const range = opts.detail === 'low' ? 71 : Math.max(80, roofW * 3);
  lod.addLevel(near, 0);
  lod.addLevel(far, range, .095);
  group.add(lod);
  return { group, colliders, doorHoles: holes, size: { width: roofW, depth: roofD, height: y }, floorY };
}


/** 文档 02 §3.5：灵霄宝殿定式 */
export const LINGXIAO: HallSpec = {
  bays: 9,
  depths: 5,
  bayWidth: 8.0,
  columnHeight: 14,
  podiumTiers: 3,
  podiumHeight: 8.13, // 故宫三台实测
  roof: 'wudian',
  eaves: 3, // 原文"三檐四簇"
  finial: 'jinhulu', // 原文"大金葫芦顶"
  dougongSteps: 9,
  ridgeBeasts: 10, // 全场唯一 10 兽 + 骑凤仙人
  tileColor: 'huang',
  doorNails: [9, 9], // 原文"金钉攒玉户"
};
