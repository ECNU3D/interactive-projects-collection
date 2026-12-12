/**
 * QiTianFu.ts —— 区域 L：齐天大圣府（第三层 · 家 · 出生点）｜文档 01 §1.2 L
 *
 * 「在蟠桃园右首，起一座齐天大圣府，府内设个二司：一名安静司，一名宁神司。」
 * 全新落成，崭新，气派，空的。这是本作最大的冷笑话，且完全出自原著。
 */
import * as THREE from 'three/webgpu';
import { buildCourtGarden } from '../../gen/nature/Gardens';
import { addCourt, placeModel } from '../Court';
import { buildHall } from '../../gen/arch/Hall';
import type { HallSpec } from '../../gen/arch/params';
import { courtyard } from '../../gen/arch/PalaceKit';
import type { GameCtx, RegionBuildResult } from '../Region';

const CX = 310;
const CZ = 90;

export function buildQiTianFu(ctx: GameCtx): RegionBuildResult {
  const group = new THREE.Group();

  // 正厅（气派、崭新、空）
  const mainSpec: HallSpec = {
    bays: 5, depths: 3, bayWidth: 5.5, columnHeight: 7,
    podiumTiers: 1, podiumHeight: 1.6,
    roof: 'xieshan', eaves: 1, finial: null,
    dougongSteps: 5, ridgeBeasts: 5, tileColor: 'huang', doorNails: [7, 7],
  };
  const main = buildHall(mainSpec, { name: '齐天大圣府' });
  main.group.position.set(CX, 0, CZ - 30);
  group.add(main.group);
  main.colliders.forEach((b) => ctx.collision.addBox(b.clone().translate(new THREE.Vector3(CX, 0, CZ - 30))));

  // 二司：东西配房，各挂一块匾
  for (const [dx, name] of [[-26, '安静司'], [26, '宁神司']] as const) {
    const sideSpec: HallSpec = {
      bays: 3, depths: 1, bayWidth: 4.5, columnHeight: 4.5,
      podiumTiers: 1, podiumHeight: 0.8,
      roof: 'xuanshan', eaves: 1, finial: null,
      dougongSteps: 3, ridgeBeasts: 3, tileColor: 'huang-lv-jianbian', doorNails: [5, 5],
    };
    const side = buildHall(sideSpec, { name });
    side.group.position.set(CX + dx, 0, CZ - 28);
    group.add(side.group);
    side.colliders.forEach((b) => ctx.collision.addBox(b.clone().translate(new THREE.Vector3(CX + dx, 0, CZ - 28))));
  }

  // 院中案几：御酒二瓶、金花十朵（第 4 回五斗星君送任时所赐，没动过）
  addCourt(group, CX, CZ);
  placeModel(group, 'TributeTable', CX, 0.05, CZ - 12);
  ctx.collision.addBox(new THREE.Box3(new THREE.Vector3(CX - 1.5, 0, CZ - 12.6), new THREE.Vector3(CX + 1.5, 1, CZ - 11.4)));
  group.add(buildCourtGarden(CX, CZ));

  const walls = courtyard();
  walls.position.set(CX, 0, CZ + 16);
  group.add(walls);
  const barrier = (x0: number, z0: number, x1: number, z1: number) => ctx.collision.addBox(
    new THREE.Box3(new THREE.Vector3(CX + x0, 0, CZ + z0), new THREE.Vector3(CX + x1, 3.5, CZ + z1)),
  );
  barrier(-35.4, -44.4, 35.4, -43.6);
  barrier(-35.4, 15.6, -3, 16.4);
  barrier(3, 15.6, 35.4, 16.4);
  barrier(-35.4, -44, -34.6, 16);
  barrier(34.6, -44, 35.4, 16);

  return {
    group,
    npcs: [
      {
        id: 'anjing-sili',
        name: '安静司仙吏',
        region: 'qitian-fu',
        position: new THREE.Vector3(CX - 26, 0.8, CZ - 24),
        faceYaw: Math.PI,
        radius: 3.2,
        figure: { height: 1.9, robe: 0x9ab8c8, hat: 'furong', prop: 'none', bulk: 0.95, rim: 0xc8d8e8 },
        title: '齐天府二司',
      },
      {
        id: 'ningshen-sili',
        name: '宁神司仙吏',
        region: 'qitian-fu',
        position: new THREE.Vector3(CX + 26, 0.8, CZ - 24),
        faceYaw: Math.PI,
        radius: 3.2,
        figure: { height: 1.9, robe: 0xc8a8b8, hat: 'furong', prop: 'none', bulk: 0.95, rim: 0xe8d0d8 },
        title: '齐天府二司',
      },
      {
        id: 'taibai-jinxing',
        name: '太白金星',
        region: 'qitian-fu',
        position: new THREE.Vector3(CX - 8, 0, CZ + 6),
        faceYaw: Math.PI / 2,
        radius: 4,
        figure: { height: 2.2, robe: 0xf0e8d8, hat: 'furong', prop: 'scroll', bulk: 1.05, ribbon: 1.5, rim: 0xffe9c0 },
        title: '传旨天使',
      },
    ],
    annotations: [
      {
        title: '齐天大圣府',
        source: '第 4 回',
        body: '「玉帝即命工干官——张、鲁二班——在蟠桃园右首，起一座齐天大圣府，府内设个二司：一名安静司，一名宁神司。」玉帝给一只闹事的猴子建了座府，府里两个部门，一个叫安静，一个叫宁神。',
      },
      { title: '御酒金花', source: '第 4 回', body: '五斗星君送任时「赐御酒二瓶，金花十朵」。就放在案上，没动过。' },
    ],
  };
}
