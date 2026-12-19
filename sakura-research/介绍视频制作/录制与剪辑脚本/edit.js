// Assemble the intro video: framed gameplay over a blurred backdrop, subtitles, narration, game SFX and music.
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const REC = __dirname;
const VO = path.join(__dirname, '..', '配音/run-01/clone');
const OUT = process.argv[2] || path.join(REC, 'out', 'intro.mp4');
const WORK = path.join(REC, 'out');
fs.mkdirSync(WORK, { recursive: true });

const probe = (f) =>
  +execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString().trim();

// Shots in order, with the narration lines that play over them (seconds after the shot starts).
// Subtitle cues split each line at its natural pause: [text, start, end] in seconds inside the line's audio.
const SHOTS = [
  { id: 's01', vo: [['l01', 0.5, [['这是《星之封印》的新版本', 0.35, 2.15], ['这次改了出牌方式，卡牌会在你松手的位置生效', 2.5, 6.16]]]] },
  {
    id: 's02',
    vo: [
      ['l02', 0.3, [['拖着卡牌经过战场时，地上会画出这张牌的范围', 0.5, 4.3], ['还会标出能打到几个敌人', 4.5, 6.32]]],
      ['l03', 6.9, [['火牌拖到敌人扎堆的地方松手，就在那里爆炸', 0.35, 3.85], ['塔在范围里也会一起受伤，余火还会再烧三秒', 4.0, 7.6]]],
    ],
  },
  { id: 's04', vo: [['l04', 0.3, [['冰牌只冻住落点周围的敌人', 0.7, 2.9], ['范围外的敌人照常往前走', 3.05, 5.12]]]] },
  { id: 's05', vo: [['l05', 0.3, [['剑牌的剑气从落点出发，一直斩到敌方的塔', 0.7, 4.5], ['路上最先碰到的两个敌人会受伤', 4.75, 7.04]]]] },
  { id: 's06', vo: [['l06', 0.3, [['坚守援军也能拖到指定位置部署，最远到这条虚线', 0.3, 4.4], ['打掉这一路的前塔，就能部署得更靠前', 4.6, 7.6]]]] },
  { id: 's07', vo: [['l07', 0.2, [['流沙和毒雾会在地上停留几秒', 0.5, 3.1], ['敌人走进去就会减速、掉血', 3.2, 5.68]]]] },
  { id: 's08', vo: [['l08', 0.2, [['风雪以落点为中心，上下两路一起覆盖', 0.1, 3.84]]]] },
  { id: 's09', vo: [['l09', 0.2, [['用键盘的话，先按数字键选牌', 0.45, 3.2], ['再用鼠标点战场，就能在那个位置施放', 3.3, 6.4]]]] },
  { id: 's10', vo: [['l10', 0.0, [['星能攒满以后按空格', 0.5, 2.4], ['封印解除会同时攻击两路', 2.5, 4.72]]]] },
];

// Timeline.
let t = 0;
for (const s of SHOTS) {
  s.file = path.join(REC, 'clips', s.id, s.id + '.mp4');
  s.dur = probe(s.file);
  s.start = t;
  t += s.dur;
  const meta = JSON.parse(fs.readFileSync(path.join(REC, 'clips', s.id, 'meta.json'), 'utf8'));
  // The recorder started a moment before or after the first video frame; keep sound on the picture.
  s.audioLag = meta.audioStart != null ? meta.audioStart - meta.frames[0].t : 0;
}
const TOTAL = t;

// Subtitles (ASS, rendered by libass).
const ts = (x) => {
  const h = Math.floor(x / 3600), m = Math.floor((x % 3600) / 60), s = x % 60;
  return h + ':' + String(m).padStart(2, '0') + ':' + s.toFixed(2).padStart(5, '0');
};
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
const voPlace = [];
const cues = [];
for (const s of SHOTS)
  for (const [id, at, list] of s.vo) {
    const t0 = s.start + at;
    voPlace.push({ file: path.join(VO, id + '.wav'), at: t0 });
    for (const [text, a, b] of list) cues.push({ text, a: t0 + a - 0.08, b: t0 + b + 0.12 });
  }
// Overlapping cues make libass stack the later one higher for its whole duration, so keep them apart.
cues.sort((x, y) => x.a - y.a);
cues.forEach((c, i) => cues[i + 1] && (c.b = Math.min(c.b, cues[i + 1].a - 0.03)));
for (const c of cues) ass += `Dialogue: 0,${ts(c.a)},${ts(c.b)},Sub,,0,0,0,,${c.text}\n`;
fs.writeFileSync(path.join(WORK, 'subs.ass'), '\ufeff' + ass);

// 1. Picture: join the shots, frame them over a blurred copy, add a thin gold edge, subtitles and fades.
const FG_W = 1680, FG_H = 945, FG_X = 120, FG_Y = 22;
const vIn = SHOTS.flatMap((s) => ['-i', s.file]);
const vJoin = SHOTS.map((_, i) => `[${i}:v]`).join('') + `concat=n=${SHOTS.length}:v=1:a=0,fps=30,split[a][b]`;
const assPath = path.join(WORK, 'subs.ass').replace(/\\/g, '/').replace(/:/g, '\\:');
const vGraph = [
  vJoin,
  `[a]scale=480:270,gblur=sigma=10,scale=1920:1080,eq=brightness=-0.16:saturation=1.15[bg]`,
  `[b]scale=${FG_W}:${FG_H}:flags=lanczos[fg]`,
  `[bg][fg]overlay=${FG_X}:${FG_Y},drawbox=x=${FG_X - 3}:y=${FG_Y - 3}:w=${FG_W + 6}:h=${FG_H + 6}:color=0xE7C38A@0.85:t=3,` +
    `ass='${assPath}',fade=t=in:st=0:d=0.6,fade=t=out:st=${(TOTAL - 1.1).toFixed(2)}:d=1.1,format=yuv420p[v]`,
].join(';');
const videoOnly = path.join(WORK, 'video.mp4');
process.env.AUDIO_ONLY || execFileSync('ffmpeg', ['-v', 'error', '-y', ...vIn, '-filter_complex', vGraph, '-map', '[v]',
  '-c:v', 'libx264', '-crf', '17', '-preset', 'slow', '-r', '30', videoOnly], { stdio: 'inherit' });

// 2. Sound: narration, per-shot game sound effects, title music then the battle music bed (ducked under the voice).
const aIn = [];
const parts = [];
let n = 0;
const add = (file, extra = []) => (aIn.push(...extra, '-i', file), n++);
// Narration.
const voLabels = voPlace.map((v) => {
  const i = add(v.file);
  parts.push(`[${i}:a]aresample=48000,aformat=channel_layouts=stereo,volume=1.6,adelay=${Math.round(v.at * 1000)}:all=1[vo${i}]`);
  return `[vo${i}]`;
});
parts.push(voLabels.join('') + `amix=inputs=${voLabels.length}:normalize=0,apad=whole_dur=${TOTAL.toFixed(3)},asplit[voice][key]`);
// Game sound effects recorded with each battle shot (the title shot carries the menu music instead).
const sfxLabels = [];
for (const s of SHOTS) {
  const f = path.join(REC, 'clips', s.id, 'audio.webm');
  if (!fs.existsSync(f)) continue;
  const i = add(f);
  const lag = Math.max(0, s.audioLag), cut = Math.max(0, -s.audioLag);
  const gain = s.id === 's01' ? 0.9 : 0.75;
  const tail = s.id === 's01' ? `,afade=t=out:st=${(s.dur - 0.7).toFixed(2)}:d=0.7` : `,afade=t=out:st=${(s.dur - 0.12).toFixed(2)}:d=0.12`;
  parts.push(
    `[${i}:a]aresample=48000,aformat=channel_layouts=stereo,atrim=start=${cut.toFixed(3)},asetpts=PTS-STARTPTS,` +
      `atrim=end=${(s.dur - lag).toFixed(3)},afade=t=in:d=0.05${tail},volume=${gain},adelay=${Math.round((s.start + lag) * 1000)}:all=1[fx${i}]`,
  );
  sfxLabels.push(`[fx${i}]`);
}
// Battle music from the end of the title shot to the end.
{
  const i = add(path.join(REC, 'clips', 'music', 'music.wav'));
  const from = SHOTS[1].start - 0.5;
  parts.push(
    `[${i}:a]aresample=48000,aformat=channel_layouts=stereo,atrim=start=2,asetpts=PTS-STARTPTS,atrim=end=${(TOTAL - from).toFixed(3)},` +
      `afade=t=in:d=0.8,afade=t=out:st=${(TOTAL - from - 1.6).toFixed(2)}:d=1.6,volume=0.85,adelay=${Math.round(from * 1000)}:all=1,apad=whole_dur=${TOTAL.toFixed(3)}[bgm]`,
  );
}
parts.push(sfxLabels.join('') + `[bgm]amix=inputs=${sfxLabels.length + 1}:normalize=0[game]`);
parts.push(`[game][key]sidechaincompress=threshold=0.035:ratio=3.5:attack=30:release=500:makeup=1[ducked]`);
if (process.env.STEMS) parts.push(`[ducked]asplit[ducked][dk]`, `[voice]asplit[voice][vk]`);
parts.push(`[ducked][voice]amix=inputs=2:normalize=0,alimiter=limit=0.89,loudnorm=I=-16:TP=-1.5:LRA=11,atrim=end=${TOTAL.toFixed(3)}[mix]`);
const mixFile = path.join(WORK, 'mix.wav');
execFileSync('ffmpeg', ['-v', 'error', '-y', ...aIn, '-filter_complex', parts.join(';'), '-map', '[mix]', '-ar', '48000', mixFile,
  ...(process.env.STEMS ? ['-map', '[dk]', path.join(WORK, 'stem_game.wav'), '-map', '[vk]', path.join(WORK, 'stem_voice.wav')] : [])], {
  stdio: 'inherit',
});

// 3. Mux.
if (process.env.AUDIO_ONLY) process.exit(0);
fs.mkdirSync(path.dirname(OUT), { recursive: true });
execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', videoOnly, '-i', mixFile, '-map', '0:v', '-map', '1:a', '-c:v', 'copy',
  '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart', '-shortest', OUT], { stdio: 'inherit' });
console.log(JSON.stringify({ out: OUT, total: +TOTAL.toFixed(2), shots: SHOTS.map((s) => [s.id, +s.start.toFixed(2), +s.dur.toFixed(2), +s.audioLag.toFixed(3)]) }));
