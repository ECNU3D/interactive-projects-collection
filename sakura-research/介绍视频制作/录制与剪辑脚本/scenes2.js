// Shots for the full 2–3 minute introduction. Battle shots reused from scenes.js: s04 s05 s06 s07 s08 s10.
const { launch, clip, glide, sleep } = require('./lib');
const { PAGE_HELPERS } = require('./helpers');
const fs = require('fs');
const only = process.argv.slice(2);

(async () => {
  fs.rmSync(__dirname + '/profile', { recursive: true, force: true });
  const ctx = await launch();
  const { page, browser } = ctx;
  page.on('pageerror', (e) => console.log('PAGEERROR', e.message));
  await page.evaluateOnNewDocument(PAGE_HELPERS);
  await page.goto('file:///' + __dirname.replace(/\\/g, '/') + '/../serve/test.html', { waitUntil: 'load', timeout: 120000 });
  await sleep(1200);
  await page.mouse.click(1900, 1060); // unlock audio
  const ev = (f, ...a) => page.evaluate(f, ...a);
  const act = (a) => ev((a) => window.__dbg.act(a), a);
  const want = (n) => !only.length || only.includes(n);
  const center = (sel) => ev((s) => __center(s), sel);
  const log = {};
  // Original music only (no local arrangements of the anime's songs); shots carry sound effects only.
  await act('mix-1');
  await act('close');
  await ev(() => { __dbg.CA.setVolumes(0, 0.85); window.__hideCursor(true); });
  await sleep(800);

  // Title screen.
  if (want('t01')) log.t01 = await clip(ctx, 't01', () => sleep(11600));

  // Deck choice: hover the three starter decks and the difficulty tabs.
  await act('reset'); // first run goes through the practice; leave it for the deck screen
  await sleep(1200);
  await act('skipLesson');
  await sleep(1200);
  await ev(() => window.__hideCursor(false));
  if (want('t02')) {
    const d = await ev(() => [...document.querySelectorAll('.starter')].map((e) => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height * 0.45]; }));
    const m = await ev(() => [...document.querySelectorAll('.choose .mode .tab')].map((e) => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }));
    await page.mouse.move(960, 980);
    log.t02 = await clip(ctx, 't02', async () => {
      let p = await glide(page, [960, 980], [[d[0][0], d[0][1], 900]]);
      await sleep(1800);
      p = await glide(page, p, [[d[1][0], d[1][1], 800]]);
      await sleep(1500);
      p = await glide(page, p, [[d[2][0], d[2][1], 800]]);
      await sleep(1500);
      p = await glide(page, p, [[m[1][0], m[1][1], 700]]);
      await sleep(900);
      p = await glide(page, p, [[m[0][0], m[0][1], 500]]);
      await page.mouse.click(m[0][0], m[0][1]);
      p = await glide(page, p, [[d[0][0], d[0][1], 700]]);
      await page.mouse.click(d[0][0], d[0][1]);
      await sleep(1800);
    });
  }
  await act('begin');
  await sleep(1200);

  // Map of the seven nights.
  if (want('t03')) {
    const r = await center('.route');
    const n = await ev(() => [...document.querySelectorAll('.node')].map((e) => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + 30]; }));
    await page.mouse.move(n[0][0], n[0][1] + 60);
    log.t03 = await clip(ctx, 't03', async () => {
      let p = await glide(page, [n[0][0], n[0][1] + 60], [[n[3][0], n[3][1] + 40, 1500], [n[6][0], n[6][1] + 40, 1200]]);
      await glide(page, p, [[r[0], r[1], 1300]]);
      await sleep(2200);
    });
  }
  await act('fight-0');
  await sleep(1800);

  // Battle overview: allies break the upper front tower and push on to the core.
  if (want('t04')) {
    await ev(() =>
      __stage({
        clear: true, sfx: 0.85, hand: [2, 37, 1, 11], t: 20, gates: [300, null],
        foes: [[1, 'guard', 760], [1, 'wisp', 800], [1, 'cat', 860]],
        pals: [[0, 'golem', 880], [0, 'cat', 900], [0, 'archer', 760], [0, 'guard', 700], [1, 'guard', 520], [1, 'archer', 470]],
      }),
    );
    await ev(() => window.__hideCursor(true));
    await page.mouse.move(960, 330);
    await ev(() => { __dbg.d.hide(); __dbg.jA.aimAt = null; for (const u of __dbg.R.live(1, 0)) u.siege = true; });
    await sleep(400);
    log.t04 = await clip(ctx, 't04', () => sleep(11200));
    await ev(() => window.__hideCursor(false));
  }

  // The hand: scrub across the fan to read each card; the mana bar fills.
  if (want('t05')) {
    await ev(() => __stage({ clear: true, sfx: 0.85, hand: [2, 11, 1, 37] }));
    await ev(() => (__dbg.R.mana = 2.4));
    await sleep(1000);
    const c = await ev(() => [0, 1, 2, 3].map((k) => __card(k)));
    await page.mouse.move(c[0][0] - 120, c[0][1] - 40);
    log.t05 = await clip(ctx, 't05', async () => {
      let p = await glide(page, [c[0][0] - 120, c[0][1] - 40], [[c[0][0], c[0][1], 700]]);
      for (const k of [1, 2, 3]) { await sleep(900); p = await glide(page, p, [[c[k][0], c[k][1], 600]]); }
      await sleep(900);
      p = await glide(page, p, [[c[1][0], c[1][1], 900]]);
      await sleep(1200);
      await glide(page, p, [[c[1][0], c[1][1] - 260, 700]]);
      await sleep(600);
    });
  }

  // Fire, long take: drag out, show the range on empty ground, then over the cluster, release.
  if (want('s02b')) {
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
    log.s02b = await clip(ctx, 's02b', async () => {
      let p = await glide(page, [c[0], c[1] + 40], [[c[0], c[1], 500]]);
      await sleep(500);
      await page.mouse.down();
      p = await glide(page, p, [[c[0], c[1] - 60, 400], [empty[0], empty[1], 1600]]); // "出牌就是把牌拖到战场上"
      await sleep(4300); // "地上会画出这张牌的范围"
      p = await glide(page, p, [[mid[0], mid[1], 900], [tgt[0], tgt[1], 1100]]); // "还会标出能打到几个敌人"
      await sleep(5300); // "火牌拖到敌人扎堆的地方松手"
      await page.mouse.up(); // "就在那里爆炸"
      await sleep(5600);
    });
  }

  // Formations: switch to 突击, then 控场, and drag 控场 onto the lower lane.
  if (want('t07')) {
    await ev(() =>
      __stage({ clear: true, sfx: 0.85, hand: [2, 11, 1, 37], foes: [[1, 'guard', 600], [1, 'wisp', 640], [1, 'cat', 680]], tanks: [[1, 560]] }),
    );
    await sleep(1000);
    const o = await ev(() => [...document.querySelectorAll('.order')].map((e) => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }));
    const tgt = await ev(() => __fc(560, 360));
    await page.mouse.move(o[0][0], o[0][1] - 80);
    log.t07 = await clip(ctx, 't07', async () => {
      let p = await glide(page, [o[0][0], o[0][1] - 80], [[o[1][0], o[1][1], 700]]);
      await page.mouse.click(o[1][0], o[1][1]); // 突击
      await sleep(900);
      p = await glide(page, p, [[o[2][0], o[2][1], 500]]);
      await page.mouse.click(o[2][0], o[2][1]); // 控场
      await sleep(800);
      const s = await ev(() => __center('.summon'));
      p = await glide(page, p, [[s[0], s[1], 500]]);
      await page.mouse.down();
      p = await glide(page, p, [[s[0] + 30, s[1] - 70, 200], [tgt[0], tgt[1], 1000]]);
      await sleep(900);
      await page.mouse.up();
      await sleep(1500);
    });
  }

  // Combo: wind, then fire within six seconds → 燎原.
  if (want('t08')) {
    await ev(() =>
      __stage({
        clear: true, sfx: 0.85, hand: [2, 1, 37, 11],
        foes: [[0, 'guard', 640], [0, 'wisp', 680], [0, 'cat', 720], [1, 'guard', 660], [1, 'wisp', 700], [1, 'cat', 740]],
        tanks: [[0, 600], [1, 620]],
      }),
    );
    await sleep(1100);
    const c1 = await ev(() => __card(1));
    const a = await ev(() => __fc(680, 165));
    const b = await ev(() => __fc(700, 365));
    await page.mouse.move(c1[0], c1[1]);
    log.t08 = await clip(ctx, 't08', async () => {
      await sleep(300);
      await page.mouse.down();
      let p = await glide(page, c1, [[c1[0], c1[1] - 60, 200], [a[0], a[1], 900]]);
      await sleep(400);
      await page.mouse.up(); // 风
      await sleep(600);
      const c2 = await ev(() => __card(2));
      p = await glide(page, p, [[c2[0], c2[1], 700]]);
      await page.mouse.down();
      p = await glide(page, p, [[c2[0], c2[1] - 60, 200], [b[0], b[1], 900]]);
      await sleep(400);
      await page.mouse.up(); // 火 → 燎原
      await sleep(3400);
    });
  }

  // Hero lane shift by tapping the other lane, then the partner (小可) with Q.
  if (want('t09')) {
    await ev(() =>
      __stage({ clear: true, sfx: 0.85, hand: [2, 11, 1, 37], foes: [[0, 'guard', 700], [1, 'guard', 720], [1, 'wisp', 760]] }),
    );
    await ev(() => { const R = __dbg.R; if (!R.hero || R.hero.hp <= 0) R.spawn(1, 0, 'hero', 330); R.hero.stun = R.hero.sleep = 0; R.mana = 3; R.shiftCD = 0; R.called = false; });
    await sleep(1000);
    const lane = await ev(() => 1 - (__dbg.R.hero?.lane ?? 0));
    const tgt = await ev((l) => __fc(470, l ? 330 : 140), lane);
    await page.mouse.move(tgt[0] + 200, tgt[1] - 60);
    log.t09 = await clip(ctx, 't09', async () => {
      await glide(page, [tgt[0] + 200, tgt[1] - 60], [[tgt[0], tgt[1], 800]]);
      await sleep(200);
      await page.mouse.click(tgt[0], tgt[1]); // "空手点另一路"
      await sleep(3400);
      await ev(() => __key('Q'));
      await page.keyboard.press('q'); // "比如小可会补充魔力"
      await sleep(3600);
    });
  }

  // Boss: the lord channels a seal on one lane; two cards there break it.
  if (want('t10')) {
    await ev(() => { __dbg.U.step = 2; });
    await act('fight-0');
    await sleep(1800);
    await ev(() =>
      __stage({ clear: true, sfx: 0.85, hand: [1, 6, 18, 11], foes: [], wave: 30 }),
    );
    await ev(() => {
      const R = __dbg.R;
      R.nextBoss = 6.2;
      for (const L of [0, 1]) { R.spawn(-1, L, 'guard', 660); R.spawn(-1, L, 'wisp', 700); }
      R.spawn(-1, R.bossLane, 'boss', 800); { const t = R.spawn(1, R.bossLane, 'guard', 620); t.max = t.hp = 4000; t.dmg = 0.5; }
      const g = R.live(1, -1); for (const u of g) u.shield += 400;
    });
    await sleep(900);
    const lane = await ev(() => __dbg.R.bossLane);
    const tgt = await ev((l) => __fc(680, l ? 362 : 162), lane);
    log.t10 = await clip(ctx, 't10', async () => {
      await sleep(1700); // channel starts, the lane turns red
      for (const k of [1, 2]) {
        const c = await ev((k) => __card(k), k);
        const tgt = await ev(() => __fc(680, __dbg.R.bossLane ? 362 : 162));
        await page.mouse.move(c[0], c[1]);
        await page.mouse.down();
        await glide(page, c, [[c[0], c[1] - 60, 180], [tgt[0], tgt[1], 750]]);
        await sleep(250);
        await page.mouse.up();
        await sleep(500);
      }
      await sleep(3000);
    });
  }

  // Win → reward screen with new cards to take.
  if (want('t11')) {
    await ev(() => { const R = __dbg.R; R.away.hp = 1; R.hit(R.away, 99); });
    await sleep(2600);
    await ev(() => __dbg.CA.setVolumes(0, 0.85));
    const p3 = await ev(() => [...document.querySelectorAll('.pick')].map((e) => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height * 0.4]; }));
    await page.mouse.move(960, 960);
    log.t11 = await clip(ctx, 't11', async () => {
      let p = [960, 960];
      for (const q of p3) { p = await glide(page, p, [[q[0], q[1], 800]]); await sleep(900); }
      await sleep(1200);
    });
  }

  // Workshop: the three tabs.
  if (want('t12')) {
    await ev(() => { __dbg.U.stars = 320; });
    await act('shop');
    await sleep(900);
    const tabs = await ev(() => [...document.querySelectorAll('#overlay .tab')].map((e) => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }));
    const wares = await ev(() => [...document.querySelectorAll('#overlay .ware')].map((e) => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }));
    await page.mouse.move(wares[0][0], wares[0][1] + 150);
    log.t12 = await clip(ctx, 't12', async () => {
      let p = await glide(page, [wares[0][0], wares[0][1] + 150], [[wares[0][0], wares[0][1], 700]]);
      p = await glide(page, p, [[wares[1][0], wares[1][1], 700], [wares[2][0], wares[2][1], 700]]);
      await sleep(600);
      p = await glide(page, p, [[tabs[1][0], tabs[1][1], 700]]);
      await page.mouse.click(tabs[1][0], tabs[1][1]);
      await sleep(1700);
      p = await glide(page, p, [[tabs[2][0], tabs[2][1], 500]]);
      await page.mouse.click(tabs[2][0], tabs[2][1]);
      await sleep(1800);
    });
    await act('close');
  }

  // Catalogs: a card page with its spell demo, then the spirit models.
  if (want('t13')) {
    await act('book');
    await act('read-36');
    await sleep(900);
    const demo = await center('.spellDemo');
    await page.mouse.move(demo[0] - 300, demo[1] + 200);
    log.t13 = await clip(ctx, 't13', async () => {
      await glide(page, [demo[0] - 300, demo[1] + 200], [[demo[0], demo[1], 800]]);
      await page.mouse.click(demo[0], demo[1]);
      await sleep(2600);
      await act('close');
      await act('models');
      await sleep(500);
      const pose = await ev(() => [...document.querySelectorAll('#overlay .viewer .tab')].map((e) => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }));
      await glide(page, [demo[0], demo[1]], [[pose[2][0], pose[2][1], 700]]);
      await page.mouse.click(pose[2][0], pose[2][1]);
      await sleep(1500);
      await page.mouse.click(pose[1][0], pose[1][1]);
      await sleep(1200);
    });
    await act('close');
  }

  // Ending on the title screen, pointer on 新手教学.
  if (want('t15')) {
    await act('home');
    await sleep(1500);
    const b = await ev(() => { const e = [...document.querySelectorAll('button')].find((x) => x.textContent.includes('新手教学')); const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
    await page.mouse.move(b[0] + 360, b[1] - 200);
    log.t15 = await clip(ctx, 't15', async () => {
      await glide(page, [b[0] + 360, b[1] - 200], [[b[0], b[1], 1300]]);
      await sleep(5200);
    });
  }

  // Music beds (original music only): title, battle, reward.
  if (want('music')) {
    await ev(() => window.__hideCursor(true));
    await act('home');
    await ev(() => __dbg.CA.setVolumes(0.78, 0));
    await sleep(1500);
    log.m_title = await clip(ctx, 'm_title', () => sleep(40000));
    await ev(() => __click(document.querySelector('[data-a="resume"]') ? '继续旅程' : '开启旅程'));
    await sleep(1500);
    if (await ev(() => !!document.querySelector('[data-a="fight-0"]'))) await act('fight-0');
    await sleep(2000);
    await ev(() => { __stage({ clear: true, sfx: 0, music: 0.78, wave: 6 }); __dbg.U.step; });
    log.m_battle = await clip(ctx, 'm_battle', async () => {
      for (let i = 0; i < 26; i++) {
        await sleep(5000);
        await ev(() => { const R = __dbg.R; R.t = 20; R.home.hp = R.home.max; R.away.hp = R.away.max; for (const g of [...R.ours, ...R.theirs]) g.hp = g.max; });
      }
    });
    await ev(() => { const R = __dbg.R; R.away.hp = 1; R.hit(R.away, 99); });
    await sleep(2600);
    await ev(() => __dbg.CA.setVolumes(0.78, 0));
    log.m_reward = await clip(ctx, 'm_reward', () => sleep(45000));
  }

  fs.writeFileSync(__dirname + '/clips/log2-' + (only.join('_') || 'all') + '.json', JSON.stringify(log, null, 1));
  console.log(JSON.stringify(Object.fromEntries(Object.entries(log).map(([k, v]) => [k, [v.frames, +v.seconds.toFixed(2)]]))));
  await browser.close();
})();
