// The finished package under /toy/<slug>/ with a stand-in for the platform SDK.
// The model behind llmChat is the real one, called on this machine only.
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { chromium } from 'playwright'
import { ask } from './deepseek.mjs'
import { pack } from '../build.mjs'
await pack('.cache/toy-video', { rule: { free: 2, follow: 1, triple: 2, video: 'BV1xx411c7mD', space: '1' } })
const T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2' }, missing = []
const server = http.createServer((q, r) => { const u = new URL(q.url, 'http://x').pathname, video = u.startsWith('/toy/video/'), f = path.join(video ? '.cache/toy-video' : 'dist/toy', u.replace(/^\/toy\/(test|video)\//, '') || 'index.html'); if (!/^\/toy\/(test|video)\//.test(u) || !fs.existsSync(f)) { missing.push(u); r.writeHead(404); return r.end() } r.writeHead(200, { 'content-type': T[path.extname(f)] || '' }); r.end(fs.readFileSync(f)) }); await new Promise(o => server.listen(0, '127.0.0.1', o))
const base = `http://127.0.0.1:${server.address().port}/toy/test/`, b = await chromium.launch({ channel: 'chrome', args: ['--mute-audio', '--autoplay-policy=no-user-gesture-required'] }), out = [], note = (n, ok, x = '') => { out.push(ok); console.log(ok ? '通过' : '失败', n, x) }
const MOCK = `(()=>{const calls=globalThis.__calls=[];const has=n=>!globalThis.__off?.includes(n);globalThis.toy={isSupport:async n=>has(n),onContainerChange:f=>f({safeArea:{top:40,bottom:20,left:0,right:0}}),setContainerMode:async o=>calls.push(['mode',o]),onPageClose:f=>{globalThis.__close=f},getAuthorRelation:async()=>{calls.push(['relation']);return globalThis.__relation||{status:'ok',data:{isFollowing:!!globalThis.__follow}}},getVideoUserActions:async o=>{calls.push(['acts',o]);const a=globalThis.__acts||[0,0,0];return{items:[{status:'ok',liked:!!a[0],coinCount:a[1],favorited:!!a[2]}]}},navigate:async o=>{calls.push(['navigate',o])},getCloudStorage:async k=>({best:globalThis.__cloud||'',day:globalThis.__day||''}),setCloudStorage:async o=>{calls.push(['cloud',o])},submitScore:async o=>{calls.push(['score',o])},saveImageToAlbum:async o=>{calls.push(['album',o.base64Data.length])},checkInputSafety:async o=>{calls.push(['safe',o]);const s=globalThis.__safe?.shift();if(s==='login')throw Object.assign(Error('login'),{type:'not_logged_in'});if(s==='busy')throw Object.assign(Error('busy'),{type:'http_error',code:307044});return{passed:!s,status:s||'ok'}},llmChat:async o=>{calls.push(['llm',o]);const e=globalThis.__fail?.shift();if(e)throw Object.assign(Error(e[1]||e[0]),{llmCode:e[0]});return JSON.parse(await __model(JSON.stringify(o)))}}})()`
const day = n => `globalThis.__day=JSON.stringify({day:new Date(Date.now()+288e5).toISOString().slice(0,10),used:${n}});globalThis.__cloud='{"chen":{"score":1,"n":2}}';`
async function open(init = '', site = base) {
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }), p = await c.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message))
  await p.exposeFunction('__model', async s => JSON.stringify(await ask(JSON.parse(s).messages, { maxTokens: 2048 }))); await p.route('**/toy-sdk.js', r => r.fulfill({ contentType: 'text/javascript', body: MOCK })); await p.addInitScript(init); await p.goto(site); await p.waitForTimeout(900); return p
}
const start = async p => { await p.click('.case'); await p.click('#lesson-ok').catch(() => { }); await p.waitForSelector('#answer.on', { timeout: 20000 }); await p.click('#answer'); await p.waitForTimeout(4500) }, say = async (p, t, ms = 4500) => { await p.fill('#say', t); await p.click('#go'); await p.waitForTimeout(ms) }, text = p => p.evaluate(() => document.getElementById('log').innerText)
const jobs = {
  async 局数() {
    const p = await open(day(1)); note('首页写着剩余局数', /还能和 AI 通话 1 局/.test(await p.innerText('#more'))); await start(p); note('没说话时不扣局数', !await p.evaluate(() => __calls.some(c => c[0] === 'cloud' && c[1].day))); await say(p, '你身边有什么？', 7000)
    note('他回话后扣一局', await p.evaluate(() => __calls.filter(c => c[0] === 'cloud' && c[1].day).map(c => JSON.parse(c[1].day).used).join()) === '2'); await say(p, '你叫什么？', 6000); note('同一局只扣一次', await p.evaluate(() => __calls.filter(c => c[0] === 'cloud' && c[1].day).length) === 1)
  },
  async 局数用完() {
    const p = await open(day(2)); await p.click('.case'); await p.waitForSelector('#job-plain'); note('局数用完时有说明', /局数用完了/.test(await p.innerText('#paper'))); await p.click('#job-video'); note('正式包的按钮打开介绍视频', await p.evaluate(() => __calls.some(c => c[0] === 'navigate' && c[1].id === 'BV1E9SVz7Eoj'))); await p.screenshot({ path: 'qa/shots/toy-quota.jpg', type: 'jpeg', quality: 88 })
    await p.evaluate(() => { __follow = true }); await p.click('#job-check'); await p.waitForSelector('#job-go'); note('关注后多一局', /通话 1 局/.test(await p.innerText('#paper')))
    const q = await open(day(2)); await q.click('.case'); await q.click('#job-plain'); await q.waitForSelector('#answer.on', { timeout: 20000 }); await q.click('#answer'); await q.waitForTimeout(4500); await say(q, '你身边有什么？', 5000); note('局数用完也能继续玩，而且不调用 AI', await q.locator('.msg.him').count() > 1 && !await q.evaluate(() => __calls.some(c => c[0] === 'llm')))
  },
  async 三连加局数() {
    const p = await open(day(3) + 'globalThis.__follow=true;globalThis.__acts=[1,0,1]', base.replace('/test/', '/video/')); await p.click('.case'); await p.waitForSelector('#job-video'); note('写明还差哪一项', /还没有投币/.test(await p.innerText('#paper'))); await p.click('#job-video'); note('按钮打开绑定的视频', await p.evaluate(() => __calls.some(c => c[0] === 'navigate' && c[1].type === 'video' && c[1].id === 'BV1xx411c7mD'))); await p.screenshot({ path: 'qa/shots/toy-quota-video.jpg', type: 'jpeg', quality: 88 })
    await p.evaluate(() => { __acts = [1, 1, 1] }); await p.click('#job-check'); await p.waitForSelector('#job-go'); note('三连后多两局', /通话 2 局/.test(await p.innerText('#paper'))); await p.click('#job-go'); await p.waitForSelector('#answer.on', { timeout: 20000 }); note('加了局数就能接着玩', true)
  },
  async 查不到关注() { const p = await open(day(2) + `globalThis.__relation={status:'unavailable'}`); await p.click('.case'); await p.waitForSelector('#job-plain'); note('查不到时有说明，也不多给局数', /没有查到/.test(await p.innerText('#paper')) && !await p.locator('#job-go').count()) },
  async 正常通话() { const p = await open(); await start(p); const n = await p.locator('.msg.him').count(); await say(p, '我听得见你，你身边有什么？', 7000); const c = await p.evaluate(() => __calls.filter(x => x[0] === 'llm').map(x => ({ n: x[1].messages.length, chars: JSON.stringify(x[1].messages).length, max: x[1].maxTokens, model: x[1].model })))
    note('用平台接口得到回话', await p.locator('.msg.him').count() > n && c.length > 0, JSON.stringify(c[0])); note('安全区生效', await p.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--safe-top')) === '40px'); note('没有页面报错', !p.errs.length, p.errs.join()); await p.screenshot({ path: 'qa/shots/toy-call.jpg', type: 'jpeg', quality: 85 }) },
  async 未登录() { const p = await open(`globalThis.__fail=[['not_login','请先登录']]`); await start(p); await say(p, '你好', 2500); note('未登录会提示并暂停', /登录 B 站/.test(await text(p)) && await p.locator('#sheet').isVisible()); await p.click('#resume'); await say(p, '你身边有什么？', 7000); note('登录后能接着玩', await p.locator('.msg.him').count() > 1) },
  async 内容被拒() { const p = await open(`globalThis.__fail=[['content_rejected','']]`); await start(p); await say(p, '测试', 3000); note('内容被拒会提示换说法', /换个说法/.test(await text(p))) },
  async 额度用完() { const p = await open(`globalThis.__fail=[['up_quota_exceeded','[ToySDK] 今日次数已用完']]`); await start(p); await say(p, '你身边有什么？', 6500); const t = await text(p); note('额度用完换成简易应答', /简易应答/.test(t) && !/ToySDK/.test(t) && await p.locator('.msg.him').count() > 1); },
  async 输入检测() {
    const p = await open(`globalThis.__safe=['rejected','unavailable','busy','login']`); await start(p); const mine = () => p.locator('.msg.me').count(), llm = () => p.evaluate(() => __calls.filter(c => c[0] === 'llm' && /测试句子/.test(JSON.stringify(c[1]))).length)
    for (const [k, w] of [['不通过', /不能发送/], ['没检测成', /暂时检查不了/], ['太频繁', /发得太快/], ['没登录', /登录 B 站以后才能自己打字/]]) { await say(p, '测试句子一', 1200); note('输入检测' + k + '时不显示也不传给 AI', w.test(await text(p)) && !await mine() && !await llm() && await p.inputValue('#say') === '测试句子一') }
    await say(p, '测试句子二，你身边有什么？', 6000); note('检测通过后才发出去', await mine() === 1 && await llm() > 0 && await p.evaluate(() => __calls.filter(c => c[0] === 'safe').at(-1)[1].text) === '测试句子二，你身边有什么？')
    const n = await p.evaluate(() => __calls.filter(c => c[0] === 'safe').length); await p.fill('#say', ''); await p.click('#ideas-open'); await p.click('#ideas button'); await p.click('#go'); await p.waitForTimeout(500); note('自带的例句不用检测', await mine() === 2 && await p.evaluate(() => __calls.filter(c => c[0] === 'safe').length) === n)
    const q = await open(`globalThis.__off=['checkInputSafety']`); await start(q); await say(q, '测试句子三', 1000); note('没有检测接口时不放行', !await q.locator('.msg.me').count())
  },
  async 断网重试() { const p = await open(`globalThis.__fail=[['vendor_error',''],['vendor_error','']]`); await start(p); await say(p, '你身边有什么？', 13000); note('失败两次后自动接上', /重新呼叫/.test(await text(p)) && await p.locator('.msg.him').count() > 1) },
  async 没有AI() { const p = await open(`globalThis.__off=['llmChat']`); note('没有接通 AI 时首页有说明', /没有接通 AI/.test(await p.innerText('#mode'))); await start(p); await say(p, '你身边有什么？', 5000); note('没有 AI 也能对话', await p.locator('.msg.him').count() > 1) },
  async 云存档() { const p = await open(`globalThis.__cloud='{"chen":{"score":1500,"good":true,"n":2}}'`); note('云存档解锁第二通', await p.locator('.case:nth-child(2)').isEnabled() && /已救回/.test(await p.innerText('.case'))); await p.click('#credits'); note('制作说明写了配乐作者和授权', /Scott Buckley[\s\S]*CC BY 4\.0/.test(await p.innerText('#paper'))) }
}
await Promise.all(Object.entries(jobs).map(([n, f]) => f().catch(e => note(n, false, e.message.slice(0, 200))))); note('没有缺失文件', !missing.filter(m => !/favicon/.test(m)).length, missing.join())
await b.close(); server.close(); process.exit(out.every(Boolean) ? 0 : 1)
