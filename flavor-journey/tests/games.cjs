// 从仓库根目录运行 node flavor-journey/tests/games.cjs
// 需要 Chrome 和支持 page.clock 的 Playwright。传入 --mobile 可测试触屏布局。
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require(require.resolve('playwright', {
  paths: [__dirname, process.cwd(), path.resolve(__dirname, '../../tiangong')]
}));

const mobile = process.argv.includes('--mobile');
const url = pathToFileURL(path.resolve(__dirname, '../index.html')).href + '#play';
const storeKey = 'flavor-journey:review:v1';

async function test(page) {
  const errors = [];
  page.on('pageerror', err => errors.push(err.message));
  page.on('requestfailed', req => errors.push(req.url() + ' ' + req.failure()?.errorText));
  page.setDefaultTimeout(5000);
  // 让指针和限时关卡按确定的时间步进，保留每局真实的随机食材与顺序。
  const now = Date.now();
  await page.clock.install({ time: now });
  await page.clock.pauseAt(now + 3000);
  await page.goto(url);
  const panel = page.locator('#panel');
  const action = panel.locator('.cg-action');
  const cards = panel.locator('.cg-card');
  const cmd = (key, scope = page.locator('#page')) => scope.locator(`[data-cmd="${key}"]`);
  const press = button => mobile ? button.tap() : button.click();
  const saved = () => page.evaluate(key => JSON.parse(localStorage.getItem(key)), storeKey);
  const tick = ms => page.clock.runFor(ms);
  const checkImages = locator => locator.evaluateAll(images => Promise.all(images.map(img => {
    img.loading = 'eager';
    return img.decode();
  })));
  async function close() {
    await press(cmd('close', panel));
    await panel.locator('#dialog-title').waitFor({ state: 'detached' });
  }

  async function noodles() {
    // 刻意失误一局，检查失败不会解锁物品，重试和存档不丢失审核意见。
    await panel.locator('textarea').fill('复测捞面时机');
    await press(cmd('status:1', panel));
    for (let i = 0; i < 3; i++) await press(action);
    assert.equal(await action.innerText(), '再试一次');
    assert.deepEqual((await saved())?.wins || [], []);
    await press(action);
    for (let i = 0; i < 3; i++) {
      const center = await panel.locator('.cg-track i').evaluate(el => parseFloat(el.style.left));
      await tick(Math.round(1750 * center / 100));
      await press(action);
    }
  }
  async function market() {
    await press(action);
    for (let i = 0; i < 6; i++) {
      const food = 3 + (i % 2);
      const target = panel.locator(`.cg-card:enabled:has(img[src$="/food-${food}.webp"])`).first();
      await press(target);
    }
  }
  async function pairs() {
    const faces = await cards.locator('img').evaluateAll(imgs => imgs.map(img => img.src));
    assert.equal(faces.length, 8);
    assert.equal(new Set(faces).size, 4);
    for (const face of new Set(faces)) {
      await press(cards.nth(faces.indexOf(face)));
      await press(cards.nth(faces.lastIndexOf(face)));
    }
  }
  async function mortar() {
    await press(action);
    const sequence = [];
    await tick(100);
    for (let i = 0; i < 4; i++) {
      sequence.push(await panel.locator('.cg-card.cg-lit').innerText());
      await tick(980);
    }
    for (const name of sequence) await press(cards.filter({ hasText: name }));
  }
  async function steamer() {
    await press(action);
    for (let i = 0; i < 5; i++) {
      if (i) await tick(700);
      await press(panel.locator('.cg-card.cg-lit'));
    }
  }
  async function serve() {
    for (let i = 0; i < 6; i++) {
      const dish = await panel.locator('.cg-menu .cg-current').innerText();
      await press(cards.filter({ hasText: dish }));
    }
  }
  const solutions = [noodles, market, pairs, mortar, steamer, serve];
  const expectedWins = [];
  const collected = new Set();
  async function play(i) {
    const title = await page.locator('.play-card h3').nth(i).innerText();
    await press(cmd('game:' + i));
    assert.equal(await panel.locator('#dialog-title').innerText(), title);
    await checkImages(panel.locator('.cook-game img'));
    assert(await panel.evaluate(el => el.scrollWidth <= el.clientWidth + 1), title + ' 弹窗溢出');
    await solutions[i]();
    await page.locator('#panel.won[open]').waitFor();
    const first = !expectedWins.includes(i);
    if (first) expectedWins.push(i);
    assert.deepEqual((await saved()).wins, expectedWins);
    const ids = await panel.locator('.finds button').evaluateAll(buttons => buttons.map(b => b.dataset.cmd));
    assert.deepEqual(ids, [
      'art:food-' + (2 * i + 1), 'art:food-' + (2 * i + 2),
      'art:tool-' + (i + 1), 'art:dish-' + (i + 1)
    ]);
    await checkImages(panel.locator('.finds img'));
    ids.forEach(id => collected.add(id));
    assert.equal(collected.size, expectedWins.length * 4);
    assert.equal(await cmd('ending', panel).count(), +(expectedWins.length === 6));
    assert.equal(await page.locator('.play-card .cleared').count(), expectedWins.length);
    console.log(title, first ? '首通' : '重玩', collected.size + '/24');
  }

  assert.equal(await page.locator('.play-card').count(), 6);
  assert.equal(await cmd('ending').count(), 0);
  assert.equal(await saved(), null);
  for (const i of [0, 1, 1, 2, 3, 4, 5]) {
    await play(i);
    if (i !== 5) await close();
  }
  await press(cmd('ending', panel));
  assert.equal(await panel.locator('#dialog-title').innerText(), '添双筷子');
  assert((await panel.locator('p').innerText()).trim().length > 0);
  await checkImages(panel.locator('img'));
  await press(cmd('collected', panel));
  await page.locator('.item-grid').first().waitFor();
  const album = page.locator('.item-grid .art-card');
  const albumIds = () => album.evaluateAll(items => items.map(item => item.dataset.cmd).sort());
  assert.deepEqual(await albumIds(), [...collected].sort());
  assert.equal(await album.locator('.cleared').count(), 24);
  await checkImages(album.locator('img'));
  await page.reload();
  const state = await saved();
  assert.deepEqual(state.wins, expectedWins);
  assert.deepEqual(state.reviews['game-0'], { note: '复测捞面时机', status: 1 });
  await press(cmd('filter:已收集'));
  assert.deepEqual(await albumIds(), [...collected].sort());
  assert.equal(await album.locator('.cleared').count(), 24);
  await page.goto(url);
  await cmd('ending').waitFor();
  assert.equal(await page.locator('.play-card .cleared').count(), 6);
  assert.match(await cmd('collected').innerText(), /24\s*\/\s*24/);
  assert.deepEqual(errors, []);
  console.log('尾声、收集册、刷新存档验证通过');
}

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    const context = await browser.newContext({
      viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 },
      hasTouch: mobile, isMobile: mobile, locale: 'zh-CN'
    });
    await test(await context.newPage());
  } finally {
    await browser.close();
  }
})().catch(err => {
  console.error(err);
  process.exitCode = 1;
});
