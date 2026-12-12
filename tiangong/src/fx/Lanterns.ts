import * as THREE from 'three/webgpu';
import { diffuseColor, positionWorld, texture3D, uniform, vec3 } from 'three/tsl';

type Sample = { mesh: THREE.Mesh; height: number; radius: number; power: number; shade: number };

/**
 * 每米一格。R 存放灯火的间接光，G 存放柱脚、树池、灯座周围的环境遮蔽。
 * 地面、柱子、衣甲都能接到光，一次三线性采样代替数十盏逐像素点光。
 */
export function lanternField(scene: THREE.Scene) {
  const w = 128, h = 48;
  const cells = new Uint8Array(w * h * w * 2);
  const map = new THREE.Data3DTexture(cells, w, h, w);
  map.format = THREE.RGFormat;
  map.minFilter = map.magFilter = THREE.LinearFilter;
  map.needsUpdate = true;
  const center = uniform(new THREE.Vector3());
  const strength = uniform(.2);
  const occlusion = uniform(.45);
  const pos = positionWorld.sub(center).div(vec3(w, h, w)).add(.5);
  const data = texture3D(map, pos);
  const radiance = data.r.mul(strength);
  const shadow = data.g.mul(occlusion).oneMinus();
  // 金属的漫反射分量极低，保留一小部分灯笼的镜面反光。
  const light = diffuseColor.rgb.mul(.94).add(.052).mul(vec3(1, .365, .107)).mul(radiance);

  const samples: Sample[] = [];
  let dirty = true;
  // 区域按需加入 scene。只检查新加入的子树，不在帧循环遍历宫殿。
  scene.addEventListener('childadded', ({ child }) => {
    child.traverse(mesh => {
      if (!(mesh instanceof THREE.Mesh)) return;
      if (mesh.material.name === 'CourtSilk') {
        samples.push({ mesh, height: 1.7, radius: 5.2, power: 1, shade: 1.63 });
      } else if (mesh.name === 'TGSilk') {
        samples.push({ mesh, height: -.94, radius: 5.9, power: 1, shade: 0 });
      } else if (mesh.name === 'TGScreen') {
        samples.push({ mesh, height: 3.5, radius: 4, power: .25, shade: 0 });
      } else if (mesh.name === 'TGColumn' || mesh.name === 'TGGateColumn') {
        samples.push({ mesh, height: 0, radius: 0, power: 0, shade: mesh.name === 'TGColumn' ? 2.45 : 4.5 });
      } else if (mesh.name === 'MossRock') {
        samples.push({ mesh, height: 0, radius: 0, power: 0, shade: 4.8 });
      } else return;
      dirty = true;
    });
  });
  const local = new THREE.Matrix4();
  const location = new THREE.Vector3();

  function deposit(x: number, y: number, z: number, r: number, power: number, channel: 0 | 1) {
    if (x < -r || x >= w + r || z < -r || z >= w + r || y < -r || y >= h + r) return;
    const invR2 = 1 / (r * r);
    // 边界留黑，采样到光场以外时钳制到黑色，防止灯火投射到远处。
    for (let k = Math.max(1, Math.floor(z - r)); k <= Math.min(w - 2, z + r); k++) {
      for (let j = Math.max(1, Math.floor(y - r)); j <= Math.min(h - 2, y + r); j++) {
        const yz = (k - z) ** 2 + (j - y) ** 2;
        for (let i = Math.max(1, Math.floor(x - r)); i <= Math.min(w - 2, x + r); i++) {
          const d2 = ((i - x) ** 2 + yz) * invR2;
          if (d2 >= 1) continue;
          const idx = ((k * h + j) * w + i) * 2 + channel;
          const v = power * 255 * (1 - d2) ** 2 / (channel === 0 ? 1 + 6 * d2 : 1);
          cells[idx] = Math.min(255, Math.round(cells[idx] + v));
        }
      }
    }
  }

  function update(at: THREE.Vector3) {
    const origin = center.value;
    if (!dirty && Math.abs(at.x - origin.x) < 12 && Math.abs(at.z - origin.z) < 12 && Math.abs(at.y - origin.y) < 6) return;
    dirty = false;
    origin.set(Math.round(at.x), Math.round(at.y), Math.round(at.z));
    cells.fill(0);
    for (const { mesh, height, radius, power, shade } of samples) {
      // 远景仅是剪影。近景灯位即使在切换前也可用于照亮同位置的台基。
      // 排除未占用的宫殿海动态插槽。
      let p = mesh.parent;
      let skip = false;
      while (p && p !== scene) {
        if (!p.visible && !(p.parent instanceof THREE.LOD)) { skip = true; break; }
        p = p.parent;
      }
      if (skip || !p) continue;
      mesh.updateWorldMatrix(true, false);
      const count = mesh instanceof THREE.InstancedMesh ? mesh.count : 1;
      for (let i = 0; i < count; i++) {
        if (mesh instanceof THREE.InstancedMesh) {
          mesh.getMatrixAt(i, local);
          local.premultiply(mesh.matrixWorld);
        } else local.copy(mesh.matrixWorld);
        location.setFromMatrixPosition(local).sub(origin);
        if (Math.abs(location.x) > w / 2 + 6 || Math.abs(location.z) > w / 2 + 6) continue;
        const x = location.x + w / 2 - .5, y = location.y + h / 2 - .5, z = location.z + w / 2 - .5;
        const scale = local.elements[5];
        if (power) deposit(x, y + height * scale, z, radius, power, 0);
        if (shade) deposit(x, y, z, shade, 1, 1);
      }
    }
    map.needsUpdate = true;
  }
  return { light, shadow, strength, occlusion, update };
}
