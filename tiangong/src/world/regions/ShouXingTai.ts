/**
 * ShouXingTai.ts —— 区域 C：寿星台 · 炼药炉｜文档 01 §1.2 C
 * 「寿星台上，有千千年不卸的名花；炼药炉边，有万万载常青的瑞草。」
 */
import * as THREE from 'three/webgpu';
import { buildLongevityGarden } from '../../gen/nature/Gardens';
import { buildHall } from '../../gen/arch/Hall';
import type { HallSpec } from '../../gen/arch/params';
import { placeModel } from '../Court';
import type { GameCtx, RegionBuildResult } from '../Region';

export function buildShouXingTai(ctx: GameCtx): RegionBuildResult {
  const group = new THREE.Group();

  // 寿星台：攒尖台亭
  const taiSpec: HallSpec = {
    bays: 3, depths: 3, bayWidth: 4, columnHeight: 5,
    podiumTiers: 2, podiumHeight: 2.6,
    roof: 'zanjian', eaves: 1, finial: 'baozhu',
    dougongSteps: 5, ridgeBeasts: 5, tileColor: 'huang', doorNails: [5, 5],
  };
  const tai = buildHall(taiSpec, { name: '寿星台' });
  tai.group.position.set(-40, 0, 300);
  group.add(tai.group);
  tai.colliders.forEach((b) => ctx.collision.addBox(b.clone().translate(new THREE.Vector3(-40, 0, 300))));

  // 名花：台上团团花簇（千千年不卸）
  group.add(buildLongevityGarden());

  // 炼药炉：青铜大炉 + 瑞草丛
  placeModel(group, 'CloudCenser', 18, .05, 288, 1.92);

  return {
    group,
    npcs: [
      {
        id: 'shouxing',
        name: '寿星',
        region: 'shouxingtai',
        position: new THREE.Vector3(-36, 2.6, 296),
        faceYaw: Math.PI * 0.8,
        radius: 4,
        figure: { height: 2.0, robe: 0xe8d0a0, hat: 'furong', prop: 'staff', bulk: 1.2, ribbon: 1.2, rim: 0xffe9c0 },
        title: '南极老人星',
      },
    ],
    annotations: [
      {
        title: '寿星台 · 炼药炉',
        source: '第 4 回',
        body: '「寿星台上，有千千年不卸的名花；炼药炉边，有万万载常青的瑞草。」全书只有这两句的地方，正好做成两个安静的小景点。',
      },
    ],
  };
}
