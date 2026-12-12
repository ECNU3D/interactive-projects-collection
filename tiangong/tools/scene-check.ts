/** 生产构建的真实浏览器冒烟检查，附未经裁剪的实机帧和连续飞行帧时间。 */
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { preview } from 'vite';
import { testBrowser } from './browser';
import { places } from '../content/places.json';
import type { Streaming } from '../src/world/Streaming';
import type { FlightController } from '../src/player/FlightController';
import type { CameraRig } from '../src/player/Camera';
import type { NpcManager } from '../src/npc/NpcManager';
import type { Group, WebGPURenderer } from 'three/webgpu';

declare global {
  interface Window {
    __game: {
      streaming: Streaming;
      npcs: NpcManager;
      cameraRig: CameraRig;
      flight: FlightController;
      avatar: Group;
      renderer: WebGPURenderer;
    };
  }
}

const gl = process.argv.includes('--webgl');
const dir = '.cache/' + (gl ? 'webgl' : 'webgpu');
await mkdir(dir, { recursive: true });
const server = await preview({ preview: { host: '127.0.0.1', port: 4287 } });
const browser = await testBrowser();
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 810 } });
  page.setDefaultTimeout(60000);
  const errors: string[] = [];
  page.on('pageerror', err => errors.push(err.message));
  page.on('console', msg => {
    if (msg.type() === 'error' || msg.text().includes('使用常规衣装')) errors.push(msg.text().slice(0, 260));
  });
  page.on('response', r => { if (r.status() >= 400) errors.push(r.url()); });

  async function shot(name: string, delay = 900) {
    await page.waitForTimeout(delay);
    const jpeg = await page.screenshot({ type: 'jpeg', path: dir + '/' + name + '.jpg', quality: 94 });
    // 过短的编码通常意味着只画出了 DOM，底层 WebGPU 帧已丢失。
    assert(jpeg.length > 70000, '疑似空白帧 ' + name);
  }

  async function move(x: number, y: number, z: number, yaw: number, pitch: number, first = false) {
    await page.evaluate(([x, y, z, yaw, pitch, first]) => {
      const { flight: f, cameraRig: c, streaming: s } = window.__game;
      f.state.pos.set(x, y, z);
      f.groundY = -Infinity;
      Object.assign(f.state, { yaw, pitch, grounded: false, mode: 'glide' });
      f.state.vel.set(0, 0, 0);
      f.resetInterpolation();
      c.mode = first ? 'first' : 'third';
      c.snapBehind(f.state.pos, yaw);
      s.update(f.state.pos);
    }, [x, y, z, yaw, pitch, Number(first)]);
  }

  async function profile(label: string, milliseconds = 2000) {
    const stats = await page.evaluate(async duration => {
      const g = window.__game;
      const frames: number[] = [];
      const start = g.flight.state.pos.clone();
      const t0 = await new Promise<number>(requestAnimationFrame);
      let last = t0;
      while (last - t0 < duration) {
        const t = await new Promise<number>(requestAnimationFrame);
        frames.push(t - last);
        last = t;
      }
      frames.sort((a,b) => a-b);
      const r = g.renderer.info.render;
      return { frames: frames.length, fps: +(1000 * frames.length / (last-t0)).toFixed(1),
        p95ms: +frames[Math.floor(frames.length*.95)].toFixed(1), maxMs: +frames.at(-1)!.toFixed(1),
        meters: Math.round(start.distanceTo(g.flight.state.pos)), draws: r.drawCalls, triangles: r.triangles };
    }, milliseconds);
    console.log(label, JSON.stringify(stats));
    return stats;
  }

  await page.goto(server.resolvedUrls!.local[0] + (gl ? '?webgl&quality=low' : '?quality=high'));
  await page.waitForFunction('window.__ready');
  console.log('ready', await page.evaluate('[window.__game.store.get("backend"), window.__game.store.get("tier"), Math.round(performance.now())]'));
  await shot('opening', 1500);
  await page.locator('#boot-enter').evaluate(e => (e as HTMLElement).click());
  await page.waitForFunction('window.__game.streaming.built.size === ' + places.length);
  await page.waitForTimeout(1500);
  const regions = await page.evaluate(() => [...window.__game.streaming.built].map(([id, region]) => [id, region.group.children.length]));
  assert.equal(regions.length, places.length);
  assert(regions.every(([, count]) => Number(count) > 0));
  assert(await page.evaluate(() => {
    const g = window.__game;
    return ['FaceSimian', 'SimianFur', 'HeroLids', 'HeroScarfL'].every(id => g.avatar.getObjectByName(id)) &&
      !!g.npcs.get('taibai-jinxing')?.group.getObjectByName('ExpressionSage') &&
      !!g.npcs.get('qiyi-hong')?.group.getObjectByName('ExpressionLady');
  }), '人物特写部件缺失');
  assert(!await page.evaluate(() => performance.getEntriesByType('resource').some(e => /emperor|moon-maiden/.test(e.name))));
  // 每位具名角色都应踩在地面或实际可达的台阶上。
  const unsupported = await page.evaluate(() => {
    const g = window.__game;
    const c = g.streaming['ctx'].collision;
    return g.npcs.npcs.filter(n => Math.abs(n.group.position.y - c.groundProbe(n.group.position, 0, false)) > .08)
      .map(n => n.def.id);
  });
  assert.deepEqual(unsupported, []);
  await shot('courtyard');
  await profile('齐天府');
  await page.keyboard.press('v');
  await shot('wukong');
  await page.mouse.wheel(0, -410);
  await shot('detail');
  await page.keyboard.press('v');
  await page.keyboard.press('m');
  await page.waitForFunction('window.__game.minimap.open');
  await page.keyboard.press('m');
  await move(-14, 281, 110, -.16, .05);
  await shot('peaches', 1900);
  await profile('蟠桃园');
  await move(-22, 204, 238, -.10, -.24);
  await page.waitForTimeout(1600);
  await page.keyboard.down('w');
  const flight = await profile('宫城飞行', 6300);
  await page.keyboard.up('w');
  assert(flight.meters > 40, '飞行未移动');
  await shot('flight', 300);
  for (const [id, pitch] of [['taibai-jinxing', .085], ['qiyi-hong', -.115]] as const) {
    const pos = await page.evaluate(name => window.__game.npcs.get(name)!.group.position.toArray(), id);
    await move(pos[0], pos[1] + .61, pos[2] + 1.25, 0, pitch, true);
    await shot(id, 1450);
  }
  for (const [id, file] of [['change', 'moon-maiden'], ['yudi', 'emperor']]) {
    const pos = await page.evaluate(name => window.__game.npcs.get(name)!.group.position.toArray(), id);
    await move(pos[0], pos[1] + .65, pos[2] + (id === 'yudi' ? 4 : 2.2), 0, -.095, true);
    await page.waitForFunction(name => window.__game.npcs.npcs.some(n => n.group.visible && n.group.getObjectByName(name)?.visible), file);
    await shot(file, 1700);
  }
  await move(310, 280.65, 95, 0, .093);
  await page.keyboard.press('Escape');
  for (const tier of ['low', 'mid', 'high']) {
    await page.getByLabel('画质').selectOption(tier);
    await page.getByLabel('光照预设').selectOption(tier === 'mid' ? 'moon' : tier === 'low' ? 'noon' : 'dawn');
    await page.locator('#tg-settings button').click();
    await shot('switch-' + tier, 1600);
    await page.keyboard.press('Escape');
  }
  assert.deepEqual(errors.slice(0, 8), []);
  console.log('通过', regions.length, '个区域与人物、全图、光照和画质切换检查');
} finally {
  await browser.close();
  await server.close();
}
