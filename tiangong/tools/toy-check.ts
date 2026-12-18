/** Invoked by python tools/package-toy.py --check. Everything is read from the finished ZIP. */
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { devices, type Page } from 'playwright';
import { testBrowser } from './browser';

const [url, bvid, manifest] = process.argv.slice(2);
const files: string[] = JSON.parse(manifest);
const sdk = 'https://s1.hdslb.com/bfs/seed/toy/app/sdk/toy-sdk.js';
const snapshots = '.cache/toy-check';
const origin = new URL(url).origin;
const browser = await testBrowser();
const errors: string[] = [];
const loaded = new Set<string>();
const report: Record<string, unknown> = { bvid: bvid || null };
await mkdir(snapshots, { recursive: true });
const shot = async (page: Page, name: string) => {
  await page.waitForTimeout(500);
  await page.screenshot({ path: snapshots + '/' + name + '.jpg', quality: 91, scale: 'css' });
};

// The SDK is deliberately stubbed on loopback. No real platform page or video is opened.
const fakeContainer = `
  window.toy = {
    isSupport:async () => true,
    getContainerState:async () => ({safeArea:{top:66,right:0,bottom:30,left:0}}),
    onContainerChange:callback => {
      window.resizeToy = callback;
      return () => { window.resizeToy = null; };
    },
    navigate:async request => { window.videoRequest = request; },
  };`;

async function launch(mobile: boolean, viewport = { width: 1280, height: 720 }) {
  const page = await browser.newPage(mobile ? { ...devices['Pixel 5'] } : { viewport });
  page.setDefaultTimeout(45000);
  page.on('pageerror', e => errors.push(e.message));
  page.on('response', res => {
    if (!res.ok()) errors.push(res.status() + ' ' + res.url());
    if (res.url().startsWith(origin)) loaded.add(new URL(res.url()).pathname.slice('/toy/game/'.length));
  });
  await page.route('**/*', async route => {
    const path = route.request().url();
    if (path === sdk) {
      await route.fulfill({ contentType: 'text/javascript', body: mobile ? fakeContainer : 'void 0;' });
    } else if (path.startsWith(origin + '/')) {
      await route.continue();
    } else {
      errors.push('Unexpected external request: ' + path);
      await route.abort();
    }
  });
  await page.goto(url);
  await page.waitForFunction('window.__ready');
  assert.equal(await page.locator('#toy-film').count(), bvid ? 1 : 0);
  if (bvid) {
    const film = page.locator('#toy-film');
    assert.equal(await film.getAttribute('data-bvid'), bvid);
    assert.equal(await film.getAttribute('href'), null);
  }
  return page;
}

async function preview() {
  const page = await launch(false, { width:375, height:732 });
  assert.equal(await page.evaluate('navigator.maxTouchPoints'), 0);
  await page.click('#boot-enter');
  await page.waitForSelector('#tg-stick-l');
  const boxes = await page.evaluate(() => {
    return {
      task: document.querySelector('#az-tab')!.getBoundingClientRect().y,
      map: document.querySelector('#tg-minimap')!.getBoundingClientRect().y,
      bottom: innerHeight - document.querySelector('.tg-height')!.getBoundingClientRect().bottom,
    };
  });
  assert.ok(boxes.task >= 88 && boxes.map >= 88 && boxes.bottom >= 80, JSON.stringify(boxes));
  await shot(page, 'preview-375');
  await page.click('#az-tab');
  await page.waitForSelector('#astrolabe[open]');
  await shot(page, 'preview-stars');
  await page.click('#astrolabe .az-close');
  await page.click('#tg-minimap');
  await page.click('#tg-fullmap .tg-panel-close');
  await page.click('#touch-settings');
  if (bvid) {
    await page.click('#toy-film-settings');
    assert.equal(await page.locator('#toy-video-help[open] strong').textContent(), bvid);
    await page.click('#toy-video-help button');
  }
  await page.locator('#tg-settings').getByRole('button', {name:/关\s*闭/}).click();
  const b = (await page.locator('#tg-stick-l').boundingBox())!;
  await page.mouse.move(b.x + b.width/2, b.y + b.height/2);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width/2, b.y + 8);
  await page.waitForFunction('window.__game.flight.stick.y < -.5');
  await page.mouse.up();
  await page.waitForFunction('window.__game.flight.stick.y === 0');
  report.preview = boxes;
  console.log('375x732 desktop preview, mouse joystick, map, settings, quest OK', boxes);
  await page.close();
}

// Check actual Web Audio output at the music and dialogue buses, including the audio unlock gesture.
async function meter(page: Page, bus: 'musicBus' | 'voiceBus') {
  return page.evaluate<number>(`(async () => {
    const sound = window.__game.engine.voice.audio;
    const analyser = sound.ctx.createAnalyser();
    const buffer = new Float32Array(2048);
    const source = sound.${bus};
    source.connect(analyser);
    try {
      for (let n = 0; n < 240; n++) {
        analyser.getFloatTimeDomainData(buffer);
        const peak = Math.max(...buffer);
        if (peak > .0001) return peak;
        await new Promise(resolve => setTimeout(resolve, 50));
      }
      throw Error('No signal on ${bus}');
    } finally { source.disconnect(analyser); }
  })()`);
}

async function desktop() {
  const page = await launch(false);
  await shot(page, 'desktop-opening');
  if (bvid) {
    await page.click('#toy-film');
    assert.equal(await page.locator('#toy-video-help[open] strong').textContent(), bvid);
    await page.click('#toy-video-help button');
    assert.equal(page.url(), url);
  }
  await page.click('#boot-enter');
  await page.waitForSelector('#az-tab');
  const peak = await meter(page, 'musicBus');
  for (const stem of ['base', 'grand', 'melody']) assert.ok(loaded.has('audio/bgm/layer_' + stem + '.mp3'));
  await shot(page, 'desktop-play');
  await page.keyboard.press('j');
  await page.waitForSelector('#astrolabe[open]');
  await page.click('#astrolabe .az-close');
  await page.keyboard.press('m');
  await page.waitForSelector('#tg-fullmap.open');
  await page.keyboard.press('Escape');
  await page.evaluate(`(() => {
    const {flight, cameraRig} = window.__game;
    flight.state.pos.set(302, 280.5, 98.5);
    flight.resetInterpolation();
    cameraRig.snapBehind(flight.state.pos, flight.state.yaw);
  })()`);
  await page.waitForSelector('#tg-prompt:not(:empty)');
  await page.keyboard.press('e');
  await page.waitForSelector('#tg-dialogue.open');
  const speech = await meter(page, 'voiceBus');
  await shot(page, 'dialogue');
  await page.waitForSelector('.tg-topic');
  await page.locator('.tg-topic').last().click();
  await page.waitForSelector('#tg-dialogue.open', { state: 'hidden' });
  assert.ok(loaded.has('audio/voice/taibai-jinxing.mp3'));
  for (const [id, place, model] of [['yudi', 'lingxiaodian', 'emperor'], ['change', 'guanghangong', 'moon-maiden']]) {
    await page.evaluate(`(async () => {
      const {streaming, flight, npcs, cameraRig} = window.__game;
      await streaming.visit('${place}');
      flight.state.pos.copy(npcs.get('${id}').group.position);
      flight.state.pos.z += 3;
      flight.state.vel.set(0, 0, 0);
      flight.groundY = -Infinity;
      flight.resetInterpolation();
      cameraRig.snapBehind(flight.state.pos, flight.state.yaw);
    })()`);
    await page.waitForFunction("window.__game.npcs.get('" + id + "').group.getObjectByName('" + model + "')?.visible");
    await shot(page, model);
  }
  const geometry = files.filter(x => x.endsWith('.data') || x.endsWith('.jpg'));
  for (const file of geometry) assert.ok(loaded.has(file), 'Missing texture/model ' + file);
  report.desktop = { peak, speech, geometry };
  console.log('Desktop, quest, dialogue, music and voice buses, models and textures OK', peak, speech);
  await page.close();
}

async function mobile() {
  const page = await launch(true);
  assert.equal(await page.evaluate("window.__game.store.get('tier')"), 'low');
  await shot(page, 'mobile-opening');
  if (bvid) {
    await page.tap('#toy-film');
    assert.deepEqual(await page.evaluate('window.videoRequest'), { type: 'video', id: bvid });
  }
  await page.tap('#boot-enter');
  await page.waitForSelector('#tg-stick-l');
  const peak = await meter(page, 'musicBus');
  await shot(page, 'mobile-play');
  assert.ok((await page.locator('#az-tab').boundingBox())!.y >= 88);
  assert.ok((await page.locator('#tg-minimap').boundingBox())!.y >= 88);
  await page.evaluate('window.resizeToy({ safeArea: { top:102, bottom:90 } })');
  assert.ok((await page.locator('#az-tab').boundingBox())!.y >= 102);
  await page.tap('#touch-settings');
  await page.waitForSelector('#tg-settings.open');
  assert.equal(await page.locator('#toy-film-settings').count(), bvid ? 1 : 0);
  await page.locator('#tg-settings').getByRole('button', {name:/关\s*闭/}).tap();
  await page.tap('#az-tab');
  await page.waitForSelector('#astrolabe[open]');
  await shot(page, 'mobile-stars');
  await page.tap('#astrolabe .az-close');
  await page.tap('#tg-minimap');
  await shot(page, 'mobile-map');
  await page.tap('#tg-fullmap .tg-panel-close');
  await page.setViewportSize({ width: 844, height: 390 });
  await page.evaluate('window.resizeToy({ safeArea: { top:48, bottom:21, left:42, right:42 } })');
  await shot(page, 'mobile-landscape');
  assert.ok((await page.locator('#az-tab').boundingBox())!.x >= 42);
  const [l, r] = await Promise.all(['l', 'r'].map(async (side, i) => {
    const b = (await page.locator('#tg-stick-' + side).boundingBox())!;
    return { x:b.x + b.width/2, y:b.y + b.height/2, id:i+1 };
  }));
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Input.dispatchTouchEvent', { type:'touchStart', touchPoints:[l, r] });
  l.y -= 35;
  r.x += 35;
  await cdp.send('Input.dispatchTouchEvent', { type:'touchMove', touchPoints:[l, r] });
  await page.waitForFunction('window.__game.flight.stick.y < -.5 && window.__game.flight.stickLook.x > .5');
  await cdp.send('Input.dispatchTouchEvent', { type:'touchEnd', touchPoints:[] });
  await page.waitForFunction('!window.__game.flight.stick.y && !window.__game.flight.stickLook.x');
  await page.tap('[data-key="Space"]');
  await page.waitForFunction('!window.__game.flight.keys.has("Space")');
  report.mobile = { peak, safeArea: true, multitouch: true };
  console.log('Mobile safe areas, music, menus and dual sticks OK', peak);
  await page.close();
}

async function decodeAudio() {
  const page = await browser.newPage();
  await page.route('**/index.html', route => route.fulfill({ contentType: 'text/html', body: '<title>Audio check</title>' }));
  await page.goto(url);
  const result = await page.evaluate(async names => {
    // Decode sequentially; the original game also slices speech using millisecond cues.
    const ctx = new OfflineAudioContext(2, 1, 24000);
    let lines = 0, tracks = 0;
    for (const file of names) {
      const data = await fetch(file);
      if (!data.ok) throw Error(file);
      const audio = await ctx.decodeAudioData(await data.arrayBuffer());
      const samples = audio.getChannelData(0);
      if (!samples.some(v => Math.abs(v) > 0.0001)) throw Error('Silent asset ' + file);
      if (file.includes('/voice/')) {
        const index = await (await fetch(file.replace('.mp3', '.json'))).json();
        for (const [offset, length] of Object.values(index) as [number, number][]) {
          if (offset + length > audio.duration * 1000 + 40) throw Error('Cue out of bounds ' + file);
          lines++;
        }
      } else {
        if (audio.numberOfChannels !== 2) throw Error('Stereo mix missing ' + file);
        tracks++;
      }
    }
    return { files:names.length, lines, tracks };
  }, files.filter(name => name.endsWith('.mp3')));
  assert.deepEqual(result, { files:68, lines:927, tracks:7 });
  report.audio = result;
  console.log('All audio decodes and all speech cue ranges OK', result);
  await page.close();
}

try {
  await preview();
  await mobile();
  await desktop();
  await decodeAudio();
  assert.deepEqual(errors, []);
  await writeFile(snapshots + '/report.json', JSON.stringify(report, null, 2));
} catch (error) {
  console.error(errors);
  for (const page of browser.contexts().flatMap(context => context.pages())) {
    await shot(page, 'failed').catch(() => {});
  }
  throw error;
} finally {
  await browser.close();
}

