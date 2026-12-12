/** 大气、日月和云层共享同一套方位和天空颜色。色值为 sRGB，着色器在线性空间合成。 */
import * as THREE from 'three/webgpu';
import { surface } from '../core/Surfaces';
import {
  Fn, uniform, vec3, vec4, float, output, uv,
  positionLocal, positionWorld, cameraPosition,
  normalize, mix, saturate, pow, dot, exp,
  texture, time, smoothstep, vec2,
} from 'three/tsl';

const PRESETS = {
  dawn: {
    elev: 23, azim: 72, sun: 0xffdfb6, fogNear: 0x849eb1, fogFar: 0xf8cbb6,
    zenith: 0x386e9b, horizon: 0xffcfac, cloud: 0xffe7d6, base: 0x8b91a5, night: 0,
  },
  noon: {
    elev: 58, azim: 318, sun: 0xfff4e8, fogNear: 0x9db0c8, fogFar: 0xcbdce5,
    zenith: 0x236599, horizon: 0xdde4eb, cloud: 0xf4faff, base: 0x7e99b4, night: 0,
  },
  moon: {
    elev: 26, azim: 204, sun: 0xb7d8ff, fogNear: 0x3c5470, fogFar: 0x526388,
    zenith: 0x111c38, horizon: 0x5c7197, cloud: 0x506890, base: 0x263653, night: 1,
  },
} as const;

type SunPreset = keyof typeof PRESETS;
export type Atmosphere = ReturnType<typeof createAtmosphere>;

function direction(preset: SunPreset) {
  const { elev, azim } = PRESETS[preset];
  const e = THREE.MathUtils.degToRad(elev);
  const a = THREE.MathUtils.degToRad(azim);
  return new THREE.Vector3(Math.cos(e) * Math.sin(a), Math.sin(e), Math.cos(e) * Math.cos(a));
}

/** 用球面的 UV 贴星图，避免高频随机噪声在移动时闪烁。 */
function starlight() {
  const w = 2048, h = 512;
  const stars = new Uint8Array(w * h);
  let seed = 37;
  const random = () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296);
  for (let i = 0; i < 3600; i++) {
    const row = Math.floor(h * Math.asin(random()) * 2 / Math.PI);
    const index = row * w + Math.floor(random() * w);
    stars[index] = Math.floor(34 + random() ** 3 * 220);
  }
  const map = new THREE.DataTexture(stars, w, h, THREE.RedFormat);
  map.minFilter = map.magFilter = THREE.LinearFilter;
  map.wrapS = THREE.RepeatWrapping;
  map.needsUpdate = true;
  return map;
}

export function createAtmosphere(preset: SunPreset = 'dawn') {
  const sunDirection = uniform(direction(preset));
  const moonDirection = direction('moon');
  const sunColor = uniform(new THREE.Color());
  const fogNear = uniform(new THREE.Color());
  const fogFar = uniform(new THREE.Color());
  const zenith = uniform(new THREE.Color());
  const horizon = uniform(new THREE.Color());
  const cloudLight = uniform(new THREE.Color());
  const cloudBase = uniform(new THREE.Color());
  const night = uniform(0);
  const moonVisible = uniform(0);
  const stars = starlight();
  const moonRight = new THREE.Vector3(moonDirection.z, 0, -moonDirection.x).normalize();
  const moonUp = new THREE.Vector3().crossVectors(moonDirection, moonRight);

  const skyNode = Fn(() => {
    const dir = normalize(positionLocal);
    const y = dir.y;
    const sunAmt = saturate(dot(dir, sunDirection));
    const solar = night.oneMinus();
    const below = cloudLight.rgb.mul(vec3(.34, .48, .63));
    const air = mix(horizon, zenith, smoothstep(.006, .56, y));
    const base = mix(below, air, smoothstep(-.37, .012, y));

    // 两层云向不同方向缓慢流动，利用离线透光率把云底和受光边缘分开。
    const p = dir.xz.div(y.max(0).add(.245)).mul(.46);
    const layer = texture(surface('clouds'), p.add(time.mul(vec2(.00032, .00011))));
    const veil = texture(surface('clouds'), p.mul(2.17).add(time.mul(vec2(.00022, .00064))));
    const mass = layer.r.mul(.71).add(veil.b.mul(.33));
    const coverage = smoothstep(.485, .78, mass).mul(smoothstep(.01, .15, y)).mul(night.mul(-.46).add(.92));
    const light = smoothstep(.17, .91, layer.g.mul(.72).add(veil.g.mul(.28)));
    const tint = mix(cloudBase, cloudLight.mul(1.13), light);
    const shell = coverage.mul(coverage.oneMinus()).mul(4);
    const silver = shell.mul(sunAmt.pow(4).mul(.41).add(.16)).mul(cloudLight);
    const clouds = mix(base, tint, coverage).add(silver);
    const clear = coverage.mul(.83).oneMinus();
    const glow = smoothstep(.9997, .99976, sunAmt).mul(9).add(sunAmt.pow(230).mul(1.1))
      .add(sunAmt.pow(16).mul(.48)).add(sunAmt.pow(3).mul(.18));
    const sun = sunColor.mul(glow).mul(solar).mul(clear);

    // 星光经云层衰减，月晕和月盘各自计算；广寒宫的白日也可看到淡月。
    const star = texture(stars, uv().mul(vec2(1, 2)).sub(vec2(0, 1))).r
      .mul(smoothstep(.12, .52, y)).mul(night).mul(clear.pow(3)).mul(.55);
    const lunar = saturate(dot(dir, vec3(moonDirection)));
    const lunarUV = vec2(dot(dir, vec3(moonRight)), dot(dir, vec3(moonUp))).mul(8.5).add(.5);
    const maria = texture(surface('clouds'), lunarUV).r;
    const disk = smoothstep(.99924, .99933, lunar).mul(maria.mul(1.06).add(.24));
    const halo = lunar.pow(310).mul(.19).add(lunar.pow(15).mul(.105)).mul(night);
    const moon = vec3(.76, .9, 1).mul(disk.add(halo)).mul(clear).mul(moonVisible);
    return vec4(clouds.add(sun).add(moon).add(star), 1);
  });

  const skyMat = new THREE.MeshBasicNodeMaterial({ side: THREE.BackSide, depthWrite: false, fog: false });
  skyMat.colorNode = skyNode();
  const sky = new THREE.Mesh(new THREE.SphereGeometry(6000, 48, 28), skyMat);
  sky.renderOrder = 1000;
  sky.frustumCulled = false;

  function applyPreset(p: SunPreset): void {
    const cfg = PRESETS[p];
    sunDirection.value.copy(direction(p));
    night.value = moonVisible.value = cfg.night;
    sunColor.value.set(cfg.sun);
    fogNear.value.set(cfg.fogNear);
    fogFar.value.set(cfg.fogFar);
    zenith.value.set(cfg.zenith);
    horizon.value.set(cfg.horizon);
    cloudLight.value.set(cfg.cloud);
    cloudBase.value.set(cfg.base);
  }
  applyPreset(preset);
  return { sunDirection, sunColor, fogNear, fogFar, sky, cloudLight, night, moonVisible, applyPreset };
}

/** 高度雾以视线中点估算密度。近处保留颜色，向远方逐级过渡到地平线。 */
export function applyHeightFog(
  scene: THREE.Scene,
  atm: Atmosphere,
  opts: {
    density?: number;
    falloff?: number;
    baseY?: number;
    inscatter?: number;
    lampLight?: THREE.Node<'vec3'>;
    ambient?: THREE.Node<'float'>;
  } = {},
): void {
  const density = float(opts.density ?? .003);
  const falloff = float(opts.falloff ?? .00065);
  const baseY = float(opts.baseY ?? 30);
  const viewVec = positionWorld.sub(cameraPosition);
  const dist = viewVec.length();
  const dir = viewVec.normalize();
  const height = cameraPosition.y.add(positionWorld.y).mul(.5);
  const heightFac = exp(height.sub(baseY).mul(falloff).negate());
  const ramp = smoothstep(5, 145, dist).mul(.84).add(.16);
  const fac = density.mul(dist).mul(ramp).mul(heightFac).negate().exp().oneMinus().saturate();
  const towardLight = pow(saturate(dot(dir, atm.sunDirection)), 7).mul(opts.inscatter ?? .47);
  const scattering = towardLight.mul(atm.night.mul(-.82).add(1));
  const fogCol = mix(atm.fogNear, atm.fogFar, smoothstep(70, 790, dist)).add(atm.sunColor.mul(scattering));
  // 沿日光方向反投影到云层。远山和庭院都能看到掠过瓦面、树冠的缓慢明暗变化。
  const sun = atm.sunDirection;
  const plane = positionWorld.xz.sub(sun.xz.mul(positionWorld.y.div(sun.y)));
  const cover = texture(surface('clouds'), plane.mul(.0043).add(time.mul(vec2(.0013, .0006)))).r;
  const transmittance = smoothstep(.36, .83, cover).mul(-.275).add(1.085);
  const shade = mix(transmittance, float(1), atm.night);
  const direct = output.rgb.mul(shade);
  const radiance = opts.lampLight ? direct.add(opts.lampLight) : direct;
  const surfaceColor = opts.ambient ? radiance.mul(opts.ambient) : radiance;
  scene.fogNode = vec4(mix(surfaceColor, fogCol, fac), output.a) as never;
}
