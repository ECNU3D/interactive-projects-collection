/**
 * NpcManager.ts —— NPC 注册、就近交互检测、更新｜文档 02 §8.2
 */
import * as THREE from 'three/webgpu';
import { model } from '../core/Assets';
import { Npc, type NpcDef } from './Npc';

export class NpcManager {
  npcs: Npc[] = [];
  private byId = new Map<string, Npc>();

  add(def: NpcDef): Npc {
    const npc = new Npc(def);
    this.npcs.push(npc);
    this.byId.set(def.id, npc);
    return npc;
  }

  get(id: string): Npc | undefined {
    return this.byId.get(id);
  }

  /** 最近的可交互 NPC（简单球体距离判断，不进 BVH） */
  nearest(playerPos: THREE.Vector3, maxR = Infinity): { npc: Npc; dist: number } | null {
    let best: Npc | null = null;
    let bd = maxR;
    for (const n of this.npcs) {
      if (n.def.talkable === false || !n.group.parent) continue;
      const d = n.group.position.distanceTo(playerPos);
      const r = (n.def.radius ?? 3.5) + 1.2;
      if (d < r && d < bd) {
        bd = d;
        best = n;
      }
    }
    return best ? { npc: best, dist: bd } : null;
  }

  update(dt: number, t: number, playerPos: THREE.Vector3): void {
    for (const n of this.npcs) {
      if (!n.group.parent || !n.group.visible) continue;
      const d = n.group.position.distanceTo(playerPos);
      n.update(dt, t, d);
      if (d < 12 && !n.talking) n.faceToward(playerPos, dt * 0.6);
    }
  }
}

/**
 * Crowd.ts —— 群众 NPC（instanced）：天丁枪林、力士、列队神仙｜文档 02 §2
 */
export class Crowd {
  mesh: THREE.InstancedMesh;
  count: number;
  private base: THREE.Matrix4[] = [];

  constructor(geometry: THREE.BufferGeometry, material: THREE.Material, transforms: THREE.Matrix4[]) {
    material.vertexColors = geometry.hasAttribute('color');
    if (material instanceof THREE.MeshStandardNodeMaterial && geometry.userData.guard) {
      material.color.lerp(new THREE.Color(0xffffff), .64);
    }
    this.mesh = new THREE.InstancedMesh(geometry, material, transforms.length);
    this.mesh.castShadow = this.mesh.receiveShadow = true;
    this.count = transforms.length;
    transforms.forEach((m, i) => {
      this.mesh.setMatrixAt(i, m);
      this.base.push(m.clone());
    });
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  /** 待机呼吸（整体轻微浮动，极慢） */
  update(t: number): void {
    const m = new THREE.Matrix4();
    for (let i = 0; i < this.count; i += 3) {
      // 每 3 个动一个，省 CPU
      m.copy(this.base[i]);
      m.elements[13] += Math.sin(t * 0.5 + i) * 0.03;
      this.mesh.setMatrixAt(i, m);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

/** 庭臣与守将使用 Blender 库中的单材质网格，每支队列一次提交。 */
export function crowdFigureGeometry(h = 2.2, guard = false): THREE.BufferGeometry {
  const source = model(guard ? 'CourtGuard' : 'CourtRetainer')?.getObjectByProperty('isMesh', true);
  if (!(source instanceof THREE.Mesh)) throw new Error('缺少天庭队列模型');
  const geometry = source.geometry.clone();
  const scale = h / (guard ? 1.76 : 1.7);
  geometry.userData.guard = guard;
  return geometry.scale(scale, scale, scale);
}
