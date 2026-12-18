import {contactPhase, punchTime, runFactor, dashFactor, armorRecovery} from './combat.js';

// Peace Star scramble. Positions are in metres, +Y is up and red defends +Z.
// The renderer and physics share these footprints. x and z are centre points.
export const boxes = [-1, 1].flatMap((side) =>
  [-1, 1].map((end) => ({
    x: side * 5.6,
    z: -13 + end * 4.7,
    w: 2.15,
    d: 1.9,
    h: 1.1,
  })),
);
export const pads = [-1, 1].map((side) => ({ x: side * 8.9, z: -13, r: 1.33 }));
const goals = [
  { x: 0, z: -2 },
  { x: 0, z: -24 },
];
const mid = { x: 0, z: -13 };
const radius = 0.67,
  gravity = 22,
  reach = 1.5;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const mix = (a, b, f) => a + (b - a) * f;
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const team = (i) => i >> 1;
const sign = (i) => (team(i) ? -1 : 1);
const spawn = (i) => ({ x: (i % 2 ? 1 : -1) * sign(i) * 1.35, z: goals[team(i)].z - sign(i) * 2.6 });
const timers = ['dashCd', 'attackCd', 'superTime', 'shield', 'pickupDelay', 'padCd', 'stagger', 'brainCd', 'armorCd', 'punchBuffer'];
const kickoffX = [0, -6, 6, -3.4, 3.4];
const tactics = ['balance', 'press', 'relay'];
const noInput = Object.freeze({});
// Difficulty changes decisions and reactions, never the human controls or the
// length of a shield. A human's partner uses the same profile on both sides.
const profiles = {
  easy:   { lag: .49, lead: .12, strike: 1.5, boost: 28, sprint: 1.22, run: 4.96 },
  normal: { lag: .23, lead: .48, strike: .92, boost: 14, sprint: .7, run: 5.16 },
  hard:   { lag: .12, lead: .65, strike: .54, boost: 6, sprint: .43, run: 5.56 },
  ally:   { lag: .23, lead: .48, strike: 0, boost: 15, sprint: .42, run: 5.22 },
};

// Resolve a circle against the vertical sides of a box, including exact centre hits.
function pushOut(obj, b, r) {
  const dx = obj.x - b.x,
    dz = obj.z - b.z;
  const x = dx - clamp(dx, -b.w / 2, b.w / 2),
    z = dz - clamp(dz, -b.d / 2, b.d / 2);
  const d = Math.hypot(x, z);
  if (d >= r) return;
  if (d > 0) {
    obj.x += (x * (r - d)) / d;
    obj.z += (z * (r - d)) / d;
  } else if (b.w / 2 - Math.abs(dx) < b.d / 2 - Math.abs(dz)) {
    obj.x = b.x + Math.sign(dx || 1) * (b.w / 2 + r);
  } else {
    obj.z = b.z + Math.sign(dz || 1) * (b.d / 2 + r);
  }
}
function bounds(obj, r) {
  obj.x = clamp(obj.x, r - 13, 13 - r);
  obj.z = clamp(obj.z, r - 26, -r);
}
function constrain(p) {
  bounds(p, radius);
  for (const b of boxes) if (p.y < b.h - 0.001) pushOut(p, b, radius);
}
function floorAt(p) {
  for (const b of boxes) {
    if (p.y < b.h - 0.001) continue;
    const x = Math.max(Math.abs(p.x - b.x) - b.w / 2, 0);
    const z = Math.max(Math.abs(p.z - b.z) - b.d / 2, 0);
    if (x * x + z * z < (radius - 0.006) ** 2) return b.h;
  }
  return 0;
}
function resetPlayer(p, profile) {
  Object.assign(p, spawn(p.id), {
    y: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    yaw: team(p.id) ? 0 : Math.PI,
    speed: 0,
    air: false,
    dash: 0,
    attack: 0,
    hit: 0,
    shield: 0,
    stagger: 0,
    hitMask: 0,
    guard: 0,
    armorCd: p.armorCd || 0,
    punchBuffer: 0,
    attackCd: p.attackCd || 0,
    dashCd: p.dashCd || 0,
    brainCd: profile.lag + 0.08 * (p.id % 2),
    pickupDelay: 0,
    padCd: 0,
  });
}

export function createMatch(emit = () => {}, options = {}) {
  const players = [0, 1, 2, 3].map((id) => ({ id, super: false, superTime: 0, energy: 100 }));
  const star = {};
  const claw = { x: 0, z: -13, phase: 'idle', progress: 0, target: -1, radius: 2.1 };
  const versus = !!options.versus;
  const level = !versus && ['easy', 'hard'].includes(options.level) ? options.level : 'normal';
  const mode = ['rush', 'relay'].includes(options.mode) ? options.mode : 'classic';
  const stats = [0, 1].map(() => ({ possession: 0, hits: 0, steals: 0, passes: 0 }));
  const m = {
    players, controlled: 0, rival: 2, star, score: [0, 0], winner: -1, claw, time: 0, step,
    mode, level, versus, remaining: mode === 'rush' ? 60 : 0, overtime: false, relayReady: false, stats,
    tactic: tactics.includes(options.tactic) ? options.tactic : 'balance',
    rivalTactic: tactics.includes(options.rivalTactic) ? options.rivalTactic : 'balance',
  };
  const pilot = t => t ? (versus ? m.rival : -1) : m.controlled;
  const human = i => pilot(team(i)) === i;
  const profilesByTeam = [profiles.ally, versus ? profiles.ally : profiles[level]];
  const idleTime = [0, 0];
  const requests = [-1, -1];
  let roundTime = 0,
    tillClaw = 2.9,
    blockedAtGoal = false;
  let holdTime = 0,
    rallies = 0,
    priority = 0;
  function kickoff() {
    roundTime = 0;
    holdTime = 0;
    rallies = 0;
    blockedAtGoal = false;
    m.relayReady = false;
    requests.fill(-1);
    players.forEach(p => resetPlayer(p, profilesByTeam[team(p.id)]));
    Object.assign(star, mid, { y: 1, vx: 0, vy: 0, vz: 0, owner: -1, flight: 0, receiver: -1, delay: 0 });
    const round = m.score[0] + m.score[1];
    star.x = kickoffX[round % kickoffX.length];
    // A dead tie must not always go to the first player in the array.
    if (versus) priority = m.score[0] === m.score[1] ? m.score[0] % 2 : +(m.score[0] > m.score[1]);
    if (claw.phase !== 'idle') tillClaw = 3.6;
    Object.assign(claw, { phase: 'idle', target: -1, progress: 0 });
    tillClaw = Math.max(1.45, tillClaw);
  }
  kickoff();
  function caught(p) {
    return claw.phase === 'carry' && claw.target === p.id;
  }
  function attach(p) {
    star.x = p.x;
    star.z = p.z;
    star.y = p.y + (p.super ? 2.73 : 2.18);
  }
  function release(p, pass, ax = 0, az = 0) {
    const mate = players[p.id ^ 1];
    if (pass && caught(mate)) return;
    m.relayReady = false;
    blockedAtGoal = false;
    requests.fill(-1);
    star.owner = -1;
    star.delay = pass ? 0.105 : 0.24;
    star.receiver = pass ? mate.id : -1;
    star.y = p.y + 1.37;
    star.x = p.x;
    star.z = p.z;
    p.pickupDelay = pass ? 0.52 : 0.68;
    if (pass) {
      // Aim slightly ahead of the receiver. The pass has a real parabolic arc.
      const t = clamp(dist(p, mate) / 16, 0.38, 1.08);
      const end = { x: mate.x + mate.vx * t * 0.65, z: mate.z + mate.vz * t * 0.65 };
      bounds(end, 1);
      star.vx = (end.x - p.x) / t;
      star.vz = (end.z - p.z) / t;
      star.vy = (1.1 + mate.y - star.y) / t + 0.5 * gravity * t;
      star.flight = t;
    } else {
      // A steal knocks the star sideways, so the attacker must move to recover it.
      const side = p.x ? -Math.sign(p.x) : sign(p.id);
      star.vx = side * (3.25 + Math.abs(az)) + 0.75 * ax;
      star.vz = sign(p.id) * -1.75 + az;
      star.vy = 3.15;
      star.flight = 0;
    }
    emit(pass ? 'throw' : 'drop', p.id, star.receiver);
  }
  function updateStar(dt) {
    if (star.owner < 0) {
      star.delay = Math.max(0, star.delay - dt);
      star.flight = Math.max(0, star.flight - dt);
      star.x += star.vx * dt;
      star.z += star.vz * dt;
      star.y += star.vy * dt - 0.5 * gravity * dt * dt;
      star.vy -= gravity * dt;
      const rest = 0.94 + 0.095 * Math.sin(3.2 * m.time);
      if (star.y <= rest) {
        star.y = rest;
        star.vy = 0;
        star.vx *= Math.exp(-8 * dt);
        star.vz *= Math.exp(-8 * dt);
        star.receiver = -1;
      }
      if (star.y < 1.43) for (const b of boxes) pushOut(star, b, 0.5);
      bounds(star, 0.92);
      if (star.delay > 0) return;
      let best = Infinity;
      for (const p of players) {
        if (caught(p) || p.stagger > 0 || p.pickupDelay > 0) continue;
        if (star.y > p.y + (p.super ? 2.7 : 2.04) || star.y < p.y - 0.13) continue;
        const d = dist(star, p);
        const bias = p.id === star.receiver ? 0.22 : 0;
        const tie = versus && Math.abs(d - bias - best) < 1e-8 && team(p.id) === priority;
        if (d < reach + bias && (d - bias < best - 1e-8 || tie)) {
          best = d - bias;
          star.owner = p.id;
        }
      }
      if (star.owner < 0) return;
      const owner = players[star.owner];
      const t = team(owner.id), linked = owner.id === star.receiver;
      if (linked) stats[t].passes++;
      else if (star.receiver >= 0 && team(star.receiver) !== t) stats[t].steals++;
      m.relayReady = mode === 'relay' && linked;
      owner.shield = (human(owner.id) ? 0.83 : 0.56) + Math.min(1.24, rallies * 0.16);
      holdTime = 0;
      rallies++;
      if (versus) priority = 1 - t;
      star.receiver = -1;
      star.flight = 0;
      star.vx = star.vy = star.vz = 0;
      attach(owner);
      emit('pickup', owner.id);
      if (linked) emit('link', owner.id, owner.id ^ 1);
    }
    const p = players[star.owner],
      t = team(p.id);
    holdTime += dt;
    stats[t].possession += dt;
    attach(p);
    if (dist(p, goals[t]) > 2.25) {
      blockedAtGoal = false;
      return;
    }
    if (mode === 'relay' && !m.relayReady) {
      if (!blockedAtGoal) emit('needPass', p.id);
      blockedAtGoal = true;
      return;
    }
    m.score[t]++;
    if (mode !== 'rush') {
      if (m.score[t] >= 3) m.winner = t;
    } else if (!m.remaining && m.score[0] !== m.score[1]) {
      // A goal on the buzzer counts, even if it only closes a larger deficit.
      // In overtime the score starts level so the next goal always decides it.
      m.winner = +(m.score[1] > m.score[0]);
    }
    emit('score', p.id, t);
    if (m.winner < 0) kickoff();
  }

  function updateClaw(dt) {
    if (claw.phase === 'idle') {
      tillClaw -= dt;
      if (tillClaw > 0) return;
      const lead =
        star.owner >= 0 ? players[star.owner] : players.reduce((a, b) => (dist(a, star) <= dist(b, star) ? a : b));
      Object.assign(claw, { phase: 'warning', progress: 0, target: lead.id, x: lead.x, z: lead.z });
      emit('warn', lead.id);
      return;
    }
    let target = players[claw.target];
    if (claw.phase === 'warning') {
      claw.progress = Math.min(1, claw.progress + dt / 1.35);
      if (claw.progress < 0.55) {
        claw.x = target.x + clamp(target.vx * 0.38, -1.7, 1.7);
        claw.z = target.z + clamp(target.vz * 0.38, -1.7, 1.7);
        bounds(claw, 1.1);
      }
      if (claw.progress >= 1) Object.assign(claw, { phase: 'grab', progress: 0 });
      return;
    }
    if (claw.phase === 'grab') {
      claw.progress = Math.min(1, claw.progress + dt / 0.23);
      if (claw.progress < 1) return;
      tillClaw = 6.1;
      const victim = players
        .filter((p) => (!p.air || p.y < 0.9) && dist(p, claw) < claw.radius)
        .sort((a, b) => dist(a, claw) - dist(b, claw))[0];
      if (!victim) {
        Object.assign(claw, { phase: 'idle', progress: 0, target: -1 });
        return;
      }
      target = victim;
      if (star.owner === target.id) release(target, false);
      Object.assign(claw, {
        target: target.id,
        phase: 'carry',
        progress: 0,
        fromX: target.x,
        fromZ: target.z,
        fromY: target.y,
        x: target.x,
        z: target.z,
      });
      Object.assign(target, { vx: 0, vy: 0, vz: 0, speed: 0, dash: 0, attack: 0, hit: 0, air: true });
      emit('grab', target.id);
      return;
    }
    claw.progress = Math.min(1, claw.progress + dt / 1.55);
    const f = claw.progress,
      home = spawn(target.id);
    const across = clamp((f - 0.16) / 0.68, 0, 1);
    const curve = across * across * (3 - 2 * across);
    target.x = claw.x = mix(claw.fromX, home.x, curve);
    target.z = claw.z = mix(claw.fromZ, home.z, curve);
    target.y = claw.fromY * (1 - f) + 3.5 * Math.sin(Math.PI * f);
    if (f >= 1) {
      Object.assign(target, { air: false, shield: 0.55, y: 0, pickupDelay: 0.15 });
      Object.assign(claw, { phase: 'idle', progress: 0, target: -1 });
      emit('release', target.id);
    }
  }

  function driveBot(p) {
    const i = p.id,
      t = team(i),
      forward = sign(i),
      mate = players[i ^ 1];
    const cpu = pilot(t) < 0;
    const profile = profilesByTeam[t];
    const tactic = cpu ? 'balance' : t ? m.rivalTactic : m.tactic;
    const press = tactic === 'press';
    const outlet = tactic === 'relay';
    const needsLink = mode === 'relay' && !m.relayReady;
    const expert = cpu && level === 'hard';
    const owner = players[star.owner];
    const [a, b] = t ? [players[0], players[1]] : [players[2], players[3]];
    const enemy = caught(a) || (!caught(b) && dist(p, b) < dist(p, a)) ? b : a;
    const pressure = dist(p, enemy);
    const side = i % 2 ? forward : -forward;
    const round = m.score[0] + m.score[1];
    const gapToMate = dist(p, star) - dist(mate, star);
    const closer = gapToMate < 0 || (gapToMate === 0 && !(i % 2)) || caught(mate);
    let x = star.x,
      z = star.z,
      target = null,
      pass = false,
      lunge = false,
      jump = false;
    if (!owner) {
      if (star.flight > 0) {
        x += star.vx * star.flight;
        z += star.vz * star.flight;
      }
      const support = cpu ? !closer : !press && !caught(mate) &&
        gapToMate > (outlet ? -2 : -.7) && idleTime[t] < .55;
      if (support && star.receiver !== i) {
        // Approach from the wing. Give the human player first choice of line.
        const open = outlet || needsLink;
        x += side * (open ? 2.7 : 1.82);
        z += forward * (open ? 2.85 : -1.24);
        if (pressure < 2.48 && dist(p, star) < 4) target = enemy;
      } else {
        lunge = star.receiver !== i && dist(p, star) > 5 &&
          (roundTime > 2.2 || ((round || expert || press) && roundTime > .57 && (closer || press)));
      }
    } else if (owner === p) {
      x = goals[t].x;
      z = goals[t].z;
      // Sidestep a blocker. The juke diminishes near the base.
      const gap = (enemy.z - p.z) * forward;
      if (gap > -0.65 && gap < 4.6 && pressure < 5.2 && dist(p, goals[t]) > 4) {
        x += Math.abs(p.x - enemy.x) > 0.55 ? (p.x > enemy.x ? 3.9 : -3.9) : side * 3.9;
      }
      const ahead = (mate.z - p.z) * forward;
      const open = dist(mate, a) > 2 && dist(mate, b) > 2;
      const called = requests[t] === mate.id;
      const feed = holdTime > .44 && open && (cpu || idleTime[t] < 1) && (
        (pressure < 2.65 && ahead > 2.25) ||
        ((outlet || expert) && ahead > 1.45 && dist(mate, goals[t]) < dist(p, goals[t]) - 1)
      );
      // If the catcher is tied up, move across the front of the circle and
      // wait for a pass lane. Never idle behind the goal line holding the star.
      if (needsLink && dist(p, goals[t]) < 4.2) {
        x = mate.x > 0 ? -3.4 : 3.4;
        z -= forward * 2.5;
      }
      const link = needsLink && holdTime > .26 && (open || holdTime > 1.05 || pressure < 2.1);
      pass = !caught(mate) && !mate.stagger && (called || link || feed);
      lunge = holdTime > 1.35 && pressure < 3.65 && dist(p, goals[t]) > 2.7;
    } else if (team(owner.id) === t) {
      // Escort the carrier and set a screen across the closest pursuer.
      const guard = dist(owner, a) < dist(owner, b) ? a : b;
      if (outlet || needsLink || (expert && dist(p, goals[t]) < dist(owner, goals[t]) - 2)) {
        // Lead the carrier on the open side, avoiding the inside of the crates.
        const lane = Math.abs(guard.x - side * 3) < 2.2 ? -side : side;
        x = clamp(owner.x * .4 + lane * 3.3, -3.6, 3.6);
        z = clamp(owner.z + forward * 3.8, -24, -2);
        if (dist(owner, goals[t]) < 5) {
          x = lane * 1.55;
          z = goals[t].z;
        }
      } else if (dist(guard, owner) < (press ? 7 : 4.7) && !caught(guard)) {
        x = mix(guard.x, owner.x, 0.16);
        z = mix(guard.z, owner.z, 0.16);
        target = guard;
        lunge = press && pressure > 2.4 && pressure < 5 && !guard.shield;
      } else {
        x = owner.x * 0.47 + side * 2.2;
        z = owner.z + forward * 3.15;
      }
    } else {
      // Chase from behind or cut across the likely line of travel.
      target = owner;
      const lead = closer || press ? .13 : profile.lead;
      x = owner.x + owner.vx * lead;
      z = owner.z + owner.vz * lead;
      if (!closer && !press) {
        x *= 0.83;
        z -= forward * 1.15;
        if (expert && needsLink && !caught(enemy) && enemy !== owner) {
          x = enemy.x;
          z = enemy.z;
          target = enemy;
        }
      }
      const d = dist(p, target);
      lunge =
        d > 2.3 &&
        d < (cpu && !owner.super ? 5.1 : 5.65) &&
        target.shield < (press ? .26 : .18) &&
        holdTime > (owner.super ? .42 : profile.sprint);
    }
    let attack = false;
    if (
      target &&
      !caught(target) &&
      target.shield < 0.06 &&
      (target !== owner || owner.super || holdTime > profile.strike) &&
      dist(p, target) < (p.super ? 2.22 : 1.96)
    ) {
      attack = p.attackCd <= 0 && roundTime > 0.55;
      if (attack) {
        x = target.x;
        z = target.z;
      }
    }
    const vTo = { x: x - p.x, z: z - p.z };
    const d = Math.hypot(vTo.x, vTo.z);
    let dx = d > 0.1 ? vTo.x / d : 0,
      dz = d > 0.1 ? vTo.z / d : 0;
    for (const box of boxes) {
      const gap = dist(p, box);
      if (gap < 3 && (box.x - p.x) * dx + (box.z - p.z) * dz > gap * 0.65) jump = true;
    }
    // The lock stops tracking before the jaws close, giving runners time to dodge.
    if (claw.phase === 'warning' && claw.progress > 0.6 && dist(claw, p) < 2.7) {
      dx = side * 0.88;
      dz = dz * 0.42;
      jump = jump || expert || ((i % 2) + round) % 3 === 0;
    }
    const lag = p.brainCd > 0;
    // Once a team scores in super form, a trailing rival can answer next round.
    const answer = cpu && level !== 'easy' && round > 0 && m.score[0] > m.score[1] &&
      players[m.controlled].super && (i === 2 || m.score[0] >= 2);
    const transform =
      (cpu || idleTime[t] < 3) &&
      p.energy === 100 &&
      !p.super &&
      (answer ? roundTime > .43 : m.time > profile.boost + (cpu && i % 2 ? 9 : 0) && roundTime > 0.84 &&
       (p === owner || target === owner || dist(p, star) < 5));
    return lag ? { pass: pass && requests[t] === mate.id } :
      { x: dx, z: dz, attack, pass, dash: lunge && p.dashCd === 0, jump, transform };
  }

  function move(p, dt, cmd) {
    const i = p.id,
      controlled = human(i),
      bot = profilesByTeam[team(i)];
    for (const key of timers) p[key] = p[key] <= dt + 1e-9 ? 0 : p[key] - dt;
    p.dash = Math.max(0, p.dash - dt / 0.245);
    p.attack = Math.max(0, p.attack - dt / punchTime(p));
    p.guard = Math.max(0, p.guard - dt / .28);
    p.hit = Math.max(0, p.hit - dt / 0.36);
    if (p.super && p.superTime <= 0) {
      p.super = false;
      p.armorCd = p.guard = 0;
      emit('expire', i);
    }
    if (!p.super) p.energy = Math.min(100, p.energy + dt * 3.5);
    if (caught(p)) return;
    if (cmd.transform && !p.super && p.energy >= 100) {
      p.energy = 0;
      p.superTime = 20;
      p.super = true;
      p.armorCd = 0;
      emit('super', i);
    }
    if (!controlled) p.punchBuffer = 0;
    else if (cmd.attack) p.punchBuffer = .15;
    const carrying = star.owner === i;
    let dx = cmd.x || 0,
      dz = cmd.z || 0;
    const len = Math.hypot(dx, dz);
    if (len > 1) {
      dx /= len;
      dz /= len;
    }
    if (!p.stagger) {
      if (!p.dash && p.attack < 0.53) {
        if (len > 0.05) p.yaw = Math.atan2(dx, dz);
        if (cmd.dash && !p.dashCd) {
          p.dash = 1;
          p.hitMask = 0;
          p.punchBuffer = 0;
          p.attack = 0;
          p.dashCd = (p.super ? 1.58 : 2.35) + (controlled ? 0 : 0.45);
          emit('dash', i);
        } else if ((cmd.attack || p.punchBuffer > 0) && !p.attackCd) {
          p.punchBuffer = 0;
          // Forgiving aim assist on a stationary strike.
          if (len < 0.05) {
            let candidate = null,
              range = 3.1;
            for (const foe of players)
              if (team(i) !== team(foe.id) && !caught(foe) && dist(p, foe) < range) {
                candidate = foe;
                range = dist(p, foe);
              }
            if (candidate) p.yaw = Math.atan2(candidate.x - p.x, candidate.z - p.z);
          }
          p.attack = 1;
          p.hitMask = 0;
          p.attackCd = (p.super ? 0.47 : 0.67) + (controlled ? 0 : bot === profiles.ally ? .51 : .59);
          emit('attack', i);
        }
      }
      if (cmd.jump && !p.air) {
        p.vy = p.super ? 9.2 : 8.15;
        p.air = true;
        emit('jump', i);
      }
      if (cmd.pass && carrying) release(p, true);
      const speed = (controlled ? 6.04 : bot.run) * runFactor(p) * (carrying ? 0.62 : 1);
      if (p.dash) {
        const impulse = (controlled ? 14.65 : bot === profiles.ally ? 12.5 : 12.15) * dashFactor(p) * (carrying ? 0.61 : 1);
        p.vx = Math.sin(p.yaw) * impulse;
        p.vz = Math.cos(p.yaw) * impulse;
      } else {
        const accel = Math.min(1, dt * (p.air ? 8 : 18));
        const boost = p.attack < .92 && p.attack > .54 ? (p.super ? 4.6 : 2.9) : 0;
        p.vx = mix(p.vx, dx * speed + boost * Math.sin(p.yaw), accel);
        p.vz = mix(p.vz, dz * speed + boost * Math.cos(p.yaw), accel);
      }
    } else {
      p.vx *= Math.exp(-4.3 * dt);
      p.vz *= Math.exp(-4.3 * dt);
    }
    p.x += p.vx * dt;
    p.z += p.vz * dt;
    constrain(p);
    const floor = floorAt(p);
    p.y += p.vy * dt - 0.5 * gravity * dt * dt;
    p.vy -= gravity * dt;
    p.air = true;
    if (p.y <= floor) {
      p.y = floor;
      p.vy = 0;
      p.air = false;
      if (!p.padCd && pads.some((b) => dist(p, b) < b.r)) {
        p.vy = 12.2;
        p.air = true;
        p.padCd = 1.65;
        emit('pad', i);
      }
    }
    p.speed = Math.min(1, Math.hypot(p.vx, p.vz) / 6);
  }

  function strike(a, b) {
    if (caught(a) || caught(b) || a.stagger || team(a.id) === team(b.id)) return;
    if (!(a.dash || (a.attack > 0.32 && a.attack <= contactPhase))) return;
    if (a.hitMask & (1 << b.id)) return;
    const d = dist(a, b);
    if (d > (a.dash ? (a.super ? 1.94 : 1.72) : a.super ? 2.87 : 2.24) || Math.abs(a.y - b.y) > 1.35) return;
    const x = Math.sin(a.yaw),
      z = Math.cos(a.yaw);
    if (x * (b.x - a.x) + z * (b.z - a.z) < d * (a.dash ? 0.06 : 0.12)) return;
    a.hitMask |= 1 << b.id;
    // Pickup invulnerability never spends the super form's armor charge.
    if (b.shield > 0) {
      emit('deflect', b.id, a.id);
      return;
    }
    const resisted = b.super && !a.super;
    if (resisted && !b.armorCd) {
      b.armorCd = armorRecovery;
      b.guard = 1;
      b.shield = .14;
      if (a.dash) {
        // Stop the dash at the guard. Otherwise body separation still shoves
        // the defender even though the original knockback was absorbed.
        a.dash = 0;
        a.vx = -x * 4.2;
        a.vz = -z * 4.2;
        a.stagger = .135;
      }
      emit('guard', b.id, a.id);
      return;
    }
    const launch = a.super && !b.super;
    const force = (a.dash ? 13.3 : 10.6) * (launch ? 1.75 : resisted ? .56 : a.super ? 1.12 : 1);
    Object.assign(b, {
      vx: x * force,
      vz: z * force,
      vy: launch ? 5.4 : resisted ? 1.65 : 3.4,
      air: true,
      attack: 0,
      dash: 0,
      guard: 0,
      hit: resisted ? .61 : 1,
      shield: 0.79,
      stagger: launch ? .48 : resisted ? .16 : .33,
    });
    stats[team(a.id)].hits++;
    if (star.owner === b.id) {
      stats[team(a.id)].steals++;
      release(b, false, x, z);
    }
    emit('hit', b.id, a.id);
  }

  function readInput(t, input, dt) {
    const id = pilot(t);
    idleTime[t] = input.x || input.z || input.dash || input.attack || input.jump || input.pass || input.transform
      ? 0 : idleTime[t] + dt;
    if (requests[t] !== id || idleTime[t] > 1 || caught(players[id])) requests[t] = -1;
    if (input.pass && star.owner === (id ^ 1) && !caught(players[id])) requests[t] = id;
  }

  function tick(dt, input, second) {
    const buzzer = mode === 'rush' && !m.overtime && m.remaining <= dt + 1e-9;
    const extra = buzzer ? dt - m.remaining : 0;
    if (buzzer) dt = m.remaining;
    m.time += dt;
    if (mode === 'rush' && !m.overtime) m.remaining = buzzer ? 0 : 60 - m.time;
    roundTime += dt;
    readInput(0, input, dt);
    if (versus) readInput(1, second, dt);
    updateClaw(dt);
    const commands = players.map(p => human(p.id) ? (team(p.id) ? second : input) : driveBot(p));
    for (const p of players) move(p, dt, commands[p.id]);
    for (let i = 0; i < players.length; i++)
      for (let j = i + 1; j < players.length; j++) {
        const p = players[i],
          q = players[j];
        if (caught(p) || caught(q)) continue;
        // A super form wins simultaneous trades. At equal power, a dash has priority.
        if (p.super !== q.super ? q.super : q.dash !== p.dash ? q.dash > p.dash : team(j) === priority) {
          strike(q, p);
          strike(p, q);
        } else {
          strike(p, q);
          strike(q, p);
        }
        const d = dist(p, q);
        const spacing = team(i) === team(j) ? 1.08 : radius * 2;
        if (d < spacing && Math.abs(p.y - q.y) < 1.32) {
          const x = d ? (p.x - q.x) / d : 1,
            z = d ? (p.z - q.z) / d : 0;
          const push = (spacing - d) * 0.5;
          p.x += x * push;
          p.z += z * push;
          q.x -= x * push;
          q.z -= z * push;
          constrain(p);
          constrain(q);
        }
      }
    updateStar(dt);
    if (buzzer && m.winner < 0) {
      if (m.score[0] === m.score[1]) {
        m.overtime = true;
        emit('overtime', m.controlled);
        // If the horn fell between frames, carry the fraction remaining into
        // sudden death without replaying either player's one-shot actions.
        if (extra > 1e-9) tick(extra, { x: input.x, z: input.z }, { x: second.x, z: second.z });
      } else {
        m.winner = +(m.score[1] > m.score[0]);
        emit('timeout', m.winner * 2, m.winner);
      }
    }
  }
  function step(dt, input, second) {
    if (m.winner >= 0 || !Number.isFinite(dt) || dt <= 0) return;
    input ??= noInput;
    second ??= noInput;
    const steps = Math.ceil(Math.min(dt, 0.25) * 60), slice = Math.min(dt, 0.25) / steps;
    if (steps === 1) return tick(slice, input, second);
    const movement = { x: input.x, z: input.z }, movement2 = { x: second.x, z: second.z };
    for (let k = 0; k < steps && m.winner < 0; k++) {
      tick(slice, k ? movement : input, k ? movement2 : second);
    }
  }
  return m;
}
