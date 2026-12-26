// A first-time player who only does what the line above the map says.
// node qa/novice.mjs <case> <seed> [speed]
import { chromium } from 'playwright'
import fs from 'node:fs'
import { serve } from '../dev/server.mjs'
const [id = 'chen', seed = '1', speed = '6'] = process.argv.slice(2), tag = `novice-${id}-s${seed}`, s = await serve(0, '.cache/play-' + tag), b = await chromium.launch({ channel: 'chrome', args: ['--autoplay-policy=no-user-gesture-required', '--mute-audio'] }), p = await b.newPage({ viewport: { width: 390, height: 844 } }), errs = []; p.on('pageerror', e => errs.push(e.message))
await p.goto(s.url + `?seed=${seed}&speed=${speed}`); if (id !== 'chen') { await p.evaluate(() => localStorage.setItem('summit-radio', JSON.stringify({ chen: { n: 1, score: 1 }, lin: { n: 1, score: 1 } }))); await p.reload() } await p.waitForTimeout(600)
await p.click(`.case:nth-child(${{ chen: 1, lin: 2, he: 3 }[id]})`); await p.click('#lesson-ok', { timeout: 1500 }).catch(() => { }); await p.waitForSelector('#answer.on'); await p.click('#answer')
const st = () => p.evaluate(() => { const s = game.sim; return { over: !!s.over, what: document.getElementById('task-what').textContent, go: !document.getElementById('task-do').hidden, urgent: !!document.querySelector('#quick .halt') && s.act.kind !== 'walk', walk: s.act.kind === 'walk', edge: s.act.kind === 'walk' && !!s.edge, busy: game.talk.busy || game.speaking > 0 || s.queue.length > 0 || !!s.gale, warm: s.warm > 0, light: s.light != null && !s.real2, x: s.p.x, y: s.p.y, label: document.getElementById('task-do').textContent, near: s.view().map(v => ({ x: v.at.x, y: v.at.y, d: v.d }))[0], out: s.act.kind === 'out', team: s.team.out } })
const say = async t => { if (t) await p.fill('#say', t); await p.click('#go') }, nap = ms => p.waitForTimeout(ms / speed), CHAT = ['我叫小周，今晚我值班。你先别急，我一直在。', '你要是困了就跟我说话，我给你讲我第一次值班睡着被骂的事。', '等你下来，我请你吃牛肉面，加两个蛋。', '救援队在往你那儿走，把头灯朝下坡照，动动脚别停。', '你下来以后第一件事想干什么？'], GO = { chen: ['小满还在等你的石头，站起来，我陪你走。', '你造桥也是一段一段来的，下一段只有几十步，起来。', '回去你自己打电话给小满，我把线接好。站起来。', '左手没知觉也没关系，腿能走就行。起来，我数到三。'], lin: ['阿澈在等你，他说欠你一顿火锅。站起来。', '外婆的电话我没打，你下来自己跟她讲。起来。', '你滑雪摔了多少次都起来了，再来一次。', '我今晚哪儿也不去，就在这儿听你走。站起来。'], he: ['你教过我值班的人不能先挂，你也别先挂。站起来。', '周放要是在，会让你坐在这儿吗？起来。', '下个月新来的六个向导等着你教，我教不了。站起来。', '手表明年开春我陪你上来找，你得带路。先起来走这一段。'] }[id]
const mark = async q => { await p.evaluate(q => { document.getElementById('menu').hidden = true; game.chart.to = null; game.chart.x = q.x; game.chart.y = q.y - 20; game.chart.clamp() }, q); const c = await p.evaluate(q => { const c = game.chart, r = c.c.getBoundingClientRect(), s = c.screen(q); return { x: r.left + s.x, y: r.top + s.y } }, q); await p.mouse.click(c.x, c.y); await p.waitForTimeout(80); if (!await p.locator('[data-do=here]').isVisible()) { await p.mouse.click(c.x, c.y); await p.waitForTimeout(80) } await p.click('[data-do=here]', { timeout: 1000 }).catch(() => errs.push('mark failed')); }
const ASK = ['你身边现在能看见什么？', '脚下是雪、是冰还是石头？附近有旗子吗？', '你转一圈看看，有没有竹竿、石头或者绳子？']; let found = 0, ask = 0, up = 0, fixed = 0, chat = 0, flashed = false, warmed = false, steps = {}, askLoc = 0; const T0 = Date.now()
while (Date.now() - T0 < 240000) {
  const v = await st(); if (v.over) break
  if (v.urgent || v.edge) { await nap(1800); await p.click('#quick .halt').catch(() => { }); await nap(2500); continue }
  if (v.out) { await p.click('#quick button').catch(() => { }); await nap(2500); continue }
  if (v.busy || v.walk) { await nap(400); continue }
  await nap(6000); const w = await st(); if (w.over || w.busy || w.walk || w.what !== v.what) continue
  steps[w.what] = (steps[w.what] || 0) + 1
  if (w.warm && !warmed) { warmed = true; await say('别脱，把拉链拉好，那是错觉。'); await nap(1200); continue }
  if (w.light && w.team && !flashed) { flashed = true; await say('你先别动，盯着那盏灯，我让救援队闪灯。'); await p.click('#flash'); await nap(1200); continue }
  if (/站起来/.test(w.what)) { await say(GO[up++ % 4]); await nap(1200); continue }
  if (/没有闪/.test(w.what)) { await say('那盏灯不是救援队，别过去，听我的。'); await nap(1200); continue }
  if (/弄清|重新找/.test(w.what)) {
    if (!w.near && w.go && steps[w.what] % 2 === 0) { found++; await p.click('#task-do').catch(() => { }); await nap(1200); continue }
    if (!w.near || askLoc++ % 2 === 0) { await say(steps[w.what] === 1 && !/重新/.test(w.what) ? '听到了，我是营地值班的小周。你身边有什么？' : ASK[ask++ % 3]); await nap(1200); continue }
    if (w.near) await mark(w.near); continue
  }
  if (/对一对/.test(w.what) && w.near) { const goal = await p.evaluate(() => game.duty.goal); if (Math.hypot(goal.x - w.near.x, goal.y - w.near.y) > 1) { fixed++; await mark(w.near); continue } }
  if (w.go) { if (!await p.click('#task-do', { timeout: 1200 }).then(() => 1, () => 0)) continue; await p.waitForTimeout(60); if (await p.inputValue('#say')) await say(); await nap(1200); continue }
  await say(CHAT[chat++ % CHAT.length]); await nap(5000)
}
await p.waitForSelector('#end.show', { timeout: 15000 }).catch(() => errs.push('no ending')); await p.waitForTimeout(3500); await p.screenshot({ path: `qa/shots/${tag}-end.jpg`, type: 'jpeg' })
const o = await p.evaluate(() => ({ over: game.sim.over, real: game.sim.real, count: game.sim.count, log: [...document.getElementById('log').children].map(e => [...e.children].map(x => x.textContent).join(' ')).join('\n'), end: document.getElementById('end-text').innerText })); fs.writeFileSync(`qa/runs/${tag}.txt`, o.log + '\n----\n' + o.end)
console.log(`${tag}: ${o.over?.kind} ${(o.real / 60).toFixed(1)}分 说${o.count.sent}\n 提示 ${JSON.stringify(steps)}\n ${o.end.split('\n').slice(1).join(' ')}\n 改标${fixed} 测向${found} 调用${s.spent.calls} 新输入${s.spent.input - s.spent.cached} 缓存${s.spent.cached} 输出${s.spent.output} 平时价${(((s.spent.input - s.spent.cached) + s.spent.cached * .02 + s.spent.output * 4) / 1e4).toFixed(1)}分 错误 ${errs}`); await b.close(); s.close(); process.exit(0)
