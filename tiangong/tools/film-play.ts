/**
 * 实录七曜寻踪。先生成 dist，运行 npx tsx tools/film-play.ts。
 * 复录选段可传 --only sun,chart。触屏横版单独执行 --only mobile。
 * 每次均从新存档出发，未录制的谜题也按正常流程解开。
 * 浏览器逐帧推进游戏时钟。CDP 捕获包含 DOM 的原始画面，再通过管道送入 ffmpeg。
 */
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdir, writeFile } from 'node:fs/promises';
import { parseArgs } from 'node:util';
import { devices } from 'playwright';
import { preview } from 'vite';
import { testBrowser } from './browser';
import { ALL, notes, elements, SAVE, stars, recipe, tune, type Progress } from '../src/adventure/Stars';

const { values: args } = parseArgs({ options: {
  only: { type: 'string' }, probe: { type: 'boolean' },
} });
const clips = ['sun', 'chart', 'mirror', 'music', 'rings', 'fire', 'final', 'reward', 'lore'];
const selected = args.only?.split(',') ?? clips;
const mobile = args.only === 'mobile';
for (const id of selected) assert(mobile || clips.includes(id), '无此选段 ' + id);
const fps = 30;
const cache = '.cache/film-play';
const out = 'build/film/play';
await mkdir(cache, { recursive: true });
await mkdir(out, { recursive: true });
const server = await preview({ preview: { host: '127.0.0.1', port: 9837 } });
const browser = await testBrowser();
const view = { width: 1280, height: 720 };
const page = await browser.newPage({ ...(mobile ? devices['Pixel 5 landscape'] : {}), viewport: view, deviceScaleFactor: 1.5 });
const cdp = await page.context().newCDPSession(page);
const errors: string[] = [];
page.on('pageerror', err => errors.push(err.message));
page.on('console', m => { if (m.type() === 'error') errors.push(m.text().slice(0, 400)); });
const start = Date.now();
const log = (text: string) => console.log(((Date.now() - start) / 1000).toFixed(1), text);
const progress = () => page.evaluate(k => JSON.parse(localStorage.getItem(k)!) as Progress, SAVE);
const shown = (sel: string) => page.evaluate(s => !!document.querySelector(s), sel);
const advance = async (ms: number) => {
  await page.clock.fastForward(ms);
  // DOM 动画有独立的合成线程时钟。让面板入场和音符亮起与游戏内的时钟同步。
  await page.evaluate(() => {
    const win = window as Window & { filmTimes?: WeakMap<Animation, number> };
    const times = win.filmTimes ??= new WeakMap();
    const now = performance.now();
    for (const animation of document.getAnimations()) {
      if (!times.has(animation)) {
        animation.pause();
        times.set(animation, now);
      }
      animation.currentTime = now - times.get(animation)!;
    }
  });
};
const point = async (selector: string) => {
  const box = await page.locator(selector).boundingBox({ timeout: 3000 });
  assert(box, '控件不可见 ' + selector);
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
};
const click = async (selector: string) => {
  const { x, y } = await point(selector);
  await page.mouse.click(x, y);
};
const act = (name: string) => click('[data-do="' + name + '"]');
const forward = () => page.keyboard.down('w');
const release = () => page.keyboard.up('w');
const interact = () => page.keyboard.press('e');
const space = () => page.keyboard.down('Space');
const lift = () => page.keyboard.up('Space');

type Action = { at: number; label: string; run: () => Promise<void> };
const cue = (at: number, label: string, run: Action['run']): Action => ({ at, label, run });
const tap = (at: number, label: string, selector: string) => [
  cue(at - .133, '', async () => { const pt = await point(selector); await page.mouse.move(pt.x, pt.y); }),
  cue(at, label, () => click(selector)),
];
const btn = (at: number, label: string, action: string) => tap(at, label, '[data-do="' + action + '"]');
function encode(name: string) {
  // 保留显卡给 WebGPU。整条视频使用同一套高清 BT.709 色彩标记。
  return spawn('ffmpeg', [
    '-hide_banner', '-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', String(fps),
    '-vcodec', 'mjpeg', '-i', 'pipe:0', '-an',
    '-vf', 'scale=in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709',
    '-c:v', 'libx264', '-preset', 'fast', '-threads', '4', '-crf', '14', '-pix_fmt', 'yuv420p',
    '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
    '-movflags', '+faststart', out + '/' + name + '.mp4',
  ], { stdio: ['pipe', 'ignore', 'inherit'] });
}

async function film(name: string, duration: number, actions: Action[], speed = 1) {
  const recording = selected.includes(name);
  const encoder = recording && !args.probe ? encode(name) : null;
  const done = encoder ? once(encoder, 'close') : null;
  const total = Math.round(duration * fps);
  const events: { frame: number; seconds: number; label: string }[] = [];
  const mark = (frame: number, label: string) => {
    events.push({ frame, seconds: +(frame / fps).toFixed(3), label });
    if (recording) console.log(name, (frame / fps).toFixed(3), label);
  };
  log((recording ? '录制 ' : '通过 ') + name);
  let lastLine = '';
  let prevGate = 0;
  let lastNote = -1;
  try {
    for (let frame = 0; frame < total; frame++) {
      for (const action of actions) if (Math.round(action.at * fps) === frame) {
        await action.run();
        if (action.label) mark(frame, action.label);
      }
      const dt = 1000 * speed / fps;
      await advance(Math.round((frame + 1) * dt) - Math.round(frame * dt));
      if (name === 'rings') {
        const gate = await page.evaluate(() => document.querySelector('.az-prize') ? 4 :
          Number(document.querySelector('#az-tab em')?.textContent?.split('/')[0]));
        if (gate !== prevGate) {
          mark(frame, '穿过云环 ' + gate);
          prevGate = gate;
        }
      }
      if (name === 'lore') {
        const line = await page.evaluate(() => document.querySelector('#tg-dlg-speaker')!.textContent
          + ' · ' + document.querySelector('#tg-dlg-text')!.textContent);
        if (line !== lastLine) {
          mark(frame, line);
          lastLine = line;
        }
      }
      if (name === 'music') {
        const note = await page.evaluate(() => Array.from(document.querySelectorAll('.az-keys button'))
          .findIndex(b => b.classList.contains('struck')));
        if (note >= 0 && note !== lastNote && frame / fps < 4.2) mark(frame, '示范 · ' + notes[note]);
        lastNote = note;
      }
      if (!recording) continue;
      const sample = frame === 0 || frame % 30 === 12 || frame === total - 1;
      if (!encoder && !sample) continue;
      const { data } = await cdp.send('Page.captureScreenshot', {
        format: 'jpeg', quality: 97, fromSurface: true, optimizeForSpeed: true,
        clip: { x: 0, y: 0, ...view, scale: 1.5 },
      });
      const bytes = Buffer.from(data, 'base64');
      assert(bytes.length > 28000, '疑似黑帧 ' + name + ' ' + frame);
      if (sample) await writeFile(cache + '/' + name + '-' + frame + '.jpg', bytes);
      if (encoder && !encoder.stdin.write(bytes)) await once(encoder.stdin, 'drain');
    }
    assert.deepEqual(errors.slice(0, 5), []);
    if (recording) await writeFile(cache + '/' + name + '.json', JSON.stringify({ name, duration: total / fps, fps, events }, null, 2));
  } finally {
    if (encoder && done) {
      encoder.stdin.end();
      const [status] = await done;
      assert.equal(status, 0, name + ' 编码异常');
    }
  }
  log(name + ' 完成');
}

async function travel(action = 'next') {
  await act(action);
  for (let i = 0; i < 22 && await shown('#astrolabe[open]'); i++) await advance(100);
  assert(!await shown('#astrolabe[open]'), '未能抵达');
  await advance(100);
}

async function approach(site: number) {
  await forward();
  for (let i = 0; i < 45; i++) {
    await advance(65);
    if (await page.evaluate(label => document.querySelector('#tg-prompt')?.textContent?.includes(label), stars[site].action)) {
      await release();
      await advance(145);
      return;
    }
  }
  throw new Error('未抵达 ' + stars[site].place);
}

async function checkPrize(site: number) {
  assert(await shown('.az-prize'), '待解谜 ' + stars[site].place);
  assert.equal((await progress()).found, (1 << (site + 1)) - 1, stars[site].place);
  await advance(400);
}

try {
  await page.clock.install({ time: new Date() });
  const base = server.resolvedUrls!.local[0] + '?autoenter=1&quality=high';
  const onlyLore = selected.length === 1 && selected[0] === 'lore';
  const fairy = '&pos=-20,280.85,102.55&yaw=0';
  const gate = '&pos=0,0.65,681&pitch=.048&yaw=0';
  await page.goto(base + (mobile ? gate : onlyLore ? fairy : ''));
  await page.waitForFunction('window.__ready && !document.body.classList.contains("loading") && !window.__game.streaming.isBuilding',
    null, { timeout: 60000 });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(800);
  await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now() + 300)));
  const info = await page.evaluate(() => [window.__game.renderer.domElement.width, window.__game.renderer.domElement.height]);
  assert.deepEqual(info, [1920, 1080]);
  log('进入天宫');
  if (mobile) await touchFlight();
  else if (!onlyLore) await collectStars();
  if (selected.includes('lore')) {
    if (!onlyLore) {
      await page.goto(base + fairy);
      for (let i = 0; i < 240; i++) {
        await advance(120);
        if (await shown('#tg-prompt:not(:empty)')) break;
        await page.waitForTimeout(40);
      }
    }
    await advance(200);
    assert((await page.locator('#tg-prompt').textContent())?.includes('红衣仙女'));
    await interact();
    for (let i = 0; i < 120 && !await shown('.tg-topic'); i++) {
      await advance(100);
      await page.waitForTimeout(18);
    }
    assert.equal(await page.locator('.tg-topic').first().innerText(), '奉旨摘桃');
    await advance(300);
    await film('lore', 8.4, [
      ...tap(.73, '向红衣仙女打听奉旨摘桃', '#tg-topics .tg-topic:first-child'),
    ]);
    assert(await shown('.quote-mark'), '未显示原文');
  }
} catch (error) {
  console.error(await page.evaluate(() => document.body.innerText.slice(-550)), errors.slice(0,5));
  throw error;
} finally {
  await browser.close();
  await server.close();
}

async function touchFlight() {
  const tab = await point('#az-tab');
  await page.touchscreen.tap(tab.x, tab.y);
  await advance(400);
  const tracking = await point('[data-do="track"]');
  await page.touchscreen.tap(tracking.x, tracking.y);
  await advance(200);
  const pad = { ...await point('#tg-stick-l'), id: 1 };
  const push = { ...pad, y: pad.y - 50 };
  const up = { ...await point('.tg-height[data-key="Space"]'), id: 2 };
  const touch = async (type: 'touchStart' | 'touchMove' | 'touchEnd', ...touchPoints: typeof pad[]) => {
    await cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
  };
  await film('mobile', 6, [
    cue(.13, '按住左摇杆', () => touch('touchStart', pad)),
    ...Array.from({ length: 10 }, (_, i) => cue(.167 + i / fps, i ? '' : '前推移动',
      () => touch('touchMove', { ...pad, y: pad.y - 5 * (i + 1) }))),
    cue(1.65, '按升腾云', () => touch('touchStart', push, up)),
    cue(2.27, '松开升键', () => touch('touchEnd', up)),
    cue(5.67, '松开左摇杆', () => touch('touchEnd')),
  ], .85);
  const pos = await page.evaluate(() => window.__game.flight.state.pos.toArray());
  log('触屏飞行终点 ' + JSON.stringify(pos));
  assert(pos[1] > 5 && pos[2] < 635, '触屏移动或腾云失败');
}


async function collectStars() {
  await film('sun', 6.4, [
    cue(.2, '上前', forward), cue(1.7, '停步', release), cue(2.43, '拾取日曜', interact),
    ...btn(4.95, '查看星图', 'book'),
  ], .54);
  assert.equal((await progress()).found, 1);
  await film('chart', 6.7, [
    ...tap(.65, '选中金曜', '[data-star="4"]'), ...tap(1.75, '选中月曜', '[data-star="3"]'),
    ...tap(2.9, '选中木曜', '[data-star="1"]'), ...btn(4.13, '驾云前往蟠桃园', 'go'),
    cue(5.1, '走近桃树', forward), cue(6.3, '停步', release),
  ]);
  await interact();
  await checkPrize(1);
  await travel();
  await approach(2);
  await interact();
  await checkPrize(2);
  await travel();
  await approach(3);
  await film('mirror', 8.7, [
    cue(.33, '转动月镜', interact),
    ...[1,2,5,4,3,3,6,6,6,8].flatMap((n, i) =>
      tap([1.36,2.06,2.8,3.53,4.21,4.69,5.4,5.83,6.26,7.07][i],
          '月镜 ' + (n + 1), '[data-tile="' + n + '"]')),
  ]);
  await checkPrize(3);
  await travel();
  await approach(4);
  await film('music', 8.65, [
    cue(.2, '听钟解音', interact),
    ...tune.flatMap((n, i) => tap(4.45 + .57 * i, '敲击 · ' + notes[n], '[data-note="' + n + '"]')),
  ]);
  await checkPrize(4);
  await travel();
  await approach(5);
  await interact();
  await advance(420);
  await travel('start');
  await film('rings', 7.4, [
    cue(.2, '出发', forward), cue(7, '收云', release),
  ], .82);
  await checkPrize(5);
  await travel();
  await approach(6);
  await film('fire', 6.1, [
    cue(.27, '打开五行炉印', interact),
    ...recipe.flatMap((n, i) => tap(1.22 + .84 * i, '入炉 · ' + elements[n], '[data-element="' + n + '"]')),
  ]);
  await checkPrize(6);
  await film('final', 8.3, [
    ...btn(.43, '开启终局星阵', 'final'),
    ...[0,2,3,5].flatMap((n, i) => tap(1.58 + 1.08 * i,
      '点亮 · ' + stars[n].name + '曜', '[data-star="' + n + '"]')),
    ...btn(7.03, '佩轮出游', 'wear'),
  ]);
  assert.equal((await progress()).sky, ALL);
  assert((await progress()).wearing);
  await page.keyboard.press('j');
  await advance(400);
  await click('[data-star="1"]');
  await travel('go');
  await film('reward', 7.1, [
    cue(.15, '带星轮走动', forward), cue(1.28, '腾云', space),
    cue(3.12, '掠过桃林', lift), cue(6.62, '减速', release),
  ], .84);
}
