// Offline score checks in Chrome. Run from qingming_picture with playwright-core on NODE_PATH.
const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    const page = await browser.newPage({ hasTouch: true, isMobile: true });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text());
    });
    const files = new Set([
      'audio/narrations.json',
      'audio/bgm.mp3',
      'audio/welcome.mp3',
      'js/audio.js',
      'js/riverScore.js',
      'js/layout.js',
      'js/pois.js',
    ]);
    await page.route('**/*', (route) => {
      const file = new URL(route.request().url()).pathname.slice(1);
      if (!file)
        return route.fulfill({
          contentType: 'text/html',
          body:
            '<button>start</button>' +
            ['narration-box', 'narration-title', 'narration-text', 'narration-next', 'poi-plaque']
              .map((id) => '<p id="' + id + '"></p>')
              .join(''),
        });
      if (!files.has(file)) return route.abort();
      return route.fulfill({ path: file });
    });
    await page.goto('http://127.0.0.1/');
    const stats = await page.evaluate(async () => {
      const { RiverScore } = await import('./js/riverScore.js');
      const results = [];
      for (const mode of ['boat', 'race', 'boost']) {
        const race = mode !== 'boat',
          boosted = mode === 'boost';
        const count = race ? 8 : 6;
        const span = 30 / (race ? (boosted ? 122 : 104) : 78);
        const ctx = new OfflineAudioContext(2, Math.ceil(48000 * (16 * count * span + 1)), 48000);
        const t = performance.now();
        const score = new RiverScore(ctx, ctx.destination);
        const cost = performance.now() - t;
        score.pulse(boosted ? 0.85 : 0, boosted ? 5 : 0, boosted);
        for (let bar = 0; bar < 16; bar++)
          for (let i = 0; i < count; i++) score.strike(bar, i, (bar * count + i) * span, span, race);
        const rendered = await ctx.startRendering();
        const pcm = rendered.getChannelData(0),
          right = rendered.getChannelData(1);
        let peak = 0,
          sum = 0,
          diff = 0;
        for (let i = 0; i < pcm.length; i++) {
          peak = Math.max(peak, Math.abs(pcm[i]), Math.abs(right[i]));
          sum += pcm[i] ** 2 + right[i] ** 2;
          diff += Math.abs(pcm[i] - right[i]);
        }
        results.push({ mode, cost, peak, rms: Math.sqrt(sum / pcm.length / 2), diff: diff / pcm.length });
      }
      const { AudioSys } = await import('./js/audio.js');
      const app = (window.audio = new AudioSys());
      document.querySelector('button').onclick = () => app.begin(true);
      return results;
    });
    console.table(stats);
    for (const row of stats) {
      assert.ok(row.peak > 0.1 && row.peak < 0.8);
      assert.ok(row.rms > 0.012 && row.rms < 0.1);
      assert.ok(row.diff > 0.001);
    }
    await page.tap('button');
    await page.waitForFunction(
      () =>
        audio?.ctx?.state === 'running' && audio.bgm.currentTime > 0.1 && audio.current?.currentTime > 0.1,
      null,
      { timeout: 5000 },
    );
    const state = await page.evaluate(async () => {
      const a = audio;
      const out = {};
      a.setMusic(0);
      out.musicOff = a.bgm.muted && !a.current.muted;
      a.toggleMute();
      out.mute = a.current.muted && a.splashes.gain.value === 0;
      a.toggleMute();
      a.setMusic(1);
      out.level = localStorage.getItem('qingming.music.v1');
      let hidden = true;
      Object.defineProperty(document, 'hidden', { get: () => hidden });
      document.dispatchEvent(new Event('visibilitychange'));
      out.hidden = a.current.paused && a.bgm.paused;
      hidden = false;
      document.dispatchEvent(new Event('visibilitychange'));
      out.resumed = !a.current.paused && !a.bgm.paused;
      a.stopVoice();
      a.guide = false;
      a.update({ x: 410, z: 4 }, 0.05, { deck: true, bobPhase: 0 });
      out.boat = a.score.mode;
      a.disembark();
      out.disembarked = a.score.mode === null;
      a.raceStart();
      out.start = a.score.mode;
      for (const time of [0, 0.02, 0.45, 1, 1.99, 2.1]) a.racePulse(0, 0, false, time);
      out.countdown = a.score.voices.size;
      a.racePulse(0.1, 3, true, 3.1);
      out.race = a.score.mode;
      for (let i = 0; i < 50 && (a.score.beat <= 2 || a.bgm.volume); i++) {
        await new Promise((resolve) => setTimeout(resolve, 60));
      }
      out.clock = a.score.beat > 2 && a.bgm.volume === 0;
      a.racePause(true);
      await a.ctx.suspend();
      out.paused = a.ctx.state;
      a.racePause(false);
      await a.ctx.resume();
      out.continued = a.ctx.state;
      for (const kind of ['gold', 'jade', 'miss', 'boost']) a.raceNote(kind, 3);
      a.raceEnd('win');
      out.win = !a.racing && a.score.mode === null;
      a.leave();
      out.left = a.score.voices.size === 0 && a.bgm.paused;
      return out;
    });
    assert.deepEqual(state, {
      musicOff: true,
      mute: true,
      level: '1',
      hidden: true,
      resumed: true,
      boat: 'boat',
      disembarked: true,
      start: 'ready',
      countdown: 3,
      race: 'race',
      clock: true,
      paused: 'suspended',
      continued: 'running',
      win: true,
      left: true,
    });
    // A WebView with no Web Audio and no localStorage should still run the race.
    const fallback = await page.evaluate(async () => {
      const { AudioSys } = await import('./js/audio.js');
      window.AudioContext = window.webkitAudioContext = undefined;
      Object.defineProperty(window, 'localStorage', {
        get() {
          throw new DOMException('Opaque origin', 'SecurityError');
        },
      });
      const a = new AudioSys();
      a.begin(false);
      a.setMusic(1);
      a.raceStart();
      a.racePulse(0.5, 2, false);
      a.raceNote('gold', 2);
      a.raceEnd('finish');
      a.leave();
      return !a.ctx && a.musicLevel === 1 && a.bgm.paused;
    });
    assert.equal(fallback, true);
    assert.deepEqual(errors, []);
    console.log('Boat and race music, narration, volume, pause, visibility and release passed.');
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
