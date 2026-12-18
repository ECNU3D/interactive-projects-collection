const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const touch = process.argv.includes('-m');
  const page = await browser.newPage(
    touch
      ? { isMobile: true, hasTouch: true, viewport: { width: 390, height: 844 } }
      : { viewport: { width: 1344, height: 756 } },
  );
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(-800));
  });
  const snap = async (name) => {
    if (process.env.SCREENSHOTS)
      await page.screenshot({ path: 'test-results/' + (touch ? 'm-' : '') + name + '.jpg', quality: 93 });
  };
  try {
    await page.goto(process.env.GAME_URL || 'http://127.0.0.1:8420');
    await page.waitForSelector('#roam-btn:enabled', { timeout: 20000 });
    await page.click('#roam-btn');
    await page.waitForTimeout(940);
    const shops = await page.evaluate(async () => {
      const { shopBays } = await import('./js/buildings.js');
      const owners = APP.world.crowd.people.filter((p) => p.shop?.kind === 'shop');
      const shop = owners.find((p) => p.shop.job.place.x === 744);
      const yaw = shop.shop.facing;
      APP.controls.travel(shop.x + Math.sin(yaw) * 3.4, shop.z + Math.cos(yaw) * 3.4, yaw, 0.02);
      return { open: shopBays.length, covered: new Set(owners.map((p) => p.shop.job.place)).size };
    });
    assert.equal(shops.covered, shops.open);
    await page.waitForSelector('#ask:visible', { timeout: 4000 });
    await snap('meet-merchant');
    const ask = async () => (touch ? page.tap('#ask') : page.keyboard.press('e'));
    await ask();
    await page.waitForSelector('#reply:visible', { timeout: 3000 });
    await page.waitForTimeout(780);
    const speech = await page.innerText('#reply');
    assert.ok(speech.length >= 10 && !speech.includes('undefined'));
    assert.ok(await page.evaluate(() => !!APP.journey.neighbors.speaker?.reply));
    await snap('merchant');
    await page.click('#reply');
    assert.ok(await page.evaluate(() => !APP.journey.neighbors.speaker));
    await page.evaluate(() => {
      APP.controls.travel(436, 0, 1.57, -0.095);
    });
    await page.waitForTimeout(900);
    assert.ok(await page.evaluate(() => APP.world.animals.bridge.running));
    await snap('procession');
    // Verify the result, not just the trigger. The two parties meet, stop,
    // pass one another and rest off the bridge without walking in place.
    const crossing = await page.evaluate(() => {
      const { bridge } = APP.world.animals;
      const viewer = APP.camera.position;
      let waiting = 0,
        closest = Infinity;
      for (let i = 0; i < 56 * 30; ++i) {
        bridge.update(1 / 30, viewer);
        const { cabin, saddle, time } = bridge;
        closest = Math.min(closest, Math.hypot(cabin.x - saddle.x, cabin.z - saddle.z));
        if (time > 7 && time < 10 && !cabin.vx && !saddle.vx) waiting++;
      }
      return {
        waiting,
        closest,
        crossed: bridge.saddle.x < 388 && bridge.cabin.x > 484,
        stopped: bridge.bearers.every((p) => !p.figure.walking) && !bridge.horse.model.walking,
      };
    });
    assert.ok(
      crossing.waiting > 45 && crossing.closest > 2 && crossing.crossed && crossing.stopped,
      JSON.stringify(crossing),
    );
    await page.evaluate(() => {
      APP.controls.travel(387, 29, -1.12, -0.03);
    });
    await page.waitForTimeout(1300);
    await snap('river');
    // With boat pressure disabled, a single oar impact must still travel away and dissipate.
    const sample = await page.evaluate(async () => {
      const { DataUtils, Vector4 } = await import('three');
      const { renderer, world, journey } = APP;
      journey.playing = false;
      const { water } = world;
      const u = water.material.uniforms;
      if (!u.activeGrid.value) return null;
      const targets = new Map(),
        set = renderer.setRenderTarget.bind(renderer);
      renderer.setRenderTarget = function (target, ...args) {
        if (target) targets.set(target.texture, target);
        set(target, ...args);
      };
      water.setQuality(1);
      const moving = world.boats.moving.map((b, i) => ({
        ...b,
        g: { position: { x: i ? 411 : 436, z: i ? 120 : 0 }, rotation: { y: 0 } },
        blade: new Vector4(436, 0, 0, 0),
        force: 0,
      }));
      const current = water.userData.current;
      function sample() {
        const target = targets.get(u.waveState.value);
        const side = 48,
          data = new Uint16Array(4 * side * side);
        renderer.readRenderTargetPixels(
          target,
          (target.width - side) >> 1,
          (target.height - side) >> 1,
          side,
          side,
          data,
        );
        let h = 0,
          outside = 0;
        for (let i = 0; i < side * side; i++) {
          const v = Math.abs(DataUtils.fromHalfFloat(data[i * 4]));
          h = Math.max(h, v);
          if (Math.hypot((i % side) - 23.5, Math.floor(i / side) - 23.5) > 4.5) outside = Math.max(outside, v);
        }
        return { h, outside };
      }
      const trace = [];
      for (let i = 0; i <= 250; i++) {
        moving[0].blade.z = i < 6 ? 1 : 0;
        current.step(renderer, 1 / 36, 100 + i / 36, { moving });
        if ([5, 43, 250].includes(i)) trace.push(sample());
      }
      renderer.setRenderTarget = set;
      return trace;
    });
    if (sample) {
      const [hit, moving, settled] = sample;
      assert.ok(hit.h > 0.001 && moving.outside > hit.outside + 0.0001 && settled.h < moving.h);
    }
    assert.deepEqual(errors, []);
    console.log(touch ? 'Touch' : 'Desktop', shops, speech, sample);
  } catch (e) {
    console.error(e, errors);
    await snap('streets-error');
    process.exitCode = 1;
  } finally {
    await browser.close();
  }
})();
