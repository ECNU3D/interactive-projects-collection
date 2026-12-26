// The storm, the radio and his voice. Wind, steps, breath and the low tone are
// made here. Recorded lines come from one strip per speaker.
import clips from './clips.json'
import { asset } from './asset.js'
let ctx, out, bus, noise, analyser, hiss, hissGain, windGain, windTone, pad, padGain, on = true, stepAt = 0, breathAt = 0, beatAt = 0, flapAt = 0, talking = 0
const strips = {}, data = new Uint8Array(256), now = () => ctx.currentTime
// ---- music: long excerpts, streamed, overlapped by six seconds so no seam is heard ----
const songs = {}; let song = null, dark = 0
function player(name) {
  if (songs[name]) return songs[name]
  const g = ctx.createGain(); g.gain.value = 0; g.connect(out)
  const els = [0, 1].map(() => { const e = new Audio(asset(`sound/${name}.mp3`)); e.preload = 'auto'; ctx.createMediaElementSource(e).connect(g); return e }); let cur = 0
  const s = songs[name] = { g, on: false, start() { s.on = true; const e = els[cur = 0]; els[1].pause(); e.currentTime = 0; e.play().catch(() => { s.on = false }) }, hush(v) { v ? els.forEach(e => e.pause()) : els[cur].play().catch(() => { }) }, stop() { s.on = false; els.forEach(e => e.pause()) }, tick() { const e = els[cur]; if (s.on && e.duration && e.currentTime > e.duration - 6) { const n = els[cur ^= 1]; n.currentTime = 0; n.play().catch(() => { }) } } }
  return s
}
const LEVEL = { 'm-title': .75, 'm-good': .8, 'm-bad': .8 }
// name: title, night, good, bad or null
export function music(name) { song = name; if (name && ctx) for (const n of name === 'night' ? ['m-calm', 'm-dark'] : ['m-' + name]) player(n) }
export function score(tension = 0, quiet = false) {
  if (!ctx || ctx.state !== 'running') return; const t = now(); dark += ((tension > .5 ? 1 : tension < .34 ? 0 : dark) - dark) * .02
  for (const n in songs) {
    const s = songs[n], duck = t < talking ? .55 : 1; let v = 0
    if (song === 'night') v = quiet ? 0 : n === 'm-calm' ? (.5 - dark * .32) * duck : n === 'm-dark' ? dark * .72 * duck : 0; else if (song && n === 'm-' + song) v = LEVEL[n]
    if (v > .02 && !s.on) s.start(); s.g.gain.setTargetAtTime(v, t, v ? 1.4 : .8); if (s.on && v < .02) { s.idle = (s.idle || t); if (t - s.idle > 6) s.stop() } else s.idle = 0; s.tick()
  }
}
export const audible = () => on
export function mute(v) { on = !v; if (out) out.gain.setTargetAtTime(on ? .72 : 0, now(), .05) }
export function sleep(v) { if (!ctx) return; for (const n in songs) if (songs[n].on) songs[n].hush(v); v ? ctx.suspend() : ctx.resume() }
export function wake() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return }
  const AC = globalThis.AudioContext || globalThis.webkitAudioContext; if (!AC) return
  ctx = new AC(); out = ctx.createGain(); out.gain.value = on ? .72 : 0
  const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -8; lim.ratio.value = 14; lim.attack.value = .002; out.connect(lim); lim.connect(ctx.destination)
  if (typeof DEV !== 'undefined' && DEV) globalThis.tap = { ctx, lim }
  noise = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate); const d = noise.getChannelData(0); let b = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; b = .985 * b + .15 * w; d[i] = w * .35 + b * .65 }
  // Everything that comes through the loudspeaker.
  bus = ctx.createGain(); const hp = filter('highpass', 320), lp = filter('lowpass', 2900), dist = ctx.createWaveShaper(), curve = new Float32Array(512)
  for (let i = 0; i < 512; i++) { const x = i / 256 - 1; curve[i] = Math.tanh(x * 2.6) * .55 } dist.curve = curve
  analyser = ctx.createAnalyser(); analyser.fftSize = 512; bus.connect(hp); hp.connect(dist); dist.connect(lp); lp.connect(analyser); analyser.connect(out)
  hiss = loop(); hissGain = ctx.createGain(); hissGain.gain.value = 0; const hf = filter('bandpass', 1900, .5); hiss.connect(hf); hf.connect(hissGain); hissGain.connect(bus)
  const w = loop(.6); windTone = filter('bandpass', 420, .9); windGain = ctx.createGain(); windGain.gain.value = 0; w.connect(windTone); windTone.connect(windGain); windGain.connect(out)
  pad = [54, 54.4, 81.2].map(f => { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.start(); return o }); const pf = filter('lowpass', 170); padGain = ctx.createGain(); padGain.gain.value = 0; pad.forEach(o => o.connect(pf)); pf.connect(padGain); padGain.connect(out)
}
const filter = (type, f, q = .7) => { const n = ctx.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; return n }
const loop = (rate = 1) => { const s = ctx.createBufferSource(); s.buffer = noise; s.loop = true; s.playbackRate.value = rate; s.start(0, Math.random() * 3); return s }
function puff(dest, at, len, vol, type, f, q = 1, rise = .01) { const s = ctx.createBufferSource(); s.buffer = noise; const g = ctx.createGain(), k = filter(type, f, q); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + rise); g.gain.exponentialRampToValueAtTime(.0008, at + len); s.connect(k); k.connect(g); g.connect(dest); s.start(at, Math.random() * 3, len + .05) }
function tone(dest, f, at, len, vol, type = 'sine') { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, at); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + .008); g.gain.setValueAtTime(vol, at + len - .02); g.gain.linearRampToValueAtTime(0, at + len); o.connect(g); g.connect(dest); o.start(at); o.stop(at + len + .02) }
export async function fetchStrip(who) { if (!ctx || strips[who] !== undefined) return; strips[who] = null; try { const r = await fetch(asset('sound/' + clips[who].file)); strips[who] = await ctx.decodeAudioData(await r.arrayBuffer()) } catch { } }
// clear: the words match the text. Otherwise only the rhythm is let through.
export function clip(who, id, clear = true, vol = 1, delay = 0, dry = false) {
  const at = clips[who]?.at?.[id], buf = strips[who]; if (!ctx || !at || !buf) return 0
  const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buf; g.gain.value = vol * (dry ? .62 : clear ? .85 : 1.9)
  if (clear) s.connect(g); else { const a = filter('lowpass', 520, .4), b = filter('lowpass', 640, .4), c = filter('peaking', 380, 1.2); c.gain.value = 8; s.connect(a); a.connect(b); b.connect(c); c.connect(g); s.playbackRate.value = .96 + Math.random() * .06 }
  g.connect(dry ? out : bus); s.start(now() + delay, at[0], at[1]); return at[1]
}
// Cover a line of text with his voice. Returns how long the line takes.
export function murmur(who, mood, chars) {
  const need = Math.max(1.4, chars / 6.4); if (!ctx) return need
  const all = Object.keys(clips[who]?.at || {}), set = m => all.filter(k => k.startsWith('hum-' + m)), list = set({ laugh: 'calm', cry: 'shiver' }[mood] || mood); let t = .12, last = null
  while (t < need - .5 && list.length) { let id = list[Math.floor(Math.random() * list.length)]; if (id === last) id = list[(list.indexOf(id) + 1) % list.length]; last = id; const d = clip(who, id, false, 1, t); if (!d) break; t += d + .1 }
  talking = now() + Math.max(need, t); return Math.max(need, Math.min(t, need * 1.35))
}
export const speaking = s => { if (ctx) talking = now() + s }
export function key(up) { if (!ctx) return; const t = now(); if (up) { puff(bus, t, .16, .5, 'highpass', 1200); tone(bus, 1250, t + .02, .07, .09) } else { puff(bus, t, .09, .6, 'highpass', 900); tone(bus, 880, t + .01, .05, .06) } }
export function alarm() { if (!ctx) return; const t = now(); tone(out, 660, t, .1, .05, 'square'); tone(out, 660, t + .16, .1, .05, 'square') }
export function pinch() { if (ctx) puff(out, now(), .05, .25, 'bandpass', 2400, 2) }
export function tumble() { if (!ctx) return; const t = now(); for (let i = 0; i < 9; i++) puff(bus, t + i * .11 + Math.random() * .05, .3, .9 - i * .07, 'bandpass', 500 + Math.random() * 900, .8) }
export function tick(sim, tension, live) {
  if (!ctx || ctx.state !== 'running') return; const t = now(), force = sim ? sim.force * sim.gust : .7
  windGain.gain.setTargetAtTime(.16 + force * .15 + tension * .06 + (sim?.roar || 0) * .75, t, .6); windTone.frequency.setTargetAtTime(330 + 190 * force + (sim?.roar || 0) * 420 + 120 * Math.sin(t * .37) + 70 * Math.sin(t * 1.13), t, .4)
  if (t > flapAt) { flapAt = t + 1.4 + Math.random() * 5; for (let i = 0, n = 2 + Math.random() * 4; i < n; i++) puff(out, t + i * (.07 + Math.random() * .05), .12, .1 * force, 'bandpass', 210 + Math.random() * 160, 1.4) }
  const walking = sim?.act.kind === 'walk' && live, open = walking || t < talking
  hissGain.gain.setTargetAtTime(open ? .11 + .05 * Math.sin(t * 5) + (walking ? .05 : 0) : sim?.act.kind === 'out' ? .05 : .012, t, .05)
  padGain.gain.setTargetAtTime(Math.max(0, tension - .15) * .15, t, 1.2); pad[2].frequency.setTargetAtTime(81.2 + tension * 5.4, t, 2)
  if (walking && t > stepAt) { const slow = sim.edge ? 1.15 : .62; stepAt = t + slow * (1 + Math.random() * .25) * (sim.hurt ? 1.25 : 1); puff(bus, t, .17, .5, 'bandpass', 900 + Math.random() * 500, .8); puff(bus, t + .06, .12, .34, 'highpass', 2100) }
  if (open && t > breathAt) { const lack = sim && sim.o2 <= 0, gap = lack ? 1.05 : 1.7 - tension * .5; breathAt = t + gap; puff(bus, t, gap * .42, .16 + tension * .1, 'bandpass', 1250, 1.2, gap * .16); puff(bus, t + gap * .5, gap * .4, .12 + tension * .08, 'bandpass', 760, 1.1, gap * .14) }
  if (tension > .52 && t > beatAt) { const gap = 1.05 - (tension - .5) * .8; beatAt = t + gap; const v = (tension - .45) * .55; tone(out, 52, t, .13, v); tone(out, 46, t + .2, .14, v * .7) }
}
export function wave() { if (!analyser) return null; analyser.getByteTimeDomainData(data); return data }
