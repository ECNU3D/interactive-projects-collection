/**
 * TianHeDuKou.ts —— 天河渡口（南天门外）｜文档 01 §1.2 A
 * 天蓬元帅驻地。一条横亘云海的星河，八万水兵营寨在岸边。
 * 原著只说他"掌管天河八万水兵"，未写天河形貌 —— 本作自拟（考据栏标注）。
 */
import * as THREE from 'three/webgpu';
import { PalaceKit } from '../../gen/arch/PalaceKit';
import { pavement, water } from '../../core/Surfaces';
import { repeatModel } from '../Court';
import { Crowd, crowdFigureGeometry } from '../../npc/NpcManager';
import type { GameCtx, RegionBuildResult } from '../Region';

export function buildTianHe(ctx: GameCtx): RegionBuildResult {
  const group = new THREE.Group();

  // 天河：一条横贯的星辉水带（发光平面 + 流动噪声）
  const riverGeo = new THREE.PlaneGeometry(1600, 90, 1, 1);
  riverGeo.rotateX(-Math.PI / 2);
  const riverMat = water(true);
  const river = new THREE.Mesh(riverGeo, riverMat);
  river.position.set(0, 0.5, 980);
  group.add(river);

  // 渡台和对岸石堤共用定尺石板，碰撞面与台面高程一致。
  function embankment(width: number, depth: number, top: number, z: number) {
    // 一块闭合网格，按面法向映射，避免远处台面和另贴的石板争深度。
    const paving = new THREE.BoxGeometry(width, 3.5, depth);
    const { position, normal, uv } = paving.attributes;
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i), y = position.getY(i), depthPos = position.getZ(i) + z;
      const u = Math.abs(normal.getX(i)) > .5 ? depthPos : x;
      const v = Math.abs(normal.getY(i)) > .5 ? -depthPos : y;
      uv.setXY(i, u / 7.2, v / 7.2);
    }
    const ground = new THREE.Mesh(paving, pavement());
    ground.position.set(0, top - 1.75, z);
    ground.userData.noCast = true;
    group.add(ground);
    ctx.collision.addBox(new THREE.Box3(
      new THREE.Vector3(-width / 2, top - 3.5, z - depth / 2),
      new THREE.Vector3(width / 2, top, z + depth / 2),
    ));
  }

  // 向岸侧开阶，两翼收住列阵最外侧的水兵。
  const steps = new PalaceKit();
  ctx.collision.addBox(steps.stairs(13, 2, -925, 4.2, true));
  steps.build(group);
  embankment(92, 30, 2, 940);
  const bankY = .92;
  embankment(1460, 36, bankY, 1041);
  const shelf: THREE.Matrix4[] = [];
  for (let i = 0; i < 12; i++) {
    const x = (i - 5.5) * 119;
    shelf.push(new THREE.Matrix4().makeScale(77, 48 + 13 * Math.cos(i), 20).setPosition(x, -.5, 1041));
  }
  repeatModel(group, 'CragFar', shelf);

  // 留出沿水可走的巡营通道，营帐开口朝向渡台。
  const m4 = new THREE.Matrix4();
  const camp: THREE.Matrix4[] = [];
  const lights: THREE.Matrix4[] = [];
  for (let i = 0; i < 40; i++) {
    const x = -700 + i * 36 + Math.sin(i * 13) * 8;
    const z = 1043 + Math.sin(i * 7) * 8;
    camp.push(new THREE.Matrix4().makeRotationY(Math.PI).setPosition(x, bankY, z));
    if (i % 2 === 0) lights.push(new THREE.Matrix4().makeTranslation(x, bankY, 1025));
  }
  repeatModel(group, 'CloudTent', camp);
  repeatModel(group, 'JadeLantern', lights);

  // 水兵剪影两列
  const soldierGeo = crowdFigureGeometry(2.4, true);
  const soldierMat = new THREE.MeshStandardNodeMaterial({ color: 0x3a4a6a, roughness: 0.6 });
  const transforms: THREE.Matrix4[] = [];
  for (let i = 0; i < 16; i++) {
    m4.makeRotationY(Math.PI);
    m4.setPosition(-40 + i * 5.5, 2, 950);
    transforms.push(m4.clone());
  }
  group.add(new Crowd(soldierGeo, soldierMat, transforms).mesh);

  return {
    group,
    npcs: [
      {
        id: 'tianpeng',
        name: '天蓬元帅',
        region: 'tianhe',
        position: new THREE.Vector3(6, 2, 938),
        faceYaw: Math.PI,
        radius: 4.5,
        figure: { height: 3.4, robe: 0x2a4a7a, hat: 'helmet', prop: 'none', bulk: 1.7, rim: 0x9ab8e8 },
        title: '总督天河水军',
      },
    ],
    annotations: [
      {
        title: '天河渡口',
        body: '原著只说天蓬「掌管天河八万水兵」，未写天河形貌。星河、营寨、渡口皆为本作补设。',
        selfAuthored: true,
      },
      {
        title: '天蓬元帅',
        source: '第 8 回自述',
        body: '他此刻还是总督水军的元帅，铠甲齐整——距他贬下界还有一场蟠桃会。这是本作赠送给玩家的一次小小的时间旅行。',
      },
    ],
  };
}
