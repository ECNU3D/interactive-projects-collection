/**
 * RegionKit.ts —— 区域共享构件：华表、日晷、嘉量、铜龟鹤、八卦炉、点卯墙等
 * Blender 陈设与交互构件
 */
import * as THREE from 'three/webgpu';
import { model } from '../core/Assets';
import { vermilionMaterial, dougongMaterial } from '../gen/arch/materials';
import { PALETTE } from '../gen/arch/params';
import { buildPlaque } from '../gen/arch/Column';

/** 华表（文档 03 §1.6）：须弥座柱础 → 蟠龙柱身 → 云板 → 承露盘 → 蹲兽犼 */
export function buildHuabiao(taoist = false): THREE.Group {
  const column = model('MarbleTotem')!;
  if (taoist) column.rotation.y = Math.PI / 4;
  return column;
}

/** 单材质活动件具有独立的 Blender 原点。只取克隆节点，保留共享几何。 */
function movingPart(name: string): THREE.Mesh {
  const part = model(name)?.children[0];
  if (!(part instanceof THREE.Mesh)) throw new Error('court.glb 缺少活动构件 ' + name);
  return part;
}

/** 晷影沿倾斜盘面绕针旋转。区域模块继续按游戏日更新 gnomonShadow.rotation.y。 */
export function buildRigui(): { group: THREE.Group; gnomonShadow: THREE.Mesh } {
  const group = model('SundialStand')!;
  const plate = model('SundialPlate')!;
  plate.rotation.x = .42;
  plate.position.y = 1.38;
  const gnomonShadow = movingPart('SundialMark');
  gnomonShadow.material = new THREE.MeshBasicNodeMaterial({
    color: 0x1a1426, transparent: true, opacity: .59, depthWrite: false,
  });
  gnomonShadow.position.y = .114;
  plate.add(gnomonShadow);
  group.add(plate);
  return { group, gnomonShadow };
}

export function buildJialiang(): THREE.Group {
  return model('CourtMeasure')!;
}

export function buildBronzeCrane(): THREE.Group {
  return model('MandarinCrane')!;
}

export function buildBronzeTurtle(): THREE.Group {
  return model('BronzeTortoise')!;
}

/** 钟身挂点在横枋下方，鼓轴指向庭院。交互锚点仍沿用朝圣楼坐标。 */
export function buildBellStand(): { group: THREE.Group; bell: THREE.Mesh } {
  const group = model('BellArch')!;
  const bell = movingPart('CourtBell');
  bell.position.y = 4.405;
  group.add(bell);
  return { group, bell };
}

export function buildDrumStand(): { group: THREE.Group; drum: THREE.Group } {
  const group = model('DrumCradle')!;
  const drum = model('CourtDrum')!;
  drum.position.y = 1.705;
  drum.rotation.x = Math.PI / 2;
  group.add(drum);
  return { group, drum };
}

/** 斗牛宫点卯名牌墙（奎木狼的牌子是空的 —— 文档 01 §1.2 G） */
export function buildRollcallWall(): THREE.Group {
  const g = new THREE.Group();
  const wall = new THREE.Mesh(new THREE.BoxGeometry(14, 4, 0.4), vermilionMaterial());
  wall.position.y = 2;
  g.add(wall);
  const names = [
    '角木蛟', '亢金龙', '氐土貉', '房日兔', '心月狐', '尾火虎', '箕水豹',
    '斗木獬', '牛金牛', '女土蝠', '虚日鼠', '危月燕', '室火猪', '壁水貐',
    '奎木狼', '娄金狗', '胃土雉', '昴日鸡', '毕月乌', '觜火猴', '参水猿',
    '井木犴', '鬼金羊', '柳土獐', '星日马', '张月鹿', '翼火蛇', '轸水蚓',
  ];
  names.forEach((name, i) => {
    const row = Math.floor(i / 7);
    const col = i % 7;
    const plaque = buildPlaque(name === '奎木狼' ? '' : name, 1.5); // 奎木狼的牌子是空的
    plaque.scale.setScalar(0.5);
    plaque.position.set(-6 + col * 2, 3.3 - row * 0.85, 0.28);
    g.add(plaque);
  });
  return g;
}

/** 八卦炉（八面，巽位东南必须可辨识为风口 —— 文档 01 §1.2 O） */
export function buildBaguaFurnace(): { group: THREE.Group; xunMarker: THREE.Object3D } {
  const g = new THREE.Group();
  const censer = model('CloudCenser')!;
  censer.scale.set(2.52, 2.14, 2.52);
  g.add(censer);
  // 炉火口（丹炉赤，全场唯一高饱和暖点）
  const mouth = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 0.45, 0.3, 8),
    new THREE.MeshStandardNodeMaterial({ color: PALETTE.danluChi, emissive: PALETTE.danluChi, emissiveIntensity: 2.5 }),
  );
  mouth.position.set(0, 1.2, 1.55);
  // 巽位（东南）风口标记
  const xun = new THREE.Mesh(
    new THREE.TorusGeometry(0.35, 0.06, 6, 8),
    dougongMaterial(),
  );
  const xunAngle = Math.PI * 0.75; // 东南
  xun.position.set(Math.cos(xunAngle) * 1.62, 1.8, Math.sin(xunAngle) * 1.62);
  xun.rotation.y = -xunAngle + Math.PI / 2;
  g.add(mouth, xun);
  return { group: g, xunMarker: xun };
}

/** 金丹葫芦（兜率宫五个，可拿起不可开） */
export function buildGourd(scale = 1): THREE.Mesh {
  const gourd = movingPart('ElixirGourd');
  gourd.scale.setScalar(scale);
  return gourd;
}

/** 席位牌（瑶池） */
export function buildSeatCard(name: string): THREE.Mesh {
  return buildPlaque(name, 1.6);
}
