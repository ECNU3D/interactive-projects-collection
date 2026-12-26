// What the duty officer should do next. It only knows what is marked on the
// map and what he said, never where he really is.
import { place, dist, along, spine, cornice, STEP, GATE, RED } from './mountain.js'
import { ruler } from './nav.js'
export const MEET = place('wand-8')
export const ROUTE = [...['wand-1', 'wand-2', 'wand-3', 'wand-4', 'wand-5', 'wand-6', 'anchor'].map(place), { x: GATE, y: 338, name: '橙绳' }, { x: 219, y: 366, name: '橙绳末端' }, MEET]
const ANCHOR = place('anchor'), END = { x: 219, y: 366 }
export const ROPE = '抓住脚边橙色的绳子，顺着它一直往下走，走到头。'

const called = q => q.worn ? '号码磨没了的红旗' : q.name || '那儿'
const sp = t => /^\d/.test(t) ? ' ' + t : t
export class Duty {
  constructor(c = {}) { this.c = c; this.again = 0; this.last = null; this.at = null; this.how = null; this.leg = null; this.draft = null; this.goal = null; this.thing = null; this.saw = false; this.tell = ''; this.back = this.cord = this.edge = null; this.blank = false; this.tries = 0 }
  // near:  he can see this thing but may not be beside it
  // mark:  he is beside it, or the player tapped open snow
  // count: worked out from his steps      check: he stopped at something, which one?
  // lost:  no longer known
  // Seen from a distance is not the same as standing next to it.
  get beside() { return /摸到|摸着|走近|手边|跟前|旁边|到了/.test(this.words || '') }
  mark(p, beside = this.beside) { if (this.goal && p.name !== this.goal.name && this.how === 'check') this.strays = (this.strays || 0) + 1; this.at = { x: p.x, y: p.y }; this.thing = p.name ? p : null; this.how = p.name && !beside ? 'near' : 'mark'; this.leg = this.goal = this.back = this.cord = this.edge = null; this.saw = this.blank = false; this.tell = ''; this.tries = this.zone = 0 }
  // What he says about the ground tells which side of the ridge he is on, even
  // when there is nothing to see.
  // kind: which edge he shouted about, when he did.
  cue(say, kind) {
    this.words = (this.words || '') + say
    if (kind) this.edge = kind
    const nothing = /什么(都|也)没|啥(都|也)(没|看不)|什么(都|也)看不|是白|全白|白茫茫|白花花/.test(say) && !/旗|竹竿|绳|帐篷|瓶|铁环|桶|石/.test(say)
    if (!this.at) { this.blank = nothing; return }
    if (this.how === 'mark') return
    // The colour is asked once. Whatever he answers, the question is over.
    const had = this.cord; this.cord = null
    const y = this.at.y, move = (x, y, tell, back) => { this.at = { x, y }; this.how = 'count'; this.tell = tell; this.back = back ? { x: x + back, y: y > 325 ? y - 4 : y + 5, tell } : null; return true }
    if (/绳/.test(say) && !/没有?.{0,3}绳|没绳/.test(say) && y > 215 && y < 372) {
      if (/蓝/.test(say) && !/橙/.test(say)) { this.cord = null; return move(238, 247, '那是蓝绳，通到冰坡，不能跟着走。') }
      if (/白/.test(say) && !/橙|白的|全白/.test(say)) { this.cord = null; return move(262, 318, '那是白绳，下半截断了，不能跟着走。') }
      if (!/橙/.test(say) && !had && (this.asked = (this.asked || 0) + 1) < 4) { this.cord = true; return }
    }
    if (/橙/.test(say) && /绳/.test(say) && /脚边|往下伸|抓着|摸/.test(say) && !/没有?橙|没有绳|没绳/.test(say) && y > 215 && y < 372) return this.cord = null, /到头/.test(say) ? move(END.x, END.y, '') : move(GATE, Math.min(345, Math.max(303, y)), '')
    const wall = this.edge === 'band' || !this.edge && y > 268 && /石头.*空|岩壁|掉了一截|石壁/.test(say)
    if (y < 372 && wall && (kind || /崖|空|掉|断|石/.test(say))) { const x = Math.max(this.at.x, GATE + 14); return move(x, 331, '他在岩壁上沿。让他沿着边往西走，碰到绳子就停。', GATE - 12 - x) }
    if (y < 345 && /雪面?.{0,5}(没了|断)|就断了|是崖|悬崖|风.{0,6}(下面|底下|脚下).{0,3}(上|灌|涌|吹)|乱冰|碎冰/.test(say)) return move(spine(y) + cornice(y) - 9, y, '他到了东边的悬崖边上，先把他往西带回来。', -22)
    if (y < 345 && /蓝冰|硬冰|发蓝|全是冰|好滑|越来越陡/.test(say)) return move(spine(y) - 58, y, '他踩着蓝色的硬冰，那是西边的冰坡，先往东带回山脊。', 34)
    // Asked twice and still nothing to go by: carry on from the reckoned spot.
    if (this.how === 'lost' && (nothing || ++this.tries > 1)) return move(this.at.x, y, '先按推算的位置接着走，看见东西再核对。')
  }
  next() {
    const p = this.at; if (!p) return null
    if (p.y > RED + 2) return dist(p, MEET) > 16 && p.y < MEET.y + 6 ? MEET : null
    if (p.y > 291 && p.y < 350) return dist(p, ANCHOR) < 9 || Math.abs(p.x - GATE) < 5 && p.y > 300 ? END : ANCHOR
    return ROUTE.find(r => r.name !== '橙绳' && r.y > p.y + 9) || MEET
  }
  // After a wrong turn it is worth asking whether he still knows left from right.
  get confused() { return !!this.c.swap && (this.again > 0 || this.strays > 0) }
  // From a radio bearing: a circle, not a spot.
  fix(q) { this.at = { x: q.x, y: q.y }; this.how = 'count'; this.zone = q.r; this.leg = this.goal = this.back = this.cord = this.edge = null; this.saw = this.blank = false; this.tries = 0; this.tell = '他就在虚线大圈里，误差二十几步。先往下一站走，看见东西再核对。' }
  // He sets off on his own, in a direction he has told.
  wander(heading) { if (this.at) this.leg = { heading, from: this.at }; this.goal = null; this.saw = false }
  // Words for going to q from the marked spot.
  write(q, wind) {
    if (q === 'thing') { this.draft = { to: this.thing, key: '旁边' }; return '先走到你说的那样东西旁边，摸一摸，告诉我是什么。' }
    if (q === END && this.at.y < 352) { this.draft = { rope: true, key: '绳' }; return ROPE }
    const r = ruler(this.at, q, wind), t = r.steps > 160 ? r.text.replace(/\d+ 步/, '100 步') : r.text; this.draft = { heading: r.heading, key: r.side, goal: q.name ? q : null }
    if (q.name) { this.again = q === this.last ? this.again + 1 : 0; this.last = q }
    return (this.confused ? '先认左右，戴手表的那只是左手。' : '') + t + '看见东西就走到跟前，告诉我是什么。'
  }
  said(text) { const d = this.draft; this.leg = d && text.includes(d.key) ? { ...d, from: this.at } : null; this.words = ''; if (this.leg) { this.tell = ''; this.goal = d.goal || null; this.saw = false } this.draft = null }
  // He was told to go and did not. Beside it already, or there is no rope there.
  refused() { const l = this.leg; if (!l) return; this.leg = null; this.tell = l.heading != null ? '他没有往那边走。看看他说了什么理由，换个说法，或者重新标他的位置。' : ''; if (l.to) { this.at = { x: l.to.x, y: l.to.y }; this.how = 'mark' } else if (l.rope) { this.how = 'lost'; if (this.at.y < 345) this.at = { x: spine(268) - 12, y: 268 } } }
  // He stopped. Move the mark by the steps he counted, or admit it is unknown.
  stopped(kind, text) {
    if (!this.at) return false
    this.tell = ''; this.zone = 0; const n = Number(text?.match(/走了大约 (\d+) 步/)?.[1]) || 0, leg = this.leg; this.leg = null
    this.back = this.cord = this.edge = null; this.tries = 0
    if (kind === 'slip' && /跟着绳子一起掉/.test(text)) { this.at = { x: GATE, y: 357 }; this.how = 'mark'; return true }
    if (['blown', 'slip', 'edge'].includes(kind)) { this.how = 'lost'; return true }
    if (/绳子到头了/.test(text)) { this.at = { ...END }; this.how = 'mark'; return true }
    if (kind === 'seen') this.saw = true
    if (leg?.to) { this.at = { x: leg.to.x, y: leg.to.y }; this.how = 'mark' }
    else if (n && leg?.heading != null) { this.at = along(leg.from, leg.heading, n * STEP); this.how = this.saw && this.goal ? 'check' : 'count' }
    else if (n && leg?.rope) { this.at = { x: GATE, y: Math.min(END.y, leg.from.y + n * STEP) }; this.how = 'count' }
    else if (this.saw && n) this.how = this.goal ? 'check' : 'count'
    else if (n > 4) this.how = 'lost'
    return true
  }
  // One line of what to do, one line of how, and at most one button.
  task(sim) {
    const p = this.at, T = sim.team, act = sim.act.kind
    if (sim.dark) return T.pin && sim.finalPin ? ['等救援队', '他听不到你了。救援队正在往你标的位置走。'] : ['最后一次标位置', '他的电台没电了。点地图上他最可能在的地方，选“救援队去这儿”。']
    if (act === 'out') return ['把他叫醒', '一直喊他的名字，直到他回话。']
    if (act === 'sit' && p) return ['劝他站起来', '他走不动了。说说他在乎的人和事，档案里有。同一句话说两遍就没用了。']
    if (sim.warm > 0) return ['他说身上发热', '那是冻过头的错觉。马上叫他别脱衣服，把拉链拉好。']
    if (T.hunt && !sim.dark && act !== 'out' && act !== 'sit') return ['救援队听见他了', '他们正在过去找他。叫他站着别动，把头灯照亮。', { label: '写这句话', words: '救援队听见你了，正在过去。你站着别动，把头灯照亮。' }]
    if (sim.real2 && sim.light != null && act !== 'walk') return ['他看见救援队的灯了', '叫他朝灯走，提醒他慢一点。', { label: '写这句话', words: '那是救援队的灯，你慢慢朝灯走过去。' }]
    if (sim.light != null && !sim.real2 && act !== 'walk') return sim.fade > 0 ? ['灯没有闪，是幻觉', '人冻久了会看见不存在的灯。告诉他别过去，继续听你指路。', { label: '写这句话', words: '那盏灯是假的，是你冻出来的幻觉，别过去。继续听我指路。' }] : T.out ? ['他看见的灯可能是幻觉', p ? '黄线是他说的方向，救援队在绿点，两边对不上。让救援队闪灯核对一下。' : '让救援队闪灯核对一下，真的灯会闪三下。', { label: '闪灯核对', flash: true }] : ['他说看见灯了', '救援队还没出发，那不是他们。叫他别过去。']
    if (sim.ghost) return ['他觉得有人跟着他', '那是缺氧时的错觉，旁边没有别人。跟他说几句话，让他安心。']
    if (T.out && !T.pin && p) return ['让救援队先出发', '他们上山要很久。先去绿圈等着，不用等他走到。', { label: '叫他们出发', pin: MEET }]
    if (!p && this.blank) return ['他身边什么都没有', '让他走一小段，看见东西再停下。', { label: '写这句话', words: '往下坡走 40 步，看见东西就停下告诉我。' }]
    if (!p) return ['第 1 步：弄清他在哪儿', sim.count.sent < 1 ? '打字问他身边有什么。' : '在地图上点他说的那样东西，选“他在这儿”。分不清就让他凑近看颜色、号码、布条。']
    if (act === 'walk') return ['他正在走', '听他说看见了什么。他说不对劲，马上喊停。']
    if (this.cord) return ['他脚边有一根绳子', '先问颜色。只有橙色的能下去，白色的断了，蓝色的通到冰坡。', { label: '写这句话', words: '你摸一摸脚边那根绳子，是什么颜色？' }]
    if (this.how === 'lost') return ['重新找他的位置', sim.finds > 0 ? '问他身边有什么，在地图上点那样东西。他什么都看不见，就测一下他的位置。' : '他现在的位置不确定。问他身边有什么，在地图上点那样东西。', sim.finds > 0 ? { label: `测位置，剩 ${sim.finds} 次`, find: true } : undefined].filter(Boolean)
    if (this.how === 'near') return [`先让他走到${sp(called(this.thing))}旁边`, '站在它旁边，后面指的路才准。', { label: '写这句话', to: 'thing' }]
    if (this.how === 'check') return ['对一对他身边的东西', `他说的像${sp(called(this.goal))}吗？不像就在地图上点他说的那一样。`, { label: `对，是${this.goal.worn ? '它' : sp(this.goal.name)}`, yes: this.goal }]
    if (this.back) return ['先离开危险的地方', this.tell, { label: '写指路的话', to: this.back }]
    const q = this.next(), tail = this.confused && q && q !== END ? '他可能分不清左右了。档案里写了，他的手表戴在左手。' : this.again > 1 ? '走了几次都没到，位置多半标错了。问问他附近有什么，重新标一次。' : this.tell && (this.how === 'count' || this.how === 'mark') ? this.tell : this.how === 'count' ? '蓝圈是按步数推算的。他说身边有别的东西，就点那样东西重新标。' : ''
    if (q) {
      const go = { label: '写指路的话', to: q }
      if (q === END) return ['第 3 步：下岩壁', '只有橙色的绳子能下去。', go]
      if (p.y > 350) return ['第 4 步：带他去会合点', tail || '就在绿圈里，救援队能上到那儿。', go]
      return [`第 2 步：带他去${sp(called(q))}`, tail || '沿绿线一段一段往下走，会合点在最下面的绿圈。', go]
    }
    if (!T.out) return ['第 5 步：等救援队', '他到会合点了。救援队还没出发，陪他说话，别让他睡着。']
    if (!T.pin || dist(T.pin, p) > 9) return ['第 5 步：叫救援队过来', '救援队只去你标的位置，离他二十几步以内才看得见人。', { label: '让救援队去他那儿', pin: p }]
    if (sim.eta < 1) return ['救援队到了，没看见他', '让救援队闪灯，再问他灯在哪边，叫他朝灯走。', { label: '让救援队闪灯', flash: true }]
    return ['第 5 步：等救援队', '他们正在过去。陪他说话，让他把头灯朝下坡照。']
  }
}
