import * as THREE from 'three/webgpu';
import { normalMap, positionWorld, texture, time, vec2 } from 'three/tsl';

const maps = new Map<string, THREE.Texture>();
const loader = new THREE.TextureLoader();

export async function loadSurfaces(): Promise<void> {
  await Promise.all(['slabs', 'slabs-n', 'slabs-n-r', 'jade', 'timber', 'waves', 'clouds'].map(async name => {
    const map = await loader.loadAsync(`${import.meta.env.BASE_URL}textures/${name}.jpg`);
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    if (name === 'slabs' || name === 'jade' || name === 'timber') map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = name.startsWith('slabs') ? 8 : 2;
    maps.set(name, map);
  }));
}

export function surface(name: string): THREE.Texture {
  return maps.get(name)!;
}

let stone: THREE.MeshStandardNodeMaterial;
export function pavement(): THREE.Material {
  return stone ??= new THREE.MeshStandardNodeMaterial({
    color: 0xf2f0e7, map: surface('slabs'), normalMap: surface('slabs-n'),
    normalScale: new THREE.Vector2(.68, .68), roughnessMap: surface('slabs-n-r'),
    roughness: .9, metalness: .045,
  });
}

export function water(river = false): THREE.MeshStandardNodeMaterial {
  const mat = new THREE.MeshStandardNodeMaterial({
    color: river ? 0x244868 : 0x1e6c6b, roughness: .145, metalness: .31,
    envMapIntensity: 1.35, emissive: river ? 0x12305a : 0x061d19,
  });
  const uv = positionWorld.xz.mul(.104);
  const a = texture(surface('waves'), uv.add(time.mul(vec2(.021, -.01))));
  const b = texture(surface('waves'), uv.mul(1.87).sub(time.mul(vec2(.013, .023))));
  mat.normalNode = normalMap(a.xyz.add(b.xyz).mul(.5), vec2(.72, .72));
  return mat;
}

