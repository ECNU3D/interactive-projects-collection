const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');

async function raceCheck(frame, hit, snap, mobile) {
  const choose = (name) => hit('[data-do="race-' + name + '"]');
  const state = (fn) => frame.evaluate(fn);
  const startStep = await state(() => APP.journey.step);
  await hit('#race-btn');
  await snap('lobby');
  await choose('rules');
  await choose('lobby');
  await choose('hull1');
  await choose('go');
  await frame.waitForSelector('#regatta');
  await frame.waitForTimeout(870);
  await snap('start');
  if (mobile) await hit('[data-r=pause]');
  else await frame.press('body', 'Escape');
  await frame.waitForSelector('[data-do=race-resume]');
  const time = await state(() => APP.journey.regatta.t);
  await frame.waitForTimeout(160);
  assert.equal(await state(() => APP.journey.regatta.t), time);
  await choose('resume');
  await state(() => {
    const race = APP.journey.regatta;
    while (race.t < 3.2) race.update(1 / 60);
  });
  if (mobile) await hit('[data-r=boost]');
  else await frame.press('body', 'Space');
  await frame.waitForFunction(() => APP.journey.regatta.me.boost > 0);
  await snap('fly');
  await state(() => {
    const race = APP.journey.regatta;
    while (race.me.gates.length < 1) race.update(1 / 60);
  });
  assert.equal(await state(() => APP.journey.regatta.me.gates[0].doubled), true);
  await snap('gold');
  await hit('[data-r=pause]');
  await choose('retry');
  const finish = async () =>
    state(() => {
      const race = APP.journey.regatta;
      for (let i = 0; i < 2650 && race.active; i++) {
        const s = race.me,
          n = s.gates.length,
          gate = race.route[n];
        const kind = [1, 4, 7].includes(n) ? 'jade' : 'gold';
        const diff = (gate?.[kind] ?? 415) - s.x - s.vx / 11;
        race.turn = Math.abs(diff) < 0.075 ? 0 : Math.sign(diff);
        if (gate && kind === 'gold' && s.z - 2.35 - gate.z < 3.4) race.sprint();
        race.update(1 / 60);
      }
      if (race.active) throw Error('failed to finish');
      return { score: race.me.score, core: race.me.core, jade: race.me.jade };
    });
  const record = await finish();
  assert.ok(record.score > 1900 && record.jade === 3, JSON.stringify(record));
  await snap('results');
  await choose('lobby');
  await choose('shadow');
  await choose('go');
  assert.equal(await state(() => APP.journey.regatta.target.score), record.score);
  await hit('[data-r=pause]');
  await choose('home');
  assert.ok(await state(() => !APP.journey.playing && !APP.controls.deck && !APP.audio.racing));
  await hit('#race-btn');
  await choose('mode1');
  await choose('hull2');
  assert.equal(await state(() => APP.journey.regatta.route.filter((g) => g.silk).length), 3);
  await snap('daily-lobby');
  await choose('go');
  await state(() => {
    const race = APP.journey.regatta;
    for (let i = 0; i < 360; i++) race.update(1 / 60);
  });
  await frame.waitForTimeout(800);
  await snap('day');
  await finish();
  await choose('lobby');
  await choose('mode2');
  await choose('go');
  const first = await finish();
  await choose('pass');
  await choose('hull0');
  await choose('go');
  assert.equal(await state(() => APP.journey.regatta.target.score), first.score);
  assert.equal(await state(() => APP.journey.regatta.rivalName), '甲舟');
  await finish();
  await snap('duel');
  await choose('home');
  await hit('#race-btn');
  await choose('mode0');
  assert.ok(await state(() => APP.journey.regatta.book.best('').score > 1900));
  await hit('#close');
  assert.equal(await state(() => APP.journey.step), startStep);
  assert.ok(
    await state(() => !document.querySelector('#regatta') && !APP.scene.getObjectByName('LanternDeck')),
  );
  console.log('Race, replay, daily and local duel OK', record);
}

module.exports = { raceCheck };
if (require.main === module)
  (async () => {
    const browser = await chromium.launch({
      channel: 'chrome',
      headless: true,
      args: ['--enable-unsafe-swiftshader'],
    });
    try {
      for (const [name, width, height, mobile] of [
        ['desk', 1366, 768, false],
        ['phone', 390, 844, true],
        ['wide', 844, 390, true],
      ]) {
        const page = await browser.newPage({
          viewport: { width, height },
          isMobile: mobile,
          hasTouch: mobile,
        });
        page.setDefaultTimeout(16000);
        const errors = [];
        page.on('pageerror', (e) => {
          errors.push(e.message);
          console.log(e.message);
        });
        page.on('console', (e) => {
          if (e.type() === 'error') errors.push(e.text());
        });
        const snap = async (stage) => {
          if (process.env.SCREENSHOTS)
            await page.screenshot({
              path: 'test-results/regatta/' + name + '-' + stage + '.jpg',
              quality: 92,
            });
        };
        await page.goto(process.env.GAME_URL || 'http://127.0.0.1:8420/');
        await page.waitForSelector('#race-btn:enabled', { timeout: 50000 });
        await snap('title');
        await raceCheck(
          page,
          (selector) => (mobile ? page.tap(selector) : page.click(selector)),
          snap,
          mobile,
        );
        assert.deepEqual(errors, []);
        await page.close();
      }
    } finally {
      await browser.close();
    }
  })().catch((err) => {
    console.error(err);
    process.exitCode = 1;
  });
