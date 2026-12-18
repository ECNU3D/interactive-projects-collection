// GAME_URL=http://127.0.0.1:8420 NODE_PATH=.cache/node_modules node tests/boat.cjs
// Sample the actual render loop. A fast GPU can report 60 fps while water
// highlights only move on the frames that refresh the reflection texture.
const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  try {
    const url = (process.env.GAME_URL || 'http://127.0.0.1:8420').replace(/\/$/, '');
    const voyage = process.argv.includes('--voyage');
    await page.goto(url + (voyage ? '/' : '/?shot=1&x=371&z=-9'));
    if (voyage) await page.click('#roam-btn');
    await page.waitForSelector('#mission:visible');
    const origin = await page.evaluate(() => [APP.controls.pos.x, APP.controls.pos.z]);
    for (const level of voyage ? ['default'] : [1, 0, 2]) {
      if (!voyage) await page.evaluate((quality) => {
        APP.journey.level = quality;
        APP.journey.quality(quality);
      }, level);
      await page.keyboard.press('b');
      for (const chase of voyage ? [false] : [false, true]) {
        if (chase) await page.keyboard.press('m');
        const report = await page.evaluate(async ({ chase, voyage }) => {
          const { camera, controls, renderer, world } = APP;
          const u = world.water.material.uniforms;
          if (!controls.deck || controls.chase !== chase) throw Error('Boat camera unavailable');
          // Approach the bridge on deck, then sample the chase camera ducking under the span.
          if (!voyage) controls.deck.position.z = chase ? 14 : 52;
          const viewChanges = [32, -19];
          let swaps = 0;
          const intervals = [];
          let maxEyeError = 0, maxSpeedError = 0, maxPhaseError = 0, reused = 0, triangles = 0;
          const start = performance.now();
          const waterStep = APP.journey.level ? 1 / 36 : 1 / 24;
          await new Promise((resolve, reject) => {
            let previous;
            requestAnimationFrame(function observe(t) {
              if (!controls.deck) return voyage ? resolve() : reject(Error('Unexpected disembarkation'));
              if (t - start > 90000) return reject(Error('Boat did not finish'));
              const z = controls.deck.position.z;
              const lead = u.waveLead.value;
              if (previous && t > previous.t) {
                const elapsed = t - previous.t;
                const dt = Math.min(0.075, elapsed / 1000);
                const distance = previous.z - z;
                intervals.push(elapsed);
                triangles += renderer.info.render.triangles;
                if (u.mirrorOffset.value.lengthSq() > 0) reused++;
                maxEyeError = Math.max(maxEyeError, camera.position.distanceTo(u.eye.value));
                maxSpeedError = Math.max(maxSpeedError, Math.abs(distance - world.boats.sampan.cruise * dt));
                if (u.activeGrid.value) {
                  const steps = (dt + previous.lead - lead) / waterStep;
                  maxPhaseError = Math.max(maxPhaseError, Math.abs(steps - Math.round(steps)));
                }
              }
              if (voyage && swaps < viewChanges.length && z < viewChanges[swaps]) {
                controls.toggleFly();
                swaps++;
              }
              if (voyage || t - start >= 250) previous = { t, z, lead };
              if (!voyage && t - start >= 1700 && intervals.length >= 6) resolve();
              else requestAnimationFrame(observe);
            });
          });
          intervals.sort((a, b) => a - b);
          const n = intervals.length;
          return {
            n,
            fps: +((n * 1000) / intervals.reduce((a, b) => a + b)).toFixed(1),
            p95: +intervals[Math.floor(n * 0.95)].toFixed(2),
            worst: +intervals.at(-1).toFixed(2),
            over33ms: intervals.filter((ms) => ms > 1000 / 30 + 0.2).length,
            swaps,
            triangles: Math.round(triangles / n),
            reused,
            maxEyeError,
            maxSpeedError,
            maxPhaseError,
          };
        }, { chase, voyage });
        console.log('quality', level, voyage ? 'voyage' : chase ? 'chase' : 'deck', report);
        if (voyage) assert.equal(report.swaps, 2);
        assert.ok(report.maxEyeError < 1e-6, 'Water lighting used a stale camera position');
        assert.ok(report.maxSpeedError < 1e-6, 'Hull and frame clock diverged');
        assert.ok(report.maxPhaseError < 1e-6, 'Wave phase diverged from the hull clock');
        if (!voyage && process.env.SCREENSHOTS) {
          const view = chase ? 'chase' : 'deck';
          await page.screenshot({ path: 'test-results/boat-' + view + '-' + level + '.jpg', quality: 94 });
        }
      }
      if (!voyage) await page.keyboard.press('e');
      assert.deepEqual(await page.evaluate(() => [APP.controls.pos.x, APP.controls.pos.z]), origin);
    }
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})();

