import * as THREE from 'three/webgpu';
import type { Collision } from '../../player/Collision';
import { repeatModel } from '../../world/Court';
import { BuildingLOD, PalaceKit } from '../arch/PalaceKit';
import { marbleMaterial } from '../arch/materials';

/** 通明殿与朝圣楼之间。两段廊庑之间留出东西横道，中轴净宽 16 米。 */
export function buildImperialWay(collision: Collision) {
  const root = new THREE.Group();
  root.name = '丹墀';
  for (const center of [63, 104]) {
    const lod = new BuildingLOD();
    lod.position.z = center;
    const near = new THREE.Group();
    const body = new PalaceKit();
    const lamps: THREE.Matrix4[] = [];
    for (const side of [-1, 1]) {
      const x = side * 27;
      const turn = Math.PI / 2;
      for (const row of [-1, 1]) {
        const cx = x + row * 3.1;
        for (let i = 0; i <= 5; i++) {
          const z = (i - 2.5) * 5.4;
          body.add('Column', cx, 0, z, .82, .74, .82);
          collision.addBox(new THREE.Box3(
            new THREE.Vector3(cx - .32, 0, center + z - .32),
            new THREE.Vector3(cx + .32, 5.1, center + z + .32)));
          if (i < 5) body.add('Lintel', cx, 0, z + 2.7, 1.08, .74, .81, row * turn);
        }
        body.add('Lintel', x, 0, row * 13.5, 1.24, .74, .81, row > 0 ? 0 : Math.PI);
        body.rail(x + side * 3.1, 0, row * 8.1, 10.8, side * turn);
      }
      for (const z of [-10.8, 0, 10.8]) body.lamp(x - side * 3.9, 6.05, z, .82);
      body.add('TilesHip', x, 6.23, 0, 32 / 28, .74, .74, turn, 0x509581);
      body.add('FrameHip', x, 6.23, 0, 32 / 28, .74, .74, turn);
      body.add('CrestHip', x, 6.23, 0, 32 / 28, .74, .74, turn);
      for (const z of [-14, 0, 14]) lamps.push(new THREE.Matrix4().makeTranslation(side * 9, .06, z));
    }
    body.build(near);
    repeatModel(near, 'JadeLantern', lamps);
    lod.addLevel(near, 0);
    lod.addLevel(new THREE.Group(), 126, .07);
    root.add(lod);
  }

  const paving = new BuildingLOD();
  paving.position.z = 87;
  const way = new THREE.Group();
  const stones: { matrix: THREE.Matrix4; color: number }[] = [];
  function stone(x: number, z: number, w: number, d: number, h: number, color: number, yaw = 0) {
    const matrix = new THREE.Matrix4().makeRotationY(yaw)
      .scale(new THREE.Vector3(w, h, d)).setPosition(x, h / 2, z);
    stones.push({ matrix, color });
  }
  // 保留原有玉砖路心，沿两边镶入青玉、金线和菱形花钿。
  for (const s of [-1, 1]) {
    stone(s * 7, 0, 1.28, 88, .079, 0x407073);
    for (const offset of [-.52, .52]) stone(s * 7 + offset, 0, .082, 88, .092, 0xffc35d);
    for (let z = -42; z <= 42; z += 3.5) {
      stone(s * 7, z, .58, .58, .094, 0xf2d393, Math.PI / 4);
      stone(s * 7, z, .33, .33, .105, 0x4b8983, Math.PI / 4);
    }
    for (const z of [-24, 17]) {
      stone(s * 27, z, 7.6, 28.4, .074, 0xeddfc7);
      for (const dx of [-3.65, 3.65]) stone(s * 27 + dx, z, .16, 28.4, .088, 0x477478);
    }
  }
  const batch = new THREE.InstancedMesh(new THREE.BoxGeometry(), marbleMaterial(), stones.length);
  stones.forEach(({ matrix, color }, i) => {
    batch.setMatrixAt(i, matrix);
    batch.setColorAt(i, new THREE.Color(color));
  });
  batch.userData.noCast = true;
  way.add(batch);
  repeatModel(way, 'LotusInlay', [-24, -3.5, 17].map(z =>
    new THREE.Matrix4().makeScale(1.18, 1, 1.18).setPosition(0, .06, z)));
  way.traverse(o => o.userData.noCast = true);
  paving.addLevel(way, 0);
  paving.addLevel(new THREE.Group(), 133, .06);
  root.add(paving);
  return root;
}

