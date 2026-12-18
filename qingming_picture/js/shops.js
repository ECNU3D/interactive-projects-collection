import * as THREE from 'three';
import { loadLibrary } from './models.js';

export async function loadShops(models) {
  for (const [name, geometry] of await loadLibrary('shops')) models.set(name, geometry);
}

// Paper lamps and a local warm fill let the recesses read without one point light per shop.
export function shopMaterial() {
  const material = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.63,
    side: THREE.DoubleSide,
  });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 displayPoint;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n displayPoint=position;');
    shader.fragmentShader =
      'varying vec3 displayPoint;\n' +
      shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `
      vec3 p=displayPoint;
      float lampX=min(abs(abs(p.x)-3.95),abs(abs(p.x)-.91));
      vec3 d=vec3(lampX,p.y-2.49,p.z-2.18);
      float paper=step(abs(d.y),.163)*step(abs(d.z),.149)*step(.52,diffuseColor.g);
      float pool=1./(1.+dot(d,d)*.81);
      float grain=fract(sin(dot(floor(p.xy*380.+p.z*67.),vec2(11.81,79.14)))*3442.3);
      diffuseColor.rgb*=.936+grain*.12;
      totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.77,.47)*(.18+.33*pool+paper*1.27);
    `,
      );
  };
  return material;
}

const businesses = {
  Wine: [270, 330, 344, 506, 528, 541, 560, 731, 768, 838],
  Silk: [718, 744, 814, 830],
  Herbs: [680, 700, 796, 872, 924],
  Goods: [716, 729, 742, 810, 884],
};
const types = Object.keys(businesses);
export function furnish(put, shops) {
  for (const s of shops) {
    const kind = types.find((k) => businesses[k].includes(s.x)) ?? types[Math.abs(Math.round(s.x * 7 + s.z)) % 4];
    s.kind = kind;
    const shape = { sx: s.width / 10, sy: s.sy, sz: s.depth / 8, ry: s.yaw, max: Math.min(s.range, 44) };
    put('ShopInteriorLights', s.x, s.baseY, s.z, shape);
    // Scale around the countertop so goods never float or cover salespeople's faces.
    const h = { Silk: 0.87, Wine: 0.81, Herbs: 0.68, Goods: 0.93 }[kind];
    put('ShopInterior' + kind, s.x, s.baseY + 1.2825 * s.sy * (1 - h), s.z, { ...shape, sy: s.sy * h });
  }
}
