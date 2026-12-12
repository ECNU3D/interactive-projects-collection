import * as THREE from 'three/webgpu';
import type { FlightController } from '../player/FlightController';
import type { CameraRig } from '../player/Camera';
import type { Streaming } from '../world/Streaming';
import type { AudioCore } from '../audio/AudioCore';
import type { Interactable } from '../world/Region';
import { usesTouch } from '../core/Quality';
import { ALL, complete, course, decode, FIRE, fresh, has, MOON, MUSIC, RINGS, SAVE, stars } from './Stars';
import { arrow, chart, closeIcon, compass, seal } from './Art';
import { Puzzles, button } from './Puzzles';
import { Relics } from './Relics';
import './stars.css';

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export class Adventure {
  private p = fresh();
  private persistent = true;
  private dialog = document.createElement('dialog');
  private tab = document.createElement('button');
  private marker = document.createElement('div');
  private meters = document.createElement('span');
  private panel = document.createElement('section');
  private puzzles: Puzzles;
  private relics: Relics;
  private points = stars.map((s) => new THREE.Vector3(...s.point));
  private gates = course.map((g) => new THREE.Vector3(...g));
  private next = -1;
  private clock = 0;
  private locked = false;
  private lastLabel = '';
  private aim = new THREE.Vector3();
  private touch = usesTouch();
  private sites: Interactable[] = stars.map((s, i) => ({
    id: 'star-' + i,
    position: this.points[i],
    radius: 4.9,
    prompt: s.action,
    cooldown: 200,
    action: () => this.activate(i),
  }));

  constructor(
    scene: THREE.Scene,
    avatar: THREE.Group,
    private flight: FlightController,
    private rig: CameraRig,
    private streaming: Streaming,
    private audio: AudioCore,
    private canOpen: () => boolean,
    private notify: (p: ReturnType<typeof fresh>) => void,
  ) {
    try {
      this.p = decode(localStorage.getItem(SAVE));
    } catch {
      this.persistent = false;
    }
    this.relics = new Relics(scene, avatar);
    this.dialog.id = 'astrolabe';
    this.dialog.setAttribute('aria-labelledby', 'az-title');
    this.dialog.addEventListener('cancel', (e) => {
      e.preventDefault();
      this.close();
    });
    this.dialog.addEventListener('click', (e) => {
      if (e.target === this.dialog) this.close();
    });
    this.puzzles = new Puzzles(this.panel, this.p, this.tone, () => this.save());
    this.tab.id = 'az-tab';
    this.tab.className = 'tg-ui';
    this.tab.title = '七曜寻踪 · 打开星图';
    this.tab.onclick = () => this.open();
    this.marker.id = 'az-marker';
    this.marker.className = 'tg-ui';
    this.marker.setAttribute('aria-hidden', 'true');
    this.marker.hidden = true;
    document.body.append(this.dialog, this.tab, this.marker);
    this.notify(this.p);
    this.hud();
  }

  get opened() {
    return this.dialog.open;
  }
  get racing() {
    return this.next >= 0;
  }
  get progress() {
    return this.p;
  }
  private get count() {
    return stars.filter((_, i) => has(this.p, i)).length;
  }

  private save() {
    this.notify(this.p);
    try {
      localStorage.setItem(SAVE, JSON.stringify(this.p));
      this.persistent = true;
    } catch {
      this.persistent = false;
    }
  }

  private tone = (hz: number, voice = 0) => {
    const ctx = this.audio.ctx;
    if (ctx.state !== 'running') return;
    const at = ctx.currentTime;
    const duration = voice === 1 ? 0.46 : voice === 2 ? 1.4 : 0.96;
    for (const ratio of [1, 2.014, 3.89]) {
      const tone = ctx.createOscillator(),
        env = ctx.createGain();
      tone.frequency.value = hz * ratio;
      if (voice === 1) tone.frequency.exponentialRampToValueAtTime(52 * ratio, at + 0.16);
      env.gain.setValueAtTime(0, at);
      env.gain.linearRampToValueAtTime((voice === 1 ? 0.28 : 0.14) / ratio, at + 0.009);
      env.gain.exponentialRampToValueAtTime(0.0001, at + duration);
      tone.connect(env).connect(this.audio.sfxBus);
      tone.start(at);
      tone.stop(at + duration + 0.02);
    }
  };

  private flourish() {
    [392, 493.88, 587.33, 784].forEach((hz, i) => setTimeout(() => this.tone(hz, 2), i * 108));
  }

  private hud() {
    const s = stars[this.p.target];
    const label = this.racing ? '穿云过阙' : complete(this.p) ? '七曜归位' : '七曜寻踪';
    const detail = this.racing
      ? '穿过第 ' + (this.next + 1) + ' 道云环'
      : this.p.found === ALL
        ? complete(this.p)
          ? '星图与背饰'
          : '开启终局星阵'
        : this.p.guided
          ? s.place + ' · ' + s.action
          : '打开星图';
    this.tab.innerHTML =
      '<span class="az-badge">' +
      (this.racing ? seal(RINGS) : compass) +
      '</span><span><b>' +
      label +
      ' <em>' +
      (this.racing ? this.next + ' / 4' : this.count + ' / 7') +
      '</em></b><small>' +
      detail +
      '</small></span>' +
      (this.touch ? '' : '<kbd>J</kbd>');
    this.marker.innerHTML = arrow;
    this.marker.append(this.meters);
    this.marker.hidden = true;
    this.lastLabel = '';
  }

  private stopMotion() {
    const f = this.flight;
    f.keys.clear();
    f.lookDX = f.lookDY = 0;
    f.stick.x = f.stick.y = f.stickLook.x = f.stickLook.y = 0;
    f.state.vel.set(0, 0, 0);
    f.resetInterpolation();
  }

  private show(title: string, wide = false) {
    this.puzzles.stop();
    this.stopMotion();
    if (!this.opened) {
      document.exitPointerLock?.();
      document.body.classList.add('adventure-open');
    }
    this.dialog.className = wide ? 'wide' : '';
    this.dialog.innerHTML =
      '<div class="az-paper"><header>' +
      compass +
      '<h2 id="az-title">' +
      title +
      '</h2><span class="az-counter">星藏　' +
      this.count +
      ' / 7</span>' +
      '<button class="az-close" aria-label="返回天宫">' +
      closeIcon +
      '</button></header></div>';
    this.panel.innerHTML = '';
    this.dialog.firstElementChild!.append(this.panel);
    this.dialog.querySelector<HTMLButtonElement>('.az-close')!.onclick = () => this.close();
    if (!this.opened) this.dialog.showModal();
    this.dialog.scrollTop = 0;
  }

  close() {
    if (this.locked) return;
    this.puzzles.stop();
    this.dialog.close();
    document.body.classList.remove('adventure-open');
    this.tab.blur();
    this.stopMotion();
    this.hud();
  }

  open() {
    if (this.opened || !this.canOpen()) return;
    if (this.racing) this.raceMenu();
    else this.book(this.p.target);
  }

  private on(id: string, fn: () => void) {
    this.panel.querySelector<HTMLButtonElement>('[data-do="' + id + '"]')!.onclick = fn;
  }

  private book(i: number) {
    const p = this.p,
      s = stars[i],
      done = has(p, i),
      finished = complete(p);
    this.show('七曜寻踪', true);
    const highlight = p.found === ALL && !finished;
    this.panel.innerHTML =
      '<div class="az-split"><div>' +
      chart((j) => has(p, j), i, false) +
      '</div><div class="az-detail">' +
      '<div class="az-tag" style="color:' +
      s.color +
      '">' +
      seal(i) +
      s.place +
      '　·　' +
      s.name +
      '曜' +
      (done ? '　已入藏' : '') +
      '</div>' +
      '<h3>' +
      s.title +
      '</h3><p>' +
      (done ? s.verse : s.clue) +
      '</p>' +
      (i === RINGS && p.best ? '<p>穿环最佳　' + p.best.toFixed(2) + ' 秒</p>' : '') +
      '<div class="az-row">' +
      (done ? '' : button('track', p.guided && i === p.target ? '暂停指引' : '追踪')) +
      button('go', done ? '重访' + s.place : '驾云前往', !highlight) +
      (done && i === RINGS ? button('again', '再闯云环') : '') +
      '</div>' +
      (highlight ? button('final', '开启终局星阵', true) : '') +
      (finished ? button('wear', p.wearing ? '收起流金星轮' : '佩戴流金星轮', true) : '') +
      '</div></div><footer><span>原创支线 · 点星寻迹</span><span>' +
      (this.persistent ? '进度保存在本机' : '此浏览器仅保留本次进度') +
      '</span>' +
      (this.count ? button('clear', '重置') : '') +
      '</footer>';
    this.panel.querySelectorAll<HTMLButtonElement>('[data-star]').forEach(
      (b, j) =>
        (b.onclick = () => {
          this.tone(372 + j * 42);
          this.book(j);
          this.panel
            .querySelector<HTMLButtonElement>('[data-star="' + j + '"]')!
            .focus({ preventScroll: true });
        }),
    );
    if (!done)
      this.on('track', () => {
        p.guided = !(p.guided && p.target === i);
        p.target = i;
        this.save();
        this.close();
      });
    this.on('go', () => void this.travel(i));
    if (done && i === RINGS) this.on('again', () => this.raceMenu());
    if (highlight) this.on('final', () => this.endgame());
    if (finished)
      this.on('wear', () => {
        p.wearing = !p.wearing;
        this.save();
        this.close();
      });
    if (this.count)
      this.on('clear', () => {
        this.show('重启七曜寻踪');
        this.panel.innerHTML =
          '<h3>重新收集七曜？</h3><p>这会清除本机的星藏、云环纪录与背饰。说书和对话不受影响。</p><div class="az-row">' +
          button('back', '取消', true) +
          button('confirm', '确认重置') +
          '</div>';
        this.on('back', () => this.book(i));
        this.on('confirm', () => {
          Object.assign(p, fresh());
          this.save();
          this.close();
        });
      });
  }

  private async travel(i: number, race = false) {
    if (this.locked) return;
    this.locked = true;
    const s = stars[i],
      [x, y, z] = s.point;
    this.show('驾云');
    this.dialog.className = 'flying';
    this.panel.innerHTML = '<div class="az-arrival">' + seal(i) + '<h3>' + s.place + '</h3></div>';
    try {
      await Promise.all([this.streaming.visit(s.region), pause(380)]);
      const f = this.flight,
        state = f.state;
      state.pos.set(x, race ? 6.6 : y + 0.6, race ? 665 : z + s.approach);
      state.yaw = 0;
      state.pitch = race ? 0.077 : 0.015;
      state.grounded = !race;
      state.boostK = 0;
      state.mode = race ? 'glide' : 'walk';
      f.groundY = race ? -Infinity : y + 0.6;
      f.groundIsSoft = false;
      f.obstacleAhead = Infinity;
      f.resetInterpolation();
      this.rig.mode = 'third';
      this.rig.snapBehind(state.pos, 0);
      this.streaming.update(state.pos);
      this.streaming.updateLod(state.pos);
      this.next = race ? 0 : -1;
      this.clock = 0;
      if (!has(this.p, i)) {
        this.p.target = i;
        this.p.guided = true;
        this.save();
      }
      this.tone(523, 2);
      await pause(230);
      this.locked = false;
      this.close();
    } catch (err) {
      this.locked = false;
      this.show('驾云');
      this.panel.innerHTML = '<p>此处云路尚未接通，请稍后重试。</p>' + button('back', '返回星图');
      this.on('back', () => this.book(i));
      console.warn('[七曜寻踪]', err);
    }
  }

  private raceMenu() {
    this.show('南天门 · 穿云过阙');
    this.panel.innerHTML =
      '<p>向前飞过四道金环。穿过中门后略向左上方飞，发亮的云环是下一道目标。</p>' +
      '<p>' +
      (this.touch
        ? '左摇杆向前推，右手拖动画面调整方向。点左上角可重试。'
        : '按住 W 前进，点击画面后移动鼠标转向。按 J 可重试。') +
      ' 起步开始计时，不限时。</p>' +
      (this.p.best ? '<p>个人最佳　' + this.p.best.toFixed(2) + ' 秒</p>' : '') +
      '<div class="az-row">' +
      (this.racing ? button('leave', '退出挑战') + button('resume', '继续') : '') +
      button('start', this.racing ? '重新出发' : '开始穿环', true) +
      '</div>';
    if (this.racing) {
      this.on('leave', () => {
        this.next = -1;
        this.close();
      });
      this.on('resume', () => this.close());
    }
    this.on('start', () => void this.travel(RINGS, true));
  }

  private activate(i: number) {
    if (this.opened || this.racing || has(this.p, i) || !this.canOpen()) return;
    const won = () => this.acquire(i);
    const s = stars[i];
    if (i === RINGS) {
      this.raceMenu();
      return;
    }
    this.show(s.place + ' · ' + s.title);
    if (i === MOON) this.puzzles.moon(won);
    else if (i === MUSIC) this.puzzles.music(won);
    else if (i === FIRE) this.puzzles.fire(won);
    else won();
  }

  private acquire(i: number) {
    const p = this.p,
      s = stars[i];
    const record = i === RINGS && (!p.best || this.clock < p.best);
    const repeat = has(p, i);
    if (record) p.best = this.clock;
    this.next = -1;
    p.found |= 1 << i;
    if (has(p, p.target))
      p.target = Math.max(
        0,
        stars.findIndex((_, j) => !has(p, j)),
      );
    this.save();
    this.flourish();
    const finale = p.found === ALL && !complete(p);
    this.show(repeat ? '穿云过阙' : '星曜入藏');
    this.panel.innerHTML =
      '<div class="az-prize" style="--tint:' +
      s.color +
      '">' +
      seal(i) +
      '</div>' +
      '<h3>' +
      (i === RINGS ? this.clock.toFixed(2) + ' 秒' + (record ? ' · 新纪录' : '') : '收得' + s.name + '曜') +
      '</h3>' +
      '<p>' +
      (repeat ? '个人最佳　' + p.best.toFixed(2) + ' 秒' : s.verse) +
      '</p>' +
      '<div class="az-row">' +
      button('book', '查看星图') +
      (i === RINGS ? button('race', '再试一次') : '') +
      (finale
        ? button('final', '开启终局星阵', true)
        : p.found !== ALL
          ? button('next', '驾云去' + stars[p.target].place, true)
          : '') +
      '</div>';
    this.on('book', () => this.book(p.target));
    if (i === RINGS) this.on('race', () => void this.travel(RINGS, true));
    if (finale) this.on('final', () => this.endgame());
    else if (p.found !== ALL) this.on('next', () => void this.travel(p.target));
  }

  private endgame() {
    this.show('终局星阵', true);
    this.puzzles.finale(() => {
      this.p.wearing = true;
      this.save();
      this.flourish();
      this.show('七曜归位');
      this.panel.innerHTML =
        '<div class="az-prize">' +
        compass +
        '</div><h3>流金星轮</h3>' +
        '<p>七星重聚，化作大圣身后的金轮。行走与腾云时，星光随身而动。可在星图中收起或重新佩戴。</p>' +
        '<div class="az-row">' +
        button('wear', '佩轮出游', true) +
        '</div>';
      this.on('wear', () => this.close());
    });
  }

  nearby(pos: THREE.Vector3) {
    if (this.racing) return null;
    for (let i = 0; i < this.sites.length; i++) {
      const it = this.sites[i];
      if (has(this.p, i)) continue;
      const dist = pos.distanceTo(it.position);
      if (dist < it.radius) return { it, dist };
    }
    return null;
  }

  /** 选择起飞方向前悬停，不让低帧率设备因着陆或加载而失去起点。 */
  get awaitingStart() {
    if (!this.racing || this.clock) return false;
    const f = this.flight;
    return (
      !f.stick.x &&
      !f.stick.y &&
      !['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyX', 'ControlLeft', 'Space'].some((k) => f.keys.has(k))
    );
  }

  step(dt: number) {
    if (!this.racing || this.awaitingStart) return;
    this.clock += dt;
    const point = this.gates[this.next];
    const pos = this.flight.state.pos;
    if (Math.abs(pos.z - point.z) > 1.7 || (pos.x - point.x) ** 2 + (pos.y - point.y) ** 2 > 6.5 ** 2) return;
    this.tone(440 + this.next * 100, 2);
    this.next++;
    if (this.next === course.length) this.acquire(RINGS);
    else this.hud();
  }

  render(t: number, framing: boolean) {
    const { pos, vel } = this.flight.state;
    const camera = this.rig.camera;
    this.relics.update(t, pos, vel, this.p, this.next, framing, this.rig.mode === 'third');
    const guide = this.racing || (this.p.guided && this.p.found !== ALL);
    if (framing || !guide || this.opened || !this.canOpen()) {
      this.marker.hidden = true;
      return;
    }
    const target = this.racing ? this.gates[this.next] : this.points[this.p.target];
    const distance = target.distanceTo(pos);
    if (!this.racing && distance < 4.9) {
      this.marker.hidden = true;
      return;
    }
    this.marker.hidden = false;
    camera.updateMatrixWorld();
    const point = this.aim.copy(target);
    point.y += this.racing ? 7.7 : 3.2;
    point.applyMatrix4(camera.matrixWorldInverse);
    const behind = point.z >= 0;
    if (behind) point.z = -0.001;
    point.applyMatrix4(camera.projectionMatrix);
    let x = point.x,
      y = -point.y;
    if (behind) {
      x = Math.sign(x || 1) * 10;
      y = 0;
    }
    const limit = Math.max(1, Math.abs(x) / 0.76, Math.abs(y) / 0.54);
    this.marker.style.left = 50 + (50 * x) / limit + '%';
    this.marker.style.top = 50 + (50 * y) / limit + '%';
    this.marker.style.setProperty('--az-dir', limit > 1 ? Math.atan2(x * camera.aspect, -y) + 'rad' : '180deg');
    const delta = Math.round(target.y - pos.y);
    const altitude = Math.abs(delta) > 6 ? (delta > 0 ? ' ↑' : ' ↓') + Math.abs(delta) : '';
    const label =
      Math.round(distance) + ' m' + altitude + (this.racing ? ' · ' + this.clock.toFixed(1) + ' s' : '');
    if (label !== this.lastLabel) {
      this.meters.textContent = label;
      this.lastLabel = label;
    }
  }
}
