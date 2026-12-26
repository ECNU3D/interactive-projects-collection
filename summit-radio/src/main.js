import { Sim, compass, random } from './sim.js'
import { Talk } from './talk.js'
import { CASES, caseOf } from './cases.js'
import { Chart, print, SCALE } from './chart.js'
import { PLACES, place, CAMP, STEP, dist, W } from './mountain.js'
import { Duty, ROUTE, MEET } from './duty.js'
import { SHOUT } from './lines.js'
import * as host from './host.js'
import * as sound from './sound.js'
import { Quota } from './quota.js'
import rule from '../toy/quota.json'
import book from './voicebook.json'
import { asset } from './asset.js'

const $ = id => document.getElementById(id), show = id => document.querySelectorAll('.screen').forEach(s => s.classList.toggle('show', s.id === id))
const FAST = typeof DEV !== 'undefined' && DEV && Number(new URLSearchParams(location.search).get('speed')) || 1 // only in local tests
const wait = ms => new Promise(r => setTimeout(r, ms / FAST)), two = n => String(n).padStart(2, '0')
let sim, talk, chart, C, run = 0, live = false, paused = false, speaking = 0, pending = null, typed = 0, tension = 0, guess = null, goal = null, guesses = [], picked = null, lastSaid = '', heard = '', trouble = 0, duty = new Duty(), novice = false, line = Promise.resolve(), lastTime = 0
const clock = (t = sim.t) => { const m = Math.floor(C.clock + t); return two(Math.floor(m / 60) % 24) + ':' + two(m % 60) }

// The person on the radio may be a woman.
const ta = t => C?.ta ? t.replace(/他(?!们|人)/g, C.ta) : t
const GAMA = '看到了！看到他的灯了！人在这儿，人还活着！'

// ---- nights with the real model ----
const quota = new Quota(typeof RULE !== 'undefined' && RULE || rule, host.can); let counted = false
const metered = () => host.link.mode === 'toy'
function tally() { $('more').hidden = !metered(); $('more').textContent = quota.left ? `今天还能和 AI 通话 ${quota.left} 局` : '今天的 AI 通话局数用完了' }
function nights(c) {
  const R = quota.rule, done = '<em>已完成</em>', acts = ['点赞', '投币', '收藏'].filter((_, i) => !quota.acts[i])
  paper(`<h3>${quota.left ? `今天还能和 AI 通话 ${quota.left} 局` : '今天的 AI 通话局数用完了'}</h3><p>他说的每句话都要调用 AI，费用由作者出，所以每天有局数限制，北京时间 0 点重新计算。</p><div class="jobs"><p><span><b>每天免费 ${R.free} 局</b><small>不用做任何事</small></span></p><p><span><b>关注作者，每天多 ${R.follow} 局</b><small>${R.space ? '打开作者主页关注' : R.video ? '在视频页面关注' : '在这个页面的作者头像旁边关注'}</small></span>${quota.follow ? done : R.space || R.video ? '<button id="job-follow">去关注</button>' : ''}</p>${R.video ? `<p><span><b>视频一键三连，每天多 ${R.triple} 局</b><small>${acts.length ? '还没有' + acts.join('、') : '点赞、投币和收藏都有了'}</small></span>${quota.triple ? done : '<button id="job-video">去视频</button>'}</p>` : ''}</div>${quota.failed ? '<p>刚才没有查到你的关注和三连情况，过一会儿再查一次。</p>' : ''}${c && quota.left ? '<button id="job-go">接通他</button>' : ''}${quota.more ? '<button id="job-check">我做好了，再查一次</button>' : ''}${c && !quota.left ? '<button id="job-plain">不用 AI，继续玩</button><p>不用 AI 时没有局数限制，对方由简易应答代替，说话会比较死板。</p>' : ''}`)
  const on = (id, f) => { if ($(id)) $(id).onclick = f }, close = () => { $('sheet').hidden = true }
  on('job-follow', () => quota.go(R.space ? 'space' : 'video')); on('job-video', () => quota.go('video'))
  on('job-check', async e => { e.target.disabled = true; e.target.textContent = '正在查'; await quota.check(); tally(); if (!$('sheet').hidden) nights(c) })
  on('job-go', () => { close(); intro(c) }); on('job-plain', () => { close(); host.link.mode = 'practice'; intro(c) })
}
$('more').onclick = async () => { nights(); await quota.check(); tally(); if (!$('sheet').hidden && document.querySelector('.jobs')) nights() }

// ---- title ----
async function home() {
  live = false; show('title'); sound.music('title'); const best = host.saved(); paint(best); host.load().then(paint)
  const { mode } = await host.connect(); if (metered()) { tally(); quota.load().then(tally) } $('ai').hidden = mode === 'practice'; $('mode').textContent = mode === 'practice' ? '当前页面没有接通 AI，对方由简易应答代替，说话会比较死板。' : ''
}
function paint(best) {
  $('cases').replaceChildren(...CASES.map((c, i) => {
    const open = i === 0 || best[CASES[i - 1].id]?.n, b = document.createElement('button'), r = best[c.id]; b.className = 'case'; b.disabled = !open
    b.innerHTML = `<img src="${asset('img/' + c.id + '.webp')}" alt=""><span><small>${c.level}</small><b>${open ? c.name : '还没有接通'}</b><em>${open ? `${c.age} 岁，${c.job}` : '先接完上一通'}</em></span><strong>${r?.good ? '已救回' : r?.n ? '没有救回' : ''}</strong>`
    b.onclick = () => intro(c); return b
  }))
}
let taught = false
async function intro(c) {
  if (metered() && !quota.left) { await quota.check(); tally(); if (!quota.left) return nights(c) }
  C = c; novice = !Object.values(host.saved()).some(r => r.n); if (novice && !taught) { taught = true; await lesson() }
  sound.wake(); sound.fetchStrip(c.id); sound.fetchStrip('gama'); sound.fetchStrip('met'); const voice = sound.fetchStrip('narr'); sound.music(null); show('intro'); const my = ++run; $('answer').classList.remove('on'); $('hook').textContent = ''; await Promise.race([voice, wait(1500)])
  for (const [i, l] of c.hook.split('\n').entries()) { if (my !== run) return; const p = document.createElement('span'); p.textContent = l; $('hook').append(p); await wait(60); p.classList.add('on'); const len = sound.clip('narr', `hook-${c.id}-${i}`, true, 1, .1, true); await wait(Math.max(1700, len * 1000 + 500)); if (my !== run) return }
  sound.key(true); $('answer').classList.add('on')
}
$('answer').onclick = () => { sound.wake(); begin(C) }

// ---- a night ----
const OPEN = { chen: '……有人吗……有人能听到吗……', lin: '喂喂，有人在吗……哈……没人我可唱歌了啊……', he: '……前进营地……今晚谁值班……' }
function begin(c) {
  const seed = Number(new URLSearchParams(location.search).get('seed')) || Math.floor(Math.random() * 1e6)
  counted = false; C = c; run++; sim = new Sim(c, seed); talk = new Talk(sim, host.ask); guess = goal = null; guesses = []; duty = new Duty(c); quickNow = ''; ideas(false); pending = null; speaking = 0; lastSaid = heard = ''; trouble = 0; paused = false; live = true; line = Promise.resolve()
  sound.music('night'); for (const [id, t] of [['file', '他的档案']]) $(id).textContent = ta(t); $('menu').querySelector('[data-do=here]').textContent = ta('他在这儿')
  $('log').replaceChildren(); $('say').value = ''; $('flash').hidden = true; $('menu').hidden = true; show('desk')
  chart ||= new Chart($('map'), tap); const my = run; chart.size(); chart.zoom = Math.max(1, 2.05 / chart.fit); chart.to = null; chart.x = MEET.x + 20; chart.y = MEET.y - 20; chart.clamp()
  wait(2600).then(() => { if (my === run && live && !guess) chart.go({ x: 250, y: C.look - (chart.top || 0) / chart.k / 2 }) })
  const n = document.createElement('div'); n.className = 'note'; n.innerHTML = ta(`<b>交接条</b>把他带到地图最下面的绿圈，救援队在那儿接他。<br>${host.link.mode === 'practice' ? '' : '对方由 AI 扮演，没有固定台词，想说什么就打什么，他会按你的话回应。<br>'}不知道下一步做什么，看地图上方的提示。<br>他喊风来了，马上叫他趴下。`); $('log').append(n)
  talk.history.push({ who: 'him', text: OPEN[c.id] }); hims(OPEN[c.id], { file: 'open', mood: 'shiver' }); lastTime = performance.now(); requestAnimationFrame(loop)
  if (typeof DEV !== 'undefined' && DEV) globalThis.game = { sim, talk, duty, chart, send, tap, act, get guess() { return guess }, get tension() { return tension }, get speaking() { return speaking } }
}
function add(who, text, cls = '') { const d = document.createElement('div'); d.className = 'msg ' + who + ' ' + cls; const s = document.createElement('small'); s.textContent = clock() + ({ him: ' ' + C.call, me: ' 你', gama: ' 救援队 嘎玛', met: ' 气象站' }[who] || ''); const p = document.createElement('p'); p.textContent = who === 'him' || who === 'me' ? text : ta(text); d.append(s, p); $('log').append(d); down(); while ($('log').children.length > 90) $('log').children[1].remove(); return p }
const down = () => { $('log').scrollTop = $('log').scrollHeight }
// One voice at a time. A shout cuts in front of nothing but starts at once.
function hims(text, { file, mood = 'pant', loud, last, effect } = {}) {
  const my = run, job = async () => {
    if (my !== run || !live && !last) return; speaking++; sound.key(true); const p = add('him', '', loud ? 'loud' : ''); let len = 0
    if (file) { len = sound.clip(C.id, file, true, loud ? 1.25 : 1, .1); if (len) sound.speaking(len + .2) }
    if (!len) len = sound.murmur(C.id, mood, text.length)
    const each = Math.max(26, Math.min(150, (len * 1000 - 100) / text.length)); await wait(90)
    for (let i = 1; i <= text.length; i++) { if (my !== run) return; p.textContent = text.slice(0, i); if (i % 5 === 0) down(); await wait(text[i - 1] === '…' ? each * 1.6 : each) }
    if (effect?.length) { const e = document.createElement('em'); e.className = effect.some(x => /没|慌|泄/.test(x)) ? 'down' : ''; e.textContent = ta('听了你的话，他' + effect.join('，')); p.parentNode.append(e) }
    down(); sound.key(false); await wait(260); speaking--
  }
  // A cry does not queue behind a slow sentence.
  if (loud) { job(); return line }
  return line = line.then(job, job)
}
function others(r) {
  const my = run, job = async () => { if (my !== run) return; const p = add(r.from === 'gama' ? 'gama' : r.from === 'met' ? 'met' : 'sys', r.text); if (r.from === 'sys') { if (r.kind === 'dark') sound.alarm(); return } speaking++; sound.key(true); const id = book[r.from]?.[r.text], len = id ? sound.clip(r.from, id, true, .9, .08) : 0; sound.speaking(len || 1); await wait(Math.max(900, len * 1000 + 150)); if (my === run) { sound.key(false); speaking-- } }
  return line = line.then(job, job)
}
function radio() {
  for (const r of sim.radio.splice(0)) {
    if (r.from !== 'him') { if (r.kind?.startsWith('out') && r.from === 'gama') $('flash').hidden = false; others(r); if (r.kind === 'veer') flare('wind'); continue }
    if (r.kind === 'gust' || r.kind === 'rope') flare('hit'); const own = C.lines[r.kind], v = own ? [own] : SHOUT[r.kind], list = Array.isArray(v) ? v : v[r.extra] || v.crack || ['……'], i = Math.floor(Math.random() * list.length), id = Array.isArray(v) ? `${r.kind}-${i}` : `${r.kind}-${v[r.extra] ? r.extra : 'crack'}-${i}`
    if (r.kind === 'slip') { sound.tumble(); flare('hit') } else if (r.kind === 'uneasy') flare('warn')
    if (r.kind === 'go-light') duty.wander(sim.light); if (r.kind === 'held') note('held', sim.stopped); duty.cue(list[i], r.kind === 'uneasy' ? r.extra : null); talk.history.push({ who: 'him', text: list[i] }); hims(list[i], { file: id, loud: !own, mood: own ? 'pant' : 'panic' })
  }
}
const flare = k => { const f = $('flare'); f.className = ''; void f.offsetWidth; f.className = k }

// ---- talking ----
const out = o => o.did && ['walk', 'rope_down'].includes(o.do?.kind) || sim.act.kind === 'walk'
async function exchange(event, said) {
  const my = run; state()
  try {
    const o = await talk.turn({ event, said }); trouble = 0; if (my !== run) return
    if (said && !counted && metered()) { counted = true; quota.take() }
    if (said && !out(o)) duty.refused()
    heard = o.say; if (duty.cue(o.say)) { guess = duty.at; goal = null } if (!sim.over) hims(o.say, { mood: o.mood, effect: host.link.mode === 'practice' ? null : o.effect })
  } catch (e) {
    if (my !== run) return; console.warn('radio', e?.llmCode || e?.message); const code = e?.llmCode
    if (code === 'content_rejected') { add('sys', '这句话没有传过去，换个说法再试一次。'); if (event) sim.queue.unshift(event); return }
    if (['not_login', 'no_credential', 'up_quota_exceeded', 'invalid_key', 'insufficient_quota', 'model_unavailable'].includes(code)) { add('sys', code === 'not_login' ? '登录 B 站以后才能接通他。' : (String(e.message || '').replace(/^\[ToySDK\]\s*/, '').replace(/[。.]$/, '') || '今晚的线路用完了') + '。接下来由简易应答代替，说话会比较死板。'); if (code !== 'not_login') { host.link.mode = 'practice'; if (event) sim.queue.unshift(event); if (said) pending = said } else pause(true); return }
    trouble++; if (event) sim.queue.unshift(event); add('sys', trouble > 2 ? '一直连不上他。时间已经停住，检查网络后点继续。' : '信号断了一下，正在重新呼叫。'); if (said) pending = said
    if (trouble > 2) { trouble = 0; pause(true) } else { talk.busy = true; await wait(1800 * trouble); talk.busy = false }
  } finally { state() }
}
// Typed words are checked first. The game's own sentences go out as they are.
const REFUSED = { rejected: '这句话不能发送，换个说法再试一次。', login: '登录 B 站以后才能自己打字。下面举例里的句子和地图上的按钮现在就能用。', busy: '发得太快了，等几秒再点发送。', unavailable: '这句话暂时检查不了，过一会儿再点发送。也可以先用举例里的句子。' }
let checking = false, given = ''
const tidy = t => String(t).trim().replace(/\s+/g, ' ').slice(0, 120)
async function typedLine() {
  const box = $('say'), text = tidy(box.value); if (checking || !text || !live || sim.over || paused) return
  if (text === given || sim.dark) return send(text)
  const my = run; checking = true; box.readOnly = true; $('go').disabled = true; $('go').textContent = '检查中'
  const r = await host.safe(text); checking = false; box.readOnly = false; $('go').disabled = false; $('go').textContent = '发送'
  if (my !== run || !live) return; if (r === 'ok') send(text); else add('sys', REFUSED[r])
}
function send(text) {
  text = tidy(text); if (!text || !live || sim.over || paused) return
  if (sim.dark) { add('sys', '他的电台没电了，听不到你说话。'); return }
  $('say').value = ''; grow(); $('menu').hidden = true; add('me', text); sound.pinch(); lastSaid = text; typed = 0
  duty.said(text); const r = sim.hear(text); if (r === 'halt') note('halt', sim.stopped); if (typeof r === 'string' && r !== 'none') ideas(false); if (r === 'halt' || r === 'brace') flare('stop')
  if (r === 'none') { line = line.then(() => wait(900)).then(() => { if (live && sim.act.kind === 'out') add('sys', ['没有回应，只有风声。', '没有回应。', '没有回应。再叫他的名字。'][sim.count.sent % 3]) }); return }
  // During a gust he only holds on. The model hears about it once it is over.
  if (r === 'brace') { talk.history.push({ who: 'me', text: `【电台里对方说】${text}` }); return }
  pending = pending ? pending + ' ' + text : text
}
$('send').onsubmit = e => { e.preventDefault(); typedLine() }
$('say').onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); typedLine() } }
const grow = () => { const s = $('say'); s.style.height = 'auto'; s.style.height = Math.min(92, s.scrollHeight) + 'px'; down() }
$('say').oninput = () => { typed = performance.now(); grow() }
// Buttons that send at once are kept for moments with no time to type.
const QUICK = { idle: [], walk: ['停！站住别动！'], sit: [], out: ['喂！醒醒！'], gust: ['趴下！抓紧冰镐！'], rope: ['贴住岩壁！抓稳！'], hold: [] }
let quickNow = ''
const urgent = () => sim.gale?.hit && !sim.gale.braced ? 'gust' : sim.loose && !sim.loose.held ? 'rope' : null
function quick() {
  const k = urgent() || (sim.gale?.hit || sim.loose ? 'hold' : sim.act.kind); if (quickNow === k + C.id) return; quickNow = k + C.id
  $('quick').replaceChildren(...QUICK[k].map(t => { const b = document.createElement('button'); t = k === 'out' ? C.call + '！' + t : t; b.textContent = t; if (['walk', 'gust', 'rope'].includes(k)) b.className = 'halt'; b.onclick = () => send(t); return b }))
}
const seen = {}
function mind() { for (const k of ['trust', 'will', 'calm']) { const v = Math.round(sim[k]), b = $('m-' + k); if (seen[k] === v) continue; const d = v - (seen[k] ?? v); seen[k] = v; b.style.width = v + '%'; b.className = v < 30 ? 'low' : ''; if (Math.abs(d) >= 3) { const i = b.parentNode; i.className = ''; void i.offsetWidth; i.className = d > 0 ? 'up' : 'fall' } } }
function state() {
  if (!sim) return; const k = sim.act.kind, s = $('state'); coach()
  const u = urgent(); s.className = k === 'out' || u ? 'bad' : k === 'walk' ? 'move' : ''
  s.textContent = ta(u ? (u === 'gust' ? `风正在推他，还有 ${Math.ceil(sim.gale.left)} 秒` : `绳子在松，还有 ${Math.ceil(sim.loose.left)} 秒`) : sim.gale ? (sim.gale.braced ? '他趴着，等风过去' : '电台里的风声突然变大了') : sim.dark ? (sim.finalPin ? '救援队正在往最后的位置走。' : '点地图，选“救援队去这儿”。这是最后一次机会。') : k === 'out' ? `没有回应 ${two(Math.floor((sim.lost || 0) / 60))}:${two(Math.floor(sim.lost || 0) % 60)}　一直叫他的名字` : talk.busy ? '等他回话' : speaking ? '他在说话' : k === 'walk' ? '他在走，能听见脚步声' : k === 'sit' ? '他坐着' : '他在等你说话')
}

// Example sentences, opened on request. They go into the box to be edited.
const IDEAS = () => sim.act.kind === 'sit' ? ['你先别睡，跟我说说', '我知道你累。再走一段，我陪着你。', '站起来，慢慢来，我数到三。'] : !guess ? ['你身边能看见什么？', '凑近看看，上面有没有号码或者布条？', '它多高？什么颜色？', '你脚下是雪、是冰还是石头？'] : ['你现在看见什么？', '风从你哪边吹过来？', '看一眼氧气表，还剩多少？', '电台电池捂在怀里，能多用一会儿。', '你还好吗？跟我说说你自己。']
function ideas(open) {
  const b = $('ideas'); b.hidden = !open; $('ideas-open').setAttribute('aria-expanded', !!open); if (!open) return
  const p = document.createElement('p'); p.textContent = ta('点一句会填进输入框，改完再发。你也可以自己写，他都听得懂。')
  b.replaceChildren(p, ...IDEAS().map(t => { const x = document.createElement('button'); x.type = 'button'; x.textContent = t; x.onclick = () => { ideas(false); fill(t) }; return x })); down()
}
$('ideas-open').onclick = () => { if (live && !paused) ideas($('ideas').hidden) }

// ---- the map ----
function tap(p, at) {
  if (!live || paused) return; const near = [...PLACES, { ...CAMP, name: '三号营地', note: '终点' }].map(o => ({ o, d: dist(o, p) })).sort((a, b) => a.d - b.d)[0], snap = near.d * chart.k < 20 ? near.o : null
  if (!$('menu').hidden && !snap) { $('menu').hidden = true; picked = null; return }
  picked = snap ? { x: snap.x, y: snap.y, name: snap.name, worn: snap.worn } : p; const m = $('menu'); $('menu-name').textContent = snap ? snap.name : '空白的雪坡'; $('menu-note').textContent = snap ? (snap.note || (snap.n ? '红旗，号码清楚' : '')) : ''
  m.querySelector('[data-do=there]').disabled = !guess; m.querySelector('[data-do=there]').textContent = ta(guess ? '让他走到这儿' : '先标出他在哪儿'); m.querySelector('[data-do=pin]').hidden = !sim.team.out && !sim.dark
  m.querySelector('[data-do=here]').hidden = m.querySelector('[data-do=there]').hidden = sim.dark
  m.hidden = false; const w = m.offsetWidth, h = m.offsetHeight, x = Math.max(6, Math.min(chart.w - w - 6, at.x - w / 2)), y = at.y + h + 20 > chart.h ? Math.max(6, at.y - h - 16) : at.y + 16; m.style.transform = `translate(${x}px,${y}px)`
}
// Puts words into the box. They can be changed before sending.
function fill(t) { if (checking) return; $('say').value = t; given = tidy(t); grow(); typed = performance.now(); if (matchMedia('(pointer:fine)').matches) $('say').focus() }
function find() { if (!live || paused) return; const q = sim.locate(); if (!q) { add('sys', sim.act.kind === 'out' ? '他没有按通话键，测不出位置。' : '测不出来了。'); return } sound.key(true); duty.fix(q); guess = duty.at; goal = null; guesses.push({ ...guess, t: sim.t }); chart.go(guess); add('sys', `他按住通话键，营地的两根天线测出了他的大概位置，已经画在地图上。还能测 ${sim.finds} 次。`) }
const teamText = () => { if (!sim.team.out) return ''; const e = sim.eta; return !sim.team.pin ? '救援队等你给位置' : e < 1 ? '救援队到位置了' : `救援队，约 ${Math.ceil(e)} 分钟到` }
let plan = null, planText = ''
function coach() {
  if (!live) return; plan = duty.task(sim); const t = ta(plan[0] + '|' + plan[1] + '|' + (plan[2]?.label || '')); guess = duty.at
  if (t !== planText) { planText = t; const [a, b, c] = t.split('|'); $('task-what').textContent = a; $('task-how').textContent = b; $('task-do').hidden = !c; $('task-do').textContent = c; chart.top = $('task').offsetHeight }
  $('find').textContent = `测位置 ${sim.finds}`; $('find').disabled = !sim.finds || sim.dark
  // The first call points at the thing to use next.
  const teach = novice && sim.count.sent < 5 && !talk.busy && !speaking && !sim.gale, full = !!$('say').value.trim(), hint = !teach ? '' : full ? 'go' : sim.count.sent < 1 ? 'say' : !guess ? 'chart' : plan[2] && sim.act.kind !== 'walk' ? 'task-do' : ''
  for (const id of ['say', 'chart', 'task-do', 'go']) $(id).classList.toggle('look', id === hint)
}
// He has moved or stopped, and says how far. The mark on the map follows.
function note(kind, text) { const old = duty.at; if (duty.stopped(kind, text) && duty.at !== old) { goal = null; guess = duty.at; guesses.push({ ...guess, t: sim.t }); if (dist(guess, chart) > 40) chart.go(guess) } else if (duty.how === 'lost') goal = null }
function act(what, p = picked) {
  if (!p) return; $('menu').hidden = true; sound.pinch()
  if (what === 'here') { guess = p; duty.mark(p); if (dist(p, chart) > 60) chart.go(p); goal = null; guesses.push({ ...p, t: sim.t }) }
  if (what === 'there' && guess) { goal = p === 'thing' ? null : p; fill(duty.write(p, sim.told)) }
  if (what === 'pin') sim.pin(p)
}
$('menu').onclick = e => { const d = e.target.dataset.do; if (d) act(d) }
$('task-do').onclick = () => { const go = plan?.[2]; if (!go || !live || paused) return; if (go.words) fill(go.words); else if (go.find) find(); else if (go.flash) { send(ta(sim.light != null && !sim.real2 ? '你先别动，盯着那盏灯。我让救援队闪灯，真的灯会闪三下。' : '救援队就在附近，马上闪三下灯。你往四周看，告诉我灯在哪边。')); if (!sim.flash()) add('sys', '刚闪过，等一会儿再叫他们。') } else if (go.pin) act('pin', go.pin); else if (go.yes) { act('here', go.yes) } else act('there', go.to) }
$('flash').onclick = () => { if (live && !paused && !sim.flash()) add('sys', '刚闪过，等一会儿再叫他们。') }
$('find').onclick = find
// Some phones shrink the page for the keyboard, others only slide it over the
// page. Either way the part that can be seen is what the desk has to fit.
const tall = {}, view0 = globalThis.visualViewport
function keyboard() {
  const h = view0 ? view0.height : innerHeight, w = innerWidth, D = $('desk'); tall[w] = Math.max(tall[w] || 0, h)
  const on = document.activeElement === $('say') && matchMedia('(pointer:coarse)').matches && h < tall[w] * .8
  D.classList.toggle('typing', on); D.classList.toggle('low', on && h < 240); D.style.height = on ? h + 'px' : ''; D.style.top = on && view0 ? view0.offsetTop + 'px' : ''
  if (on) down()
}
if (view0) { view0.addEventListener('resize', keyboard); view0.addEventListener('scroll', keyboard) } addEventListener('resize', keyboard); $('say').addEventListener('focus', keyboard); $('say').addEventListener('blur', () => setTimeout(keyboard, 60))
$('grow').onclick = () => { const b = document.querySelector('.work').classList.toggle('big-map'); $('grow').textContent = b ? '缩小地图' : '放大地图' }

// ---- papers ----
function paper(html) { $('paper').innerHTML = html; $('sheet').hidden = false }
$('shut').onclick = () => { $('sheet').hidden = true; if (paused) pause(false) }
$('sheet').onclick = e => { if (e.target.id === 'sheet' && !$('shut').hidden) $('shut').click() }
$('file').onclick = () => paper(`<div class="id"><img src="${asset('img/' + C.id + '.webp')}" alt=""><div><h3>${C.name}</h3><p>${C.age} 岁，${C.job}</p></div></div><ul>${C.file.map(f => `<li>${f}</li>`).join('')}</ul><p class="faint">${ta('他累得不想走的时候，说说他在乎的人和事。空话没有用。')}</p>`)
const RULES = `<p>在风暴到来之前，把他带到最下面的绿圈，救援队在那儿接他。</p><ol><li><b>问：</b>打字问他身边有什么。他由 AI 实时扮演，没有标准答案，说什么都行。</li><li><b>标：</b>在地图上点他说的东西，选“他在这儿”。</li><li><b>带：</b>点“写指路的话”，看一遍再发送，沿绿线一段一段往下走。</li></ol><p>路上会出事，他喊的时候要马上回话。</p><p>他会记住你说过的话。你说的话会让他更信任你、更有力气，也可能让他生气、害怕，或者不肯照做。通话框上方能看到这些变化。</p>`
// Shown once, before the very first call.
function lesson() {
  return new Promise(done => {
    paper(`<h3>你是今晚的值班员</h3><canvas id="lesson-map"></canvas>${RULES.split('<p>他会记住')[0]}<button class="big" id="lesson-ok">明白了</button>`); $('shut').hidden = true
    const c = $('lesson-map'), mini = new Chart(c, () => { }); c.style.pointerEvents = 'none'; mini.size(); const k = mini.h / 500; mini.zoom = 1; const z = k / mini.fit; mini.zoom = z; mini.x = 240; mini.y = 262; print()
    const go = t => { if (!c.isConnected) return; requestAnimationFrame(go); mini.x = 240; mini.y = 243; mini.draw({ route: ROUTE, meet: MEET, who: '他', guess: place('twins'), how: 'mark' }, t) }; requestAnimationFrame(go)
    $('lesson-ok').onclick = () => { $('shut').hidden = false; $('sheet').hidden = true; $('paper').innerHTML = ''; done() }
  })
}
$('book').onclick = () => paper(ta(`<h3>怎么玩</h3>${RULES}<h3>值班手册</h3><dl><dt>怎么找到他</dt><dd>问他身边有什么，再让他凑近看颜色、号码、有没有布条。对照地图上的说明。</dd><dt>怎么指路</dt><dd>让他转身，转到风吹着哪边脸，再说走多少步。风向变了，同一句话会把他带去别的地方。</dd><dt>东侧是雪檐</dt><dd>他说风从脚下往上灌，就是走到边上了，马上喊停。</dd><dt>大风来了</dt><dd>先听见风声变大，再听见他喊。几秒内叫他趴下、抓紧冰镐，不然他会顺着风滑出去，你标的位置就不准了。</dd><dt>岩壁只有一个口子</dt><dd>橙色的绳子能下去。白绳断了，蓝绳通到冰坡。</dd><dt>突然说热</dt><dd>那是冻过头的错觉。不能让他脱衣服。</dd><dt>说看见灯</dt><dd>人冻久了会看见不存在的灯，还会想走过去。地图上的黄线是他说的方向，绿点是救援队。让救援队闪灯，真的灯会闪三下，没有闪就是幻觉。</dd><dt>说有人跟着他</dt><dd>那是缺氧的错觉。陪他说几句话就好。</dd><dt>迷路了</dt><dd>点“测位置”，营地的天线能测出他大概在哪儿。次数有限，每次会费他一点电。</dd><dt>氧气</dt><dd>调小流量能多撑一会儿，人会更糊涂。旧瓶子里也许还有剩的。</dd><dt>电池</dt><dd>他每说一句话都费电。捂在怀里能缓回来一点。</dd><dt>救援队</dt><dd>他们只往你标的位置走，离他二十几步以内才能看见人。他把头灯朝下坡照、敲冰镐或者大声喊，救援队在更远的地方就能发现他。</dd></dl>`))
$('credits').onclick = () => paper(`<h3>配乐和制作说明</h3><p>配乐：Scott Buckley，授权 CC BY 4.0，有截取和淡入淡出。</p><p class="src">'The Long Dark'、'Permafrost'、'Descent'、'First Snow'、'Snowfall' by Scott Buckley - released under CC-BY 4.0. www.scottbuckley.com.au<br>creativecommons.org/licenses/by/4.0</p><p>电台那头的人由 AI 扮演。人物、山和营地都是虚构的，救援手册是游戏规则，不能当成真实的登山指导。</p><p>人物配音和旁白由语音模型合成，图片由图像模型生成。</p>`)
function pause(v) { if (!live) return; paused = v; if (v) { paper(`<h3>已暂停</h3><p>山上的时间停在 ${clock()}。</p><button class="big" id="resume">继续</button><button id="mute">${sound.audible() ? '关闭声音' : '打开声音'}</button><button id="quit">挂断，回到首页</button>`); $('resume').onclick = () => $('shut').click(); $('mute').onclick = e => { sound.mute(sound.audible()); e.target.textContent = sound.audible() ? '关闭声音' : '打开声音' }; $('quit').onclick = () => { $('sheet').hidden = true; paused = false; run++; home() } } }
$('pause').onclick = () => pause(true)
document.addEventListener('visibilitychange', () => { if (document.hidden && live && !paused) pause(true) })

// ---- the loop ----
function feel(dt) {
  const s = sim, left = s.limit - s.t; let v = .12 + (1 - Math.min(1, left / s.limit)) * .22 + (s.battery < 25 ? .1 : 0) + (s.battery < 10 ? .12 : 0) + (s.o2 <= 0 ? .12 : 0) + (s.temp < 33.6 ? .08 : 0)
  v += s.roar * .5; if (s.loose) v += .6; if (s.edge && s.act.kind === 'walk') v += .45; if (s.act.kind === 'out') v = Math.max(v, .85); else if (s.act.kind === 'sit') v += .15; if (s.light != null && !s.real2 && s.itch != null) v += .25; if (s.warm > 0) v += .35; if (s.act.path) v += .25; if (s.p.y > 392 && s.team.out) v += .15; if (s.dark) v = .75
  tension += (Math.min(1, v) - tension) * Math.min(1, dt * (v > tension ? 1.6 : .35))
}
const wg = $('wave').getContext('2d')
function wave() { const w = 240, h = 60, d = sound.wave(); wg.clearRect(0, 0, w, h); wg.beginPath(); for (let i = 0; i < 120; i++) { const v = d ? (d[i * 2] - 128) / 128 : 0; wg[i ? 'lineTo' : 'moveTo'](i * 2, h / 2 + v * h * .95) } wg.strokeStyle = sim.act.kind === 'out' || sim.dark ? '#8b3a30' : '#ffb347'; wg.lineWidth = 2; wg.stroke() }
function loop(t) {
  if (!live) return; requestAnimationFrame(loop); const dt = Math.min(.1, (t - lastTime) / 1000) * FAST; lastTime = t
  if (!paused) {
    const waiting = talk.busy || speaking > 0, typing = $('say').value.trim() && performance.now() - typed < 12000 || !$('sheet').hidden
    if (!(speaking && !sim.gale && !sim.loose && sim.act.kind !== 'walk' && sim.queue.length)) sim.step(dt, { waiting: waiting && sim.act.kind !== 'walk', typing }); radio(); feel(dt)
    if (sim.over) return finish()
    if (sim.gale?.hit || sim.loose) { /* no time for the model now */ } else if (!talk.busy && !speaking) { if (pending || sim.queue.length) { const e = sim.queue.shift(), s = pending; pending = null; if (e?.urgent) flare('hit'); if (e) note(e.kind, e.text); exchange(e, s) } }
    else if (!talk.busy && pending && !sim.gale && !sim.loose) { const s = pending; pending = null; const e = sim.queue.shift(); if (e) note(e.kind, e.text); exchange(e, s) }
  }
  sound.tick(sim, tension, !paused); sound.score(tension, paused); wave(); state(); quick(); mind()
  $('clock').textContent = clock(); const left = Math.max(0, sim.limit - sim.t); $('storm').textContent = `风暴中心 ${left >= 60 ? Math.floor(left / 60) + ' 小时 ' : ''}${Math.floor(left % 60)} 分后到`; $('storm').className = left < 45 ? 'bad' : ''
  $('battery').textContent = Math.ceil(sim.battery) + '%'; $('battery').className = sim.battery < 20 ? 'bad' : ''; document.body.style.setProperty('--tense', tension.toFixed(3))
  chart.draw({ zone: duty.zone, lamp: sim.light, lampReal: sim.real2, eta: sim.eta, teamText: teamText(), route: ROUTE, meet: MEET, who: C.ta || '他', how: duty.how || 'mark', next: guess && sim.act.kind !== 'walk' && duty.how !== 'lost' ? plan?.[2]?.to : null, guess, goal, guesses: guesses.slice(-12), pin: sim.team.pin, team: sim.team.out ? sim.team.p : null, wind: sim.told, windName: compass(sim.told) }, t)
}

// ---- afterwards ----
const END = {
  found: ['找到他了', '嘎玛在电台里喊了一声“有人”。然后是很长一段风声，然后是两个人的喘气声。'], camp: ['他自己走回来了', '三号营地的帐篷拉链响了一下。有人在外面说，麻烦让一让。'], dawn: ['他撑到了天亮', '风停的时候，他还坐在避风的地方，手里攥着电台。'],
  fall: ['声音断了', '最后听到的，是雪塌下去的声音。'], cold: ['他不冷了', '说得越来越慢，后来就只剩下风声。'], silent: ['没有回应', '你又叫了很多遍。频道一直开着。'], lost: ['没有找到', '救援队用头灯照了很久。那里只有雪。'], time: ['风暴到了', '所有人必须撤回帐篷。你把音量开到最大，没有关机。']
}
async function finish() {
  live = false; const my = run, o = sim.over, S = sim, T = talk; sound.music(null)
  if (o.kind === 'found') { flare('stop'); hims(C.lines.found, { file: 'found-0', last: true }); others({ from: 'gama', text: GAMA }); talk.history.push({ who: 'him', text: C.lines.found }) }
  state(); if (o.kind === 'fall') { sound.tumble(); flare('hit') } $('battery').textContent = Math.ceil(S.battery) + '%'
  host.keep(C.id, o, CASES.indexOf(C) + 1); let after = null
  if (host.link.mode !== 'practice' && o.sent > 2) after = host.ask(o.good ? farewell(T) : review(T, o)).then(r => { const m = String(r.content).replace(/```(json)?/g, ''); return (m.match(/"say"\s*:\s*"((?:[^"\\]|\\.)*)"/)?.[1] || m).replace(/\\n/g, '').trim().slice(0, 180) }).catch(() => null)
  await line.catch(() => { }); await wait(o.good ? 1200 : 2600); if (my !== run) return
  $('end-back').src = asset(`img/${o.good ? 'saved' : 'lost'}.webp`); $('end-title').textContent = ta(END[o.kind][0]); $('end-text').innerHTML = ''; const p = t => { const e = document.createElement('span'); e.textContent = ta(t); $('end-text').append(e); return e }
  p(END[o.kind][1]); if (!o.good && lastSaid) p(`你说的最后一句话是：${lastSaid}`)
  const g = guesses.at(-1), off = g ? dist(g, o.p) : null, edge = o.closest
  $('facts').innerHTML = [[Math.round(o.t) + ' 分钟', '山上过去的时间'], [o.sent + ' 次', '你按下通话键'], [off == null ? '没有标过' : Math.round(off / STEP) + ' 步', '你最后标的位置差了'], [edge.kind ? Math.max(0, Math.round(edge.d / STEP)) + ' 步' : '一直很远', edge.kind ? `他离${{ cornice: '悬崖', band: '岩壁边缘', crack: '冰裂缝', iceslope: '冰坡', void: '乱冰' }[edge.kind]}最近时` : '他离危险的地方'], ...(!o.good && S.team.out ? [[Math.round(dist(S.team.p, o.p) / STEP) + ' 步', '救援队离他还有']] : []), ...(o.score ? [[o.score, '这一夜的分数']] : [])].map(([a, b]) => `<div><b>${a}</b><span>${ta(b)}</span></div>`).join('')
  show('end'); sound.tick(null, 0, false); sound.music(o.good ? 'good' : 'bad'); sound.clip('narr', 'end-' + o.kind, true, 1, 1, true); sound.speaking(6); $('end').scrollTop = 0; replay(S, my)
  if (after) { const e = p('……'); const t = await after; if (my !== run) return; if (t) { e.className = 'later'; e.textContent = o.good ? `三天后，你收到一段留言。\n${C.name}：${t}` : `第二天，嘎玛听完了整晚的录音，给你留了言。\n嘎玛：${t}` } else e.remove() }
}
const farewell = T => [{ role: 'system', content: `你扮演登山者。${C.self}\n三天前的夜里，前进营地的值班员用电台把你带下了山。你现在在医院，给对方留一段语音。提到那一夜通话里真的说过的一两件具体的事，尤其是对方答应过你的，或者哪句话让你站了起来。不要客套，不要煽情，像平时说话，最多 80 个字。只输出 JSON：{"say":"..."}` }, { role: 'user', content: '那一夜的通话：\n' + T.history.filter(h => h.who !== 'world').slice(-46).map(h => (h.who === 'him' ? '你：' : '值班员：') + h.text.replace('【电台里对方说】', '')).join('\n').slice(-7000) }]
const WHY = { time: '风暴到了，救援队只能撤回来', lost: '电台没电以后，在值班员标的位置没有找到人', fall: '人从山上滑了下去', cold: '人冻得太久', silent: '人睡着以后没有再回话' }
const review = (T, o) => [{ role: 'system', content: `你是救援队的嘎玛，话少，实在，不客套。昨晚的救援没有成功，原因是${WHY[o.kind]}。你听完了值班员和${C.name}的通话录音，给值班员留一段话。引用值班员说过的一句原话，说它起了什么作用。再指出一个可以做得更好的地方，要具体，比如哪一步耽误了时间，或者他说了什么而值班员没有回应。不责怪，不煽情，最多 90 个字。只输出 JSON：{"say":"..."}` }, { role: 'user', content: '通话录音：\n' + T.history.filter(h => h.who !== 'world').slice(-46).map(h => (h.who === 'him' ? C.name + '：' : '值班员：') + h.text.replace('【电台里对方说】', '')).join('\n').slice(-7000) }]
const NOTE = { edge: '他差点走下去', slip: '他滑倒了', fall: '雪塌了', light: '他看见假的灯', other: '他说有人跟着', sit: '他坐下了', out: '他睡着了', woke: '你把他叫醒了', blown: '被大风吹走', held: '你让他稳住了', loose: '绳子松了', dark: '电台没电' }
function trail(S, k) { const end = S.track.at(-1).t * k; const pts = S.track.filter(p => p.t <= end); return { pts, notes: S.marks.filter(m => NOTE[m.kind] && m.t <= end).filter((m, i, a) => !a.slice(i + 1).some(n => dist(n, m) < 16)).map(m => ({ x: m.x, y: m.y, text: ta(NOTE[m.kind]) })) } }
function frameOf(S, w, h) { const all = [...S.track, ...guesses, ...(S.team.out ? [S.team.p] : [])], x0 = Math.min(...all.map(p => p.x)) - 40, x1 = Math.max(...all.map(p => p.x)) + 60, y0 = Math.min(...all.map(p => p.y)) - 34, y1 = Math.max(...all.map(p => p.y)) + 34; return { x: (x0 + x1) / 2, y: (y0 + y1) / 2, k: Math.min(w / (x1 - x0), h / (y1 - y0), 4) } }
let view
function replay(S, my) {
  view ||= new Chart($('replay'), () => { }); view.size(); const f = frameOf(S, view.w, view.h); view.zoom = Math.max(.3, f.k / view.fit); view.x = f.x; view.y = f.y; const t0 = performance.now() + 900; $('replay-note').textContent = ta('红线是他真正走过的路，蓝线是你当时以为的位置。')
  const go = t => { if (my !== run || !$('end').classList.contains('show')) return; requestAnimationFrame(go); const k = Math.max(0, Math.min(1, (t - t0) / 9000)), { pts, notes } = trail(S, k); view.draw({ trail: pts, him: pts.at(-1), notes, guesses, guess: guesses.at(-1), team: S.team.out ? S.team.p : null }, t) }
  requestAnimationFrame(go)
}
$('again').onclick = () => { run++; intro(C) }; $('home').onclick = () => { run++; home() }
$('keep').onclick = async () => {
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1440; const g = c.getContext('2d'), back = $('end-back'); g.fillStyle = '#0b0e12'; g.fillRect(0, 0, 1080, 1440)
  if (back.naturalWidth) { const s = Math.max(1080 / back.naturalWidth, 1440 / back.naturalHeight); g.globalAlpha = .55; g.drawImage(back, (1080 - back.naturalWidth * s) / 2, (1440 - back.naturalHeight * s) / 2, back.naturalWidth * s, back.naturalHeight * s); g.globalAlpha = 1 }
  const F = s => `700 ${s}px "SR Serif","Noto Serif SC","Songti SC",serif`; g.fillStyle = '#fff'; g.font = F(76); g.fillText($('end-title').textContent, 70, 150); g.font = F(32); g.fillStyle = '#dfe6ee'; g.fillText(`八千米来电　${C.name}`, 72, 208); g.drawImage($('replay'), 70, 250, 940, 940 * $('replay').height / $('replay').width > 860 ? 860 : 940 * $('replay').height / $('replay').width)
  g.font = F(34); [...$('facts').children].slice(0, 4).forEach((d, i) => { const x = 72 + (i % 2) * 480, y = 1230 + Math.floor(i / 2) * 100; g.fillStyle = '#ffcf7a'; g.font = F(42); g.fillText(d.children[0].textContent, x, y); g.fillStyle = '#c9d3dd'; g.font = F(24); g.fillText(d.children[1].textContent, x, y + 36) })
  const url = c.toDataURL('image/jpeg', .88); try { if (!await host.album(url)) { const a = document.createElement('a'); a.href = url; a.download = '八千米来电.jpg'; a.click() } $('keep').textContent = '已保存' } catch { $('keep').textContent = '没有保存成功' }
  setTimeout(() => { $('keep').textContent = '保存记录图' }, 2500)
}
// The ending and the front page have no game loop, so music is kept up here.
setInterval(() => { if (!live) { sound.score(0); sound.tick(null, 0, false) } }, 200)
addEventListener('pointerdown', () => { sound.wake(); if (!live && $('title').classList.contains('show')) sound.music('title') }, { capture: true })
addEventListener('visibilitychange', () => sound.sleep(document.hidden))
host.frame(() => sound.sleep(true)); print(); home()
