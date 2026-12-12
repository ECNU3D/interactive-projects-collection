import * as THREE from 'three/webgpu';
import { positionGeometry, positionLocal, sin, smoothstep, time, vec3 } from 'three/tsl';
import { model } from '../../core/Assets';

export type PeachSection = 'front' | 'mid' | 'back';
export type PeachLod = 0 | 1 | 2;
export type Tree = 'PeachFront' | 'PeachMid' | 'PeachBack' | 'Pine' | 'Osmanthus';
type GardenPart = `${Tree}${PeachLod}` | 'Meadow' | 'Understory' | 'MossRock' | 'Lotus' | 'Peony' | 'Sedge' | 'Tribute';

type PlantMesh = THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial | THREE.MeshStandardNodeMaterial>;
const library = new Map<GardenPart, PlantMesh>();
let branchMaterial: THREE.MeshStandardNodeMaterial | undefined;

// 实例矩阵先于 positionNode 应用。用实例所在位置错开阵风相位，用模型原高固定根系和地上落花。
function breeze(source: THREE.MeshStandardMaterial, grass: boolean): THREE.MeshStandardNodeMaterial {
  const mat = new THREE.MeshStandardNodeMaterial({
    map: source.map, color: source.color, roughness: source.roughness, metalness: source.metalness,
    vertexColors: source.vertexColors, side: source.side, alphaTest: grass ? 0 : 0.39,
  });
  const phase = positionLocal.x.mul(0.52).add(positionLocal.z.mul(0.36)).add(time.mul(1.45));
  const tip = smoothstep(grass ? 0.03 : 1.6, grass ? 0.32 : 4.8, positionGeometry.y);
  const drift = sin(phase).add(sin(phase.mul(2.31)).mul(0.25)).mul(tip);
  mat.positionNode = positionLocal.add(vec3(0.048, 0, 0.021).mul(drift));
  return mat;
}

/** 所有实例共享 Blender 输出的顶点色、UV 和贴图。枝叶用 alpha 裁剪，避免树冠透明排序和双遍混合。 */
export function plant(name: GardenPart): PlantMesh {
  const cached = library.get(name);
  if (cached) return cached;
  const mesh = model(name)?.children[0];
  if (!(mesh instanceof THREE.Mesh) || !mesh.material.isMeshStandardMaterial) {
    throw new Error(`gardens.glb 缺少网格 ${name}`);
  }
  const mat: THREE.MeshStandardMaterial = mesh.material;
  if (mat.map) mat.map.anisotropy = 4;
  if (mat.map && name !== 'Meadow') {
    mesh.material = branchMaterial ??= breeze(mat, false);
  } else if (name === 'Understory') {
    mesh.material = breeze(mat, true);
  }
  library.set(name, mesh);
  return mesh;
}

const PEACH_NAMES = { front: 'PeachFront', mid: 'PeachMid', back: 'PeachBack' } as const;

/** 园中三段同树花果并存，青小、饱满、紫纹三种果形都在离线建模时烘好。 */
export function peachInstances(section: PeachSection, lod: PeachLod, capacity: number): THREE.InstancedMesh {
  const { geometry, material } = plant(`${PEACH_NAMES[section]}${lod}`);
  const batch = new THREE.InstancedMesh(geometry, material, capacity);
  batch.name = `${PEACH_NAMES[section]}${lod}`;
  batch.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  batch.userData.noCast = lod > 0;
  return batch;
}
