// 店内与街边人物都以木构、柜台、摊桌的实际位置为准。
// 坐标沿店铺局部 x 横移，沿局部 +z 走向街道。每家店独立排班。
import { shopBays, marketStalls } from './buildings.js';
import { stops } from './cases.js';
import { answer } from './peopleStreet.js';

const { PI, sin, cos } = Math;
const taverns = new Set([270, 330, 344, 506, 528, 541, 768]);
const offices = new Set([680, 700, 796, 814, 872, 924]);
const tint = [0xd2c8a8, 0x859489, 0x8799a8, 0xcd945f, 0xb6745b, 0x69968c];
const patrons = ['townsman', 'woman', 'scholar', 'farmer', 'worker'];
const staff = ['townsman', 'worker', 'woman', 'keeper', 'worker', 'townsman', 'merchant'];

function move(from, yaw, side, forward) {
  return {
    x: from.x + cos(yaw) * side + sin(yaw) * forward,
    z: from.z - sin(yaw) * side + cos(yaw) * forward,
    y: from.y,
  };
}

function available(at, people, blocked) {
  if (blocked(at.x, at.z)) return false;
  if (stops.some((g) => at.x > g.x - 4.9 && at.x < g.x + 1.4 && Math.abs(at.z - g.z) < 1.55)) return false;
  // 留出十千脚店出菜路线、税务所的货包和西岸两条背粮通道。
  if (at.x > 503 && at.x < 522 && Math.abs(at.z + 7.6) < 1.1) return false;
  if (at.x > 673 && at.x < 677.5 && Math.abs(at.z - 12.5) < 1.6) return false;
  if (at.x > 368 && at.x < 395 && at.z < -24 && at.z > -40) return false;
  return !people.some((q) => Math.abs(q.x - at.x) < 1 && (q.x - at.x) ** 2 + (q.z - at.z) ** 2 < 0.85);
}

// 生成一对买卖双方时共享时间偏移，避免全街同步做动作。
function workplace(place) {
  const key = Math.abs(Math.round(93 * place.x + 311 * place.z));
  const speed = 0.84 + (key % 11) * 0.028;
  return { place, key, speed, offset: (key % 241) * 0.072, paired: false };
}

export function populateShops(people, makePerson, blocked) {
  function add(job, role, kind, from, to = from) {
    const { place, key } = job;
    const p = makePerson(role, from.x, from.z);
    const interior = kind === 'shop' || kind === 'assistant';
    const salt = key + people.length;
    const distance = Math.hypot(to.x - from.x, to.z - from.z);
    const facing = place.yaw + (kind === 'buyer' ? PI : 0);
    p.shop = { job, kind, from, to, facing, distance, interior };
    if (interior || kind === 'gallery') p.fixedY = from.y;
    p.s = 0.949 + (salt % 8) * 0.012;
    p.color.set(tint[salt % tint.length]);
    p.yaw = facing;
    people.push(p);
    return p;
  }

  for (const place of shopBays) {
    const { x, depth, width, bays, yaw, galleries } = place;
    const job = workplace(place);
    const { key } = job;
    const river = Math.abs(sin(yaw)) > 0.9;
    const large = width >= 12;
    const tavern = taverns.has(x);
    const main = large || place.kind === 'Silk' || place.kind === 'Herbs' ? 1 : key % 3;
    const owner = offices.has(x)
      ? 'keeper'
      : tavern
        ? 'server'
        : river
          ? ['keeper', 'worker'][key % 2]
          : staff[key % staff.length];
    add(job, owner, 'shop', bays[main]);

    // 柜后是一条连续的通道。伙计只走自己一侧，不穿过掌柜或立柱。
    if (large || tavern || key % 3 === 0) {
      const side = main === 0 ? 1 : -1;
      const start = bays[1 + side];
      const end = main === 1 ? move(bays[1], yaw, side * 1.32, 0) : bays[1];
      add(job, key % 2 || depth < 8 ? 'worker' : 'townsman', 'assistant', start, end);
      if (large) add(job, tavern ? 'keeper' : 'woman', 'shop', bays[2]);
    }

    // 商铺朝街的顾客只占用有足够净空的柜前位置。河岸留给码头运输。
    if (!river && (large || key % 3 !== 1)) {
      const side = key % 2 ? 1 : -1;
      const near = move(bays[main], yaw, 0.45 * side, depth * 0.17 + 1.085);
      if (available(near, people, blocked)) {
        const far = move(near, yaw, 0.44 * side, 1.43);
        const clear =
          available(far, people, blocked) && available(move(near, yaw, 0.22 * side, 0.715), people, blocked);
        add(job, patrons[key % patrons.length], 'buyer', near, clear ? far : near);
        job.paired = true;
      }
    }
    // 挑台随主楼详细构件出现和消失，远模没有可站立的木板。
    galleries.forEach((row, i) => {
      if (!large && (key + i) % 3 === 0) return;
      const a = (key + i) % 2 ? 0 : 2;
      add(job, (i + key) % 2 ? 'scholar' : 'woman', 'gallery', row[a]);
      if (large) add(job, 'townsman', 'gallery', row[1]);
    });
  }

  for (const place of marketStalls) {
    if (place.x === 840 || place.x === 858) continue; // 饮子摊和卦师已有专人。
    const job = workplace(place);
    const bridge = Math.abs(place.z) < 5;
    const side = job.key % 2 ? 0.39 : -0.39;
    for (const dx of [side, -side, 0]) {
      const at = move(place, place.yaw, dx, bridge ? -0.958 : -1.06);
      if (!available(at, people, blocked)) continue;
      add(job, ['townsman', 'woman', 'worker'][job.key % 3], 'stall', at);
      break;
    }
  }
}

function ease(t, start, end) {
  const f = Math.max(0, Math.min(1, (t - start) / (end - start)));
  return f * f * (3 - 2 * f);
}

function pulse(t, a, b, edge = 0.5) {
  return ease(t, a, a + edge) - ease(t, b - edge, b);
}

function alongRoute(p, u, turn, distanceFraction) {
  const { from, to, facing, distance } = p.shop;
  p.x = from.x + (to.x - from.x) * u;
  p.z = from.z + (to.z - from.z) * u;
  p.phase = p.seed + (distance * distanceFraction * 5.64) / p.s;
  p.walking = u > 0.001 && u < 0.999;
  p.yaw = facing + turn;
}

// 角色动作以经过时间为准，镜头回到街角时可以直接恢复；不在屏幕外逐步模拟。
export function animateShop(p, t, viewer, range, dt = 1 / 60) {
  const { job, kind, facing, distance, interior } = p.shop;
  const { place, key, speed, offset, paired } = job;
  const dx = viewer.x - place.x,
    dz = viewer.z - place.z;
  const limit = place.range ? Math.min(85, place.range * range - 1.1) : 66 * range;
  if (dx * dx + dz * dz > limit * limit) return false;
  const front = dx * sin(place.yaw) + dz * cos(place.yaw);
  if (kind !== 'stall' && front < place.depth * 0.34) return false;

  if (answer(p, t, viewer, dt)) return true;
  // 顾客被叫住后，掌柜继续按同一节拍答话；取货伙计有各自的路线。
  const delay = kind === 'buyer' || kind === 'shop' ? job.delay : p.shop.delay;
  const clock = ((t - (delay || 0)) * speed + offset) % 17;
  const wave = sin(t * 1.41 + p.seed);
  const offer = pulse(clock, 2.8, 5.35) + 0.81 * pulse(clock, 7.65, 9.4);
  const request = pulse(clock, 5.33, 7.67) + 0.65 * pulse(clock, 9.46, 10.91);
  p.yaw = facing;
  p.lean = 0;
  p.nod = 0;
  p.gesture = 0;
  if (kind === 'assistant') {
    // 两侧取货，沿柜台走向中间，再转向后架。
    const u = ease(clock, 1, 5) - ease(clock, 10, 14);
    const dir = Math.sign(
      (p.shop.to.x - p.shop.from.x) * cos(facing) - (p.shop.to.z - p.shop.from.z) * sin(facing),
    );
    const turn =
      ((dir * PI) / 2) *
      (ease(clock, 0.3, 1) + ease(clock, 5, 5.91) + ease(clock, 9.1, 10) + ease(clock, 14, 14.87));
    alongRoute(p, u, turn, clock < 10 ? u : 2 - u);
    p.gesture = 0.92 * pulse(clock, 6.4, 8.8);
    p.lean = 0.075 * p.gesture;
  } else if (kind === 'buyer') {
    if (distance > 0) {
      const u = 1 - ease(clock, 0.4, 2.67) + ease(clock, 11.65, 14.1);
      const side = Math.sign(
        (p.shop.to.x - p.shop.from.x) * cos(facing) - (p.shop.to.z - p.shop.from.z) * sin(facing),
      );
      const turn = PI * pulse(clock, 10.81, 16.96, 0.96) - 0.295 * side;
      alongRoute(p, u, turn, clock < 10 ? 1 - u : 1 + u);
    }
    p.gesture = 0.87 * request;
    p.nod = 0.17 * pulse(clock, 4.16, 5.25) + 0.17 * pulse(clock, 8.57, 9.72);
    p.lean = 0.058 * request;
  } else if (kind === 'gallery') {
    p.nod = 0.11 + 0.07 * wave;
    p.lean = 0.09 * offer;
    p.yaw += 0.45 * sin(0.48 * t + p.seed);
    p.gesture = 0.88 * request;
  } else {
    // 行人或玩家走近柜台时主人转向来者，停步招呼。
    const guest = job.guest;
    const targetGuest =
      guest && guest.interest === p && !guest.walking && Math.hypot(viewer.x - p.x, viewer.z - p.z) > 3;
    const ax = (targetGuest ? guest.x : viewer.x) - p.x,
      az = (targetGuest ? guest.z : viewer.z) - p.z;
    const across = ax * cos(facing) - az * sin(facing);
    const forward = ax * sin(facing) + az * cos(facing);
    const watching =
      (1 - ease(Math.hypot(ax, az), 3, 6)) *
      ease(forward, 0, 1) *
      (targetGuest ? 1 : 1 - ease(Math.abs(viewer.y - (p.fixedY ?? place.y) - 1.55), 0.75, 2.3));
    const survey = paired ? 0.16 * (key % 2 ? 1 : -1) : 0.31 * sin(0.62 * t + p.seed);
    const target = Math.atan2(across, forward);
    p.yaw += survey + (Math.max(-0.88, Math.min(0.88, target)) - survey) * watching;
    p.gesture = targetGuest
      ? 0.9 - 0.83 * guest.gesture
      : Math.max(offer, 0.66 * watching * (0.65 + 0.35 * wave));
    p.lean = 0.072 * p.gesture;
    p.nod = 0.13 * pulse(clock, 5.3, 6.4) + (interior ? 0.21 * pulse(clock, 12.42, 16.21, 1.05) : 0);
  }
  if (p.shop.recover) {
    const angle = p.shop.recover.yaw - p.yaw;
    p.yaw += Math.atan2(sin(angle), cos(angle)) * (1 - ease(t - p.shop.recover.start, 0, 0.43));
    if (t - p.shop.recover.start > 0.43) p.shop.recover = null;
  }
  return true;
}
