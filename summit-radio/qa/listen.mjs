// Records what the page really plays, for level checks. node qa/listen.mjs
import { chromium } from 'playwright'
import fs from 'node:fs'
import { serve } from '../dev/server.mjs'
const s = await serve(0, '.cache/listen'), b = await chromium.launch({ channel: 'chrome', args: ['--autoplay-policy=no-user-gesture-required', '--mute-audio'] }), p = await b.newPage({ viewport: { width: 390, height: 844 } }); fs.mkdirSync('.cache/listen-out', { recursive: true })
const rec = async (name, sec, during) => { await p.evaluate(() => { const d = tap.ctx.createMediaStreamDestination(); tap.lim.connect(d); globalThis.mr = new MediaRecorder(d.stream, { audioBitsPerSecond: 128000 }); globalThis.parts = []; mr.ondataavailable = e => parts.push(e.data); mr.start(500) }); await during?.(); await p.waitForTimeout(sec * 1000); const x = await p.evaluate(async () => { const done = new Promise(r => mr.onstop = r); mr.stop(); await done; const a = new Uint8Array(await new Blob(parts).arrayBuffer()); let t = ''; for (let i = 0; i < a.length; i += 8000) t += String.fromCharCode(...a.subarray(i, i + 8000)); return btoa(t) }); fs.writeFileSync(`.cache/listen-out/${name}.webm`, Buffer.from(x, 'base64')) }
await p.goto(s.url + '?seed=3'); await p.waitForTimeout(600); await p.mouse.click(200, 60); await p.waitForTimeout(2500); await rec('1-title', 5)
await rec('2-hook', 9, () => p.click('.case')); await p.waitForSelector('#answer.on'); await rec('3-open', 7, () => p.click('#answer')); await rec('4-quiet', 6)
await rec('5-gust', 9, () => p.evaluate(() => { game.sim.nextGale = 0; game.sim.beat = -99 }))
await rec('6-found', 9, () => p.evaluate(() => { const s = game.sim; s.queue.length = 0; s.end('found') })); await p.waitForSelector('#end.show'); await rec('7-end', 9); await b.close(); s.close()
process.exit(0)
