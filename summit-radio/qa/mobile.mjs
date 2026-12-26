// Every screen on common phones, upright, sideways and with the keyboard open: node qa/mobile.mjs
// Prints what is cut off, too small to tap, covered or wider than the screen.
import { chromium } from 'playwright'
import fs from 'node:fs'
import { serve } from '../dev/server.mjs'
const SIZES = { small: [360, 640, 300], se: [375, 667, 320], phone: [390, 844, 430], big: [430, 932, 500], 'land-small': [667, 375, 150], land: [844, 390, 170], pad: [768, 1024, 640] }
const only = process.argv.slice(2), s = await serve(0, '.cache/mobile'), b = await chromium.launch({ channel: 'chrome', args: ['--mute-audio'] }); fs.mkdirSync('qa/shots/mobile', { recursive: true }); let bad = 0
const look = () => {
  const out = [], W = innerWidth, H = innerHeight, seen = e => { const r = e.getBoundingClientRect(), c = getComputedStyle(e); return r.width > 0 && r.height > 0 && c.visibility !== 'hidden' && c.display !== 'none' && r }
  if (document.documentElement.scrollWidth > W + 1) out.push('页面比屏幕宽 ' + document.documentElement.scrollWidth)
  const sheet = !document.getElementById('sheet').hidden, root = sheet ? document.getElementById('sheet') : document.querySelector('.screen.show'), scrolls = e => { for (let x = e.parentElement; x; x = x.parentElement) if (/auto|scroll/.test(getComputedStyle(x).overflowY)) return true }
  for (const e of root.querySelectorAll('button,textarea')) {
    const r = seen(e); if (!r) continue; const name = e.id || e.textContent.trim().slice(0, 10) || e.className
    if (!scrolls(e) && (r.left < -1 || r.top < -1 || r.right > W + 1 || r.bottom > H + 1)) { out.push(`${name} 超出屏幕 ${[r.left, r.top, r.right, r.bottom].map(Math.round)}`); continue }
    if (Math.min(r.width, r.height) < 34) out.push(`${name} 太小 ${Math.round(r.width)}x${Math.round(r.height)}`)
    if (r.top >= 0 && r.bottom <= H && !e.disabled) { const t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); if (t && t !== e && !scrolls(e) && document.getElementById('menu').hidden && !e.contains(t) && !t.contains(e)) out.push(`${name} 被 ${t.id || t.className || t.tagName} 盖住`) }
    if (e.scrollWidth > e.clientWidth + 2 && e.tagName === 'BUTTON') out.push(`${name} 文字放不下`)
  }
  const small = new Set(); const w = document.createTreeWalker(root, 4); while (w.nextNode()) { const p = w.currentNode.parentElement; if (w.currentNode.textContent.trim() && seen(p) && parseFloat(getComputedStyle(p).fontSize) < 11) small.add((p.id || p.className || p.tagName) + ' ' + getComputedStyle(p).fontSize) } if (small.size) out.push('字太小 ' + [...small].slice(0, 4).join('、'))
  if (!sheet && root.id === 'desk') { const m = document.getElementById('chart').getBoundingClientRect(), t = document.getElementById('task').getBoundingClientRect(), l = document.getElementById('log').getBoundingClientRect(); if (!root.classList.contains('typing') && m.height && m.bottom - t.bottom < 90) out.push('地图只剩 ' + Math.round(m.bottom - t.bottom)); if (l.height < (root.classList.contains('typing') || !document.getElementById('ideas').hidden ? 28 : 60)) out.push('对话只剩 ' + Math.round(l.height)) }
  return out
}
await Promise.all(Object.entries(SIZES).filter(([n]) => !only.length || only.includes(n)).map(async ([n, [w, h, kb]]) => {
  const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }), p = await c.newPage(); p.on('pageerror', e => { bad++; console.log(n, '报错', e.message) })
  const view = async t => { await p.waitForTimeout(350); const r = await p.evaluate(look); bad += r.length; if (r.length) console.log(n, t, r.join(' | ')); await p.screenshot({ path: `qa/shots/mobile/${n}-${t}.jpg`, type: 'jpeg', quality: 80 }) }, step = async (t, f) => { try { await f() } catch (e) { bad++; console.log(n, t, '没走通', e.message.split('\n')[0].slice(0, 140)) } }
  await p.goto(s.url + '?seed=5&practice&speed=3'); await p.waitForTimeout(900); await view('1首页'); await p.tap('.case'); await p.waitForSelector('#lesson-ok'); await view('2说明'); await p.tap('#lesson-ok'); await p.waitForSelector('#answer.on', { timeout: 20000 }); await view('3接听'); await p.tap('#answer'); await p.waitForTimeout(3500); await view('4通话')
  await step('举例', async () => { await p.tap('#ideas-open', { timeout: 3000 }); await view('5举例'); await p.tap('#ideas button', { timeout: 3000 }); await p.waitForTimeout(200) })
  await step('输入法', async () => { await p.tap('#say', { timeout: 3000 }); await p.setViewportSize({ width: w, height: kb }); await view('6输入法'); const f = await p.evaluate(() => { const r = document.getElementById('say').getBoundingClientRect(); return document.activeElement.id === 'say' && r.top >= 0 && r.bottom <= innerHeight }); if (!f) { bad++; console.log(n, '输入法打开时看不到输入框') } await p.tap('#go', { timeout: 3000 }); await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(2500) })
  if (n === 'phone') await step('苹果输入法', async () => {
    // Safari keeps the page as it is and only reports a smaller visible part, slid down a little.
    await p.tap('#say', { timeout: 3000 }); await p.evaluate(() => { Object.defineProperty(visualViewport, 'height', { value: 430, configurable: true }); Object.defineProperty(visualViewport, 'offsetTop', { value: 60, configurable: true }); visualViewport.dispatchEvent(new Event('resize')) }); await p.waitForTimeout(300); const r = await p.evaluate(() => { const d = document.getElementById('desk').getBoundingClientRect(), g = document.getElementById('go').getBoundingClientRect(); return [d.top, d.bottom, g.bottom].map(Math.round) }); if (r[0] !== 60 || r[1] !== 490 || r[2] > 490) { bad++; console.log(n, '苹果输入法位置不对', r) } await p.screenshot({ path: 'qa/shots/mobile/phone-6苹果.jpg', type: 'jpeg', quality: 80 })
    await p.evaluate(() => { delete visualViewport.height; delete visualViewport.offsetTop; document.getElementById('say').blur(); visualViewport.dispatchEvent(new Event('resize')) }); await p.waitForTimeout(400); if (await p.evaluate(() => document.getElementById('desk').classList.contains('typing') || !!document.getElementById('desk').style.height)) { bad++; console.log(n, '收起输入法后布局没有恢复') }
  })
  await step('地图菜单', async () => { const q = await p.evaluate(() => { const c = game.chart, r = c.c.getBoundingClientRect(), v = c.screen({ x: 262, y: 200 }); return { x: r.left + v.x, y: r.top + v.y } }); await p.touchscreen.tap(q.x, q.y); await view('7地图菜单'); await p.tap('[data-do=here]', { timeout: 3000 }); await view('8标好位置') })
  await step('大地图', async () => { if (await p.locator('#grow').isVisible()) { await p.tap('#grow', { timeout: 3000 }); await view('9大地图'); await p.tap('#grow', { timeout: 3000 }) } })
  await step('闪灯时的按钮', async () => { await p.evaluate(() => { const m = game.sim; m.team.out = true; m.pin({ x: 212, y: 410 }); document.getElementById('flash').hidden = false }); await view('10按钮最多') })
  await step('档案', async () => { await p.tap('#file', { timeout: 3000 }); await view('11档案'); await p.tap('#shut'); await p.tap('#book', { timeout: 3000 }); await view('12怎么玩'); await p.tap('#shut'); await p.tap('#pause', { timeout: 3000 }); await view('13暂停'); await p.tap('#resume') })
  await step('大风', async () => { await p.evaluate(() => { game.sim.nextGale = 0 }); await p.waitForSelector('#quick .halt', { timeout: 15000 }); await view('14大风') })
  await step('结局', async () => { await p.evaluate(() => { const m = game.sim; m.p = { x: 212, y: 412 }; m.team.p = { x: 208, y: 430 }; m.pin({ x: 212, y: 412 }) }); await p.waitForSelector('#end.show', { timeout: 30000 }); await p.waitForTimeout(3500); await view('15结局'); await p.evaluate(() => { const e = document.getElementById('end'); e.scrollTop = e.scrollHeight }); await view('16结局下半'); for (const id of ['again', 'home', 'keep']) if (!await p.locator('#' + id).isVisible()) { bad++; console.log(n, id, '看不到') } })
  await c.close()
}))
console.log('问题', bad); await b.close(); s.close(); process.exit(0)
