// Full 2–3 minute introduction: framed gameplay, subtitles, narration, game SFX and three music beds.
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const REC = __dirname;
const VO1 = path.join(__dirname, '..', '配音/run-01/clone');
const VO2 = path.join(__dirname, '..', '配音/run-02/clone');
const CFG1 = path.join(__dirname, '..', '配音/tts-config.json');
const CFG2 = path.join(__dirname, '..', '配音/tts-config-完整版.json');
const OUT = process.argv[2] || path.join(REC, 'out2', 'intro-full.mp4');
const WORK = path.join(REC, 'out2');
fs.mkdirSync(WORK, { recursive: true });

const probe = (f) => +execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString().trim();
const TEXT = {};
for (const c of [CFG1, CFG2]) for (const j of JSON.parse(fs.readFileSync(c, 'utf8')).clone.jobs) TEXT[j.id] = j.text;
const voFile = (id) => path.join(id.startsWith('n') ? VO2 : VO1, id + '.wav');

// [shot, length or null for the whole clip, extra hold on the last frame, music section, [[line, offset], ...]]
const SHOTS = [
  ['t01', 11.5, 0, 'title', [['n01', 0.5]]],
  ['t02', 12.0, 0, 'title', [['n02', 0.4]]],
  ['t03', null, 0, 'title', [['n03', 0.3]]],
  ['t04', null, 0, 'battle', [['n04', 0.3]]],
  ['t05', 9.0, 0, 'battle', [['n05', 0.4]]],
  ['s02b', null, 0, 'battle', [['n06', 0.4], ['l02', 5.6], ['l03', 12.6]]],
  ['s04', null, 0, 'battle', [['l04', 0.3]]],
  ['s05', null, 0, 'battle', [['l05', 0.3]]],
  ['s07', null, 0, 'battle', [['l07', 0.2]]],
  ['s08', null, 0, 'battle', [['l08', 0.2]]],
  ['s06', null, 0, 'battle', [['l06', 0.3]]],
  ['t07', null, 0, 'battle', [['n07', 0.3]]],
  ['t08', null, 0, 'battle', [['n08', 0.3]]],
  ['t09', null, 0.5, 'battle', [['n09', 0.2]]],
  ['t10', null, 0, 'battle', [['n10', 0.2]]],
  ['s10', null, 0, 'battle', [['l10', 0.0]]],
  ['t11', null, 0.3, 'reward', [['n11', 0.3]]],
  ['t12', null, 0, 'reward', [['n12', 0.3]]],
  ['t13', null, 0.3, 'reward', [['n13', 0.3]]],
  ['t15', null, 1.6, 'reward', [['n15', 0.4]]],
].map(([id, len, hold, music, vo]) => ({ id, len, hold, music, vo }));

let t = 0;
for (const s of SHOTS) {
  s.file = path.join(REC, 'clips', s.id, s.id + '.mp4');
  const full = probe(s.file);
  s.clipLen = Math.min(s.len ?? full, full);
  s.dur = s.clipLen + s.hold;
  s.start = t;
  t += s.dur;
  const meta = JSON.parse(fs.readFileSync(path.join(REC, 'clips', s.id, 'meta.json'), 'utf8'));
  s.audioLag = meta.audioStart != null ? meta.audioStart - meta.frames[0].t : 0;
  for (const [id, at] of s.vo) {
    const end = at + probe(voFile(id));
    if (end > s.dur + 0.3) console.warn('narration runs past shot', s.id, id, end.toFixed(2), s.dur.toFixed(2));
  }
}
const TOTAL = t;

// Subtitles: split each line at its punctuation into cues of up to ~20 characters, timed by character share
// between the first and last moments of speech.
const speech = (f) => {
  const out = execFileSync('ffmpeg', ['-hide_banner', '-nostats', '-i', f, '-af', 'silencedetect=n=-40dB:d=0.2', '-f', 'null', 'NUL'], { stdio: ['ignore', 'pipe', 'pipe'] }).toString();
  const d = probe(f);
  const starts = [...out.matchAll(/silence_start: ([\d.]+)/g)].map((m) => +m[1]);
  const ends = [...out.matchAll(/silence_end: ([\d.]+)/g)].map((m) => +m[1]);
  const a = starts[0] === 0 && ends.length ? ends[0] : 0;
  const lastStart = starts.filter((x) => x > a + 0.5).pop();
  const b = lastStart && lastStart > d - 0.8 ? lastStart : d;
  return [a, b];
};
const ts = (x) => {
  const h = Math.floor(x / 3600), m = Math.floor((x % 3600) / 60), s = x % 60;
  return h + ':' + String(m).padStart(2, '0') + ':' + s.toFixed(2).padStart(5, '0');
};
const cues = [];
const voPlace = [];
for (const s of SHOTS)
  for (const [id, at] of s.vo) {
    const t0 = s.start + at, file = voFile(id);
    voPlace.push({ file, at: t0 });
    const [a, b] = speech(file);
    const clauses = TEXT[id].match(/[^，。！？；]+[，。！？；]?/g);
    const groups = [];
    for (const c of clauses) {
      const last = groups[groups.length - 1];
      if (last && (last + c).replace(/[，。！？；]/g, '').length <= 20 && !/[。！？]$/.test(last)) groups[groups.length - 1] = last + c;
      else groups.push(c);
    }
    const total = groups.reduce((n, g) => n + g.length, 0);
    let k = 0;
    for (const g of groups) {
      const ca = t0 + a + ((b - a) * k) / total;
      k += g.length;
      const cb = t0 + a + ((b - a) * k) / total;
      cues.push({ text: g.replace(/[，。；]$/, ''), a: ca - 0.1, b: cb + 0.15 });
    }
  }
cues.sort((x, y) => x.a - y.a);
cues.forEach((c, i) => cues[i + 1] && (c.b = Math.min(c.b, cues[i + 1].a - 0.03)));
let ass = `[Script Info]
ScriptType: v4.00+
PlayResX: 1920
PlayResY: 1080
WrapStyle: 2

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Sub,Microsoft YaHei,46,&H00F4FBFF,&H00FFFFFF,&H00301428,&H96000000,-1,0,0,0,100,100,1,0,1,3.2,1.2,2,80,80,34,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
`;
for (const c of cues) ass += `Dialogue: 0,${ts(c.a)},${ts(c.b)},Sub,,0,0,0,,${c.text}\n`;
fs.writeFileSync(path.join(WORK, 'subs.ass'), '\ufeff' + ass);

// Picture.
if (!process.env.AUDIO_ONLY) {
  const FG_W = 1680, FG_H = 945, FG_X = 120, FG_Y = 22;
  const vIn = SHOTS.flatMap((s) => ['-i', s.file]);
  const prep = SHOTS.map((s, i) => `[${i}:v]trim=end=${s.clipLen.toFixed(3)},setpts=PTS-STARTPTS,fps=30` + (s.hold ? `,tpad=stop_mode=clone:stop_duration=${s.hold}` : '') + `[v${i}]`);
  const assPath = path.join(WORK, 'subs.ass').replace(/\\/g, '/').replace(/:/g, '\\:');
  const vGraph = [
    ...prep,
    SHOTS.map((_, i) => `[v${i}]`).join('') + `concat=n=${SHOTS.length}:v=1:a=0,split[a][b]`,
    `[a]scale=480:270,gblur=sigma=10,scale=1920:1080,eq=brightness=-0.16:saturation=1.15[bg]`,
    `[b]scale=${FG_W}:${FG_H}:flags=lanczos[fg]`,
    `[bg][fg]overlay=${FG_X}:${FG_Y},drawbox=x=${FG_X - 3}:y=${FG_Y - 3}:w=${FG_W + 6}:h=${FG_H + 6}:color=0xE7C38A@0.85:t=3,` +
      `ass='${assPath}',fade=t=in:st=0:d=0.8,fade=t=out:st=${(TOTAL - 1.4).toFixed(2)}:d=1.4,format=yuv420p[v]`,
  ].join(';');
  execFileSync('ffmpeg', ['-v', 'error', '-y', ...vIn, '-filter_complex', vGraph, '-map', '[v]', '-c:v', 'libx264', '-crf', '17', '-preset', 'slow', '-r', '30', path.join(WORK, 'video.mp4')], { stdio: 'inherit' });
}

// Sound.
const aIn = [], parts = [];
let n = 0;
const add = (f) => (aIn.push('-i', f), n++);
const vo = voPlace.map((v) => {
  const i = add(v.file);
  parts.push(`[${i}:a]aresample=48000,aformat=channel_layouts=stereo,volume=1.6,adelay=${Math.round(v.at * 1000)}:all=1[vo${i}]`);
  return `[vo${i}]`;
});
parts.push(vo.join('') + `amix=inputs=${vo.length}:normalize=0,apad=whole_dur=${TOTAL.toFixed(3)},asplit[voice][key]`);
const fx = [];
for (const s of SHOTS) {
  const f = path.join(REC, 'clips', s.id, 'audio.webm');
  if (!fs.existsSync(f)) continue;
  const i = add(f);
  const lag = Math.max(0, s.audioLag), cut = Math.max(0, -s.audioLag);
  const end = Math.max(0.2, s.clipLen - lag);
  parts.push(
    `[${i}:a]aresample=48000,aformat=channel_layouts=stereo,atrim=start=${cut.toFixed(3)},asetpts=PTS-STARTPTS,atrim=end=${end.toFixed(3)},` +
      `afade=t=in:d=0.05,afade=t=out:st=${Math.max(0, end - 0.12).toFixed(2)}:d=0.12,volume=0.75,adelay=${Math.round((s.start + lag) * 1000)}:all=1[fx${i}]`,
  );
  fx.push(`[fx${i}]`);
}
// Music sections with one-second crossfades.
const sections = [];
for (const s of SHOTS) {
  const last = sections[sections.length - 1];
  if (last && last.name === s.music) last.end = s.start + s.dur;
  else sections.push({ name: s.music, start: s.start, end: s.start + s.dur });
}
const beds = { title: 'm_title', battle: 'm_battle', reward: 'm_reward' };
const bgm = sections.map((sec, k) => {
  const i = add(path.join(REC, 'clips', beds[sec.name], 'music.wav'));
  const a = Math.max(0, sec.start - (k ? 0.6 : 0)), b = Math.min(TOTAL, sec.end + (k < sections.length - 1 ? 0.6 : 0));
  const len = b - a;
  parts.push(
    `[${i}:a]aresample=48000,aformat=channel_layouts=stereo,atrim=start=1.5,asetpts=PTS-STARTPTS,atrim=end=${len.toFixed(3)},` +
      `afade=t=in:d=${k ? 1.2 : 0.8},afade=t=out:st=${(len - (k < sections.length - 1 ? 1.2 : 2.0)).toFixed(2)}:d=${k < sections.length - 1 ? 1.2 : 2.0},` +
      `volume=0.85,adelay=${Math.round(a * 1000)}:all=1[bgm${i}]`,
  );
  return `[bgm${i}]`;
});
parts.push(fx.join('') + bgm.join('') + `amix=inputs=${fx.length + bgm.length}:normalize=0[game]`);
parts.push(`[game][key]sidechaincompress=threshold=0.035:ratio=3.5:attack=30:release=500:makeup=1[ducked]`);
if (process.env.STEMS) parts.push(`[ducked]asplit[ducked][dk]`, `[voice]asplit[voice][vk]`);
parts.push(`[ducked][voice]amix=inputs=2:normalize=0,alimiter=limit=0.89,loudnorm=I=-16:TP=-1.5:LRA=11,atrim=end=${TOTAL.toFixed(3)}[mix]`);
const mix = path.join(WORK, 'mix.wav');
execFileSync('ffmpeg', ['-v', 'error', '-y', ...aIn, '-filter_complex', parts.join(';'), '-map', '[mix]', '-ar', '48000', mix,
  ...(process.env.STEMS ? ['-map', '[dk]', path.join(WORK, 'stem_game.wav'), '-map', '[vk]', path.join(WORK, 'stem_voice.wav')] : [])], { stdio: 'inherit' });

if (!process.env.AUDIO_ONLY) {
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', path.join(WORK, 'video.mp4'), '-i', mix, '-map', '0:v', '-map', '1:a', '-c:v', 'copy',
    '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart', '-shortest', OUT], { stdio: 'inherit' });
}
console.log(JSON.stringify({ total: +TOTAL.toFixed(2), sections: sections.map((s) => [s.name, +s.start.toFixed(1), +s.end.toFixed(1)]), cues: cues.length }));
