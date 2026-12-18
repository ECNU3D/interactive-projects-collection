// Board coordinates increase east and south. Directions are N, E, S, W.
const W = 7, H = 5;
const dx = [0, 1, 0, -1], dy = [-1, 0, 1, 0];
const source = (x, y) => ({ x, y, type: 'source', dir: 1 });
const star = (x, y) => ({ x, y, type: 'star' });
const wall = (x, y) => ({ x, y, type: 'wall' });
const mirror = (x, y, slash) => ({ x, y, type: 'mirror', slash });
const split = (x, y, slash) => ({ x, y, type: 'split', slash });

export const levels = [
  {
    name: '天台初光',
    cells: [
      source(0, 3), mirror(2, 3, true), mirror(2, 1, false),
      mirror(5, 1, true), star(5, 3), wall(0, 1),
    ],
  },
  {
    // The lit lamp must ultimately receive the straight branch from its right.
    name: '两路星光',
    cells: [
      source(0, 2), split(3, 2, true),
      mirror(3, 0, true), mirror(6, 2, false), mirror(6, 0, false),
      mirror(3, 4, false), mirror(1, 4, true),
      star(1, 0), star(5, 0), wall(2, 0), wall(6, 4),
    ],
  },
  {
    // The southeast loop returns to a splitter. All three solved paths cross.
    name: '三星共鸣',
    cells: [
      source(0, 2), split(1, 2, false), split(5, 2, true),
      mirror(1, 0, false), mirror(4, 0, true), mirror(4, 3, true),
      mirror(5, 4, false), mirror(2, 4, false), mirror(2, 1, false),
      mirror(6, 2, false), mirror(6, 0, true), mirror(6, 4, true),
      star(0, 3), star(3, 1), star(5, 0), wall(0, 0), wall(1, 4),
    ],
  },
];

const rotatable = cell => cell.type === 'mirror' || cell.type === 'split';

// Each bit is indexed by the original cells array, including static pieces.
export function trace(level, bits = 0) {
  const { cells } = level;
  const at = new Int16Array(W * H).fill(-1);
  const queue = [], rays = [], lit = new Set();
  let lamps = 0;
  cells.forEach((c, id) => {
    at[c.x + c.y * W] = id;
    if (c.type === 'star') lamps++;
    if (c.type === 'source') queue.push([c.x, c.y, c.dir]);
  });
  // Four outgoing edges per tile. A crossing is fine, a repeated edge is a loop.
  const sent = new Uint8Array(W * H);
  for (let n = 0; n < queue.length; n++) {
    const [x, y, d] = queue[n];
    const from = x + y * W;
    if (sent[from] & (1 << d)) continue;
    sent[from] |= 1 << d;
    const tx = x + dx[d], ty = y + dy[d];
    if (tx < 0 || tx >= W || ty < 0 || ty >= H) {
      rays.push({ x, y, tx: x + dx[d] / 2, ty: y + dy[d] / 2 });
      continue;
    }
    rays.push({ x, y, tx, ty });
    const id = at[tx + ty * W], target = cells[id];
    if (!target || target.type === 'split') queue.push([tx, ty, d]);
    if (!target) continue;
    if (target.type === 'star') lit.add(id);
    if (rotatable(target)) {
      const slash = target.slash !== Boolean(bits & (1 << id));
      queue.push([tx, ty, d ^ (slash ? 1 : 3)]);
    }
    // A wall, a lamp or another emitter ends this branch.
  }
  return { rays, lit: [...lit], solved: lamps > 0 && lit.size === lamps };
}

// Only 8, 64 and 2048 configurations respectively. Search lazily on the first
// hint and retain just the winning masks, never the board or the player's path.
const winners = new WeakMap();
function winningMasks(level) {
  if (winners.has(level)) return winners.get(level);
  const masks = [0];
  level.cells.forEach((c, id) => {
    if (rotatable(c)) {
      for (let i = masks.length - 1; i >= 0; i--) masks.push(masks[i] | (1 << id));
    }
  });
  const goals = masks.filter(bits => trace(level, bits).solved);
  winners.set(level, goals);
  return goals;
}

function count(bits) {
  let n = 0;
  for (; bits; bits &= bits - 1) n++;
  return n;
}

export function solution(level, bits = 0) {
  const moves = [];
  const goals = winningMasks(level);
  if (!goals.length) return moves;
  // Each tap toggles exactly one bit, so nearest Hamming distance is optimal.
  const goal = goals.reduce((a, b) => count(a ^ bits) <= count(b ^ bits) ? a : b);
  let diff = bits ^ goal;
  while (diff) {
    // Follow light out from the source. Until a first differing mirror is met
    // the current and solved paths coincide, so some useful mirror is always lit.
    const { rays } = trace(level, bits);
    let next = -1;
    for (const { tx, ty } of rays) {
      next = level.cells.findIndex((c, id) =>
        c.x === tx && c.y === ty && rotatable(c) && (diff & (1 << id)));
      if (next >= 0) break;
    }
    if (next < 0) break;
    moves.push(next);
    bits ^= 1 << next;
    diff ^= 1 << next;
  }
  return moves;
}
