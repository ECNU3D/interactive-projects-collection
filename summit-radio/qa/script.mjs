// A fixed-route officer. Its idea of where he is carries an error in metres,
// so one number stands for how well someone plays.
// node qa/script.mjs <case> <seed> <error> [quiet]
import fs from 'node:fs'
import { Sim } from '../src/sim.js'
import { Talk } from '../src/talk.js'
import { caseOf } from '../src/cases.js'
import { place, dist, GATE, nearRope } from '../src/mountain.js'
import { ruler } from '../src/nav.js'
import { shoutLine } from '../src/lines.js'
import { ask, spent } from './deepseek.mjs'
const [id = 'chen', seed = '1', err = '6'] = process.argv.slice(2), c = caseOf(id), sim = new Sim(c, +seed), talk = new Talk(sim, m => ask(m, { thinking: false })), E = +err
fs.mkdirSync('qa/runs', { recursive: true }); const log = [], file = `qa/runs/${id}-${seed}-e${err}.txt`, out = s => { log.push(s); fs.writeFileSync(file, log.join('\n')) }
const clock = () => { const m = Math.floor(c.clock + sim.t); return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}` }
const vit = () => `[t${sim.t.toFixed(0)} r${sim.real.toFixed(0)}s 温${sim.temp.toFixed(1)} 氧${sim.o2.toFixed(0)} 清${sim.clarity.toFixed(0)} 志${sim.will.toFixed(0)} 静${sim.calm.toFixed(0)} 信${sim.trust.toFixed(0)} 电${sim.battery.toFixed(0)} @${sim.p.x | 0},${sim.p.y | 0} ${sim.act.kind}]`
const WAY = ['wand-2', 'wand-3', 'wand-4', 'wand-5', 'wand-6', 'anchor'].map(place), LOW = [{ x: GATE - 3, y: 372 }, { x: 200, y: 412 }]
const PEP = { chen: ['小满在等你的石头，你右边口袋里那块。我陪你走到底。', '你造桥的时候也是一段一段来的，这也是一座桥，我在这头给你报数。', '全营地的人都知道你在上面了，三个人正往上走。', '你到了以后，自己打电话给小满，我把线接好。'], lin: ['阿澈在营地等你，他说欠你一顿火锅。', '外婆的电话我没打，你下来自己跟她讲。', '你比谁都会往下滑，今天我们慢慢走一次。', '别自己走，你走我就看不见你了，你在我图上是一个点，我不想丢。'], he: ['你教我的，值班的人不能先挂。你也别先挂。', '周放要是在，会让你坐在这儿吗？', '那块表明年开春我陪你上来找，你得带路。', '下个月新来的六个向导还等着你教，我教不了。'] }[id]
let again = 0, ask0 = 0, pep = 0, alarm = null, last = '', turns = 0, tries = 0, beats = [], bad = 0, walkFail = 0
const T0 = Date.now()
function drain() { for (const r of sim.radio.splice(0)) { out(`${clock()} ${r.from === 'him' ? '他(喊)' : r.from}: ${r.from === 'him' ? shoutLine(r, sim.rng) : r.text}`); if (r.kind === 'uneasy') alarm = 1; if (r.from !== 'met') beats.push([sim.real | 0, r.kind]) } }
const wait = (s, pace) => { for (let i = 0; i < s * 4 && !sim.over; i++) { sim.step(.25, pace); drain(); if (sim.queue.length || alarm) return true } }
async function event() { const e = sim.queue.shift(); if (!e) return; last = e.kind; beats.push([sim.real | 0, e.kind]); const o = await talk.turn({ event: e }); out(`${clock()} 他<${e.kind}>: ${o.say} ${o.did ? JSON.stringify(o.do) : ''} ${vit()}`); return true }
async function me(text, walk) { const r = sim.hear(text); out(`${clock()} 我: ${text} ${r === 'ok' ? '' : r}`); if (r === 'none') return; const o = await talk.turn({ said: text }); const k = o.do?.kind; if (walk) { if (!(o.did && sim.act.kind === 'walk')) { walkFail++; again++ } else again = 0 } out(`${clock()} 他: ${o.say} ${k && k !== 'none' ? JSON.stringify(o.do) + (o.did ? '' : ' 没做成') : ''} h${o.heart} c${o.calm} ${o.mood} ${vit()}`) }
while (!sim.over && turns < 120 && Date.now() - T0 < 150000) {
  drain(); if (await event()) { wait(4); continue }
  if (alarm) { alarm = null; if (sim.rng() < .8) { wait(3, { typing: 1 }); if (sim.act.kind === 'walk') { await me('停！站住别动！'); last = 'edge' } } else { wait(8) } continue }
  if (sim.act.kind === 'walk') { wait(3); continue }
  if (sim.dark) { sim.pin({ x: sim.p.x + E * .7, y: sim.p.y + E * .7 }); out(`最后图钉 误差${E}`); wait(60); break }
  turns++; if (wait(9, { typing: 1 })) continue
  const p = sim.p, a = sim.rng() * 6.28, g = { x: p.x + Math.cos(a) * E * sim.rng() * 1.6, y: p.y + Math.sin(a) * E * sim.rng() * 1.6 }
  if (sim.team.out && (!sim.team.pin || (p.y > 380 && dist(sim.team.pin, p) > 14))) { const t = p.y > 372 ? g : { x: 205, y: 408 }; sim.pin(t); out(`${clock()} 图钉 ${t.x | 0},${t.y | 0}`); drain() }
  if (sim.act.kind === 'out') { await me(`${c.call}！${c.call}！醒醒，回答我！`); continue }
  if (ask0 < 2) { await me(['前进营地收到，我听得见你。你叫什么，身边有什么？', '凑近看看那个东西，有什么特别的？'][ask0++]); continue }
  if (last === 'edge' || last === 'slip') { last = ''; await me('我在。慢慢转身，往你身后走 12 步，离开那里。', 1); continue }
  if (last === 'light') { last = ''; if (sim.team.out) { await me('先别过去，你站在原地看着那盏灯，我让救援队闪三下。'); sim.flash(); out('闪灯') } else await me('别过去！救援队不在那个方向，那不是他们。'); continue }
  if (last === 'warm') { last = ''; await me('不能脱！那是冻过头的错觉，把拉链拉好，马上。'); continue }
  if (sim.act.kind === 'sit' || sim.will < 40 && turns % 3 === 0) { await me(PEP[pep++ % PEP.length] + (sim.act.kind === 'sit' ? '站起来。' : '')); if (sim.act.kind === 'sit') tries++; continue }
  if (last === 'gas0' && !sim.low) { }
  if (p.y > 392) { if (sim.team.pin && dist(sim.team.p, p) < 200) { if (turns % 2) await me(PEP[pep++ % PEP.length] + '救援队在往你那儿走，你动动脚别停。'); else wait(18); continue } }
  const n = nearRope(p); if (p.y > 290 && p.y < 362 && n.rope.id === 'orange' && n.d < 4) { await me('你脚边那根绳子是橙色的吗？抓住它，顺着它一直往下走，走到头。', 1); continue }
  const to = p.y > 352 ? LOW[p.y > 362 ? 1 : 0] : WAY.find(w => w.y > p.y + 9) || WAY[5], r = ruler(g, to, sim.told)
  if (again === 1) { again = 2; await me('那是正常下山的坡，冰爪踩稳就能走。地图上你前面就是下一面旗，我看着呢。' + r.text, 1); continue }
  await me(`${id === 'he' && E < 10 ? '用戴手表的那只手分清左边。' : ''}${r.text.replace(/\d+ 步/, Math.min(100, r.steps) + ' 步')}看到东西就停下告诉我。`, 1)
}
drain(); const e = sim.over || { kind: 'stuck' }; out(`结局 ${JSON.stringify(e)}`)
console.log(`${id} s${seed} e${err}: ${e.kind} ${(sim.real / 60).toFixed(1)}min t${sim.t.toFixed(0)}/${c.limit} sent${sim.count.sent} got${sim.count.got} bat${sim.battery | 0} 志${sim.will | 0} 温${sim.temp.toFixed(1)} 清${sim.clarity | 0} 没走${walkFail} | ${beats.filter(b => !['arrive', 'seen'].includes(b[1])).map(b => b.join(':')).join(' ')} | ${spent.calls}次 ${(spent.ms / spent.calls) | 0}ms in${spent.input} out${spent.output}`)
