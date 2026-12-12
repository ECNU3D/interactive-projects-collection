/**
 * 每一条云带共享一张离线积分的平铺密度与透光率贴图。
 * 近处几层沿高度错位，仅渲染一次双面透明几何，省去逐像素多阶噪声。
 */
import * as THREE from 'three/webgpu';
import { PRESETS, QualityManager } from '../../core/Quality';
import { surface } from '../../core/Surfaces';
import type { Atmosphere } from '../../fx/Sky';
import {
  Fn, vec2, vec4, float, attribute, texture, cameraPosition,
  positionWorld, time, mix, saturate, dot, normalize, smoothstep,
} from 'three/tsl';

export interface CloudHole {
  x: number;
  z: number;
  radius: number;
  /** -1 = 全空（云洞），+1 = 全厚 */
  amount: number;
}

export interface CloudSeaOptions {
  /** 云层基准高度（该层云海的"海面"） */
  baseY: number;
  /** 云区中心（世界坐标） */
  centerX?: number;
  centerZ?: number;
  size?: number;
  layers?: number;
  holes?: CloudHole[];
  /** 整体浓度 0–1 */
  density?: number;
  tint?: 'warm' | 'cold' | 'neutral';
}

export function buildCloudSea(sky: Atmosphere, opts: CloudSeaOptions): THREE.Mesh {
  const size = opts.size ?? 4200;
  const nLayers = PRESETS.high.cloudLayers;
  const holes = opts.holes ?? [];
  const density = opts.density ?? 1.0;
  const cx = opts.centerX ?? 0;
  const cz = opts.centerZ ?? 0;

  // ── 合并几何：每层一个大平面，attribute layerInfo = (层序号, 不透明度, 速度, 噪声缩放) ──
  const positions: number[] = [];
  const layerInfo: number[] = [];
  const indices: number[] = [];
  for (let i = 0; i < nLayers; i++) {
    const f = i / Math.max(nLayers - 1, 1);
    const y = opts.baseY + (f - 0.5) * 22 + Math.sin(i * 7.3) * 3;
    const half = (size * (1 + f * 0.15)) / 2;
    const base = positions.length / 3;
    positions.push(cx - half, y, cz - half, cx + half, y, cz - half, cx + half, y, cz + half, cx - half, y, cz + half);
    const opacity = (0.26 + 0.5 * Math.abs(Math.sin(i * 3.7 + 1))) * density;
    const speed = (0.4 + 0.6 * Math.abs(Math.sin(i * 5.1))) * 0.0016; // 极慢：快速滚动的云=廉价感
    const scale = .91 + f * .12;
    for (let v = 0; v < 4; v++) layerInfo.push(i, opacity, speed, scale);
    indices.push(base, base + 2, base + 1, base, base + 3, base + 2); // 朝上
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('layerInfo', new THREE.Float32BufferAttribute(layerInfo, 4));
  geo.setIndex(indices);
  geo.setDrawRange(0, QualityManager.current.cloudLayers * 6);

  // ── 覆盖度贴图（云洞） ─────────────────────────────────
  const COV = 256;
  const covData = new Uint8Array(COV * COV * 4);
  for (let iz = 0; iz < COV; iz++) {
    for (let ix = 0; ix < COV; ix++) {
      const wx = (ix / COV - 0.5) * size + cx;
      const wz = (iz / COV - 0.5) * size + cz;
      let v = 0.5; // 中性
      for (const h of holes) {
        const d = Math.hypot(wx - h.x, wz - h.z);
        const k = Math.max(0, 1 - d / h.radius);
        v += h.amount * k * k;
      }
      const o = (iz * COV + ix) * 4;
      const b = Math.round(THREE.MathUtils.clamp(v, 0, 1) * 255);
      covData[o] = b;
      covData[o + 1] = b;
      covData[o + 2] = b;
      covData[o + 3] = 255;
    }
  }
  const covTex = new THREE.DataTexture(covData, COV, COV);
  covTex.needsUpdate = true;
  covTex.wrapS = covTex.wrapT = THREE.ClampToEdgeWrapping;

  covTex.magFilter = covTex.minFilter = THREE.LinearFilter;
  const info = attribute<'vec4'>('layerInfo', 'vec4');
  const cloudNode = Fn(() => {
    const delta = positionWorld.sub(cameraPosition);
    const p = positionWorld.xz.mul(.00167).mul(info.w).add(time.mul(info.z).mul(vec2(.58, .33)));
    const haze = texture(surface('clouds'), p);
    const fine = texture(surface('clouds'), p.mul(3.1).add(vec2(.6, .4)));
    const covUV = positionWorld.xz.sub(vec2(cx, cz)).div(size).add(.5);
    const cov = texture(covTex, covUV).r;
    const shape = haze.r.mul(.74).add(fine.r.mul(.26)).add(cov.sub(.5).mul(.85));
    const falloff = smoothstep(.34, .50, covUV.sub(.5).x.abs().max(covUV.sub(.5).y.abs())).oneMinus();
    const altitude = cameraPosition.y.sub(opts.baseY);
    const fade = smoothstep(-80, 12, altitude).mul(smoothstep(110, 170, altitude).oneMinus());
    // 从下方飞近时先看到云底，穿出云冠后逐渐显出云洞。
    const under = smoothstep(-79, -53, altitude).mul(smoothstep(-38, -6, altitude).oneMinus());
    const alpha = smoothstep(.21, .67, shape).mul(info.y).mul(fade).max(under.mul(.935)).mul(falloff);
    const light = haze.g.mul(.69).add(fine.g.mul(.31));
    const rim = saturate(dot(normalize(delta), sky.sunDirection)).pow(6);
    const shadow = sky.fogNear.mul(opts.tint === 'cold' ? .59 : .72);
    const skyLit = sky.cloudLight.mul(light.mul(.58).add(.82));
    const col = mix(shadow, skyLit, light).add(sky.cloudLight.mul(rim.mul(.68)));
    return vec4(col, alpha);
  });

  const mat = new THREE.MeshBasicNodeMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    fog: false,
  });
  mat.forceSinglePass = true;
  mat.colorNode = cloudNode();

  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = true;
  mesh.renderOrder = -500;
  return mesh;
}
