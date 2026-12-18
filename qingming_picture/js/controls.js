// 第一人称漫游控制：指针锁定 + WASD + 桥拱行走 + 碰撞 + 鸟瞰模式 + 触屏摇杆
import * as THREE from 'three';
import { terrainY } from './terrain.js';
import { walkHeight, colliders, WORLD, RIVER, BRIDGE } from './layout.js';

const EYE = 1.68;
const WALK = 5.2,
  RUN = 11;
const FLY_EYE = 55;

export class WalkControls {
  constructor(camera, domElement) {
    this.camera = camera;
    this.dom = domElement;
    this.yaw = -Math.PI / 2 + 0.35; // 初始朝东（+X）
    this.pitch = -0.04;
    this.pos = new THREE.Vector3(30, EYE, 6);
    this.keys = {};
    this.locked = false;
    this.flyMode = false;
    this.flyT = 0; // 0 walk .. 1 fly（平滑过渡）
    this.bobPhase = 0;
    this.moving = false;
    this.enabled = false;
    // 触屏笔记本有时仍会报告鼠标为主指针。
    this.isTouch =
      navigator.maxTouchPoints > 0 ||
      matchMedia('(any-pointer: coarse)').matches ||
      new URLSearchParams(location.search).has('touch');
    this.reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
    this.joy = { x: 0, y: 0 }; // 虚拟摇杆向量（+x 右，+y 下）

    document.addEventListener('keydown', (e) => {
      if (!this.enabled || !e.code || e.altKey || e.ctrlKey || e.metaKey || e.isComposing) return;
      if (e.code.startsWith('Arrow')) e.preventDefault();
      this.keys[e.code] = true;
      if (e.code === 'KeyM' && !e.repeat && !document.body.classList.contains('delivering')) this.toggleFly();
      if (e.code === 'KeyC') this.pitch = this.chase ? -0.42 : this.flyMode ? -0.62 : -0.055;
    });
    document.addEventListener('keyup', (e) => delete this.keys[e.code]);
    window.addEventListener('blur', () => this.clear());
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.clear();
    });
    this._bindPointers();
  }

  _look(dx, dy) {
    const limit = Math.PI / 2 - 0.06;
    this.yaw -= dx;
    this.pitch = THREE.MathUtils.clamp(this.pitch - dy, -limit, limit);
  }

  // 摇杆和视角各保留一个指针，滑出起始区域或第二指先松开也互不干扰。
  _bindPointers() {
    const pad = document.getElementById('joystick');
    const knob = document.getElementById('joy-knob');
    const narrow = matchMedia('(max-width:700px), (max-width:980px) and (max-height:500px)');
    const layout = () => {
      pad.classList.toggle('hidden', !this.isTouch && !narrow.matches);
      this.releasePointers();
    };
    let stick, view;
    const center = () => {
      stick = null;
      this.joy.x = this.joy.y = 0;
      knob.style.transform = '';
      pad.classList.remove('pushed', 'running');
    };
    this.releasePointers = () => {
      view = null;
      center();
    };
    layout();
    narrow.addEventListener?.('change', layout);
    window.addEventListener('orientationchange', () => this.clear());
    const move = (e) => {
      if (e.pointerId !== stick || !this.enabled) return;
      const r = pad.getBoundingClientRect();
      const radius = r.width / 2;
      if (!radius) return center();
      let x = e.clientX - r.left - radius;
      const y = e.clientY - r.top - radius;
      // 收掉手指在中心的抖动和直行时的小偏差，推到外圈连续加速。
      if (Math.abs(x) < Math.abs(y) * 0.1) x = 0;
      const len = Math.hypot(x, y);
      const power = THREE.MathUtils.clamp((len / radius - 0.13) / 0.87, 0, 1);
      this.joy.x = (x * power) / (len || 1);
      this.joy.y = (y * power) / (len || 1);
      const travel = radius * 0.76;
      knob.style.transform = `translate(${this.joy.x * travel}px,${this.joy.y * travel}px)`;
      pad.classList.toggle('running', power >= 0.85);
    };
    pad.addEventListener('pointerdown', (e) => {
      if (!this.enabled || stick != null || e.button !== 0) return;
      e.preventDefault();
      stick = e.pointerId;
      pad.setPointerCapture(stick);
      pad.classList.add('pushed');
      move(e);
    });
    pad.addEventListener('pointermove', move);
    this.dom.addEventListener('pointerdown', (e) => {
      if (!this.enabled || this.locked || view || e.button !== 0) return;
      e.preventDefault();
      this.dom.setPointerCapture(e.pointerId);
      view = { id: e.pointerId, x: e.clientX, y: e.clientY, dragged: false };
    });
    this.dom.addEventListener('pointermove', (e) => {
      if (!this.enabled || view?.id !== e.pointerId) return;
      const dx = e.clientX - view.x,
        dy = e.clientY - view.y;
      if (!view.dragged && Math.hypot(dx, dy) < 3) return;
      view.dragged = true;
      view.x = e.clientX;
      view.y = e.clientY;
      const scale = e.pointerType === 'mouse' ? 0.0033 : 0.0046;
      this._look(dx * scale, dy * scale * 0.85);
    });
    for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      pad.addEventListener(name, (e) => {
        if (stick === e.pointerId) center();
      });
      this.dom.addEventListener(name, (e) => {
        if (view?.id !== e.pointerId) return;
        const click = !view.dragged && name === 'pointerup' && e.pointerType === 'mouse';
        view = null;
        if (click && this.enabled && !this.locked) this.dom.requestPointerLock?.()?.catch(() => {});
      });
    }
    document.addEventListener('pointerlockchange', () => {
      this.locked = document.pointerLockElement === this.dom;
      if (this.locked && !this.enabled) document.exitPointerLock();
    });
    document.addEventListener('mousemove', (e) => {
      if (this.enabled && this.locked) this._look(e.movementX * 0.0021, e.movementY * 0.0019);
    });
  }

  clear() {
    this.keys = {};
    this.releasePointers();
    this.moving = false;
  }
  start() {
    this.enabled = true;
  }
  pause() {
    this.enabled = false;
    this.clear();
    if (document.pointerLockElement) document.exitPointerLock();
  }
  travel(x, z, yaw = -Math.PI / 2, pitch = -0.075) {
    this.clear();
    this.deck = null;
    this.chase = false;
    this.flyMode = false;
    this.flyT = 0;
    this.yaw = yaw;
    this.pitch = pitch;
    this.pos.set(x, (walkHeight(x, z) ?? 0) + EYE, z);
  }

  toggleFly() {
    if (this.deck) {
      this.chase = !this.chase;
      if (this.chase) {
        this.deckView = [this.yaw, this.pitch];
        this.yaw = -0.57;
        this.pitch = -0.42;
      } else [this.yaw, this.pitch] = this.deckView;
      return;
    }
    this.flyMode = !this.flyMode;
    if (this.flyMode) this.pitch = Math.min(this.pitch, -0.62);
    else this.pitch = Math.max(this.pitch, -0.1);
  }

  update(dt) {
    if (!this.enabled) return;
    // 低帧率时也走完主循环计入追鹤计时的时间，每次碰撞检测仍不超过 50 毫秒。
    const steps = Math.max(1, Math.ceil(dt / 0.05));
    for (let i = 0; i < steps; i++) this._step(dt / steps);
  }

  _step(dt) {
    const k = this.keys;
    this._look(((k.KeyX || 0) - (k.KeyZ || 0)) * dt * 2, ((k.KeyF || 0) - (k.KeyR || 0)) * dt * 1.4);

    if (this.deck) {
      if (this.chase) {
        // Let the viewer orbit the skiff, ducking below the arch and its cross beams.
        const hull = this.deck.position;
        this.pitch = THREE.MathUtils.clamp(this.pitch, -1.13, -0.07);
        const radius = 11.5 * Math.cos(this.pitch);
        const x = hull.x + radius * Math.sin(this.yaw),
          z = hull.z + radius * Math.cos(this.yaw);
        const clear = THREE.MathUtils.smoothstep(Math.min(Math.abs(z), Math.abs(hull.z)), 8, 20);
        const height = 1.3 - 11.5 * Math.sin(this.pitch);
        this.pos.set(x, hull.y + THREE.MathUtils.lerp(Math.min(2.3, height), height, clear), z);
        this.camera.position.copy(this.pos);
        this.camera.lookAt(hull.x, hull.y + 1.19, hull.z);
        return;
      }
      this.pos.set(0.02, 2.04, -0.12).applyQuaternion(this.deck.quaternion).add(this.deck.position);
      this.aim();
      return;
    }
    // 走/飞 过渡
    const target = this.flyMode ? 1 : 0;
    this.flyT += (target - this.flyT) * Math.min(1, dt * 2.2);

    let fwd = (k['KeyW'] || k['ArrowUp'] ? 1 : 0) - (k['KeyS'] || k['ArrowDown'] ? 1 : 0);
    let strafe = (k['KeyD'] || k['ArrowRight'] ? 1 : 0) - (k['KeyA'] || k['ArrowLeft'] ? 1 : 0);
    // 摇杆并入（上推为前进；推满自动疾行）
    fwd += -this.joy.y;
    strafe += this.joy.x;
    const mag = Math.hypot(fwd, strafe);
    const run =
      k.ShiftLeft || k.ShiftRight
        ? 1
        : THREE.MathUtils.smoothstep(Math.hypot(this.joy.x, this.joy.y), 0.74, 0.96);
    const speedBase =
      this.flyT > 0.5 ? THREE.MathUtils.lerp(28, 60, run) : THREE.MathUtils.lerp(WALK, RUN, run);

    let vx = 0,
      vz = 0;
    if (mag > 0) {
      const sy = Math.sin(this.yaw),
        cy = Math.cos(this.yaw);
      // 前向（水平投影）
      vx = -sy * fwd + cy * strafe;
      vz = -cy * fwd - sy * strafe;
      const len = Math.hypot(vx, vz) || 1;
      const sprint = this.wind && this.flyT < 0.12 && !this.flyMode && !this.framing;
      const spd = (sprint ? 17 : speedBase) * Math.min(1, mag);
      vx = (vx / len) * spd;
      vz = (vz / len) * spd;
    }
    this.moving = mag > 0;

    let nx = this.pos.x + vx * dt;
    let nz = this.pos.z + vz * dt;

    // 世界边界
    nx = Math.max(WORLD.x0 + 12, Math.min(WORLD.x1 - 12, nx));
    nz = Math.max(WORLD.z0 + 14, Math.min(WORLD.z1 - 14, nz));

    if (this.flyT < 0.5) {
      // ---- 地面模式碰撞 ----
      // 桥面上：限制 z 在桥宽内
      const h0 = walkHeight(nx, nz);
      if (h0 === null) {
        // 尝试只沿一个轴滑动
        if (walkHeight(this.pos.x, nz) !== null) nx = this.pos.x;
        else if (walkHeight(nx, this.pos.z) !== null) nz = this.pos.z;
        else {
          nx = this.pos.x;
          nz = this.pos.z;
        }
      }
      // 桥上防跌落：在桥拱 x 范围且接近桥宽边缘时夹住
      if (nx > BRIDGE.x0 && nx < BRIDGE.x1 && Math.abs(nz) < BRIDGE.deckHalfW + 1.2) {
        const inRiverX = nx > RIVER.bank0 + 2 && nx < RIVER.bank1 - 2;
        if (inRiverX) nz = Math.max(-BRIDGE.walkHalfW, Math.min(BRIDGE.walkHalfW, nz));
      }
      // 建筑碰撞盒
      for (let i = 0; i < colliders.length; i++) {
        const b = colliders[i];
        const R = b.sidestep ? 0.32 : 0.55;
        if (b.sidestep) nz = b.sidestep(nx, nz, R, dt);
        if (nx > b.x0 - R && nx < b.x1 + R && nz > b.z0 - R && nz < b.z1 + R) {
          const dxl = nx - (b.x0 - R),
            dxr = b.x1 + R - nx;
          const dzl = nz - (b.z0 - R),
            dzr = b.z1 + R - nz;
          const m = Math.min(dxl, dxr, dzl, dzr);
          if (m === dxl) nx = b.x0 - R;
          else if (m === dxr) nx = b.x1 + R;
          else if (m === dzl) nz = b.z0 - R;
          else nz = b.z1 + R;
        }
      }
    }

    this.pos.x = nx;
    this.pos.z = nz;

    // 从空中返回时，避免落入水中。
    if (!this.flyMode && this.flyT < 0.5 && walkHeight(nx, nz) === null) {
      nx = this.pos.x = nx < BRIDGE.cx ? RIVER.bank0 - 1 : RIVER.bank1 + 1;
    }
    // 高度
    const groundH = walkHeight(nx, nz) || terrainY(nx, nz);
    let eyeY = groundH + EYE;
    // 步伐微晃
    if (!this.reduceMotion.matches && this.moving && this.flyT < 0.4) {
      this.bobPhase += dt * (7.5 + run * 3.5);
      eyeY += Math.sin(this.bobPhase) * 0.045;
    }
    const flyY = FLY_EYE + (this.reduceMotion.matches ? 0 : Math.sin(performance.now() * 0.0004) * 1.5);
    const y = eyeY + (flyY - eyeY) * this.flyT;
    this.pos.y += (y - this.pos.y) * Math.min(1, dt * (this.flyT > 0.05 && this.flyT < 0.95 ? 2.0 : 14));

    this.aim();
  }

  aim() {
    this.camera.position.copy(this.pos);
    const cy = Math.cos(this.pitch);
    this.camera.lookAt(
      this.pos.x - Math.sin(this.yaw) * cy,
      this.pos.y + Math.sin(this.pitch),
      this.pos.z - Math.cos(this.yaw) * cy,
    );
  }
}
