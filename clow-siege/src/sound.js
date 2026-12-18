// Each group is a chord followed by six or eight eighth notes. Uppercase
// jumps an octave; '-' sustains and '.' rests. All music is original.
const pitch = { c:60, u:61, d:62, e:64, f:65, s:66, g:67, x:68, a:69, t:70, b:71,
  C:72, D:74, E:76, F:77, G:79 }
const chords = {
  C:[36,55,60,64,67], G:[43,55,59,62,67], F:[41,53,57,60,65],
  D:[38,54,57,62,66], E:[40,52,56,59,64], B:[34,53,58,62,65],
  a:[33,52,57,60,64], d:[38,53,57,62,65], e:[40,55,59,62,64],
  M:[33,52,57,61,64], K:[40,55,60,64,67], J:[45,53,57,60,65],
}
export const tracks = {
  menu: '星之封印序曲',
  choose: '纸翼圆舞曲',
  map: '点亮星桥',
  garden: '风铃与樱雨',
  reward: '星砂小夜曲',
  win: '晨光加冕',
  lose: '倚窗待月',
  elite: '逆星的邀约',
  stage0: '追逐影子的猫',
  stage1: '月下弓弦',
  stage2: '巨像的足音',
  stage3: '乘风越天际',
  stage4: '双钟回响',
  stage5: '雾海星灯',
  stage6: '银月审判庭',
  stage7: '虚无尽头的晨星',
}

// Each part has its own picking pattern. Zero leaves space for the melody.
const grooves = {
  sky:    { picks:'10302043', kicks:'', snare:'' },
  walk:   { picks:'10234030', kicks:'0', snare:'26' },
  night:  { picks:'10302000', kicks:'', snare:'' },
  skip:   { picks:'01240320', kicks:'04', snare:'26' },
  waltz:  { picks:'103042', kicks:'0', snare:'24' },
  flow:   { picks:'123043', kicks:'0', snare:'3' },
  ride:   { picks:'130243', kicks:'03', snare:'25' },
  march:  { picks:'10321043', kicks:'04', snare:'26' },
  chase:  { picks:'13243420', kicks:'04', snare:'26' },
  ritual: { picks:'10321430', kicks:'034', snare:'26' },
  finale: { picks:'13243120', kicks:'035', snare:'26' },
}
function song(bpm, shift, lead, reply, feel, drive, loop, notes) {
  const bars = notes.trim().split(/\s+/)
  const groove = grooves[feel]
  return {bpm,shift,lead,reply,feel,drive,loop,bars,groove,meter:groove.picks.length}
}
const music = {
  menu: song(94, 0, 'flute', 'reed', 'sky', 0, 0, `
    Ce--g-DC- Gb--g-d-g aa-C--E-D FC---..ag
    df--a-E-D eb-g--ed- Fa--g-f-e Gd---..dg
    FC--DE-a- Gb-D--g-a eb--g-E-D aC---.e-g
    da--f-a-D GD-C-b--g Ce-g--DC- CC----...`),
  choose: song(122, 5, 'musicBox', 'flute', 'waltz', 0, 0, `
    Ce-ge-g Gb--.dg aC-a-eb FC--.ag
    df-a-DD Gb--.ab CC-g-e- Gd--.cd
    Fe-fa-C GC-b-g- ed-g-b- ae--.ga
    dD-C-a- Gg-d-bg CC-e-g- Cc---..`),
  map: song(108, 2, 'reed', 'flute', 'walk', 0, 0, `
    Cg--e.g-a eb-g--e.. Fa--g-a-C GD--b..dg
    aC--b-a-e Ds-a--D-a Gb-d-g--a Gb---..gd
    Ce--g-a-C KD-C-g--e Ff-a-C-a- Je---.gf-
    dg-f--a-d Gb-D--g-b CC--g-e-d Cc----.ed`),
  garden: song(83, -2, 'flute', 'musicBox', 'flow', 0, 0, `
    Fa--g-f Ke---.. df-a--C Gd---.g
    Ce--g-D aC--.ga Fc-f-a- Gg----.
    aC--b-a eg-e--g Ff--a-C Gd---.g
    de-f-a- Gb--d-b CC--g-e Cc---..`),
  reward: song(114, 3, 'musicBox', 'harp', 'skip', 0, 0, `
    Cg.C-E-g- Ge--d..dg aC-a--e-b FC---a-g-
    df.a-D-a- Gg--b.d-g Ce--DC-e- Gd---..dg
    FE--D-C-a Ga-b-D-g- eb--g-a-g aE---.C-b
    da-f-a--D GD-C-b-D- CC-g-e--d Cc----...`),
  win: song(118, 2, 'horn', 'flute', 'march', 0, 4, `
    Cg-CE-G-- GD--b-g-D FE-DC-a-C CG----...
    CC--g-C-E GD--b--dg aC-b-a--C FE---.a-C
    dD-C-a--D Gb--D-G-- CE--D-C-e Gg---..eg
    Fa-CE-F-- GD-b-g--D eE--g-b-E aC----.ga
    dD-F-E-D- GG--D-b-g CC--g-e-g CC----...`),
  lose: song(73, 0, 'reed', 'flute', 'night', 0, 0, `
    ae---.ga- eg---..ed Fc--e-f-- Ce----...
    df--a--gf ae---.ca- Fg-f-e-d- Ee----...
    aC---.b-a eg--e--d- Ff--a-C-- Ke----.ef
    dd--a--gf ae--c---d Eb--x-e-x aa-----..`),
  elite: song(138, 0, 'violin', 'horn', 'ride', 2, 0, `
    aa-ea-b EC-bx-e Ff-a-CE dD--.af
    Bf-df-a dg-fa-D Eb-x-ax Ee----b
    aC-b-ae FC--a-C dD-E-Fa Eb--x-e
    aa-C-E- GD--bg- Ff-a-C- Ee--.ex
    aE--a-E EE-D-bx FC-a-C- dD--a-f
    Bd-f-t- dD-C-af Eb--a-x Ee----.`),
  stage0: song(141, 0, 'flute', 'violin', 'chase', 1, 0, `
    ae-a-bC-E FD-C--a-g Ce--g-DC- Gb---.dgb
    da-D-EDD- aC--b-a-e Ff-g-a--C Eb--x-e-x
    aa.e-a-C- Ce--g-C-b da--f-a-D GD---.g-a
    FC--g-a-C Ke-g--e-d Ff-a-C-a- Ge-d-g-dg
    Ce--g-a-C Gg-d--g-b aC-a-b-C- eE---..g-
    da-f-a--D Gb--D-b-g CC--g-e-g Ee----.ex`),
  stage1: song(126, -5, 'reed', 'harp', 'ride', 1, 0, `
    ae-b-a- Eb--xe- FC-a-f- Gd---gb
    aC--be- df-a-D- Eb--.ax Ee----.
    aE-C-a- Ga-bg-D FC--ga- Ke---.f
    dD-a-f- ae-a-C- Eb--a-x aa---.e
    FC--a-C GD--g-D eE--b-g aC--b-a
    df-a-fd Ce--g-b EC-b-ax Ea-x-e-`),
  stage2: song(115, -2, 'horn', 'reed', 'march', 1, 0, `
    dd---a-f- Bd--f-a-d Fe-f--a-g Me----.ea
    dd-f-g-a- FD-C-a--g Bf-a-t--a Ma---..ag
    dF---D-a- CC--g--e- Bt--a-f-g Ma---.e-a
    dD-a-f-D- Ff--a-C-g Be-f--d-f Me----.eu`),
  stage3: song(153, 4, 'flute', 'musicBox', 'chase', 1, 0, `
    Cg--ag-e- Ff--a-C-g ed-e-g--b aC---.e-g
    da--f-a-D GC-b--D-g CE-D-C--b Gg----dgb
    FE--a-C-E GD--g-b-D aE-C-a-C- Ke---..ed
    df--g-a-C Gb-D--g-a CD-C-g-e- Cg---..eg
    CC--g-e-g Gd-g-b--D aE--D-C-b Fa--g-a-C
    dD--a-f-a Gg-b-D-b- CE--D-C-g CC----...`),
  stage4: song(132, 3, 'musicBox', 'violin', 'waltz', 1, 0, `
    aa--eaC Eb-x-e- FC--a-C eD-b-g-
    df--a-D ae-C-a- Eb--x-a Ee----.
    aa--b-C GD--gb- FC-a-gf Ce--g-C
    dD-a-f- ae--a-C Eb-C-bx aa----.
    Bt--f-d dD--a-f FC--a-C Ee--.ex
    aa-C-E- dF-E-D- EE--b-x Ee---..`),
  stage5: song(111, 2, 'musicBox', 'flute', 'flow', 1, 0, `
    aC--a-e Ge-d--g Fa---g- Ce--.ed
    dd--f-a Ca-g-e- Fe-f-a- Gd----.
    FC--a-C GD--g-b eb--g-e aC--.ga
    df--a-D Ee--b-x aa--e-b aC----.
    de-f-a- Ce--g-C Gb--a-g Ff--.fg
    aa--C-E GD--b-g FC-a-f- Ee----.`),
  stage6: song(146, 3, 'violin', 'reed', 'ritual', 2, 0, `
    aa-e-.abC Eb-x-e--b FC--a-EC- dD---..af
    Bf-d-ff-a da--f-a-D EE-D-b-x- Eb---..ex
    aC---b-a- eE--b-g-b FC-a-C--E GD---..d-
    aE--C-a-C dD-a--f-d Eb--a-x-e Ee---..ex
    FC--a--f- GD--b--g- eE-b-D-b- aC--b-a--
    Bf--d-f-t dD--a-f-d Eb--x-a-b Ee----...
    aa--e-a-C EE-D-b-x- FC--a-f-a dD--C-a-f
    Bt-d-f--a dD-a-f--D EE--b-x-e Eb---..ex`),
  stage7: song(159, -1, 'horn', 'violin', 'finale', 2, 0, `
    ae--ea-C- Ed-e-x-b- Fa--Ca-f- Gd-g--b-D
    aC--b-a-e df-a-D--C Eb--x-e-b Ee----.ex
    aa-e-a-CE GD-b-g--D FC--a-f-a Ke---.e-g
    dD--a-D-F aE--C-a-b EC-b-x-e- Ee----.ex
    FC---a-C- GD--g-b-D eE-D-b--g aC---.b-a
    da--f-a-D GD--b-g-D CE-D-C--g EE----.ex
    aa-C-E-a- FC-a-f--C dD-F-E-D- EE---..be
    aC-b-a-e- Bf--d-f-a Eb-x-a-b- Ee----...`),
}
const aliases = { battle:'stage0', boss:'stage7' }
const stepUp = [0, 2, 4, 7, 9]
const limits = {
  deal:.145, lift:.12, return:.18,
  hit:.12, slash:.14, heavy:.21, bow:.16, gate:.26, danger:1.45, combo:.23,
  summon:.19, ultimate:.85, void:.45, promote:.34, phase:1.8, order:.24, win:1, lose:1,
}
const weapons = new Set(['hit', 'slash', 'heavy', 'bow'])
const clamp = (v, low = 0) => Number.isFinite(v) ? Math.min(1, Math.max(low, v)) : 0
const hz = n => 440 * 2 ** ((n - 69) / 12)

export class Score {
  constructor() {
    this.enabled = true
    this.paused = false
    this.name = 'menu'
    this.music = .78
    this.fx = .85
    this.usingExternal = false
    this.energy = this.targetEnergy = 0
    this.last = new Map()
    this.impacts = []
  }

  unlock() {
    this.unlocked = true
    this._sync()
  }

  setEnabled(on) {
    this.enabled = !!on
    this._sync()
  }

  setVolumes(music, fx) {
    this.music = clamp(music)
    this.fx = clamp(fx)
    if (!this.ctx || this.ctx.state === 'closed') return
    const now = this.ctx.currentTime
    this.musicBus.gain.setTargetAtTime(this.music, now, .013)
    this.fxBus.gain.setTargetAtTime(this.fx, now, .013)
  }

  intensity(level) {
    this.targetEnergy = clamp(level)
  }

  // External players share musicBus, but they do not share our scene fader.
  external(on) {
    if (this.usingExternal === !!on) return
    this.usingExternal = !!on
    if (this.ctx && this.ctx.state !== 'closed') this._transition()
  }

  pause(on) {
    this.paused = !!on
    this._sync()
  }

  scene(name) {
    name = aliases[name] || name
    if (!Object.prototype.hasOwnProperty.call(music, name) || this.name === name) return
    this.name = name
    this.energy = this.targetEnergy = 0
    this.step = this.pass = 0
    if (this.ctx && this.ctx.state !== 'closed' && !this.usingExternal) this._transition()
  }

  _init() {
    const Audio = globalThis.AudioContext || globalThis.webkitAudioContext
    if (!Audio) return
    const c = new Audio()
    const master = c.createGain()
    master.gain.value = 0
    const limiter = c.createDynamicsCompressor()
    limiter.threshold.value = -15
    limiter.ratio.value = 4
    limiter.knee.value = 10
    limiter.release.value = 0.22
    master.connect(limiter).connect(c.destination)

    this.musicBus = c.createGain()
    this.fxBus = c.createGain()
    this.musicBus.gain.value = this.music
    this.fxBus.gain.value = this.fx
    this.musicBus.connect(master)
    this.fxBus.connect(master)
    this.panBuses = new Map()

    // Two quiet early reflections, shared by the orchestra. Combat transients
    // and external music bypass this room, and both music sources share volume.
    this.scoreBus = c.createGain()
    this.scoreBus.connect(this.musicBus)
    const dark = c.createBiquadFilter()
    dark.frequency.value = 2350
    this.scoreBus.connect(dark)
    for (const [time,volume,pan] of [[.078,.13,-.58],[.225,.18,.46]]) {
      const delay = c.createDelay(.3)
      const wet = c.createGain()
      delay.delayTime.value = time
      wet.gain.value = volume
      dark.connect(delay).connect(wet)
      if (c.createStereoPanner) {
        const side = c.createStereoPanner()
        side.pan.value = pan
        wet.connect(side).connect(this.musicBus)
      } else wet.connect(this.musicBus)
    }

    const wave = partials => c.createPeriodicWave(new Float32Array(partials.length), new Float32Array(partials))
    this.waves = {
      string: wave([0,1,.31,.18,.105,.07,.035,.022,.01]),
      flute: wave([0,1,.14,.057,.015]),
      harp: wave([0,1,.39,.13,.06,.02]),
      glass: wave([0,1,.035,.11,0,.025]),
      cello: wave([0,1,.58,.32,.28,.15,.085,.04,.03]),
      wood: wave([0,1,.12,.4,.06,.13]),
      reed: wave([0,1,.047,.252,.022,.067,.016,.03]),
      violin: wave([0,1,.27,.172,.095,.08,.051,.031,.018]),
      horn: wave([0,1,.55,.19,.14,.065,.025,.012]),
      musicBox: wave([0,1,.17,.016,.078,.026,.01]),
    }
    this.noise = c.createBuffer(1, c.sampleRate, c.sampleRate)
    const data = this.noise.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    this.ctx = c
    this.master = master
    this.last.clear()
    this.impacts.length = 0
    this.step = this.pass = 0
    this.band = null
    this._transition()
  }

  _sync() {
    clearTimeout(this.sleep)
    if (!this.enabled || this.paused || !this.unlocked) {
      clearInterval(this.clock)
      this.clock = null
      const c = this.ctx
      if (!c || c.state === 'closed') return
      this.master.gain.setTargetAtTime(0, c.currentTime, 0.015)
      this.sleep = setTimeout(() => {
        if (!this.clock && c.state === 'running') c.suspend()?.catch(() => {})
      }, 100)
      return
    }
    try {
      if (!this.ctx || this.ctx.state === 'closed') this._init()
      const c = this.ctx
      if (!c) return
      if (c.state !== 'running') c.resume()?.catch(() => {})
      if (this.clock) return
      this.master.gain.setTargetAtTime(0.78, c.currentTime, 0.035)
      this.clock = setInterval(() => this._tick(), 65)
      this._tick()
    } catch {
      // The game can run without an audio device or Web Audio permission.
    }
  }

  _transition() {
    const c = this.ctx
    const previous = this.band
    const now = c.currentTime
    if (previous) {
      const fader = previous.gain
      const value = fader.value
      fader.cancelScheduledValues(now)
      fader.setValueAtTime(value, now)
      fader.linearRampToValueAtTime(0, now + .36)
      for (const [source,end] of this.voices) {
        if (end > now + .38) source.stop(now + .38)
      }
      setTimeout(() => previous.disconnect(), 500)
      this.band = null
    }
    this.voices = new Map()
    if (this.usingExternal) return
    this.band = c.createGain()
    this.band.gain.setValueAtTime(0, now)
    this.band.gain.linearRampToValueAtTime(this.name === 'lose' ? .69 : .86,
      now + (previous ? .33 : .095))
    this.band.connect(this.scoreBus)
    const section = position => {
      if (!c.createStereoPanner) return this.band
      const pan = c.createStereoPanner()
      pan.pan.value = position
      pan.connect(this.band)
      return pan
    }
    this.bows = section(-.25)
    this.plucks = section(.33)
    this.next = c.currentTime + 0.035
    if (this.clock) this._tick()
  }

  // Schedule on the audio clock, never on animation frames. A long stall
  // resumes at the next written note instead of playing the backlog at once.
  _tick() {
    if (this.usingExternal) return
    const now = this.ctx.currentTime
    const piece = music[this.name]
    const eighth = 30 / piece.bpm
    const length = piece.bars.length * piece.meter
    if (this.next < now) this.next = now + 0.01
    while (this.next < now + 0.19) {
      if (this.music) this._arrange(piece, this.next, eighth)
      this.next += eighth
      if (++this.step >= length) {
        this.pass++
        this.step = piece.loop * piece.meter
      }
    }
  }

  _note(bus, kind, n, t, len, vol, attack = .01, slide = 0, hold = 0, cents = 0) {
    const score = bus===this.band || bus===this.bows || bus===this.plucks
    if (score && this.voices.size>=18) return
    const c = this.ctx
    const osc = c.createOscillator()
    if (score) this.voices.set(osc,t + len + .01)
    if (this.waves[kind]) osc.setPeriodicWave(this.waves[kind])
    else osc.type = kind
    osc.frequency.setValueAtTime(hz(n), t)
    osc.detune.setValueAtTime(cents, t)
    if ((kind === 'flute' || kind === 'violin') && hold > .32) {
      // A little vibrato only on the tail of a held melody note.
      osc.detune.setValueAtTime(0, t + .21)
      for (let v = .26, depth = 5; v < hold + .09; v += .096, depth = -depth) {
        osc.detune.linearRampToValueAtTime(depth, t + v)
      }
    }
    if (slide) osc.frequency.exponentialRampToValueAtTime(hz(n + slide), t + len * .74)
    const env = c.createGain()
    env.gain.setValueAtTime(0, t)
    env.gain.linearRampToValueAtTime(vol, t + attack)
    if (hold) env.gain.linearRampToValueAtTime(vol * .72, t + hold)
    env.gain.exponentialRampToValueAtTime(.00001, t + len)
    osc.connect(env).connect(bus)
    osc.start(t)
    osc.stop(t + len + .01)
  }

  _air(bus, t, len, from, to, vol, attack) {
    const score = bus===this.band || bus===this.plucks
    if (score && this.voices.size>=18) return
    const c = this.ctx
    const src = c.createBufferSource()
    if (score) this.voices.set(src,t + len)
    src.buffer = this.noise
    const filter = c.createBiquadFilter()
    filter.type = 'bandpass'
    filter.Q.value = 1.15
    filter.frequency.setValueAtTime(from, t)
    filter.frequency.exponentialRampToValueAtTime(to, t + len * .75)
    const env = c.createGain()
    env.gain.setValueAtTime(0, t)
    env.gain.linearRampToValueAtTime(vol, t + (attack ?? len * (to > from ? .48 : .13)))
    env.gain.exponentialRampToValueAtTime(.00001, t + len)
    src.connect(filter).connect(env).connect(bus)
    src.start(t, Math.random() * .1, len)
  }

  _arrange(piece, t, e) {
    for (const [source,end] of this.voices) if (end <= t) this.voices.delete(source)
    const {bars, meter, shift, drive, groove, feel} = piece
    const bar = Math.floor(this.step / meter), i = this.step % meter
    const line = bars[bar], chord = chords[line[0]], bus = this.band
    const compound = meter === 6 && feel !== 'waltz'
    const beat = i % (compound ? 3 : 2) === 0
    const lift = bar % 8 >= 4
    const reply = (Math.floor(bar / 4) + (this.pass % 2)) % 2 === 1
    const cadence = bar % 4 === 3
    const airy = feel === 'night' || (feel === 'flow' && !drive)
    const swing = (feel === 'skip' || feel === 'walk') && !beat ? e * .104 : 0
    this.energy += (this.targetEnergy - this.energy) * .34
    const pressure = drive ? this.energy : 0

    // Two soloists trade phrases. On alternate loops the answer opens the song.
    const melody = pitch[line[i + 1]]
    if (melody) {
      const n = melody + shift, voice = reply ? piece.reply : piece.lead
      const struck = voice === 'musicBox' || voice === 'harp'
      let span = 1
      while (line[i + 1 + span] === '-') span++
      const d = span * e
      const accent = beat ? 1 : .86
      this._note(bus, voice, n, t + swing, d + (struck ? .58 : .24),
        (struck ? .101 : voice === 'horn' ? .085 : .079) * accent,
        struck ? .009 : voice === 'violin' ? .043 : .029, 0, d * (struck ? .25 : .72))
      if (voice === 'musicBox' && n < 80) {
        // The tine's short non-harmonic attack fades before its pitched ring.
        this._note(this.plucks, 'sine', n + 16.86, t + swing, .26, .024 * accent, .004)
      }
      if (!struck && (beat || span > 1) && !airy && n < 79) {
        this._note(this.plucks, 'glass', n + 12, t + .009, Math.min(.67, d + .23),
          drive ? .016 - pressure * .005 : .019)
      }
      if (span >= 3 && (lift || drive === 2)) {
        this._note(this.bows, 'reed', n - 12, t + .019, d + .19, .029, .065, 0, d * .76, -4)
      }
    }

    if (!i) {
      const sustain = meter * e
      for (let j = 1; j <= 3; j++) {
        if (j === 2 && (feel === 'skip' || (airy && !lift))) continue
        // Release the inner string just ahead of the next kick drum.
        const tail = drive && j === 2 ? -.06 : .24
        this._note(this.bows, 'string', chord[j] + shift, t + j * .015, sustain + tail,
          drive ? .029 : .024, e * .81, 0, sustain * .84, j * 4 - 8)
      }
    }
    if (!i || (drive && i === meter / 2 && feel !== 'waltz') || (feel === 'walk' && i === 4)) {
      const n = (!i ? chord[0] : chord[1] - 12) + shift
      this._note(bus, 'triangle', n < 29 ? n + 12 : n, t,
        e * (drive ? 3.4 : meter), drive ? .092 : .067, .017)
    }

    // A light off-beat chord for the waltzes, rocking thirds for the water scenes.
    const pos = (bar >= 8 && lift) || this.pass % 2 ? meter - 1 - i : i
    const pick = Number(groove.picks[pos])
    if (pick && !(cadence && i === meter - 1)) {
      const bell = feel === 'waltz' && i === 4
      this._note(this.plucks, bell ? 'glass' : 'harp', chord[pick] + shift + (bell ? 12 : 0),
        t + swing + (beat ? 0 : .009), airy ? .91 : drive ? .415 : .68, beat ? .047 : .033)
      if (feel === 'waltz' && beat && i) {
        this._note(this.bows, 'wood', chord[1] + shift, t + .01, .32, .035)
      }
    }
    if (pressure > .05) {
      if (!i || i === 3 || (i === 6 && !cadence)) {
        const bass = (i === 3 ? chord[1] - 12 : chord[0]) + shift
        this._note(this.bows, 'cello', bass, t + .012, e * 2.5,
          pressure * .069, .029, 0, e * .72, -4)
      }
      if (pressure > .5 && (i === 1 || (i === 5 && !lift))) {
        this._note(bus, 'sine', 45, t, .23, .07 * (pressure - .4), .008, -13)
      }
      if (i === meter - 2 && cadence) {
        this._air(this.plucks, t, e * 2.8, 430, 2600, pressure * .09, e * 1.8)
      }
    }
    if (drive) {
      if (groove.kicks.includes(i)) {
        this._note(bus, 'sine', feel === 'march' ? 45 : 48, t, .29, .125, .006, -22)
      }
      if (groove.snare.includes(i) && (!cadence || drive === 2)) {
        this._air(bus, t, .22, feel === 'flow' ? 1460 : 1850, 770, .054)
        this._note(bus, 'sine', 53, t, .17, .055, .004, -7)
      }
      if (bar % 8 === 7 && i >= meter - 3) {
        this._note(bus, 'sine', 52 - i, t, .23, .095, .008, -9)
      }
    } else if (!airy && groove.snare.includes(i)) {
      this._air(bus, t + swing, .145, 2540, 1460, .027)
      if (feel === 'march') this._note(bus, 'sine', 55, t, .21, .066, .006, -10)
    }
  }

  _position(pan) {
    // Reuse a small stereo stage even when many moving units fire at once.
    if (!this.ctx.createStereoPanner) return this.fxBus
    const slot = Math.round(clamp(pan, -1) * 8)
    if (!this.panBuses.has(slot)) {
      const node = this.ctx.createStereoPanner()
      node.pan.value = slot / 8
      node.connect(this.fxBus)
      this.panBuses.set(slot, node)
    }
    return this.panBuses.get(slot)
  }

  effect(name, tone = 0, pan = 0) {
    if (!this.clock || !this.fx || this.ctx.state === 'closed') return
    const t = this.ctx.currentTime + .005
    if (t - (this.last.get(name) ?? -2) < (limits[name] || .09)) return
    const weapon = weapons.has(name)
    if (weapon) {
      while (this.impacts.length && this.impacts[0] <= t - .27) this.impacts.shift()
      if (this.impacts.length >= 4) return
      this.impacts.push(t)
    }
    this.last.set(name, t)
    const bus = this._position(pan)
    const k = stepUp[Math.abs(tone | 0) % 5] + (weapon ? Math.random() * 1.4 - .7 : 0)
    const shift = music[this.name].shift || 0
    const root = (music[this.name].drive ? 57 : 60) + shift
    const ring = (base, notes, gap, vol = .067, length = .55, kind = 'glass', offset = 0) =>
      notes.forEach((v, i) => this._note(bus, kind, base + v, t + offset + i * gap,
        length, vol * .91 ** i))
    const swoop = (n, steps, d, vol, offset = 0) =>
      this._note(bus, 'sine', n, t + offset, d, vol, .006, steps)
    const wind = (from, to, d, vol, offset = 0, attack) =>
      this._air(bus, t + offset, d, from, to, vol, attack)
    const tail = (n, delay, v = .038) =>
      ring(n, [7,12], .087, v, .72, 'glass', delay)
    if (this.band && (name === 'phase' || name === 'ultimate') && music[this.name].drive) {
      const fader = this.band.gain
      fader.cancelScheduledValues(t)
      fader.setTargetAtTime(.59, t, .026)
      fader.setTargetAtTime(.86, t + .35, .22)
    }
    switch (name) {
      case 'tap': swoop(74, -5, .125, .074); break
      case 'select': ring(69 + k, [0, 7], .052, .052, .34); break
      case 'deal':
        // A card edge brushes the stack twice before the corner snaps flat.
        wind(1350, 3100, .082, .049, 0, .018)
        wind(2400, 840, .084, .044, .036, .008)
        this._note(bus, 'wood', 64 + k * .4, t + .057, .072, .033, .003, -8)
        break
      case 'lift':
        wind(850, 2850, .107, .046, 0, .032)
        this._note(bus, 'glass', root + 12 + k, t + .012, .14, .032, .008, 1)
        break
      case 'return':
        wind(2450, 625, .146, .052, 0, .042)
        wind(1480, 580, .068, .033, .087, .004)
        this._note(bus, 'wood', root + 7, t + .087, .081, .036, .004, -5)
        break
      case 'order':
        ring(root, [0,7], .062, .085, .33, 'wood')
        wind(1850, 560, .12, .085)
        break
      case 'hit':
        wind(1100 + k * 50, 490, .092, .078)
        swoop(55 + k, -16, .133, .081)
        break
      case 'slash':
        wind(1100, 3650, .125, .103, 0, .038)
        wind(2300, 710, .09, .094, .051)
        this._note(bus, 'glass', 80 + k * .5, t + .048, .18, .048, .003, -2, .019)
        break
      case 'bow':
        this._note(bus, 'wood', 59 + k, t, .16, .081, .003, -10, .016)
        wind(3050, 780, .22, .085, .019, .019)
        break
      case 'heavy':
        wind(1550, 210, .188, .127, 0, .006)
        swoop(53 + k * .35, -22, .264, .132)
        this._note(bus, 'wood', 41 + k * .3, t + .024, .215, .062, .006, -5)
        break
      case 'summon':
        wind(560, 2650, .48, .092)
        ring(60 + k, [0,7,12], .063)
        tail(60 + k, .235)
        break
      case 'spell':
        swoop(54 + k, 24, .34, .075)
        wind(710, 2200, .36, .069)
        ring(68 + k, [0,4,7], .055, .052, .5)
        tail(68 + k, .22)
        break
      case 'wind':
        wind(290, 2650, .57, .146, 0, .19)
        wind(1900, 375, .58, .115, .184)
        this._note(bus, 'flute', root + 5, t + .068, .48, .06, .09, 14)
        tail(root + 7, .37)
        break
      case 'water':
        wind(420, 1850, .39, .11)
        wind(2100, 420, .53, .102, .147)
        for (const [i, n] of [0,7,3,12].entries()) swoop(root + n, 11, .149, .07, i * .078)
        tail(root + 7, .35)
        break
      case 'ice':
        wind(3700, 1800, .42, .081)
        ring(73 + k, [7,0,4,12], .04, .047, .68)
        tail(61 + k, .27)
        break
      case 'fire':
        wind(430, 2500, .206, .124, 0, .061)
        wind(1700, 210, .67, .24, .083)
        swoop(52, -20, .56, .17, .075)
        wind(3200, 1100, .2, .08, .32)
        break
      case 'bolt':
        wind(3800, 550, .24, .13, 0, .005)
        swoop(88, -40, .17, .073)
        swoop(61, -28, .27, .097, .07)
        wind(1380, 133, .48, .128, .16)
        break
      case 'heal':
        ring(64 + k, [0,5,9,12], .083, .066, .81, 'flute')
        tail(64 + k, .42, .044)
        break
      case 'shield':
        swoop(48, 12, .41, .096)
        ring(60, [0,7,14], .023, .065, .8)
        tail(60, .24)
        break
      case 'void':
        wind(2350, 135, .68, .18)
        this._note(bus, 'cello', root, t, .66, .086, .09, -18)
        swoop(root - 8, -18, .56, .156, .196)
        ring(root, [7,0,-1], .1, .049, .75, 'glass', .26)
        break
      case 'gate':
        wind(1350, 240, .38, .153)
        swoop(47, -14, .42, .16)
        wind(790, 180, .39, .12, .134)
        break
      case 'danger':
        for (const d of [0, .21]) {
          swoop(53, -14, .38, .144, d)
          this._note(bus, 'wood', root, t + d, .29, .049, .009, -1)
        }
        break
      case 'phase':
        wind(310, 2310, .59, .157, 0, .33)
        for (const n of [-24,-12,-5]) {
          this._note(bus, 'cello', root + n, t, 1.31, .072, .24, 0, .59)
        }
        swoop(53, -21, .74, .184, .36)
        ring(root, [12,7,3,0], .073, .079, 1.11, 'glass', .38)
        break
      case 'combo': ring(67 + k, [0,4,7], .048, .051, .4); break
      case 'ultimate':
        wind(250, 3200, .86, .16)
        swoop(40, -14, .72, .17, .23)
        ring(55, [0,5,9,12,17,21,24,29], .055, .091, 1.22)
        tail(72, .63, .064)
        break
      case 'promote':
        ring(60, [0,4,7,12,19], .063, .079, .89, 'harp')
        tail(72, .35, .057)
        break
      case 'reward': ring(72, [0,7,12], .075, .065, .73); break
      case 'win': ring(60, [0,4,7,12,16,19], .085, .083, 1.33, 'harp'); break
      case 'lose': ring(69, [0,-5,-9,-12], .19, .066, 1.48, 'flute'); break
    }
  }
}
