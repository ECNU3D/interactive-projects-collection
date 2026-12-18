// Optional Chrome smoke test. Compile the normal entry with a test-only
// fixture in memory. Neither the development nor offline build is overwritten.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const paths = [root, path.resolve(root, '../../tiangong')];
const { chromium } = require(require.resolve('playwright', { paths }));
const esbuild = require(require.resolve('esbuild', { paths }));
const three = path.resolve(require.resolve('three', { paths }), '../..');
const site = 'https://peace-star.test/';

// Serialized beside main.js. Skip the countdown and stage easy scoring
// chances. The game still handles all points, highlights, clocks, menus,
// persistence and progression through the ordinary simulation and frame loop.
function attachFixture() {
  window.court = {
    get match() { return m; },
    start() {
      countdown = 0;
      m.players.forEach(p => p.brainCd = 200);
      return [m.mode, m.level, m.versus, m.tactic];
    },
    horn() {
      m.time = 59.995;
      m.remaining = .005;
    },
    finish(team) {
      if (!m || modal || hold || m.winner >= 0) throw Error('No live game');
      const points = m.mode === 'rush' ? 1 : 3;
      for (let point = 0; point < points; point++) {
        const id = team ? m.rival : m.controlled;
        const z = team ? -24 : -2;
        for (const p of m.players) Object.assign(p, {
          x: p.id % 2 ? 3 : -3, z: p.id < 2 ? -7 : -19,
          vx: 0, vy: 0, vz: 0, y: 0, dash: 0, stagger: 0, brainCd: 200,
        });
        m.claw.phase = 'idle';
        // Save several distinct poses before the point for replay tests.
        for (let k = 0; k < 8; k++) step(.08, .08);
        Object.assign(m.players[id], { x: -.9, z });
        m.star.owner = id;
        if (m.mode === 'relay') {
          Object.assign(m.players[id ^ 1], { x: .9, z });
          m.step(1 / 60, { pass: true });
          step(.2, .2);
        } else step(.02, .02);
        if (!hold || m.score[team] !== point + 1) throw Error('Goal did not register');
        if (m.winner < 0) step(hold, hold);
      }
      if (m.mode === 'rush' && !m.overtime) {
        this.horn();
        step(.01, .01);
      }
      if (m.winner !== team || !hold) throw Error('Expected a winning point or buzzer');
      hold = .04;
    },
  };
}

const bundle = esbuild.buildSync({
  stdin: {
    contents: fs.readFileSync(path.join(root, 'src/main.js'), 'utf8') + '\n(' + attachFixture + ')();',
    resolveDir: path.join(root, 'src'), sourcefile: 'main.js',
  },
  bundle: true, write: false, format: 'iife', target: 'es2020', nodePaths: [path.dirname(three)],
}).outputFiles[0].text;

async function controls(page) {
  await page.keyboard.down('a');
  await page.keyboard.down('ArrowRight');
  await page.waitForFunction(() => {
    const p = court.match.players;
    return p[0].x < -1.8 && p[2].x > 1.8;
  });
  await page.keyboard.up('a');
  await page.keyboard.up('ArrowRight');
  await page.keyboard.press('r');
  await page.keyboard.press('u');
  await page.keyboard.press('u');
  await page.keyboard.press('q');
  await page.keyboard.press('i');
  await page.waitForFunction(() => court.match.rival === 3);
  const players = await page.evaluate(() => {
    const { controlled, rival, tactic, rivalTactic } = court.match;
    return [controlled, rival, tactic, rivalTactic];
  });
  assert.deepEqual(players, [1, 3, 'press', 'relay']);
  await page.keyboard.press('f');
  await page.keyboard.press('o');
  await page.waitForFunction(() => court.match.players[1].super && court.match.players[3].super);
  assert.equal(await page.isVisible('#skip'), false);
}

async function multitouch(page) {
  const client = await page.context().newCDPSession(page);
  const stick = await page.locator('#stick').boundingBox();
  const jump = await page.locator('[data-key="Space"]').boundingBox();
  const touch = (type, ...touchPoints) => client.send('Input.dispatchTouchEvent', { type, touchPoints });
  const left = { id: 1, x: stick.x + stick.width / 2, y: stick.y + stick.height / 2 };
  const right = { id: 2, x: jump.x + jump.width / 2, y: jump.y + jump.height / 2 };
  await touch('touchStart', left);
  left.y -= stick.height * .37;
  await touch('touchMove', left);
  await page.waitForFunction(() => court.match.players[0].z < -5);
  await touch('touchStart', left, right);
  await page.waitForFunction(() => court.match.players[0].y > .1 && court.match.players[0].vz < 0);
  await touch('touchEnd');
  await page.waitForFunction(() => !document.querySelector('#stick div').style.transform);
  await client.detach();
}

async function twoSticks(page) {
  const client = await page.context().newCDPSession(page);
  const touch = (type, ...touchPoints) => client.send('Input.dispatchTouchEvent', { type, touchPoints });
  const point = async (locator, id) => {
    const r = await locator.boundingBox();
    return { id, x: r.x + r.width / 2, y: r.y + r.height / 2 };
  };
  for(const [width, height] of [[390,844],[844,390],[320,568],[640,320],[1024,768]]){
    await page.setViewportSize({width,height});
    await page.waitForFunction(() => document.body.classList.contains('twins'));
    assert(await page.evaluate(() => {
      for(const el of document.querySelectorAll('.station button,.duoStick,#pause')){
        const r=el.getBoundingClientRect();
        if(r.left<0||r.right>innerWidth||r.top<0||r.bottom>innerHeight||
           !el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))return false;
      }
      return true;
    }), 'both control stations usable at '+width+'x'+height);
    if(process.env.COURT_SHOTS)await page.screenshot({path:path.join(process.env.COURT_SHOTS,'vs-'+width+'.jpg'),quality:92});
  }
  await page.setViewportSize({width:390,height:844});
  await page.waitForTimeout(150);
  const stick=page.locator('.duoStick');
  const a=await point(stick.nth(0),1),b=await point(stick.nth(1),2);
  const jump1=await point(page.locator('[data-duo=Space]'),3),jump2=await point(page.locator('[data-duo=Enter]'),4);
  await touch('touchStart',a,b);
  a.y-=40;b.y+=40;
  await touch('touchMove',a,b);
  await page.waitForFunction(()=>court.match.players[0].vz < -2 && court.match.players[2].vz > 2);
  await touch('touchStart',a,b,jump1,jump2);
  await page.waitForFunction(()=>court.match.players[0].y > .1 && court.match.players[2].y > .1);
  await touch('touchEnd');
  await page.tap('[data-duo=KeyU]');await page.tap('[data-duo=KeyR]');
  await page.tap('[data-duo=KeyI]');await page.tap('[data-duo=KeyQ]');
  await page.waitForFunction(()=>court.match.tactic==='press'&&court.match.rivalTactic==='press'&&court.match.controlled===1&&court.match.rival===3);
  await client.detach();
}

async function test(browser, phone) {
  const context = await browser.newContext({
    hasTouch: phone, isMobile: phone, deviceScaleFactor: 1,
    viewport: phone ? { width: 390, height: 844 } : { width: 1280, height: 768 },
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.stack));
  page.setDefaultTimeout(18000);
  const hit = s => phone ? page.tap(s) : page.click(s);
  const save = () => page.evaluate(() => JSON.parse(localStorage.getItem('kabu-peace-v1')));
  const start = async (mode, level, versus, tactic) => {
    await hit('#primary');
    await page.waitForSelector('#scoreboard');
    assert.deepEqual(await page.evaluate(() => court.start()), [mode, level, versus, tactic]);
  };
  const finish = async team => {
    await page.evaluate(t => court.finish(t), team);
    await page.waitForSelector('.reportBody');
    assert.equal(await page.locator('.boxStat').count(), 4);
    if(process.env.COURT_SHOTS)await page.screenshot({path:path.join(process.env.COURT_SHOTS,(phone?'mobile':'desk')+'-report-'+team+'.jpg'),quality:92});
  };
  const replay = async () => {
    const saved = await save();
    const state = () => page.evaluate(() => JSON.stringify(court.match));
    const before = await state();
    await hit('[data-goal="0"]');
    await page.waitForFunction(() => !document.querySelector('#replayBar').hidden &&
      !!document.querySelector('#replayFill').style.transform);
    if(process.env.COURT_SHOTS)await page.screenshot({path:path.join(process.env.COURT_SHOTS,(phone?'mobile':'desk')+'-replay.jpg'),quality:92});
    await page.keyboard.press('q');
    await page.keyboard.press('r');
    if (phone) await hit('#returnResult');
    else await page.keyboard.press('Escape');
    await page.waitForSelector('.reportBody');
    assert.equal(await state(), before);
    assert.deepEqual(await save(), saved);
  };
  try {
    // Intercept every request locally, including assets. No server, profile
    // directory, credentials or network access required to run this test.
    await page.route('**/*', route => {
      const url = new URL(route.request().url());
      if (url.origin + '/' !== site) return route.abort();
      if (url.pathname === '/play.js') return route.fulfill({ contentType: 'text/javascript', body: bundle });
      const file = path.resolve(root, '.' + url.pathname);
      if (!file.startsWith(root + path.sep) || !fs.existsSync(file)) return route.fulfill({ status: 404 });
      return route.fulfill({ path: file });
    });
    await page.goto(site + 'index.html');
    await page.waitForSelector('#loading', { state: 'hidden' });
    if (phone) {
      await hit('#pause');
      await hit('#tune');
    } else await hit('#settings');
    await hit('[data-quality="low"]');
    await hit('[data-sky="sunset"]');
    await page.locator('#effects').fill('32');
    await page.locator('#music').fill('55');
    if(!phone&&await page.isVisible('#expand')){
      await hit('#expand');
      await page.waitForFunction(()=>document.fullscreenElement);
      await hit('#expand');
      await page.waitForFunction(()=>!document.fullscreenElement);
    }
    await hit('[data-view="wide"]');
    await hit('#primary');
    if (phone) await hit('#primary');
    assert.equal((await save()).preferences.quality, 'low');
    assert.equal((await save()).preferences.sky, 'sunset');
    assert.equal((await save()).preferences.music, .55);
    assert.equal((await save()).preferences.effects, .32);
    await hit('#race');
    assert.equal(await page.locator('[data-format]').count(), 3);
    await hit('[data-mode="rush"]');
    await hit('[data-level="hard"]');
    await hit('[data-tactic="press"]');
    if (phone) {
      await start('rush', 'hard', false, 'press');
      await multitouch(page);
      await hit('#tactic');
      await hit('#swapHero');
      assert.deepEqual(await page.evaluate(() => [court.match.tactic, court.match.controlled]), ['relay', 1]);
      await hit('#pause');
      const paused = await page.evaluate(() => court.match.time);
      await page.setViewportSize({ width: 844, height: 390 });
      await hit('#tune');
      await hit('#primary');
      assert.equal(await page.evaluate(() => court.match.time), paused);
      await hit('#primary');
      await finish(1);
      assert.equal((await save()).league.records['rush-hard'].wins, 0);
      await replay();
      await hit('#third');
      await page.waitForSelector('#race');
      await hit('#race');
      await hit('[data-format="versus"]');
      await hit('[data-mode="classic"]');
      await start('classic','normal',true,'balance');
      await twoSticks(page);
    } else {
      await hit('[data-format="cup"]');
      await start('classic', 'easy', false, 'press');
      await finish(1);
      assert.equal((await save()).league.stage, 0);
      assert.equal(await page.textContent('#primary'), '重试本轮');
      await start('classic', 'easy', false, 'press');
      await finish(0);
      assert.equal((await save()).league.stage, 1);
      assert.equal(await page.locator('[data-goal]').count(), 3);
      await replay();
      await page.reload();
      await page.waitForSelector('#loading', { state: 'hidden' });
      await hit('#race');
      assert.match(await page.textContent('.cupStage.active'), /半决赛/);
      await start('relay', 'normal', false, 'press');
      await finish(0);
      assert.equal(await page.evaluate(() => court.match.stats[0].passes), 3);
      assert.equal((await save()).league.stage, 2);
      await start('rush', 'hard', false, 'press');
      await page.evaluate(() => court.horn());
      await page.waitForFunction(() => document.querySelector('#timer').textContent === '加时');
      await finish(0);
      const champion = await save();
      assert.deepEqual([champion.wins, champion.league.cups, champion.league.stage], [3, 1, 0]);
      assert.equal(champion.league.records['classic-easy'].played, 2);
      assert.equal(champion.league.records['rush-hard'].best, 1);
      await hit('#secondary');
      await hit('[data-format="versus"]');
      await hit('[data-mode="classic"]');
      await start('classic', 'normal', true, 'balance');
      await controls(page);
      await finish(1);
      const after = await save();
      assert.deepEqual(after.league.records, champion.league.records);
      assert.equal(after.wins, champion.wins);
      assert.equal(after.league.cups, champion.league.cups);
      await hit('#third');
      await page.waitForFunction(()=>document.getElementById('power').textContent.includes('冠军'));
      if(process.env.COURT_SHOTS)await page.screenshot({path:path.join(process.env.COURT_SHOTS,'champion.jpg'),quality:93});
      await hit('#settings');
      await hit('[data-seal=off]');
      await hit('#primary');
      await hit('#pause');
      await hit('#resetGame');
      await hit('#resetConfirm');
      const reset=await save();
      assert.equal(reset.league,undefined);
      assert.equal(reset.preferences.seal,'off');
      assert.equal(reset.wins,0);
    }
    assert.deepEqual(errors, []);
    console.log('PASS', phone ? 'multitouch, rotation, pause, timed result, replay and four-finger tabletop play' :
      'cup retry, save, resume, relay, golden star, replay isolation and two local players');
  } catch (error) {
    console.error(phone ? 'phone' : 'desktop', errors, await page.locator('body').innerText().catch(() => ''));
    throw error;
  } finally {
    await context.close();
  }
}

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-swiftshader'] });
  try {
    await test(browser, false);
    await test(browser, true);
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
