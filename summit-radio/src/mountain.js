// The mountain. x runs east, y runs south (down the map), both in metres.
// One of the climber's steps is half a metre.
export const W = 480, H = 640, STEP = 0.5
export const RED = 392 // the rescue team cannot climb above this line in the storm
export const rad = a => a * Math.PI / 180
export const norm = a => ((a % 360) + 540) % 360 - 180
export const bearing = (a, b) => (Math.atan2(b.x - a.x, a.y - b.y) * 180 / Math.PI + 360) % 360
export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
export const along = (p, deg, m) => ({ x: p.x + Math.sin(rad(deg)) * m, y: p.y - Math.cos(rad(deg)) * m })

export const spine = y => 262 + 30 * Math.sin((y - 30) / 88)
// Snow overhangs the east side of the ridge. Past this distance there is only air.
export const cornice = y => 21 + 4 * Math.sin(y / 23) + 2 * Math.sin(y / 9)
export const BAND = { top: 338, foot: 350, gate: 6 }
export const GATE = Math.round(spine(BAND.top) - 30)
export const crack1 = x => 446 + 13 * Math.sin(x / 40)
export const crack2 = x => 532 + 11 * Math.sin(x / 35 + 1)
export const CRACKS = [
  { at: crack1, from: 86, to: 404, bridge: 176, half: 2.6 },
  { at: crack2, from: 62, to: 336, bridge: 268, half: 2.4 }
]
export const CAMP = { x: 214, y: 610 }

const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t) }
export function height(x, y) {
  const d = x - spine(Math.min(y, 360)), upper = 1 - smooth(330, 372, y)
  const west = d < 0 ? 0.36 * -d + 0.55 * Math.max(0, -d - 44) : 0
  const east = d > 0 ? Math.min(170, 0.16 * d + 2.4 * Math.max(0, d - cornice(y))) : 0
  return 7968 - 0.6 * y + 3.2 * Math.sin(x / 37 + y / 51) + 1.6 * Math.sin(x / 17 - y / 23)
    - upper * (west + east) - 9 * smooth(BAND.top - 1, BAND.foot, y)
}
export function slope(p) {
  const e = 4, gx = (height(p.x + e, p.y) - height(p.x - e, p.y)) / (2 * e), gy = (height(p.x, p.y + e) - height(p.x, p.y - e)) / (2 * e)
  return { deg: Math.atan(Math.hypot(gx, gy)) * 180 / Math.PI, down: (Math.atan2(-gx, gy) * 180 / Math.PI + 360) % 360 }
}
export const altitude = p => Math.round(height(p.x, p.y))
export function ground(p) {
  const d = p.x - spine(p.y)
  if (p.y < BAND.foot && d < -46 && p.y > 96) return 'ice'
  if (p.y > BAND.top - 14 && p.y < BAND.foot + 6) return 'rock'
  if (p.y > BAND.foot) return 'deep'
  return Math.abs(d) < 9 ? 'crust' : 'snow'
}

// glance is what he notices at first. detail needs a closer look or a touch.
// note is what the duty officer reads on the map.
const s = spine
export const PLACES = [
  { id: 'cairn-flag', name: '经幡石堆', icon: 'cairn', x: s(74) - 7, y: 74, size: 1.2, glance: '一堆垒起来的石头，大概到腰那么高', detail: '石头缝里压着几条冻硬的布条，应该是经幡', note: '压着经幡' },
  { id: 'cairn-low', name: '矮石堆', icon: 'cairn', x: s(136) - 15, y: 136, size: 1.1, glance: '一堆垒起来的石头，大概到膝盖', detail: '石堆顶上插着半截断掉的竹竿，没有布条', note: '顶上有半截竹竿' },
  { id: 'prow', name: '船头石', icon: 'rock', x: s(108) - 34, y: 110, size: 1.8, glance: '一块很大的石头，往外斜着伸出来', detail: '石头底下有一块凹进去的地方，蹲进去风小很多', note: '底下能避风', shelter: true },
  { id: 'bottles', name: '氧气瓶堆', icon: 'tank', x: s(176) - 24, y: 178, size: 1.2, glance: '雪里露出几个金属的东西，圆的', detail: '是五六个旧氧气瓶，有橘色的，有银色的', note: '旧瓶子，不确定有没有剩的', bottles: true },
  { id: 'twins', name: '双石', icon: 'twins', x: s(214) - 10, y: 214, size: 1.6, glance: '两块立着的石头，中间有一条缝', detail: '两块石头差不多一样高，中间刚好能过一个人', note: '两块石头，中间能过人', shelter: true },
  { id: 'tent-old', name: '破帐篷', icon: 'tent', x: s(262) - 38, y: 262, size: 1.5, glance: '一团黄色的布在风里抖', detail: '是一顶塌掉的旧帐篷，黄色的，杆子断了', note: '黄色，去年留下的', shelter: true },
  { id: 'anchor', name: '橙绳锚点', icon: 'anchor', x: GATE + 1, y: 300, size: 1.1, glance: '石头上钉着一个铁环，上面有好几把锁', detail: '铁环上挂着一根橙色的绳子，还很新', note: '橙绳从这里开始' },
  { id: 'stake', name: '旧雪锥', icon: 'anchor', x: s(312) + 5, y: 310, size: 1.1, glance: '雪里斜插着一根金属杆，上面有绳子', detail: '绳子是白色的，外皮已经磨毛了', note: '白绳从这里开始，下半截断了' },
  { id: 'crate', name: '蓝桶', icon: 'crate', x: 246, y: 398, size: 1.2, glance: '一个塑料桶，半埋在雪里', detail: '蓝色的桶，盖子上用胶带缠了一圈', note: '蓝色物资桶' },
  { id: 'crate-red', name: '红桶', icon: 'crate', x: 138, y: 404, size: 1.2, glance: '一个塑料桶，半埋在雪里', detail: '红色的桶，盖子没了，里面全是雪', note: '红色物资桶' },
  { id: 'bridge-1', name: '一号雪桥', icon: 'bridge', x: 176, y: crack1(176) - 7, size: 1.3, glance: '两根旗杆插在一起，隔了一步宽', detail: '两面都是绿色的旗，中间的雪踩得很实', note: '两面绿旗，中间可以走' },
  { id: 'ladder', name: '断梯子', icon: 'ladder', x: 318, y: crack1(318) - 6, size: 1.2, glance: '一截铝梯翘在雪外面', detail: '梯子从中间断了，另一头不见了', note: '断了，不能走' },
  { id: 'fin', name: '冰墙', icon: 'rock', x: 322, y: 492, size: 1.8, glance: '一道竖起来的冰，像一堵墙，比人高', detail: '冰墙后面基本没有风', note: '比人高，能避风', shelter: true },
  { id: 'bridge-2', name: '二号雪桥', icon: 'bridge', x: 268, y: crack2(268) - 7, size: 1.3, glance: '两根旗杆插在一起，隔了一步宽', detail: '一面绿旗，另一根杆子是光的', note: '一面绿旗，一根光杆' }
]
// Route wands. A number that wore off says so on the map too.
const wand = (n, x, y, worn) => ({ id: 'wand-' + n, name: n + ' 号旗', icon: 'wand', n, x, y, worn, size: 1, glance: '一根竹竿，上面有一面小红旗', detail: worn ? '旗子上的号码磨没了，看不出来' : `旗子上用黑笔写着 ${n}`, note: worn ? '号码磨没了' : '' })
PLACES.push(
  wand(1, s(48) - 5, 48), wand(2, s(100) - 4, 100, true), wand(3, s(158) - 6, 158), wand(4, s(196) - 16, 196, true),
  wand(5, s(240) - 14, 240), wand(6, s(284) - 24, 284), wand(7, GATE - 2, 368, true), wand(8, 212, 410), wand(9, 188, 484), wand(10, 238, 508, true), wand(11, 250, 566)
)
export const place = id => PLACES.find(p => p.id === id)
export const ROPES = [
  { id: 'orange', name: '橙绳', color: '#e8752a', glance: '一根绳子，半埋在雪里', detail: '橙色的绳子，摸上去还很结实', good: true, note: '今年新铺的，可以用', line: [{ x: GATE + 1, y: 300 }, { x: GATE, y: 322 }, { x: GATE, y: 338 }, { x: GATE, y: 352 }, { x: GATE - 2, y: 366 }] },
  { id: 'white', name: '白绳', color: '#d9d4c6', glance: '一根绳子，半埋在雪里', detail: '白色的绳子，外皮磨毛了，一扯就掉渣', good: false, note: '旧绳，下半截断了', line: [{ x: s(312) + 5, y: 310 }, { x: s(326) + 6, y: 326 }, { x: s(338) + 6, y: 338 }] },
  { id: 'blue', name: '蓝绳', color: '#4d86c4', glance: '一根绳子，半埋在雪里', detail: '蓝色的绳子，绷得很紧', good: false, note: '旧横切线，往西通到冰坡，没有接到下面', line: [{ x: s(226) - 16, y: 226 }, { x: s(244) - 44, y: 246 }, { x: s(268) - 74, y: 268 }] }
]
export function nearRope(p) {
  let best = null
  for (const r of ROPES) for (let i = 1; i < r.line.length; i++) {
    const a = r.line[i - 1], b = r.line[i], L = dist(a, b), t = Math.min(1, Math.max(0, ((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / L / L))
    const q = { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }, d = dist(p, q)
    if (!best || d < best.d) best = { rope: r, d, q, seg: i }
  }
  return best
}
// What would hurt him at p: null while the ground is safe.
export function danger(p) {
  const d = p.x - spine(p.y)
  if (p.y < BAND.foot && d > cornice(p.y)) return 'cornice'
  if (p.y > BAND.top && p.y < BAND.foot && Math.abs(p.x - GATE) > BAND.gate) return 'band'
  for (const c of CRACKS) if (p.x > c.from && p.x < c.to && Math.abs(p.y - c.at(p.x)) < c.half && Math.abs(p.x - c.bridge) > 5) return 'crack'
  if (p.y < BAND.foot && d < -96) return 'iceslope'
  if (p.x < 34 || p.x > W - 20 || p.y < 14 || p.y > H - 8) return 'void'
  return null
}
// Distance to the nearest drop, looked for along a ring.
export function toEdge(p, max = 24) {
  let best = { d: max, dir: 0, kind: null }
  for (let a = 0; a < 360; a += 15) for (let r = 0; r < best.d; r += 1) {
    const k = danger(along(p, a, r)); if (k) { best = { d: r, dir: a, kind: k }; break }
  }
  return best
}
