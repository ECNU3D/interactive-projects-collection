import * as THREE from 'three';
import { walkHeight } from './layout.js';
import { letters } from './story.js';

const height = (x, z) => walkHeight(x, z) ?? 0;
const angle = (p, x, z) => Math.atan2(p.x - x, p.z - z);
const wind = document.getElementById('wind'),
  bar = document.getElementById('courier');
const pi = Math.PI;
function paperCrane() {
  const group = new THREE.Group();
  const points = [
    [-0.6, 0.33, 0],
    [-0.05, 0, 0],
    [0.12, 0.1, 0],
    [0.55, 0.34, 0],
    [0.28, 0.58, 0],
    [0.45, 0.52, 0],
    [-0.07, 0.06, -0.21],
    [-0.07, 0.06, 0.21],
    [0.13, 0.03, -0.1],
    [0.13, 0.03, 0.1],
    [-0.48, 0.56, -0.76],
    [-0.48, 0.56, 0.76],
  ];
  const faces = [
    [0, 1, 6],
    [0, 7, 1],
    [6, 1, 8],
    [7, 9, 1],
    [2, 6, 8],
    [2, 9, 7],
    [8, 1, 4],
    [1, 9, 4],
    [4, 5, 3],
    [6, 10, 8],
    [7, 9, 11],
    [6, 10, 2],
    [7, 2, 11],
  ];
  const geo = new THREE.BufferGeometry(),
    colors = [],
    pos = [];
  faces.forEach((face, i) => {
    const color = new THREE.Color([0xffdb81, 0xfff9d9, 0xf39639, 0xffbe4a][i % 4]).multiplyScalar(1.6);
    for (const k of face) {
      pos.push(...points[k]);
      colors.push(...color.toArray());
    }
  });
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  group.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })));
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.85, 0.022, 4, 36),
    new THREE.MeshBasicMaterial({ color: 0xffcf55 }),
  );
  ring.position.y = 0.25;
  group.add(ring);
  const shadow = ring.clone();
  shadow.position.y = -0.94;
  shadow.rotation.x = pi / 2;
  group.add(shadow);
  return group;
}

export class Courier {
  constructor(game) {
    this.game = game;
    this.crane = paperCrane();
    this.trail = new THREE.InstancedMesh(
      new THREE.OctahedronGeometry(0.102),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(2.6, 1.25, 0.13),
        transparent: true,
        opacity: 0.92,
      }),
      36,
    );
    this.trail.frustumCulled = false;
    this.matrix = new THREE.Matrix4();
    this.trail.visible = this.crane.visible = false;
    game.scene.add(this.trail, this.crane);
    wind.onclick = () => this.sprint();
    this.time = this.charge = this.burst = 0;
  }
  sprint() {
    const { controls, profile } = this.game;
    if (!controls.enabled || controls.flyMode || controls.deck || !profile.level || this.charge > 0) return;
    this.burst = profile.level >= 7 ? 6 : 4;
    this.charge = this.burst + (profile.level >= 7 ? 2 : 4);
    this.game.tone(0);
  }
  start(id) {
    const { controls, audio } = this.game;
    const route = letters[id];
    this.id = id;
    this.active = true;
    this.count = 0;
    this.timeTaken = 0;
    this.burst = this.charge = 0;
    this.direction = Math.sign(route.to - route.from);
    audio.stopVoice();
    audio.guide = false;
    controls.travel(route.from, 0, (-this.direction * pi) / 2, -0.045);
    this.moveTarget();
    document.body.classList.add('delivering');
    bar.hidden = false;
    bar.innerHTML = '<b></b><span></span><button aria-label="退出传书">收起</button>';
    bar.querySelector('button').onclick = () => this.stop();
    this.timer = bar.querySelector('b');
    this.heading = bar.querySelector('span');
    this.heading.onclick = () => this.faceTarget();
    this.game.neighbors.clear();
  }
  faceTarget() {
    const p = this.crane.position,
      c = this.game.controls;
    c.yaw = angle(c.pos, p.x, p.z);
    c.pitch = -0.055;
  }
  moveTarget() {
    const { from, to } = letters[this.id];
    const x = from + (to - from) * [0.24, 0.61, 1][this.count];
    const z = [
      [0, 1.35, -1],
      [-0.65, 2.25, -1.55],
      [1.25, -2.2, 2],
    ][this.id][this.count];
    this.crane.position.set(x, height(x, z) + 1, z);
    this.crane.visible = true;
  }
  stop() {
    this.active = false;
    this.crane.visible = false;
    bar.hidden = true;
    document.body.classList.remove('delivering');
    this.game.audio.guide = this.game.narrate && !this.game.story;
    this.game.label = '';
    this.reset();
  }
  reset() {
    this.game.controls.wind = false;
    this.burst = 0;
    this.trail.visible = false;
    wind.hidden = true;
    document.body.classList.remove('sprinting');
  }
  // Around the river, lead along the road and across the arch, never through the water.
  drawTrail(pos, target) {
    let x = target.x,
      z = target.z;
    if (!this.active && Math.abs(x - pos.x) > 8) {
      if (Math.abs(pos.z) > 5) {
        x = pos.x;
        z = 0;
      } else {
        x -= Math.sign(x - pos.x) * 4;
        z = 0;
      }
    }
    const d = Math.hypot(x - pos.x, z - pos.z);
    let i = 0;
    for (let t = 0.9 + ((this.time * 3.8) % 1.1); t < Math.min(d, 39); t += 1.1) {
      const px = pos.x + ((x - pos.x) * t) / d,
        pz = pos.z + ((z - pos.z) * t) / d;
      const h = walkHeight(px, pz);
      if (h === null) continue;
      this.trail.setMatrixAt(
        i++,
        this.matrix.makeRotationY(t * 2).setPosition(px, h + 0.26 + 0.1 * Math.sin(t + this.time * 5), pz),
      );
    }
    this.trail.visible = i > 0;
    this.trail.count = i;
    this.trail.instanceMatrix.needsUpdate = true;
  }
  update(dt) {
    const { controls: c, current, profile, film, viewfinder } = this.game;
    this.time += dt;
    this.charge = Math.max(0, this.charge - dt);
    if (!profile.level || c.deck || film || viewfinder || c.flyMode || !c.enabled) {
      if (!wind.hidden) this.reset();
      return;
    }
    this.burst = Math.max(0, this.burst - dt);
    c.wind = this.burst > 0;
    document.body.classList.toggle('sprinting', c.wind);
    if (wind.hidden) wind.hidden = false;
    const text = c.wind
      ? '疾行 ' + Math.ceil(this.burst)
      : this.charge
        ? '回气 ' + Math.ceil(this.charge)
        : c.isTouch
          ? '踏风'
          : 'Q 踏风';
    if (text !== this.windText) {
      this.windText = text;
      wind.querySelector('span').textContent = text;
      wind.setAttribute('aria-label', text);
      wind.disabled = !!this.charge;
    }
    if (this.active) {
      const p = this.crane.position;
      const d = Math.hypot(c.pos.x - p.x, c.pos.z - p.z);
      const yaw = angle(c.pos, p.x, p.z);
      this.crane.rotation.y = yaw;
      this.crane.children[0].rotation.y = Math.sin(this.time * 2) * 0.52;
      this.crane.children[0].position.y = 0.15 * Math.sin(this.time * 4);
      if (this.timeTaken || c.moving) this.timeTaken += dt;
      const turn = yaw - c.yaw;
      const dir =
        Math.cos(turn) < -0.5
          ? '身后'
          : Math.abs(Math.sin(turn)) < 0.16
            ? '前方'
            : Math.sin(turn) > 0
              ? '左侧'
              : '右侧';
      const elapsed = `纸鹤 ${this.count} / 3　${this.timeTaken.toFixed(1)} 秒`;
      if (this.timer.textContent !== elapsed) this.timer.textContent = elapsed;
      const line = `${dir} ${Math.ceil(d)} 米 · ${Math.cos(turn) < -0.5 ? (c.isTouch ? '轻触此处转身' : '按 E 转身') : '靠近纸鹤'}`;
      if (this.heading.textContent !== line) this.heading.textContent = line;
      if (d < (profile.level >= 4 ? 2.125 : 1.7)) {
        this.count++;
        this.game.tone(this.count === 3 ? 1 : 0);
        if (this.count === 3) {
          this.stop();
          this.game.delivered(this.id, Math.max(0.1, this.timeTaken));
          return;
        }
        this.moveTarget();
      }
      this.drawTrail(c.pos, p);
    } else if (current && c.wind && profile.level >= 2) this.drawTrail(c.pos, current);
    else this.trail.visible = false;
  }
}
