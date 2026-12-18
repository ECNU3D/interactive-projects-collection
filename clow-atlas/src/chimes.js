const ROOTS = [293.66, 329.63, 369.99, 440, 493.88]

// A soft attack and a short, slightly inharmonic overtone give each note a glassy edge.
function bell(ctx, bus, at, hz, volume, length) {
  for (const ratio of [1, 2.014]) {
    const overtone = ratio !== 1
    const end = at + length * (overtone ? 0.36 : 1)
    const osc = ctx.createOscillator()
    const env = ctx.createGain()
    osc.frequency.value = hz * ratio
    env.gain.setValueAtTime(0, at)
    env.gain.linearRampToValueAtTime(volume * (overtone ? 0.14 : 1), at + 0.012)
    env.gain.exponentialRampToValueAtTime(0.00001, end)
    osc.connect(env)
    env.connect(bus)
    osc.start(at)
    osc.stop(end + 0.01)
  }
}

function breeze(ctx, bus, noise, at, duration) {
  const source = ctx.createBufferSource()
  const filter = ctx.createBiquadFilter()
  const env = ctx.createGain()
  source.buffer = noise
  filter.type = 'bandpass'
  filter.Q.value = 0.85
  filter.frequency.setValueAtTime(460, at)
  filter.frequency.exponentialRampToValueAtTime(1560, at + duration * 0.4)
  filter.frequency.exponentialRampToValueAtTime(620, at + duration)
  env.gain.setValueAtTime(0, at)
  env.gain.linearRampToValueAtTime(0.036, at + duration * 0.32)
  env.gain.exponentialRampToValueAtTime(0.00001, at + duration)
  source.connect(filter)
  filter.connect(env)
  env.connect(bus)
  source.start(at, Math.random() * 0.15, duration)
}

export class Chimes {
  constructor() {
    this.enabled = false
    this.voices = new Map()
  }

  // Called directly from the sound button so mobile browsers can unlock audio.
  enable(on) {
    clearTimeout(this.suspendTimer)
    this.enabled = false
    try {
      if (!on) {
        const ctx = this.ctx
        if (!ctx) return
        for (const { bus } of this.voices.values()) {
          bus.gain.setTargetAtTime(0, ctx.currentTime, 0.012)
        }
        this.voices.clear()
        this.suspendTimer = setTimeout(() => {
          if (!this.enabled && ctx.state === 'running') ctx.suspend()?.catch(() => {})
        }, 100)
        return
      }
      if (!this.ctx || this.ctx.state === 'closed') {
        const Audio = globalThis.AudioContext || globalThis.webkitAudioContext
        if (!Audio) return
        const ctx = new Audio()
        const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
        const samples = noise.getChannelData(0)
        for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
        this.ctx = ctx
        this.noise = noise
        this.voices.clear()
      }
      if (this.ctx.state !== 'running') this.ctx.resume()?.catch(() => {})
      this.enabled = true
    } catch {
      // Playback is optional, including when the browser blocks audio output.
    }
  }

  play(event, index = 0) {
    if (!this.enabled || !['turn', 'summon', 'ping'].includes(event)) return
    try {
      const ctx = this.ctx
      if (ctx.state === 'closed') return
      if (ctx.state !== 'running') ctx.resume()?.catch(() => {})
      const at = ctx.currentTime + 0.008
      const last = this.voices.get(event)
      // Keep rapid scrolling from building up a stack of ringing notes.
      if (last && at - last.at < 0.08) return
      if (last) last.bus.gain.setTargetAtTime(0, at, 0.026)
      const bus = ctx.createGain()
      bus.connect(ctx.destination)
      this.voices.set(event, { bus, at })

      if (event === 'ping') {
        bell(ctx, bus, at, 659.25, 0.047, 0.55)
        bell(ctx, bus, at + 0.065, 987.77, 0.024, 0.42)
      } else if (event === 'turn') {
        breeze(ctx, bus, this.noise, at, 0.35)
        bell(ctx, bus, at + 0.055, 739.99, 0.028, 0.38)
        bell(ctx, bus, at + 0.14, 493.88, 0.036, 0.56)
      } else {
        const root = ROOTS[Math.abs(index | 0) % ROOTS.length]
        breeze(ctx, bus, this.noise, at, 0.63)
        bell(ctx, bus, at + 0.035, root, 0.043, 0.95)
        bell(ctx, bus, at + 0.13, root * 1.5, 0.035, 0.82)
        bell(ctx, bus, at + 0.22, root * 2, 0.024, 0.75)
      }
    } catch {
      // An interrupted audio session must never interrupt card navigation.
    }
  }
}
