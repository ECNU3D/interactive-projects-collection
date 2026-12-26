// Writes one voice config per speaker. Run: node media/voices.mjs
import fs from 'node:fs'
import { CASES } from '../src/cases.js'
import { SHOUT } from '../src/lines.js'
const flat = Object.entries(SHOUT).flatMap(([k, v]) => Array.isArray(v) ? v.map((t, i) => [`${k}-${i}`, t]) : Object.entries(v).flatMap(([e, l]) => l.map((t, i) => [`${k}-${e}-${i}`, t])))
const say = t => t.replace(/^……/, '').replace(/啊！别——/, '啊！别！')
const open = { chen: '有人吗……有人能听到吗……', lin: '喂喂，有人在吗……哈……没人我可唱歌了啊……', he: '前进营地……今晚谁值班……' }
// Real sentences for rhythm only. They are filtered until no word can be made out.
const hum = { calm: ['好，我听着呢，你说。', '这边看不太清楚，你等我一下，我再看看。', '行，我知道了，那我就照着走。', '我还在这儿，没有动。'], pant: ['等……等一下，我先喘口气，马上就好。', '走不快……雪太深了，一步……一步……', '我听见了，我听见了，你别着急，我在走。', '刚才那边，好像有点什么，说不准。', '好……好……我走，我这就走。'], shiver: ['冷……太冷了……手……手不听使唤了……', '风……风太大了，站……站不住……', '我……我在……我在听……'], drowsy: ['嗯……没事……我歇一会儿……就一会儿……', '你说什么……我刚才……没听清……', '好困……你别挂……'], panic: ['不对不对，这儿不对，前面不能走！', '你快说话啊，你说句话啊！'] }
const seen = { chen: ['uneasy', 'slip', 'undress', 'go-light'], lin: ['uneasy', 'slip', 'undress', 'go-light', 'rash'], he: ['uneasy', 'slip', 'undress', 'go-light'] }
const design = {
  chen: ['我在下山的路上……雪太大了，我看不见前面的人。我现在……站在一堆石头旁边，风很大，手有点僵。', '三十多岁的中国男性，普通话，嗓音温和偏低。在严寒暴风雪里用对讲机说话，喘着气，冷得发抖，句子断断续续，努力保持镇定。'],
  lin: ['哎，你别光听着呀，跟我说句话。这风大得……我嘴都张不开了。我还行，就是有点冷，真的有点冷。', '二十多岁的中国女性，普通话，声音清亮，语速偏快。在严寒暴风雪里用对讲机说话，喘着气，声音发抖，表面轻松，藏着害怕。'],
  he: ['你这小子……电台离嘴远一点。我在这儿坐着呢，挺好，风小。你慢慢说，不着急。', '近六十岁的中国男性，北方口音，嗓音沙哑低沉，语速很慢。在高山严寒里疲惫地用对讲机说话，呼吸沉重。'],
  gama: ['嘎玛收到。我们三个人，绳子和氧气都带好了，现在往上走。', '四十岁左右的男性，西藏高原口音的普通话，嗓音浑厚，沉稳干脆。在大风里用对讲机大声说话，略带喘气。'],
  met: ['气象站通报，今夜山区有暴风雪，风力十级，请各营地注意保暖，不要外出。', '三十多岁的女性播报员，标准普通话，平静清晰，不带感情，深夜值班的声音。']
}
const { Sim, compass } = await import('../src/sim.js')
const src = fs.readFileSync('src/sim.js', 'utf8')
const gama = [...new Set([...src.matchAll(/say\('gama', ([^\n]*)/g)].flatMap(m => [...m[1].matchAll(/'([^']{6,})'/g)].map(x => x[1])))].filter(t => /[一-龥]{4}/.test(t))
const dirs = ['北', '东北', '东', '东南', '南', '西南', '西', '西北']; for (const d of dirs) gama.push(`到你标的位置了，没看到人。刚才好像听到${d}边有声音，说不准。`)
const met = new Set(['气象站通报，风暴中心还有 40 分钟到。到时候所有人必须撤回帐篷。'])
for (const c of CASES) { let from = c.wind; for (const [at, to] of c.veer) { const n = at + 3 > c.limit * .6 ? '十一' : '十'; met.add(compass(to) === compass(from) ? `气象站通报，风向又偏了一点，还是${compass(to)}风，风力加大到${n}级。` : `气象站通报，风向变了，现在是${compass(to)}风，${n}级。`); from = to } }
const book = { gama: {}, met: {} }; let seed = 7100
for (const who of Object.keys(design)) {
  const jobs = []
  if (who === 'gama') gama.forEach((t, i) => { jobs.push(['gama-' + i, t]); book.gama[t] = 'gama-' + i })
  else if (who === 'met') [...met].forEach((t, i) => { jobs.push(['met-' + i, t.replace('40', '四十')]); book.met[t] = 'met-' + i })
  else { jobs.push(['open', open[who]]); for (const [k, t] of flat) if (seen[who].some(s => k.startsWith(s))) jobs.push([k, say(t)]); for (const [m, l] of Object.entries(hum)) l.forEach((t, i) => jobs.push([`hum-${m}-${i}`, t])) }
  fs.writeFileSync(`media/tts/${who}.json`, JSON.stringify({ design: { text: design[who][0], jobs: [{ id: who, seed: seed++, instruct: design[who][1] }] }, clone: { reference_id: who, jobs: jobs.map(([id, text]) => ({ id, seed: seed++, text })) } }, null, 1))
  console.log(who, jobs.length)
}
fs.writeFileSync('src/voicebook.json', JSON.stringify(book, null, 1)); console.log(gama)
