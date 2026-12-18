// 虹桥争路。两队各有前导和随从，轿夫落肩点取自 Blender 轿杠的实际位置。
import * as THREE from 'three';
import { BRIDGE, bridgeY, colliders } from './layout.js';

const { sin, cos, atan, PI, hypot } = Math;
const { smoothstep } = THREE.MathUtils;
const TURN = PI / 2;
const END = 55;
const height = (x) => bridgeY(x) + 0.026 * smoothstep(BRIDGE.half - Math.abs(x - BRIDGE.cx), 0, 0.6);
const ease = (t, a, b) => smoothstep(t, a, b);
const pulse = (t, a, b, r = 0.45) => ease(t, a, a + r) - ease(t, b - r, b);

// 两头缓动，中间等速。将行走距离而不是总时钟交给角色的步态系统。
function travel(t, a, b, r = 0.85) {
  if (t <= a) return 0;
  if (t >= b) return 1;
  const length = b - a - r;
  if (t < a + r) return (t - a) ** 2 / (2 * r * length);
  if (t > b - r) return 1 - (b - t) ** 2 / (2 * r * length);
  return (t - a - r / 2) / length;
}

function occupant(radius, halfX, halfZ) {
  // 碰撞盒原地更新，玩家走中线时两队不会把人推开。
  const box = { x0: 0, x1: 0, z0: 0, z1: 0 };
  const slot = { x: 0, z: 0, vx: 0, vz: 0, r: radius, box, halfX, halfZ };
  // 玩家站在行进路线上时，从迎面接近前一秒开始错肩，避免被长队一直顶着走。
  box.sidestep = (x, z, r, dt) => {
    const speed = Math.abs(slot.vx);
    if (speed < 0.05) return z;
    const gap = (x - slot.x) * Math.sign(slot.vx) - halfX - r;
    if (gap > speed * 1.06 || gap < -2 * (halfX + r)) return z;
    const ahead = slot.z + (slot.vz * Math.max(0, gap)) / speed;
    const clearance = halfZ + r + 0.015;
    if (Math.abs(z - ahead) >= clearance) return z;
    const side = z > (slot.lead ?? slot).z ? 1 : -1;
    const offset = ahead + side * clearance - z;
    return z + side * Math.min(1.82 * dt, Math.abs(offset));
  };
  colliders.push(box);
  return slot;
}

function move(slot, x, z, dt) {
  const dx = x - slot.x,
    dz = z - slot.z;
  slot.vx = dt > 0 ? dx / dt : 0;
  slot.vz = dt > 0 ? dz / dt : 0;
  slot.x = x;
  slot.z = z;
  const { box, halfX, halfZ } = slot;
  box.x0 = x - halfX;
  box.x1 = x + halfX;
  box.z0 = z - halfZ;
  box.z1 = z + halfZ;
  return dt > 0 ? hypot(dx, dz) : 0;
}

export class BridgeTraffic {
  constructor(scene, crowd, horse) {
    this.crowd = crowd;
    this.horse = horse;
    this.time = 0;
    this.running = false;
    this.rider = crowd.attach('rider', horse.g, 0, 0.99, 0, TURN);
    this.rider.s = this.rider.width = 1;
    this.rider.color.set(0x32465a);
    const template = scene.getObjectByName('Bianjing').getObjectByName('Sedan');
    this.sedan = new THREE.Mesh(template.geometry, template.material);
    this.sedan.name = '虹桥官轿';
    this.sedan.castShadow = this.sedan.receiveShadow = true;
    scene.add(this.sedan);
    this.grip = new THREE.Vector3();
    this.cabin = occupant(0.87, 0.66, 0.58);
    this.saddle = occupant(0.81, 0.86, 0.41);
    this.bridle = occupant(0.4, 0.28, 0.22);
    const obstacles = (crowd.bridgeTraffic = [this.cabin, this.saddle, this.bridle]);
    const recruit = (role, color) => {
      const slot = occupant(0.34, 0.16, 0.16);
      slot.index = crowd.addExternal(role);
      slot.figure = crowd.externals[slot.index];
      slot.figure.color.set(color);
      obstacles.push(slot);
      return slot;
    };
    this.bearers = [];
    this.phase = 0;
    for (const fore of [-1, 1])
      for (const side of [-1, 1]) {
        const porter = recruit(side < 0 ? 'bearerLeft' : 'bearerRight', 0x7e6654);
        porter.fore = fore;
        porter.side = side;
        this.bearers.push(porter);
      }
    this.west = recruit('townsman', 0x8f4935);
    this.east = recruit('townsman', 0x3d6075);
    this.back = recruit('worker', 0xa78155);
    this.groom = recruit('worker', 0x415963);
    for (const slot of [...this.bearers, this.west, this.back]) slot.lead = this.cabin;
    for (const slot of [this.bridle, this.east, this.groom]) slot.lead = this.saddle;
    this.pose(0);
  }

  update(dt, viewer) {
    if (!viewer) return;
    const distance = hypot(viewer.x - BRIDGE.cx, viewer.z);
    // 对齐人群的距离裁剪，避免在无人的远景看到悬空官轿。
    this.sedan.visible = this.sedan.position.distanceToSquared(viewer) < (this.crowd.range - 2) ** 2;
    if (distance > 154) {
      if (this.running) {
        this.time = 0;
        this.running = false;
        this.pose(0);
      }
      return;
    }
    if (!this.running) {
      // 乘舟从桥下驶过时不消耗陆上的偶遇。
      if (distance > 34 || Math.abs(viewer.z) > BRIDGE.deckHalfW || viewer.y < height(viewer.x)) return;
      this.running = true;
    }
    if (this.time === END) return;
    this.time = Math.min(END, this.time + dt);
    this.pose(dt);
  }

  person(slot, x, z, yaw, dt, opts) {
    const walked = move(slot, x, z, dt);
    this.crowd.setExternal(slot.index, x, z, yaw, walked > 0.03 * dt, opts);
  }

  carry(x, z, yaw, dt, t) {
    const dist = move(this.cabin, x, z, dt);
    const pace = dt > 0 ? Math.min(1, dist / dt) : 0;
    this.phase += dist * 5.64;
    const front = height(x + 1.18),
      rear = height(x - 1.18);
    const tilt = atan((front - rear) / 2.36);
    // 以两根轿杠中点为轴俯仰。支承面穿过前后排轿夫，避免上坡时一头离肩。
    const lift = (front + rear) * 0.5 + 1.41 - 0.75 * cos(tilt) - 0.009 * pace * sin(this.phase) ** 2;
    const chair = this.sedan;
    chair.position.set(x + 0.75 * sin(tilt), lift, z);
    chair.rotation.set(0, yaw, tilt, 'ZYX');
    chair.updateMatrix();
    for (const p of this.bearers) {
      const grip = this.grip.set(p.fore * 1.18, 0.75, p.side * 0.45).applyMatrix4(chair.matrix);
      const px = grip.x + p.side * 0.18 * sin(yaw),
        pz = grip.z + p.side * 0.18 * cos(yaw);
      this.person(p, px, pz, TURN + yaw, dt, {
        fixedY: grip.y - 1.41,
        look: p.fore > 0 ? 0.31 * pulse(t, 6.5, 11.2) : 0.09 * sin(t),
      });
      // 同一根轿杠上前后错步，左右成对，避免转身后脚步逐渐走散。
      p.figure.phase = this.phase + (p.fore * p.side < 0 ? PI : 0);
    }
  }

  pose(dt) {
    const t = this.time;
    const arrive = travel(t, 0, 6.65),
      yieldWay = travel(t, 11.3, 13.5, 0.64);
    const march = travel(t, 13.15, 51.55, 1.15);
    const settle = ease(t, 18, 23);
    const inn = ease(t, 46, 51.55);
    const wharf = ease(t, 43.8, 48.65);
    const dispute = pulse(t, 5.42, 11.68, 0.87);
    // 轿队向东，先在桥心停下。抬轿者同向错步，把内侧一线让给往来行人。
    const x = 422 + 10.62 * arrive + 0.97 * yieldWay + 59.41 * march;
    const z = 1.95 - 0.24 * arrive + 0.69 * yieldWay - 0.62 * settle + 0.32 * inn;
    const yaw =
      0.024 * pulse(t, 0, 6.67) -
      0.19 * pulse(t, 11.22, 13.82, 0.82) +
      0.087 * pulse(t, 18, 23, 1.3) -
      0.06 * pulse(t, 46, 51.55, 1.2);
    this.carry(x, z, yaw, dt, t);

    // 马的头朝局部 +X，骑手继承马身转向，微抬缰后再先行。
    const hx =
      450 -
      10.95 * travel(t, 0.21, 6.53) -
      1.16 * travel(t, 10.84, 12.9, 0.58) -
      58.89 * travel(t, 12.57, 48.65, 1.23);
    const hz = -1.69 + 0.3 * arrive - 0.46 * ease(t, 10.74, 12.83) + 0.16 * settle - 0.19 * wharf;
    const angle =
      PI +
      0.03 * pulse(t, 0.21, 6.53) +
      0.19 * dispute -
      0.24 * pulse(t, 10.9, 13.61, 0.93) +
      0.028 * pulse(t, 18, 23) -
      0.14 * wharf;
    const moved = move(this.saddle, hx, hz, dt);
    move(this.bridle, hx + cos(angle) * 1.03, hz - sin(angle) * 1.03, dt);
    const horse = this.horse;
    horse.g.position.set(hx, height(hx), hz);
    horse.g.rotation.y = angle;
    horse.model.walking = moved > 0.03 * dt;
    horse.model.phase += (moved * 4.2) / horse.model.legLength;
    const nod = pulse(t, 9.33, 10.78, 0.41) + pulse(t, 50.45, 51.84);
    this.rider.look = -0.35 * dispute + 0.11 * sin(t);
    this.rider.nod = 0.16 * nod;
    this.rider.local
      .makeRotationY(TURN)
      .setPosition(0, 0.99 + 0.015 * sin(horse.model.phase) * Number(horse.model.walking), 0);

    // 前导面对面交涉，再回身示意。两名后随停在原队伍的外侧。
    const ask = pulse(t, 6.08, 7.9),
      reply = pulse(t, 7.47, 9.4);
    const concede = pulse(t, 9.36, 10.92);
    // 先行的马队在西岸等候。轿队走过东桥头，前导回身招呼同伴停步。
    const restWest = ease(t, 48.27, 49.69),
      restEast = ease(t, 50.92, 52.5);
    this.person(
      this.west,
      x + 2.91 + 0.14 * ask,
      z - 0.32 - 0.48 * dispute + 0.86 * restEast,
      TURN + 0.99 * dispute - 3.28 * restEast,
      dt,
      {
        gesture: 0.88 * ask + 0.68 * concede + 0.67 * pulse(t, 52.6, 54.6),
        lean: 0.15 * ask,
        look: 0.31 * reply - 0.54 * concede,
        nod: 0.11 * concede - 0.07 * ask,
      },
    );
    this.person(
      this.east,
      hx - 2.48 - 0.11 * reply,
      hz + 0.18 + 0.31 * dispute - 0.88 * restWest,
      -TURN + 0.95 * dispute + 2.85 * restWest,
      dt,
      {
        gesture: 0.97 * reply + 0.74 * nod,
        lean: 0.12 * reply,
        look: 0.29 * ask - 0.43 * nod,
        nod: 0.15 * nod - 0.09 * reply,
      },
    );
    this.person(this.back, x - 2.54, z + 0.11 + 0.47 * restEast, TURN + 0.21 * dispute - 0.67 * restEast, dt, {
      look: 0.39 * dispute,
    });
    this.person(
      this.groom,
      hx + 2.18,
      hz - 0.18 - 0.77 * restWest,
      -TURN + 0.24 * dispute + 0.5 * restWest,
      dt,
      { look: 0.38 * dispute },
    );
  }
}
