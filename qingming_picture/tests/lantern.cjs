// New and legacy saves, side deliveries, steering, endings and replay.
const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const mobile = process.argv.includes('-m');
  const url = process.env.GAME_URL || 'http://127.0.0.1:8420/';
  const page = await browser.newPage(
    mobile
      ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }
      : { viewport: { width: 1366, height: 768 } },
  );
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  page.setDefaultTimeout(12000);
  const hit = (selector) => (mobile ? page.tap(selector) : page.click(selector));
  const cmd = (name) => hit('[data-do="' + name + '"]');
  const snap = async (name) => {
    if (!process.env.SCREENSHOTS) return;
    await page.waitForTimeout(270);
    await page.screenshot({
      path:
        'test-results/' +
        (url.includes('8428') ? 'studio-' : '') +
        (mobile ? 'm-' : '') +
        'lantern-' +
        name +
        '.jpg',
      quality: 93,
    });
  };
  const begin = async () => {
    await page.reload();
    await page.waitForSelector('#enter-btn:enabled', { timeout: 45000 });
    await hit('#enter-btn');
  };
  try {
    await page.goto(url);
    await page.evaluate(() => {
      localStorage.setItem('qingming.journey.v1', '10');
      localStorage.setItem('qingming.lantern.v1', '{"worn":100,"best":500,"finished":true}');
    });
    await begin();
    assert.equal(await page.innerText('#content h2'), '汴河引灯');
    assert.equal(await page.evaluate(() => APP.journey.profile.worn), 0);
    await cmd('run');
    await page.waitForSelector('#lantern-run');
    assert.ok(!(await page.isVisible('#hud-corner')));
    assert.ok(!(await page.isVisible('#mission')));
    await snap('race');
    if (mobile) await hit('.lr-exit');
    else await page.keyboard.press('Escape');
    await page.waitForSelector('[data-do=assist]');
    assert.ok(await page.evaluate(() => !APP.controls.deck && !APP.journey.run.active));
    await cmd('run');
    // Let the unsteered boat miss, then try again.
    await page.evaluate(() => {
      const r = APP.journey.run;
      for (let i = 0; r.active && i < 2400; i++) r.update(1 / 60);
    });
    assert.match(await page.innerText('#content'), /还差/);
    await snap('lost');
    await cmd('assist');
    assert.ok(await page.evaluate(() => APP.journey.run.radius > 3));
    await hit('.lr-exit');
    await hit('#close');
    await hit('#scroll-bar');
    await cmd('wardrobe');
    assert.ok(await page.isDisabled('[data-do=wear-4]'));
    await cmd('wear-3');
    await snap('wardrobe');
    await cmd('journal');
    await cmd('letters');
    for (let i = 0; i < 3; i++) {
      await cmd('letter-' + i);
      await cmd('chase-' + i);
      await page.waitForSelector('#courier:visible');
      if (i === 0) {
        await hit('#courier button');
        await hit('#scroll-bar');
        await cmd('letters');
        await cmd('letter-0');
        await cmd('chase-0');
      }
      await snap('crane' + i);
      if (mobile) await hit('#wind');
      else await page.keyboard.press('q');
      const ok = await page.evaluate(() => {
        const { controls: c, journey: g } = APP,
          t = g.courier;
        let boosted = false;
        for (let j = 0; t.active && j < 500; j++) {
          c.keys.KeyW = true;
          const dest = t.crane.position;
          c.yaw = Math.atan2(c.pos.x - dest.x, c.pos.z - dest.z);
          c.update(1 / 60);
          g.update(1 / 60);
          boosted ||= c.wind === true;
        }
        return !t.active && boosted;
      });
      assert.ok(ok, 'Blocked route ' + i);
      await snap('letter' + i);
      await cmd('letters');
    }
    await cmd('journal');
    await cmd('sail');
    await cmd('run');
    // Drive using keyboard events. Only advance simulation time, don't set positions or scores.
    const score = await page.evaluate(() => {
      const g = APP.journey,
        r = g.run;
      let key = null;
      for (let j = 0; j < 2400 && r.active; j++) {
        const icon = r.ui.turn.textContent;
        const next = icon.includes('向左') ? 'KeyA' : icon.includes('向右') ? 'KeyD' : null;
        if (key !== next) {
          if (key) window.dispatchEvent(new KeyboardEvent('keyup', { code: key }));
          key = next;
          if (key) window.dispatchEvent(new KeyboardEvent('keydown', { code: key }));
        }
        g.update(1 / 60);
      }
      return [g.score, g.combo, r.active, g.profile.finished];
    });
    assert.deepEqual(score, [9, 9, false, true]);
    await page.waitForSelector('#subtitle:visible');
    await snap('river');
    await page.waitForFunction(() => APP.journey.filmTime > 4.35, {}, { timeout: 18000 });
    await snap('reunion');
    if (mobile) await hit('#skip');
    await page.waitForSelector('[data-do=night]', { timeout: 20000 });
    assert.match(await page.innerText('#content'), /一船纸鹤/);
    await cmd('equip-4');
    await snap('end');
    await cmd('night');
    await page.waitForTimeout(500);
    await snap('night');
    await begin();
    assert.deepEqual(
      await page.evaluate(() => {
        const p = APP.journey.profile;
        return [p.finished, p.worn, p.best, p.combo, p.times.every(Boolean)];
      }),
      [true, 4, 9, 9, true],
    );
    await cmd('ending');
    await cmd('night');
    await hit('#scroll-bar');
    await cmd('again');
    await cmd('restart');
    await cmd('close');
    await page.waitForSelector('#interact:visible');
    assert.deepEqual(
      await page.evaluate(() => {
        const g = APP.journey;
        return [g.step, g.profile.finished, g.profile.worn, g.profile.best, !!g.sister, g.period];
      }),
      [0, false, 4, 9, false, 0],
    );
    assert.deepEqual(errors, []);
    console.log('Lantern story passed', url, mobile ? 'touch' : 'desktop');
  } catch (e) {
    console.error(e, errors.slice(0, 3));
    console.error((await page.locator('body').innerText()).slice(-360));
    await snap('error');
    process.exitCode = 1;
  } finally {
    await browser.close();
  }
})();
