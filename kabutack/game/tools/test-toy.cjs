// node tools/test-toy.cjs [unpacked bundle directory]
// Route the actual release files through a nested URL. No build step, server,
// saved Chrome profile, or live Bilibili session is needed.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const paths = [__dirname, path.resolve(__dirname, '../../../tiangong')];
const { chromium } = require(require.resolve('playwright', { paths }));
const root = path.resolve(process.argv[2] || path.join(__dirname, '../test-results/toy'));
const host = 'https://viewer.test/preview';
const base = 'https://bundle.test/bfs/toy/release/1234/';
const sdk = 'https://s1.hdslb.com/bfs/seed/toy/app/sdk/toy-sdk.js';
const bvid = 'BV1FdC9z2EEa';
const files = new Map();
for (const entry of fs.readdirSync(root, { recursive: true, withFileTypes: true })) {
  if (!entry.isFile()) continue;
  const file = path.join(entry.parentPath, entry.name);
  files.set(path.relative(root, file).split(path.sep).join('/'), file);
}
assert(files.has('index.html'), 'Pass the directory containing index.html');

function mockSDK(safeArea) {
  const listeners = new Set();
  window.mockToy = {
    listeners, calls: [],
    resize(value) {
      safeArea = value;
      for (const fn of listeners) fn({ safeArea });
    },
  };
  window.toy = {
    isSupport: async () => true,
    getContainerState: async () => ({ safeArea }),
    onContainerChange(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    navigate: async value => { mockToy.calls.push(value); },
  };
}

// Attach an analyser to the game's real output. Record successful decodes of
// the transformation tracks without providing synthetic audio or gestures.
function monitorAudio() {
  if (window === top) return;
  window.decoded = 0;
  window.AudioContext = class extends AudioContext {
    createDynamicsCompressor() {
      const out = super.createDynamicsCompressor();
      const meter = this.createAnalyser();
      const samples = new Float32Array(meter.fftSize);
      out.connect(meter);
      window.audioState = () => this.state;
      window.peak = () => {
        meter.getFloatTimeDomainData(samples);
        return Math.max(...samples.map(Math.abs));
      };
      return out;
    }
    async decodeAudioData(bytes) {
      const audio = await super.decodeAudioData(bytes);
      window.decoded++;
      return audio;
    }
  };
}

async function checkControls(frame, area, selectors) {
  const issues = await frame.evaluate(({ area, selectors }) => {
    const issues = [];
    for (const selector of selectors) {
      const nodes = document.querySelectorAll(selector);
      if (!nodes.length) issues.push('missing ' + selector);
      for (const node of nodes) {
        const r = node.getBoundingClientRect();
        const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        // getBoundingClientRect includes the skewed corners of the CTA pills.
        const edge = 3;
        if (!r.width || !r.height || r.left < area.left - edge || r.right > innerWidth - area.right + edge ||
            r.top < area.top - edge || r.bottom > innerHeight - area.bottom + edge || !node.contains(hit)) {
          issues.push([selector, node.textContent.trim(), r.toJSON(), hit?.id || hit?.className]);
        }
      }
    }
    return issues;
  }, { area, selectors });
  assert.deepEqual(issues, [], 'Unsafe or obscured controls: ' + JSON.stringify(issues));
}

async function moveSticks(page, frame) {
  const session = await page.context().newCDPSession(page);
  const sticks = frame.locator('.duoStick');
  assert.equal(await sticks.count(), 2);
  const points = await Promise.all([0, 1].map(async i => {
    const r = await sticks.nth(i).boundingBox();
    return { x: r.x + r.width / 2, y: r.y + r.height / 2, id: i + 1 };
  }));
  const touch = (type, touchPoints) => session.send('Input.dispatchTouchEvent', { type, touchPoints });
  try {
    await touch('touchStart', points);
    points[0].y -= 30;
    points[1].y += 30;
    await touch('touchMove', points);
    await frame.waitForFunction(() => [...document.querySelectorAll('.duoStick div')].every(el => el.style.transform));
    await touch('touchEnd', []);
    await frame.waitForFunction(() => [...document.querySelectorAll('.duoStick div')].every(el => !el.style.transform));
  } finally {
    await session.detach();
  }
}

async function test(browser, name, viewport, area) {
  const phone = name === 'phone';
  const preview = name === 'preview';
  // serviceWorkers: 'block' injects navigator.serviceWorker access, which
  // itself throws in Chrome's sandbox without allow-same-origin.
  const context = await browser.newContext({ viewport, isMobile: phone, hasTouch: phone });
  const page = await context.newPage();
  page.setDefaultTimeout(18000);
  const errors = [];
  const assets = new Set();
  const shots = process.env.TOY_SHOTS;
  const shot = suffix => shots && page.screenshot({ path: path.join(shots, name + '-' + suffix + '.jpg'), quality: 92 });
  page.on('pageerror', e => errors.push(e.stack));
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
  await page.addInitScript(monitorAudio);
  let sdkLoads = 0;
  await context.route('**/*', route => {
    const url = new URL(route.request().url());
    const headers = {
      'Access-Control-Allow-Origin': '*', 'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "worker-src 'none'",
    };
    if (url.href === host) return route.fulfill({
      contentType: 'text/html',
      body: '<meta name="viewport" content="width=device-width,initial-scale=1">' +
        '<style>html,body,iframe{width:100%;height:100%;margin:0;border:0;display:block;overflow:hidden}</style>' +
        '<iframe sandbox="allow-scripts' + (phone ? '' : ' allow-same-origin') + '" src="' + base + 'index.html"></iframe>',
    });
    if (url.href === sdk) {
      sdkLoads++;
      return route.fulfill({
        contentType: 'text/javascript', headers,
        body: preview ? '' : '(' + mockSDK + ')(' + JSON.stringify(area) + ')',
      });
    }
    const key = url.href.startsWith(base) && decodeURIComponent(url.pathname.slice(new URL(base).pathname.length));
    if (files.has(key)) {
      assets.add(key);
      return route.fulfill({ path: files.get(key), headers });
    }
    errors.push('Missing or out-of-bundle request: ' + url.href);
    return route.abort();
  });
  try {
    await page.goto(host);
    const frame = page.frames().find(f => f.url() === base + 'index.html');
    assert(frame, 'Missing embedded game');
    const hit = selector => phone ? frame.tap(selector) : frame.click(selector);
    const visible = selector => frame.waitForSelector(selector, { state: 'visible' });
    const audible = () => frame.waitForFunction(() => window.audioState?.() === 'running' && peak() > .002);
    const insets = value => frame.waitForFunction(expected =>
      Object.entries(expected).every(([key, n]) =>
        parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--toy-' + key)) === n), value);
    await frame.waitForSelector('#loading', { state: 'hidden' });
    await visible('#race');
    assert.equal(sdkLoads, 1, 'SDK must load exactly once');
    assert.equal(await frame.evaluate(() => {
      try { localStorage.getItem('test'); return false; } catch { return true; }
    }), phone, 'Unexpected sandbox storage policy');
    if (!preview) {
      await frame.waitForFunction(() => window.mockToy?.listeners.size === 1);
      await insets(area);
    }
    await shot('town');
    const town = ['#race', '#swapHero', '#storyBtn', '#puzzleBtn', '#super', '#pause'];
    await checkControls(frame, area, town);
    await hit('#swapHero');
    await frame.waitForFunction(() => document.querySelector('#name').textContent === '金龟次郎');
    await audible();
    await hit('#pause');
    await frame.waitForFunction(() => audioState() === 'suspended');
    await visible('#toy-video');
    await shot('pause');
    if (preview) {
      assert.equal(await frame.getAttribute('#toy-video', 'href'), 'https://www.bilibili.com/video/' + bvid + '/');
    } else {
      await hit('#toy-video');
      await frame.waitForFunction(() => mockToy.calls.length);
      assert.deepEqual(await frame.evaluate(() => mockToy.calls.map(({type, id}) => [type, id])), [['video', bvid]]);
    }
    await hit('#primary');
    await audible();
    if (!preview) {
      await hit('#sound');
      await frame.waitForFunction(() => document.querySelector('#speaker').getAttribute('href') === '#off' && peak() < .00001);
      if (!phone) assert.equal(await frame.evaluate(() => JSON.parse(localStorage.getItem('kabu-peace-v1')).mute), true);
      await hit('#sound');
      await audible();
      await hit('#super');
      await visible('#skip');
      await frame.waitForFunction(() => decoded >= 2);
      if (await frame.isVisible('#skip')) await hit('#skip');
      await hit('#storyBtn');
      await visible('#storyStart');
      await shot('story');
      await checkControls(frame, area, ['#storyStart', '#seriesBack']);
      await hit('#storyStart');
      await visible('#mission[data-episode="1"]');
      await frame.waitForFunction(() => Number(document.querySelector('#mission').dataset.time) > .3);
      await shot('episode');
      await checkControls(frame, area, ['#mission', '#stMenu']);
      await hit('#stMenu');
      await hit('#toMap');
      await hit('#seriesBack');
      await hit('#puzzleBtn');
      await visible('#opticName');
      await shot('puzzle');
      await checkControls(frame, area, ['#opticBack']);
      await hit('#opticBack');
      await hit('#race');
      await hit('[data-mode="rush"]');
      await hit('[data-tactic="press"]');
      await hit('#primary');
      await visible('#scoreboard');
      await shot('rush');
      const initial = await frame.textContent('#tacticName');
      if (phone) {
        await checkControls(frame, area, ['#stick', '#tactic', '#pause']);
        await hit('#tactic');
      } else await page.keyboard.press('r');
      await frame.waitForFunction(before => document.querySelector('#tacticName').textContent !== before, initial);
      await frame.waitForFunction(() => document.querySelector('#callout').hidden);
      await frame.evaluate(() => {
        Object.defineProperty(document, 'hidden', { configurable: true, value: true });
        document.dispatchEvent(new Event('visibilitychange'));
      });
      await visible('#dialog[data-panel=pause]');
      await frame.waitForFunction(() => audioState() === 'suspended');
      await frame.evaluate(() => {
        delete document.hidden;
        document.dispatchEvent(new Event('visibilitychange'));
      });
      await hit('#primary');
      await audible();
      await hit('#pause');
      await hit('#third');
      await visible('#race');
      if (phone) {
        const landscape = { top: 36, left: 44, right: 44, bottom: 21 };
        await page.setViewportSize({ width: 844, height: 390 });
        await frame.evaluate(value => mockToy.resize(value), landscape);
        await insets(landscape);
        await frame.waitForFunction(() => innerWidth === 844 && innerHeight === 390);
        await frame.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => done()))));
        await shot('landscape');
        await checkControls(frame, landscape, town);
        await hit('#race');
        await hit('[data-format=versus]');
        await hit('#primary');
        await visible('#twinPads');
        await shot('twins');
        await checkControls(frame, landscape, ['.duoStick', '.station button', '#pause']);
        await moveSticks(page, frame);
      }
      await frame.evaluate(() => dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true })));
      await frame.waitForFunction(() => mockToy.listeners.size === 0);
      await frame.evaluate(() => dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })));
      await frame.waitForFunction(() => mockToy.listeners.size === 1);
    }
    assert.deepEqual(errors, []);
    console.log(name, 'OK,', assets.size, 'local resources');
  } catch (error) {
    await shot('failure');
    console.error(name, error.message, errors);
    throw error;
  } finally {
    await context.close();
  }
}

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-swiftshader'] });
  try {
    const tests = [
      ['desktop', { width: 1280, height: 768 }, { top: 0, right: 0, bottom: 0, left: 0 }],
      ['phone', { width: 390, height: 844 }, { top: 98, right: 0, bottom: 84, left: 0 }],
      ['preview', { width: 375, height: 732 }, { top: 0, right: 0, bottom: 0, left: 0 }],
    ];
    for (const args of tests) await test(browser, ...args);
  } finally {
    await browser.close();
  }
})().catch(e => {
  console.error(e);
  process.exitCode = 1;
});
