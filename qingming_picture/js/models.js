// 每个库仅加载一次，复用 GLB 内的几何数据。材质由各系统按需设置。
import { GLTFLoader } from '../lib/loaders/GLTFLoader.js';

import { MeshoptDecoder } from '../lib/meshopt_decoder.module.js';

const libraries = new Map();
export function loadLibrary(name) {
  if (!libraries.has(name)) {
    const url = new URL('../assets/' + name + '.glb', import.meta.url);
    libraries.set(
      name,
      new GLTFLoader()
        .setMeshoptDecoder(MeshoptDecoder)
        .loadAsync(url.href)
        .then(({ scene }) => {
          const parts = new Map();
          scene.traverse((mesh) => {
            if (!mesh.isMesh) return;
            if (parts.has(mesh.name)) throw new Error('重名模型 ' + name + '/' + mesh.name);
            const geometry = mesh.geometry;
            geometry.computeBoundingSphere();
            geometry.computeBoundingBox();
            parts.set(mesh.name, geometry);
            mesh.material.dispose();
          });
          if (!parts.size) throw new Error('空模型库 ' + name);
          return parts;
        }),
    );
  }
  return libraries.get(name);
}
