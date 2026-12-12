/**
 * GodRays.ts —— 光锥几何体｜文档 02 §5.3 第二类
 *
 * 手工放置的锥形/楔形半透明 mesh，TSL 材质：
 * 沿视线方向的软化 + 噪声扰动 + 两端羽化。
 */
import * as THREE from 'three/webgpu';
import { surface } from '../core/Surfaces';
import {
  Fn, If, float, uniform, vec2, vec3, vec4, color, texture, uv, time, smoothstep,
  screenCoordinate, screenUV, interleavedGradientNoise,
  positionView, positionLocal, normalView, dot, normalize,
} from 'three/tsl';

export interface LightShaftOptions {
  /** 顶部半径 / 底部半径 / 高 */
  topR?: number;
  bottomR?: number;
  height?: number;
  color?: number;
  intensity?: number;
}

export function buildLightShaft(opts: LightShaftOptions = {}): THREE.Mesh {
  const h = opts.height ?? 40;
  const geo = new THREE.CylinderGeometry(opts.topR ?? 2, opts.bottomR ?? 6, h, 24, 1, true);
  geo.translate(0, -h / 2, 0); // 顶端为原点

  const mat = new THREE.MeshBasicNodeMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.FrontSide,
    blending: THREE.AdditiveBlending,
    fog: false,
  });

  mat.colorNode = Fn(() => {
    const y = uv().y;
    const fade = smoothstep(0, .27, y).mul(smoothstep(.74, 1, y).oneMinus());
    // 按穿过圆锥的弦长近似散射量，消除侧边硬线。光束近身时淡出。
    const chord = dot(normalize(positionView), normalView).abs();
    const weight = chord.pow(2.4).mul(smoothstep(.4, 2.8, positionView.length()));
    // 局部 xz 投影没有圆柱的 UV 接缝。复用云纹，替代多层逐像素分形噪声。
    const radial = positionLocal.xz.div(positionLocal.xz.length().max(.1));
    const p = radial.mul(.74).add(vec2(y.mul(.04), y.mul(.08))).add(time.mul(vec2(.003, .007)));
    const streak = texture(surface('clouds'), p).r.mul(.54).add(.23);
    const a = fade.mul(weight).mul(streak).mul(opts.intensity ?? .4);
    return vec4(color(opts.color ?? 0xffe9c0), a);
  })();

  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = 10;
  return mesh;
}

/** 披香殿式浓香烟雾中的光柱：多根并排楔形 */
export function buildShaftGroup(count: number, spread: number, opts: LightShaftOptions = {}): THREE.Group {
  const g = new THREE.Group();
  // 披香殿光束止于藻井，保留原来的落点，避免光锥在屋瓦上截出白色椭圆。
  const height = opts.height ?? 22;
  const inside = Math.min(height, 8);
  for (let i = 0; i < count; i++) {
    const shaft = buildLightShaft({ ...opts, height: inside });
    shaft.position.set((i - (count - 1) / 2) * spread, inside - height, (Math.sin(i * 2.7) * spread) / 2);
    shaft.rotation.z = 0.15 + Math.sin(i * 1.3) * 0.1;
    g.add(shaft);
  }
  return g;
}

/** 高档直接在 HDR 合成时沿日月方向检查深度，穿过树梢、檐口才出现光束。
 * 光源在屏幕外时用统一分支跳过深度采样，不为此新建全屏缓冲。 */
export function solarScatter(depth: THREE.TextureNode) {
  const projected = uniform(new THREE.Vector4());
  const tint = uniform(new THREE.Color());
  const projectedPoint = new THREE.Vector3();
  const axis = new THREE.Vector3();
  function update(scene: THREE.Scene, camera: THREE.Camera) {
    projected.value.w = 0;
    const sun = scene.children.find(obj => obj instanceof THREE.DirectionalLight);
    if (!sun) return;
    camera.getWorldDirection(axis);
    projectedPoint.subVectors(sun.position, sun.target.position).normalize();
    if (projectedPoint.dot(axis) < .35) return;
    projectedPoint.add(camera.position).project(camera);
    const x = projectedPoint.x, y = projectedPoint.y;
    const edge = Math.max(Math.abs(x), Math.abs(y));
    if (edge >= 1) return;
    const gain = (1 - THREE.MathUtils.smoothstep(edge, .65, 1)) * sun.intensity * .028;
    const aspect = camera.projectionMatrix.elements[5] / camera.projectionMatrix.elements[0];
    projected.value.set(.5 + x * .5, .5 - y * .5, aspect, gain);
    tint.value.copy(sun.color);
  }
  const node = Fn(() => {
    const shafts = vec3(0).toVar();
    If(projected.w.greaterThan(.0001), () => {
      const d = projected.xy.sub(screenUV);
      const r = d.mul(vec2(projected.z, 1)).length();
      const jitter = interleavedGradientNoise(screenCoordinate);
      const total = float(0).toVar();
      // 每个像素沿短射线分段采样，交错偏移避免轮廓多次重影。
      for (let i = 0; i < 9; i++) {
        const sample = screenUV.add(d.mul(jitter.add(i).mul(.083)));
        total.addAssign(smoothstep(.9984, .99996, depth.sample(sample).r));
      }
      const fade = smoothstep(.03, .63, r).oneMinus();
      shafts.assign(tint.mul(total.mul(1 / 9)).mul(fade).mul(projected.w));
    });
    return shafts;
  })();
  return { update, node };
}
