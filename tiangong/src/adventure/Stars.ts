/** 七曜寻踪是独立的支线。坐标是各台面上玩家足底的位置，来路由南向北。 */
export const stars = [
  {
    name: '日',
    place: '齐天府',
    region: 'qitian-fu',
    color: '#ffcb70',
    title: '朝阳映莲',
    action: '拾取日曜',
    point: [310, 280.05, 87],
    approach: 8,
    clue: '看院心的青玉莲花。第一缕晨光，正停在花心上。',
    verse: '一缕金光落在掌心，化作一张残缺的星图。另六点星光，散落在云海各处。',
  },
  {
    name: '木',
    place: '蟠桃园',
    region: 'pantaoyuan',
    color: '#95e5ae',
    title: '桃枝藏春',
    action: '拾取木曜',
    point: [68, 280.25, 108],
    approach: 13,
    clue: '循桃林东边的小径北上，找一朵悬在落花上的青色星芒。',
    verse: '桃枝上花与果同在。这一粒细小的青光，仿佛也记得上一回花开。',
  },
  {
    name: '水',
    place: '瑶池',
    region: 'yaochi',
    color: '#79dfea',
    title: '莲池照影',
    action: '拾取水曜',
    point: [-262, 280.05, -40],
    approach: 14,
    clue: '沿东池的白玉石岸走，水曜藏在池南的荷影里。',
    verse: '席间还没有宾客，东池却先亮起了一盏灯。伸手一捞，涟漪便收进了星图。',
  },
  {
    name: '月',
    place: '广寒宫',
    region: 'guanghangong',
    color: '#c9d9ff',
    title: '引月入镜',
    action: '转动月镜',
    point: [-765, 430.05, -325],
    approach: 14,
    clue: '桂树旁有一面碎成九片的月镜。转动镜片，将月光送到另一端。',
    verse: '月光从碎镜间汇成一线，照见桂影下的一双长耳。捣药声恰好停了一拍。',
  },
  {
    name: '金',
    place: '朝圣楼',
    region: 'chaoshenglou',
    color: '#f0db93',
    title: '钟鼓和鸣',
    action: '听钟解音',
    point: [0, 140.05, 174],
    approach: 14,
    clue: '金钟与天鼓之间还留着一段乐声。记住回音，再将它奏出来。',
    verse: '钟声落定，廊下玉佩一齐作响。金曜随着最后一声清音回到了星图。',
  },
  {
    name: '土',
    place: '南天门',
    region: 'nantianmen',
    color: '#f6ad76',
    title: '穿云过阙',
    action: '挑战云环',
    point: [0, 0.05, 660],
    approach: 14,
    clue: '门前悬着四道云环。驾云穿过中门，沿途依次收下每一圈星光。',
    verse: '回望南天门，云海在身后合拢。一颗琥珀色的星子，正安稳地躺在足下。',
  },
  {
    name: '火',
    place: '兜率宫',
    region: 'doushuaigong',
    color: '#ff9377',
    title: '五行炉印',
    action: '解开炉印',
    point: [460, 560.05, 292],
    approach: 13,
    clue: '在八卦炉南边寻一枚朱红的炉印。循丹诀，把相生的五行依次送入炉中。',
    verse: '炉火忽然转青，随后熄作一颗红星。老君的葫芦还好端端地搁在原处。',
  },
] as const;

export const MOON = 3,
  MUSIC = 4,
  RINGS = 5,
  FIRE = 6;
export const course = [
  [0, 8, 645],
  [0, 10, 620],
  [2, 11, 590],
  [-4, 15, 558],
] as const;
export const notes = ['钟', '鼓', '磬'];
export const elements = ['金', '木', '水', '火', '土'];
export const recipe = [2, 1, 3, 4, 0];
export const tune = [0, 2, 1, 1, 2, 0];

// 端口顺序为北、东、南、西。每格一根直管或弯管，旋转九十度后重新追踪光路。
export const mirrorStart = [1, 0, 1, 3, 0, 2, 1, 1, 0];
const mirrorShape = [5, 5, 3, 3, 5, 3, 3, 5, 5];
export function ports(i: number, rotation: number) {
  const bit = mirrorShape[i];
  return ((bit << rotation) | (bit >> (4 - rotation))) & 15;
}
export function trace(angles: number[]) {
  const lit: number[] = [];
  let i = 0,
    entry = 3;
  while (!lit.includes(i)) {
    const mask = ports(i, angles[i]);
    if (!(mask & (1 << entry))) break;
    lit.push(i);
    const exit = Math.log2(mask ^ (1 << entry));
    if (exit === 1 && i === 8) return { lit, won: true };
    if ((exit === 3 && i % 3 === 0) || (exit === 1 && i % 3 === 2)) break;
    i += [-3, 1, 3, -1][exit];
    if (i < 0 || i >= 9) break;
    entry = (exit + 2) % 4;
  }
  return { lit, won: false };
}

export const ALL = (1 << stars.length) - 1;
export function flip(mask: number, i: number) {
  return mask ^ (1 << i) ^ (1 << ((i + 1) % 7)) ^ (1 << ((i + 6) % 7));
}
export const initialSky = [0, 2, 3, 5].reduce(flip, ALL);
/** 只有 128 种选择。按当前盘面找下一步，不强制玩家重置。 */
export function skyHint(mask: number) {
  for (let moves = 1; moves <= ALL; moves++) {
    let test = mask;
    for (let i = 0; i < 7; i++) if (moves & (1 << i)) test = flip(test, i);
    if (test === ALL) return Math.log2(moves & -moves);
  }
  return -1;
}

export const SAVE = 'tiangong.starlight.v1';
export function fresh() {
  return {
    found: 0,
    target: 0,
    sky: initialSky,
    mirror: [...mirrorStart],
    best: 0,
    wearing: true,
    guided: true,
  };
}
export type Progress = ReturnType<typeof fresh>;
export const has = (p: Progress, i: number) => !!(p.found & (1 << i));
export const complete = (p: Progress) => p.found === ALL && p.sky === ALL;
export function decode(raw: string | null): Progress {
  const p = fresh();
  try {
    const v = JSON.parse(raw || 'null');
    const bits = (n: number) => Number.isInteger(n) && n >= 0 && n <= ALL;
    if (!v || !bits(v.found)) return p;
    p.found = v.found;
    if (p.found === ALL && bits(v.sky)) p.sky = v.sky;
    if (Number.isInteger(v.target) && stars[v.target] && !has(p, v.target)) p.target = v.target;
    else
      p.target = Math.max(
        0,
        stars.findIndex((_, i) => !has(p, i)),
      );
    if (
      Array.isArray(v.mirror) &&
      v.mirror.length === 9 &&
      v.mirror.every((a: number) => Number.isInteger(a) && a >= 0 && a < 4)
    )
      p.mirror = v.mirror;
    if (Number.isFinite(v.best) && v.best > 0) p.best = v.best;
    p.wearing = v.wearing !== false;
    p.guided = v.guided !== false;
  } catch {
    /* 损坏的存档不影响漫游 */
  }
  return p;
}
