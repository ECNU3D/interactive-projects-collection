import fs from 'node:fs';
import { chromium } from 'playwright';

/** 测试优先用 Playwright Chromium，未安装浏览器包的机器可沿用系统 Chrome。 */
export async function testBrowser() {
  const channel = process.env.TG_BROWSER || (fs.existsSync(chromium.executablePath()) ? undefined : 'chrome');
  return chromium.launch({
    channel, headless: true,
    args: [
      '--enable-unsafe-webgpu', '--ignore-gpu-blocklist', '--enable-gpu', '--autoplay-policy=no-user-gesture-required',
      ...(process.platform === 'darwin' ? ['--use-angle=metal'] : []),
    ],
  });
}
