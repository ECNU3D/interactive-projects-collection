// 汴河引灯。与自由乘舟共用一条舢板和水流模拟，只有本段的航迹由玩家控制。
import * as THREE from 'three';
import { RIVER, walkHeight } from './layout.js';

const bank = 409,
  width = 12,
  prow = 2.35,
  finish = -75;
const route = [
  [415, 44],
  [411, 30],
  [418.8, 16],
  [417.6, 2],
  [411.5, -12],
  [418.4, -26],
  [413.8, -40],
  [419.2, -54],
  [411.4, -68],
];
const keys = { KeyA: -1, ArrowLeft: -1, KeyD: 1, ArrowRight: 1 };
const { clamp, smoothstep, lerp } = THREE.MathUtils;
const tau = Math.PI * 2;
const icon = `<svg viewBox="0 0 32 26" aria-hidden="true"><path d="M16 22Q5 13 16 2Q27 13 16 22ZM16 22Q4 22 3 7Q9 8 11 12M16 22Q28 22 29 7Q23 8 21 12M1 16Q5 25 16 23Q27 25 31 16"/></svg>`;

// 折纸莲灯。逐片弯曲，花心和叶缘透出暖光。全部灯共享网格和材质。
function lanternGeometry(jade) {
  const vertices = [],
    colors = [],
    index = [];
  const inner = new THREE.Color(jade ? 0xe5fffd : 0xfff1a1).multiplyScalar(2.6);
  const rim = new THREE.Color(jade ? 0x71ffd6 : 0xffbe6e).multiplyScalar(1.6);
  const edge = new THREE.Color(jade ? 0x007299 : 0xe03731);
  const mid = new THREE.Color(jade ? 0x19dfc1 : 0xff7340);
  const c = new THREE.Color();
  for (let layer = 0; layer < 3; layer++) {
    const n = 10 - layer * 2;
    for (let j = 0; j < n; j++) {
      const a = (tau * j) / n + layer * 0.84,
        dx = Math.cos(a),
        dz = Math.sin(a);
      for (let i = 0; i <= 9; i++) {
        const t = i / 9;
        const fold = Math.sin(Math.PI * t) ** 0.83;
        for (let k = 0; k <= 6; k++) {
          const s = k / 3 - 1;
          const r = 0.066 + (0.81 - 0.225 * layer) * t - 0.07 * s * s * fold;
          const y = 0.064 + (0.31 + 0.145 * layer) * t ** 1.56 + 0.106 * s * s * fold;
          const w = (0.249 - 0.049 * layer) * fold * s;
          vertices.push(r * dx - w * dz, y, r * dz + w * dx);
          c.copy(inner)
            .lerp(mid, 0.86 * t)
            .lerp(edge, (0.57 - 0.18 * layer) * Math.abs(s) + t * 0.31);
          if (k === 0 || k === 6 || i === 9) c.lerp(rim, 0.69);
          else if (k === 3) c.multiplyScalar(1.24);
          colors.push(c.r, c.g, c.b);
          if (i && k) {
            const v = vertices.length / 3 - 1;
            index.push(v - 8, v - 1, v, v - 8, v, v - 7);
          }
        }
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(index);
  return geo;
}

export function lights(scene, deck, targets = route) {
  const group = new THREE.Group();
  group.name = 'BianRiverLotuses';
  scene.add(group);
  const cargo = new THREE.Group();
  cargo.name = 'LanternDeck';
  deck.add(cargo);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 96;
  const ctx = canvas.getContext('2d');
  const radial = ctx.createRadialGradient(48, 48, 0, 48, 48, 48);
  for (const [stop, alpha] of [
    [0, 1],
    [0.13, 0.77],
    [0.47, 0.26],
    [1, 0],
  ])
    radial.addColorStop(stop, `rgba(255,255,255,${alpha})`);
  ctx.fillStyle = radial;
  ctx.fillRect(0, 0, 96, 96);
  const map = new THREE.CanvasTexture(canvas);
  const glow = {
    map,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    color: 0xffa13e,
  };
  const halo = new THREE.SpriteMaterial({ ...glow, opacity: 0.66 });
  const reflection = new THREE.MeshBasicMaterial({ ...glow, opacity: 0.85 });
  const paper = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const fire = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffea93).multiplyScalar(6) });
  const petals = lanternGeometry();
  const flame = new THREE.LatheGeometry(
    [
      [0, 0],
      [0.104, 0.085],
      [0.11, 0.22],
      [0.061, 0.32],
      [0, 0.49],
    ].map(([x, y]) => new THREE.Vector2(x, y)),
    12,
  );
  const plane = new THREE.PlaneGeometry(3.38, 6.1).rotateX(-Math.PI / 2);
  const pair = targets !== route;
  const jadePetals = pair && lanternGeometry(true);
  const teal = { ...glow, color: 0x22ffc9 };
  const jadeHalo = new THREE.SpriteMaterial({ ...teal, opacity: 0.77 });
  const jadeReflection = new THREE.MeshBasicMaterial({ ...teal, opacity: 0.89 });
  const jadeFire = new THREE.MeshBasicMaterial({ color: new THREE.Color(0x62ffe2).multiplyScalar(4) });
  const pads = targets.map(([x, z], index) => {
    const jade = pair && index % 2;
    const flower = new THREE.Group();
    flower.position.set(x, RIVER.waterY, z);
    const body = new THREE.Mesh(jade ? jadePetals : petals, paper);
    const wick = new THREE.Mesh(flame, jade ? jadeFire : fire);
    wick.position.y = 0.47;
    const aura = new THREE.Sprite(jade ? jadeHalo : halo);
    aura.position.y = 0.64;
    const shine = new THREE.Mesh(plane, jade ? jadeReflection : reflection);
    shine.position.set(0, 0.1, 0.57);
    flower.add(body, wick, aura, shine);
    group.add(flower);
    return { flower, body, wick, aura, shine, index };
  });
  // 只让当前目标显示水纹。所有特效都走同一次世界渲染与水面反射。
  const ringGeo = new THREE.RingGeometry(0.97, 1, 64).rotateX(-Math.PI / 2);
  const ripple = new THREE.Mesh(
    ringGeo,
    new THREE.MeshBasicMaterial({
      color: 0xffcd6a,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  const sparks = new Float32Array(32 * 3);
  const burstGeo = new THREE.BufferGeometry();
  burstGeo.setAttribute('position', new THREE.BufferAttribute(sparks, 3).setUsage(THREE.DynamicDrawUsage));
  const burst = new THREE.Points(
    burstGeo,
    new THREE.PointsMaterial({ ...glow, size: 0.195, color: 0xffe491 }),
  );
  burst.visible = false;
  burst.frustumCulled = false;
  group.add(ripple, burst);
  const other = pair && new THREE.Mesh(ringGeo, ripple.material.clone());
  if (other) {
    other.material.color.setHex(0x52ffcc);
    group.add(other);
  }
  return {
    hit(i, t) {
      const pad = pads[i],
        slot = cargo.children.length;
      burst.position.copy(pad.flower.position);
      burst.material.color.setHex(pair && i % 2 ? 0x80ffe9 : 0xffe491);
      burst.visible = true;
      // 转成随船坐标，让刚收的灯越过船舷，落在船工与船首缆绳之间。
      pad.start = cargo.worldToLocal(pad.flower.position.clone());
      pad.end = new THREE.Vector3([0, 0.56, -0.56][slot % 3], 0.65, 1.32 - 0.81 * Math.floor(slot / 3));
      pad.taken = t;
      cargo.add(pad.flower);
    },
    update(t, boat, next, elapsed, radius) {
      for (const { flower, body, wick, aura, shine, index, taken, start, end } of pads) {
        const phase = t * 1.96 + index * 1.87;
        if (end) {
          const u = clamp((t - taken) / 0.78, 0, 1);
          flower.position.lerpVectors(start, end, smoothstep(u, 0, 1));
          flower.position.y += 6.5 * u * (1 - u);
          flower.scale.setScalar(lerp(1, 0.294, 1 - (1 - u) ** 3));
          body.position.y = 0;
          body.rotation.set(0, index, 0);
          shine.visible = u === 1;
          shine.position.set(0, 0.016, 0);
          shine.scale.set(1.09, 0.59, 1);
        } else {
          const ahead = boat.z - flower.position.z;
          flower.visible = ahead <= 62 && ahead >= -15;
          if (!flower.visible) continue;
          body.position.y = 0.026 + 0.047 * Math.sin(phase);
          body.rotation.set(0.083 * Math.cos(phase), index + t * 0.31, 0.057 * Math.sin(phase * 0.88));
          shine.scale.x = 0.82 + 0.17 * Math.sin(phase * 2.4);
        }
        wick.position.y = body.position.y + 0.47;
        wick.scale.y = 0.99 + 0.09 * Math.sin(phase * 4.23);
        wick.rotation.z = 0.14 * Math.cos(phase * 2.8);
        const s =
          (index === next || (pair && index === next + 1) ? 3.42 : 2.12) + Math.sin(phase * 3.26) * 0.17;
        aura.scale.set(s, s, 1);
      }
      ripple.visible = next < targets.length;
      if (other) other.visible = ripple.visible;
      if (ripple.visible) {
        const [x, z] = targets[next];
        ripple.position.set(x, RIVER.waterY + 0.098, z);
        ripple.scale.setScalar(radius * (0.97 + 0.03 * Math.cos(3 * t)));
        ripple.material.opacity = 0.63 + 0.24 * Math.sin(3 * t);
        if (other) {
          other.position.copy(ripple.position);
          other.position.x = targets[next + 1][0];
          other.scale.copy(ripple.scale);
          other.material.opacity = ripple.material.opacity;
        }
      }
      if (!burst.visible) return;
      const u = Math.min(1, elapsed / 1.05);
      burst.visible = u < 1;
      burst.material.opacity = 1 - u * u;
      for (let j = 0; j < sparks.length; j += 3) {
        const a = j * 2.39996,
          r = (0.46 + ((j * 7) % 13) * 0.13) * (1 - (1 - u) ** 3);
        sparks[j] = Math.cos(a) * r;
        sparks[j + 1] = 0.33 + (2.4 + (j % 11) * 0.37) * u - 3.2 * u * u;
        sparks[j + 2] = Math.sin(a) * r;
      }
      burstGeo.attributes.position.needsUpdate = true;
    },
    dispose() {
      if (pair) {
        jadePetals.dispose();
        other.material.dispose();
      }
      cargo.removeFromParent();
      group.removeFromParent();
      for (const item of [
        map,
        jadeHalo,
        jadeReflection,
        jadeFire,
        halo,
        reflection,
        paper,
        fire,
        petals,
        flame,
        plane,
        ringGeo,
        ripple.material,
        burstGeo,
        burst.material,
      ])
        item.dispose();
    },
  };
}

function makeHud(assist, magnet, touch) {
  const root = document.createElement('section');
  root.id = 'lantern-run';
  root.setAttribute('aria-label', '汴河引灯');
  root.innerHTML = `<div class="lr-tally">
    ${icon}<div><span class="lr-title">汴河引灯</span>
    <b class="lr-score">0</b><span class="lr-nine"> / 9</span>
    <div class="lr-pips" aria-hidden="true">${'<i></i>'.repeat(route.length)}</div></div>
    <span class="lr-goal">集齐三盏</span>
    ${assist || magnet ? '<span class="lr-perk">' + (assist ? '助航' : '吸附') + '</span>' : ''}
  </div>
  <button class="lr-exit" type="button" aria-label="退出引灯，返回岸上">
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 5 3 12l7 7M3 12h13c4 0 5-3 5-6"/></svg>返岸
  </button>
  <div class="lr-course">
    <div class="lr-feedback" role="status"></div>
    <div class="lr-guide"><span class="lr-turn"></span><span class="lr-dist"></span></div>
    <div class="lr-track" aria-hidden="true"><span class="lr-window"></span><span class="lr-lotus">${icon}</span><span class="lr-pilot"></span></div>
    <div class="lr-hint">${touch ? '按住两侧打舵' : '按住 A / D 或 ← / → 打舵'}，松开直行</div>
  </div>
  ${[-1, 1]
    .map(
      (d) => `<button class="lr-steer" type="button" data-rudder="${d}" aria-label="${d < 0 ? '左' : '右'}转">
    <svg viewBox="0 0 32 24" aria-hidden="true"><path d="M22 2 10 12l12 10M31 5l-8 7 8 7"/></svg>
    <span>${touch ? (d < 0 ? '左舵' : '右舵') : d < 0 ? 'A' : 'D'}</span></button>`,
    )
    .join('')}`;
  document.body.append(root);
  const find = (name) => root.querySelector('.lr-' + name);
  return {
    root,
    exit: find('exit'),
    score: find('score'),
    goal: find('goal'),
    pips: find('pips').children,
    turn: find('turn'),
    dist: find('dist'),
    track: find('track'),
    feedback: find('feedback'),
    hint: find('hint'),
    buttons: [...root.querySelectorAll('.lr-steer')],
  };
}

export class LanternRun {
  constructor({ scene, camera, world, controls, audio, onFinish, onQuit }) {
    Object.assign(this, { scene, camera, world, controls, audio, onFinish, onQuit });
    this.active = false;
  }

  embark() {
    const { controls: c, world, audio } = this;
    const { x, z } = c.pos;
    this.land =
      c.deck || c.flyMode || walkHeight(x, z) === null ? [371, -9, -1.6, -0.1] : [x, z, c.yaw, c.pitch];
    this.enabled = c.enabled;
    this.savedGuide = audio.guide;
    audio.stopVoice();
    audio.guide = false;
    c.pause();
    c.travel(415, 58, 0, -0.28);
    c.deck = world.boats.board();
    c.chase = true;
    c.moving = false;
    this.boat = world.boats.sampan;
    // 西侧漕船有一支长橹伸到航线内侧，接近时留出扫桨的水面。
    this.barge = world.boats.moving.find(
      (boat) => boat !== this.boat && boat.cruise && boat.x > bank + width && boat.x < bank + width + 8,
    );
    // 停用巡航位移；原来的桨、人物、尾浪和船身起伏仍由 Boats 更新。
    this.cruise = this.boat.cruise;
    this.boat.cruise = 0;
    this.boat.force = 1.39;
    this.cameraX = c.deck.position.x;
  }

  start({ assist = false, magnet = false } = {}) {
    if (this.active) return;
    this.embark();
    this.speed = assist ? 3.1 : 3.72;
    this.radius = (assist ? 2.81 : 1.68) * (magnet ? 1.25 : 1);
    this.t = this.index = this.score = this.streak = this.combo = this.vx = 0;
    this.lastHit = -10;
    this.lamps = lights(this.scene, this.controls.deck);
    this.ui = makeHud(assist, magnet, this.controls.isTouch);
    this.ui.track.style.setProperty('--lr-span', (this.radius / width) * 100 + '%');
    this.active = true;
    this.bind();
    this.update(0);
  }

  bind() {
    const { root, buttons, exit } = this.ui;
    const held = new Map();
    this.inputs = new AbortController();
    const { signal } = this.inputs;
    const steer = () => {
      let d = 0;
      for (const v of held.values()) d = v;
      this.turn = d;
      for (const btn of buttons) btn.classList.toggle('pressed', d === Number(btn.dataset.rudder));
    };
    steer();
    const key = (e) => {
      if (!keys[e.code] || (e.type === 'keydown' && (e.altKey || e.metaKey || e.ctrlKey))) return;
      e.preventDefault();
      if (e.type === 'keydown') held.set(e.code, keys[e.code]);
      else held.delete(e.code);
      steer();
    };
    window.addEventListener('keydown', key, { capture: true, signal });
    window.addEventListener('keyup', key, { capture: true, signal });
    this.release = () => {
      held.clear();
      steer();
    };
    window.addEventListener('blur', this.release, { signal });
    for (const b of buttons) {
      const up = (e) => {
        held.delete(e.pointerId);
        steer();
      };
      b.addEventListener(
        'pointerdown',
        (e) => {
          if (e.button !== 0) return;
          e.preventDefault();
          b.setPointerCapture(e.pointerId);
          held.set(e.pointerId, Number(b.dataset.rudder));
          steer();
        },
        { signal },
      );
      for (const name of ['pointercancel', 'pointerup', 'lostpointercapture'])
        b.addEventListener(name, up, { signal });
    }
    root.addEventListener('contextmenu', (e) => e.preventDefault(), { signal });
    exit?.addEventListener(
      'click',
      () => {
        if (!this.active) return;
        this.stop();
        this.onQuit();
      },
      { signal },
    );
  }

  steer(dt) {
    const p = this.boat.g.position;
    // 对指数响应求积分，松舵有一小段惯性，低帧率下仍是同一条航线。
    const target = this.turn * 3.85,
      drag = this.turn ? 5.25 : 7.65;
    const dv = (target - this.vx) * (1 - Math.exp(-drag * dt));
    this.vx += dv;
    const neighbor = this.barge?.g.position;
    const right = neighbor
      ? lerp(neighbor.x - 6.65, bank + width, smoothstep(Math.abs(neighbor.z - p.z), 8, 21))
      : bank + width;
    const x = clamp(p.x + target * dt - dv / drag, bank, right);
    if (x <= bank || x >= right) this.vx = 0;
    this.placeBoat(x, p.z - this.speed * dt, dt);
  }

  placeBoat(x, z, dt) {
    const hull = this.boat.g,
      p = hull.position,
      oldX = p.x,
      oldZ = p.z,
      prev = hull.rotation.y;
    p.x = x;
    p.z = z;
    hull.rotation.y = lerp(prev, Math.PI - 0.54 * Math.atan2(this.vx, this.speed), 1 - Math.exp(-10 * dt));
    // Boats 在主循环中先采样桨叶。将入水点同步到打舵后的船体。
    const b = this.boat.blade,
      da = hull.rotation.y - prev;
    const dx = b.x - oldX,
      dz = b.y - oldZ;
    b.x = p.x + dx * Math.cos(da) + dz * Math.sin(da);
    b.y = p.z + dz * Math.cos(da) - dx * Math.sin(da);
  }

  resolve(hit) {
    const { ui } = this;
    if (hit) {
      this.lamps.hit(this.index, this.t);
      this.score++;
      this.streak++;
      this.combo = Math.max(this.combo, this.streak);
      ui.score.textContent = this.score;
      ui.goal.textContent = this.score >= 3 ? '可接阿禾' : '还差' + (3 - this.score) + '盏';
      ui.feedback.textContent = this.streak > 1 ? `+1　${this.streak} 连收` : '收灯 +1';
    } else {
      this.streak = 0;
      ui.feedback.textContent = '错过一盏';
    }
    ui.pips[this.index].className = hit ? 'lit' : 'miss';
    ui.feedback.classList.toggle('miss', !hit);
    ui.feedback.hidden = false;
    ui.feedback.animate?.(
      [
        { transform: 'translateY(8px)', opacity: 0 },
        { transform: 'translateY(0)', opacity: 1 },
      ],
      { duration: 195 },
    );
    this.audio.cue(this.streak ? 'gold' : 'miss', this.streak);
    this.lastHit = this.t;
    this.index++;
  }

  follow(dt) {
    const { camera, controls: c } = this;
    const p = c.deck.position;
    const narrow = clamp((1.05 - camera.aspect) * 1.6, 0, 1);
    const z = p.z + 9.85 + narrow * 1.35;
    const clear = smoothstep(Math.abs(z), 7.8, 20.4);
    const h = lerp(4.05, 6.84 + 0.66 * narrow, clear);
    // 不使用船体横滚和上下起伏；靠近桥洞时提前降到横梁以下。
    this.cameraX = lerp(this.cameraX, p.x, 1 - Math.exp(-6.9 * dt));
    c.pos.set(this.cameraX, RIVER.waterY + h, z);
    c.pitch = -Math.atan2(h - 0.67, z - p.z + 7);
    camera.position.copy(c.pos);
    camera.lookAt(lerp(this.cameraX, p.x, 0.46), RIVER.waterY + 0.67, p.z - 7);
  }

  guide() {
    const { ui, controls: c } = this;
    const p = c.deck.position;
    const target = route[this.index];
    if (this.t - this.lastHit > 1.32) ui.feedback.hidden = true;
    if (!target) {
      ui.turn.textContent = this.score >= 3 ? '引灯归家' : '驶回渡口';
      ui.dist.hidden = ui.track.hidden = ui.hint.hidden = true;
      return;
    }
    const [x, z] = target,
      diff = x - p.x;
    const aligned = Math.abs(diff) <= this.radius;
    const turn = aligned ? (this.turn ? '已对准 · 松舵' : '已对准') : diff < 0 ? '← 向左打舵' : '向右打舵 →';
    const dist = Math.max(0, Math.ceil(p.z - prow - z)) + ' 米';
    if (ui.turn.textContent !== turn) ui.turn.textContent = turn;
    if (ui.dist.textContent !== dist) ui.dist.textContent = dist;
    ui.root.classList.toggle('aligned', aligned);
    if (this.lastX !== p.x) {
      this.lastX = p.x;
      ui.track.style.setProperty('--lr-x', (((p.x - bank) / width) * 100).toFixed(2) + '%');
    }
    if (this.lastGoal !== x) {
      this.lastGoal = x;
      ui.track.style.setProperty('--lr-goal', ((x - bank) / width) * 100 + '%');
    }
  }

  update(dt) {
    if (!this.active) return;
    this.t += dt;
    this.steer(dt);
    this.follow(dt);
    const p = this.controls.deck.position,
      target = route[this.index];
    if (target) {
      const d = p.z - prow - target[1];
      if (d <= 1.29 && d >= -1.44 && Math.abs(p.x - target[0]) <= this.radius) this.resolve(true);
      else if (d < -1.44) this.resolve(false);
    }
    this.lamps.update(this.t, p, this.index, this.t - this.lastHit, this.radius);
    this.guide();
    this.audio.update?.(this.controls.pos, dt, this.controls);
    if (p.z <= finish) {
      const result = { score: this.score, combo: this.combo };
      this.stop();
      this.onFinish(result);
    }
  }

  stop() {
    if (!this.active) return;
    this.active = false;
    this.inputs.abort();
    this.ui.root.remove();
    this.lamps.dispose();
    this.ui = this.lamps = null;
    this.lastX = this.lastGoal = null;
    this.boat.cruise = this.cruise;
    this.boat.g.rotation.y = Math.PI;
    this.boat.g.position.x = this.boat.x;
    this.audio.guide = this.savedGuide;
    this.audio.disembark();
    this.controls.travel(...this.land);
    this.controls.aim();
    if (this.enabled) this.controls.start();
  }
}
