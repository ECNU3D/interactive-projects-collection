// A duty officer who sees only what a player sees. It plays whole nights
// against the real model: node qa/bot.mjs <case> <seed> [skill: good|poor]
import fs from 'node:fs'
import { Sim, compass } from '../src/sim.js'
import { Talk } from '../src/talk.js'
import { caseOf } from '../src/cases.js'
import { PLACES, ROPES, CAMP, RED, dist, STEP } from '../src/mountain.js'
import { ruler } from '../src/nav.js'
import { shoutLine } from '../src/lines.js'
import { ask, spent } from './deepseek.mjs'
const [id = 'chen', seed = '1', skill = 'good'] = process.argv.slice(2)
const c = caseOf(id), sim = new Sim(c, +seed), talk = new Talk(sim, m => ask(m, { thinking: false }))
const MAP = PLACES.map(p => `${p.name}(${p.x | 0},${p.y | 0}) 样子：${p.glance}；细看：${p.note || p.detail}`).join('\n') + '\n' + ROPES.map(r => `${r.name}：${r.note}，从(${r.line[0].x | 0},${r.line[0].y | 0})到(${r.line.at(-1).x | 0},${r.line.at(-1).y | 0})`).join('\n')
const sys = `你在玩一个无线电救援游戏，你是前进营地的值班员。地图坐标 x 向东、y 向南（往下是下山方向），单位米，1 米 = 2 步。山脊东侧（山脊中线往东 20 米）是悬崖，y=338 到 350 有一道岩壁，只有橙绳那里（x=${ROPES[0].line[2].x}）能下去。y=446 附近有一道冰裂缝，只能从一号雪桥过。y=532 附近有第二道，从二号雪桥过，或者从 x 大于 345 的地方绕过去。三号营地在(214,610)。救援队只能上到 y=${RED} 以下，会走到你标的图钉那里，图钉离他 13 米以内才能找到人。
地图上的东西：
${MAP}
登山者档案：${c.file.join(' ')}
你看不见他，要从他的描述推断他在哪儿，然后带他沿着旗子、橙绳往下走到 y=400 以下，和救援队碰头。先问清楚身边东西的细节再判断。一次最多让他走 100 步，路过悬崖要留余地。他说看到灯时，要核对救援队的位置，可以让救援队闪灯。他累了要用他在乎的事劝他。不许让他坐下睡觉。说话像真人，一次不超过 50 字。${skill === 'poor' ? '你是新手，很少用尺子，经常只说往下走、加油这类话。' : ''}
只输出 JSON：{"guess":[x,y] 你认为他现在的位置，或 null,"target":"下一个想让他去的地图物件名或 [x,y] 或 null","say":"你说的话。需要指路时写 {尺子}，会自动换成从 guess 到 target 的风向和步数","pin":[x,y] 或 null 给救援队标的位置,"flash":false}`
fs.mkdirSync('qa/runs', { recursive: true })
const log = [], born = Date.now(), file = `qa/runs/${id}-${seed}-${skill}.txt`, out = s => { log.push(s); fs.writeFileSync(file, log.join('\n')) }, clock = () => { const m = Math.floor(c.clock + sim.t); return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}` }
const heard = [{ who: '他', text: '……有人吗……有人能听到吗……' }]; let guess = null, target = null, turns = 0, pinned = null, stats = { edges: 0, halts: 0, err: [] }
const vit = () => `[t${sim.t.toFixed(0)} r${sim.real.toFixed(0)}s 温${sim.temp.toFixed(1)} 氧${sim.o2.toFixed(0)} 清${sim.clarity.toFixed(0)} 志${sim.will.toFixed(0)} 静${sim.calm.toFixed(0)} 信${sim.trust.toFixed(0)} 电${sim.battery.toFixed(0)} @${sim.p.x | 0},${sim.p.y | 0}]`
function drain() { for (const r of sim.radio.splice(0)) { const text = r.from === 'him' ? shoutLine(r, sim.rng) : r.text; heard.push({ who: { him: '他', gama: '救援队', met: '气象站', sys: '系统' }[r.from], text }); out(`${clock()} ${r.from === 'him' ? '他(喊)' : r.from}: ${text}`); if (r.kind === 'uneasy') alarm = sim.real } }
let alarm = null
async function event() { const e = sim.queue.shift(); if (!e) return false; const o = await talk.turn({ event: e }); if (e.kind === 'edge') stats.edges++; heard.push({ who: '他', text: o.say }); out(`${clock()} 他<${e.kind}>: ${o.say} ${o.did ? JSON.stringify(o.do) : ''} ${vit()}`); return true }
async function me(text) { const r = sim.hear(text); heard.push({ who: '我', text }); out(`${clock()} 我: ${text}${r === 'halt' ? ' 【喊停】' : ''}  猜${guess} 目标${JSON.stringify(target)} 误差${guess ? dist({ x: guess[0], y: guess[1] }, sim.p).toFixed(0) + 'm' : '-'}`); if (r === 'halt') stats.halts++; if (r === 'none') return; const o = await talk.turn({ said: text }); heard.push({ who: '他', text: o.say }); out(`${clock()} 他: ${o.say} ${o.do?.kind !== 'none' ? JSON.stringify(o.do) + (o.did ? '' : ' (没做成)') : ''} h${o.heart} c${o.calm} ${vit()}`) }
const wait = (s, pace) => { for (let i = 0; i < s * 4 && !sim.over; i++) { sim.step(.25, pace); drain(); if (sim.queue.length || alarm != null) return true } }
while (!sim.over && turns < 90 && Date.now() - born < 170000) {
  drain()
  if (await event()) continue
  if (alarm != null) { alarm = null; if (sim.rng() < (skill === 'poor' ? .5 : .85)) { wait(3, { typing: 1 }); if (sim.act.kind === 'walk') { await me('停！别动，站住！'); continue } } else { wait(6); continue } }
  if (sim.act.kind === 'walk') { wait(4); continue }
  if (sim.dark) { if (guess && !sim.finalPin) { const g = pinned = guess; sim.pin({ x: g[0], y: g[1] }); out(`最后图钉 ${g}`) } else if (!guess) break; wait(20); continue }
  turns++
  const recent = heard.slice(-16).map(h => `${h.who}：${h.text}`).join('\n')
  const r = await ask([{ role: 'system', content: sys }, { role: 'user', content: `时间 ${clock()}，风暴在 ${Math.max(0, Math.round(c.limit - sim.t))} 分钟后到。地图上标的风向：${compass(sim.told)}风。救援队${sim.team.out ? `在(${sim.team.p.x | 0},${sim.team.p.y | 0})` : '还在营地准备'}。图钉：${pinned || '没有'}。对方电量 ${sim.battery | 0}%。你上次的猜测 ${JSON.stringify(guess)}，上次的目标 ${JSON.stringify(target)}。\n最近的通话：\n${recent}` }], { thinking: skill !== 'poor' ? undefined : false, effort: skill !== 'poor' ? 'low' : undefined, temperature: .7, maxTokens: 4000 })
  let o; try { o = JSON.parse(r.content.replace(/```(json)?/g, '').match(/\{[\s\S]*\}/)[0]) } catch { continue }
  if (Array.isArray(o.guess)) guess = o.guess; target = o.target
  let to = Array.isArray(target) ? { x: target[0], y: target[1] } : PLACES.find(p => p.name === target) || (target?.includes?.('营地') ? CAMP : null)
  let say = String(o.say || '你还好吗？'); say = say.replace(/\{尺子\}[。，]?/g, guess && to ? ruler({ x: guess[0], y: guess[1] }, to, sim.told).text : '往下坡走 40 步。')
  if (guess) stats.err.push(dist({ x: guess[0], y: guess[1] }, sim.p))
  wait(4); if (sim.queue.length) continue
  wait(7, { typing: 1 }); if (sim.queue.length) continue
  if (Array.isArray(o.pin) && (!pinned || dist({ x: pinned[0], y: pinned[1] }, { x: o.pin[0], y: o.pin[1] }) > 8)) { pinned = o.pin; sim.pin({ x: o.pin[0], y: o.pin[1] }); out(`${clock()} 图钉 ${o.pin} 真实 ${sim.p.x | 0},${sim.p.y | 0}`) }
  if (o.flash && sim.team.out) { out(`${clock()} 闪灯`); sim.flash(); drain(); if (sim.queue.length) continue }
  await me(say)
}
drain(); const e = sim.over || { kind: 'stuck' }
out(`结局 ${JSON.stringify(e)} 通话 ${sim.count.sent}/${sim.count.got} 真实 ${(sim.real / 60).toFixed(1)} 分钟`)
console.log(`${id} ${seed} ${skill}: ${e.kind} real ${(sim.real / 60).toFixed(1)}m game ${sim.t.toFixed(0)}/${c.limit} sent ${sim.count.sent} got ${sim.count.got} edges ${stats.edges} halts ${stats.halts} err ${(stats.err.reduce((a, b) => a + b, 0) / (stats.err.length || 1)).toFixed(0)}m bat ${sim.battery | 0} will ${sim.will | 0} temp ${sim.temp.toFixed(1)} once ${Object.keys(sim.once)} tokens in ${spent.input} cached ${spent.cached} out ${spent.output}`)
