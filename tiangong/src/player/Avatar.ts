/** Blender 齐天大圣。各部件共用顶点缓冲，在肩、髋、翎根和围巾结处独立转动。 */
import * as THREE from 'three/webgpu';
import { model, enableShadows } from '../core/Assets';
import { QualityManager } from '../core/Quality';

function joint(parent: THREE.Group, name: string, x: number, y: number, z: number): THREE.Group {
  const part = model(name);
  if (!part) throw new Error(`缺少人物部件 ${name}`);
  const pivot = new THREE.Group();
  pivot.name = name + 'Pivot';
  pivot.position.set(x, y, z);
  part.position.set(-x, -y, -z);
  pivot.add(part);
  parent.add(pivot);
  return pivot;
}

function rig() {
  const root = new THREE.Group();
  const body = new THREE.Group();
  const head = new THREE.Group();
  head.name = 'WukongHead';
  const face = model('FaceSimian');
  const fur = model('SimianFur');
  const lids = model('HeroLids');
  const eyelids = lids?.getObjectByProperty('isMesh', true) as THREE.Mesh | undefined;
  const blink = eyelids?.morphTargetInfluences;
  const detail = model('HeroCuirass');
  const reducedFace = model('FaceSimianLOD');
  const light = model('HeroCuirassLOD');
  if (!face || !fur || !lids || !blink || !detail || !reducedFace || !light) throw new Error('缺少齐天大圣模型');
  blink[0] = 0;
  // 只驱动面部贴图所在的网格，金冠及耳朵留在原位。
  let smile: number[] | undefined;
  face.traverse(node => {
    if (node instanceof THREE.Mesh && node.material.name === 'WukongSkin') smile = node.morphTargetInfluences;
  });
  // 内层发束写入景深，外层保留亮梢的渐变透明度。
  fur.traverse(node => {
    if (node instanceof THREE.Mesh) {
      node.userData.noCast = true;
      node.material.forceSinglePass = true;
      if (node.material.transparent) {
        node.material.depthWrite = false;
        node.material.alphaTest = .025;
      }
    }
  });
  root.name = 'Wukong';
  root.add(body);
  body.scale.set(.915, 1.025, 1);
  body.add(detail, light, head);
  head.add(face, reducedFace, fur, lids);
  reducedFace.visible = light.visible = false;
  head.position.set(0, 1.574, .023);
  head.scale.x = 1.09;
  const limbs = ([-1, 1] as const).map(sign => {
    const side = sign < 0 ? 'L' : 'R';
    const scarf = joint(body, 'HeroScarf' + side, .077 * sign, 1.41, -.104);
    const waves: number[][] = [];
    scarf.traverse(node => {
      if (node instanceof THREE.Mesh && node.morphTargetInfluences) waves.push(node.morphTargetInfluences);
    });
    return {
      sign, scarf, waves,
      eye: joint(head, 'HeroEye' + side, .0384 * sign, .0069, .0735),
      arm: joint(body, 'HeroArm' + side, .19 * sign, 1.294, 0),
      leg: joint(body, 'HeroLeg' + side, .104 * sign, .744, 0),
      plume: joint(head, 'HeroPlume' + side, .081 * sign, .101, -.022),
    };
  });
  enableShadows(root);
  return {
    root, body, head, limbs, face, reducedFace, detail, light, blink, smile,
    phase: 0, flight: 0, stride: 0, glance: 0, nextBlink: 0,
  };
}

const rigs = new WeakMap<THREE.Group, ReturnType<typeof rig>>();

export function buildWukong(): THREE.Group {
  const actor = rig();
  rigs.set(actor.root, actor);
  return actor.root;
}

export function updateWukong(root: THREE.Group, dt: number, t: number, speed: number, grounded = false, portrait = false): void {
  const actor = rigs.get(root);
  if (!actor || !root.visible) return;
  const full = portrait || QualityManager.current.tier !== 'low';
  actor.detail.visible = actor.face.visible = full;
  actor.light.visible = actor.reducedFace.visible = !full;
  const damp = 1 - Math.exp(-12 * dt);
  actor.flight += ((grounded ? 0 : Math.min(1, .23 + speed / 60)) - actor.flight) * damp;
  actor.stride += ((grounded ? Math.min(1, speed / 5) : 0) - actor.stride) * damp;
  actor.phase += dt * Math.min(14, speed * 3.5);
  const { body, head, limbs, phase, stride, flight } = actor;
  const step = Math.sin(phase) * stride;
  const breath = Math.sin(t * 2.48);
  // 上睑先落，略作停顿后缓缓睁开。间隔错开吐纳节奏。
  if (!actor.nextBlink || t > actor.nextBlink + .236) actor.nextBlink = t + 3.67 + 1.14 * Math.sin(t * 2.93);
  const elapsed = t - actor.nextBlink;
  actor.blink[0] = THREE.MathUtils.smoothstep(elapsed, 0, .079) - THREE.MathUtils.smoothstep(elapsed, .105, .236);
  // 眼睛先于头部短暂扫视，停顿时注视前方。双眼略向鼻侧会聚。
  const idle = (1 - stride) * (1 - flight);
  if (actor.smile && full) {
    const smile = Math.sin(.82 * t + .47 * Math.sin(1.39 * t));
    // 平时神色沉静，偶尔嘴角微提，幅度不到满值的一半。
    actor.smile[0] = .45 * idle * THREE.MathUtils.smoothstep(smile, .7, 1);
  }
  const focus = Math.sin(t * 1.66 + .92 * Math.sin(.69 * t));
  const target = idle * (focus > .79 ? .114 : focus < -.85 ? -.088 : 0);
  actor.glance += (target - actor.glance) * (1 - Math.exp(-35 * dt));
  body.scale.y = 1.025 + .0022 * breath * idle;
  body.position.y = .042 * step * step + flight * (.066 + .035 * breath);
  body.rotation.z = .038 * step;
  body.rotation.y = .087 * step;
  head.rotation.y = .052 * Math.sin(t * 1.25) - .08 * step + idle * .037 * Math.sin(.7 * t);
  head.rotation.z = .018 * Math.cos(t * 1.53) * idle - .024 * step;
  head.rotation.x = .021 * breath - .085 * flight + .016 * idle * Math.sin(.91 * t);
  for (const { sign, eye, arm, leg, scarf, plume, waves } of limbs) {
    eye.rotation.y = -.037 * sign + actor.glance - head.rotation.y * .6;
    eye.rotation.x = .007 - head.rotation.x * .8 + .021 * Math.sin(t * 2.17);
    // 速度只影响累计相位，避免起落时翎毛与飘带突然抖动。
    const gust = Math.sin(t * 3.2 + phase * .09 + sign * .77);
    leg.rotation.x = .46 * sign * step + (.37 + sign * .16) * flight;
    arm.rotation.x = -.36 * sign * step + (.32 - sign * .08) * flight;
    arm.rotation.z = sign * (.041 + flight * .37 + .022 * breath);
    scarf.rotation.x = .094 * gust + .62 * flight;
    scarf.rotation.y = .102 * Math.sin(t * 2.56 + sign) - step * .076;
    const wave = t * 3.54 + sign * 1.22 + phase * .29;
    const amplitude = .46 + flight * .53 + .12 * stride;
    for (const weights of waves) {
      weights[0] = amplitude * Math.cos(wave);
      weights[1] = amplitude * Math.sin(wave);
    }
    plume.rotation.x = .035 * gust - flight * .18;
    plume.rotation.z = .04 * Math.sin(t * 2.8 + sign) - step * .05;
  }
}
