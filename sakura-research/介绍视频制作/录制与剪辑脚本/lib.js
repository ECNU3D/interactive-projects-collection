// Scripted recording of the game page: CDP screencast frames + the game's own WebAudio output.
const puppeteer = require('../fmt/node_modules/puppeteer-core');
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const ROOT = path.join(__dirname);
const W = 1920, H = 1080;

// Runs in the page before any game code: mirror everything sent to the speakers into a recordable stream,
// and draw a soft ring where the mouse is so viewers can follow the pointer.
const PRELOAD = () => {
  const connect = AudioNode.prototype.connect;
  const rec = (window.__rec = { dest: null, mr: null, chunks: [] });
  AudioNode.prototype.connect = function (target, ...rest) {
    const out = connect.call(this, target, ...rest);
    if (target instanceof AudioDestinationNode) {
      if (!rec.dest) rec.dest = this.context.createMediaStreamDestination();
      connect.call(this, rec.dest);
    }
    return out;
  };
  addEventListener('DOMContentLoaded', () => {
    const c = document.createElement('div');
    c.id = '__cur';
    c.style.cssText =
      'position:fixed;left:0;top:0;width:30px;height:30px;margin:-15px 0 0 -15px;border-radius:50%;pointer-events:none;z-index:99999;' +
      'border:2.5px solid #fffbe8;box-shadow:0 0 0 2px #00000055,0 0 14px #ffe7a6,inset 0 0 8px #ffe7a6aa;transition:transform .12s;opacity:0';
    document.body.appendChild(c);
    const move = (e) => { c.style.left = e.clientX + 'px'; c.style.top = e.clientY + 'px'; c.style.opacity = 1; };
    addEventListener('pointermove', move, true);
    addEventListener('pointerdown', (e) => { move(e); c.style.transform = 'scale(.72)'; }, true);
    addEventListener('pointerup', () => { c.style.transform = ''; }, true);
    window.__hideCursor = (h) => (c.style.visibility = h ? 'hidden' : 'visible');
  });
};

async function launch() {
  const browser = await puppeteer.launch({
    executablePath: CHROME,
    headless: true,
    userDataDir: path.join(ROOT, 'profile'),
    defaultViewport: { width: W, height: H, deviceScaleFactor: 1 },
    args: [
      '--autoplay-policy=no-user-gesture-required',
      '--disable-background-timer-throttling',
      '--disable-renderer-backgrounding',
      '--disable-backgrounding-occluded-windows',
      '--hide-scrollbars',
      '--ignore-gpu-blocklist',
      '--enable-gpu-rasterization',
      '--use-angle=d3d11',
      '--window-size=' + W + ',' + H,
    ],
  });
  const page = await browser.newPage();
  await page.evaluateOnNewDocument(PRELOAD);
  const cdp = await page.createCDPSession();
  return { browser, page, cdp };
}

// Record one clip. `action` runs while frames and audio are captured.
async function clip(ctx, name, action, { tail = 0 } = {}) {
  const { page, cdp } = ctx;
  const dir = path.join(ROOT, 'clips', name);
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(path.join(dir, 'f'), { recursive: true });
  const frames = [];
  let n = 0;
  const onFrame = async (e) => {
    const file = String(n++).padStart(5, '0') + '.jpg';
    fs.writeFileSync(path.join(dir, 'f', file), Buffer.from(e.data, 'base64'));
    frames.push({ file, t: e.metadata.timestamp });
    cdp.send('Page.screencastFrameAck', { sessionId: e.sessionId }).catch(() => {});
  };
  cdp.on('Page.screencastFrame', onFrame);
  const audioStart = await page.evaluate(() => {
    const r = window.__rec;
    if (!r.dest) return null;
    r.chunks = [];
    r.mr = new MediaRecorder(r.dest.stream, { mimeType: 'audio/webm;codecs=opus', audioBitsPerSecond: 256000 });
    r.mr.ondataavailable = (e) => e.data.size && r.chunks.push(e.data);
    r.mr.start(200);
    return Date.now() / 1000;
  });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 94, maxWidth: W, maxHeight: H, everyNthFrame: 1 });
  const wallStart = Date.now() / 1000;
  await action();
  if (tail) await sleep(tail * 1000);
  await cdp.send('Page.stopScreencast');
  const wallEnd = Date.now() / 1000;
  cdp.off('Page.screencastFrame', onFrame);
  const audio = await page.evaluate(
    () =>
      new Promise((res) => {
        const r = window.__rec;
        if (!r.mr) return res(null);
        r.mr.onstop = async () => {
          const b = new Blob(r.chunks, { type: 'audio/webm' });
          const buf = new Uint8Array(await b.arrayBuffer());
          let s = '';
          for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000));
          res(btoa(s));
        };
        r.mr.stop();
      }),
  );
  if (audio) fs.writeFileSync(path.join(dir, 'audio.webm'), Buffer.from(audio, 'base64'));
  fs.writeFileSync(path.join(dir, 'meta.json'), JSON.stringify({ frames, audioStart, wallStart, wallEnd }, null, 1));
  return { dir, frames: frames.length, seconds: wallEnd - wallStart };
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

// Smooth mouse path through points [[x, y, ms], ...], starting from the current position.
async function glide(page, from, pts) {
  let [x0, y0] = from;
  for (const [x, y, ms] of pts) {
    // Driven by the clock so a slow move event does not stretch the gesture.
    const start = Date.now();
    for (;;) {
      const u = Math.min(1, (Date.now() - start) / ms),
        k = ease(u);
      await page.mouse.move(x0 + (x - x0) * k, y0 + (y - y0) * k);
      if (u >= 1) break;
      await sleep(12);
    }
    [x0, y0] = [x, y];
  }
  return [x0, y0];
}

// Encode a recorded clip to a constant 30 fps H.264 file using the real frame timestamps.
function encode(dir, out, { from = 0, to = Infinity } = {}) {
  dir = path.resolve(dir);
  out = path.resolve(out);
  const meta = JSON.parse(fs.readFileSync(path.join(dir, 'meta.json'), 'utf8'));
  const f = meta.frames;
  const t0 = f[0].t;
  let list = '';
  for (let i = 0; i < f.length; i++) {
    const a = f[i].t - t0, b = (f[i + 1]?.t ?? meta.wallEnd) - t0;
    if (b <= from || a >= to) continue;
    const d = Math.min(b, to) - Math.max(a, from);
    list += "file '" + path.join(dir, 'f', f[i].file).replace(/\\/g, '/') + "'\nduration " + d.toFixed(4) + '\n';
  }
  const last = f[f.length - 1];
  list += "file '" + path.join(dir, 'f', last.file).replace(/\\/g, '/') + "'\n";
  fs.writeFileSync(path.join(dir, 'list.txt'), list);
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', path.join(dir, 'list.txt'),
    '-vf', 'fps=30,format=yuv420p', '-c:v', 'libx264', '-crf', '15', '-preset', 'medium', out]);
  return out;
}

module.exports = { launch, clip, glide, sleep, encode, W, H, ROOT };
