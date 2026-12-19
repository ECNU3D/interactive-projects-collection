// Records every shot of the intro video. Timings follow the narration lines (seconds into each shot).
const { launch, clip, glide, sleep } = require('./lib');
const fs = require('fs');
const only = process.argv.slice(2);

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

(async () => {
  fs.rmSync(__dirname + '/profile', { recursive: true, force: true }); // fresh save every run
  const ctx = await launch();
  const { page, browser } = ctx;
  page.on('pageerror', (e) => console.log('PAGEERROR', e.message));
  await page.evaluateOnNewDocument(PAGE_HELPERS);
  await page.goto('file:///' + __dirname.replace(/\\/g, '/') + '/../serve/test.html', { waitUntil: 'load', timeout: 120000 });
  await sleep(1200);
  await page.mouse.click(1900, 1060); // unlock audio
  await page.evaluate(() => window.__hideCursor(true));
  const ev = (f, ...a) => page.evaluate(f, ...a);
  const want = (n) => !only.length || only.includes(n);
  const log = {};

  // 1. Title screen with its own music.
  if (want('s01')) {
    await page.evaluate(() => window.__dbg.CA.setVolumes(0.78, 0));
    await sleep(2500);
    log.s01 = await clip(ctx, 's01', () => sleep(7200));
  }

  // Into the first battle: skip the practice, take the default deck, enter.
  await ev(() => __click('开启旅程'));
  await sleep(1500);
  await ev(() => __click('跳过教学'));
  await sleep(1200);
  await ev(() => __click('缔结契约'));
  await sleep(1500);
  await ev(() => [...document.querySelectorAll('button')].find((b) => b.textContent.includes('进入战斗')).click());
  await sleep(1800);
  await ev(() => window.__hideCursor(false));

  // 2+3. Fire: the preview over empty ground, then over the cluster near the tower, release, lingering flames.
  if (want('s02')) {
    await ev(() =>
      __stage({
        clear: true, sfx: 0.85, hand: [2, 37, 1, 11], t: 20,
        foes: [[0, 'guard', 840], [0, 'wisp', 870], [0, 'cat', 905], [0, 'wisp', 945], [1, 'guard', 860], [1, 'wisp', 910]],
        tanks: [[0, 805]],
      }),
    );
    await sleep(1200);
    const c = await ev(() => __card(1));
    const empty = await ev(() => __fc(360, 160));
    const mid = await ev(() => __fc(600, 160));
    const tgt = await ev(() => __fc(875, 160));
    await page.mouse.move(c[0], c[1] + 40);
    log.s02 = await clip(ctx, 's02', async () => {
      let p = await glide(page, [c[0], c[1] + 40], [[c[0], c[1], 400]]);
      await page.mouse.down();
      p = await glide(page, p, [[c[0], c[1] - 60, 250], [empty[0], empty[1], 900]]);
      await sleep(1700); // "地上会画出这张牌的范围"
      p = await glide(page, p, [[mid[0], mid[1], 700], [tgt[0], tgt[1], 900]]);
      await sleep(4300); // "还会标出能打到几个敌人" … "火牌拖到敌人扎堆的地方松手"
      await page.mouse.up(); // "就在那里爆炸"
      await sleep(5600);
    });
  }

  // 4. Ice: a cluster near the middle is frozen, a second group outside the ring keeps walking.
  if (want('s04')) {
    await ev(() =>
      __stage({
        clear: true, sfx: 0.85, hand: [2, 36, 1, 11],
        foes: [[1, 'guard', 560], [1, 'wisp', 590], [1, 'cat', 625], [1, 'guard', 900], [1, 'wisp', 945], [0, 'guard', 840], [0, 'wisp', 900]],
        tanks: [[1, 525]],
      }),
    );
    await sleep(1200);
    const c = await ev(() => __card(1));
    const tgt = await ev(() => __fc(595, 360));
    await page.mouse.move(c[0], c[1]);
    log.s04 = await clip(ctx, 's04', async () => {
      await sleep(300);
      await page.mouse.down();
      let p = await glide(page, c, [[c[0], c[1] - 60, 200], [tgt[0], tgt[1], 1000]]);
      await sleep(900);
      await page.mouse.up();
      await sleep(4100);
    });
  }

  // 5. Sword: the band runs from the drop point to the enemy tower and hits the first two enemies.
  if (want('s05')) {
    await ev(() =>
      __stage({
        clear: true, sfx: 0.85, hand: [2, 11, 1, 37],
        foes: [[0, 'guard', 600], [0, 'wisp', 640], [0, 'cat', 730], [0, 'wisp', 800], [1, 'guard', 820], [1, 'wisp', 880]],
        tanks: [[0, 565]],
      }),
    );
    await sleep(1200);
    const c = await ev(() => __card(1));
    const tgt = await ev(() => __fc(430, 160));
    await page.mouse.move(c[0], c[1]);
    log.s05 = await clip(ctx, 's05', async () => {
      await sleep(400);
      await page.mouse.down();
      await glide(page, c, [[c[0], c[1] - 60, 200], [tgt[0], tgt[1], 1100]]);
      await sleep(2400);
      await page.mouse.up();
      await sleep(3900);
    });
  }

  // 6. Reinforcement: beyond the line it snaps to the line; in the lane whose tower is down it goes deep.
  if (want('s06')) {
    await ev(() =>
      __stage({
        clear: true, sfx: 0.85, gates: [0, null], hand: [2, 11, 1, 37],
        foes: [[1, 'guard', 820], [1, 'wisp', 870], [1, 'cat', 900]],
      }),
    );
    await sleep(1200);
    const s = await ev(() => __center('.summon'));
    const low = await ev(() => __fc(830, 360));
    const up = await ev(() => __fc(830, 160));
    await page.mouse.move(s[0], s[1]);
    log.s06 = await clip(ctx, 's06', async () => {
      await sleep(400);
      await page.mouse.down();
      let p = await glide(page, s, [[s[0] + 30, s[1] - 70, 250], [low[0], low[1], 1300]]);
      await sleep(2700); // "最远到这条虚线"
      p = await glide(page, p, [[up[0], up[1], 1100]]); // "打掉这一路的前塔"
      await sleep(1300);
      await page.mouse.up(); // "就能部署得更靠前"
      await sleep(1700);
    });
  }

  // 7. Quicksand in the lower lane, poison fog in the upper lane; enemies walk in and slow down.
  if (want('s07')) {
    await ev(() =>
      __stage({
        clear: true, sfx: 0.85, hand: [2, 48, 16, 37],
        foes: [[1, 'guard', 700], [1, 'wisp', 735], [1, 'cat', 770], [1, 'wisp', 810], [0, 'guard', 690], [0, 'wisp', 730], [0, 'archer', 790]],
      }),
    );
    await sleep(1200);
    const c1 = await ev(() => __card(1));
    const t1 = await ev(() => __fc(600, 360));
    const t2 = await ev(() => __fc(610, 160));
    await page.mouse.move(c1[0], c1[1]);
    log.s07 = await clip(ctx, 's07', async () => {
      await sleep(250);
      await page.mouse.down();
      await glide(page, c1, [[c1[0], c1[1] - 60, 180], [t1[0], t1[1], 800]]);
      await sleep(250);
      await page.mouse.up();
      await sleep(300);
      const c2 = await ev(() => __card(2));
      await glide(page, t1, [[c2[0], c2[1], 500]]);
      await page.mouse.down();
      await glide(page, c2, [[c2[0], c2[1] - 60, 180], [t2[0], t2[1], 800]]);
      await sleep(250);
      await page.mouse.up();
      await sleep(3400);
    });
  }

  // 8. Blizzard: one drop covers both lanes at the same x.
  if (want('s08')) {
    await ev(() =>
      __stage({
        clear: true, sfx: 0.85, hand: [2, 43, 1, 37],
        foes: [[0, 'guard', 660], [0, 'wisp', 700], [0, 'cat', 745], [1, 'guard', 680], [1, 'wisp', 720], [1, 'wisp', 760], [1, 'cat', 900]],
        tanks: [[0, 625], [1, 645]],
      }),
    );
    await sleep(1200);
    const c = await ev(() => __card(1));
    const tgt = await ev(() => __fc(710, 165));
    await page.mouse.move(c[0], c[1]);
    log.s08 = await clip(ctx, 's08', async () => {
      await sleep(250);
      await page.mouse.down();
      await glide(page, c, [[c[0], c[1] - 60, 180], [tgt[0], tgt[1], 900]]);
      await sleep(1300);
      await page.mouse.up();
      await sleep(2200);
    });
  }

  // 9. Keyboard: press 2 to pick the card, the range follows the mouse, click to cast.
  if (want('s09')) {
    await ev(() =>
      __stage({
        clear: true, sfx: 0.85, hand: [2, 10, 1, 37],
        foes: [[1, 'guard', 640], [1, 'wisp', 675], [1, 'cat', 710], [0, 'guard', 820], [0, 'wisp', 860]],
        tanks: [[1, 605]],
      }),
    );
    await sleep(1200);
    const rest = await ev(() => __fc(980, 250));
    const a = await ev(() => __fc(450, 360));
    const b = await ev(() => __fc(670, 360));
    await page.mouse.move(rest[0], rest[1]);
    log.s09 = await clip(ctx, 's09', async () => {
      await sleep(1200);
      await ev(() => __key('2'));
      await page.keyboard.press('2'); // "先按数字键选牌"
      await sleep(1100);
      let p = await glide(page, rest, [[a[0], a[1], 900]]); // "再用鼠标点战场"
      p = await glide(page, p, [[b[0], b[1], 1100]]);
      await sleep(700);
      await page.mouse.down();
      await sleep(80);
      await page.mouse.up(); // "就能在那个位置施放"
      await sleep(2200);
    });
  }

  // 10. Ultimate with a full star meter.
  if (want('s10')) {
    await ev(() =>
      __stage({
        clear: true, sfx: 0.85, charge: 100, hand: [2, 11, 1, 37],
        foes: [[0, 'guard', 700], [0, 'wisp', 760], [0, 'cat', 820], [1, 'guard', 690], [1, 'wisp', 750], [1, 'cat', 830]],
      }),
    );
    await sleep(1500);
    const m = await ev(() => __center('.ultimate'));
    await page.mouse.move(m[0] - 140, m[1] - 260);
    log.s10 = await clip(ctx, 's10', async () => {
      await glide(page, [m[0] - 140, m[1] - 260], [[m[0], m[1] - 10, 1000]]);
      await sleep(400);
      await ev(() => __key('空格'));
      await page.keyboard.press('Space'); // "封印解除会同时攻击两路"
      await sleep(5000);
    });
  }

  // Battle music on its own, as one continuous bed for the whole edit.
  if (want('music')) {
    await ev(() => __stage({ clear: true, sfx: 0, music: 0.78, t: 20, wave: 6 }));
    await ev(() => window.__hideCursor(true));
    await sleep(500);
    log.music = await clip(ctx, 'music', async () => {
      for (let i = 0; i < 14; i++) {
        await sleep(5000);
        await ev(() => { const R = __dbg.R; R.t = 20; R.home.hp = R.home.max; R.away.hp = R.away.max; for (const g of [...R.ours, ...R.theirs]) g.hp = g.max; });
      }
    });
  }

  fs.writeFileSync(__dirname + '/clips/log-' + (only.join('_') || 'all') + '.json', JSON.stringify(log, null, 1));
  console.log(JSON.stringify(log));
  await browser.close();
})();
