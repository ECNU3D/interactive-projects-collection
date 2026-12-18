// The water, lanterns and camera follow this simulation. A run is just a hull
// and a tape of rudder / boost inputs, so a replay never depends on render FPS.
export const HZ = 60,
  START = 58,
  FINISH = -75,
  PROW = 2.35;
export const boats = [
  {
    name: '揽月',
    trait: '宽舷',
    hint: '收灯范围大，适合初掌舵',
    radius: 1.95,
    rudder: 4.55,
    speed: 3.55,
    duration: 3,
    bull: 30,
  },
  {
    name: '飞燕',
    trait: '灵舵',
    hint: '转向快，正中灯心多得 30 分',
    radius: 1.42,
    rudder: 6,
    speed: 3.65,
    duration: 3,
    bull: 60,
  },
  {
    name: '逐浪',
    trait: '长风',
    hint: '船速快，冲刺多持续 1 秒',
    radius: 1.28,
    rudder: 4.85,
    speed: 3.9,
    duration: 4,
    bull: 30,
  },
];
export const lanes = [410, 412.5, 415, 417.5, 420];
export const today = () => new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10);
export const seconds = (run) => (run.tick / HZ).toFixed(2);
export const ahead = (a, b) => a.score - b.score || b.tick - a.tick;

// Each row has two non-overlapping windows. The daily course also gives one
// lantern in each reach a higher stake, known in advance to both skippers.
export function course(day) {
  const fixed = [
    [2, 0],
    [0, 3],
    [3, 1],
    [4, 0],
    [1, 3],
    [0, 2],
    [3, 1],
    [4, 2],
    [1, 4],
    [2, 0],
  ];
  let seed = Number(day.replace(/-/g, ''));
  const rand = (n) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return Math.floor((seed / 4294967296) * n);
  };
  const silk = day ? [1 + rand(3), 4 + rand(3), 7 + rand(3)] : [];
  let last;
  return fixed.map(([a, b], i) => {
    if (day) {
      a = i ? (last + 1 + rand(4)) % 5 : 2;
      last = a;
      const others = [0, 1, 2, 3, 4].filter((j) => Math.abs(j - a) >= 2);
      b = others[rand(others.length)];
    }
    return { gold: lanes[a], jade: lanes[b], z: 44 - i * 12.5, silk: silk.includes(i) };
  });
}

export function skipper(hull) {
  return {
    hull,
    x: 415,
    z: START,
    vx: 0,
    tick: 0,
    wind: 1,
    boost: 0,
    streak: 0,
    combo: 0,
    core: 0,
    gold: 0,
    jade: 0,
    doubled: 0,
    bonus: 0,
    score: 0,
    gates: [],
    tape: '',
    finished: false,
  };
}

export function step(s, route, turn, sprint) {
  if (s.finished) return;
  const boat = boats[s.hull];
  const fire = sprint && s.wind && !s.boost;
  if (fire) {
    s.wind--;
    s.boost = boat.duration * HZ;
  }
  s.tape += String(turn + 1 + (fire ? 3 : 0));
  s.tick++;
  const drag = turn ? 7.5 : 11;
  const target = turn * boat.rudder;
  const dv = (target - s.vx) * (1 - Math.exp(-drag / HZ));
  s.vx += dv;
  s.x = Math.max(409, Math.min(421, s.x + target / HZ - dv / drag));
  if (s.x === 409 || s.x === 421) s.vx = 0;
  s.z -= (boat.speed * (s.boost ? 1.6 : 1)) / HZ;
  const gate = route[s.gates.length];
  if (gate && s.z - PROW <= gate.z) {
    const kind = ['gold', 'jade'].find((k) => Math.abs(gate[k] - s.x) <= boat.radius) || 'miss';
    const core = kind !== 'miss' && Math.abs(gate[kind] - s.x) <= 0.58;
    const doubled = kind === 'gold' && !!s.boost;
    const silk = kind === 'gold' && gate.silk;
    let points = 0;
    if (kind === 'miss') s.streak = 0;
    else {
      points =
        (kind === 'jade' ? 50 : (silk ? 180 : 100) * (doubled ? 2 : 1)) +
        Math.min(s.streak, 4) * 10 +
        (core ? boat.bull : 0);
      s[kind]++;
      if (kind === 'jade') s.wind = Math.min(2, s.wind + 1);
      if (core) s.core++;
      if (doubled) s.doubled++;
      s.combo = Math.max(s.combo, ++s.streak);
      s.score += points;
    }
    s.gates.push({ kind, points, core, doubled, silk });
  }
  if (s.boost) s.boost--;
  if (s.z <= FINISH) {
    s.finished = true;
    s.bonus = Math.round((40 - s.tick / HZ) * 20);
    s.score += s.bonus;
  }
}

// Opponents use the very same inputs as the player. Plan and record one
// complete run before the start so that a faster player still gets a verdict.
export function opponent(route, hard) {
  const s = skipper(hard ? 2 : 0);
  const offsets = hard
    ? [0, 0.9, -0.75, 0, 1, 0, -0.8, 0, 0.9, 0]
    : [0, 1.1, -1, -2.6, 0, 1.4, -2.4, 0, 1, 0];
  while (!s.finished) {
    const i = s.gates.length;
    const gate = route[i];
    const choice = hard && gate && !gate.silk && !s.wind && !s.boost && i < 9 ? 'jade' : 'gold';
    const x = gate ? gate[choice] + offsets[i] : 415;
    const diff = x - s.x - s.vx / 11;
    const burst = hard && choice === 'gold' && gate && s.z - PROW - gate.z < 6;
    step(s, route, Math.abs(diff) < 0.08 ? 0 : Math.sign(diff), burst);
  }
  return s;
}

export function playFrame(s, route, tape) {
  const input = Number(tape[s.tick]);
  step(s, route, (input % 3) - 1, input >= 3);
}
export function replay(record, route) {
  if (
    !record ||
    !Number.isInteger(record.hull) ||
    !boats[record.hull] ||
    typeof record.tape !== 'string' ||
    !/^[0-5]{1,2400}$/.test(record.tape)
  )
    return null;
  const s = skipper(record.hull);
  while (!s.finished && s.tick < record.tape.length) playFrame(s, route, record.tape);
  return s.finished && s.tick === record.tape.length ? s : null;
}

const key = 'qingming.regatta.v1';
export class RaceBook {
  constructor() {
    this.data = {};
    this.temporary = false;
    try {
      const saved = JSON.parse(localStorage.getItem(key));
      if (saved) this.data = { daily: saved.daily, classic: saved.classic };
    } catch {
      this.temporary = true;
    }
  }
  best(day) {
    const entry = this.data[day ? 'daily' : 'classic'];
    return entry?.day === day ? replay(entry, course(day)) : null;
  }
  record(day, run) {
    const best = this.best(day);
    if (!run.finished || (best && ahead(run, best) <= 0)) return false;
    const { hull, tape } = run;
    this.data[day ? 'daily' : 'classic'] = { day, hull, tape };
    try {
      localStorage.setItem(key, JSON.stringify(this.data));
      this.temporary = false;
    } catch {
      this.temporary = true;
    }
    return true;
  }
}
