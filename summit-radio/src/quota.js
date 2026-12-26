// How many nights a day a viewer may spend with the real model. The author pays
// for every one, so following and supporting the video add more. The page only
// keeps count honestly for honest players: the hard limit is the daily number
// set beside the key on the publishing site.
// Busy pages answer 307044. Wait and try again, a little longer each time.
export async function gently(job) { for (let i = 0; i < 3; i++) { try { return await job() } catch (e) { if (!String(e?.code ?? e?.message).includes('307044')) return; await new Promise(r => setTimeout(r, 3000 * 2 ** i + Math.random() * 2000)) } } }
const KEY = 'summit-radio-day', beijing = () => new Date(Date.now() + 8 * 36e5).toISOString().slice(0, 10)
export class Quota {
  constructor(rule, api, now = beijing) { this.rule = rule; this.api = api; this.now = now; this.day = now(); this.used = 0; this.follow = false; this.acts = [false, false, false]; this.failed = false; this.fits(this.local()) }
  local() { try { return JSON.parse(localStorage.getItem(KEY)) } catch { return null } }
  fits(v) { if (v?.day === this.day) this.used = Math.max(this.used, Number(v.used) || 0) }
  fresh() { const d = this.now(); if (d !== this.day) { this.day = d; this.used = 0 } }
  get triple() { return !!this.rule.video && this.acts.every(Boolean) }
  get total() { return this.rule.free + (this.follow ? this.rule.follow : 0) + (this.triple ? this.rule.triple : 0) }
  get left() { this.fresh(); return Math.max(0, this.total - this.used) }
  get more() { return (this.follow ? 0 : this.rule.follow) + (this.rule.video && !this.triple ? this.rule.triple : 0) }
  async load() { const a = await this.api('getCloudStorage'); if (a) try { const v = await a.getCloudStorage(['day']); if (v?.day) this.fits(JSON.parse(v.day)) } catch { } return this }
  // Asked when the paper is opened or the free nights are gone, never on a timer.
  async check() {
    this.failed = false
    const a = await this.api('getAuthorRelation')
    if (a) try { const r = await a.getAuthorRelation(); if (r.status === 'ok') this.follow = !!r.data.isFollowing; else this.failed = true } catch { this.failed = true } else this.failed = true
    if (!this.rule.video) return this
    const v = await this.api('getVideoUserActions')
    if (v) try { const r = await v.getVideoUserActions({ videos: [{ bvid: this.rule.video }] }), i = r.items?.[0]; if (i?.status === 'ok') this.acts = [!!i.liked, i.coinCount > 0, !!i.favorited]; else this.failed = true } catch { this.failed = true } else this.failed = true
    return this
  }
  // One night counts once he has really answered, so a dead line costs nothing.
  async take() {
    this.fresh(); this.used++; const v = JSON.stringify({ day: this.day, used: this.used }); try { localStorage.setItem(KEY, v) } catch { }
    const a = await this.api('setCloudStorage'); if (a) await gently(() => a.setCloudStorage({ day: v }))
  }
  async go(where) { const a = await this.api('navigate'), id = where === 'space' ? this.rule.space : this.rule.video; if (!a || !id) return false; try { await a.navigate({ type: where, id }); return true } catch { return false } }
}
