/** Blender 人物库。衣料单独染色，刺绣、面部、甲胄和佩饰保留各自的金属度和顶点色。 */
import * as THREE from 'three/webgpu';
import { model, enableShadows, loadModelFile } from '../core/Assets';
import { QualityManager } from '../core/Quality';

export interface FigureSpec {
  height?: number;
  robe: number;
  bulk?: number;
  hat: 'furong' | 'mian' | 'helmet' | 'star' | 'bun' | 'huantiao' | 'none';
  hatColor?: number;
  prop?: 'scroll' | 'pagoda' | 'spear' | 'pestle' | 'basket' | 'staff' | 'sword' | 'none';
  rim?: number;
  ribbon?: number;
}

export interface FigureParts {
  group: THREE.Group;
  head: THREE.Group;
  talkWeight: { value: number };
  update(dt: number, t: number, distance: number): void;
}

const faces: Record<FigureSpec['hat'], string> = {
  furong: 'Official', mian: 'Emperor', helmet: 'Guard', star: 'Star',
  bun: 'Bun', huantiao: 'Lady', none: 'Labourer',
};
const portraits: Record<string, string> = {
  'taibai-jinxing': 'Sage', 'taishang-laojun': 'Sage', 'shouxing': 'Elder',
  'pantao-tudi': 'Elder', 'wangmu': 'Queen', 'yutu': 'Rabbit',
  'zhang-daoling': 'Sage', 'ge-xianweng': 'Sage',
};

function part(name: string): THREE.Group {
  const group = model(name);
  if (!group) throw new Error(`缺少人物模型 ${name}`);
  return group;
}

function tint(root: THREE.Group, color: number, surface?: string): void {
  root.traverse(o => {
    if (!(o instanceof THREE.Mesh) || (surface && o.material.name !== surface)) return;
    const material = o.material.clone() as THREE.MeshStandardMaterial;
    material.color.setHex(color);
    o.material = material;
  });
}

export function buildFigure(spec: FigureSpec, id: string): FigureParts {
  const height = spec.height ?? 2.1;
  const group = new THREE.Group();
  const face = portraits[id] ?? faces[spec.hat];
  const guard = spec.hat === 'helmet';
  const child = spec.hat === 'bun' || id === 'yutu';
  const lady = spec.hat === 'huantiao' || id === 'yutu';
  const scale = height / (guard ? 1.82 : 1.736);
  const width = 1 + ((spec.bulk ?? 1) - 1) * .53;
  group.name = id;
  group.scale.set(scale * width, scale, scale);

  const near = new THREE.Group();
  const body = part(guard ? 'CostumeGeneral' : lady ? 'CostumeMaid' :
    spec.hat === 'none' && face !== 'Elder' || child ? 'CostumePage' : 'CostumeImmortal');
  const head = part('Face' + face);
  const expression = face === 'Sage' || face === 'Lady' ? part('Expression' + face) : undefined;
  const features = expression?.getObjectByProperty('isMesh', true) as THREE.Mesh | undefined;
  const weights = features?.morphTargetInfluences;
  if (expression) head.add(expression);
  head.traverse(node => {
    if (node instanceof THREE.Mesh && node.material.name === 'AuburnFur') {
      node.material.forceSinglePass = true;
      node.material.depthWrite = false;
      node.material.alphaTest = .025;
    }
  });
  head.position.set(0, 1.538, 0);
  head.scale.setScalar(child ? 1.12 : 1);
  head.scale.x /= Math.sqrt(width);
  if (id.startsWith('qiyi-')) {
    // 七位仙女复用同一副头面，脸型与簪花随衣色微调。
    head.scale.x *= .957 + ((spec.robe >> 16) & 255) * .00037;
    head.scale.y *= .982 + (spec.robe & 255) * .00019;
    const jewel = new THREE.Color(0xffffff).lerp(new THREE.Color(spec.robe), .35);
    tint(head, jewel.getHex(), 'ChasedGold');
  }
  tint(body, spec.robe, 'Garment');
  if (spec.hatColor) tint(head, spec.hatColor, 'ChasedGold');
  near.add(body, head);

  if (spec.prop && spec.prop !== 'none') {
    const token = part('Token' + spec.prop);
    if (guard) token.position.set(.34, .787, .148);
    else token.position.set(.29, 1.008, .313);
    if (spec.prop === 'pagoda') {
      token.position.y += .01;
      token.position.z += .025;
    }
    near.add(token);
  }
  if (id === 'nezha') near.add(part('LotusSilk'));

  let ribbon: THREE.Group | undefined;
  if (spec.ribbon) {
    ribbon = part('Gossamer');
    ribbon.position.y = 1.383;
    ribbon.scale.y = spec.ribbon / 1.39;
    tint(ribbon, spec.rim ?? 0xffecbd);
    near.add(ribbon);
  }
  enableShadows(near);

  // 远处仅提交一个带顶点色的网格，按身高确定换模距离。
  const far = part(guard ? 'CourtGuard' : 'CourtRetainer');
  if (!guard) tint(far, spec.robe);
  far.visible = false;
  group.add(near, far);

  // 抵达前才下载带独立 PBR 贴图的近景人物。加载中或离线时沿用人物库。
  const heroFile = id === 'yudi' ? 'emperor' : id === 'change' ? 'moon-maiden' : null;
  let portrait: THREE.Group | undefined;
  let requested = false;
  const talkWeight = { value: 0 };
  const phase = Math.random() * Math.PI * 2;
  return {
    group, head, talkWeight,
    update(_dt, t, distance) {
      const tier = QualityManager.current.tier;
      const range = height * (tier === 'high' ? 31 : tier === 'mid' ? 24 : 16);
      group.visible = distance < height * 120;
      if (!group.visible) return;
      if (heroFile && !requested && distance < 145) {
        requested = true;
        void loadModelFile(heroFile).then(({ scene }) => {
          scene.name = heroFile;
          enableShadows(scene);
          scene.visible = false;
          group.add(scene);
          portrait = scene;
        }).catch(e => console.warn('[人物] 使用常规衣装', heroFile, e));
      }
      if (portrait) {
        portrait.visible = distance < range * (portrait.visible ? 1.12 : 1);
        if (portrait.visible) {
          near.visible = far.visible = false;
          const size = height / scale;
          portrait.scale.set(size / width, size * (1 + .003 * Math.sin(t * 1.7 + phase)), size / width);
          portrait.rotation.x = talkWeight.value * .009 * Math.sin(t * 5.5);
          portrait.rotation.y = .019 * Math.sin(t * .8 + phase);
          return;
        }
      }
      near.visible = distance < range * (near.visible ? 1.12 : 1);
      far.visible = !near.visible;
      if (!near.visible) return;
      const breath = Math.sin(t * 1.75 + phase);
      near.scale.y = 1 + breath * .0038;
      head.rotation.x = .014 * breath + talkWeight.value * Math.sin(t * 8.1) * .051;
      head.rotation.y = .047 * Math.sin(t * .89 + phase);
      if (weights) {
        const moment = (t + phase) % (3.64 + .75 * Math.sin(phase));
        weights[0] = THREE.MathUtils.smoothstep(moment, 0, .08) - THREE.MathUtils.smoothstep(moment, .114, .231);
        weights[1] = talkWeight.value * Math.max(0, .4 + .42 * Math.sin(t * 21 + phase) + .18 * Math.sin(t * 13));
      }
      if (ribbon) {
        ribbon.rotation.x = -.12 + Math.sin(t * 1.3 + phase) * .11;
        ribbon.rotation.z = Math.sin(t * .86 + phase) * .052;
      }
    },
  };
}
