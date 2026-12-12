/**
 * YaoChi.ts —— 区域 M：瑶池宝阁（第三层）｜文档 01 §1.2 M
 *
 * 「那里铺设得齐齐整整，却还未有仙来。」
 * 一场即将开始、而你没被邀请的宴会。全场最强的情绪场。
 */
import * as THREE from 'three/webgpu';
import { buildFigure } from '../../npc/Figure';
import { buildLotusGarden } from '../../gen/nature/Gardens';
import { addPonds, placeModel, repeatModel } from '../Court';
import { buildHall } from '../../gen/arch/Hall';
import type { HallSpec } from '../../gen/arch/params';
import { buildSeatCard } from '../RegionKit';
import type { GameCtx, RegionBuildResult } from '../Region';

const CX = -290;
const CZ = -60;

/** 蟠桃会宾客名单（第 5 回，可直接读） */
const GUESTS = ['三清', '四帝', '五方五老', '五斗星君', '上八洞天仙', '中八洞神仙', '下八洞地仙'];

export function buildYaoChi(ctx: GameCtx): RegionBuildResult {
  const group = new THREE.Group();

  addPonds(group, CX, CZ);

  // 宝阁（瑶台铺彩结，宝阁散氤氲）
  const spec: HallSpec = {
    bays: 7, depths: 3, bayWidth: 5.5, columnHeight: 8.5,
    podiumTiers: 2, podiumHeight: 2.8,
    roof: 'xieshan', eaves: 2, finial: 'baozhu',
    dougongSteps: 7, ridgeBeasts: 7, tileColor: 'huang', doorNails: [9, 7],
  };
  const hall = buildHall(spec, { name: '瑶池宝阁' });
  hall.group.position.set(CX, 0, CZ - 20);
  group.add(hall.group);
  hall.colliders.forEach((b) => ctx.collision.addBox(b.clone().translate(new THREE.Vector3(CX, 0, CZ - 20))));

  // 九凤丹霞扆（御座屏风）+ 八宝紫霓墩 + 五彩描金桌 + 千花碧玉盆（第 5 回陈设）
  placeModel(group, 'PhoenixThrone', CX, hall.floorY, CZ - 24.1, .77);
  const stools = Array.from({ length: 4 }, (_, i) =>
    new THREE.Matrix4().makeTranslation(CX - 4.05 + i * 2.7, hall.floorY, CZ - 21.4));
  repeatModel(group, 'SilkStool', stools);
  const desktop = .937;
  const tables: THREE.Matrix4[] = [];
  const basins: THREE.Matrix4[] = [];
  for (let i = 0; i < 3; i++) {
    const x = CX + (i - 1) * 3.5;
    tables.push(new THREE.Matrix4().makeTranslation(x, hall.floorY, CZ - 19));
    basins.push(new THREE.Matrix4().makeTranslation(x, hall.floorY + desktop, CZ - 19));
    ctx.collision.addBox(new THREE.Box3(
      new THREE.Vector3(x - 1.5, hall.floorY, CZ - 19.6),
      new THREE.Vector3(x + 1.5, hall.floorY + desktop, CZ - 18.4),
    ));
  }
  repeatModel(group, 'JadeBasin', basins);
  group.add(buildLotusGarden(CX, CZ));

  // 七案在两边列席，留空正中丹陛。每张名牌单独取最近点，与桌案同向。
  const guests = GUESTS.map((name, i) => {
    const side = i % 2 === 0 ? -1 : 1;
    const yaw = -side * Math.PI * .32;
    const x = CX + side * 11.6, z = CZ + 1.5 + Math.floor(i / 2) * 4.5;
    const placement = new THREE.Object3D();
    placement.position.set(x, .05, z);
    placement.rotation.y = yaw;
    placement.updateMatrix();
    tables.push(placement.matrix);
    ctx.collision.addPlaced([
      new THREE.Box3(new THREE.Vector3(-1.5, 0, -.6), new THREE.Vector3(1.5, desktop, .6)),
    ], placement);
    const card = buildSeatCard(name);
    card.position.set(x, .05 + desktop + .3, z);
    card.rotation.y = yaw;
    group.add(card);
    return card;
  });
  repeatModel(group, 'WritingDesk', tables);

  // 避开台基最外一层与池畔石沿，酿酒官身后留出通道。
  const jars = Array.from({ length: 8 }, (_, i) =>
    new THREE.Matrix4().makeTranslation(CX + 22.6, .05, CZ - 4 + i * 3.5));
  repeatModel(group, 'WineJar', jars);

  // 王母远景：最深处，远远的一个轮廓，不可接近不可对话（文档 01 §2.1）
  const wangmu = buildFigure({ height: 2.25, robe: 0xe8d8f0, hat: 'huantiao', ribbon: 1.8 }, 'wangmu').group;
  wangmu.position.set(CX, hall.floorY, CZ - 23);
  group.add(wangmu);

  return {
    group,
    npcs: [
      { id: 'zaojiu-xianguan', name: '造酒仙官', region: 'yaochi', position: new THREE.Vector3(CX + 20, 0, CZ - 4), faceYaw: -Math.PI / 2, radius: 3.2, figure: { height: 2.0, robe: 0x8a6a4a, hat: 'furong', prop: 'none', bulk: 1.05, rim: 0xe8d0a8 }, title: '瑶池酿酒' },
      { id: 'panzao-lishi', name: '盘糟力士', region: 'yaochi', position: new THREE.Vector3(CX + 20, 0, CZ + 6), faceYaw: -Math.PI / 2, radius: 3, figure: { height: 2.2, robe: 0x7a6a5a, hat: 'none', prop: 'none', bulk: 1.35, rim: 0xc8b898 }, title: '瑶池杂役' },
      { id: 'yunshui-daoren', name: '运水道人', region: 'yaochi', position: new THREE.Vector3(CX + 16, 0, CZ + 12), faceYaw: -Math.PI / 2, radius: 3, figure: { height: 2.0, robe: 0x6a7a8a, hat: 'none', prop: 'none', bulk: 1, rim: 0xb8c8d8 }, title: '瑶池杂役' },
      { id: 'shaohuo-tongzi', name: '烧火童子', region: 'yaochi', position: new THREE.Vector3(CX + 16, 0, CZ - 3), faceYaw: -Math.PI / 2, radius: 3, figure: { height: 1.4, robe: 0xa88a6a, hat: 'bun', prop: 'none', bulk: 0.85, rim: 0xe8c8a0 }, title: '瑶池杂役' },
    ],
    interactables: guests.map((card, i) => ({
      id: i === 0 ? 'read-seats' : 'read-seats-' + i,
      position: card.position.clone(),
      radius: 4.6,
      prompt: '看席位牌 · ' + GUESTS[i],
      action: (c) => c.events.emit('pick-peach', '五方五老、三清四帝、五斗星君……一排排看下去，没有「齐天大圣」。'),
    })),
    annotations: [
      {
        title: '瑶池宝阁',
        source: '第 5 回',
        body: '「琼香缭绕，瑞霭缤纷，瑶台铺彩结，宝阁散氤氲。」铺设得齐齐整整，却还未有仙来。席位牌上写着五方五老、三清四帝的名字——没有你的。',
      },
      { title: '席位牌', body: '席位牌装置为本作设计；宾客名单据第 5 回。', selfAuthored: true },
    ],
  };
}
