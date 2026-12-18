/* Original score and kitchen sounds. No samples, network, or playback on load. */
(() => {
  'use strict';

  // A number is a step on a D major pentatonic scale. Each row is a bar,
  // with a bass note followed by [eighth-note offset, degree, length] events.
  const courtyard = [
    [-5, [1, 2, 2], [3, 3, 1], [4, 5, 3]],
    [-6, [0, 4, 2], [2, 3, 1], [3, 2, 3]],
    [-7, [1, 1, 2], [3, 2, 1], [4, 3, 2], [6, 1, 1]],
    [-5, [0, 0, 5]],
    [-3, [0, 2, 3], [3, 4, 1], [4, 5, 2], [6, 6, 1]],
    [-6, [0, 5, 2], [2, 4, 1], [3, 3, 3]],
    [-7, [0, 2, 2], [2, 1, 1], [4, -1, 2], [6, 1, 1]],
    [-5, [0, 0, 5]]
  ];
  const bustle = [
    [-5, [0, 0, 1], [1, 2, 1], [2, 3, 2], [5, 2, 1], [6, 0, 1]],
    [-7, [0, 1, 2], [3, 3, 1], [4, 4, 2], [6, 3, 1]],
    [-6, [0, 2, 2], [2, 4, 1], [3, 5, 2], [6, 4, 1]],
    [-7, [0, 3, 3], [4, 1, 2]],
    [-5, [0, 2, 1], [1, 3, 1], [2, 5, 2], [4, 6, 1], [5, 5, 1], [6, 3, 1]],
    [-6, [1, 4, 2], [3, 2, 1], [4, 0, 2]],
    [-7, [0, 3, 2], [2, 2, 1], [3, 1, 2], [6, -1, 1]],
    [-5, [0, 0, 4], [5, -2, 1], [6, -1, 1]]
  ];
  const arrangements = {
    story:   { bpm: 70, bars: courtyard, volume: .87 },
    market:  { bpm: 89, bars: bustle,    volume: .88 },
    kitchen: { bpm: 98, bars: bustle,    volume: .69 },
    ending:  { bpm: 65, bars: courtyard, volume: 1 }
  };
  const pitch = n => 2 ** (Math.floor(n / 5) + [0, 2, 4, 7, 9][(n % 5 + 5) % 5] / 12);
  const random = (a, b) => a + Math.random() * (b - a);
  const owns = (obj, name) => Object.prototype.hasOwnProperty.call(obj, name);
  const mix = { music: true, effects: true, duck: false };
  const scoreLevel = () => mix.music ? (mix.duck ? .28 : 1) : 0;
  let enabled = false, disposed = false, current = 'story', engine = null;

  function close(ctx) {
    if (!ctx || ctx.state === 'closed') return;
    try { Promise.resolve(ctx.close()).catch(() => {}); } catch {}
  }

  function makeString(ctx) {
    // Detuned upper partials die away faster than the fundamental.
    const rate = 24000, buffer = ctx.createBuffer(1, rate * 3, rate);
    const samples = buffer.getChannelData(0);
    for (const [ratio, level, decay] of [
      [1, .55, .53], [1.003, .15, .46], [2.001, .22, .37], [3.005, .12, .27],
      [4.01, .055, .19], [6.025, .04, .11], [7.04, .023, .10], [9.085, .013, .07]
    ]) {
      const step = 2 * Math.PI * 293.665 * ratio / rate;
      const fade = Math.exp(-1 / (rate * decay));
      for (let i = 0, v = level; i < samples.length; i++, v *= fade) {
        samples[i] += Math.sin(step * i) * v;
      }
    }
    for (let i = 0; i < samples.length; i++) {
      samples[i] *= Math.min(1, i / 80, (samples.length - i) / 1500);
    }
    return buffer;
  }

  // Dozens of overlapping impacts are cheaper to mix into a short stereo
  // buffer than to schedule separately. Oil pops ring, rice grains fall dry.
  function scatter(ctx, oil) {
    const rate = 24000, seconds = oil ? 1.72 : .239;
    const buffer = ctx.createBuffer(2, Math.floor(rate * seconds), rate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      for (let i = 0; i < (oil ? 470 : 155); i++) {
        const pos = Math.random() ** 1.3;
        const start = Math.floor(pos * (data.length - 640));
        const frequency = oil ? random(1520, 6330) : random(590, 2650);
        const duration = oil ? random(.004, .026) : random(.003, .011);
        const amplitude = (1 - pos * .82) * (.16 + Math.random() ** 4);
        const step = 2 * Math.PI * frequency / rate;
        const decay = Math.exp(-5 / (duration * rate));
        for (let j = 0, v = amplitude; j < duration * rate; j++, v *= decay) {
          const tick = Math.sin(step * j) * (oil ? .54 : .32) + random(-.66, .66);
          data[start + j] += tick * v * Math.min(1, j / 4);
        }
      }
    }
    return buffer;
  }

  function createEngine(ctx) {
    const master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);
    const score = ctx.createGain();
    score.gain.value = scoreLevel();
    score.connect(master);
    let fx = null;
    const string = makeString(ctx);
    const pipe = ctx.createPeriodicWave(new Float32Array(6), new Float32Array([0, 1, .12, .063, .025, .009]));
    const air = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const hiss = air.getChannelData(0);
    for (let i = 0; i < hiss.length; i++) hiss[i] = random(-1, 1);

    // A short stereo room keeps the plucked notes airy, with dry close-up effects.
    const room = ctx.createConvolver();
    const tail = ctx.createBuffer(2, Math.floor(ctx.sampleRate * .95), ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = tail.getChannelData(ch);
      for (let i = Math.floor(ctx.sampleRate * .02); i < data.length; i++) {
        data[i] = random(-1, 1) * (1 - i / data.length) ** 4;
      }
    }
    room.buffer = tail;
    const wet = ctx.createGain();
    wet.gain.value = .23;
    room.connect(wet).connect(score);

    function output(source, bus, level, pan = 0) {
      const gain = ctx.createGain();
      gain.gain.value = level;
      source.connect(gain);
      if (pan && ctx.createStereoPanner) {
        const panner = ctx.createStereoPanner();
        panner.pan.value = pan;
        gain.connect(panner).connect(bus);
      } else gain.connect(bus);
      return gain.gain;
    }
    function pluck(bus, t, note, level, pan = 0, slide = false) {
      const source = ctx.createBufferSource();
      source.buffer = string;
      const speed = pitch(note);
      source.playbackRate.setValueAtTime(speed * (slide ? .941 : 1.003), t);
      source.playbackRate.setTargetAtTime(speed, t + (slide ? .045 : .002), slide ? .038 : .018);
      output(source, bus, level, pan);
      source.start(t);
    }
    function rustle(t, duration, hz, end, volume, rise = .006, bus = fx) {
      const source = ctx.createBufferSource(), filter = ctx.createBiquadFilter();
      source.buffer = air;
      source.loop = true;
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(hz, t);
      filter.frequency.exponentialRampToValueAtTime(end, t + duration);
      filter.Q.value = .78;
      source.connect(filter);
      const v = output(filter, bus, 0);
      v.setValueAtTime(0, t);
      v.linearRampToValueAtTime(volume, t + rise);
      v.linearRampToValueAtTime(0, t + duration);
      source.start(t, random(0, 1.7));
      source.stop(t + duration);
    }
    function flute(bus, t, note, duration) {
      const tone = ctx.createOscillator();
      tone.setPeriodicWave(pipe);
      const hz = 293.665 * pitch(note);
      tone.frequency.setValueAtTime(hz * .976, t);
      tone.frequency.exponentialRampToValueAtTime(hz, t + .075);
      for (let i = 0; i * .05 < duration; i++) {
        tone.frequency.linearRampToValueAtTime(hz * (1 + Math.sin(i * 1.49) * .0035), t + .1 + i * .05);
      }
      const v = output(tone, bus, 0, .17);
      v.setValueAtTime(0, t);
      v.linearRampToValueAtTime(.062, t + .093);
      v.linearRampToValueAtTime(.045, t + duration * .78);
      v.linearRampToValueAtTime(0, t + duration + .065);
      tone.start(t);
      tone.stop(t + duration + .07);
      rustle(t, duration, 1850, 1220, .017, .055, bus);
    }
    function knock(t, from, to, duration, volume, bus = fx) {
      const tone = ctx.createOscillator();
      tone.frequency.setValueAtTime(from, t);
      tone.frequency.exponentialRampToValueAtTime(to, t + duration);
      const v = output(tone, bus, 0);
      v.setValueAtTime(0, t);
      v.linearRampToValueAtTime(volume, t + .003);
      v.exponentialRampToValueAtTime(.0001, t + duration);
      tone.start(t);
      tone.stop(t + duration);
    }
    const run = (t, notes, spacing, volume) => notes.forEach((n, i) => {
      pluck(fx, t + i * spacing, n, volume, random(-.14, .14));
    });
    function grains(t, oil, level) {
      const source = ctx.createBufferSource();
      source.buffer = scatter(ctx, oil);
      source.playbackRate.value = random(.94, 1.08);
      output(source, fx, level);
      source.start(t);
    }
    function wok(t, impact) {
      const pitch = random(.982, 1.018);
      for (const [hz, duration, strength] of [
        [198, .19, .104], [533, .31, .055], [948, .22, .041], [1749, .13, .018]
      ]) knock(t, hz * pitch, hz * pitch * .987, duration, impact * strength);
    }
    const effects = {
      // Short, dry kitchen sounds. Share the same context and effects bus as
      // the first episode so mute, pause and visibility work identically.
      bunLow(t) { pluck(fx, t, 0, .25, -.36); },
      bunMid(t) { pluck(fx, t, 5, .25, 0); },
      bunHigh(t) { pluck(fx, t, 9, .25, .36); },
      pound(t) {
        knock(t, random(166, 191), 72, .16, .27);
        rustle(t, .093, 1180, 390, .225);
        knock(t + .032, 410, 302, .071, .067);
      },
      slice(t) {
        rustle(t, .074, 5100, 1340, .205);
        knock(t + .039, random(395, 446), 176, .075, .165);
      },
      fold(t) {
        rustle(t, .138, 1180, 510, .168, .042);
        knock(t + .06, 251, 120, .093, .121);
      },
      stretch(t) {
        rustle(t, .206, 380, 1410, .178, .077);
        knock(t + .103, 146, random(207, 250), .098, .126);
      },
      china(t) {
        const f = random(1210, 1290);
        knock(t, f, f, .33, .054);
        knock(t, f * 1.63, f * 1.63, .19, .028);
        knock(t, 303, 197, .115, .097);
      },
      drip(t) {
        const f = random(442, 620);
        knock(t, f, f * 1.87, .089, .105);
        rustle(t, .197, 1440, 460, .109, .029);
      },
      scrape(t) {
        rustle(t, .148, 3200, 1050, .19);
        for (let i = 0; i < 4; i++) knock(t + i * .03, 632, 252, .03, .067);
      },
      hiss(t) { rustle(t, .46, 1860, 3950, .148, .074); },
      ring(t) {
        for (const f of [660, 989, 1644]) knock(t, f, f, .62, .036);
      },
      tap(t) {
        knock(t, 689, 494, .087, .117);
        rustle(t, .035, 1500, 1100, .052);
      },
      flip(t) {
        rustle(t, .137, 460, 2230, .142, .033);
        knock(t + .064, 371, 539, .082, .096);
      },
      good(t) { run(t, [3, 5], .089, .188); },
      miss(t) {
        knock(t, 232, 184, .19, .16);
        knock(t + .121, 176, 141, .25, .14);
      },
      collect(t) { run(t, [2, 3, 5, 7], .074, .161); },
      crack(t) {
        for (const at of [t, t + .079]) {
          knock(at, 1260, 573, .046, .114);
          rustle(at, .052, 3510, 1250, .241, .002);
        }
        for (let i = 0; i < 6; i++) rustle(t + random(.1, .26), .018, 3110, 1620, .083, .002);
      },
      pour(t) {
        rustle(t, .65, 1250, 392, .182, .126);
        for (let i = 0; i < 9; i++) {
          const f = random(260, 615);
          knock(t + .041 + i * .06, f, f * 1.43, .086, random(.036, .072));
        }
      },
      sizzle(t) {
        rustle(t, .41, 485, 1080, .165, .029);
        rustle(t, 1.77, 3910, 2170, .107, .084);
        rustle(t + .082, 1.43, 6630, 4220, .051, .16);
        grains(t + .016, true, .169);
      },
      toss(t) {
        // Wok lifts, rice slides up, then the grains land just before the pan.
        const land = t + random(.218, .257);
        wok(t, .4);
        rustle(t, .222, 369, 2390, .195, .074);
        rustle(t + .027, .25, 247, 438, .223, .095);
        grains(land, false, .174);
        rustle(land, .294, 1850, 557, .152, .048);
        wok(land + .034, 1);
        rustle(land + .067, .409, 4260, 2460, .087, .052);
      },
      win(t) {
        run(t, [-5, 0, 2, 3, 5, 7, 8], .079, .16);
        run(t + .672, [0, 3, 5], .041, .145);
        flute(fx, t + .734, 5, 1.12);
      }
    };

    let music, nextBar, bar, ticker;
    function schedule() {
      if (!music || ctx.state === 'closed' || nextBar > ctx.currentTime + .31) return;
      const { bpm, bars } = arrangements[current];
      const unit = 30 / bpm, t = Math.max(nextBar, ctx.currentTime + .018);
      const [bass, ...melody] = bars[bar % bars.length];
      const fluteLead = current === 'ending' || (current !== 'kitchen' && (bar + 4) % 16 < 8);
      pluck(music, t, bass, .135, -.22);
      pluck(music, t + unit * 3, bass + 3, .068, -.27);
      if (bar % 4 !== 3) pluck(music, t + unit * 5, bass + 5, .073, -.18);
      if (current === 'kitchen') {
        for (const beat of [0, 4]) knock(t + unit * beat, 185, 125, .21, .094, music);
      }
      for (const [beat, note, length] of melody) {
        const at = t + beat * unit + random(0, .016);
        if (fluteLead && length >= 2) flute(music, at, note, length * unit * .92);
        else pluck(music, at, note, length > 1 ? .168 : .125, .2, length > 2 && bar % 2 === 0);
      }
      if (bar % 8 === 7) {
        for (let i = 0; i < 3; i++) pluck(music, t + unit * (4 + i * .57), 7 - i, .066 - i * .009, -.34);
      }
      nextBar = t + 8 * unit;
      bar++;
    }
    function retire(bus, fade) {
      bus.gain.setTargetAtTime(0, ctx.currentTime, fade);
      setTimeout(() => bus.disconnect(), fade * 8000);
    }
    function change() {
      const old = music;
      if (old) retire(old, .093);
      if (!mix.music) {
        clearInterval(ticker);
        music = ticker = null;
        return;
      }
      music = ctx.createGain();
      music.gain.value = arrangements[current].volume;
      music.connect(score);
      music.connect(room);
      nextBar = ctx.currentTime + (old ? .22 : .045);
      bar = 0;
      schedule();
      if (!ticker) ticker = setInterval(() => {
        try { schedule(); } catch { stopEngine(); }
      }, 134);
    }
    const last = new Map();
    function updateMix() {
      // Duck both the direct sound and the room return, never the effects.
      score.gain.setTargetAtTime(scoreLevel(), ctx.currentTime, !mix.music ? .01 : mix.duck ? .025 : .106);
      if (!!music !== mix.music) change();
      if (mix.effects && !fx) {
        fx = ctx.createGain();
        fx.connect(master);
      } else if (!mix.effects && fx) {
        retire(fx, .009);
        fx = null;
        last.clear();
      }
    }
    function wake() {
      if (ctx.state !== 'running') Promise.resolve(ctx.resume()).catch(() => {});
    }
    function start() {
      wake();
      master.gain.setTargetAtTime(.87, ctx.currentTime, .024);
      updateMix();
    }
    function stop() {
      clearInterval(ticker);
      if (ctx.state !== 'running') { close(ctx); return; }
      try { master.gain.setTargetAtTime(0, ctx.currentTime, .009); } catch {}
      setTimeout(() => close(ctx), 70);
    }
    function play(name) {
      if (!fx || !owns(effects, name)) return;
      wake();
      const t = ctx.currentTime + .006;
      const cooldown = name === 'sizzle' ? .57 : name === 'toss' ? .127 : .043;
      if (t - (last.get(name) ?? -1) < cooldown) return;
      last.set(name, t);
      effects[name](t);
    }
    return { start, stop, change, play, wake, updateMix };
  }

  function channel(key, value) {
    if (value !== undefined && !disposed && mix[key] !== !!value) {
      mix[key] = !!value;
      try { engine?.updateMix(); } catch { stopEngine(); }
    }
    return mix[key];
  }
  function stopEngine() {
    const old = engine;
    engine = null;
    try { old?.stop(); } catch {}
  }
  function sync() {
    if (disposed || !enabled || document.hidden) { stopEngine(); return; }
    let ctx;
    try {
      if (engine) { engine.wake(); return; }
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) { enabled = false; return; }
      ctx = new Audio();
      engine = createEngine(ctx);
      engine.start();
    } catch {
      if (engine) stopEngine();
      else close(ctx);
      enabled = false;
    }
  }
  function destroy() {
    enabled = false;
    disposed = true;
    stopEngine();
    document.removeEventListener('visibilitychange', sync);
    window.removeEventListener('pagehide', stopEngine);
    window.removeEventListener('pageshow', sync);
  }
  document.addEventListener('visibilitychange', sync);
  window.addEventListener('pagehide', stopEngine);
  window.addEventListener('pageshow', sync);
  window.KitchenAudio = {
    setEnabled(value) { enabled = !disposed && !!value; sync(); return enabled; },
    music(value) { return channel('music', value); },
    effects(value) { return channel('effects', value); },
    duck(value) { return channel('duck', value); },
    scene(name) {
      if (!owns(arrangements, name) || name === current) return;
      current = name;
      try { engine?.change(); } catch { stopEngine(); }
    },
    play(name) { try { engine?.play(name); } catch {} },
    destroy
  };
})();
