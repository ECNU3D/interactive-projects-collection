const PAGE_HELPERS = () => {
  // Field units (1200 × 440) to client pixels.
  window.__fc = (fx, fy) => {
    const s = document.querySelector('#stage').getBoundingClientRect();
    return [s.left + (fx / 1200) * s.width, s.top + (fy / 440) * s.height];
  };
  window.__center = (sel) => {
    const r = document.querySelector(sel).getBoundingClientRect();
    return [r.left + r.width / 2, r.top + r.height / 2];
  };
  // Point on a hand card a little below its middle, where the fan picks it.
  window.__card = (k) => {
    const el = document.querySelector('.hand .card[data-a="hand-' + k + '"] .echo');
    const r = el.getBoundingClientRect();
    return [r.left + r.width / 2, r.top + r.height * 0.62];
  };
  window.__click = (txt) => {
    const b = [...document.querySelectorAll('button')].find((b) => b.textContent.includes(txt) && b.offsetParent);
    if (!b) throw new Error('no button ' + txt);
    b.click();
  };
  // Keycap shown on screen while a key is pressed (recording overlay only).
  window.__key = (label, ms = 1100) => {
    let k = document.querySelector('#__key');
    if (!k) {
      k = document.createElement('div');
      k.id = '__key';
      k.style.cssText =
        'position:fixed;left:13%;top:47%;transform:translate(-50%,-50%) scale(.9);z-index:99998;pointer-events:none;' +
        'font:700 46px "Microsoft YaHei",sans-serif;color:#2a1838;padding:10px 30px;border-radius:16px;' +
        'background:linear-gradient(#fff6dc,#f0c78c);box-shadow:0 8px 0 #9a6a3c,0 0 0 3px #fff3c9,0 12px 40px #000a;' +
        'opacity:0;transition:opacity .15s,transform .15s';
      document.body.appendChild(k);
    }
    k.textContent = label;
    k.style.opacity = 1;
    k.style.transform = 'translate(-50%,-50%) scale(1)';
    setTimeout(() => {
      k.style.opacity = 0;
      k.style.transform = 'translate(-50%,-50%) scale(.9)';
    }, ms);
  };
  window.__stage = (o = {}) => {
    const D = window.__dbg, R = D.R;
    R.t = o.t ?? 20;
    R.mana = 10;
    R.home.hp = R.home.max;
    R.away.hp = R.away.max;
    R.nextWave = o.wave ?? 12;
    R.nextAlly = 10;
    R.linkTime = 0;
    R.last = 0;
    R.support = 0;
    R.formation = 0;
    R.stop = 0;
    R.zones = [];
    for (const g of R.ours) g.hp = g.max;
    (o.gates || [null, null]).forEach((h, i) => (R.theirs[i].hp = h == null ? R.theirs[i].max : h));
    if (o.clear)
      R.units = R.units.filter((u) => u.kind === 'hero' || (u.team === 1 && u.x < 420 && !o.clearAllies));
    for (const [lane, kind, x] of o.foes || []) R.spawn(-1, lane, kind, x);
    for (const [lane, kind, x] of o.pals || []) R.spawn(1, lane, kind, x);
    for (const [lane, x] of o.tanks || []) {
      const u = R.spawn(1, lane, 'guard', x);
      u.max = u.hp = 4000;
      u.dmg = 0.5;
    }
    if (o.hand) R.hand.splice(0, 4, ...o.hand);
    if (o.charge != null) R.charge = o.charge;
    if (o.sfx != null) D.CA.setVolumes(o.music ?? 0, o.sfx);
    D.jA.fx = [];
  };
};

module.exports = { PAGE_HELPERS };
