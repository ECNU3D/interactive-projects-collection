// 《汴水行舟》与《虹桥夺锦》共用 D 羽五声。每格一个八分音符，数字为从 D4
// 向上数的音阶级数，- 为延音，. 留白。行舟用 6/8，竞渡用 4/4。
const rowing = [
  '3--23-',
  '5----.',
  '6-53-2',
  '3--0..',
  '2-32-0',
  '1--2--',
  '3-52-3',
  '0----.',
  '5-68--',
  '76-5-.',
  '4-32-0',
  '2--3-.',
  '1--23-',
  '5-36-5',
  '32-0--',
  '0--...',
];
const racing = [
  '3.5-4532',
  '3--20-2.',
  '3.5-67-6',
  '5--32-3.',
  '5-6-53-4',
  '3--20--.',
  '2-3-235-',
  '3--25--.',
  '8--765-3',
  '5.6-5-3.',
  '2-30.123',
  '5--36-5.',
  '3.568-76',
  '5-35.653',
  '23-5-3-2',
  '0--.2-3-',
];
const roots = [0, 0, -2, 0, -3, -4, -3, 0, 0, -1, -3, 0, -4, -1, -3, 0];
const pitch = (n) => 2 ** (Math.floor(n / 5) + [0, 3, 5, 7, 10][((n % 5) + 5) % 5] / 12);
const tau = Math.PI * 2;
const { exp, sin } = Math;

// 合成一次短采样。丝弦的高次泛音衰减快，竹管有气息和迟入的揉音。
// 全曲复用五个单声道缓冲区，避免为每个泛音实时运行振荡器。
function instruments(ctx) {
  const rate = 24000;
  const sample = (length, attack, wave) => {
    const buf = ctx.createBuffer(1, Math.ceil(rate * length), rate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      const t = i / rate;
      data[i] = wave(t) * Math.min(1, t / attack, (length - t) / 0.03);
    }
    return buf;
  };
  const noise = () => Math.random() * 2 - 1;
  let breath = 0;
  return {
    silk: sample(1.36, 0.002, (t) => {
      const p = 293.665 * tau * t + 0.37 * (1 - exp(-37 * t));
      return (
        0.58 * sin(p) * exp(-3.7 * t) +
        (0.36 * sin(2.001 * p) + 0.17 * sin(3.008 * p)) * exp(-7.3 * t) +
        (0.14 * sin(4.016 * p) + 0.13 * sin(5.034 * p)) * exp(-13 * t) +
        0.14 * noise() * exp(-122 * t)
      );
    }),
    flute: sample(2.1, 0.048, (t) => {
      const p = 587.33 * tau * t + 0.56 * exp(-42 * t) + 0.42 * sin(5.16 * tau * t) * Math.min(1, t * 3);
      breath = 0.56 * breath + 0.44 * noise();
      return (
        (0.65 * sin(p) + 0.17 * sin(2 * p) + 0.055 * sin(3 * p)) * (1 - 0.06 * sin(5 * tau * t)) +
        (0.046 + 0.18 * exp(-19 * t)) * breath
      );
    }),
    bell: sample(1.64, 0.005, (t) => {
      const p = 587.33 * tau * t;
      return (
        (0.42 * sin(p) + 0.23 * sin(1.004 * p)) * exp(-2.9 * t) +
        (0.27 * sin(2.01 * p) + 0.13 * sin(4.21 * p)) * exp(-7.6 * t)
      );
    }),
    drum: sample(0.58, 0.002, (t) => {
      const p = tau * (105 * t - 1.28 * exp(-48 * t));
      return (
        0.74 * sin(p) * exp(-9 * t) +
        0.36 * sin(1.59 * p) * exp(-17 * t) +
        (0.32 * sin(2.14 * p) + 0.21 * noise()) * exp(-67 * t)
      );
    }),
    block: sample(
      0.15,
      0.001,
      (t) => (sin(tau * 896 * t) + 0.33 * sin(tau * 1494 * t) + 0.44 * noise()) * exp(-55 * t),
    ),
  };
}

export class RiverScore {
  constructor(ctx, output) {
    this.ctx = ctx;
    this.output = output;
    this.buffers = instruments(ctx);
    this.voices = new Map();
    this.music = ctx.createGain();
    this.music.connect(output);
    const pan = (value) => {
      if (!ctx.createStereoPanner) return this.music;
      const node = ctx.createStereoPanner();
      node.pan.value = value;
      node.connect(this.music);
      return node;
    };
    this.pan = { silk: pan(-0.22), flute: pan(0.17), block: pan(0.24) };
    // 河岸的短回声只送一次，鼓身保持干净。
    this.echo = ctx.createDelay(0.3);
    this.echo.delayTime.value = 0.193;
    const wet = ctx.createGain();
    wet.gain.value = 0.155;
    const lowpass = ctx.createBiquadFilter();
    lowpass.frequency.value = 2900;
    this.echo.connect(lowpass).connect(wet).connect(pan(0.36));
    ctx.addEventListener('statechange', () => this.syncClock());
  }

  volume(value) {
    const t = this.ctx.currentTime;
    if (value) this.music.gain.setTargetAtTime(value, t, 0.09);
    else this.music.gain.setValueAtTime(0, t);
  }

  note(name, degree, time, amp, hold = 0, fx = false) {
    const ctx = this.ctx;
    const source = ctx.createBufferSource();
    const envelope = ctx.createGain();
    source.buffer = this.buffers[name];
    source.playbackRate.value = pitch(degree) / (name === 'flute' || name === 'bell' ? 2 : 1);
    if (name === 'flute' && degree >= 5) {
      source.detune.setValueAtTime(-92, time);
      source.detune.linearRampToValueAtTime(0, time + 0.078);
    }
    envelope.gain.value = amp;
    if (hold) {
      envelope.gain.setValueAtTime(amp, time + hold * 0.78);
      envelope.gain.linearRampToValueAtTime(0, time + hold);
    }
    source.connect(envelope).connect(fx ? this.output : this.pan[name] || this.music);
    if (!fx && (name === 'silk' || name === 'flute')) envelope.connect(this.echo);
    this.voices.set(source, { envelope, fx });
    source.onended = () => {
      envelope.disconnect();
      this.voices.delete(source);
    };
    source.start(time);
    if (hold) source.stop(time + hold);
  }

  stop(all = false) {
    clearInterval(this.timer);
    this.mode = null;
    const t = this.ctx.currentTime;
    for (const [voice, { envelope, fx }] of this.voices) {
      if (fx && !all) continue;
      envelope.gain.cancelScheduledValues(t);
      if (all) envelope.disconnect();
      else envelope.gain.setTargetAtTime(0, t, 0.015);
      voice.stop(all ? t : t + 0.08);
      this.voices.delete(voice);
    }
  }

  play(mode) {
    this.stop(mode === 'ready');
    this.mode = mode;
    this.next = this.ctx.currentTime + 0.025;
    this.beat = 0;
    if (mode === 'ready') {
      this.progress = this.streak = 0;
      this.boost = false;
      this.count = -1;
      return;
    }
    this.syncClock();
  }

  syncClock() {
    clearInterval(this.timer);
    if (this.ctx.state !== 'running' || !this.mode || this.mode === 'ready') return;
    this.schedule();
    this.timer = setInterval(() => this.schedule(), 60);
  }

  schedule() {
    const now = this.ctx.currentTime;
    // 只按音频时钟排拍。渲染阻塞后跳过迟到的音，防止一起挤到下一帧。
    if (this.next < now - 1) this.next = now + 0.025;
    while (this.next < now + 0.32) {
      const race = this.mode === 'race';
      const length = race ? 8 : 6;
      const bar = Math.floor(this.beat / length) % 16;
      const i = this.beat % length;
      const span = 30 / (race ? 104 + this.progress * 18 : 78);
      if (this.next >= now - 0.035) this.strike(bar, i, this.next, span, race);
      this.next += span;
      this.beat++;
    }
  }

  strike(bar, i, t, span, race) {
    const line = (race ? racing : rowing)[bar];
    const root = roots[bar];
    const base = race ? 0.145 : 0.108;
    if (!i) this.note('silk', root - 5, t, base * 1.2);
    if (i === 2 || i === 5) this.note('silk', root - 2, t, base * 0.71);
    if (i === (race ? 4 : 3)) this.note('silk', root, t, base * 0.72);
    // 句尾用短扫弦接下一句，留出竹管换气的空隙。
    if (bar % 4 === 3 && i === line.length - 1) {
      for (let n = 0; n < 3; n++) this.note('silk', n, t + span * (0.46 + n * 0.15), base * 0.54);
    }
    if (line[i] >= '0') {
      let duration = 1;
      while (line[i + duration] === '-') duration++;
      const degree = Number(line[i]);
      if (duration > 1 && (!race || bar % 8 >= 4)) {
        this.note('flute', degree, t, base * 0.72, duration * span);
      } else {
        this.note('silk', degree, t, base);
      }
    }
    if (!race) return;
    const final = this.progress >= 0.75;
    if (i === 0 || i === 4) this.note('drum', 0, t, i ? 0.162 : 0.205);
    if (i === 2 || i === 6) this.note('block', 0, t + 0.01, 0.049);
    if (i === 7 || (i === 3 && (final || this.streak >= 2))) this.note('drum', 1, t, 0.089);
    if (i % 2 && (final || this.streak >= 3)) this.note('silk', root + 3, t + 0.009, 0.082);
    if (this.boost) {
      this.note('silk', root + [3, 5, 7, 8][i % 4], t + span / 2, 0.097);
      if (i % 2) this.note('drum', 2, t + span / 2, 0.082);
    }
  }

  pulse(progress, streak, boost, elapsed) {
    this.progress = progress;
    this.streak = streak;
    this.boost = boost;
    if (this.mode !== 'ready') return;
    if (progress > 0) {
      this.play('race');
      return;
    }
    // 首帧着色可能耗时，倒数以画面为准，起航后才按音频时钟排拍。
    if (elapsed === 0) return;
    const i = Math.floor(elapsed ?? this.ctx.currentTime - this.next);
    if (i > this.count && i < 3) {
      this.count = i;
      this.note('drum', i - 1, this.ctx.currentTime, 0.19, 0, true);
    }
  }

  // 动作反馈走独立音量，即使只关了配乐，仍能凭音色辨别收获。
  cue(kind, streak = 0) {
    const t = this.ctx.currentTime;
    const play = (name, degree, offset, amp) => this.note(name, degree, t + offset, amp, 0, true);
    const run = (degrees, spacing) => degrees.forEach((n, i) => play('silk', n, spacing * i, 0.172));
    const n = Math.min(9, 4 + Math.max(1, streak));
    switch (kind) {
      case 'win':
        play('drum', 0, 0, 0.19);
        run([0, 2, 3, 5, 8, 7, 8, 10], 0.087);
        play('bell', 5, 0.609, 0.16);
        break;
      case 'finish':
        run([5, 3, 2, 0], 0.133);
        break;
      case 'gold':
        play('silk', n - 3, 0, 0.17);
        play('bell', n, 0.052, 0.135);
        break;
      case 'jade':
        run([n - 5, n - 2], 0.072);
        break;
      case 'boost':
        run([0, 2, 3, 5, 7], 0.039);
        break;
      case 'miss':
      case -1:
        play('block', -4, 0, 0.116);
        play('silk', -5, 0.081, 0.118);
        break;
      case 1:
        run([0, 3, 5, 8], 0.094);
        play('bell', 5, 0.28, 0.112);
        break;
      case 0:
        play('silk', 5, 0, 0.113);
        break;
    }
  }
}
