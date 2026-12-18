// Run via python tools/package-toy.py --check. All non-loopback requests are intercepted.
const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const { finishJourney } = require('../tests/errands.cjs');
const { raceCheck } = require('../tests/regatta.cjs');
const [root, host, sdk, manifest] = process.argv.slice(2);
const files = JSON.parse(manifest);
const seen = new Set();
const mock = `window.toy={isSupport:async()=>true,
  getContainerState:async()=>({safeArea:{top:98,bottom:84,right:0,left:0}}),
  onContainerChange:f=>{window.insets=f;return ()=>{};}};`;

async function smoke(browser, name, width, height) {
  const phone = name === 'phone',
    compact = width < 700,
    errors = [];
  const page = await browser.newPage({ viewport: { width, height }, isMobile: phone, hasTouch: phone });
  page.setDefaultTimeout(16000);
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('requestfailed', (r) => console.log('FAILED', r.url(), r.failure()?.errorText));
  page.on('framenavigated', (f) => console.log('Navigation', f.url()));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(-500));
  });
  const outer = host + (phone ? 'opaque' : 'normal') + '.html';
  await page.route('**/*', async (route) => {
    const url = route.request().url();
    if (url === sdk) return route.fulfill({ contentType: 'text/javascript', body: phone ? mock : 'void 0;' });
    if (url === outer) return route.continue();
    if (url.startsWith(root) && files.includes(url.slice(root.length))) {
      seen.add(url.slice(root.length));
      return route.continue();
    }
    errors.push('Unexpected dependency ' + url);
    await route.abort();
  });
  const snap = async (stage) => {
    if (process.env.SCREENSHOTS)
      await page.screenshot({ path: '.cache/toy-' + name + '-' + stage + '.jpg', quality: 91 });
  };
  try {
    await page.goto(outer, { waitUntil: 'domcontentloaded' });
    const frame = page.frames().find((f) => f.parentFrame());
    const hit = (s) => (phone ? frame.tap(s) : frame.click(s));
    await frame.waitForSelector('#enter-btn:enabled', { timeout: 35000 });
    await snap('title');
    assert.match(await frame.locator('#story-status').innerText(), /十程/);
    const overlaps = await frame.evaluate(() => {
      const a = document.querySelector('#story-status').getBoundingClientRect();
      const b = document.querySelector('.notes').getBoundingClientRect();
      return a.bottom > b.top && a.left < b.right && a.right > b.left && a.top < b.bottom;
    });
    assert.equal(overlaps, false, '封面进度与说明重叠');
    await hit('[data-open=about]');
    await frame.waitForSelector('.toy-license pre', { state: 'attached' });
    assert.equal(await frame.locator('.toy-license pre').count(), 3);
    await hit('#close');
    if (name !== 'preview') await raceCheck(frame, hit, (stage) => snap('race-' + stage), phone);
    await hit('#roam-btn');
    await frame.waitForFunction(
      () => APP.audio?.bgm.currentTime > 0.15 && APP.audio?.current?.currentTime > 0.1,
    );
    assert.equal(await frame.evaluate(() => APP.audio.ctx.state), 'running');
    if (name === 'desktop') {
      const peaks = await frame.evaluate(async () => {
        const results = [];
        for (const id of Object.keys(APP.audio.narrations)) {
          const response = await fetch('audio/' + id + '.mp3');
          const buffer = await APP.audio.ctx.decodeAudioData(await response.arrayBuffer());
          const pcm = buffer.getChannelData(0);
          let peak = 0;
          for (let i = 0; i < pcm.length; i += 8) peak = Math.max(peak, Math.abs(pcm[i]));
          results.push([id, peak, buffer.duration]);
        }
        return results;
      });
      assert.ok(peaks.length === 14 && peaks.every(([, p, d]) => p > 0.01 && d > 1));
      console.log('Decoded', peaks.length, 'non-silent narration tracks');
    }
    await hit('#scroll-bar');
    await hit('[data-do=home]');
    await hit('#enter-btn');
    await hit('#sheet [data-do=close]');
    await frame.waitForSelector('#interact:visible');
    await page.waitForTimeout(760);
    await snap('walk');
    const layout = await frame.evaluate(() => {
      const rect = (id) => document.getElementById(id).getBoundingClientRect();
      return {
        top: rect('hud-corner').top,
        bottom: innerHeight - rect('scroll-bar').bottom,
        gap: rect('hud-corner').left - rect('mission').right,
        draws: APP.renderer.info.render.triangles,
      };
    });
    assert.ok(layout.gap >= 0 && layout.draws > 0, JSON.stringify(layout));
    if (compact)
      assert.ok(
        layout.top >= (phone ? 98 : 90) && layout.bottom >= (phone ? 84 : 70),
        JSON.stringify(layout),
      );
    await hit('#interact');
    for (const i of [2, 4, 1]) await hit('[data-bag="' + i + '"]');
    await hit('#check');
    await hit('[data-do=guide]');
    assert.equal(await frame.evaluate(() => APP.journey.step), 1);
    await page.waitForTimeout(210);
    await snap('bridge');
    if (name !== 'preview') {
      await hit('#interact');
      for (const i of [1, 2, 0]) await hit('[data-order="' + i + '"]');
      await hit('#check');
      await hit('#skip');
      await hit('[data-do=guide]');
      await hit('#interact');
      for (const i of [0, 1, 1, 3, 2, 3]) await hit('[data-piece="' + i + '"]');
      await hit('#check');
      await hit('[data-do=guide]');
      await hit('#interact');
      for (const [i, count] of [3, 2, 7].entries()) {
        for (let j = 0; j < count; j++) await hit('[data-wheel="' + i + '"]');
      }
      await hit('#check');
      await hit('[data-do=guide]');
      await finishJourney(frame, hit, snap);
      if (!phone) assert.equal(await frame.evaluate(() => localStorage.getItem('qingming.journey.v1')), '10');
      await hit('[data-do=sail]');
      await hit('[data-do=assist]');
      await frame.waitForSelector('#lantern-run');
      await snap('sailing');
      assert.ok(!(await frame.isVisible('#hud-corner')));
      const gap = await frame.evaluate(() => {
        const exit = document.querySelector('.lr-exit').getBoundingClientRect();
        const left = document.querySelector('[data-rudder]').getBoundingClientRect();
        return [exit.top, innerHeight - left.bottom];
      });
      if (phone) assert.ok(gap[0] >= 98 && gap[1] >= 84, JSON.stringify(gap));
      await frame.evaluate(() => {
        const run = APP.journey.run;
        for (let i = 0; run.active && i < 2800; i++) run.update(1 / 60);
      });
      await hit('#skip');
      assert.ok(await frame.isVisible('[data-do=night]'));
      await hit('[data-do=equip-4]');
      await hit('[data-do=night]');
      await hit('#scroll-bar');
      await hit('[data-do=roam]');
      console.log(name, 'completed ten errands');
    }
    if (phone) {
      const session = await page.context().newCDPSession(page);
      const box = await frame.locator('#joystick').boundingBox();
      const touchPoints = [{ x: box.x + box.width / 2, y: box.y + 10 }];
      await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints });
      await frame.waitForFunction(() => APP.controls.joy.y < -0.4);
      await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await frame.waitForFunction(() => APP.controls.joy.y === 0);
    } else if (compact) {
      const box = await frame.locator('#joystick').boundingBox();
      await page.mouse.move(box.x + box.width / 2, box.y + 7);
      await page.mouse.down();
      await frame.waitForFunction(() => APP.controls.joy.y < -0.4);
      await page.mouse.up();
      await frame.waitForFunction(() => APP.controls.joy.y === 0);
    } else {
      const before = await frame.evaluate(() => APP.controls.pos.x);
      await page.keyboard.down('w');
      await frame.waitForFunction((x) => APP.controls.pos.x > x + 0.1, before);
      await page.keyboard.up('w');
    }
    await hit('#scroll-bar');
    await hit('[data-do=boat]');
    await frame.waitForFunction(() => !!APP.controls.deck);
    await hit('#view-btn');
    await frame.waitForFunction(() => APP.controls.chase === true);
    assert.deepEqual(errors, []);
    console.log(name, 'OK', layout);
  } catch (e) {
    console.error(name, errors);
    await snap('failure');
    throw e;
  } finally {
    await page.close();
  }
}

(async () => {
  const browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--enable-unsafe-swiftshader'],
  });
  try {
    await smoke(browser, 'desktop', 1366, 768);
    await smoke(browser, 'phone', 390, 844);
    await smoke(browser, 'preview', 375, 732);
    for (const file of files) assert.ok(seen.has(file), 'Unused ' + file);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
