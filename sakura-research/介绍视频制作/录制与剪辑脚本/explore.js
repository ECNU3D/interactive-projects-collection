// Screenshot every screen of the game, to plan the full introduction.
const { launch, sleep } = require('./lib');
const fs = require('fs');
(async () => {
  fs.rmSync(__dirname + '/profile', { recursive: true, force: true });
  const ctx = await launch();
  const { page, browser } = ctx;
  page.on('pageerror', (e) => console.log('PAGEERROR', e.message));
  await page.goto('file:///' + __dirname.replace(/\\/g, '/') + '/../serve/test.html', { waitUntil: 'load', timeout: 120000 });
  await sleep(1200);
  fs.mkdirSync(__dirname + '/tour', { recursive: true });
  const shot = async (n) => {
    await sleep(700);
    await page.screenshot({ path: __dirname + '/tour/' + n + '.jpg', type: 'jpeg', quality: 80 });
    const t = await page.evaluate(() => document.querySelector('#overlay:not([hidden])')?.innerText || document.querySelector('#screen').innerText);
    fs.writeFileSync(__dirname + '/tour/' + n + '.txt', t);
  };
  const act = (a) => page.evaluate((a) => window.__dbg.act(a), a);
  await shot('01-title');
  await act('book'); await shot('02-book');
  await act('read-37'); await shot('03-book-fire');
  await act('close'); await act('models'); await shot('04-models');
  await act('close'); await act('help'); await shot('05-help');
  await act('guide-1'); await shot('06-help-links');
  await act('guide-2'); await shot('07-help-aid');
  await act('close'); await act('music'); await shot('08-music');
  await act('close');
  await act('reset'); await sleep(1500); await shot('09-tutorial');
  await act('skipLesson'); await shot('10-choose');
  await act('begin'); await shot('11-map');
  await act('deck'); await shot('12-deck');
  await act('close'); await act('shop'); await shot('13-shop');
  await act('close');
  await act('fight-0'); await sleep(1500); await shot('14-battle');
  // Win the first battle to reach the reward screen.
  await page.evaluate(() => { window.__dbg.R.away.hp = 1; window.__dbg.R.hit(window.__dbg.R.away, 99); });
  await sleep(2500); await shot('15-reward');
  console.log('done');
  await browser.close();
})();
