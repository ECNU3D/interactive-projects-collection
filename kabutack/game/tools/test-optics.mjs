import assert from 'node:assert/strict';
import { levels, trace, solution } from '../src/optics.js';

// Check all four directions against a literal reflection table. A splitter
// keeps the forward branch, whereas a mirror should turn the entire beam.
const offsets = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const slashOut = [1, 0, 3, 2], backslashOut = [3, 2, 1, 0];
const lamps = offsets.map(([x, y]) => ({ type: 'star', x: x + 3, y: y + 2 }));
for (const type of ['split', 'mirror']) {
  for (const [dir, [x, y]] of offsets.entries()) {
    const cells = [
      { type: 'source', dir, x: 3 - x, y: 2 - y },
      { type, x: 3, y: 2, slash: true },
      ...lamps,
    ];
    cells[2 + ((dir + 2) % 4)] = { type: 'wall', x: 0, y: 0 };
    const straight = type === 'split' ? [dir + 2] : [];
    assert.deepEqual(trace({ cells }).lit, [...straight, slashOut[dir] + 2]);
    assert.deepEqual(trace({ cells }, 2).lit, [...straight, backslashOut[dir] + 2]);
  }
}

// Multiple incoming beams count once. Neither light nor a hint crosses a wall.
const emitter = { type: 'source', x: 0, y: 0, dir: 1 };
const lamp = { type: 'star', x: 2, y: 0 };
const blocked = { cells: [emitter, { type: 'wall', x: 1, y: 0 }, lamp] };
assert.equal(trace(blocked).rays.length, 1);
assert.equal(trace(blocked).solved, false);
assert.deepEqual(solution(blocked), []);
const fromBoth = { cells: [emitter, lamp, { type: 'source', x: 4, y: 0, dir: 3 }] };
assert.deepEqual(trace(fromBoth).lit, [1]);
assert.equal(trace(fromBoth).rays.length, 4);
const crossed = { cells: [
  { ...emitter, y: 2 }, { ...emitter, dir: 2, x: 3 },
  { ...lamp, x: 6, y: 2 }, { ...lamp, x: 3, y: 4 },
] };
assert.equal(trace(crossed).solved, true);
assert.equal(trace(crossed).rays.length, 10);
const edge = trace({ cells: [{ ...emitter, dir: 3 }] });
assert.deepEqual(edge.rays, [{ x: 0, y: 0, tx: -.5, ty: 0 }]);

for (const [index, level] of levels.entries()) {
  const { cells } = level;
  const before = JSON.stringify(level);
  const flip = [], lamps = [];
  const occupied = new Set();
  const states = [0];
  for (const [i, c] of cells.entries()) {
    assert.ok(c.x >= 0 && c.x < 7 && c.y >= 0 && c.y < 5);
    assert.ok(!occupied.has(c.y * 7 + c.x));
    occupied.add(c.y * 7 + c.x);
    if (c.type === 'star') lamps.push(i);
    if (c.type === 'mirror' || c.type === 'split') {
      flip.push(i);
      states.push(...states.map(s => s | (1 << i)));
    }
  }
  assert.equal(lamps.length, index + 1);
  assert.equal(trace(level).lit.length, [0, 1, 1][index]);
  const result = new Map();
  const distance = new Map(), queue = [];
  for (const bits of states) {
    const path = trace(level, bits);
    result.set(bits, path);
    const { rays, lit, solved } = path;
    const edges = new Set(rays.map(r => [r.x, r.y, r.tx, r.ty].join(',')));
    assert.equal(edges.size, rays.length);
    assert.ok(edges.size <= 7 * 5 * 4);
    for (const r of rays) {
      assert.ok(r.tx === r.x || r.ty === r.y);
      const length = Math.abs(r.x - r.tx) + Math.abs(r.y - r.ty);
      assert.ok(length === 1 || length === .5);
    }
    assert.equal(new Set(lit).size, lit.length);
    assert.ok(lit.every(id => lamps.includes(id)));
    assert.equal(solved, lit.length === lamps.length);
    if (solved) {
      queue.push(bits);
      distance.set(bits, 0);
    }
  }
  // Compute the true minimum independently, by a breadth-first flood starting
  // from all winning states rather than using the hint solver's bit distance.
  const goalCount = queue.length;
  for (let i = 0; i < queue.length; i++) {
    const state = queue[i];
    for (const id of flip) {
      const adjacent = state ^ (1 << id);
      if (distance.has(adjacent)) continue;
      distance.set(adjacent, distance.get(state) + 1);
      queue.push(adjacent);
    }
  }
  assert.equal(distance.size, states.length);
  assert.equal(distance.get(0), [2, 4, 8][index]);
  for (const state of states) {
    const plan = solution(level, state);
    assert.equal(plan.length, distance.get(state));
    let bits = state;
    for (const id of plan) {
      assert.ok(flip.includes(id));
      const { x, y } = cells[id];
      assert.ok(result.get(bits).rays.some(ray => ray.tx === x && ray.ty === y));
      bits ^= 1 << id;
    }
    assert.ok(result.get(bits).solved);
  }
  assert.equal(JSON.stringify(level), before);
  console.log(level.name, states.length, 'positions checked,', goalCount,
    'winning positions,', distance.get(0), 'moves from start');
}

// A beam loops from the last row to the splitter and rejoins its own branch.
const loop = trace(levels[2]);
assert.ok(loop.rays.some(r => r.x === 5 && r.y === 3 && r.tx === 5 && r.ty === 2));
assert.equal(loop.rays.length, 15);
console.log('PASS all optical layouts, shortest hints, reflection, splitting and cycles');
