import * as THREE from 'three/webgpu';
import { uniform, uv, vec2, vec4 } from 'three/tsl';
import { PRESETS, QualityManager } from '../core/Quality';
import { store } from '../core/Store';
import { applyHeightFog, createAtmosphere } from './Sky';
import { lanternField } from './Lanterns';

/** 足下投影随离地状态开关。在无阴影贴图的机型上同时保留向背光侧扩散的软影。 */
function contactShadow() {
  const density = uniform(.42);
  const length = uniform(0);
  const material = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false });
  const q = uv().sub(.5).mul(vec2(2.6, 3.8));
  const feet = q.mul(vec2(1.45, 2.05)).lengthSq().mul(-2.55).exp();
  const cast = q.sub(vec2(0, .52)).mul(vec2(3, 1.28)).lengthSq().mul(-1.48).exp();
  material.colorNode = vec4(.009, .012, .023, density.mul(feet).add(cast.mul(length)));
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 3.8).rotateX(-Math.PI / 2), material);
  mesh.renderOrder = 1;
  return { density, length, mesh };
}

/** 用与天空同一套时辰驱动主光、天空漫反射和镜面反射。 */
export function daylight(renderer: THREE.WebGPURenderer, scene: THREE.Scene) {
  const sky = createAtmosphere(store.get('settings').sunPreset);
  scene.add(sky.sky);
  const lamps = lanternField(scene);
  applyHeightFog(scene, sky, { lampLight: lamps.light, ambient: lamps.shadow });
  const fill = new THREE.HemisphereLight();
  const bounce = new THREE.PointLight(0xffe1c5, 0, 5.5, 2);
  const rim = new THREE.PointLight(0xc4ddff, 0, 3.4, 2);
  const contact = contactShadow();
  scene.add(fill, bounce, rim, contact.mesh);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  // WebGPU 的绑定组持有阴影深度纹理。为每档保留独立光源，避免反复切换
  // castShadow 时释放正在被旧管线引用的贴图。只有实际使用的档位分配阴影。
  const half = 42;
  function keyLight(q: typeof QualityManager.current) {
    const light = new THREE.DirectionalLight();
    light.castShadow = q.shadowEnabled;
    const shadow = light.shadow;
    shadow.mapSize.set(q.shadowMapSize, q.shadowMapSize);
    shadow.normalBias = .027;
    shadow.bias = -.00011;
    shadow.radius = q.tier === 'high' ? 1.86 : 1.52;
    Object.assign(shadow.camera, { left: -half, right: half, bottom: -half, top: half, near: 1, far: 195 });
    shadow.camera.updateProjectionMatrix();
    return light;
  }
  const lights = { high: keyLight(PRESETS.high), mid: keyLight(PRESETS.mid), low: keyLight(PRESETS.low) };
  let sun = lights[QualityManager.current.tier];
  scene.add(sun, sun.target);
  function quality() {
    const next = lights[QualityManager.current.tier];
    if (next === sun) return;
    scene.remove(sun, sun.target);
    next.color.copy(sun.color);
    next.intensity = sun.intensity;
    sun = next;
    scene.add(sun, sun.target);
  }
  const reflections = new THREE.Scene();
  const probe = new THREE.Mesh(sky.sky.geometry, sky.sky.material);
  probe.scale.setScalar(.01);
  reflections.add(probe);
  const forward = new THREE.Vector3();
  const side = new THREE.Vector3();
  const up = new THREE.Vector3();
  const center = new THREE.Vector3();
  const lunarPalace = new THREE.Vector3(-750, 430, -350);
  const direction = sky.sunDirection.value as THREE.Vector3;
  let target: THREE.RenderTarget | undefined;
  function setTime(preset: 'dawn' | 'noon' | 'moon') {
    sky.applyPreset(preset);
    sun.color.copy(sky.sunColor.value);
    const night = preset === 'moon';
    const noon = preset === 'noon';
    sun.intensity = night ? 1.25 : noon ? 3.5 : 5.62;
    fill.color.set(night ? 0xa0caff : 0x9bcaff);
    fill.groundColor.set(night ? 0xa18da0 : 0xe1bba1);
    fill.intensity = night ? .54 : noon ? .39 : .42;
    scene.environmentIntensity = night ? 1.54 : noon ? .51 : .465;
    lamps.strength.value = night ? 1.65 : noon ? .12 : .38;
    bounce.color.set(night ? 0xffdbb3 : 0xfff1e4);
    rim.color.set(night ? 0xaccbff : 0xffefcd);
    contact.mesh.rotation.y = Math.atan2(direction.x, direction.z);
    side.set(direction.z, 0, -direction.x).normalize();
    up.crossVectors(direction, side);
    const pmrem = new THREE.PMREMGenerator(renderer);
    try {
      // 天空球在探针场景内缩至 60m，保持在 100m 的远裁剪面以内。
      target = pmrem.fromScene(reflections, .018, .1, 100, { size: 128, renderTarget: target });
      scene.environment = target.texture;
    } catch (error) {
      console.warn('[env] 天空反射不可用', error);
    } finally {
      pmrem.dispose();
    }
  }
  setTime(store.get('settings').sunPreset);
  store.on('settings', (s, prev) => {
    if (prev.sunPreset !== s.sunPreset) setTime(s.sunPreset);
  });
  // 以光源平面为坐标系对齐到阴影纹素，避免飞行时檐角投影细碎抖动。
  function track(camera: THREE.Camera, actor: THREE.Group, focus: number, grounded = false) {
    sky.sky.position.copy(camera.position);
    camera.getWorldDirection(forward);
    const night = sky.night.value === 1;
    sky.moonVisible.value = night ? 1 : .7 * (1 - THREE.MathUtils.smoothstep(camera.position.distanceToSquared(lunarPalace), 90 ** 2, 220 ** 2));
    lamps.update(actor.position);
    const simple = !sun.castShadow;
    lamps.occlusion.value = simple ? .68 : .4;
    contact.mesh.visible = grounded && actor.visible;
    contact.mesh.position.copy(actor.position);
    contact.mesh.position.y += .012;
    contact.density.value = simple ? .65 : .38;
    contact.length.value = simple ? .33 : 0;

    // 侧逆光勾出冠翎、衣甲轮廓；另一侧的反光补足眼窝和背光中的面部。
    const talking = store.get('inDialogue') || !actor.visible;
    if (talking) {
      bounce.position.set(-.85, .54, .24).applyQuaternion(camera.quaternion).add(camera.position);
      bounce.intensity = night ? 3.8 : 1.44;
      rim.intensity = 0;
    } else {
      bounce.position.set(-1.05, .41, 1.57).applyQuaternion(camera.quaternion).add(actor.position);
      bounce.position.y += 1.5;
      bounce.intensity = focus ? night ? 5.9 : 3.13 : night ? 7.15 : 2.5;
      rim.position.set(1.11, .44, -.9).applyQuaternion(camera.quaternion).add(actor.position);
      rim.position.y += 1.6;
      rim.intensity = focus ? 4.1 : night ? 5.3 : 3.85;
    }
    const extent = focus ? 4.5 : half;
    const shadow = sun.shadow;
    const frustum = shadow.camera;
    if (frustum.right !== extent) {
      Object.assign(frustum, { left: -extent, right: extent, bottom: -extent, top: extent });
      frustum.updateProjectionMatrix();
      shadow.normalBias = focus ? .0037 : .027;
      shadow.bias = focus ? -.000018 : -.00011;
    }
    center.copy(camera.position).addScaledVector(forward, focus || 15);
    const texel = extent * 2 / shadow.mapSize.x;
    for (const axis of [side, up]) {
      const d = center.dot(axis);
      center.addScaledVector(axis, Math.round(d / texel) * texel - d);
    }
    sun.target.position.copy(center);
    sun.position.copy(center).addScaledVector(direction, 106);
  }
  return { sky, track, quality };
}
