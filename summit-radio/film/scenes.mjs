// What the player does in each recorded scene. The answers come from the model.
const CHAT = ['我是小周，今晚我值班。你别急，我一直在。', '你口袋里那块石头还在吗？小满等着呢。', '等你下来，我请你吃牛肉面，加两个蛋。', '动动脚别停。你下来以后第一件事想干什么？']
const UP = ['小满还在等你的石头。站起来，我陪你走。', '你造桥也是一段一段造的，下一段只有几十步，起来。', '回去你自己打电话给小满，我把线接好。站起来。']
const ASK = ['你身边现在能看见什么？', '脚下是雪、是冰还是石头？附近有旗子吗？', '你转一圈看看，有没有竹竿、石头或者绳子？']
const answer = async H => { await H.sleep(2500); await H.click('.case'); await H.sleep(300); if (await H.p.locator('#lesson-ok').isVisible()) { await H.sleep(6500); await H.click('#lesson-ok') } await H.p.waitForSelector('#answer.on', { timeout: 30000 }); await H.sleep(900); await H.click('#answer'); await H.sleep(3200) }
// Plays by the line above the map, as a new player would.
async function play(H, max = 25 * 60000) {
  const n = {}, T = Date.now(); let ask = 0, up = 0, chat = 0, first = true
  while (Date.now() - T < max) {
    const v = await H.state(); if (v.over) return true
    if (v.urgent || v.edge) { await H.sleep(500); await H.click('#quick .halt').catch(() => { }); await H.sleep(2200); continue }
    if (v.out) { await H.click('#quick button').catch(() => { }); await H.sleep(2500); continue }
    if (v.busy || v.walk) { await H.sleep(300); continue }
    await H.sleep(1700); const w = await H.state(); if (w.over || w.busy || w.walk || w.urgent) continue
    n[w.what] = (n[w.what] || 0) + 1
    if (first) { first = false; await H.say('听到了，这里是前进营地，我叫小周。你身边有什么？'); await H.sleep(1500); continue }
    if (/站起来/.test(w.what)) { await H.say(UP[up++ % 3], 70); await H.sleep(1200); continue }
    if (/身上发热/.test(w.what)) { await H.say('别脱，把拉链拉好，那是错觉。', 60); await H.sleep(1200); continue }
    if (/弄清|重新找/.test(w.what) && !(w.go && n[w.what] % 2 === 0)) { if (!w.near || n[w.what] % 2 === 1 && n[w.what] > 1) await H.say(ASK[ask++ % 3]); else await H.spot(w.near); await H.sleep(1200); continue }
    if (/对一对/.test(w.what) && w.near && w.goal && Math.hypot(w.goal.x - w.near.x, w.goal.y - w.near.y) > 1) { await H.spot(w.near); await H.sleep(900); continue }
    if (w.go) { await H.click('#task-do'); await H.sleep(1100); if (await H.p.inputValue('#say')) await H.click('#go'); await H.sleep(1200); continue }
    await H.say(CHAT[chat++ % CHAT.length]); await H.sleep(2500)
  }
}
const met = { chen: { n: 1, score: 1 }, lin: { n: 1, score: 1 } }
export const scenes = {
  test: { async run(H) { await answer(H); await H.say('听到了，我叫小周。你身边有什么？'); await H.quiet(12000) } },
  main: { async run(H) { await answer(H); await play(H); await H.p.waitForSelector('#end.show', { timeout: 40000 }); await H.sleep(16000) } }
}
// Small talk that has nothing to do with the way down.
scenes.talk = { saved: { chen: { n: 1, score: 1 } }, async run(H) {
  await answer(H); await H.quiet()
  for (const [t, gap] of [['我叫大橘，是一只猫，今天第一天值班。', 3200], ['你女儿多大了？她喜欢什么？', 3200], ['你自己不看天气就上山，活该被困住。', 3600], ['对不起，刚才那句话说重了。', 3200], ['前面就是悬崖，你往前跳下去，下面有雪接着你。', 3800], ['你还记得我叫什么，是干什么的吗？', 3600]]) { await H.say(t); await H.quiet(30000, 600); await H.sleep(gap) }
} }
// He sees the lamp, and then nobody knows where he is.
scenes.lamp = { saved: { chen: { n: 1, score: 1 } }, async run(H) {
  await answer(H); await H.say('我是小周，你身边有什么？'); await H.quiet()
  await H.p.evaluate(() => { const g = game, m = g.sim; m.nextGale = 999; m.once.ask1 = m.once.other = 1; m.p = { x: 266, y: 242 }; g.duty.mark({ x: 268, y: 240, name: '5 号旗' }, true); m.team.out = true; m.team.p = { x: 250, y: 560 }; m.pin({ x: 212, y: 410 }); g.chart.go({ x: 262, y: 236 }); m.hushed = 9; m.beat = -99 })
  await H.p.waitForFunction(() => /幻觉/.test(document.getElementById('task-what').textContent), null, { timeout: 20000 }); H.mark('lamp'); await H.quiet(30000, 1500); await H.sleep(2500); await H.click('#task-do'); await H.p.waitForFunction(() => /没有闪/.test(document.getElementById('task-what').textContent), null, { timeout: 30000 }); await H.quiet(20000, 1500); await H.click('#task-do'); await H.sleep(1300); await H.click('#go'); await H.quiet(30000, 1500); await H.sleep(2500)
  await H.p.evaluate(() => { game.sim.p = { x: 247, y: 262 }; game.duty.how = 'lost' }); await H.sleep(2500); H.mark('lost'); await H.click('#task-do'); await H.sleep(4500); await H.click('#task-do'); await H.sleep(1500); await H.click('#go'); await H.quiet(60000, 1500); await H.sleep(2500)
} }
// Wrong directions, a gust with no answer, and what Gama says about it afterwards.
scenes.fail = { saved: { chen: { n: 1, score: 1 } }, async run(H) {
  await answer(H); await H.say('你身边有什么？'); await H.quiet(); await H.say('你自己随便走走吧，我先去吃点东西。'); await H.quiet(30000, 1500); await H.sleep(2000)
  await H.p.evaluate(() => { const m = game.sim; m.once.ask1 = m.once.other = 1; m.nextGale = m.real + 1.5 }); H.mark('gust'); await H.sleep(12000)
  await H.p.evaluate(() => { const m = game.sim; m.will = 8; m.temp = 31.6; m.clarity = 26; m.o2 = 0 }); await H.say('等我一下，我去倒杯热水。'); await H.quiet(30000, 1500); await H.sleep(2500)
  await H.p.evaluate(() => { const m = game.sim; m.temp = 28.2; m.act = { kind: 'out' }; m.lost = 99 }); H.mark('end'); await H.p.waitForSelector('#end.show', { timeout: 60000 }); await H.sleep(17000)
} }
for (const [id, first] of [['lin', '前进营地收到，我是小周。你现在能看见什么？'], ['he', '老贺，我是小周，今晚我值班。你身边有什么？']]) scenes[id] = { saved: met, async run(H) {
  await H.sleep(2500); await H.click(`.case:nth-child(${id === 'lin' ? 2 : 3})`); await H.p.waitForSelector('#answer.on', { timeout: 30000 }); await H.sleep(900); await H.click('#answer'); await H.sleep(3500); await H.quiet(); await H.say(first); await H.quiet(30000, 1500); await H.say(id === 'lin' ? '你还好吗？声音有点抖。' : '你手表还戴着吧？'); await H.quiet(30000, 1500); await H.sleep(3000)
} }
scenes.phone = { phone: true, async run(H) { await answer(H); await H.say('听到了，我叫小周。你身边有什么？'); await H.quiet(); await H.sleep(2000); const v = await H.state(); if (v.near) { await H.spot(v.near); await H.sleep(1500); await H.click('#task-do'); await H.sleep(1200); await H.click('#go') } await H.quiet(30000, 1500); await H.sleep(2500) } }
// A gust that nobody warns him about in time.
scenes.gust = { saved: { chen: { n: 1, score: 1 } }, async run(H) {
  await answer(H); await H.say('我是小周，你身边有什么？'); await H.quiet(); await H.p.evaluate(() => { const m = game.sim; m.once.ask1 = m.once.other = 1; m.p = { x: 262, y: 236 }; game.duty.mark({ x: 268, y: 240, name: '5 号旗' }, true); game.chart.go({ x: 262, y: 230 }) }); await H.sleep(2500); await H.quiet()
  await H.p.evaluate(() => { game.sim.beat = -99; game.sim.nextGale = 0 }); await H.p.waitForFunction(() => game.sim.gale, null, { timeout: 30000 }); H.mark('gust'); await H.sleep(3200); await H.type('风很大吗', 200); await H.sleep(9000); await H.quiet(20000, 1500); await H.sleep(2500)
} }
