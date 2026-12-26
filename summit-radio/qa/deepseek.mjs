// Local testing only. The key stays in the user's own file and is never printed.
import fs from 'node:fs'
export const KEY_FILE = process.env.DEEPSEEK_KEY_FILE || 'C:/Users/shang/zheyu/DeepSeek API.txt'
const key = () => fs.readFileSync(KEY_FILE, 'utf8').trim()
export const spent = { calls: 0, input: 0, cached: 0, output: 0, ms: 0 }
export async function ask(messages, { maxTokens = 1200, temperature = 1, model = 'deepseek-flash', thinking, effort } = {}) {
  for (let i = 0; ; i++) {
    const t = Date.now()
    try {
      const r = await fetch('https://api.deepseek.com/chat/completions', { method: 'POST', headers: { authorization: 'Bearer ' + key(), 'content-type': 'application/json' }, body: JSON.stringify({ model, messages, max_tokens: maxTokens, temperature, ...(thinking === false ? { thinking: { type: 'disabled' } } : {}), ...(effort ? { reasoning_effort: effort } : {}) }), signal: AbortSignal.timeout(60000) })
      if (!r.ok) throw Error('HTTP ' + r.status + ' ' + (await r.text()).slice(0, 200))
      const j = await r.json(), u = j.usage; spent.calls++; spent.input += u.prompt_tokens; spent.cached += u.prompt_cache_hit_tokens || 0; spent.output += u.completion_tokens; spent.ms += Date.now() - t
      return { content: j.choices[0].message.content, finishReason: j.choices[0].finish_reason, usage: { inputTokens: u.prompt_tokens, outputTokens: u.completion_tokens }, ms: Date.now() - t }
    } catch (e) { if (i >= 2) throw e; await new Promise(r => setTimeout(r, 1200 * (i + 1))) }
  }
}
