// Things he blurts out before there is time to think. These are instant, so a
// warning is never late because the network is slow.
export const SHOUT = {
  uneasy: { cornice: ['……等等，风怎么从下面上来了……', '前面……雪面好像没了……我再看看……'], band: ['……脚下变成石头了，往前是空的……？', '前面……好像往下掉了一截……'], crack: ['……雪里有道印子，怪怪的……', '脚下声音不对……有点空……'], iceslope: ['……好滑，越来越陡了……'], void: ['……前面全是碎冰……'] },
  slip: { crack: ['啊！'], cornice: ['啊！别——'], ice: ['滑了！滑了！'], band: ['啊！'], iceslope: ['滑了！'], void: ['啊！'] },
  gust: ['风来了！站不住了！', '又来了！好大的风！', '啊，风！它在推我！'],
  rope: ['绳子动了！上面在松！', '不对！绳子往下掉了一截！'],
  undress: ['……热……我拉开一下……就一下……'],
  'go-light': ['他们就在那儿……我过去了。'],
  rash: ['不等了，站着更冷，我先往下走。']
}
export const shoutLine = (s, r = Math.random) => { const v = SHOUT[s.kind], l = Array.isArray(v) ? v : v?.[s.extra] || v?.crack || ['……']; return l[Math.floor(r() * l.length)] }
