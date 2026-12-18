const { chromium } = require('playwright-core'),
  assert = require('node:assert/strict'),
  { finishJourney } = require('./errands.cjs');
(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const mobile = process.argv.includes('-m');
  const p = await browser.newPage(
    mobile
      ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }
      : { viewport: { width: 1366, height: 768 } },
  );
  p.setDefaultTimeout(6500);
  const errs = [];
  p.on('pageerror', (err) => {
    errs.push(err.message);
    console.log(err);
  });
  p.on('console', (msg) => {
    if (msg.type() === 'error') {
      console.log(msg.text().slice(-2000));
      errs.push(msg.text());
    }
  });
  const snap = async (name) => {
    if (!process.env.SCREENSHOTS) return;
    await p.waitForTimeout(260);
    await p.screenshot({ path: 'test-results/' + (mobile ? 'm-' : '') + name + '.jpg', quality: 91 });
  };
  const click = async (selector) => {
    const target = p.locator(selector).first();
    await (mobile ? target.tap() : target.click());
  };
  const cmd = (name) => click('[data-do="' + name + '"]');
  const begin = async () => {
    await p.waitForSelector('#enter-btn:enabled', { timeout: 30000 });
    await click('#enter-btn');
    if (await p.isVisible('#sheet .river-art')) {
      await snap('promise');
      await cmd('close');
    }
    await p.waitForTimeout(750);
  };
  const meet = async () => {
    await p.waitForSelector('#interact:visible');
    if (mobile) await click('#interact');
    else await p.keyboard.press('e');
    await p.waitForSelector('#check');
  };
  const check = () => click('#check'),
    next = () => cmd('guide');
  try {
    await p.goto(process.env.GAME_URL || 'http://127.0.0.1:8420');
    await p.waitForSelector('#enter-btn:enabled', { timeout: 30000 });
    await snap('cover');
    await click('[data-open=help]');
    await cmd('close');
    await click('[data-open=settings]');
    await cmd(mobile ? 'quality-0' : 'quality-1');
    await cmd('period-0');
    await cmd('close');
    await begin();
    await snap('landing');
    await meet();
    await check();
    await snap('balance');
    assert.match(await p.innerText('.feedback'), /相差/);
    await click('#hint');
    await click('#close');
    await meet();
    for (const n of [2, 4, 1]) await click('[data-bag="' + n + '"]');
    await check();
    await snap('reward-wind');
    await next();
    await snap('bridgeGuide');
    await p.reload();
    await begin();
    assert.equal(await p.evaluate(() => APP.journey.step), 1);
    await meet();
    for (const n of [0, 1, 2]) await click('[data-order="' + n + '"]');
    await check();
    assert.match(await p.innerText('.feedback'), /稳住/);
    for (const n of [1, 2, 0]) await click('[data-order="' + n + '"]');
    await snap('order');
    await check();
    await snap('movie');
    if (mobile) await click('#skip');
    else {
      await p.waitForTimeout(6200);
      await snap('movie2');
    }
    await p.waitForSelector('button[data-do=guide]', { timeout: 14000 });
    await next();
    await meet();
    await snap('puzzle3');
    await click('summary');
    for (const n of [0, 1, 1, 3, 2, 3]) await click('[data-piece="' + n + '"]');
    await snap('scroll-solved');
    await check();
    await snap('gift');
    await cmd('equip-1');
    assert.equal(await p.evaluate(() => APP.journey.profile.worn), 1);
    await next();
    await snap('storekeeper');
    await meet();
    await click('summary');
    await snap('ledger');
    await check();
    assert.match(await p.innerText('.feedback'), /对不上/);
    for (const [i, n] of [3, 2, 7].entries())
      for (let j = 0; j < n; j++) await click('[data-wheel="' + i + '"]');
    await check();
    assert.equal(await p.evaluate(() => localStorage.getItem('qingming.journey.v1')), '4');
    await snap('ledger-result');
    await p.reload();
    await begin();
    await finishJourney(p, click, snap);
    await cmd('home');
    await p.reload();
    await p.waitForSelector('#enter-btn:enabled', { timeout: 30000 });
    assert.match(await p.innerText('#enter-btn'), /登船引灯/);
    await click('#enter-btn');
    await snap('sail');
    await click('#close');
    await click('#scroll-bar');
    await cmd('home');
    await click('#roam-btn');
    await p.waitForTimeout(1150);
    await snap('roam');
    await click('#scroll-bar');
    await snap('map');
    await cmd('boat');
    await p.waitForTimeout(900);
    await snap('aboard');
    assert.ok(await p.evaluate(() => !!APP.controls.deck));
    await click('#view-btn');
    await p.waitForTimeout(500);
    assert.ok(
      await p.evaluate(
        () => APP.controls.chase && APP.controls.pos.distanceTo(APP.controls.deck.position) > 8,
      ),
    );
    await snap('wake');
    await click('#view-btn');
    assert.ok(await p.evaluate(() => !APP.controls.chase));
    await click('#interact');
    assert.ok(await p.evaluate(() => !APP.controls.deck));
    await click('#scroll-bar');
    await cmd('site-4');
    await click('#view-btn');
    await p.waitForTimeout(1300);
    await snap('gateAir');
    await click('#view-btn');
    await p.keyboard.press('p');
    await cmd('quality-2');
    await cmd('period-2');
    await cmd('close');
    await p.waitForTimeout(1700);
    await snap('gate');
    await p.keyboard.down('w');
    await p.waitForTimeout(1000);
    await p.keyboard.up('w');
    assert.ok(await p.evaluate(() => APP.controls.pos.x > 628.4));
    await click('#mute-btn');
    assert.ok(await p.evaluate(() => APP.audio.muted));
    await click('#mute-btn');
    const walk = await p.evaluate(async () => {
      const ctrl = APP.controls;
      // Integrate the actual collision controller down the centre lane and into each conversation.
      const { stops } = await import('./js/cases.js');
      const route = stops.flatMap(({ x, z }) => [
        [x - 4.35, 0],
        [x - 4.35, z + 0.62],
        [x - 4.35, 0],
      ]);
      ctrl.travel(...route[0]);
      ctrl.keys.KeyW = true;
      const errors = [];
      for (const [x, z] of route.slice(1)) {
        const dx = x - ctrl.pos.x,
          dz = z - ctrl.pos.z;
        ctrl.yaw = Math.atan2(-dx, -dz);
        const steps = Math.round((Math.hypot(dx, dz) * 60) / 5.2);
        for (let n = 0; n < steps; n++) ctrl.update(1 / 60);
        if (Math.hypot(ctrl.pos.x - x, ctrl.pos.z - z) > 0.2) errors.push({ x, z });
      }
      const { PIERS, BRIDGE } = await import('./js/layout.js');
      for (const { x, zs, cargoOffset } of PIERS) {
        const dir = Math.sign(BRIDGE.cx - x);
        for (const z of zs) {
          // Walk right up to the river end. Further input must not step into open water.
          ctrl.travel(x - dir * 4.3, z, (-dir * Math.PI) / 2);
          ctrl.keys.KeyW = true;
          for (let n = 0; n < 120; n++) ctrl.update(1 / 60);
          if (Math.abs(ctrl.pos.x - x - dir * 3.685) > 0.12) errors.push({ x, z, reached: ctrl.pos.x });
          ctrl.travel(x - dir * 4.3, z + 2.55, (-dir * Math.PI) / 2);
          ctrl.keys.KeyW = true;
          for (let n = 0; n < 60; n++) ctrl.update(1 / 60);
          if (Math.abs(dir * (ctrl.pos.x - x) - (cargoOffset - 0.755 - 0.55)) > 0.03)
            errors.push({ x, z, cargo: ctrl.pos.x });
        }
      }
      ctrl.clear();
      return errors;
    });
    assert.deepEqual(walk, []);
    assert.equal(await p.evaluate(() => localStorage.getItem('qingming.journey.v1')), '10');
    await click('#scroll-bar');
    await cmd('home');
    await click('#enter-btn');
    await click('#close');
    await click('#scroll-bar');
    await cmd('again');
    await cmd('restart');
    await cmd('close');
    await p.waitForSelector('#interact:visible');
    assert.equal(await p.evaluate(() => APP.journey.step), 0);
    assert.equal(await p.evaluate(() => localStorage.getItem('qingming.journey.v1')), '0');
    assert.match(await p.innerText('#mission'), /两舷分粮/);
    assert.deepEqual(errs, []);
    console.log('Passed', mobile ? 'touch' : 'desktop');
  } catch (e) {
    console.log(e);
    await snap('error');
    console.log((await p.evaluate(() => document.body.innerText)).slice(-650));
    process.exitCode = 1;
  } finally {
    await browser.close();
  }
})();
