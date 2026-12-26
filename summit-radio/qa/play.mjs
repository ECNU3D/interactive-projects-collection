// Plays one whole call in the real page with the real model: types, taps the
// map, reads nothing the page does not have. Route is fixed, position error is a number.
// node qa/play.mjs <case> <seed> <error> [speed] [phone|desk]
import { chromium } from 'playwright'
import fs from 'node:fs'
import { serve } from '../dev/server.mjs'
import { place, dist, GATE, nearRope } from '../src/mountain.js'
const [id = 'chen', seed = '1', err = '8', speed = '4', kind = 'phone'] = process.argv.slice(2), E = +err, tag = `${id}-s${seed}-e${err}`
fs.mkdirSync('qa/shots', { recursive: true }); fs.mkdirSync('qa/runs', { recursive: true })
const s = await serve(0, '.cache/play-' + tag), b = await chromium.launch({ channel: 'chrome', args: ['--autoplay-policy=no-user-gesture-required', '--mute-audio'] }), p = await b.newPage({ viewport: kind === 'phone' ? { width: 390, height: 844 } : { width: 1440, height: 860 }, deviceScaleFactor: 1.5 })
const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text().slice(0, 120)))
await p.goto(s.url + `?seed=${seed}&speed=${speed}`); await p.evaluate(() => localStorage.setItem('summit-radio', JSON.stringify({ chen: { n: 1, score: 1 }, lin: { n: 1, score: 1 } }))); await p.reload(); await p.waitForTimeout(700)
await p.click(`.case:nth-child(${{ chen: 1, lin: 2, he: 3 }[id]})`); await p.waitForSelector('#answer.on'); await p.click('#answer')
await p.evaluate(() => { globalThis.rec = []; globalThis.kinds = []; const s = game.sim, q = s.queue.push.bind(s.queue), r = s.radio.push.bind(s.radio); s.queue.push = (...e) => { e.forEach(x => kinds.push([s.real | 0, x.kind])); return q(...e) }; s.radio.push = (...e) => { e.forEach(x => x.from !== 'met' && kinds.push([s.real | 0, x.kind])); return r(...e) }; setInterval(() => rec.push(+game.tension.toFixed(2)), 1000) })
const st = () => p.evaluate(() => { const s = game.sim; return { p: { x: s.p.x, y: s.p.y }, act: s.act.kind, u: s.gale?.hit ? 'gust' : s.loose ? 'rope' : s.gale ? 'roar' : null, busy: game.talk.busy, sp: game.speaking, q: s.queue.length, team: s.team.out, tp: s.team.p, pin: s.team.pin, will: s.will, dark: s.dark, over: s.over, n: kinds.length, last: kinds.slice(-1)[0], k: kinds.map(x => x[1]), real: s.real, typed: document.getElementById('say').value } })
const nap = ms => p.waitForTimeout(ms / speed), shot = n => p.screenshot({ path: `qa/shots/${tag}-${n}.jpg`, type: 'jpeg', quality: 85 })
const tapAt = async (q, what) => { await p.evaluate(q => { game.chart.to = null; game.chart.x = q.x; game.chart.y = q.y; game.chart.clamp() }, q); const c = await p.evaluate(q => { const c = game.chart, r = c.c.getBoundingClientRect(), s = c.screen(q); return { x: r.left + s.x, y: r.top + s.y } }, q); await p.mouse.click(c.x, c.y); await p.waitForTimeout(60); const btn = p.locator(`[data-do=${what}]`); if (await btn.isVisible() && await btn.isEnabled()) { await btn.click(); return true } if (!await p.locator('#menu').isVisible()) { await p.mouse.click(c.x, c.y); await p.waitForTimeout(60); if (await btn.isVisible() && await btn.isEnabled()) { await btn.click(); return true } } return false }
const say = async t => { if (t) await p.fill('#say', t); await p.click('#go') }
const WAY = ['wand-2', 'wand-3', 'wand-4', 'wand-5', 'wand-6', 'anchor'].map(place), LOW = [{ x: GATE - 3, y: 372 }, { x: 200, y: 412 }]
const PEP = { chen: ['小满在等你那块石头，右边口袋里那块。我陪你走到底。', '你造桥也是一段一段来的，我在这头给你报数。', '到了以后你自己打电话给小满，我把线接好。'], lin: ['阿澈在营地等你，他说欠你一顿火锅。', '外婆的电话我没打，你下来自己跟她讲。', '你比谁都会往下滑，今天我们慢慢走一次。'], he: ['你教我的，值班的人不能先挂。你也别先挂。', '周放要是在，会让你坐在这儿吗？', '下个月新来的六个向导还等着你教。'] }[id]
let pep = 0, asked = 0, turn = 0, seen = 0, todo = '', shots = 0; const T0 = Date.now()
while (Date.now() - T0 < 330000) {
  const v = await st(); if (v.over) break
  if (v.n > seen) { const fresh = v.k.slice(seen); seen = v.n; for (const k of fresh) if (['uneasy', 'slip', 'light', 'warm', 'silence', 'edge'].includes(k)) { todo = k; if (shots++ < 9) await shot(shots + '-' + k) } }
  if (todo === 'uneasy' && v.act === 'walk') { await nap(1400); await p.click('#quick .halt').catch(() => { }); todo = 'edge'; continue }
  if (v.u === 'roar') { await nap(400); continue }
  if (v.u) { await nap(1800); if (Math.random() < .75) await p.click('#quick .halt').catch(() => { }); if (shots++ < 9) await shot(shots + '-' + v.u); await nap(3000); continue }
  if (v.act === 'out') { await p.click('#quick button').catch(() => { }); await nap(2500); continue }
  if (v.dark) { if (!v.pin || dist(v.pin, v.p) > E + 4) await tapAt({ x: v.p.x + E * .6, y: v.p.y + E * .6 }, 'pin'); await nap(1500); continue }
  if (v.team && (!v.pin || v.p.y > 380 && dist(v.pin, v.p) > 14)) await tapAt(v.p.y > 372 ? { x: v.p.x + E * .5, y: v.p.y - E * .5 } : { x: 205, y: 408 }, 'pin')
  if (v.busy || v.sp || v.q || v.act === 'walk') { await nap(500); continue }
  await nap(5000); const w = await st(); if (w.busy || w.sp || w.q || w.over || w.act !== v.act) continue; turn++
  if (asked < 2) { await say(['前进营地收到，我听得见你。你叫什么，身边有什么？', '凑近看看那个东西，有什么特别的？'][asked++]); await nap(1500); continue }
  if (todo === 'edge' || todo === 'slip') { todo = ''; await say('我在。慢慢转身，往你身后走 12 步，离开那里。'); await nap(1500); continue }
  if (todo === 'light') { todo = ''; if (w.team) { await say('先别过去，站在原地看着那盏灯，我让救援队闪三下。'); await p.click('#flash') } else await say('别过去！救援队不在那个方向，那不是他们。'); await nap(1500); continue }
  if (todo === 'warm') { todo = ''; await say('不能脱！那是冻过头的错觉，把拉链拉好，马上。'); await nap(1500); continue }
  if (w.act === 'sit' || w.will < 40 && turn % 3 === 0) { await say(PEP[pep++ % PEP.length] + (w.act === 'sit' ? '站起来。' : '')); await nap(1500); continue }
  if (w.p.y > 392 && w.pin) { if (turn % 2) await say(PEP[pep++ % PEP.length] + '救援队在往你那儿走，把头灯朝下坡照，动动脚别停。'); await nap(6000); continue }
  const n = nearRope(w.p); if (w.p.y > 290 && w.p.y < 354 && n.rope.id === 'orange' && n.d < 4) { await say('你脚边那根绳子是橙色的吗？抓住它，顺着它一直往下走，走到头。'); await nap(1500); continue }
  const a = Math.random() * 6.28, r = E * Math.random() * 1.4, g = { x: w.p.x + Math.cos(a) * r, y: w.p.y + Math.sin(a) * r }, to = w.p.y > 352 ? LOW[w.p.y > 362 ? 1 : 0] : WAY.find(q => q.y > w.p.y + 9) || WAY[5]
  if (!await tapAt(g, 'here') || !await tapAt(to, 'there')) { errs.push('map tap failed ' + JSON.stringify(g)); await nap(1000); continue }
  await p.fill('#say', (id === 'he' ? '用戴手表的那只手分清左边。' : '') + await p.inputValue('#say') + '看到东西就停下告诉我。'); await say(); await nap(1500)
}
await p.waitForSelector('#end.show', { timeout: 20000 }).catch(() => errs.push('no ending')); await p.waitForTimeout(11000); await shot('end')
const o = await p.evaluate(() => ({ over: game.sim.over, real: game.sim.real, t: game.sim.t, count: game.sim.count, bat: game.sim.battery, kinds, rec, log: [...document.getElementById('log').children].map(e => e.innerText || e.textContent).join('\n'), end: document.getElementById('end-text').innerText, tr: [...document.querySelectorAll('.msg.sys')].map(e => e.innerText) }))
fs.writeFileSync(`qa/runs/ui-${tag}.txt`, o.log + '\n----\n' + o.end + '\n' + JSON.stringify(o.kinds)); const avg = o.rec.reduce((a, c) => a + c, 0) / o.rec.length
console.log(`${tag} ${kind}: ${o.over?.kind} 实际${(o.real / 60).toFixed(1)}分 山上${o.t | 0}分 说${o.count.sent} 听${o.count.got} 电${o.bat | 0} 紧张 平均${avg.toFixed(2)} 最高${Math.max(...o.rec)}\n 事件 ${o.kinds.filter(k => !['arrive', 'seen'].includes(k[1])).map(k => k.join(':')).join(' ')}\n 结尾 ${o.end.split('\n').slice(1).join(' ')}\n 错误 ${JSON.stringify([...new Set(errs)])} 调用${s.spent.calls} 入${s.spent.input} 出${s.spent.output}`)
await b.close(); s.close(); process.exit(0)
