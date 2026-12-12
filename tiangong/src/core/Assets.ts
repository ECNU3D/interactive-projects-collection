import * as THREE from 'three/webgpu';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

// 节点名是 Blender 与区域装配之间的接口。共享 BufferGeometry、材质和贴图，
// 实例只复制变换层级。要为单个角色改色时，由调用者克隆相应材质。
const library = new Map<string, THREE.Object3D>();
const files = ['palaces', 'figures', 'gardens', 'court', 'orrery'];

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);

export function loadModelFile(file: string) {
  return loader.loadAsync(`${import.meta.env.BASE_URL}models/${file}.glb`);
}

export async function loadAssets(progress: (s: string) => void): Promise<void> {
  let completed = 0;
  const status = () => progress(`载入殿宇、花木与人物  ${completed} / ${files.length}`);
  status();
  await Promise.all(files.map(async file => {
    const asset = await loadModelFile(file);
    asset.scene.traverse(node => {
      if (node.name && !library.has(node.name)) library.set(node.name, node);
    });
    completed++;
    status();
  }));
}

export function model(name: string): THREE.Group | undefined {
  const original = library.get(name);
  if (!original) return;
  const copy = original.clone();
  if (copy instanceof THREE.Group) return copy;
  const root = new THREE.Group();
  root.name = name;
  root.add(copy);
  return root;
}

export function enableShadows(root: THREE.Object3D): void {
  root.traverse(node => {
    if (!(node instanceof THREE.Mesh)) return;
    const mat = node.material;
    if (mat.transparent || mat.isMeshBasicMaterial || mat.isMeshBasicNodeMaterial) return;
    node.receiveShadow = true;
    if (!node.userData.noCast) node.castShadow = true;
  });
}

