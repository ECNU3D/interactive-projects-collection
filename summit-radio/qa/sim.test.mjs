import test from 'node:test'
import assert from 'node:assert/strict'
import { Sim, GUST } from '../src/sim.js'
import { Quota } from '../src/quota.js'
import { Talk } from '../src/talk.js'
import { CASES, caseOf } from '../src/cases.js'
import { read, messages } from '../src/brain.js'
import { ruler } from '../src/nav.js'
import { practice } from '../src/practice.js'
import { place, dist, danger, GATE, along } from '../src/mountain.js'
const run = (s, sec, f) => { for (let i = 0; i < sec * 10 && !s.over; i++) { s.step(.1); f?.(s) } }
const stand = (id, x, y) => { const s = new Sim(caseOf(id), 3); s.act = { kind: 'idle' }; if (x) s.p = { x, y }; return s }
test('every start is on safe ground', () => { for (const c of CASES) for (let i = 0; i < 40; i++) assert.equal(danger(new Sim(c, i).p), null) })
test('a shouted stop works at once', () => { const s = stand('chen'); assert.ok(s.order({ kind: 'walk', dir: 'downhill', steps: 60 })); run(s, .5); assert.equal(s.hear('停！'), 'halt'); assert.equal(s.act.kind, 'idle') })
test('bracing in time keeps him in place, silence does not', () => {
  for (const call of [true, false]) { const s = stand('chen'); s.nextGale = 0; s.beat = -99; let from, heard; run(s, 14, q => { for (const r of q.radio.splice(0)) if (r.kind === 'gust') { heard = 1; from = { ...q.p }; if (call) assert.equal(q.hear('趴下，抓紧冰镐'), 'brace') } }); assert.ok(heard); const d = dist(from, s.p); call ? assert.equal(d, 0) : assert.ok(d > 3) }
  assert.ok(GUST > 6)
})
test('the wind can not push him over the edge', () => { for (let i = 0; i < 60; i++) { const s = new Sim(caseOf('chen'), i); s.act = { kind: 'idle' }; s.nextGale = 0; run(s, 14); assert.equal(danger(s.p), null); assert.equal(s.over, null) } })
test('orange rope works loose once, and either answer ends it', () => {
  for (const call of [true, false]) { const s = stand('chen', GATE, 334); s.nextGale = 999; assert.ok(s.order({ kind: 'walk', dir: 'rope_down', steps: 100 })); let seen = 0; run(s, 30, q => { for (const r of q.radio.splice(0)) if (r.kind === 'rope') { seen++; if (call) assert.equal(q.hear('抓稳！'), 'brace') } q.queue.length = 0 }); assert.equal(seen, 1); assert.equal(s.hurt, !call); assert.equal(s.over, null); assert.ok(s.p.y > 350) }
})
test('told to zip up, he does', () => { const s = stand('lin'); s.warm = 10; s.hear('不能脱，拉链拉好'); assert.equal(s.warm, 0); assert.equal(s.bare, false) })
test('the lamp that never flashed goes away', () => { const s = stand('chen', 240, 260); s.team.out = true; s.nextGale = 999; s.once.warm = s.once.other = 1; s.beat = -99; s.hushed = 9; run(s, 1); if (s.light == null) return; s.flash(); s.queue.length = 0; run(s, 40, q => { q.queue.length = 0; q.quiet = 0 }); assert.equal(s.light, null) })
test('the team finds him where he is, not where he is not', () => { for (const [off, kind] of [[0, 'found'], [90, null]]) { const s = stand('chen', 212, 420); s.team.out = true; s.pin({ x: 212 + off, y: 420 + off }); run(s, 700, q => { q.queue.length = 0; q.quiet = 0; q.will = 60; q.battery = 50; q.o2 = 50; q.nextGale = 999; q.once.warm = q.once.light = q.once.other = 1; q.temp = 35 }); kind ? assert.equal(s.over?.kind, kind) : assert.notEqual(s.over?.kind, 'found') } })
test('a dead battery leaves one last pin', () => { const s = stand('chen', 212, 420); s.team.out = true; s.battery = .001; run(s, 1); assert.ok(s.dark); const t = s.t; run(s, 5); assert.ok(s.t - t < 1); s.pin({ x: 212, y: 420 }); run(s, 60); assert.ok(['found', 'time', 'cold'].includes(s.over?.kind)) })
test('the ruler and his turning agree', () => { const s = stand('chen'); const DIR = { '正对着风': 'wind_face', '风吹着右前方': 'wind_right_front', '风吹着右脸': 'wind_right', '风吹着右后背': 'wind_right_back', '背对着风': 'wind_back', '风吹着左后背': 'wind_left_back', '风吹着左脸': 'wind_left', '风吹着左前方': 'wind_left_front' }; for (let h = 0; h < 360; h += 15) { const r = ruler(s.p, along(s.p, h, 30), s.wind), d = Math.abs(((s.heading(DIR[r.side]) - h) % 360 + 540) % 360 - 180); assert.ok(d <= 23, `${h} ${r.side} ${d}`) } })
test('model answers are read, whatever they are wrapped in', () => { assert.equal(read('```json\n{"say":"好","do":{"kind":"none"},"heart":1,"calm":1,"mood":"pant"}\n```').say, '好'); assert.ok(read('') == null || !read('')?.say) })
test('a call stays inside the platform limits', () => { const h = []; for (let i = 0; i < 200; i++) h.push({ who: i % 2 ? 'him' : 'me', text: '风很大'.repeat(25) }); const s = stand('he'), m = messages(s.c, h, s.senses().join('\n')); assert.ok(m.length <= 50); assert.ok(JSON.stringify(m).length < 20000); assert.equal(m.at(-1).role, 'user') })
test('practice answers move him without a model', async () => { const s = stand('chen'), t = new Talk(s, practice); const o = await t.turn({ said: '转到风吹着右脸，往前走 40 步' }); assert.ok(o.did); assert.equal(s.act.kind, 'walk') })
test('all landmarks can be told apart by detail', () => { const { length } = ['cairn-low', 'cairn-flag'].map(i => place(i).detail).filter((v, i, a) => a.indexOf(v) === i); assert.equal(length, 2) })
import { Duty, MEET } from '../src/duty.js'
import { spine } from '../src/mountain.js'
test('the task line never asks for the same thing when he says it is impossible', () => {
  const d = new Duty(), s = stand('chen'); assert.match(d.task(s)[0], /第 1 步/); d.mark(place('anchor'), true); assert.match(d.task(s)[0], /下岩壁/)
  d.said(d.write(d.task(s)[2].to, 270)); d.refused(); assert.match(d.task(s)[0], /重新/); d.cue('脚边全是蓝冰，什么都没有'); assert.ok(d.at.x < spine(d.at.y) - 40); assert.match(d.task(s)[0], /离开危险/); assert.ok(d.task(s)[2].to.x > d.at.x)
})
test('counted steps move the mark, and the next flag is always further down', () => {
  const d = new Duty(); d.mark(place('wand-3'), true); let last = d.at.y; for (let i = 0; i < 9; i++) { const q = d.next(); if (!q) break; assert.ok(q.y > last); last = q.y; d.said(d.write(q, 270)); d.stopped('seen', '你走了大约 20 步'); if (d.how === 'check') d.mark(d.goal, true); else d.mark(q, true) } assert.ok(dist(d.at, MEET) < 20)
})
test('a player who marks the wrong thing is not corrected by the game', () => { const d = new Duty(); d.mark(place('wand-1'), true); d.said(d.write(d.next(), 270)); d.stopped('seen', '你走了大约 30 步，看见了新东西'); assert.equal(d.how, 'check'); d.mark(d.goal, true); assert.equal(d.how, 'mark') })
test('at the top of the rock wall he is sent along it to the rope', () => { const d = new Duty(), s = stand('chen'); d.mark(place('wand-6'), true); d.said(d.write(d.next(), 270)); d.cue('前面……好像往下掉了一截……', 'band'); d.stopped('halt', '刚才走了大约 40 步'); d.cue('前面是崖', 'band'); const t = d.task(s); assert.match(t[1], /岩壁上沿/); assert.ok(t[2].to.x < d.at.x) })
test('agreeing out loud to clear directions gets him moving', async () => { const s = stand('chen'), t = new Talk(s, async () => ({ content: '{"say":"行……转，七十步。","do":{"kind":"none"},"heart":1,"calm":1,"mood":"pant"}' })); await t.turn({ said: '转到风吹着左后背，往前走 70 步。' }); assert.equal(s.act.kind, 'walk') })
test('below the rock wall it is no longer called a drop', () => { const s = stand('chen', 219, 357), t = s.senses().join(''); assert.doesNotMatch(t, /危险：[^。]*岩壁/); assert.match(t, /在它下面/) })
test('seeing the anchor from afar does not count as holding the rope', () => { const d = new Duty(), s = stand('chen'); d.mark(place('wand-6'), true); d.said(d.write(d.next(), 270)); d.stopped('seen', '你走了大约 30 步'); d.cue('前面石头钉着铁环，还有二十五步'); d.mark(d.goal); assert.equal(d.how, 'near'); d.said(d.write('thing', 270)); d.stopped('arrive', '你走了大约 25 步'); assert.equal(d.how, 'mark') })
test('the colour of a rope is asked once', () => { const d = new Duty(), s = stand('chen'); d.mark(place('wand-6'), true); d.said(d.write(d.next(), 270)); d.stopped('seen', '你走了大约 30 步'); d.cue('脚边有根绳子，半埋着'); assert.match(d.task(s)[0], /一根绳子/); d.cue('绳子看不清'); assert.doesNotMatch(d.task(s)[0], /一根绳子/) })
test('a bearing puts him inside the circle, a set number of times', () => { const s = stand('chen'), n = s.finds; for (let i = 0; i < n; i++) { const q = s.locate(); assert.ok(dist(q, s.p) <= q.r) } assert.equal(s.locate(), null) })
test('directions elsewhere make him leave the lamp alone', () => { const s = stand('chen', 240, 260); s.light = 90; s.itch = 20; s.order({ kind: 'walk', dir: 'downhill', steps: 40 }); assert.equal(s.light, null); assert.equal(s.itch, null) })
test('walking to the lamp keeps the mark with him', () => { const d = new Duty(); d.mark(place('wand-5'), true); d.wander(90); d.stopped('edge0', '你走了大约 40 步'); assert.equal(d.how, 'count'); assert.ok(d.at.x > place('wand-5').x + 15) })
test('the sent history stays the same from one turn to the next', () => {
  const h = [], c = caseOf('chen'); let same = 0, prev = null
  for (let i = 0; i < 60; i++) { h.push({ who: 'me', text: '【电台里对方说】第' + i }, { who: 'him', text: '回' + i }); const m = messages(c, h, '现在'); assert.ok(m.length <= 50); if (prev && prev.slice(0, -1).every((x, k) => x.content === m[k]?.content)) same++; prev = m }
  assert.ok(same >= 50, String(same))
})
test('a new day gives the nights back', async () => { let d = '2026-12-26'; const q = new Quota({ free: 2, follow: 1, triple: 2, video: '', space: '' }, async () => null, () => d); await q.take(); await q.take(); assert.equal(q.left, 0); d = '2026-12-27'; assert.equal(q.left, 2) })
test('at the mark the team walks over to a man who is near', () => { const s = stand('chen', 240, 420); s.team.out = true; s.team.p = { x: 212, y: 410 }; s.pin({ x: 212, y: 412 }); for (let i = 0; i < 40 && !s.over; i++) s.crew(1); assert.equal(s.over?.kind, 'found') })
test('a man far away from the mark is not found for free', () => { const s = stand('chen', 200, 300); s.team.out = true; s.team.p = { x: 212, y: 410 }; s.pin({ x: 212, y: 412 }); for (let i = 0; i < 60 && !s.over; i++) s.crew(1); assert.equal(s.over, null); assert.ok(!s.team.hunt) })
