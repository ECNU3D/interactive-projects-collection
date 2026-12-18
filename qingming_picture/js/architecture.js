// Blender 建筑构件库。相同构件共用一个批次，移动到新区域时仅更新可见实例的矩阵。
import * as THREE from 'three';
import { loadLibrary } from './models.js';
import { texture } from './materials.js';
import { loadShops, shopMaterial } from './shops.js';
import { addCollider } from './layout.js';

const loader = new THREE.TextureLoader();

async function repeating(file) {
  const texture = await loader.loadAsync(new URL('../assets/' + file, import.meta.url).href);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 4;
  texture.flipY = false;
  return texture;
}

// UV 的纵向偏移依次选择木纹、筒瓦、灰泥、草苫。跨通道不插值。
// 在一次采样内获得颜色和凹凸，保持整座木楼可以只用一个材质。
function timber(map) {
  const mat = new THREE.MeshStandardMaterial({
    map, vertexColors: true, roughness: .83, side: THREE.DoubleSide,
  });
  mat.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `
      vec4 grainSample = texture2D(map, vMapUv);
      float relief = vMapUv.y < 64.0 ? grainSample.r :
                     vMapUv.y < 128.0 ? grainSample.g :
                     vMapUv.y < 192.0 ? grainSample.b : grainSample.a;
      diffuseColor.rgb *= max(.32, 1.0 + (relief - .80) * 1.8);
    `).replace('#include <normal_fragment_maps>', `
      #include <normal_fragment_maps>
      vec3 dxP = dFdx(-vViewPosition);
      vec3 dyP = dFdy(-vViewPosition);
      vec3 u = cross(dyP, normal);
      vec3 v = cross(normal, dxP);
      float det = dot(dxP, u);
      float deep = vMapUv.y > 64.0 && vMapUv.y < 128.0 ? .085 : .009;
      vec3 emboss = u * dFdx(relief) + v * dFdy(relief);
      normal = normalize(normal - deep * sign(det) * emboss / max(1.e-7, abs(det)));
    `);
  };
  return mat;
}

export async function createArchitecture(scene) {
  const models = new Map();
  const [architecture, atlas] = await Promise.all([
    loadLibrary('architecture'), repeating('architecture.png'), loadShops(models),
  ]);
  for (const [name, geometry] of architecture) models.set(name, geometry);
  const material = timber(atlas);
  const interior = shopMaterial();
  const deck = new THREE.MeshStandardMaterial({
    map: texture('brown_planks_03_Diffuse.webp'),
    normalMap: texture('brown_planks_03_nor_gl.webp', true),
    normalScale: new THREE.Vector2(.68, .68), vertexColors: true,
    color: new THREE.Color(1.62, 1.44, 1.26), roughness: .86,
  });

  const batches = new Map();
  const transform = new THREE.Object3D();
  const compact = window.matchMedia('(pointer: coarse)').matches || navigator.hardwareConcurrency <= 4;
  const detailRange = 62;
  const far = 240;

  function put(name, x, y, z, {
    ry = 0, sx = 1, sy = 1, sz = 1, slope = 0,
    tint = 0xffffff, near = 0, max = far, solid = false,
  } = {}) {
    if (!models.has(name)) throw new Error('缺少建筑构件 ' + name);
    if (!batches.has(name)) batches.set(name, { entries: [] });
    transform.position.set(x, y, z);
    transform.rotation.y = ry;
    transform.scale.set(sx, sy, sz);
    transform.updateMatrix();
    const matrix = transform.matrix.clone();
    // 桥身分段贴合桥面高度，同时保证望柱竖直。
    if (slope) matrix.elements[1] += slope;
    const geometry = models.get(name);
    if (solid) {
      if (!geometry.boundingBox) geometry.computeBoundingBox();
      const box = geometry.boundingBox.clone().applyMatrix4(matrix);
      addCollider(box.min.x, box.max.x, box.min.z, box.max.z);
    }
    const bounds = geometry.boundingSphere.clone().applyMatrix4(matrix);
    bounds.radius += 4;
    batches.get(name).entries.push({
      matrix, color: new THREE.Color(tint), x, z, bounds,
      near, max, shown: false,
    });
  }

  const frustum = new THREE.Frustum();
  const view = new THREE.Matrix4();
  const lastRotation = new THREE.Quaternion();
  let lastAspect = 0;
  let prevX = Infinity, prevZ = Infinity;
  let prevY = Infinity;
  let range = compact ? .59 : 1;
  function quality(level) {
    range = [.59, 1, 1.32][level];
    prevX = Infinity;
  }
  function update(p, camera) {
    const y = p.y || 0;
    const moved = (p.x - prevX) ** 2 + (p.z - prevZ) ** 2 + (y - prevY) ** 2;
    if (moved < 1 && (!camera || (camera.aspect === lastAspect &&
      Math.abs(lastRotation.dot(camera.quaternion)) > .99994))) return;
    prevX = p.x; prevZ = p.z;
    prevY = y;
    if (camera) {
      lastRotation.copy(camera.quaternion);
      lastAspect = camera.aspect;
      camera.updateMatrixWorld();
      frustum.setFromProjectionMatrix(view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    }
    // 保留身后近景的投影。远景改用层高、占地一致的低面数轮廓。
    for (const { entries, mesh } of batches.values()) {
      let dirty = false;
      for (const item of entries) {
        const d2 = (item.x - p.x) ** 2 + (item.z - p.z) ** 2;
        const min = item.near * range;
        const max = item.max < 120 ? item.max * range : item.max;
        const shown = d2 >= min * min && d2 < max * max &&
          (d2 < 28 * 28 || !camera || frustum.intersectsSphere(item.bounds));
        if (shown !== item.shown) dirty = true;
        item.shown = shown;
      }
      if (!dirty) continue;
      let n = 0;
      for (const item of entries) {
        if (!item.shown) continue;
        mesh.setMatrixAt(n, item.matrix);
        mesh.setColorAt(n++, item.color);
      }
      mesh.visible = n > 0;
      mesh.count = n;
      mesh.instanceMatrix.needsUpdate = true;
      if (n) {
        mesh.instanceColor.needsUpdate = true;
        mesh.computeBoundingSphere();
      }
    }
  }

  function build() {
    const group = new THREE.Group();
    group.name = 'Bianjing';
    for (const [name, batch] of batches) {
      const surface = name === 'Deck' ? deck : name.startsWith('ShopInterior') ? interior : material;
      const mesh = new THREE.InstancedMesh(models.get(name), surface, batch.entries.length);
      mesh.name = name;
      mesh.count = 0;
      mesh.visible = false;
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      mesh.castShadow = name !== 'TileEnds';
      mesh.receiveShadow = true;
      group.add(mesh);
      batch.mesh = mesh;
    }
    scene.add(group);
    update({x:30,z:6});
    return { update, quality };
  }
  return { put, build, detailRange };
}
