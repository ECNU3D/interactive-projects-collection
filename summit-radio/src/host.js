// Everything the Bilibili page offers. Each call does nothing elsewhere, and a
// refused call never stops the game.
import { practice } from './practice.js'
import { gently } from './quota.js'
const root = document.documentElement, tag = document.getElementById('toy-sdk')
const sdk = tag ? new Promise(r => { const look = () => globalThis.toy && r(globalThis.toy); look(); tag.addEventListener('load', look); tag.addEventListener('error', () => r(null)); addEventListener('load', look); setTimeout(() => r(globalThis.toy || null), 8000) }) : Promise.resolve(null)
export async function can(name) { const api = await sdk; if (!api || typeof api[name] !== 'function') return null; try { return !api.isSupport || await api.isSupport(name) ? api : null } catch { return null } }
export async function frame(closing) {
  const fit = s => { for (const side of ['top', 'right', 'bottom', 'left']) { const n = Number(s?.safeArea?.[side]); if (Number.isFinite(n)) root.style.setProperty('--safe-' + side, Math.max(0, n) + 'px') } }
  const a = await can('onContainerChange'); if (a) try { a.onContainerChange(fit) } catch { }
  const m = await can('setContainerMode'); if (m) try { await m.setContainerMode({ immersive: true }) } catch { }
  const p = await can('onPageClose'); if (p) try { p.onPageClose(closing) } catch { }
}
// ---- the model ----
const local = typeof DEV !== 'undefined' && DEV
export const link = { mode: null, why: '' }
export async function connect() {
  if (local && !/practice/.test(location.search) && !globalThis.toy) { link.mode = 'dev'; return link }
  link.mode = await can('llmChat') ? 'toy' : 'practice'; return link
}
export async function ask(messages) {
  if (link.mode === 'practice') return practice(messages)
  if (local && link.mode === 'dev') { const r = await fetch('./llm', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ messages }) }); if (!r.ok) throw Object.assign(Error('本地模型没有回应'), { llmCode: 'vendor_error' }); return r.json() }
  const api = await sdk
  return Promise.race([api.llmChat({ messages, maxTokens: 2048, temperature: 1 }), new Promise((_, no) => setTimeout(() => no(Object.assign(Error('信号太差，没有回应'), { llmCode: 'timeout' })), 25000))])
}
// ---- what players type ----
// Bilibili wants every typed line checked before it is used. Only a clear yes
// lets it through: 'ok', 'rejected', 'login', 'busy' or 'unavailable'.
export async function safe(text) {
  if (!tag) return 'ok'
  const api = await can('checkInputSafety'); if (!api) return 'unavailable'
  try { const r = await Promise.race([api.checkInputSafety({ text, scene: 'radio' }), new Promise((_, no) => setTimeout(() => no(Error('timeout')), 8000))]); return r.passed === true ? 'ok' : r.status === 'rejected' ? 'rejected' : 'unavailable' }
  catch (e) { return /not_log/.test(e?.type) ? 'login' : String(e?.code ?? e?.message).includes('307044') ? 'busy' : 'unavailable' }
}
// ---- results ----
const KEY = 'summit-radio'
export const saved = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {} } catch { return {} } }
export async function load() {
  const api = await can('getCloudStorage'); if (!api) return saved()
  try { const v = await api.getCloudStorage(['best']), far = v.best ? JSON.parse(v.best) : {}, near = saved(); for (const k in far) if (!near[k] || (far[k].score || 0) > (near[k].score || 0)) near[k] = far[k]; localStorage.setItem(KEY, JSON.stringify(near)); return near } catch { return saved() }
}
export async function keep(id, result, board) {
  const all = saved(), old = all[id]; all[id] = { score: Math.max(result.score, old?.score || 0), good: result.good || !!old?.good, n: (old?.n || 0) + 1 }
  try { localStorage.setItem(KEY, JSON.stringify(all)) } catch { }
  const c = await can('setCloudStorage'); if (c) await gently(() => c.setCloudStorage({ best: JSON.stringify(all) }))
  if (result.score > 0 && link.mode !== 'practice') { const r = await can('submitScore'); if (r) await gently(() => r.submitScore({ board, score: result.score })) }
}
export async function album(data) { const api = await can('saveImageToAlbum'); if (!api) return false; await api.saveImageToAlbum({ base64Data: data, hintMsg: '需要相册权限来保存这一夜的记录' }); return true }
