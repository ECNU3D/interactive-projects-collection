// One exchange: ask the model, apply what it chose, report what he said.
import { messages, scene, read } from './brain.js'
import { order } from './practice.js'
// What the last thing said did to him, in words a player can read.
const WORDS = [['更信你了', '没那么信你了', 1.4], ['有力气了一点', '泄气了', 4], ['镇定了一点', '更慌了', 3]]
export function effect(was, now, out, said, sim) {
  const list = WORDS.map(([up, down, min], i) => ({ d: (now[i] - was[i]) / min, up, down })).filter(v => Math.abs(v.d) >= 1).sort((a, b) => Math.abs(b.d) - Math.abs(a.d)).slice(0, 2).map(v => v.d > 0 ? v.up : v.down)
  if (/往.*走|\d+ ?步|下去|顺着|站起来/.test(said) && !/[吗？?]/.test(said) && !out.did && !sim.over) list.push('没有照做')
  return list
}
export class Talk {
  constructor(sim, ask) { this.sim = sim; this.ask = ask; this.history = []; this.busy = false; this.log = [] }
  async turn({ event = null, said = null }) {
    const sim = this.sim, now = scene(sim, { event, said })
    if (event) this.history.push({ who: 'world', text: `【刚刚】${event.text}` })
    const past = event ? this.history.slice(0, -1) : this.history
    this.busy = true
    try {
      let out = null, use = null
      for (let i = 0; i < 2 && !out; i++) { const r = await this.ask(messages(sim.c, past, now)); use = r.usage; out = read(r.content) }
      if (!out) throw Object.assign(Error('empty'), { llmCode: 'empty' })
      if (said) this.history.push({ who: 'me', text: `【电台里对方说】${said}` })
      this.history.push({ who: 'him', text: out.say, do: out.do, heart: out.heart, calm: out.calm, mood: out.mood })
      const was = [sim.trust, sim.will, sim.calm]
      out.did = sim.over ? false : this.apply(out, said, event)
      if (said) out.effect = effect(was, [sim.trust, sim.will, sim.calm], out, said, sim)
      if (!sim.over) sim.spoke(out.say)
      this.log.push({ t: sim.t, now, said, event: event?.kind, out, use })
      return out
    } catch (e) { if (event) this.history = this.history.filter(h => h.text !== `【刚刚】${event.text}`); throw e } finally { this.busy = false }
  }
  apply(out, said, event) {
    const sim = this.sim; if (said) sim.moved(out.heart, out.calm)
    if (said && sim.act.kind === 'sit' && /起来|起身|走/.test(said) && ['none', undefined, 'keep'].includes(out.do?.kind) && /起来|站起|我起|我站/.test(out.say) && !/起不来|不起|不想|站不起|不行/.test(out.say)) out.do = { kind: 'stand' }
    // He agreed out loud to clear directions but forgot to act on them.
    if (said && /\d+ ?步/.test(said) && ['none', 'stand', 'keep', 'stop', undefined].includes(out.do?.kind) && /走|步|行|好|转/.test(out.say) && !/不走|不去|不行|不敢|别|崖|断|空的|过不去|[？?]/.test(out.say)) out.do = order(said) || out.do
    const kind = out.do?.kind; if (!kind || kind === 'none') return false
    // News comes first. He waits for an answer before acting on the big moments.
    if (!said && ['light', 'warm', 'edge', 'slip', 'other', 'silence', 'ask', 'blown', 'held', 'ropeheld'].includes(event?.kind) && kind !== 'sit') return false
    return sim.order(out.do)
  }
}
