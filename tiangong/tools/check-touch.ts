/** 运行 npm run check:touch [-- --dev]。Chrome 触屏模拟用于验证操作和布局，不推算手机帧率。 */
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { devices } from 'playwright';
import { createServer, preview } from 'vite';
import { testBrowser } from './browser';

const browser = await testBrowser();
const host = '127.0.0.1', port = 4288;
const server = process.argv.includes('--dev')
  ? await (await createServer({ server: { host, port, hmr: false, watch: null } })).listen()
  : await preview({ preview: { host, port } });
try {
  const page = await browser.newPage({ ...devices['Pixel 5'] });
  page.setDefaultTimeout(30000);
  const errors: string[] = [];
  page.on('pageerror', err => errors.push(err.message));
  await mkdir('.cache/touch', { recursive: true });
  const url = server.resolvedUrls!.local[0];
  const shot = async (name: string) => {
    await page.waitForTimeout(550);
    await page.screenshot({ path: '.cache/touch/' + name + '.jpg', scale: 'css', quality: 94 });
  };
  const cdp = await page.context().newCDPSession(page);
  type Point = { x: number; y: number; id: number };
  const point = async (selector: string, id: number) => {
    const b = await page.locator(selector).boundingBox();
    assert.ok(b, selector + ' 不可见');
    return { x: b.x + b.width / 2, y: b.y + b.height / 2, id };
  };
  const send = (type: 'touchStart' | 'touchMove' | 'touchEnd' | 'touchCancel', ...touchPoints: Point[]) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
  const assertControls = async (insets = { top: 0, right: 0, bottom: 0, left: 0 }) => {
    const collisions = await page.evaluate(safe => {
      const targets = [...document.querySelectorAll('.tg-stick,.tg-height,#az-tab,#tg-minimap,#tg-actions button,#tg-prompt:not(:empty)')];
      const boxes = targets.map(e => e.getBoundingClientRect());
      const bad: string[] = [];
      for (const [i, a] of boxes.entries()) {
        const name = targets[i].id || targets[i].textContent;
        if (a.x < safe.left || a.y < safe.top || a.right > innerWidth - safe.right || a.bottom > innerHeight - safe.bottom || a.width < 44 || a.height < 44) {
          bad.push('尺寸或边界异常 ' + name);
        }
        for (const [j, b] of boxes.entries()) {
          if (j > i && a.x < b.right && b.x < a.right && a.y < b.bottom && b.y < a.bottom) {
            bad.push(name + ' 与 ' + (targets[j].id || targets[j].textContent) + ' 重叠');
          }
        }
      }
      return bad;
    }, insets);
    assert.deepEqual(collisions, []);
  };

  await page.goto(url);
  await page.waitForFunction('window.__ready');
  assert.equal(await page.evaluate("window.__game.store.get('tier')"), 'low');
  await shot('opening');
  await page.tap('#boot-settings');
  await page.tap('#tg-settings button');
  await page.setViewportSize({ width:568, height:320 });
  await shot('opening-568');
  await page.setViewportSize(devices['Pixel 5'].viewport);
  await page.tap('#boot-enter');
  await page.waitForSelector('#tg-stick-l');
  await page.waitForSelector('#tg-stick-r');
  await shot('play');
  await assertControls();
  await page.tap('#az-tab');
  await page.waitForSelector('#tg-stick-l', { state: 'hidden' });
  await shot('adventure');
  await page.tap('#astrolabe .az-close');
  await page.waitForSelector('#tg-stick-l');
  await page.tap('#touch-settings');
  assert.equal(await page.getByLabel('画质').inputValue(), 'auto');
  await shot('settings');
  await page.tap('#tg-settings button');
  await page.tap('#tg-minimap');
  await page.waitForSelector('#tg-fullmap.open');
  await shot('map');
  await page.tap('#tg-fullmap [data-tier="2"]');
  await page.waitForSelector('#tg-fullmap.open [data-tier="2"][aria-pressed=true]');
  await shot('map-palaces');
  await page.tap('#tg-fullmap');
  await page.waitForFunction('!window.__game.minimap.open');
  await page.tap('#tg-anno-toggle');
  await shot('annotation');
  await page.tap('#tg-annotation button');
  await page.tap('#inspect');
  await page.tap('#closer');
  await shot('detail');
  const before = await page.evaluate<number>('window.__game.portrait.distance');
  await send('touchStart', { x: 160, y: 200, id: 1 }, { x: 240, y: 200, id: 2 });
  await send('touchMove', { x: 120, y: 200, id: 1 }, { x: 280, y: 200, id: 2 });
  await send('touchEnd');
  assert.ok(await page.evaluate<number>('window.__game.portrait.distance') < before);
  await page.tap('#return');
  await page.waitForFunction('!window.__game.portrait.active');

  for (const [width, height] of [[320, 568], [390, 844], [420, 300], [568, 320], [844, 390]]) {
    const insets = width === 844
      ? { top: 0, left: 47, right: 47, bottom: 21 }
      : { top: height === 844 ? 47 : 0, left: 0, right: 0, bottom: height === 844 ? 34 : 0 };
    await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets });
    await page.setViewportSize({ width, height });
    await shot('play-' + width);
    await assertControls(insets);
    await page.tap('#tg-minimap');
    await shot('map-' + width);
    await page.tap('#tg-fullmap button');
    await page.tap('#touch-settings');
    await shot('settings-' + width);
    await page.tap('#tg-settings button');
  }

  const left = await point('#tg-stick-l', 1), right = await point('#tg-stick-r', 2);
  const up = await point('[data-key="Space"]', 3);
  await send('touchStart', left, right);
  left.y -= 35;
  right.x += 35;
  await send('touchMove', left, right);
  await send('touchStart', left, right, up);
  await page.waitForFunction("window.__game.flight.stick.y < -.5 && window.__game.flight.stickLook.x > .5 && window.__game.flight.keys.has('Space')");
  await shot('flying');
  await send('touchCancel');
  await page.waitForFunction("!window.__game.flight.stick.y && !window.__game.flight.stickLook.x && !window.__game.flight.keys.has('Space')");

  // 两个摇杆同时按下时，只有捕获该指针的控件需要复位。
  await send('touchStart', left, right);
  const releasedTogether = page.evaluate(() => new Promise<boolean>(resolve => {
    window.addEventListener('pointerup', () => {
      resolve(!document.querySelector('.tg-stick.held'));
    }, { once: true });
  }));
  await send('touchEnd');
  assert.equal(await releasedTogether, false, '抬起第一个手指时另一个摇杆仍应生效');

  // 画面拖动与左摇杆互不干扰。
  const yaw = await page.evaluate<number>('window.__game.flight.state.yaw');
  await send('touchStart', left, { x: 400, y: 170, id: 2 });
  await send('touchMove', left, { x: 520, y: 170, id: 2 });
  await send('touchEnd');
  await page.waitForFunction('Math.abs(window.__game.flight.state.yaw - ' + yaw + ') > .1');

  for (const key of ['Space', 'KeyX', 'ShiftLeft']) {
    const p = await point('[data-key="' + key + '"]', 1);
    await send('touchStart', p);
    await page.waitForFunction(code => window.__game.flight.keys.has(code), key);
    await send('touchEnd');
    await page.waitForFunction(code => !window.__game.flight.keys.has(code), key);
  }
  await page.goto(url + '?autoenter=1&portrait=1');
  await page.waitForFunction('window.__game?.portrait?.active');
  await page.tap('#return');
  await page.waitForSelector('#tg-stick-l');
  await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: {} });
  await page.goto(url + '?autoenter=1&pos=302,280.5,98.5');
  await page.waitForSelector('#tg-prompt:not(:empty)');
  await assertControls();
  await shot('prompt');
  await page.tap('#tg-prompt');
  await page.waitForSelector('#tg-dialogue.open');
  await shot('dialogue-844');
  await page.waitForSelector('.tg-topic');
  await shot('topics-844');
  await page.setViewportSize({ width: 320, height: 568 });
  await shot('topics-320');
  await page.locator('.tg-topic').last().tap();
  await page.waitForSelector('#tg-stick-r');
  assert.deepEqual(errors, []);
  console.log('通过触屏画质、横竖布局、多指移动与视角、升降加速、中断回正、设置、地图、考据、人物特写、对话与直接进入检查');
} finally {
  await browser.close();
  await server.close();
}
