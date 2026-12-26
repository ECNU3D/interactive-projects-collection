// Records the real game, picture and sound: node film/record.mjs <scene> [seed]
// Out: .cache/film/<scene>.mp4 (1920x1080, 30 fps), <scene>.webm (sound), <scene>.json (what happened when)
import { chromium } from 'playwright'
import fs from 'node:fs'
import { spawn } from 'node:child_process'
import { serve } from '../dev/server.mjs'
import { scenes } from './scenes.mjs'
const FF = 'C:/Users/shang/zheyu/视频克隆/tools/ffmpeg/bin/ffmpeg.exe', [name, seed = '5'] = process.argv.slice(2), S = scenes[name], dir = '.cache/film'; fs.mkdirSync(dir, { recursive: true })
const phone = !!S.phone, css = phone ? { width: 390, height: 844 } : { width: 1200, height: 675 }, k = phone ? 1280 / 844 : 1.6, out = { w: Math.round(css.width * k / 2) * 2, h: Math.round(css.height * k / 2) * 2 }
const s = await serve(0, '.cache/film-' + name), b = await chromium.launch({ channel: 'chrome', args: ['--autoplay-policy=no-user-gesture-required', '--hide-scrollbars', `--force-device-scale-factor=${k}`] })
const p = await (await b.newContext({ viewport: css, deviceScaleFactor: k, hasTouch: phone, isMobile: phone })).newPage(), marks = [], audio = fs.createWriteStream(`${dir}/${name}.webm`); let t0 = 0, a0 = 0
await p.exposeFunction('__sound', x => { audio.write(Buffer.from(x, 'base64')) }); await p.exposeFunction('__soundAt', t => { a0 = t }); await p.exposeFunction('__seen', (t, kind, text) => { marks.push([+(t / 1000 - t0).toFixed(2), kind, text]) })
await p.addInitScript(saved => {
  if (saved) localStorage.setItem('summit-radio', saved)
  // The sound the player hears, copied off the last node.
  const wait = setInterval(() => { if (!globalThis.tap) return; clearInterval(wait); const d = tap.ctx.createMediaStreamDestination(); tap.lim.connect(d); const r = new MediaRecorder(d.stream, { mimeType: 'audio/webm;codecs=opus', audioBitsPerSecond: 192000 }); let line = Promise.resolve(); r.ondataavailable = e => { line = line.then(async () => { const u = new Uint8Array(await e.data.arrayBuffer()); let t = ''; for (let i = 0; i < u.length; i += 8192) t += String.fromCharCode(...u.subarray(i, i + 8192)); await __sound(btoa(t)) }) }; r.onstart = () => __soundAt(Date.now()); r.start(500); globalThis.__stop = () => new Promise(ok => { r.onstop = () => line.then(ok); r.stop() }) }, 30)
  addEventListener('DOMContentLoaded', () => {
    const c = document.createElement('div'); c.id = 'cursor'; c.style.cssText = 'position:fixed;z-index:99;left:0;top:0;width:22px;height:22px;pointer-events:none;transition:transform .05s linear;display:none'; c.innerHTML = '<svg viewBox="0 0 22 22" width="22"><path d="M3 2l15 9-7 1.5L7.500 19z" fill="#fff" stroke="#111" stroke-width="1.6" stroke-linejoin="round"/></svg>'; document.body.append(c)
    addEventListener('mousemove', e => { c.style.display = 'block'; c.style.transform = `translate(${e.clientX}px,${e.clientY}px)` }, true); addEventListener('mousedown', () => { c.animate([{ scale: 1 }, { scale: .7 }, { scale: 1 }], 220) }, true)
    new MutationObserver(l => l.forEach(m => m.addedNodes.forEach(n => { if (n.classList?.contains('msg')) setTimeout(() => __seen(Date.now(), n.className.split(' ')[1], n.innerText.replace(/\s+/g, ' ')), n.classList.contains('him') ? 3500 : 60, 0) }))).observe(document.getElementById('log'), { childList: true })
    let last = ''; new MutationObserver(() => { const t = document.getElementById('task-what').textContent; if (t !== last) __seen(Date.now(), 'task', last = t) }).observe(document.getElementById('task-what'), { childList: true, characterData: true, subtree: true })
  })
}, S.saved ? JSON.stringify(S.saved) : null)
await p.goto(s.url + `?seed=${seed}${S.query || ''}`); await p.waitForTimeout(900)
// ---- frames: each one is held until the next arrives ----
const ff = spawn(FF, ['-y', '-v', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-r', '30', '-i', '-', '-vf', `scale=${out.w}:${out.h}:out_color_matrix=bt709,format=yuv420p`, '-c:v', 'h264_nvenc', '-preset', 'p5', '-cq', '17', '-b:v', '0', '-g', '30', `${dir}/${name}.mp4`], { stdio: ['pipe', 'inherit', 'inherit'] })
const cdp = await p.context().newCDPSession(p); let held = null, n = 0, got = 0
const upto = t => { const want = Math.round((t - t0) * 30); while (held && n < want) { ff.stdin.write(held); n++ } }
cdp.on('Page.screencastFrame', f => { const t = f.metadata.timestamp; if (!t0) t0 = t; upto(t); held = Buffer.from(f.data, 'base64'); got++; cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => { }) })
await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 93, maxWidth: out.w, maxHeight: out.h, everyNthFrame: 1 })
// ---- hands ----
let at = { x: css.width / 2, y: css.height * .7 }
const sleep = ms => p.waitForTimeout(ms), H = {
  p, sleep, mark: t => marks.push([+(Date.now() / 1000 - t0).toFixed(2), 'mark', t]), state: () => p.evaluate(() => { const s = game.sim; return { over: !!s.over, what: document.getElementById('task-what').textContent, go: !document.getElementById('task-do').hidden, urgent: !!document.querySelector('#quick .halt') && s.act.kind !== 'walk', walk: s.act.kind === 'walk', edge: s.act.kind === 'walk' && !!s.edge, busy: game.talk.busy || game.speaking > 0 || s.queue.length > 0 || !!s.gale, near: s.view().map(v => ({ x: v.at.x, y: v.at.y, d: v.d }))[0], out: s.act.kind === 'out', goal: game.duty.goal && { x: game.duty.goal.x, y: game.duty.goal.y } } }),
  async move(x, y) { const a = at, m = phone ? 1 : 16; for (let i = 1; i <= m; i++) { const e = i / m, q = e * e * (3 - 2 * e); await p.mouse.move(a.x + (x - a.x) * q, a.y + (y - a.y) * q); if (!phone) await sleep(14) } at = { x, y } },
  async click(sel) { const l = p.locator(sel).first(), r = await l.boundingBox({ timeout: 2500 }).catch(() => null); if (!r) return false; await H.move(r.x + r.width / 2, r.y + r.height / 2); await sleep(120); await p.mouse.click(at.x, at.y); return true },
  async type(t, pace = 95) { await H.click('#say'); for (const c of t) { await p.keyboard.insertText(c); await sleep(pace * (.6 + Math.random() * .8)) } await sleep(350) },
  async say(t, pace) { if (t) await H.type(t, pace); await H.click('#go') },
  async spot(q, item = 'here') { await p.evaluate(q => { document.getElementById('menu').hidden = true; game.chart.go({ x: q.x, y: q.y }) }, q); await sleep(1300); const c = await p.evaluate(q => { const c = game.chart, r = c.c.getBoundingClientRect(), s = c.screen(q); return { x: r.left + s.x, y: r.top + s.y } }, q); await H.move(c.x, c.y); await sleep(200); await p.mouse.click(c.x, c.y); await sleep(650); return H.click(`[data-do=${item}]`) },
  async quiet(max = 40000, still = 900) { const T = Date.now(); let ok = 0; while (Date.now() - T < max && ok < still) { const v = await H.state(); if (v.over) return v; ok = v.busy || v.walk ? 0 : ok + 300; await sleep(300) } return H.state() }
}
try { await S.run(H) } catch (e) { console.log('scene stopped:', e.message.slice(0, 300)) }
await sleep(400); upto(Date.now() / 1000); await cdp.send('Page.stopScreencast').catch(() => { }); await p.evaluate(() => globalThis.__stop?.()).catch(() => { }); ff.stdin.end(); await new Promise(r => ff.on('close', r)); audio.end()
fs.writeFileSync(`${dir}/${name}.json`, JSON.stringify({ len: n / 30, sound: +(a0 / 1000 - t0).toFixed(3), marks: marks.sort((a, b) => a[0] - b[0]) }, null, 0).replace(/\],\[/g, '],\n[')); fs.writeFileSync(`${dir}/${name}-end.txt`, await p.evaluate(() => document.getElementById('end-text').innerText).catch(() => ''))
console.log(name, 'len', (n / 30).toFixed(1), 'pictures', got, 'per second', (got / (n / 30)).toFixed(1), 'sound from', (a0 / 1000 - t0).toFixed(2)); await b.close(); s.close(); process.exit(0)
