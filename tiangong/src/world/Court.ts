import * as THREE from 'three/webgpu';
import { model } from '../core/Assets';
import { pavement, water } from '../core/Surfaces';
import { marbleMaterial } from '../gen/arch/materials';
import type { SeaPlacement } from '../gen/layout/PalaceSea';
import { buildIslandGarden } from '../gen/nature/Gardens';
import type { PlaceInfo } from './Layers';

export function placeModel(parent: THREE.Group, name: string, x: number, y: number, z: number, scale = 1): THREE.Group {
  const pivot = new THREE.Group();
  pivot.add(model(name)!);
  pivot.position.set(x, y, z);
  pivot.scale.setScalar(scale);
  parent.add(pivot);
  return pivot;
}

/** 保留 GLB 每个材质的局部矩阵，每个材质只提交一次。 */
export function repeatModel(parent: THREE.Group, name: string, transforms: THREE.Matrix4[]): void {
  if (!transforms.length) return;
  const source = model(name)!;
  source.updateMatrixWorld(true);
  source.traverse(m => {
    if (!(m instanceof THREE.Mesh)) return;
    const batch = new THREE.InstancedMesh(m.geometry, m.material, transforms.length);
    const tmp = new THREE.Matrix4();
    transforms.forEach((matrix, i) => batch.setMatrixAt(i, tmp.multiplyMatrices(matrix, m.matrixWorld)));
    batch.name = name;
    batch.userData.noCast = name.startsWith('Crag');
    parent.add(batch);
  });
}

function trim(parent: THREE.Group, x: number, z: number, len: number): void {
  const strip = new THREE.Mesh(new THREE.BoxGeometry(.42, .042, len), marbleMaterial());
  strip.position.set(x, .04, z);
  parent.add(strip);
  const border = new THREE.Mesh(new THREE.BoxGeometry(.19, .046, len), new THREE.MeshStandardNodeMaterial({
    color: 0x335459, roughness: .33, metalness: .24,
  }));
  border.position.copy(strip.position);
  parent.add(border);
}

export function addCourt(parent: THREE.Group, x: number, z: number): void {
  placeModel(parent, 'LotusInlay', x, .058, z - 3);
  const lanterns = [];
  for (const side of [-1, 1]) {
    trim(parent, x + side * 4.5, z - 1, 34);
    placeModel(parent, 'CloudCenser', x + side * 6.1, .05, z - 13, 1.32);
    for (const offset of [-9, 1, 11]) {
      lanterns.push(new THREE.Matrix4().makeTranslation(x + side * 5.1, .05, z + offset));
    }
  }
  repeatModel(parent, 'JadeLantern', lanterns);
}

export function addPonds(parent: THREE.Group, cx: number, cz: number): void {
  const pool = water();
  for (const side of [-1, 1]) {
    const x = cx + side * 35;
    const pond = new THREE.Mesh(new THREE.CircleGeometry(10, 80).rotateX(-Math.PI / 2), pool);
    pond.scale.z = 2;
    pond.position.set(x, .17, cz + 3);
    pond.userData.noCast = true;
    const coping = new THREE.Mesh(new THREE.TorusGeometry(10, .24, 8, 80).rotateX(Math.PI / 2), marbleMaterial());
    coping.position.copy(pond.position);
    coping.scale.z = 2;
    parent.add(pond, coping);
  }
}

/** 近地为固定世界尺度铺装，远眺为层叠岩座。大宫城与园中各小岛错开标高。 */
export function buildTerrace(parent: THREE.Group, place: PlaceInfo): number {
  const { id, center: { x, z } } = place;
  const special: Record<string, number> = { 'qitian-fu': 59, pantaoyuan: 187, shouxingtai: 72, nantianmen: 80 };
  const r = special[id] ?? place.radius * .558;
  const top = id === 'gongdianhai' ? .005 : .05;
  const rock = placeModel(parent, 'Crag' + (place.id.length % 2), x, -.42, z);
  // 内苑与宫城相隔 140 米。将上层岩座的尖底收进云里，让出朝圣楼上空的航道。
  rock.scale.set(r * 1.01, Math.min(r * .97, place.layer >= 2 ? 44 : 108), r * 1.01);
  rock.traverse(node => node.userData.noCast = true);

  const rim = new THREE.Mesh(new THREE.CylinderGeometry(r, r - .35, 2, 96, 1, true), marbleMaterial());
  rim.position.set(x, top - 1, z);
  const geo = new THREE.CircleGeometry(r, 96).rotateX(-Math.PI / 2);
  const { position, uv } = geo.attributes;
  for (let i = 0; i < position.count; i++) uv.setXY(i, (position.getX(i)+x)/7.2, -(position.getZ(i)+z)/7.2);
  const ground = new THREE.Mesh(geo, pavement());
  ground.position.set(x, top, z);
  ground.userData.noCast = true;
  parent.add(ground, rim, buildIslandGarden(id, x, z, r));
  return r;
}

/** 宫城以外的殿宇也要有山脚，不能从云下看到穿帮的悬空平底。 */
export function addOuterPeaks(parent: THREE.Group, sites: SeaPlacement[]): void {
  const bases = [];
  for (const { x, z, rotY, spec } of sites) {
    if (Math.hypot(x, z) < 240) continue;
    const matrix = new THREE.Matrix4().makeRotationY(rotY);
    const w = spec.bays * spec.bayWidth * .6 + 4;
    matrix.scale(new THREE.Vector3(w, w * 1.9, w * .83));
    bases.push(matrix.setPosition(x, .47, z));
  }
  repeatModel(parent, 'CragFar', bases);
}

