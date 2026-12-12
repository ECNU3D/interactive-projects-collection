/** 从出生点玩到结局，使用实际键鼠或触屏事件，不直接写玩家、谜题或存档状态。 */
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { devices } from 'playwright';
import { preview } from 'vite';
import { testBrowser } from './browser';
import { ALL, decode, flip, fresh, SAVE, skyHint, stars, type Progress } from '../src/adventure/Stars';

for (const bad of [null, '{', 'null', '{"found":-1}', '{"found":9999999}']) {
  assert.deepEqual(decode(bad), fresh());
}
for (let mask = 0; mask < ALL; mask++) {
  let test = mask;
  for (let i = 0; i < 7 && test !== ALL; i++) test = flip(test, skyHint(test));
  assert.equal(test, ALL, '提示应从任意星阵状态引导到结局');
}
const mobile = process.argv.includes('--touch');
const gl = process.argv.includes('--webgl');
const dir = '.cache/quest-' + (mobile ? 'touch' : 'desktop') + (gl ? '-webgl' : '');
await mkdir(dir, { recursive: true });
const server = await preview({ preview: { host: '127.0.0.1', port: 4291 } });
const browser = await testBrowser();
const page = await browser.newPage(mobile ? devices['Pixel 5'] : { viewport: { width: 1440, height: 810 } });
page.setDefaultTimeout(20000);
const errors: string[] = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => {
  if (m.type() === 'error' || m.text().includes('not found on geometry')) errors.push(m.text().slice(0, 160));
});
const cdp = await page.context().newCDPSession(page);
const tap = (selector: string) => (mobile ? page.tap(selector) : page.click(selector));
const act = (name: string) => tap('[data-do="' + name + '"]');
const save = async () => page.evaluate((key) => JSON.parse(localStorage.getItem(key)!) as Progress, SAVE);
const shot = async (name: string) => {
  await page.waitForTimeout(560);
  await page.screenshot({ path: dir + '/' + name + '.jpg', quality: 94, scale: 'css' });
  const fit = await page.evaluate(() => {
    const panel = document.querySelector('#astrolabe[open]');
    return !panel || panel.scrollWidth <= panel.clientWidth + 1;
  });
  assert.ok(fit, '横向溢出 ' + name);
};
const start = async () => {
  if (!mobile) return page.keyboard.down('w');
  const box = await page.locator('#tg-stick-l').boundingBox();
  assert.ok(box);
  const pt = { x: box.x + box.width / 2, y: box.y + box.height / 2, id: 1 };
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [pt] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ ...pt, y: pt.y - 43 }] });
};
const stop = async () => {
  if (!mobile) return page.keyboard.up('w');
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
};
const book = () => (mobile ? tap('#az-tab') : page.keyboard.press('j'));
const close = () => (mobile ? tap('.az-close') : page.keyboard.press('Escape'));

try {
  const root = server.resolvedUrls!.local[0] + (gl ? '?webgl=1&' : '?');
  await page.goto(root);
  await page.waitForFunction('window.__ready', null, { timeout: 60000 });
  const backend = await page.evaluate<string>('window.__game.store.get("backend")');
  if (gl) assert.equal(backend, 'webgl2');
  console.log('后端', backend);
  await tap('#boot-enter');
  await page.waitForSelector('#az-tab');
  await shot('start');
  await book();
  await shot('journal');
  await tap('[data-star="3"]');
  await act('track');
  await book();
  await tap('[data-star="0"]');
  await act('track');
  for (let i = 0; i < 7; i++) {
    const s = stars[i];
    await page.waitForSelector('#az-tab');
    await shot('site-' + i);
    await start();
    await page.waitForFunction(
      (label) => document.querySelector('#tg-prompt')?.textContent?.includes(label),
      s.action,
      { timeout: 6000 },
    );
    await stop();
    if (mobile) await tap('#tg-prompt');
    else await page.keyboard.press('e');
    await page.waitForSelector('#astrolabe[open]');
    if (i === 3) {
      await act('hint');
      await shot('mirror');
      await tap('[data-tile="1"]');
      await close();
      if (mobile) await tap('#tg-prompt');
      else await page.keyboard.press('e');
      await page.waitForSelector('[data-tile="1"].lit');
      await act('reset');
      for (const n of [1, 2, 5, 4, 3, 3, 6, 6, 6, 8]) await tap('[data-tile="' + n + '"]');
    } else if (i === 4) {
      await shot('music');
      await act('assist');
      await tap('[data-note="1"]');
      assert.match(await page.locator('.az-feedback').innerText(), /不合/);
      for (const n of [0, 2, 1, 1, 2, 0]) await tap('[data-note="' + n + '"]');
    } else if (i === 5) {
      await act('start');
      await page.waitForSelector('#az-tab');
      await shot('rings');
      await book();
      await act('start');
      await page.waitForSelector('#az-tab');
      await start();
      await page.waitForSelector('.az-prize', { timeout: 12000 });
      await stop();
      assert.ok((await save()).best > 0);
    } else if (i === 6) {
      await shot('fire');
      for (const n of [1, 0, 2, 3, 4]) await tap('[data-element="' + n + '"]');
      assert.match(await page.locator('.az-feedback').innerText(), /有误/);
      await act('undo');
      await act('hint');
      await act('reset');
      for (const n of [2, 1, 3, 4, 0]) await tap('[data-element="' + n + '"]');
    }
    await page.waitForSelector('.az-prize');
    console.log(s.place, '已收集', (await save()).found);
    assert.equal((await save()).found, (1 << (i + 1)) - 1);
    if (i === 0) await shot('prize');
    if (i < 6) await act('next');
  }
  await act('final');
  await act('hint');
  await shot('final');
  for (let i = 0; i < 7 && (await save()).sky !== ALL; i++) {
    await act('hint');
    await tap('.az-orb.current');
  }
  assert.equal((await save()).sky, ALL);
  await act('wear');
  await page.waitForSelector('#az-tab');
  await shot('reward');
  const record = await save();
  await page.goto(root + 'autoenter=1&stars=1');
  await page.waitForSelector('#astrolabe[open]', { timeout: 60000 });
  assert.deepEqual(await save(), record);
  assert.match((await page.locator('#az-tab').textContent()) ?? '', /七曜归位/);
  await shot('complete');
  await act('wear');
  assert.equal((await save()).wearing, false);
  await book();
  await act('clear');
  await act('back');
  assert.equal((await save()).found, ALL);
  await act('clear');
  await act('confirm');
  assert.deepEqual(await save(), fresh());
  assert.deepEqual(errors.slice(0, 8), []);
  console.log('七曜寻踪、解谜、飞行、提示、奖励、刷新与重置均通过', mobile ? '触屏' : '键鼠');
} catch (e) {
  console.error(
    errors.slice(0, 6),
    await page.evaluate('window.__game?.flight.state.pos.toArray()'),
    await page
      .locator('body')
      .innerText()
      .then((s) => s.slice(-360)),
  );
  await page.screenshot({ path: dir + '/failed.jpg', scale: 'css' });
  throw e;
} finally {
  await browser.close();
  await server.close();
}
