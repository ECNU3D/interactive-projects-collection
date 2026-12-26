// Opens the real page and walks through the first minutes. node qa/shots.mjs [phone|desk] [practice]
import { chromium } from 'playwright'
import fs from 'node:fs'
import { serve } from '../dev/server.mjs'
const kind = process.argv[2] || 'phone', prac = process.argv[3] === 'practice', size = { phone: { width: 390, height: 844 }, desk: { width: 1440, height: 860 }, land: { width: 844, height: 390 } }[kind]
fs.mkdirSync('qa/shots', { recursive: true }); const s = await serve(0, '.cache/shots-' + kind), b = await chromium.launch({ channel: 'chrome', args: ['--autoplay-policy=no-user-gesture-required'] }), p = await b.newPage({ viewport: size, deviceScaleFactor: kind === 'desk' ? 1 : 2, hasTouch: kind !== 'desk', isMobile: kind !== 'desk' })
const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text())); p.on('response', r => r.status() >= 400 && errs.push(r.status() + ' ' + r.url()))
let n = 0; const shot = async t => p.screenshot({ path: `qa/shots/${kind}-${++n}-${t}.png` })
await p.goto(s.url + '?seed=3' + (prac ? '&practice' : '')); await p.waitForTimeout(1500); await shot('title')
await p.click('.case'); await p.waitForSelector('#lesson-ok'); await p.waitForTimeout(500); await shot('lesson'); await p.click('#lesson-ok'); await p.waitForSelector('#answer.on', { timeout: 9000 }); await p.waitForTimeout(500); await shot('intro'); await p.click('#answer'); await p.waitForTimeout(5200); await shot('desk')
const settle = async () => { for (let i = 0; i < 120; i++) { await p.waitForTimeout(250); if (await p.evaluate(() => !game.talk.busy && !game.sim.queue.length && game.sim.act.kind !== 'walk' && document.getElementById('state').textContent.startsWith('他在等'))) return } }
const say = async t => { await p.fill('#say', t); await p.click('#go'); await p.waitForTimeout(400); await settle() }
await p.click('#ideas-open'); await p.waitForTimeout(200); await shot('ideas'); await p.click('#ideas-open'); await say('前进营地收到，我叫阿哲，我听得见你。身边有什么？'); await say('凑近看看那堆石头，上面有布条还是竹竿？')
const at = async (x, y) => { const q = await p.evaluate(([x, y]) => { const c = game.chart, r = c.c.getBoundingClientRect(), s = c.screen({ x, y }); return { x: r.left + s.x, y: r.top + s.y } }, [x, y]); await p.mouse.click(q.x, q.y); await p.waitForTimeout(250) }
const me = await p.evaluate(() => ({ x: game.sim.p.x, y: game.sim.p.y })); await at(me.x, me.y); await shot('menu'); await p.click('[data-do=here]'); await p.waitForTimeout(400); await shot('marked')
await p.click('#task-do'); await p.waitForTimeout(300); await shot('ruler'); await p.click('#go'); await p.waitForFunction(() => game.sim.act.kind === 'walk', null, { timeout: 15000 }).catch(() => errs.push('did not walk')); await p.waitForTimeout(900); await shot('walk')
await settle(); await say('你女儿喜欢什么样的石头？我小时候也爱捡石头，还被我妈骂过。'); await shot('after'); await p.click('#file'); await p.waitForTimeout(300); await shot('file'); await p.click('#shut')
await p.evaluate(() => { game.sim.act = { kind: 'sit' }; game.sim.will = 5 }); await p.waitForTimeout(2500); await shot('out')
await p.evaluate(() => { const s = game.sim; s.p = { x: 212, y: 412 }; s.team.out = true; s.team.p = { x: 208, y: 430 }; s.track.push({ t: s.t, x: 262, y: 200 }, { t: s.t, x: 222, y: 300 }, { t: s.t, x: 221, y: 366 }); s.pin({ x: 212, y: 412 }) }); await p.waitForSelector('#end.show', { timeout: 30000 }); await p.waitForTimeout(11500); await shot('end'); await p.evaluate(() => document.getElementById('end').scrollTo(0, 9999)); await p.waitForTimeout(500); await shot('end2')
console.log(await p.evaluate(() => document.getElementById('log').innerText)); console.log(await p.evaluate(() => document.getElementById('end-text').innerText)); console.log('errors', errs)
await b.close(); s.close(); process.exit(0)
