// The paper map. Relief and contours come from the same ground he walks on.
import { W, H, RED, BAND, GATE, CRACKS, CAMP, PLACES, ROPES, height, spine, cornice, rad } from './mountain.js'
export const SCALE = 3 // pixels per metre on the printed sheet
const INK = '#2f3a44', FONT = '"SR Serif","Noto Serif SC","Songti SC",serif'
let sheet = null
const WORDS = [] // written on screen, not printed, so they stay readable on a phone
export function print() {
  if (sheet) return sheet
  const c = document.createElement('canvas'); c.width = W * SCALE; c.height = H * SCALE
  const g = c.getContext('2d'), S = SCALE
  // Relief at one sample per metre.
  const small = document.createElement('canvas'); small.width = W; small.height = H
  const sg = small.getContext('2d'), im = sg.createImageData(W, H); let seed = 7
  const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647
  const z = new Float32Array((W + 1) * (H + 1)); for (let y = 0; y <= H; y++) for (let x = 0; x <= W; x++) z[y * (W + 1) + x] = height(x, y)
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * (W + 1) + x, dx = z[i + 1] - z[i], dy = z[i + W + 1] - z[i], n = Math.hypot(dx, dy, 1)
    let l = ((-dx * -.62) + (-dy * -.5) + .62) / n; l = Math.max(-.2, Math.min(1, l))
    const d = x - spine(y), air = y < BAND.foot && d > cornice(y), ice = y < BAND.foot && d < -46, grain = (rnd() - .5) * 7
    let r = 196 + l * 40, gg = 190 + l * 38, b = 170 + l * 36
    if (air) { r -= 58; gg -= 48; b -= 30 } else if (ice) { r -= 26; gg -= 8; b += 6 }
    const k = (y * W + x) * 4; im.data[k] = r + grain; im.data[k + 1] = gg + grain; im.data[k + 2] = b + grain; im.data[k + 3] = 255
  }
  sg.putImageData(im, 0, 0); g.imageSmoothingQuality = 'high'; g.drawImage(small, 0, 0, c.width, c.height)
  // Contours, marching squares, every 10 m with a heavier line at 50.
  const cell = 3
  for (let level = 7540; level < 8000; level += 10) {
    g.beginPath(); const at = (x, y) => z[Math.min(H, y) * (W + 1) + Math.min(W, x)]
    for (let y = 0; y < H; y += cell) for (let x = 0; x < W; x += cell) {
      const a = at(x, y), b = at(x + cell, y), e = at(x + cell, y + cell), f = at(x, y + cell), pts = []
      const cut = (p, q, x1, y1, x2, y2) => { if ((p < level) !== (q < level)) { const t = (level - p) / (q - p); pts.push([(x1 + (x2 - x1) * t) * S, (y1 + (y2 - y1) * t) * S]) } }
      cut(a, b, x, y, x + cell, y); cut(b, e, x + cell, y, x + cell, y + cell); cut(e, f, x + cell, y + cell, x, y + cell); cut(f, a, x, y + cell, x, y)
      for (let i = 0; i + 1 < pts.length; i += 2) { g.moveTo(...pts[i]); g.lineTo(...pts[i + 1]) }
    }
    g.strokeStyle = level % 50 ? 'rgba(122,82,52,.26)' : 'rgba(122,82,52,.6)'; g.lineWidth = level % 50 ? 1 : 1.7; g.stroke()
  }
  const text = (t, x, y, size = 15, color = INK, turn = 0, align = 'left', weight = 600) => WORDS.push({ t, x, y, size, color, align, weight })
  // Overhanging edge: a line with teeth on the empty side.
  g.strokeStyle = '#a3322a'; g.lineWidth = 2.6; g.beginPath(); for (let y = 14; y < BAND.top; y += 3) g[y === 14 ? 'moveTo' : 'lineTo']((spine(y) + cornice(y)) * S, y * S); g.stroke()
  g.lineWidth = 1.8; for (let y = 18; y < BAND.top; y += 7) { const x = spine(y) + cornice(y); g.beginPath(); g.moveTo(x * S, y * S); g.lineTo((x + 4.4) * S, (y + 1.6) * S); g.stroke() }
  text('悬崖', spine(200) + 44, 196, 24, '#a3322a', 0, 'left', 700); text('雪檐，不能靠近', spine(200) + 44, 206, 14, '#a3322a')
  text('冰坡', 118, 196, 22, '#37688f', 0, 'left', 700); text('很滑', 118, 205, 14, '#37688f')
  // Rock band with its single gap.
  g.strokeStyle = '#5b4a3c'; g.lineWidth = 2.2
  for (const [a, b] of [[60, GATE - BAND.gate], [GATE + BAND.gate, spine(BAND.top) + cornice(BAND.top)]]) { g.beginPath(); g.moveTo(a * S, BAND.top * S); g.lineTo(b * S, BAND.top * S); g.stroke(); for (let x = a; x < b; x += 4) { g.beginPath(); g.moveTo(x * S, BAND.top * S); g.lineTo((x + 1.2) * S, BAND.foot * S); g.stroke() } }
  text('岩壁', 128, 333, 20, '#5b4a3c', 0, 'left', 700)
  for (const k of CRACKS) {
    for (const side of [-1, 1]) { g.beginPath(); for (let x = k.from; x <= k.to; x += 3) g[x === k.from ? 'moveTo' : 'lineTo'](x * S, (k.at(x) + side * k.half * (Math.abs(x - k.bridge) < 6 ? 0 : 1)) * S); g.strokeStyle = '#2d5f8a'; g.lineWidth = 2.2; g.stroke() }
    g.strokeStyle = '#3f7d3a'; g.lineWidth = 5; g.beginPath(); g.moveTo(k.bridge * S, (k.at(k.bridge) - 6) * S); g.lineTo(k.bridge * S, (k.at(k.bridge) + 6) * S); g.stroke()
  }
  text('冰裂缝', 92, 434, 19, '#2d5f8a', .1, 'left', 700); text('冰裂缝', 92, 556, 19, '#2d5f8a', 0, 'left', 700)
  g.setLineDash([12, 9]); g.strokeStyle = 'rgba(163,50,42,.75)'; g.lineWidth = 2; g.beginPath(); g.moveTo(40 * S, RED * S); g.lineTo((W - 26) * S, RED * S); g.stroke(); g.setLineDash([])
  text('救援队最高只能到这条线', W - 30, RED - 3, 16, '#a3322a', 0, 'right')
  for (const r of ROPES) { g.beginPath(); r.line.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p.x * S, p.y * S)); g.strokeStyle = 'rgba(40,40,40,.5)'; g.lineWidth = 6; g.stroke(); g.strokeStyle = r.color; g.lineWidth = 4; g.stroke() }
  text('橙绳', GATE - 15, 324, 15, '#b9541a'); text('白绳（断）', spine(326) + 11, 323, 13, '#66614f'); text('蓝绳', spine(256) - 78, 250, 15, '#2f629b')
  // Camp.
  g.fillStyle = '#d98a1f'; for (const o of [-9, 0, 9]) { g.beginPath(); g.moveTo((CAMP.x + o - 4) * S, CAMP.y * S); g.lineTo((CAMP.x + o) * S, (CAMP.y - 7) * S); g.lineTo((CAMP.x + o + 4) * S, CAMP.y * S); g.fill() }
  text('三号营地', CAMP.x, CAMP.y + 9, 19, INK, 0, 'center', 700)
  // North and a scale in steps, the only unit he can use.
  g.save(); g.translate(48 * S, 46 * S); g.fillStyle = INK; g.beginPath(); g.moveTo(0, -34); g.lineTo(11, 16); g.lineTo(0, 7); g.lineTo(-11, 16); g.fill(); g.restore(); text('北', 48, 60, 18, INK, 0, 'center', 700)
  g.fillStyle = INK; g.fillRect(36 * S, 622 * S, 50 * S, 3); g.fillRect(36 * S, 619 * S, 2, 12); g.fillRect(86 * S - 2, 619 * S, 2, 12); text('100 步', 61, 618, 15, INK, 0, 'center')
  g.strokeStyle = 'rgba(47,58,68,.7)'; g.lineWidth = 3; g.strokeRect(12, 12, c.width - 24, c.height - 24)
  return sheet = c
}
function icon(g, p, x, y, z) {
  g.save(); g.translate(x, y); g.scale(z, z); g.lineWidth = 2; g.strokeStyle = INK; g.fillStyle = '#efe7cf'
  const poly = (...v) => { g.beginPath(); v.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](...q)); g.closePath(); g.fill(); g.stroke() }
  if (p.icon === 'wand') { g.strokeStyle = '#6b4a2c'; g.beginPath(); g.moveTo(0, 8); g.lineTo(0, -15); g.stroke(); g.fillStyle = '#c23a2e'; g.beginPath(); g.moveTo(0, -15); g.lineTo(14, -10); g.lineTo(0, -5); g.fill() }
  else if (p.icon === 'cairn') { g.beginPath(); g.ellipse(0, 5, 11, 5, 0, 0, 7); g.fill(); g.stroke(); g.beginPath(); g.ellipse(0, -2, 8, 4.5, 0, 0, 7); g.fill(); g.stroke(); g.beginPath(); g.ellipse(0, -8, 5, 3.6, 0, 0, 7); g.fill(); g.stroke() }
  else if (p.icon === 'rock') poly([-13, 8], [-8, -9], [5, -13], [15, -3], [11, 8])
  else if (p.icon === 'twins') { poly([-13, 8], [-11, -11], [-4, -11], [-3, 8]); poly([3, 8], [4, -11], [11, -11], [13, 8]) }
  else if (p.icon === 'tent') { g.fillStyle = '#dfb63a'; poly([-14, 8], [-2, -10], [13, 8]) }
  else if (p.icon === 'tank') { g.fillStyle = '#d98247'; for (const o of [-9, 0, 9]) { g.beginPath(); g.roundRect(o - 3.5, -9, 7, 17, 3); g.fill(); g.stroke() } }
  else if (p.icon === 'anchor') { g.beginPath(); g.arc(0, 0, 8, 0, 7); g.fill(); g.stroke(); g.beginPath(); g.arc(0, 0, 2.5, 0, 7); g.stroke() }
  else if (p.icon === 'crate') { g.fillStyle = p.id === 'crate' ? '#4d86c4' : '#c4574d'; g.beginPath(); g.roundRect(-8, -9, 16, 18, 4); g.fill(); g.stroke() }
  else if (p.icon === 'bridge') { g.fillStyle = '#3f7d3a'; g.beginPath(); g.moveTo(-8, 6); g.lineTo(-8, -14); g.lineTo(0, -10); g.lineTo(-8, -6); g.moveTo(5, 6); g.lineTo(5, -14); if (p.id === 'bridge-1') { g.lineTo(13, -10); g.lineTo(5, -6) } g.fill(); g.stroke() }
  else if (p.icon === 'ladder') { g.rotate(.5); g.strokeRect(-4, -13, 8, 26); for (let i = -8; i < 12; i += 5) { g.beginPath(); g.moveTo(-4, i); g.lineTo(4, i); g.stroke() } }
  const label = p.n ? (p.worn ? '？' : String(p.n)) : p.name
  g.font = `600 ${p.n ? 17 : 15}px ${FONT}`; g.lineWidth = 4; g.lineJoin = 'round'; g.strokeStyle = 'rgba(226,218,196,.9)'; g.fillStyle = p.n ? '#8f2219' : INK
  const right = !['prow', 'tent-old', 'cairn-low', 'bottles', 'twins', 'crate-red'].includes(p.id), lx = p.n ? -9 : right ? 18 : -18; g.textAlign = p.n || !right ? 'right' : 'left'; g.strokeText(label, lx, 5); g.fillText(label, lx, 5); g.restore()
}

export class Chart {
  constructor(canvas, tap) {
    this.c = canvas; this.g = canvas.getContext('2d'); this.tap = tap; this.zoom = 1; this.x = W / 2; this.y = 190; this.marks = {}
    const fingers = new Map(); let start = null
    const at = e => { const r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top } }
    canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); fingers.set(e.pointerId, at(e)); start = { ...at(e), moved: false, x0: this.x, y0: this.y, z0: this.zoom, gap: gap() } })
    const gap = () => { const v = [...fingers.values()]; return v.length > 1 ? Math.hypot(v[0].x - v[1].x, v[0].y - v[1].y) : 0 }
    canvas.addEventListener('pointermove', e => {
      if (!fingers.has(e.pointerId)) return; const p = at(e); fingers.set(e.pointerId, p)
      if (fingers.size > 1) { if (start.gap) this.zoomTo(start.z0 * gap() / start.gap); start.moved = true; return }
      if (Math.hypot(p.x - start.x, p.y - start.y) > 7) start.moved = true
      if (start.moved) { this.x = start.x0 - (p.x - start.x) / this.k; this.y = start.y0 - (p.y - start.y) / this.k; this.clamp() }
    })
    const up = e => { if (fingers.has(e.pointerId) && fingers.size === 1 && start && !start.moved && e.type === 'pointerup') { const p = at(e); this.tap(this.world(p), p) } fingers.delete(e.pointerId) }
    canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up)
    canvas.addEventListener('wheel', e => { e.preventDefault(); const p = at(e), a = this.world(p); this.zoomTo(this.zoom * Math.exp(-e.deltaY * .0014)); const b = this.world(p); this.x += a.x - b.x; this.y += a.y - b.y; this.clamp() }, { passive: false })
  }
  get fit() { return Math.max(this.w / (W * .86), this.h / H * .9) }
  get k() { return this.fit * this.zoom }
  zoomTo(z) { this.zoom = Math.min(4, Math.max(.8, z)); this.clamp() }
  clamp() { const mx = this.w / this.k / 2, my = this.h / this.k / 2, up = (this.top || 0) / this.k; this.x = mx * 2 > W ? W / 2 : Math.min(W - mx, Math.max(mx, this.x)); this.y = my * 2 > H ? H / 2 : Math.min(H - my, Math.max(my - up, this.y)) }
  world(p) { return { x: (p.x - this.w / 2) / this.k + this.x, y: (p.y - this.h / 2) / this.k + this.y } }
  screen(p) { return { x: (p.x - this.x) * this.k + this.w / 2, y: (p.y - this.y) * this.k + this.h / 2 } }
  size() { const r = this.c.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); this.off = !r.width || !r.height; if (this.off) return; if (this.w !== r.width || this.h !== r.height || this.d !== d) { this.w = r.width; this.h = r.height; this.d = d; this.c.width = Math.max(1, r.width * d); this.c.height = Math.max(1, r.height * d); this.clamp() } }
  go(p) { this.to = p }
  draw(v, now) {
    this.size(); if (this.off || !this.w || !this.h) return
    if (this.to) { const s = .12; this.x += (this.to.x - this.x) * s; this.y += (this.to.y - this.y) * s; this.clamp(); if (Math.hypot(this.to.x - this.x, this.to.y - this.y) < 1 || (this.n = (this.n || 0) + 1) > 60) { this.to = null; this.n = 0 } }
    const g = this.g, k = this.k; g.setTransform(this.d, 0, 0, this.d, 0, 0); g.fillStyle = '#17150f'; g.fillRect(0, 0, this.w, this.h)
    const o = this.screen({ x: 0, y: 0 }); g.imageSmoothingQuality = 'high'; g.drawImage(print(), o.x, o.y, W * k, H * k)
    const z = Math.min(1.25, Math.max(.82, k / 2.5))
    g.lineJoin = 'round'; for (const w of WORDS) { if (k < 1.5 && w.size < 18) continue; const q = this.screen(w); g.font = `${w.weight} ${w.size * z}px ${FONT}`; g.textAlign = w.align; g.strokeStyle = 'rgba(226,218,196,.8)'; g.lineWidth = 3.5; g.strokeText(w.t, q.x, q.y); g.fillStyle = w.color; g.fillText(w.t, q.x, q.y) }
    if (k > 1.1) for (const p of PLACES) { const q = this.screen(p); if (q.x > -60 && q.x < this.w + 60 && q.y > -30 && q.y < this.h + 30) icon(g, p, q.x, q.y, z) }
    const line = (pts, color, w, dash) => { g.beginPath(); pts.forEach((p, i) => { const q = this.screen(p); g[i ? 'lineTo' : 'moveTo'](q.x, q.y) }); g.setLineDash(dash || []); g.strokeStyle = color; g.lineWidth = w; g.lineJoin = 'round'; g.lineCap = 'round'; g.stroke(); g.setLineDash([]) }
    const label = (t, x, y, color, align = 'center') => { g.font = `700 13px ${FONT}`; g.textAlign = align; const w = g.measureText(t).width + 12, left = align === 'center' ? x - w / 2 : x; g.fillStyle = 'rgba(24,22,16,.86)'; g.beginPath(); g.roundRect(left, y - 14, w, 20, 4); g.fill(); g.fillStyle = color; g.fillText(t, align === 'center' ? x : x + 6, y + 1) }
    if (v.route) {
      line(v.route, 'rgba(236,246,226,.75)', 7); line(v.route, '#2f7d3c', 3, [11, 7])
      const m = this.screen(v.meet), r = Math.max(20, 9 * k), beat = .5 + .5 * Math.sin(now / 420); g.beginPath(); g.arc(m.x, m.y, r, 0, 7); g.fillStyle = 'rgba(47,125,60,.2)'; g.fill(); g.strokeStyle = '#2f7d3c'; g.lineWidth = 3; g.stroke(); label('会合点，把' + v.who + '带到这里', m.x, m.y + r + 18, '#c7ecbf')
      if (v.next) { const q = this.screen(v.next); g.beginPath(); g.arc(q.x, q.y, 15 + beat * 6, 0, 7); g.strokeStyle = `rgba(47,125,60,${1 - beat * .6})`; g.lineWidth = 3.5; g.stroke() }
    }
    if (v.guesses?.length > 1) line(v.guesses, 'rgba(29,78,150,.42)', 2, [3, 6])
    if (v.trail) { line(v.trail, 'rgba(255,255,255,.75)', 6); line(v.trail, '#b3261e', 3) }
    if (v.guess && v.goal) { line([v.guess, v.goal], '#1d4e96', 3, [9, 6]); const q = this.screen(v.goal); g.strokeStyle = '#1d4e96'; g.lineWidth = 3; g.beginPath(); g.moveTo(q.x - 7, q.y - 7); g.lineTo(q.x + 7, q.y + 7); g.moveTo(q.x + 7, q.y - 7); g.lineTo(q.x - 7, q.y + 7); g.stroke() }
    if (v.pin) { const q = this.screen(v.pin); g.fillStyle = '#c23a2e'; g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.moveTo(q.x, q.y); g.bezierCurveTo(q.x - 15, q.y - 17, q.x - 11, q.y - 31, q.x, q.y - 31); g.bezierCurveTo(q.x + 11, q.y - 31, q.x + 15, q.y - 17, q.x, q.y); g.fill(); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(q.x, q.y - 21, 4, 0, 7); g.fill() }
    if (v.team) { const q = this.screen(v.team), r = 8 + 2 * Math.sin(now / 300); g.fillStyle = 'rgba(70,140,70,.25)'; g.beginPath(); g.arc(q.x, q.y, r + 7, 0, 7); g.fill(); g.fillStyle = '#3f8a3f'; g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.arc(q.x, q.y, 7, 0, 7); g.fill(); g.stroke(); label(v.teamText || '救援队', q.x, q.y + 26, '#c7ecbf') }
    if (v.zone && v.guess) { const q = this.screen(v.guess); g.beginPath(); g.arc(q.x, q.y, v.zone * k, 0, 7); g.fillStyle = 'rgba(29,78,150,.14)'; g.fill(); g.setLineDash([8, 6]); g.strokeStyle = '#1d4e96'; g.lineWidth = 2.5; g.stroke(); g.setLineDash([]) }
    // The lamp he talks about, as a direction from where he is thought to be.
    if (v.lamp != null && v.guess) {
      const a = rad(v.lamp), R = Math.min(46, 105 / k), end = { x: v.guess.x + Math.sin(a) * R, y: v.guess.y - Math.cos(a) * R }, q = this.screen(end)
      line([v.guess, end], 'rgba(60,44,0,.7)', 6); line([v.guess, end], '#ffc928', 3, [4, 6]); g.beginPath(); g.arc(q.x, q.y, 9, 0, 7); g.fillStyle = '#ffd84d'; g.shadowColor = '#ffb300'; g.shadowBlur = 18; g.fill(); g.shadowBlur = 0; g.strokeStyle = '#5a4300'; g.lineWidth = 2; g.stroke()
      label(v.lampReal ? '真的灯，闪了三下' : v.who + '说灯在这边', Math.max(66, Math.min(this.w - 66, q.x)), q.y + (Math.cos(a) > 0 ? -18 : 28), '#ffe48a')
    }
    // The team is often off the sheet, so a pointer at the edge keeps it in view.
    if (v.team && v.eta != null) { const q = this.screen(v.team), low = this.h - 64; if (q.y > low) { const x = Math.max(76, Math.min(this.w - 76, q.x)); g.fillStyle = '#3f8a3f'; g.beginPath(); g.moveTo(x, low + 8); g.lineTo(x - 9, low - 6); g.lineTo(x + 9, low - 6); g.fill(); label(v.teamText, x, low - 16, '#c7ecbf') } }
    if (v.guess) { const q = this.screen(v.guess), lost = v.how === 'lost'; g.strokeStyle = lost ? '#b3261e' : '#1d4e96'; g.lineWidth = 3; g.setLineDash(v.how && v.how !== 'mark' ? [7, 5] : []); g.beginPath(); g.arc(q.x, q.y, lost ? 24 : 13, 0, 6.3); g.stroke(); g.setLineDash([]); label(lost ? v.who + '不在这儿了' : v.how === 'count' ? '按步数推算' : v.how ? v.who + '在这儿' : '你标的位置', q.x, q.y - (lost ? 34 : 22), lost ? '#ffc4b8' : '#bcd6ff') }
    for (const m of v.notes || []) { const q = this.screen(m); g.fillStyle = m.color || '#b3261e'; g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.arc(q.x, q.y, 6, 0, 7); g.fill(); g.stroke(); label(m.text, q.x + 12, q.y + 5, '#ffe9d6', 'left') }
    if (v.him) { const q = this.screen(v.him); g.fillStyle = '#fff3c4'; g.shadowColor = '#ffd45e'; g.shadowBlur = 18; g.beginPath(); g.arc(q.x, q.y, 6, 0, 7); g.fill(); g.shadowBlur = 0 }
    // Wind, as last reported.
    if (v.wind != null) { const x = this.w - 44, y = 46 + (this.top || 0); g.save(); g.fillStyle = 'rgba(24,22,16,.82)'; g.beginPath(); g.arc(x, y, 31, 0, 7); g.fill(); g.translate(x, y - 4); g.rotate(rad(v.wind + 180)); g.fillStyle = '#9fd0ff'; g.beginPath(); g.moveTo(0, -19); g.lineTo(8, -4); g.lineTo(2.6, -6); g.lineTo(2.6, 15); g.lineTo(-2.6, 15); g.lineTo(-2.6, -6); g.lineTo(-8, -4); g.fill(); g.restore(); g.font = `600 11px ${FONT}`; g.textAlign = 'center'; g.fillStyle = '#dcebf7'; g.fillText(v.windName + '风', x, y + 25) }
  }
}
