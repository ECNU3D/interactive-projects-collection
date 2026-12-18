// 动物与骑者、驭手共用分级模型与实例材质。此处保留队列路线与讲解联动。
import * as THREE from 'three';
import { terrainY } from './terrain.js';
import { BridgeTraffic } from './bridgeTraffic.js';

const LEG_LENGTH = { horse: .915, donkey: .64, camel: 1.04, ox: .66, dog: .286, pig: .225 };

export class Animals {
  constructor(scene, crowd) {
    this.scene = scene;
    this.crowd = crowd;
    this.units = [];
    this.trains = [];

    // —— 驮炭驴队（郊野官道，讲解触发时召回至玩家前方）——
    const donkeyTrain = { animals: [], escorts: [], path: { x0: 28, x1: 165, z: 3.2 }, t: 60, dir: 1, speed: 1.5, gap: 3.2 };
    for (let i = 0; i < 5; i++) {
      const d = this.add('donkey', 0, 0);
      donkeyTrain.animals.push(d);
    }
    if (crowd) {
      donkeyTrain.escorts.push(crowd.addExternal('child'));   // 少年牵头
      donkeyTrain.escorts.push(crowd.addExternal('worker'));  // 老者殿后
    }
    this.trains.push(donkeyTrain);
    this.donkeyTrain = donkeyTrain;

    // —— 骆驼商队（胡人驭手，在城门洞一带往返；讲解触发时召回门洞）——
    const camelTrain = { animals: [], escorts: [], path: { x0: 612, x1: 706, z: -1.5 }, t: 690, dir: -1, speed: 1.1, gap: 4.6 };
    for (let i = 0; i < 5; i++) {
      const c = this.add('camel', 0, 0);
      camelTrain.animals.push(c);
    }
    if (crowd) {
      camelTrain.escorts.push(crowd.addExternal('hu'));
      camelTrain.escorts.push(crowd.addExternal('hu'));
    }
    this.trains.push(camelTrain);
    this.camelTrain = camelTrain;

    const horse = this.add('horse', 450, -1.69, { yaw:Math.PI, onBridge:true });
    this.bridge = new BridgeTraffic(scene, crowd, horse);

    // —— 官员坐骑（郊野路上缓行）——
    const roadHorse = { animals: [this.add('horse', 0, 0)], escorts: [], path: { x0: 120, x1: 340, z: -3 }, t: 220, dir: 1, speed: 1.2, gap: 4 };
    if (crowd) roadHorse.escorts.push(crowd.addExternal('worker'));
    this.trains.push(roadHorse);

    // —— 牛车（税务所旁，站立甩尾）——
    this.add('ox', 668, 6.5, { yaw: 0.4 });
    this.add('ox', 666, 8.8, { yaw: 0.5 });

    // —— 猪群（城郊街边觅食）——
    const pigZone = { x0: 236, x1: 254, z0: 24, z1: 36 };
    for (let i = 0; i < 4; i++) {
      this.add('pig', pigZone.x0 + Math.random() * 18, pigZone.z0 + Math.random() * 12, { wander: pigZone, speed: 0.5 });
    }
    // —— 狗 ——
    this.add('dog', 60, -18, { wander: { x0: 48, x1: 76, z0: -22, z1: -10 }, speed: 1.6 });
    this.add('dog', 512, 6, { wander: { x0: 495, x1: 545, z0: 3, z1: 12 }, speed: 1.8 });
    this.add('dog', 810, -7, { wander: { x0: 790, x1: 838, z0: -9, z1: 8 }, speed: 1.7 });

    // —— 拴在树旁的驴（歇脚）——
    this.add('donkey', 273, -11, { yaw: 2.4 });
    this.add('donkey', 372, 9, { yaw: -0.8 });
  }

  add(kind, x, z, opts = {}) {
    const g = new THREE.Group();
    g.name = kind;
    g.position.set(x, 0, z);
    g.rotation.y = opts.yaw || 0;
    this.scene.add(g);
    const model = this.crowd.attach(kind,g,0,0,0,0);
    model.legLength = LEG_LENGTH[kind];
    model.s = model.width = 1;
    const u = { g, model, kind, ...opts, x, z, wait: Math.random() * 3, tx: x, tz: z, walking: false };
    this.units.push(u);
    return u;
  }

  // 讲解触发联动：把对应队伍召回到语音描述的位置（px 为玩家当前 x）
  cue(id, px = 0) {
    if (id === 'xumu' && this.donkeyTrain) {
      const tr = this.donkeyTrain;
      // 驴队出现在玩家前方进城方向（"正沿着小路进城"）
      tr.t = Math.max(tr.path.x0 + 16, Math.min(px + 17, tr.path.x1 - 8));
      tr.dir = 1;
    } else if (id === 'chengmen' && this.camelTrain) {
      const tr = this.camelTrain;
      // 驼队恰好正从城门洞走出：头驼在门洞中，队尾在城内
      tr.t = 664;
      tr.dir = -1;
    }
  }

  update(dt, t, viewer) {
    this.bridge.update(dt,viewer);
    // 车队（直线往返）
    for (const tr of this.trains) {
      tr.t += tr.speed * dt * tr.dir;
      if (tr.t > tr.path.x1) { tr.dir = -1; }
      if (tr.t < tr.path.x0) { tr.dir = 1; }
      const headX = tr.t;
      // 动物模型头朝局部 +X：沿 +X 走 rotation.y=0，沿 -X 走 rotation.y=π
      const animalYaw = tr.dir > 0 ? 0 : Math.PI;
      // 人物模型面朝局部 +Z：yaw = atan2(dx, dz)
      const personYaw = tr.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
      tr.animals.forEach((a, i) => {
        const ax = headX - tr.dir * (i + 1) * tr.gap;
        a.g.position.x = ax;
        a.g.position.z = tr.path.z + Math.sin(i * 2.7) * 0.6;
        a.g.rotation.y = animalYaw;
        a.model.walking = true;
        a.model.phase += dt * tr.speed * 4.2 / a.model.legLength;
      });
      // 领队与殿后（人群外部驱动）
      if (this.crowd && tr.escorts.length) {
        const lead = headX + tr.dir * 2.2;
        this.crowd.setExternal(tr.escorts[0], lead, tr.path.z + 0.4, personYaw, true);
        if (tr.escorts[1] !== undefined) {
          const rear = headX - tr.dir * (tr.animals.length + 1.2) * tr.gap;
          this.crowd.setExternal(tr.escorts[1], rear, tr.path.z - 0.4, personYaw, true);
        }
      }
    }
    // 散养动物
    for (const u of this.units) {
      if (u.wander) {
        if (u.walking) {
          const dx = u.tx - u.g.position.x, dz = u.tz - u.g.position.z;
          const d = Math.hypot(dx, dz);
          if (d < 0.3) { u.walking = false; u.wait = 2 + Math.random() * 5; }
          else {
            u.g.position.x += dx / d * u.speed * dt;
            u.g.position.z += dz / d * u.speed * dt;
            // 头朝局部 +X：yaw = atan2(dx, dz) - π/2
            u.g.rotation.y = Math.atan2(dx, dz) - Math.PI / 2;
            u.model.phase += dt * u.speed * 4.2 / u.model.legLength;
          }
        } else {
          u.wait -= dt;
          if (u.wait <= 0) {
            u.tx = u.wander.x0 + Math.random() * (u.wander.x1 - u.wander.x0);
            u.tz = u.wander.z0 + Math.random() * (u.wander.z1 - u.wander.z0);
            u.walking = true;
          }
        }
        u.model.walking = u.walking;
      }
      const {x,z} = u.g.position;
      if (!u.onBridge) u.g.position.y = terrainY(x,z);
    }
  }
}
