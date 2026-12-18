import assert from 'node:assert/strict';
import {
  boats,
  course,
  opponent,
  replay,
  RaceBook,
  skipper,
  step,
  HZ,
  PROW,
  today,
} from '../js/regattaRules.js';

// Compare a full year of paired courses. Ghost scores must come from the
// inputs, even if a stored score or part of the tape was altered.
const seen = new Set();
for (let i = 0; i < 365; i++) {
  const date = new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10);
  const route = course(date);
  assert.deepEqual(route, course(date));
  assert.equal(route.length, 10);
  assert.equal(route.filter((g) => g.silk).length, 3);
  for (const g of route) {
    assert.ok(Math.abs(g.gold - g.jade) >= 5);
    for (const x of [g.gold, g.jade]) assert.ok(x >= 410 && x <= 420);
  }
  seen.add(JSON.stringify(route));
  const target = opponent(route, true);
  assert.deepEqual(replay({ ...target, score: 1e12 }, route), target);
  assert.equal(replay({ ...target, tape: target.tape.slice(1) }, route), null);
}
assert.equal(seen.size, 365);
const fixed = course('');
for (const bad of [null, {}, { hull: 0, tape: '9' }, { hull: 3, tape: '1'.repeat(2000) }])
  assert.equal(replay(bad, fixed), null);
for (const [i, b] of boats.entries()) {
  const run = skipper(i);
  step(run, fixed, 0, true);
  assert.equal(run.wind, 0);
  assert.equal(run.boost, b.duration * HZ - 1);
  for (let j = 1; j < b.duration * HZ; j++) step(run, fixed, 0, true);
  assert.equal(run.boost, 0);
  assert.equal(run.gates[0].points, 200 + b.bull);
  while (!run.finished) step(run, fixed, 0, false);
  assert.equal(run.gates.length, 10);
  assert.ok(run.gates.some((g) => g.kind === 'miss'));
  assert.equal(run.score, run.bonus + run.gates.reduce((a, g) => a + g.points, 0));
  assert.deepEqual(replay(run, fixed), run);
}
const row = [{ z: 58 - PROW, gold: 415, jade: 410, silk: true }];
const gold = skipper(1);
step(gold, row, 0, true);
assert.equal(gold.score, 420);
const jade = skipper(0);
jade.x = 410;
step(jade, row, 0, false);
assert.equal(jade.wind, 2);
assert.equal(jade.score, 80);
const book = new RaceBook();
assert.ok(book.temporary); // no DOM storage
const baseline = opponent(fixed, false);
assert.ok(book.record('', baseline));
assert.ok(!book.record('', baseline));
assert.deepEqual(book.best(''), baseline);
assert.equal(book.best(today()), null);
console.log('365 daily courses, replay integrity, timing, scoring and temporary records passed');
