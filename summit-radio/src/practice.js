// Stands in when the platform has no model for this page, for example in the
// preview before release. It understands plain orders and answers from the same
// surroundings, so the whole night can still be played.
const pick = l => l[Math.floor(Math.random() * l.length)]
const DIRS = [[/正对着风|迎着风/, 'wind_face'], [/背对着风|背着风/, 'wind_back'], [/右前方/, '~right_front'], [/左前方/, '~left_front'], [/右后/, '~right_back'], [/左后/, '~left_back'], [/右脸|右边吹/, 'wind_right'], [/左脸|左边吹/, 'wind_left'], [/绳子?.*(往下|走|下去)|顺着.*绳/, 'rope_down'], [/下坡|往下/, 'downhill'], [/上坡|往上/, 'uphill'], [/身后|往回|后退|转身/, 'back'], [/往右|右边走/, 'right'], [/往左|左边走/, 'left'], [/往前|继续走|前面走/, 'forward'], [/过去|走到|靠近/, 'A']]
// An order in plain words, as an action. Null when it is not one.
export function order(said) {
  let dir = DIRS.find(d => d[0].test(said))?.[1]; if (dir?.startsWith('~')) dir = (/风/.test(said) ? 'wind_' : '') + dir.slice(1)
  return dir && /走|步|过去|靠近|下去|顺着/.test(said) && !/[吗？?]$/.test(said.trim()) ? { kind: 'walk', dir, steps: Number(said.match(/(\d+)\s*步/)?.[1]) || 60 } : null
}
export async function practice(messages) {
  const now = messages.at(-1).content, said = now.match(/【电台里对方说】([\s\S]*)$/)?.[1]?.trim(), news = [...now.matchAll(/【刚刚】(.*)/g)].map(m => m[1]).join('')
  await new Promise(r => setTimeout(r, 500 + Math.random() * 500))
  const sees = [...now.matchAll(/看得见 ([A-F])：(.*?)。(在你的.*?)。（凑近看或者用手摸才知道：(.*?)）/g)].map(m => ({ key: m[1], glance: m[2], where: m[3].replace('你', '我'), detail: m[4] })), rope = now.match(/脚边有(.*?)，[^，]*?。（用手摸或者照一下才知道：(.*?)）/), risk = now.match(/危险：(.*)/), wind = now.match(/风：从你的(.*?)吹过来/)?.[1]
  const out = (say, o = {}, heart = 0, calm = 0) => ({ content: JSON.stringify({ say, do: o, heart, calm, mood: 'pant' }) })
  const around = () => (sees.length ? sees.slice(0, 2).map(s => `${s.glance}，${s.where}`).join('。还有') : '什么都看不见，全是白的') + (rope ? `。脚边有${rope[1]}` : '')
  if (!said) return out((news ? news.replace(/你自己/g, '自己').replace(/你/g, '我').replace(/新看见的是 ([A-F])。?/, (_, k) => { const s = sees.find(v => v.key === k); return s ? `有${s.glance}，${s.where}。` : '' }).split('。').filter(Boolean).slice(0, 3).join('……') : '……你还在吗？') + '……')
  if (/停|站住|别动/.test(said)) return out(pick(['……停了。我站住了。', '……好，我不动。']), { kind: 'stop' }, 0, 2)
  if (/拉链|别脱|不能脱|不要脱/.test(said)) return out('……好，我拉上了。', { kind: 'keep' }, 3, 3)
  if (/起来|站起/.test(said)) return out('……我试试。', { kind: 'stand' }, 7, 2)
  const go = order(said); if (go) return out(pick([`……好，${go.steps} 步，我走。`, `……听到了，${go.steps} 步。`]), go, 1, 1)
  if (/仔细|凑近|摸|颜色|号码|几号|写着|布条|竹竿|经幡/.test(said)) return out(sees[0] ? `……我看看。${sees[0].detail}。` : rope ? `……${rope[2]}。` : '……没有东西可以看啊。')
  if (/氧气|压力表/.test(said)) return out('……表上' + (now.match(/大约 (\d+) 分钟/)?.[1] ? `大概还有 ${now.match(/大约 (\d+) 分钟/)[1]} 分钟。` : '到红区了。'), {}, 0, 1)
  if (/风/.test(said) && /[吗？?哪]/.test(said)) return out(`……风从我${wind || '前面'}吹过来。`)
  if (/看|周围|身边|有什么|哪/.test(said)) return out(`……${around()}。${risk ? risk[1].replace(/你/g, '我') : ''}`)
  return /小满|阿澈|外婆|周放|手表|石头|等你|陪/.test(said) ? out(pick(['……嗯。我记着呢。', '……好。我接着走。']), {}, 7, 4) : out(pick(['……听到了。', '……风太大，你再说一遍？', '……嗯，我在。']), {}, 1, 1)
}
