const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const root = process.env.GAME_URL || 'http://127.0.0.1:8420/';

async function world(browser, width, height, mobile) {
  const page = await browser.newPage({
    viewport: { width, height },
    hasTouch: mobile,
    isMobile: mobile,
  });
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  await page.goto(new URL('?shot=1', root).href);
  await page.waitForFunction(() => window.APP?.controls?.enabled);
  await page.waitForSelector('#title-screen', { state: 'hidden' });
  page.setDefaultTimeout(9000);
  return page;
}

async function desktop(browser) {
  const page = await world(browser, 1280, 720, false);
  const angle = () => page.evaluate(() => APP.controls.yaw);
  const initial = await angle();
  const keyboard = page.keyboard;
  await keyboard.down('z');
  await page.waitForFunction((a) => APP.controls.yaw > a + 0.03, initial);
  await keyboard.up('z');
  await keyboard.down('r');
  await page.waitForFunction(() => APP.controls.pitch > 0.06);
  await keyboard.up('r');
  await keyboard.press('c');
  assert.equal(await page.evaluate(() => APP.controls.pitch), -0.055);
  const before = await angle();
  await page.mouse.move(500, 400);
  await page.mouse.down();
  await page.mouse.move(660, 416, { steps: 5 });
  await page.mouse.up();
  await page.waitForFunction((a) => APP.controls.yaw < a - 0.4, before);
  assert.equal(await page.evaluate(() => !!document.pointerLockElement), false);
  await page.mouse.click(640, 360);
  await page.waitForFunction(() => APP.controls.locked);
  await keyboard.down('w');
  await keyboard.press('j');
  await page.waitForFunction(() => !APP.controls.enabled && !APP.controls.locked);
  await keyboard.up('w');
  await keyboard.press('j');
  assert.ok(await page.evaluate(() => !APP.controls.keys.KeyW));
  // Resizing a mouse-operated Toy preview must release a previously held stick.
  await page.setViewportSize({ width: 390, height: 760 });
  await page.waitForSelector('#joystick');
  const box = await page.locator('#joystick').boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + 5);
  await page.mouse.down();
  await page.waitForFunction(() => APP.controls.joy.y < -0.8);
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.waitForFunction(() => APP.controls.joy.y === 0);
  await page.mouse.up();
  assert.ok(!(await page.isVisible('#joystick')));
  const distance = await page.evaluate(() => {
    const c = APP.controls;
    c.travel(30, 0);
    c.keys.KeyW = true;
    for (let i = 0; i < 16; i++) c.update(0.0625);
    c.clear();
    return c.pos.x - 30;
  });
  assert.ok(Math.abs(distance - 5.2) < 0.01, 'At 16 fps walking must keep pace with the courier timer');
  assert.deepEqual(page.errors, []);
  await page.close();
}

async function mobile(browser) {
  const page = await world(browser, 390, 844, true);
  const cdp = await page.context().newCDPSession(page);
  const send = (type, ...touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
  const box = await page.locator('#joystick').boundingBox();
  const center = { id: 1, x: box.x + box.width / 2, y: box.y + box.height / 2 };
  const forward = { ...center, x: center.x + 2, y: box.y - 5 };
  await send('touchStart', { ...center, x: center.x + 2 });
  assert.deepEqual(await page.evaluate(() => APP.controls.joy), { x: 0, y: 0 });
  await send('touchMove', forward);
  await page.waitForFunction(() => APP.controls.joy.y < -0.95 && APP.controls.joy.x === 0);
  const initial = await page.evaluate(() => APP.controls.yaw);
  const view = { id: 2, x: 170, y: 385 };
  await send('touchStart', forward, view);
  await send('touchMove', forward, { ...view, x: 300 });
  await page.waitForFunction((a) => APP.controls.yaw < a - 0.45, initial);
  assert.equal(await page.evaluate(() => APP.controls.joy.y), -1);
  await send('touchCancel');
  await page.waitForFunction(() => APP.controls.joy.y === 0);
  await send('touchStart', center);
  await send('touchMove', forward);
  await page.waitForFunction(() => APP.controls.joy.y < -0.95);
  await page.keyboard.press('j');
  await page.waitForFunction(() => APP.controls.joy.y === 0 && !APP.controls.enabled);
  await send('touchMove', center);
  await send('touchEnd');
  await page.tap('[data-do=boat]');
  assert.ok(!(await page.isVisible('#joystick')));
  await page.tap('#interact');
  assert.ok(await page.isVisible('#joystick'));
  for (const spec of [
    [320, 568, 98, 84, 0],
    [375, 667, 90, 70, 0],
    [390, 844, 98, 84, 0],
    [568, 320, 42, 29, 0],
    [667, 375, 45, 34, 0],
    [844, 390, 48, 36, 35],
    [915, 412, 50, 37, 42],
  ])
    await layout(page, spec);
  assert.deepEqual(page.errors, []);
  await page.close();
}

// Exercise the regular story in the same usable area as the embedded player.
async function layout(page, [width, height, top, bottom, side]) {
  await page.setViewportSize({ width, height });
  const issues = await page.evaluate(
    async ({ width, height, top, bottom, side }) => {
      const j = APP.journey;
      const $ = (id) => document.getElementById(id);
      const failures = [];
      for (const [edge, value] of Object.entries({ top, bottom, left: side, right: side })) {
        document.documentElement.style.setProperty('--toy-' + edge, value + 'px');
      }
      j.close();
      j.step = 1;
      j.profile.level = 10;
      j.start(true, true);
      j.update(0);
      await Promise.all(
        $('scroll-bar')
          .getAnimations()
          .map((animation) => animation.finished.catch(() => {})),
      );
      const bounds = (id) => {
        const b = $(id).getBoundingClientRect();
        if (
          !b.width ||
          b.left < side - 1 ||
          b.right > width - side + 1 ||
          b.top < top - 1 ||
          b.bottom > height - bottom + 1
        )
          failures.push(id + ' outside safe area');
        return b;
      };
      const list = ['joystick', 'interact', 'wind', 'mission', 'hud-corner', 'scroll-bar'];
      const boxes = list.map(bounds);
      boxes.forEach((a, i) =>
        boxes.slice(0, i).forEach((b, k) => {
          if (a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom)
            failures.push(list[i] + ' overlaps ' + list[k]);
        }),
      );
      for (let i = 0; i < 10; i++) {
        j.close();
        j.step = i;
        j.near = true;
        j.engage();
        const sheet = bounds('sheet');
        if ($('sheet').scrollWidth > $('sheet').clientWidth + 1)
          failures.push('horizontal overflow in puzzle ' + (i + 1));
        if (Math.min(width, height) >= 375 && $('check').getBoundingClientRect().bottom > sheet.bottom)
          failures.push('submission hidden in puzzle ' + (i + 1));
      }
      return failures;
    },
    { width, height, top, bottom, side },
  );
  assert.deepEqual(issues, [], width + '×' + height + ' ' + issues.join(', '));
}

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    await desktop(browser);
    await mobile(browser);
    console.log('Desktop, touch and compact preview controls passed');
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
