// Everything that is true on the mountain. The language model never decides
// what happens here. It only reads senses() and asks for an order().
import { PLACES, STEP, RED, BAND, GATE, CRACKS, CAMP, H, W, place, nearRope, danger, toEdge, slope, height, ground, norm, bearing, dist, along } from './mountain.js'

export const random = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const SIDES = ['正前方', '右前方', '右边', '右后方', '身后', '左后方', '左边', '左前方']
const TURN = { forward: 0, right_front: 45, right: 90, right_back: 135, back: 180, left_back: -135, left: -90, left_front: -45 }
const WIND = { wind_face: 0, wind_back: 180, wind_left: 90, wind_right: -90, wind_left_front: 45, wind_right_front: -45, wind_left_back: 135, wind_right_back: -135 }
const MIRROR = { left: 'right', right: 'left', left_front: 'right_front', right_front: 'left_front', left_back: 'right_back', right_back: 'left_back', wind_left: 'wind_right', wind_right: 'wind_left', wind_left_front: 'wind_right_front', wind_right_front: 'wind_left_front', wind_left_back: 'wind_right_back', wind_right_back: 'wind_left_back' }
export const compass = d => ['北', '东北', '东', '东南', '南', '西南', '西', '西北'][Math.round((((d % 360) + 360) % 360) / 45) % 8]
export const HALT = /停|站住|别动|不要动|别走|不要走|别再走|等等|等一下|回来/
export const BRACE = /趴|蹲|跪|抓|握|抱|稳住|冰镐|贴着|贴住|低头|压低|别松/
export const GUST = 7.5 // real seconds to call out before the wind takes him
const GROUND = { ice: '发蓝的硬冰，冰爪只能扎进去一点', rock: '露出来的岩石，上面有一层薄雪', deep: '很深的软雪，没到膝盖', crust: '被风吹硬的雪壳，踩上去咔咔响', snow: '半软的雪，没到小腿' }
const DROP = { cornice: '雪面突然断了，外面什么都没有，风从下面往上灌', band: '脚下是往下的岩壁，看不到底', crack: '雪面上有一条长长的凹痕，用冰镐一戳是空的，下面很深', iceslope: '坡一下子变得非常陡，全是冰', void: '前面全是乱冰，过不去' }

export class Sim {
  constructor(c, seed = 1) {
    this.c = c; this.rng = random(seed); const r = this.rng
    const from = c.start[Math.floor(r() * c.start.length)], at = place(from.near)
    this.p = { x: at.x + from.dx, y: at.y + from.dy }; this.face = 180 + (r() - .5) * 120
    this.t = 0; this.real = 0; this.temp = c.temp; this.o2 = c.o2; this.low = false; this.clarity = c.clarity
    this.will = c.will; this.calm = c.calm; this.trust = 58; this.battery = c.battery; this.wind = c.wind; this.told = c.wind
    this.act = c.seated ? { kind: 'sit' } : { kind: 'idle' }
    this.seen = new Set([from.near]); this.queue = []; this.radio = []; this.track = [{ t: 0, ...this.p }]; this.marks = []
    this.team = { p: { ...CAMP }, out: false, pin: null, path: [], idle: true }
    this.luck = 1; this.over = null; this.once = {}; this.fix = -1; this.quiet = 0; this.hushed = 0; this.gust = 1; this.drift = 0
    this.closest = { d: 99, kind: null, t: 0 }; this.count = { sent: 0, got: 0, steps: 0 }; this.hearts = 0; this.light = null; this.warm = 0; this.open = false; this.bare = false
    this.limit = c.limit; this.warmed = false; this.bottles = false; this.hurt = false; this.dark = false; this.roar = 0; this.finds = c.finds; this.ghost = false; this.gale = null; this.nextGale = 95 + r() * 30; this.gales = 0; this.loose = null; this.beat = -99
  }
  // ---- time ----
  // pace: typing slows the world, waiting for an answer nearly stops it.
  step(dt, pace = {}) {
    if (this.over) return
    this.real += dt; this.typing = !!pace.typing
    const walking = this.act.kind === 'walk'
    let rate = walking ? 28 : this.act.kind === 'out' ? 14 : pace.waiting ? 1.5 : pace.typing ? 2 : this.p.y > RED && this.team.path.length ? 10 : 4.5
    if (this.dark) rate = 160
    const m = dt * rate / 60; this.t += m
    this.weather(m); if (walking) this.walk(m); this.body(m); this.crew(m)
    if (!this.over && !this.dark) { if (this.gale || this.loose) this.crisis(pace.waiting && !this.gale?.hit && !this.loose ? 0 : dt); else if (!pace.waiting) this.mind(dt) }
    this.roar += ((this.gale ? 1 : 0) - this.roar) * Math.min(1, dt * 1.1)
    const last = this.track[this.track.length - 1]
    if (dist(last, this.p) > 1.5) this.track.push({ t: this.t, x: this.p.x, y: this.p.y })
    if (!this.over && this.t >= this.limit) this.dawn()
  }
  weather(m) {
    let from = this.c.wind
    for (const [at, to] of this.c.veer) {
      const k = clamp((this.t - at) / 6, 0, 1); if (k > 0) this.wind = from + norm(to - from) * k
      if (this.t > at + 3 && !this.once['veer' + at]) { this.once['veer' + at] = 1; this.told = to; this.say('met', compass(to) === compass(from) ? `气象站通报，风向又偏了一点，还是${compass(to)}风，风力加大到${this.t > this.limit * .6 ? '十一' : '十'}级。` : `气象站通报，风向变了，现在是${compass(to)}风，${this.t > this.limit * .6 ? '十一' : '十'}级。`, 'veer') }
      from = to
    }
    if (this.t > this.limit - 40 && !this.once.last) { this.once.last = 1; this.say('met', '气象站通报，风暴中心还有 40 分钟到。到时候所有人必须撤回帐篷。', 'storm') }
    this.gust = clamp(this.gust + (this.rng() - .5) * Math.min(1, m) * .9, .72, 1.25)
  }
  get force() { return .8 + .5 * this.t / this.limit }
  get shelter() { return PLACES.find(p => p.shelter && dist(p, this.p) < 5) || null }
  get sight() { return this.c.sight * this.gust * (this.t > this.limit * .75 ? .85 : 1) }
  get swapped() { return !!this.c.swap && this.clarity < 66 && this.t > this.fix }
  body(m) {
    const walk = this.act.kind === 'walk', sit = this.act.kind === 'sit' || this.act.kind === 'out'
    this.temp -= m * .0165 * this.force * (this.shelter ? .4 : 1) * (walk ? .75 : sit ? 1.35 : 1.05) * (this.bare ? 3.2 : 1)
    if (this.dark) this.temp += m * .0165 * .7
    this.o2 = Math.max(0, this.o2 - m * (this.low ? .5 : 1))
    const goal = 84 - (35.6 - this.temp) * 14 - (this.o2 <= 0 ? 26 : this.low ? 9 : 0)
    this.clarity = clamp(this.clarity + (goal - this.clarity) * Math.min(1, m * .035), 5, 95)
    this.will = clamp(this.will - m * (.3 + (this.o2 <= 0 ? .25 : 0) + (this.temp < 33.6 ? .12 : 0)), 0, 100)
    this.calm = clamp(this.calm + (55 - this.calm) * Math.min(1, m * .012), 0, 100)
    this.drain(m * .05)
    if (this.temp < 30.6) this.end('cold')
  }
  drain(v) { if (this.dark) return; this.battery = Math.max(0, this.battery - v); if (this.battery <= 0 && !this.over) this.goDark() }
  goDark() { this.dark = true; this.queue = []; if (this.act.kind !== 'sit') this.act = { kind: 'sit' }; this.mark('dark'); this.say('sys', '对方的电台没电了。他听不到你了。', 'dark'); this.finalPin = false }
  // ---- moving ----
  heading(dir) {
    const view = this.view()
    if (dir in WIND) return this.wind + WIND[dir]
    if (dir in TURN) return this.face + TURN[dir]
    if (dir === 'downhill') return slope(this.p).down
    if (dir === 'uphill') return slope(this.p).down + 180
    if (dir === 'light' && this.light != null) return this.light
    const thing = view.find(v => v.key === dir); if (thing) return bearing(this.p, thing.at)
    return null
  }
  // What the model asked for. Returns false when it makes no sense here.
  order(o = {}) {
    if (this.over || this.dark) return false
    let kind = String(o.kind || 'none')
    // The model sometimes puts the direction where the action belongs.
    if (kind in TURN || kind in WIND || /^(downhill|uphill|rope_down|rope_up|light|[A-F])$/.test(kind)) { o = { ...o, kind: 'walk', dir: kind }; kind = 'walk' }
    if (kind === 'stand') return this.rise()
    if (kind === 'o2_low') { this.low = true; return true }
    if (kind === 'o2_high') { this.low = false; return true }
    if (kind === 'warm_battery') { if (!this.warmed) { this.warmed = true; this.battery = Math.min(100, this.battery + 9) } return true }
    if (kind === 'try_bottles') {
      if (!this.near('bottles')) return false
      if (!this.bottles) { this.bottles = true; this.o2 += 70; this.call('bottle', '你一个一个试，第四个瓶子还有压力。你换上去了，面罩里又有气了，大约还能用 70 分钟。') } return true
    }
    if (kind === 'undress') { this.bare = true; this.warm = 0; return true }
    if (kind === 'keep') { this.bare = false; this.warm = 0; return true }
    if (kind === 'sit') { if (this.act.kind !== 'sit') this.act = { kind: 'sit' }; return true }
    if (kind === 'stop') { this.halt(); return true }
    if (kind !== 'walk') return false
    if (this.act.kind === 'sit' && !this.rise()) return false
    const flip = d => this.swapped && MIRROR[d] || d
    const dir = flip(String(o.dir || 'forward')), side = o.dir2 ? flip(String(o.dir2)) : null
    const steps = clamp(Math.round(Number(o.steps) || 60), 4, 160)
    if (dir === 'rope_down' || dir === 'rope_up') {
      const n = nearRope(this.p); if (!n || n.d > 6) return false
      const last = n.rope.line.at(-1); if (dir === 'rope_down' && dist(last, this.p) < 3) { this.stopped = '绳子在这里已经到头了，往下没有绳子可抓。'; return false }
      const path = dir === 'rope_down' ? n.rope.line.slice(n.seg) : n.rope.line.slice(0, n.seg).reverse()
      this.act = { kind: 'walk', dir, path: [n.q, ...path], rope: n.rope, left: steps < 45 ? steps * STEP : 999, from: { ...this.p } }
    } else {
      if (this.heading(dir) == null) return false
      this.act = { kind: 'walk', dir, side: side && this.heading(side) != null ? side : null, left: steps * STEP, fixed: dir in WIND || dir.endsWith('hill') ? null : this.heading(dir), from: { ...this.p } }
      const thing = this.view().find(v => v.key === dir); if (thing) { this.act.left = Math.max(0, Math.min(this.act.left, thing.d - 1.2)); if (thing.d > 1.5 && o.steps == null) this.act.left = thing.d - 1.2 }
    }
    if (this.light != null && !this.real2 && dir !== 'light' && steps > 15) { this.light = null; this.itch = null; this.fade = 0 }
    this.edge = null; this.quiet = 0; this.mark('go')
    return true
  }
  // Getting up takes will. A failed try is felt, and makes the next one easier.
  rise() {
    if (this.act.kind !== 'sit') return true
    if (this.will >= 32) { this.act = { kind: 'idle' }; this.mark('stand'); return true }
    this.will += 3; this.stopped = '你刚才说要站起来，撑了一下，腿使不上劲，又坐了回去。你现在还坐着。'; return false
  }
  halt() { if (this.act.kind === 'walk') { const done = this.act.done || 0; this.act = { kind: 'idle' }; return done } return 0 }
  walk(m) {
    const a = this.act; let h
    if (a.path) {
      while (a.path.length && dist(this.p, a.path[0]) < .6) a.path.shift()
      if (!a.path.length) return this.arrive(a.rope.id === 'white' ? 'rope-cut' : 'rope-end')
      if (a.rope.id === 'orange' && !this.once.loose && this.p.y > BAND.top + 2 && this.p.y < BAND.foot && a.dir === 'rope_down') { this.once.loose = 1; this.loose = { left: 9, held: false }; this.shout('rope'); this.mark('loose') }
      if (this.loose) return
      h = bearing(this.p, a.path[0])
    } else {
      h = a.fixed ?? this.heading(a.dir)
      if (a.side) { const g = this.heading(a.side); if (g != null) h += norm(g - h) * .45 }
      this.drift = clamp(this.drift + (this.rng() - .5) * 14 * Math.min(1, m), -1, 1) ; h += this.drift * clamp(96 - this.clarity, 6, 60) * .32
    }
    // Look ahead. The first warning slows him down, the second should stop him.
    let gap = 99, kind = null
    for (let r = 0; r <= 14; r++) { kind = danger(along(this.p, h, r)); if (kind) { gap = r; break } }
    if (a.path && a.rope.id !== 'white') gap = 99
    const uphill = Math.cos((slope(this.p).down - h) * Math.PI / 180) < -.4
    let speed = 7.4 * (uphill ? .42 : 1) * (this.hurt ? .72 : 1) * (this.o2 <= 0 ? .7 : 1) * clamp(this.clarity / 70, .55, 1.05)
    if (gap < 14) {
      speed *= .3
      if (this.edge !== kind) { this.edge = kind; this.brave = false; if (this.real - (this.alarmed ?? -99) > 12) { this.alarmed = this.real; this.shout('uneasy', kind) } }
      if (gap <= 5 && !this.brave) {
        if (this.rng() < clamp((this.clarity - 22) / 45, .1, .97)) { this.act = { kind: 'idle' }; this.face = h; this.near2(gap, kind); this.calm -= 12; this.trust -= 7; this.mark('edge', kind); return this.call('edge', `你刚走几步就停住了，前面${Math.max(1, Math.round(gap / STEP))}步的地方，${DROP[kind]}。你吓了一跳。`, true) }
        this.brave = true
      }
    }
    const go = Math.min(speed * m, a.left); this.p = along(this.p, h, go); this.face = (h + 360) % 360; a.left -= go; a.done = (a.done || 0) + go; this.count.steps += go / STEP
    this.p.x = clamp(this.p.x, 8, W - 8); this.p.y = clamp(this.p.y, 8, H - 4)
    const near = toEdge(this.p, 9); if (near.kind) this.near2(near.d, near.kind)
    const hit = danger(this.p); if (hit && !(a.path && a.rope.id !== 'white')) return this.fall(hit)
    if (ground(this.p) === 'ice' && !(a.path) && this.rng() < go * .006) return this.fall('ice')
    if (dist(this.p, CAMP) < 14) return this.end('camp')
    const fresh = this.view().find(v => v.id && !this.seen.has(v.id))
    if (fresh && a.done > 1.5) { this.seen.add(fresh.id); this.act = { kind: 'idle' }; return this.call('seen', `你走了大约 ${this.paces(a.done)} 步，看见了新东西，停了下来。新看见的是 ${fresh.key}。${a.done > 8 ? this.climb(a.from) : ''}`) }
    // Stepping over a half buried rope stops him too.
    const cord = !a.path && nearRope(this.p)
    if (cord && cord.d < 2.6 && a.done > 3 && !this.seen.has('rope-' + cord.rope.id)) { this.seen.add('rope-' + cord.rope.id); this.act = { kind: 'idle' }; return this.call('seen', `你走了大约 ${this.paces(a.done)} 步，冰爪勾到一根半埋在雪里的绳子，停了下来。绳子就在脚边。`) }
    if (a.left <= .05) this.arrive()
  }
  paces(v) { const n = v / STEP; return n < 15 ? Math.round(n) : Math.round(n / 5) * 5 }
  climb(from) { const v = height(this.p.x, this.p.y) - height(from.x, from.y), k = v / Math.max(1, dist(from, this.p)); return k > .2 ? '这一路是往上爬的。' : k < -.3 ? '这一路是往下走的。' : '这一路差不多是横着走的。' }
  near2(d, kind) { if (d < this.closest.d) this.closest = { d, kind, t: this.t, x: this.p.x, y: this.p.y } }
  arrive(why) {
    const a = this.act, n = this.paces(a.done || 0); this.act = { kind: 'idle' }
    if (why === 'rope-cut') { this.near2(2, 'band'); return this.call('edge', '你跟着绳子往下，手里突然一轻，绳子断在这里，断口是散的。前面是往下的岩壁，看不到底。', true) }
    if (why === 'rope-end') return this.call('arrive', '绳子到头了，末端打了一个结，系在一根雪锥上。岩壁已经在你身后上方，脚下又是雪坡了。')
    if (!this.view().length && n > 25) this.trust = clamp(this.trust - 2.5, 0, 100)
    const up = this.climb(a.from); this.call('arrive', `你走了大约 ${n} 步，停了下来。${n > 12 ? up : ''}`)
  }
  fall(kind) {
    this.mark('fall', kind); this.near2(0, kind)
    if (this.luck > 0) {
      this.luck--; this.hurt = true; this.act = { kind: 'idle' }; this.will -= 14; this.calm -= 34; this.trust -= 16; this.temp -= .35
      for (let r = 1; r < 12; r++) { const q = along(this.p, this.face + 180, r); if (!danger(q) && toEdge(q, 4).d >= 3) { this.p = q; break } }
      this.shout('slip', kind)
      return this.call('slip', kind === 'crack' ? '脚下的雪突然塌了，你半个身子掉了进去，用胳膊撑住才爬出来，现在趴在雪上，膝盖很疼。' : kind === 'ice' ? '你滑倒了，往下滑了一段，用冰镐刹住了，肩膀撞得很疼。' : '脚下的雪断了，你整个人往下一坠，冰镐挂住了，你刚爬回来，趴着不敢动。', true)
    }
    this.end('fall')
  }
  // ---- moments with only seconds to answer ----
  // A gust is heard before it lands. Braced, he stays. Otherwise it carries him
  // downwind, which also spoils the duty officer's idea of where he is.
  crisis(dt) {
    const g = this.gale, l = this.loose
    if (g) {
      g.left -= dt
      if (!g.hit) { if (g.left > 0) return; g.hit = true; g.left = GUST; if (this.act.kind === 'walk') { g.walked = this.paces(this.act.done || 0); this.act = { kind: 'idle' } } this.shout('gust'); return }
      if (g.braced ? g.left > GUST - 3 && g.left > 0 : g.left > 0) return
      this.gale = null; this.beat = this.real; const pre = g.walked ? `你走了大约 ${g.walked} 步，大风来了。` : '大风来了。'
      if (g.braced) { this.will = Math.min(100, this.will + 2); this.trust = Math.min(100, this.trust + 4); this.mark('held'); this.stopped = pre + '你听电台里的话趴了下来，用冰镐扎住，风从背上过去了。你没有动地方，已经告诉对方你没事。'; return this.shout('held') }
      const down = this.wind + 180, want = 9 + this.rng() * 6; let r = 0, hit = null; while (r < want) { hit = danger(along(this.p, down, r + 1)); if (hit) break; r++ }
      const from = { ...this.p }; if (hit) r = Math.max(0, r - 2); this.p = along(this.p, down, r); this.face = down; this.temp -= .12; this.calm -= 16; this.trust -= 8; this.mark('blown'); this.shout('slip', 'ice')
      if (hit) this.near2(2, hit)
      return this.call('blown', pre + `你没站住，被风推倒了，滑了大约 ${Math.max(6, this.paces(dist(from, this.p)))} 步才停下来。你不知道自己滑到哪儿了，周围和刚才不一样。${hit ? `你停在边上，再过去一点${DROP[hit]}。` : ''}`, true)
    }
    if (l) {
      l.left -= dt; if (!l.held && l.left > 0) return
      this.loose = null; this.beat = this.real
      if (l.held) { this.trust = Math.min(100, this.trust + 5); this.mark('held'); this.stopped = '绳子松了一下，你贴住岩壁，把冰镐和冰爪都扎稳了，绳子又往下掉了一点，然后不动了。你接着顺绳子往下走。'; return this.shout('held') }
      this.act = { kind: 'idle' }; const q = { x: GATE - 1, y: BAND.foot + 6 }; this.p = q
      if (this.luck > 0) { this.luck--; this.hurt = true; this.will -= 12; this.calm -= 30; this.temp -= .2; this.mark('fall', 'band'); this.shout('slip', 'band'); return this.call('slip', '上面的雪锥拔出来了，你跟着绳子一起掉了下去，摔在下面的雪里。膝盖很疼，还能动。绳子也掉下来了。', true) }
      this.end('fall')
    }
  }
  // Two aerials at camp take a bearing on his transmission. Rough, and it costs battery.
  locate() {
    if (this.over || this.dark || this.act.kind === 'out' || this.finds <= 0) return null
    this.finds--; this.drain(3); const a = this.rng() * 360, q = along(this.p, a, 3 + this.rng() * 6); return { x: q.x, y: q.y, r: 15 }
  }
  brace(text) {
    const m = this.gale?.hit ? this.gale : this.loose; if (!m || !BRACE.test(text)) return false
    if (m === this.gale) m.braced = true; else m.held = true
    return true
  }
  // ---- what goes on in his head ----
  mind(dt) {
    const a = this.act, idle = a.kind === 'idle' || a.kind === 'sit'
    if (this.queue.length) return
    if (a.kind === 'out') { this.lost = (this.lost || 0) + dt; if (this.lost > 75) this.end('silent'); return }
    this.quiet += dt; this.hushed += dt
    // Storm gusts come at any time on the open ridge, walking or not.
    this.nextGale -= dt
    if (this.nextGale <= 0 && this.act.kind !== 'sit' && !this.act.path && this.light == null && this.warm <= 0 && !this.shelter && this.real - this.beat > 22) { this.nextGale = 105 + this.rng() * 55; this.gales++; this.gale = { left: 3.2, hit: false }; return }
    const once = (k, test, f) => { if (!this.once[k] && test) { this.once[k] = 1; f(); return true } }
    if (idle && a.kind === 'sit' && (this.will < 12 || this.clarity < 24 || this.temp < 31.5)) { this.act = { kind: 'out' }; this.lost = 0; this.mark('out'); return this.say('sys', '没有回应。', 'out') }
    if (!idle) return
    if (this.hushed > 7 && this.real - this.beat > 14) {
      if (once('ask1', this.count.sent >= 3 && this.real > 70, () => this.call('ask', '现在没有急事。你想知道电台那头是个什么样的人，问对方一个具体的小问题，最好和对方说过的话有关。不要问路，不要问救援队。'))) return
      if (once('ask2', this.once.ask1 && this.p.y > 225, () => this.call('ask', '你想起对方前面说过的一句话。把那句话提出来，说说你是怎么想的。只能提对方真的说过的。'))) return
    }
    if (once('gas', this.o2 < 20 && this.o2 > 0, () => this.call('gas', '你低头看了一眼氧气表，指针进了红区，大概还能用不到 20 分钟。'))) return
    if (once('gas0', this.o2 <= 0, () => this.call('gas0', '面罩里没有气了。你吸了几下，什么都没有。'))) return
    // One big moment at a time, with some quiet in between.
    if (this.real - this.beat < 24) return this.idleMind(dt)
    const seen = once; const spaced = (...a) => { if (seen(...a)) { this.beat = this.real; return true } }
    if (this.hushed > 5 && spaced('light', this.p.y > 212 && this.team.out && dist(this.team.p, this.p) > 62, () => this.mirage())) return
    if (this.hushed > 5 && spaced('warm', this.p.y > 285 || this.t > this.limit * .5, () => { this.warm = 45; this.call('warm', '你突然不觉得冷了，身上发热，很舒服。你想把羽绒服的拉链拉开，凉快一下。') })) return
    if (this.hushed > 6 && spaced('other', this.t > this.limit * .14 && this.p.y > 140, () => { this.mark('other'); this.ghost = true; this.call('other', '你感觉有个人一直跟在你右后方，不说话，也不走近。你回头看，又没看清。你觉得很奇怪，要告诉电台那头。') })) return
    this.idleMind(dt)
  }
  idleMind(dt) {
    const a = this.act
    if (this.fade > 0 && (this.fade -= dt) <= 0 && !this.real2) { this.light = null; this.stopped = '你再看的时候，那盏黄色的灯已经不见了，那边什么都没有。你知道自己刚才看错了。' }
    if (this.warm > 0) { this.warm -= dt; if (this.warm <= 0) { this.bare = true; this.shout('undress') } }
    if (a.kind === 'idle' && this.will < 27) { this.act = { kind: 'sit' }; this.mark('sit'); if (!this.once.sat) { this.once.sat = 1; this.stopped = '你走不动了，靠着雪坐了下来。坐下以后舒服多了，你只想歇一会儿。'; return this.shout('sit') } return this.call('sit', '你走不动了，靠着雪坐了下来。坐下以后舒服多了，你只想歇一会儿。') }
    if (this.itch != null && a.kind === 'idle') { if (!this.typing) this.itch -= dt; if (this.itch <= 0) { this.itch = null; if (this.light != null) { this.order({ kind: 'walk', dir: 'light', steps: 150 }); this.shout('go-light') } } }
    if (this.c.rash && a.kind === 'idle' && this.quiet > 38 && this.trust < 80) { this.quiet = 0; this.order({ kind: 'walk', dir: 'downhill', steps: 50 }); return this.shout('rash') }
    if (this.quiet > 46) { this.quiet = 0; this.will -= 5; this.calm -= 6; this.count.silence = (this.count.silence || 0) + 1; if (this.count.silence < 5) this.call('silence', '电台里很久没有声音了。你不确定对方还在不在。') }
  }
  // A lamp that is not there, always towards something that would hurt him.
  mirage() {
    let best = null
    for (let a = 0; a < 360; a += 10) for (let r = 12; r < 80; r += 2) if (['crack', 'cornice', 'band'].includes(danger(along(this.p, a, r)))) { const off = Math.abs(norm(a - bearing(this.p, this.team.p))); const v = r - off * .3; if (off > 50 && (!best || v < best.v)) best = { a, r, v }; break }
    if (!best) { this.once.light = 0; this.hushed = 0; return }
    this.light = best.a; this.itch = this.c.hard > 1 ? 30 : 50; this.mark('light')
    this.call('light', `你看见灯了，黄色的，在你的${this.side(best.a)}，不远。你确定那是救援队，你很激动，想马上过去。`)
  }
  // ---- rescue team ----
  // The way on foot to a place, over the snow bridges.
  way(q) {
    const zone = v => v.y > crackY(1, v.x) ? 0 : v.y > crackY(0, v.x) ? 1 : 2
    const path = [], a = zone(this.team.p), b = zone(q), gate = i => i === 1 ? [{ x: 268, y: crackY(1, 268) + 8 }, { x: 268, y: crackY(1, 268) - 8 }] : [{ x: 176, y: crackY(0, 176) + 8 }, { x: 176, y: crackY(0, 176) - 8 }]
    if (a < b) for (let z = a; z < b; z++) path.push(...gate(z === 0 ? 1 : 0)); else for (let z = a; z > b; z--) path.push(...gate(z === 1 ? 1 : 0).reverse())
    return [...path, q]
  }
  pin(p) {
    const q = { x: clamp(p.x, 40, W - 26), y: clamp(p.y, RED + 3, H - 22) }
    this.team.pin = q; this.team.said = null; this.team.hunt = false; this.team.path = this.way(q); this.finalPin = true
    if (this.team.out && !this.dark) this.say('gama', ['收到，往你标的位置走。', '收到，改方向了。'][this.rng() * 2 | 0], 'pin')
    return q
  }
  get pace() { return 10 / Math.max(.8, this.force * .9) }
  // Minutes on the mountain until the team stands on the pin.
  get eta() { const T = this.team; let d = 0, p = T.p; for (const q of T.path) { d += dist(p, q); p = q } return d / this.pace }
  crew(m) {
    const T = this.team
    if (!T.out && this.t >= this.c.team) { T.out = true; this.say('gama', T.pin ? '嘎玛收到。我们三个人出帐篷了，往你标的位置走。' : '嘎玛收到。我们三个人准备好了。他在哪儿？在地图上给我标个位置。', T.pin ? 'out' : 'out-ask') }
    if (this.dark && !this.finalPin) { this.t -= m; return }
    if (!T.out) return
    if (!T.pin && this.t > this.c.team + 25 && !this.once.ask) { this.once.ask = 1; this.say('gama', '嘎玛呼叫。没有位置我们没法出发，先给我一个大概的也行。', 'ask') }
    const near = T.pin ? dist(T.p, T.pin) : 999, tell = (k, ok, t) => { if (ok && !this.once[k] && this.real - (this.told2 || 0) > 25) { this.once[k] = 1; this.told2 = this.real; this.say('gama', t, k) } }
    tell('call1', this.act.kind === 'sit', '嘎玛呼叫。别让他睡着，跟他说话，一直说。')
    tell('call0', T.p.y < crackY(1, T.p.x) - 4, '嘎玛呼叫。我们过冰裂缝了，风很大，还在往上走。')
    tell('call2', T.pin && near < 34 && this.p.y > RED - 20 && dist(T.p, this.p) < 80, '我们离你标的位置不远了。让他把头灯朝下坡照。')
    const reach = this.dark ? 20 : this.lit > this.t ? 24 : 13
    let left = this.pace * m * (T.hunt ? .6 : 1)
    while (left > 0 && T.path.length) {
      const to = T.path[0], d = dist(T.p, to), go = Math.min(d, left), h = bearing(T.p, to)
      T.p = along(T.p, h, go); left -= go; if (d - go < .3) T.path.shift()
      if (dist(T.p, this.p) < reach) return this.end('found')
    }
    if (dist(T.p, this.p) < reach) return this.end('found')
    // Standing at the mark, they hear him shout and go and look.
    if (!T.path.length && T.pin && !this.dark && this.p.y > RED && this.act.kind !== 'out' && dist(T.p, this.p) < (this.lit > this.t ? 90 : 60)) {
      if (!T.hunt) { T.hunt = true; T.said = T.pin; this.say('gama', `到你标的位置了，没看到人。刚才好像听到${compass(bearing(T.p, this.p))}边有声音，说不准。`, 'close') }
      T.path = this.way({ x: this.p.x, y: this.p.y }); return
    }
    if (!T.path.length && T.pin && T.said !== T.pin) {
      T.said = T.pin; const d = dist(T.p, this.p)
      if (this.dark) return this.end('lost')
      const wide = this.p.y < RED - 6
      this.say('gama', d < 55 ? `到你标的位置了，没看到人。刚才好像听到${compass(bearing(T.p, this.p))}边有声音，说不准。` : wide ? '到了，这是我们能上到的最高的地方。再往上风太大，得让他自己下来。' : '到你标的位置了，周围都找了，没有人。你再确认一下位置。', d < 55 ? 'close' : wide ? 'top' : 'none')
    }
  }
  flash() {
    if (this.over || !this.team.out || this.t < (this.flashed ?? -9) + 2) return false
    this.flashed = this.t; const d = dist(this.team.p, this.p), a = bearing(this.p, this.team.p)
    this.say('gama', '收到，头灯闪三下。一，二，三。', 'flash')
    if (this.act.kind === 'out') return true
    if (d < 62) { this.light = a; this.real2 = true; this.itch = null; this.call('flash', `你看见${this.side(a)}有灯，闪了三下，停了一会儿又没了。大概有 ${this.paces(d)} 步远。`) }
    else if (this.light != null && !this.real2) { this.itch = null; this.call('noflash', '你一直盯着你看见的那盏灯，它没有闪。它一直就那么亮着。你开始怀疑是自己看错了，问对方那是不是真的。'); this.fade = 30 }
    else this.call('noflash', '你往四周都看了，没有看到闪光。')
    return true
  }
  // ---- senses ----
  side(deg) { let i = ((Math.round(norm(deg - this.face) / 45) % 8) + 8) % 8; if (this.swapped) i = (8 - i) % 8; return SIDES[i] }
  view() {
    const s = this.sight, out = []
    for (const p of PLACES) { const d = dist(p, this.p); if (d < s * p.size) out.push({ id: p.id, at: p, d, glance: p.glance, detail: p.detail }) }
    out.sort((a, b) => a.d - b.d); out.forEach((v, i) => { v.key = 'ABCDEF'[i] || 'F' })
    return out
  }
  near(id) { return dist(place(id), this.p) < 9 }
  senses() {
    const sl = slope(this.p), rope = nearRope(this.p), edge = toEdge(this.p, 11), lines = []
    lines.push(`脚下：${GROUND[ground(this.p)]}。坡往你的${this.side(sl.down)}低下去，${sl.deg > 38 ? '很陡' : sl.deg > 28 ? '比较陡' : '不算陡'}。`)
    lines.push(`风：从你的${this.side(this.wind)}吹过来${this.shelter ? '，不过你现在躲在背风的地方，风小了很多' : this.gust > 1.05 ? '，刚刚弱了一点' : '，很大，站不太稳'}。`)
    const v = this.view()
    if (v.length) for (const o of v) lines.push(`看得见 ${o.key}：${o.glance}。在你的${this.side(bearing(this.p, o.at))}，${this.paces(o.d) < 3 ? '就在手边' : `大约 ${this.paces(o.d)} 步`}。（凑近看或者用手摸才知道：${o.detail}）`)
    else lines.push('看得见：什么都没有，四周全是白的。')
    if (rope && rope.d < 4.5) { const end = dist(rope.rope.line.at(-1), this.p) < 3; lines.push(`脚边有${rope.rope.glance}，${end ? '绳子到这里就到头了' : '还在继续往下延伸'}。（用手摸或者照一下才知道：${rope.rope.detail}）`) }
    // From below, the rock band is a wall behind him, not a drop.
    if (edge.kind === 'band' && this.p.y >= BAND.foot - 1) lines.push(`旁边：你的${this.side(edge.dir)}是一面往上的岩壁，你已经在它下面了。那边不危险，只是爬不上去。`)
    else if (edge.kind) lines.push(`危险：你的${this.side(edge.dir)}大约 ${Math.max(1, Math.round(edge.d / STEP))} 步，${DROP[edge.kind]}。`)
    if (this.light != null) lines.push(this.real2 ? `灯：刚才闪过的灯在你的${this.side(this.light)}。` : `灯：你看得见一盏黄色的灯，在你的${this.side(this.light)}。这件事你已经告诉对方了，对方没有问灯，你就不要再提。`)
    return lines
  }
  feels() {
    const T = this.temp, C = this.clarity, w = this.will, out = []
    out.push(T > 35 ? '很冷，在发抖' : T > 34.2 ? '抖得很厉害，牙齿打颤，说话会断' : T > 33.2 ? '已经不怎么抖了，手脚不听使唤，反应慢' : '几乎感觉不到冷了，很困，说话含糊')
    out.push(this.o2 > 20 ? `氧气表还有大约 ${Math.round(this.o2 / 5) * 5} 分钟（对方让你看表你才报数）` : this.o2 > 0 ? '氧气快没了，表针在红区' : '没有氧气了，每说几个字都要喘')
    out.push(C > 70 ? '脑子还算清楚' : C > 52 ? '脑子有点慢，偶尔忘词' : C > 36 ? '脑子很糊，会重复刚说过的话，会说错词' : '几乎想不清楚事情，只能说几个字')
    out.push(w > 60 ? '想活着下去，愿意配合' : w > 38 ? '很累，靠对方撑着' : w > 24 ? '快撑不住了，总想坐下' : '不想动了')
    out.push(this.calm > 60 ? '情绪平稳' : this.calm > 32 ? '有点慌' : '非常害怕')
    out.push(this.trust > 72 ? '很相信电台那头的人' : this.trust > 40 ? '基本相信电台那头的人' : '开始怀疑电台那头的人，会质问，不一定照做')
    if (this.hurt) out.push('刚才摔过，走路很疼')
    if (this.bare) out.push('羽绒服拉链是敞开的')
    return out
  }
  get doing() { const k = this.act.kind; return k === 'walk' ? '正在走' : k === 'sit' ? '坐在雪里' : k === 'out' ? '没有反应' : '站着没动' }
  // ---- radio bookkeeping ----
  // Runs before the model sees the message, so a shouted stop works at once.
  hear(text) {
    this.quiet = 0; this.hushed = 0; this.count.sent++; this.count.silence = 0; this.drain(.12); this.itch = this.itch != null ? Math.max(this.itch, 14) : null
    if (/手表|戴表|表带那/.test(text)) this.fix = this.t + 14
    this.ghost = false
    // Told in time to keep the jacket shut, he does, whatever he says about it.
    if ((this.warm > 0 || this.bare) && /别脱|不能脱|不要脱|不许脱|别拉开|别解|拉链拉|拉好|拉上|拉起来|穿好|穿上|裹紧/.test(text)) { this.warm = 0; this.bare = false; this.stopped = '你听了对方的话，把拉链拉到了顶。' }
    if (this.fade > 0 && /不是|假|别过去|没闪|没有闪|看错|错觉/.test(text)) this.fade = .1
    if (/头灯|照|敲|喊一声|大声喊|吹哨|晃/.test(text) && this.p.y > RED - 20) this.lit = this.t + 25
    const was = this.act.kind; if (this.brace(text)) return 'brace'
    if (was === 'walk' && HALT.test(text)) { if (this.loose) return 'ok'; const n = this.halt(); this.stopped = `你正在走，听到对方喊你停，你立刻站住了。刚才走了大约 ${this.paces(n)} 步。`; return 'halt' }
    if (was === 'out') {
      const name = text.includes(this.c.call) || text.includes(this.c.name.slice(-1))
      this.rouse = (this.rouse || 0) + (name ? 34 : 20) + this.rng() * 22
      if (this.rouse > 80) { this.act = { kind: 'sit' }; this.rouse = 0; this.will = Math.max(this.will, 24); this.clarity = Math.max(this.clarity, 34); this.once.woke = (this.once.woke || 0) + 1; this.mark('woke'); this.shout('woke'); this.stopped = '你刚才睡着了，被电台里的喊声叫醒，不知道过了多久。'; return 'woke' }
      return 'none'
    }
    return 'ok'
  }
  // How the exchange changed him, as judged by the model and limited here.
  moved(heart = 0, calm = 0) {
    heart = clamp(Number(heart) || 0, -10, 12); calm = clamp(Number(calm) || 0, -10, 12)
    if (Math.abs(heart) <= 2) heart = 0
    // Small talk keeps him company but does not carry him down.
    if (heart > 0) { heart = Math.max(0, heart - 2) * 1.5 * Math.max(.4, 1 - this.hearts * .05); if (heart > 3) this.hearts++ }
    this.will = clamp(this.will + heart, 0, 100); this.calm = clamp(this.calm + calm * .8, 0, 100); this.trust = clamp(this.trust + clamp(heart * .5, -3, 5), 0, 100)
  }
  spoke(text) { this.count.got++; this.hushed = 0; this.quiet = 0; this.drain(.34 + text.length * .0105) }
  call(kind, text, urgent = false) { if (!this.over && !this.dark) this.queue.push({ kind, text, urgent, t: this.t }) }
  shout(kind, extra) { if (!this.dark) this.radio.push({ from: 'him', kind, extra, t: this.t }) }
  say(from, text, kind) { this.radio.push({ from, text, kind, t: this.t }) }
  mark(kind, extra) { this.marks.push({ kind, extra, t: this.t, x: this.p.x, y: this.p.y }) }
  dawn() {
    if (!this.dark && this.shelter && this.temp > 33.3 && this.will > 42 && !this.bare) return this.end('dawn')
    this.end('time')
  }
  end(kind) {
    if (this.over) return
    const good = ['found', 'camp', 'dawn'].includes(kind)
    this.track.push({ t: this.t, x: this.p.x, y: this.p.y }); this.queue = []; this.mark('end', kind)
    this.over = { kind, good, t: this.t, p: { ...this.p }, sent: this.count.sent, got: this.count.got, closest: this.closest, score: good ? Math.max(100, Math.round(1000 + (this.limit - this.t) * 6 + this.battery * 5 + this.will * 3 - this.count.sent * 6 - (this.hurt ? 180 : 0) + this.c.hard * 150)) : 0 }
  }
}
const crackY = (i, x) => CRACKS[i].at(x)
