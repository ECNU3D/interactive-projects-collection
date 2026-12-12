/**
 * npx tsx tools/check-stairs.ts
 * 以与主循环相同的固定步长模拟按住 W，验证上台、下台与转向后的碰撞。
 */
import { strict as assert } from 'node:assert';
import * as THREE from 'three/webgpu';
import { Collision } from '../src/player/Collision';
import { PalaceKit, gateColliders } from '../src/gen/arch/PalaceKit';
import { FlightController } from '../src/player/FlightController';

const tests = [
  // 名称、宽、高、梯顶位置、梯长、背向、转角、层高
  ['齐天府', 6, 1.6, 8.32, 2.88, false, 0, 280],
  ['灵霄宝殿', 18.72, 8.13, 57.2, 17.985, false, 0, 140],
  ['南天门内', 13.8, 3, 15.2, 5.94, true, 0, 0],
  ['南天门外', 13.8, 3, 15.2, 5.94, false, 0, 0],
  ['安静司', 5, .8, 4.33, 1.44, false, 0, 280],
  ['天王殿', 18, 3.6, 9.8, 10.48, false, -Math.PI / 3, 140],
  ['丹房', 6, .9, 4.38, 1.62, false, -Math.PI / 5, 560],
  ['西天门', 8.556, 1.86, 9.424, 3.6828, false, -Math.PI / 2, 0],
] as const;

for (const [name, width, rise, top, run, reverse, yaw, elevation] of tests) {
  const scene = new Collision();
  const stairs = new PalaceKit().stairs(width, rise, top, run);
  const base = new THREE.Box3(new THREE.Vector3(-35, 0, -top), new THREE.Vector3(35, rise, top));
  const isGate = name.includes('天门');
  const boxes = isGate ? gateColliders(rise / 3) : [stairs, base];
  const placement = new THREE.Group();
  placement.position.set(310, 0, 60);
  placement.rotation.y = yaw;
  if (yaw === 0 && !isGate) scene.addBoxes(boxes.map(b => b.clone().translate(placement.position)));
  else scene.addPlaced(boxes, placement);
  scene.addBox(new THREE.Box3(new THREE.Vector3(0, -5, -250), new THREE.Vector3(500, .05, 250)));
  scene.translateRecent(0, elevation);

  const radius = .6;
  const footY = elevation + radius;
  for (const ascend of [true, false]) {
    const controller = new FlightController();
    const state = controller.state;
    const z = ascend ? top + run + 2 : top - 2;
    state.pos.set(0, footY + (ascend ? .05 : rise), (reverse ? -1 : 1) * z)
      .applyEuler(placement.rotation).add(placement.position);
    state.yaw = yaw + (reverse === ascend ? Math.PI : 0);
    state.grounded = true;
    controller.groundY = state.pos.y;
    controller.keys.add('KeyW');
    const frames = Math.floor((run + 4) * 60 / 9.75) + 14;
    for (let i = 0; i < frames; i++) {
      controller.update(1 / 60);
      controller.groundY = scene.groundProbe(state.pos, radius, false);
      state.pos.copy(scene.resolve(state.pos, radius, state.vel));
      assert.ok(state.grounded, name + ' 脱离台阶');
      state.pos.y = Math.max(state.pos.y, controller.groundY);
    }
    const local = state.pos.clone().sub(placement.position).applyEuler(new THREE.Euler(0, -yaw, 0));
    assert.ok(ascend ? Math.abs(local.z) < top : Math.abs(local.z) > top + run, name + ' 行走受阻');
    assert.ok(Math.abs(local.y - footY - (ascend ? rise : .05)) < .16, name + ' 离地高度异常');
  }
}
console.log('台阶检查通过，共 ' + tests.length + ' 种朝向和尺寸，均已验证上行与下行。');

