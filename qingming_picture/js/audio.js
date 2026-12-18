// 音频：BGM、汴河环境声、POI 讲解触发与字幕
import { POIS } from './pois.js';
import { RIVER } from './layout.js';
import { RiverScore } from './riverScore.js';

const musicKey = 'qingming.music.v1';
const levels = [0, 0.48, 1];

// 紧凑字幕用：整段切为短句（先按句读切，过长再按逗顿切分）
function splitChunks(text) {
  const out = [];
  for (const s of text.match(/[^。！？；]+[。！？；]?/g) || [text]) {
    if (s.length <= 26) {
      out.push(s);
      continue;
    }
    let buf = '';
    for (const part of s.match(/[^，、：；]+[，、：；]?/g) || [s]) {
      if (buf && (buf + part).length > 26) {
        out.push(buf);
        buf = part;
      } else buf += part;
    }
    if (buf) out.push(buf);
  }
  return out.filter(Boolean);
}

export class AudioSys {
  constructor() {
    this.muted = false;
    this.started = false;
    this.narrations = null;
    this.current = null; // 正在播放的讲解 <audio>
    this.played = new Set();
    this.plaqueTimer = 0;
    this.lastPlaque = null;
    this.bgmTarget = 0.45;
    this.musicLevel = 2;
    try {
      const saved = localStorage.getItem(musicKey);
      if (/^[012]$/.test(saved)) this.musicLevel = Number(saved);
    } catch {
      // 沙盒浏览器内只保留本次选择。
    }

    this.bgm = new Audio();
    this.bgm.preload = 'none';
    this.bgm.src = 'audio/bgm.mp3';
    this.bgm.loop = true;
    this.bgm.volume = 0;
    this.fixedVolume = this.bgm.volume !== 0;
    document.addEventListener('visibilitychange', () => this.syncPlayback());
    // 某些手机在来电、锁屏后要等下一次真实输入才允许恢复媒体。
    const unlock = () => {
      if (!this.active || document.hidden || this.racePaused) return;
      if (this.ctx && this.ctx.state !== 'running') this.ctx.resume().catch(() => {});
      if (this.bgm.paused) this.bgm.play().catch(() => {});
      if (this.blockedVoice && !this.ducked && !this.chatting) this.startVoice();
    };
    document.addEventListener('pointerdown', unlock, { passive: true });
    document.addEventListener('keydown', unlock);

    fetch('audio/narrations.json')
      .then((r) => r.json())
      .then((j) => (this.narrations = j))
      .catch(() => {});

    this.box = document.getElementById('narration-box');
    this.boxTitle = document.getElementById('narration-title');
    this.boxText = document.getElementById('narration-text');
    this.boxNext = document.getElementById('narration-next');
    this.plaque = document.getElementById('poi-plaque');

    // 触屏：顶部紧凑滚动字幕
    this.compact = true;
    this.guide = true;
    if (this.compact) this.box.classList.add('compact');
    this._chunks = null; // 当前讲解的短句序列（紧凑模式）
    this._cum = null; // 累计字数（估算播放进度）
    this._chunkIdx = -1;
  }

  begin(welcome = true) {
    if (!this.started) this.initAudio();
    this.active = true;
    this.racePaused = false;
    this.syncPlayback();
    if (welcome) this.welcomeTimer = setTimeout(() => this.playNarration('welcome'), 900);
  }

  initAudio() {
    this.started = true;

    // 汴河水声（WebAudio 噪声）
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.ctx = ctx;
      const len = ctx.sampleRate * 2;
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        last = (last + 0.02 * white) / 1.02; // 布朗噪声近似水声
        data[i] = last * 3.2;
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 620;
      this.riverGain = ctx.createGain();
      this.splashes = ctx.createGain();
      this.splashes.gain.value = this.muted ? 0 : 1;
      this.splashes.connect(ctx.destination);
      this.splashBuffer = buf;
      this.riverGain.gain.value = 0;
      src.connect(filter).connect(this.riverGain).connect(this.splashes);
      src.start();
      this.footstep = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.145), ctx.sampleRate);
      const samples = this.footstep.getChannelData(0);
      for (let i = 0; i < samples.length; i++) {
        const t = i / ctx.sampleRate;
        samples[i] = (Math.random() * 2 - 1) * Math.min(1, t * 450) * Math.exp(-28 * t);
      }
      this.score = new RiverScore(ctx, this.splashes);
      // 部分手机不支持单独调节媒体元素。只有同源环境能安全地把它接到混音器。
      if (this.fixedVolume && window.origin !== 'null' && location.protocol !== 'file:') {
        const bus = ctx.createGain();
        bus.gain.value = 0;
        ctx.createMediaElementSource(this.bgm).connect(bus).connect(ctx.destination);
        this.bgmBus = bus;
      }
    } catch (e) {
      /* 无 WebAudio 也不影响 */
    }
  }

  syncPlayback() {
    const playing = this.active && !document.hidden && !this.racePaused;
    if (!playing) {
      if (this.current && !this.current.paused) {
        this.resumeVoice = this.current;
        this.current.pause();
      }
      this.bgm.pause();
      this.ctx?.suspend().catch(() => {});
      return;
    }
    this.ctx?.resume().catch(() => {});
    this.mix();
    if (this.bgm.paused) this.bgm.play().catch(() => {});
    if (this.current && this.resumeVoice === this.current) this.startVoice();
    this.resumeVoice = null;
  }

  leave() {
    this.active = this.racing = this.ducked = false;
    this.stopVoice();
    this.score?.stop(true);
    this.syncPlayback();
  }

  setMusic(n) {
    if (!Number.isInteger(n) || levels[n] === undefined) return;
    this.musicLevel = n;
    try {
      localStorage.setItem(musicKey, String(n));
    } catch {}
    this.mix();
  }

  duck() {
    this.ducked = true;
    this.mix();
  }

  mix() {
    const level = levels[this.musicLevel];
    const quiet = this.ducked || this.current || this.chatting;
    const replace = this.score && (this.racing || this.score.mode === 'boat');
    const volume = replace || !this.active ? 0 : level * (quiet ? 0.112 : this.bgmTarget);
    this.bgm.muted = this.muted || !level || (this.fixedVolume && !this.bgmBus && (!volume || !!quiet));
    if (this.bgmBus) this.bgmBus.gain.setTargetAtTime(volume, this.ctx.currentTime, 0.105);
    else if (!this.fixedVolume) this.fadeBgm(volume);
    this.score?.volume(level * (quiet ? 0.29 : 1));
  }

  // Toy 的不透明 iframe 里保留原生媒体播放。菜单会暂停三维主循环，单独做短淡变。
  fadeBgm(target) {
    if (target === this.bgmVolume) return;
    this.bgmVolume = target;
    cancelAnimationFrame(this.fade);
    const from = this.bgm.volume;
    if (!this.active || this.bgm.muted) {
      this.bgm.volume = target;
      return;
    }
    const start = performance.now();
    const ms = target < from ? 240 : 560;
    const step = (now) => {
      const u = Math.max(0, Math.min(1, (now - start) / ms));
      this.bgm.volume = from + (target - from) * u;
      if (u < 1) this.fade = requestAnimationFrame(step);
    };
    this.fade = requestAnimationFrame(step);
  }

  cue(kind, streak) {
    if (this.active && !this.muted) this.score?.cue(kind, streak);
  }

  disembark() {
    if (this.score?.mode !== 'boat') return;
    this.score.stop();
    this.mix();
  }

  raceStart() {
    this.stopVoice();
    this.racing = true;
    this.ducked = false;
    this.score?.play('ready');
    this.mix();
  }

  racePulse(progress, streak, boost, elapsed) {
    if (this.racing) this.score?.pulse(progress, streak, boost, elapsed);
  }

  raceNote(kind, streak) {
    if (this.racing) this.cue(kind, streak);
  }

  racePause(paused) {
    this.racePaused = paused;
    this.syncPlayback();
  }

  raceEnd(result) {
    this.racing = false;
    this.ducked = true;
    this.score?.stop();
    this.racePause(false);
    if (result !== 'quit') this.cue(result);
  }

  stopVoice() {
    clearTimeout(this.welcomeTimer);
    this.current?.pause();
    this.current = this.resumeVoice = null;
    this.blockedVoice = false;
    this.box.classList.add('hidden');
    this.plaque.classList.add('hidden');
    this.lastPlaque = null;
    this.mix();
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.current) this.current.muted = this.muted;
    if (this.splashes) this.splashes.gain.value = this.muted ? 0 : 1;
    this.mix();
    return !this.muted;
  }

  startVoice() {
    const voice = this.current;
    if (!voice) return;
    this.blockedVoice = false;
    voice.play().catch((err) => {
      if (voice !== this.current || err.name === 'AbortError') return;
      if (err.name === 'NotAllowedError') this.blockedVoice = true;
      else this.stopVoice();
    });
  }

  playNarration(id) {
    if (!this.active || document.hidden || this.racing || !this.guide || this.current || this.chatting) return false;
    const meta = this.narrations?.[id];
    const a = new Audio(`audio/${id}.mp3`);
    a.muted = this.muted;
    a.volume = 1;
    this.current = a;
    this.mix();
    this.played.add(id);
    if (meta) {
      this.boxTitle.textContent = meta.title;
      if (this.compact) {
        // 紧凑字幕：切短句，随 timeupdate 逐句滚动
        this._chunks = splitChunks(meta.text);
        let acc = 0;
        this._cum = this._chunks.map((c) => (acc += c.length));
        this._chunkIdx = 0;
        this._renderSubtitle(true);
        a.addEventListener('timeupdate', () => this._syncSubtitle(a));
      } else {
        this.boxText.textContent = meta.text;
      }
      this.box.classList.remove('hidden');
    }
    const done = () => {
      if (this.current !== a) return;
      this.current = null;
      this.blockedVoice = false;
      this.mix();
      this._chunks = null;
      if (this.boxNext) this.boxNext.textContent = '';
      setTimeout(() => {
        if (!this.current) this.box.classList.add('hidden');
      }, 1200);
    };
    a.addEventListener('ended', done);
    a.addEventListener('error', done);
    this.startVoice();
    return true;
  }

  // 调试：直接显示紧凑字幕（?subtest 截图验证用）
  debugSubtitle(id, idx = 0) {
    const meta = this.narrations?.[id];
    if (!meta) return false;
    this.boxTitle.textContent = meta.title;
    this._chunks = splitChunks(meta.text);
    let acc = 0;
    this._cum = this._chunks.map((c) => (acc += c.length));
    this._chunkIdx = idx;
    this._renderSubtitle(true);
    this.box.classList.remove('hidden');
    return true;
  }

  // 紧凑字幕：按播放进度（时长未知则按字数估算）定位当前短句
  _syncSubtitle(a) {
    if (!this._chunks) return;
    const total = this._cum[this._cum.length - 1];
    const dur = a.duration && isFinite(a.duration) ? a.duration : total * 0.26;
    const prog = Math.min(0.999, a.currentTime / dur) * total;
    let idx = this._cum.findIndex((c) => prog < c);
    if (idx < 0) idx = this._cum.length - 1;
    if (idx !== this._chunkIdx) {
      this._chunkIdx = idx;
      this._renderSubtitle(false);
    }
  }

  _renderSubtitle(first) {
    const i = Math.max(0, this._chunkIdx);
    this.boxText.textContent = this._chunks?.[i] || '';
    if (this.boxNext) this.boxNext.textContent = this._chunks?.[i + 1] || '';
    if (!first) {
      // 重放滚动动画
      for (const el of [this.boxText, this.boxNext]) {
        if (!el) continue;
        el.style.animation = 'none';
        void el.offsetHeight;
        el.style.animation = '';
      }
    }
  }

  // Short filtered noise over dirt, a lower resonant tap over the bridge planks.
  stepSound(x, z, controls) {
    const step = Math.floor(controls.bobPhase / Math.PI);
    if (this.lastStep === step) return;
    this.lastStep = step;
    const ctx = this.ctx;
    if (!ctx || !this.footstep || this.muted || !controls.moving || controls.deck || controls.flyT > 0.14) return;
    const wood = x >= RIVER.bank0 && x <= RIVER.bank1 && Math.abs(z) < 6;
    const sound = ctx.createBufferSource();
    sound.buffer = this.footstep;
    sound.playbackRate.value = 0.9 + Math.random() * 0.22;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.value = wood ? 11 : 2;
    filter.frequency.value = wood ? 315 : x > 650 ? 1600 : 920;
    const gain = ctx.createGain();
    gain.gain.value = this.current?.duration ? 0.058 : 0.105;
    sound.connect(filter).connect(gain).connect(this.splashes);
    sound.start();
  }

  // The oar's entry is a short splash followed by a quieter pull through water.
  oars(eye, boats) {
    const ctx = this.ctx;
    if (!this.active || !ctx || !this.splashes || this.muted || this.racePaused) return;
    for (const b of boats) {
      const hit = b.blade.z > 0.18;
      const enter = hit && !b.wet;
      b.wet = hit;
      if (!enter) continue;
      const dist = Math.hypot(eye.x - b.blade.x, eye.y - RIVER.waterY, eye.z - b.blade.y);
      if (dist > 36) continue;
      const amp = (1 - dist / 36) ** 2 * (this.current?.duration ? 0.12 : 0.33);
      const start = ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = this.splashBuffer;
      src.playbackRate.value = 1.28 + Math.random() * 0.23;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1750, start);
      filter.frequency.exponentialRampToValueAtTime(360, start + 0.53);
      filter.Q.value = 0.42;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(amp, start + 0.063);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.0001, amp * 0.48), start + 0.32);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.72);
      src.connect(filter).connect(gain).connect(this.splashes);
      src.start(start, Math.random() * 0.6, 0.75);
    }
  }

  update(playerPos, dt, controls) {
    if (!this.active) return;
    this.stepSound(playerPos.x, playerPos.z, controls);

    if (this.ducked || this.wasChatting !== this.chatting) {
      this.ducked = false;
      this.wasChatting = this.chatting;
      this.mix();
    }
    if (this.score && !this.racing && !!controls.deck !== (this.score.mode === 'boat')) {
      if (controls.deck) {
        this.score.play('boat');
        this.mix();
      } else this.disembark();
    }

    // 河声随距离
    if (this.riverGain && !this.muted) {
      const dx =
        playerPos.x < RIVER.x0 ? RIVER.x0 - playerPos.x : playerPos.x > RIVER.x1 ? playerPos.x - RIVER.x1 : 0;
      const v = Math.max(0, 1 - dx / 90) * 0.14;
      this.riverGain.gain.value += (v - this.riverGain.gain.value) * Math.min(1, dt * 3);
    }

    if (!this.guide || this.chatting) return;
    // POI 检测
    for (const poi of POIS) {
      const d2 = (playerPos.x - poi.x) ** 2 + (playerPos.z - poi.z) ** 2;
      if (d2 < poi.r * poi.r) {
        // 题签提示
        if (this.guide && this.lastPlaque !== poi.id) {
          const meta = this.narrations?.[poi.id];
          if (meta) {
            this.plaque.textContent = meta.title;
            this.plaque.classList.remove('hidden');
            this.lastPlaque = poi.id;
            this.plaqueTimer = 5;
          }
        }
        // 讲解（每处一次）；确认开讲后联动场景（如召回驼队、驴队）
        if (!this.played.has(poi.id) && this.playNarration(poi.id)) {
          this.onTrigger?.(poi.id, playerPos);
        }
        break;
      }
    }
    if (this.plaqueTimer > 0) {
      this.plaqueTimer -= dt;
      if (this.plaqueTimer <= 0) {
        this.plaque.classList.add('hidden');
        this.lastPlaque = null;
      }
    }
  }
}
