/**
 * 定机位人物回归。默认打开已有 dist 的临时预览，不构建、不改游戏文件。
 *   npx tsx tools/check-portrait.ts --before
 *   npx tsx tools/check-portrait.ts --port 5173 --out .cache/face-after
 *   npx tsx tools/check-portrait.ts --port 5173 --only hero,front,side
 * --before 从 .cache/face-before/figures.glb 加载已保存的基准模型。
 * --webgl 强制 WebGL2，--ui 保留取景操作栏。手机为触屏模拟。
 */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { devices, type Browser } from 'playwright';
import { preview } from 'vite';
import type { Mesh, MeshStandardMaterial } from 'three/webgpu';
import type { GameState, Store } from '../src/core/Store';
import { testBrowser } from './browser';

type Sun = GameState['settings']['sunPreset'];
type Game = Window['__game'] & {
  store: Store<GameState>;
  portrait: { active: boolean; angle: number; height: number; distance: number };
};
type Shot = {
  name: string; angle: number; height: number; distance: number;
  sun: Sun; viewport: { width: number; height: number }; mobile?: boolean;
};

const frame = { width: 900, height: 680 };
const shots: Shot[] = [
  { name: 'hero', angle: -.37, height: 1.546, distance: 1.015, sun: 'dawn', viewport: { width: 1440, height: 810 } },
  { name: 'front', angle: 0, height: 1.591, distance: .77, sun: 'dawn', viewport: frame },
  { name: 'three-quarter', angle: -.66, height: 1.58, distance: .77, sun: 'dawn', viewport: frame },
  { name: 'side', angle: -1.55, height: 1.583, distance: .79, sun: 'dawn', viewport: frame },
  { name: 'rear', angle: 2.58, height: 1.538, distance: .97, sun: 'dawn', viewport: frame },
  { name: 'noon', angle: -.37, height: 1.546, distance: 1.015, sun: 'noon', viewport: frame },
  { name: 'moon', angle: -.37, height: 1.546, distance: 1.015, sun: 'moon', viewport: frame },
  { name: 'smile', angle: -.32, height: 1.585, distance: .81, sun: 'dawn', viewport: frame },
  { name: 'blink', angle: -.12, height: 1.599, distance: .7, sun: 'dawn', viewport: frame },
  { name: 'mobile', angle: -.37, height: 1.555, distance: 1.21, sun: 'dawn', mobile: true, viewport: { width: 390, height: 700 } },
];

const { values: args } = parseArgs({ options: {
  port: { type: 'string' }, out: { type: 'string' }, only: { type: 'string' },
  before: { type: 'boolean' }, webgl: { type: 'boolean' }, ui: { type: 'boolean' },
} });
const before = '.cache/face-before';
const dir = args.out ?? (args.before ? before : '.cache/face-after');
const selection = args.only?.split(',') ?? shots.map(s => s.name);
for (const id of selection) assert(shots.some(s => s.name === id), '未知机位 ' + id);
if (args.port !== undefined) assert(/^\d+$/.test(args.port) && +args.port > 0 && +args.port < 65536, '无效端口');
const reference = args.before ? await readFile(join(before, 'figures.glb')) : undefined;
await mkdir(dir, { recursive: true });

async function capture(browser: Browser, base: string, mobile: boolean) {
  const list = shots.filter(s => !!s.mobile === mobile && selection.includes(s.name));
  if (!list.length) return [];
  const url = new URL(base);
  url.search = '?autoenter=1&portrait=1&quality=' + (mobile ? 'low' : 'high') + (args.webgl ? '&webgl=1' : '');
  const page = await browser.newPage({
    ...(mobile ? devices['Pixel 5'] : {}), viewport: list[0].viewport,
  });
  page.setDefaultTimeout(60000);
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text().slice(0, 320)); });
  page.on('response', reply => { if (reply.status() >= 400) errors.push(reply.status() + ' ' + reply.url()); });
  if (reference) {
    await page.route('**/models/figures.glb*', route =>
      route.fulfill({ body: reference, contentType: 'model/gltf-binary' }));
  }

  const [model] = await Promise.all([page.waitForResponse('**/models/figures.glb*'), page.goto(url.href)]);
  const sha256 = createHash('sha256').update(await model.body()).digest('hex');
  await page.waitForFunction(() => (window.__game as Game)?.portrait?.active &&
    getComputedStyle(document.getElementById('boot')!).opacity === '0');
  if (!args.ui) await page.addStyleTag({ content: 'body.portrait #lens { visibility: hidden }' });

  // 限定人物动画取样时刻。浏览器的 rAF 仍正常运行，渲染、材质和景深均走游戏路径。
  await page.evaluate('performance.now = () => 0');
  const result = [];
  for (const shot of list) {
    await page.setViewportSize(shot.viewport);
    await page.evaluate(({ angle, distance, height, sun }) => {
      const { portrait, store } = window.__game as Game;
      Object.assign(portrait, { angle, distance, height });
      store.set('settings', { ...store.get('settings'), sunPreset: sun });
    }, shot);

    // 使用固定时间测试待机时的单侧提唇，避免改写形态键。
    if (shot.name === 'smile') await page.evaluate('performance.now = () => 1450');
    // 用动画自身的眨眼周期取一次闭眼帧，不直接改形态键。
    if (shot.name === 'blink') {
      await page.evaluate(async () => {
        const eyes = (window.__game as Game).avatar.getObjectByName('HeroLids')!
          .getObjectByProperty('isMesh', true) as Mesh;
        let sample = 120000;
        performance.now = () => sample;
        for (let i = 0; i < 240; ++i) {
          await new Promise(requestAnimationFrame);
          if ((eyes.morphTargetInfluences?.[0] ?? 0) > .98) return;
          sample += 25;
        }
        throw new Error('未检测到完整眨眼');
      });
    }

    // 等待尺寸和光照生效，避免截到加载过渡。
    const state = await page.evaluate(async () => {
      for (let i = 0; i < 10; i++) await new Promise(requestAnimationFrame);
      const { avatar, store, renderer } = window.__game as Game;
      const lids = avatar.getObjectByName('HeroLids')?.getObjectByProperty('isMesh', true) as Mesh | undefined;
      let grin: number | undefined;
      let textureSize = 0;
      avatar.getObjectByName('FaceSimian')?.traverse(node => {
        const mesh = node as Mesh;
        if (!mesh.isMesh || Array.isArray(mesh.material) || mesh.material.name !== 'WukongSkin') return;
        grin = mesh.morphTargetInfluences?.[0];
        const skin = (mesh.material as MeshStandardMaterial).map?.image as { width: number } | undefined;
        textureSize = skin?.width ?? 0;
      });
      return {
        grin, textureSize,
        backend: store.get('backend'), tier: store.get('tier'), preset: store.get('settings').sunPreset,
        blink: lids?.morphTargetInfluences?.[0], detail: avatar.getObjectByName('FaceSimian')?.visible,
        triangles: renderer.info.render.triangles,
      };
    });
    assert(state.detail && state.triangles > 0, '高精度人物缺失 ' + shot.name);
    if (!reference) {
      assert.equal(state.textureSize, 1254, '缺少皮肤贴图');
      if (shot.name === 'smile') assert((state.grin ?? 0) > .4, '未观察到提唇');
    }
    assert.equal(state.preset, shot.sun);
    assert.equal(state.tier, mobile ? 'low' : 'high');
    if (shot.name === 'blink') assert((state.blink ?? 0) > .98);
    else assert.equal(state.blink, 0, '闭眼或缺少眼睑 ' + shot.name);
    const file = join(dir, shot.name + '.jpg');
    const bytes = await page.screenshot({ path: file, type: 'jpeg', scale: 'css', quality: 96 });
    assert(bytes.length > 12000, '疑似空白截图 ' + file);
    assert.deepEqual(errors, []);
    console.log(file, state.backend, state.tier, sha256.slice(0, 12));
    result.push({ ...shot, ...state, sha256 });
  }
  await page.close();
  return result;
}

const server = args.port ? null : await preview({ preview: { host: '127.0.0.1', port: 4290 } });
try {
  const base = server ? server.resolvedUrls!.local[0] : 'http://127.0.0.1:' + args.port;
  const browser = await testBrowser();
  try {
    const records = [...await capture(browser, base, false), ...await capture(browser, base, true)];
    assert.equal(new Set(records.map(r => r.sha256)).size, 1, '截图过程中人物模型发生变化');
    await writeFile(join(dir, 'shots.json'), JSON.stringify(records, null, 2) + '\n');
  } finally {
    await browser.close();
  }
} finally {
  await server?.close();
}

