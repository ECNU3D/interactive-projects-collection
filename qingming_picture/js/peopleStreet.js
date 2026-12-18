// 街头动作按路人的身份和当前目的决定。门店、船员和轿队各自有独立的路线。
const { PI, sin, cos, atan2, abs, hypot, min, max, random } = Math;
const clamp = (a, b, c) => min(c, max(a, b));
const wrap = (a) => atan2(sin(a), cos(a));
const bearing = (p, q) => atan2(q.x - p.x, q.z - p.z);
const facing = (p, a, dt, speed = 5) => {
  p.yaw += wrap(a - p.yaw) * min(1, dt * speed);
};
const rising = (x) => clamp(0, x, 1);
const pulse = (x, start, end) => rising((x - start) * 2.5) * rising((end - x) * 2.5);
const dist2 = (p, q) => (p.x - q.x) ** 2 + (p.z - q.z) ** 2;
const onBridge = (p) => p.x > 388 && p.x < 484 && abs(p.z) < 6;
const central = (x, z) => x > 411 && x < 460 && abs(z) < 2.87;
export const keepClear = (x, z) => central(x, z) || (x > 409 && x < 461 && z < -2.85 && z > -4.35);

// 按下问路键后，保留此前的目的地。答话时转身、颔首，抬手示意方向。
export function answer(p, t, viewer, dt) {
  if (!p.addressed) {
    if (p.reply) {
      p.walking = p.reply.wasWalking;
      if (p.shop) {
        if (p.shop.kind === 'buyer') {
          p.shop.job.delay = (p.shop.job.delay || 0) + t - p.reply.start;
        } else if (p.shop.kind === 'assistant') {
          p.shop.delay = (p.shop.delay || 0) + t - p.reply.start;
        }
        p.shop.recover = { start: t, yaw: p.yaw };
      }
      p.look = undefined;
      p.reply = null;
    }
    return false;
  }
  if (!p.reply) {
    p.reply = { start: t, wasWalking: p.walking };
    if (p.friend) {
      p.friend.friend = null;
      p.friend.wait = 0.6;
      p.friend = null;
      p.wait = 0.2;
    }
  }
  const age = t - p.reply.start;
  const a = bearing(p, viewer);
  const tilt = p.role === 'porter' ? 0.45 : 0;
  p.walking = false;
  facing(p, a + tilt, dt, 6.5);
  p.look = clamp(-0.67, wrap(p.yaw - a), 0.67);
  p.nod = 0.21 * pulse(age, 0, 0.92) + 0.13 * pulse(age, 2.85, 3.86);
  p.gesture = 0.92 * pulse(age, 0.51, 2.33) + 0.47 * pulse(age, 2.16, 3.36);
  p.lean = 0.55 * p.nod + 0.05 * p.gesture;
  return true;
}

// 先找附近摊主，再选区内可达的落脚点。
function plan(p, crowd) {
  const b = p.home;
  p.interest = null;
  p.tx = p.x;
  p.tz = p.z;
  if (p.shuttle) {
    const s = p.shuttle;
    [p.tx, p.tz] = s.points[s.next];
    s.next ^= 1;
  } else {
    if (p.browse && random() < 0.55 && !onBridge(p)) {
      let best = 18;
      for (const q of crowd.vendors) {
        if (abs(p.x - q.x) > 18 || p.lastShop === q) continue;
        const yaw = q.shop.facing;
        const x = q.x + 2.17 * sin(yaw),
          z = q.z + 2.17 * cos(yaw);
        const d = hypot(x - p.x, z - p.z);
        if (
          d < 1 ||
          d >= best ||
          x < b.x0 - 2 ||
          x > b.x1 + 2 ||
          z < b.z0 - 3 ||
          z > b.z1 + 3 ||
          crowd.closed(x, z)
        )
          continue;
        p.interest = q;
        p.tx = x;
        p.tz = z;
        best = d;
      }
    }
    if (!p.interest) {
      for (let i = 0; i < 8; i++) {
        const length = b.mix === 'farm' ? 6 : b.face ? 10 : 23;
        const x = clamp(b.x0 + 0.17, p.x + (random() - 0.5) * 2 * length, b.x1 - 0.17);
        let z = clamp(b.z0 + 0.1, p.z + (random() - 0.5) * 19, b.z1 - 0.1);
        if (onBridge(p) && !b.face && (central(x, z) || (p.x > 411 && p.x < 460))) {
          z = (p.z < 0 ? -1 : 1) * (3.03 + 0.19 * random());
        }
        if (hypot(x - p.x, z - p.z) < 1.85 || central(x, z) || crowd.closed(x, z)) continue;
        p.tx = x;
        p.tz = z;
        break;
      }
    }
  }
  p.walking = true;
  p.stuck = 0;
}

function rest(p, others) {
  p.walking = false;
  p.wait = p.shuttle ? p.shuttle.wait : p.browse ? 2.1 + random() * 3.6 : 0.5 + random() * 1.35;
  if (p.interest) {
    p.interest.shop.job.guest = p;
    p.lastShop = p.interest;
    p.wait = 3.2 + random() * 2;
  } else if (p.home && !p.home.mix && !p.home.face && !onBridge(p)) {
    // 附近两位客人面向彼此，轮流问答后分开。
    for (const other of others) {
      if (
        !other.home ||
        other === p ||
        other.friend ||
        other.interest ||
        other.addressed ||
        other.home.mix ||
        abs(p.x - other.x) > 2.4
      )
        continue;
      const d = dist2(p, other);
      if (d < 1.19 || d > 5.5) continue;
      p.friend = other;
      other.friend = p;
      p.speaksFirst = true;
      other.speaksFirst = false;
      other.walking = false;
      p.wait = other.wait = 3.5 + random() * 2;
      break;
    }
  }
}

function pause(p, dt, t, visitor) {
  p.wait -= dt;
  const companion = p.friend || p.interest;
  if (companion) {
    facing(p, bearing(p, companion), dt);
    const talking = 0.5 + 0.5 * sin(3.3 * p.wait + (p.speaksFirst ? 0 : PI));
    p.gesture = 0.84 * talking;
    p.nod = (1 - talking) * 0.14;
    p.lean = 0.07 * talking;
  } else if (p.home?.mix === 'farm') {
    const bend = 0.5 + 0.5 * sin(2.7 * t + p.seed);
    p.lean = 0.19 + 0.58 * bend;
    p.nod = 0.15 * bend;
    p.gesture = 0.45 * (1 - bend);
  } else if (p.home?.face) {
    facing(p, PI + 0.47 * sin(t * 0.6 + p.seed), dt);
    p.lean = 0.17;
    p.nod = 0.19 + 0.12 * sin(t * 1.3 + p.seed);
    p.gesture = 0.98 * max(0, sin(t * 1.1 + p.seed));
  } else if (visitor) {
    facing(p, bearing(p, visitor), dt, 3);
    p.gesture = 0.72 * max(0, sin(2.5 * t + p.seed));
    p.nod = 0.13 * max(0, sin(4 * t + p.seed));
  } else {
    p.nod = 0.13 * sin(t * 1.15 + p.seed);
    p.gesture = max(0, sin(t * 1.3 + p.seed)) * 0.48;
  }
}

// 预判抬轿者和马匹前方约一秒内的占地。行人贴向空闲侧，回望队伍。
function yieldToProcession(p, traffic) {
  if (!traffic || p.x < 372 || p.x > 500 || abs(p.z) > 7) return null;
  let danger = null,
    closest = 3.4;
  for (const q of traffic) {
    if (abs(q.x - p.x) > 6) continue;
    const dx = p.x - q.x,
      dz = p.z - q.z;
    const eta = clamp(0, (q.vx * dx + q.vz * dz) / (0.001 + q.vx * q.vx + q.vz * q.vz), 1.45);
    const d = hypot(dx - eta * q.vx, dz - eta * q.vz) - q.r;
    const margin = abs(q.vx) + abs(q.vz) > 0.03 ? 1.25 : 0.79;
    if (d < margin && d < closest) {
      closest = d;
      danger = q;
    }
  }
  return danger;
}

function advance(p, dt, t, crowd, view, near) {
  p.gesture = p.nod = 0;
  p.lean = p.shuttle?.lean || 0;
  p.look = undefined;
  const danger = yieldToProcession(p, crowd.bridgeTraffic);
  if (!danger && answer(p, t, view, dt)) return;
  const visitor = abs(view.y - p.yGround) < 2.65 && dist2(p, view) < 10.5 ? view : null;
  if (!p.walking && !danger) {
    if (p.wait > 0) {
      pause(p, dt, t, visitor);
      return;
    }
    p.friend = null;
    plan(p, crowd);
  }
  let tx = p.tx,
    tz = p.tz;
  if (danger) {
    p.walking = true;
    p.interest = null;
    const side = p.z > danger.z ? 1 : -1;
    tz = clamp(-5.18, danger.z + side * (danger.r + 1.75), 5.18);
    tx = p.x + 0.7 * Math.sign(p.x - danger.x);
    p.look = clamp(-0.5, wrap(p.yaw - bearing(p, danger)), 0.5);
  }
  const dx = tx - p.x,
    dz = tz - p.z,
    d = hypot(dx, dz);
  if (d < 0.14) {
    rest(p, near);
    return;
  }
  let sx = dx / d,
    sz = dz / d;
  // 同行者和迎面行人之间保留一步，约两步外看见对方即开始侧让。
  let urgent = false;
  function avoid(q, radius) {
    const x = p.x - q.x,
      z = p.z - q.z;
    const l = hypot(x, z);
    if (l >= radius || l < 0.001) return;
    const f = (radius - l) / radius;
    const front = x * sx + z * sz < 0;
    if (front || l < 0.67) {
      const side = x * sz - z * sx >= 0 ? 1 : -1;
      const step = (front ? 1.23 : 0.2) * f * side;
      const push = (f * (l < 0.8 ? 3.8 : 1.14)) / l;
      sx += x * push + (step * dz) / d;
      sz += z * push - (step * dx) / d;
      urgent ||= l < 0.72;
    }
  }
  if (!p.shuttle) {
    for (const q of near) {
      if (q === p || abs(q.x - p.x) > 2.1 || abs(q.z - p.z) > 2.1 || abs(q.yGround - p.yGround) > 1.6)
        continue;
      avoid(q, q.legLength ? 1.91 : 1.17);
    }
  }
  if (visitor) {
    avoid(view, 1.6);
    const head = wrap(p.yaw - bearing(p, view));
    if (abs(head) < 1.32) p.look = clamp(-0.64, head, 0.64);
  }
  const speed = danger ? 2.23 : p.speed * (urgent ? 0.73 : 1);
  const angle = atan2(sx, sz);
  const step = min(d, dt * speed);
  const bridge = onBridge(p);
  for (const offset of [0, 0.63, -0.63, 1.19, -1.19]) {
    const a = angle + offset;
    const x = p.x + sin(a) * step,
      z = p.z + cos(a) * step;
    if (bridge && abs(z) > 5.25) continue;
    if (p.home?.mix === 'dock' && (x < 369.4 || x > 388 || z < -38.85 || z > -25.45)) continue;
    if (p.home?.face && z > -3.85 && !danger) continue;
    if (p.home?.mix === 'farm' && (x < p.home.x0 || x > p.home.x1 || z < p.home.z0 || z > p.home.z1))
      continue;
    if (!p.shuttle && crowd.closed(x, z)) continue;
    if (bridge && !danger && central(x, z) && !central(p.x, p.z)) continue;
    if (d < hypot(tx - x, tz - z) && !urgent && !danger) continue;
    p.stuck = 0;
    p.x = x;
    p.z = z;
    facing(p, a, dt, 7.5);
    p.phase += (step * 5.64) / p.s;
    return;
  }
  p.stuck = (p.stuck || 0) + dt;
  if (p.stuck > 0.24) {
    p.walking = false;
    p.wait = urgent ? 0.52 : 0.14;
    p.interest = null;
  }
}

function work(p, t, view, dt) {
  if (answer(p, t, view, dt)) return;
  const cycle = (t + p.seed) % 7;
  const nod = pulse(cycle, 0.2, 1.23);
  const reach = pulse(cycle, 1.58, 3.3);
  const scan = sin(t * 0.83 + p.seed);
  p.nod = 0.16 * nod;
  p.gesture = 0.84 * reach;
  p.lean = 0.09 * reach;
  if (p.guide) {
    const d = dist2(p, view);
    if (p.reunited && !p.addressed) {
      // The siblings take turns greeting each other beside the pair of fish lanterns.
      const reply = 0.5 + 0.5 * sin(t * 2.3) * p.reunited;
      const dir = -PI / 2 + p.reunited * (0.69 + 0.12 * scan);
      facing(p, dir + (p.role === 'porter' ? 0.29 : 0), dt, 3.5);
      p.look = -p.reunited * (0.35 + 0.19 * reply);
      p.gesture = 0.8 * reply;
      p.nod = 0.19 * (1 - reply);
      p.lean = 0.05 * reply;
    } else if (d < 30 && abs(view.y - p.yGround) < 3) {
      const target = bearing(p, view);
      facing(p, target + (p.role === 'porter' ? 0.46 : 0), dt, 2.9);
      p.look = clamp(-0.67, wrap(p.yaw - target), 0.67);
      p.gesture = max(p.gesture, pulse(cycle, 3.6, 5.38));
      p.lean += 0.095 * nod;
    } else {
      p.look = undefined;
      facing(p, p.origYaw + 0.39 * scan, dt, 1.5);
    }
  } else if (p.parent) {
    // 船上以母船为基准。艄公推篙，帮工依摇橹节拍俯身、收手。
    const stroke = p.parent.userData.oar?.rotation.y;
    const force = stroke === undefined ? sin(t * 2.46 + p.seed) : stroke / 0.55;
    p.lean = 0.13 + 0.15 * force;
    p.nod = 0.095 * force;
    p.gesture = 0.59 + 0.37 * force;
  } else if (p.task === 'haul') {
    p.lean = 0.29 + 0.12 * sin(2.3 * t + p.seed * 0.05);
    p.gesture = 1.075 + 0.785 * (p.lean - 0.29);
    p.nod = 0.16;
  } else {
    const nearby = dist2(p, view) < 13 && abs(view.y - p.yGround) < 2.5;
    const target = nearby ? bearing(p, view) : p.origYaw + 0.43 * scan;
    if (p.task === 'watch') {
      p.z = -1.2 + 3.35 * sin(t * 0.31);
      p.walking = abs(cos(t * 0.31)) > 0.12;
      p.phase += abs(cos(t * 0.31)) * dt * 5.75;
      facing(p, cos(t * 0.31) > 0 ? -0.3 : -PI + 0.3, dt, 5);
    } else facing(p, target, dt, 2.3);
  }
}

export function updateStreet(crowd, t, dt, view, heightAt) {
  const active = crowd.street;
  active.length = 0;
  const range = min(76, crowd.range * 0.5);
  const bridgeActive = abs(view.x - 436) < 100 && abs(view.z) < 100 && crowd.bridgeTraffic;
  for (const p of crowd.people) {
    if (p.shop?.interior || p.shop?.kind === 'gallery') continue;
    const nearBridge = bridgeActive && p.x > 372 && p.x < 500 && abs(p.z) < 7;
    if (!nearBridge && (abs(p.x - view.x) > range || abs(p.z - view.z) > range)) continue;
    p.yGround = p.fixedY ?? heightAt(p.x, p.z);
    if (p.parent && !p.legLength && p.role !== 'rider') work(p, t, view, dt);
    if (p.parent && !p.legLength) continue;
    active.push(p);
    if (!p.home && !p.shuttle && !p.external && !p.shop && !p.parent) work(p, t, view, dt);
  }
  for (const p of active) {
    if (p.home || p.shuttle) advance(p, dt, t, crowd, view, active);
  }
}
