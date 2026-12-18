// 共享材质：材质通道（贴图 × 顶点色 + 风摆）/ 烟
import * as THREE from 'three';
import { getTexture } from './textures.js';
const cache = new Map();
export function texture(file, data=false) {
  if (!cache.has(file)) {
    const tex=new THREE.TextureLoader().load('assets/'+file);
    tex.wrapS=tex.wrapT=THREE.RepeatWrapping;
    tex.anisotropy=4;
    if (!data) tex.colorSpace=THREE.SRGBColorSpace;
    cache.set(file,tex);
  }
  return cache.get(file);
}


export const uniforms = {
  uTime: { value: 0 },
};

// ---------- 风摆注入 ----------
export function applyWind(mat) {
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uniforms.uTime;
    shader.vertexShader = `
      attribute float aWind;
      uniform float uTime;
    ` + shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      if (aWind > 0.001) {
        float ph = position.x * 0.35 + position.z * 0.27;
        float sway = sin(uTime * 1.35 + ph) * 0.55 + sin(uTime * 2.3 + ph * 1.7) * 0.3 + sin(uTime * 4.1 + ph * 0.6) * 0.15;
        transformed.x += sway * aWind * 0.42;
        transformed.z += cos(uTime * 1.1 + ph) * sway * aWind * 0.18;
        transformed.y -= abs(sway) * aWind * 0.08;
      }`
    );
  };
  return mat;
}

// ---------- 世界主材质（顶点色 + 风摆，无贴图） ----------
export function makeWorldMaterial() {
  return applyWind(new THREE.MeshLambertMaterial({ vertexColors: true }));
}

// ---------- 材质通道 ----------
const CH_TEX = {
  flat: null, tile: 'tile', thatch: 'thatch', wood: 'wood', plaster: 'plaster',
  earthwall: 'earthwall', brick: 'brick', reed: 'reed', lattice: 'lattice', silk: 'silk',
};
const _chCache = {};
export function channelMaterial(name) {
  if (!_chCache[name]) {
    const texName = CH_TEX[name] ?? null;
    const mat = new THREE.MeshLambertMaterial({
      vertexColors: true,
      map: texName ? getTexture(texName) : null,
    });
    if (name==='wood') {
      mat.map=texture('brown_planks_03_Diffuse.webp');
      mat.normalMap=texture('brown_planks_03_nor_gl.webp',true);
      mat.normalScale.set(.57,.57);
      mat.color.setRGB(3.0,3.36,4.05);
    }
    _chCache[name] = applyWind(mat);
  }
  return _chCache[name];
}

// ---------- 炊烟粒子材质 ----------
export function makeSmokeMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: uniforms.uTime,
      uColor: { value: new THREE.Color(0xaba088) },
    },
    vertexShader: `
      uniform float uTime;
      attribute float aSeed;
      varying float vLife;
      void main() {
        float life = fract(aSeed + uTime * 0.055 / (0.6 + fract(aSeed * 7.13) * 0.8));
        vLife = life;
        vec3 p = position;
        float drift = aSeed * 6.2831;
        p.y += life * (7.0 + fract(aSeed * 3.7) * 5.0);
        p.x += sin(uTime * 0.5 + drift + life * 4.0) * (0.3 + life * 1.6) + life * life * 2.2;
        p.z += cos(uTime * 0.4 + drift * 1.3 + life * 3.0) * (0.2 + life * 1.2);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        float size = (1.3 + life * 5.0) * (530.0 / -mv.z);
        gl_PointSize = clamp(size, 1.0, 70.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      varying float vLife;
      void main() {
        vec2 c = gl_PointCoord - 0.5;
        float d = length(c);
        float a = 1.-smoothstep(.015, .5, d);
        float fade = smoothstep(0.0, 0.15, vLife) * (1.0 - smoothstep(0.55, 1.0, vLife));
        gl_FragColor = vec4(uColor, a * fade * 0.115);
      }
    `,
  });
}
