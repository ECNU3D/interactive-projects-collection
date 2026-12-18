const { chromium } = require('playwright-core'),
  assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const p = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  p.on('pageerror', (e) => console.log(e));
  p.on('console', (m) => {
    if (m.type() === 'error') console.log(m.text());
  });
  try {
    await p.goto(
      (process.env.GAME_URL || 'http://127.0.0.1:8420').replace(/\/$/, '') + '/?shot=1&x=371&z=-9&yaw=-1.65',
      { waitUntil: 'domcontentloaded' },
    );
    await p.waitForSelector('#mission:visible');
    await p.waitForTimeout(1000);
    const snap = async (name) => {
      if (!process.env.SCREENSHOTS) return;
      await p.waitForTimeout(300);
      await p.screenshot({ path: 'test-results/' + name + '.jpg', quality: 94 });
    };
    console.log(
      await p.evaluate(() => [
        performance.now(),
        APP.world.crowd.people.length,
        [...APP.world.vegetation.totals],
        (() => {
          const gl = APP.renderer.getContext(),
            info = gl.getExtension('WEBGL_debug_renderer_info');
          return gl.getParameter(info?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER);
        })(),
      ]),
    );
    await p.keyboard.press('b');
    await p.waitForTimeout(3300);
    await snap('aboard');
    await p.evaluate(() => {
      APP.controls.deck.position.z = 9;
    });
    await snap('aboard2');
    await p.keyboard.press('e');
    assert.equal(await p.evaluate(() => APP.controls.pos.x), 371);
    for (const l of [0, 1, 2]) {
      await p.evaluate((l) => {
        APP.journey.level = l;
        APP.journey.quality(l);
      }, l);
      for (const [x, z, yaw] of [
        [372, -9, -1.65],
        [420, 0, -1.57],
        [738, 0, -1.28],
      ]) {
        await p.evaluate(([x, z, yaw]) => APP.controls.travel(x, z, yaw, -0.06), [x, z, yaw]);
        await p.waitForTimeout(620);
        const result = await p.evaluate(async () => {
          const a = APP;
          const r = a.renderer;
          const t0 = performance.now();
          a.controls.keys.KeyW = true;
          let n = 0,
            last = 0,
            frames = [],
            calls = 0,
            tris = 0;
          await new Promise((resolve) => {
            requestAnimationFrame(function check(t) {
              if (last) {
                frames.push(t - last);
                n++;
                calls += r.info.render.calls;
                tris += r.info.render.triangles;
              }
              last = t;
              if (t - t0 < 2300) requestAnimationFrame(check);
              else resolve();
            });
          });
          a.controls.keys.KeyW = false;
          return {
            res: [r.domElement.width, r.domElement.height],
            fps: +((n * 1000) / (last - t0)).toFixed(1),
            p95: +frames.sort((a, b) => a - b)[Math.floor(0.95 * n)].toFixed(2),
            calls: Math.round(calls / n),
            triangles: Math.round(tris / n),
            end: a.controls.pos.x,
          };
        });
        console.log('quality', l, 'x', x, result);
      }
    }
  } finally {
    await browser.close();
  }
})();
