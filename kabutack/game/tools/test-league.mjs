import assert from 'node:assert/strict';
import { createMatch } from '../src/match.js';

const dt = 1 / 60;
const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-7, actual + ' != ' + expected);
function fixture(options) {
  const events = [];
  const m = createMatch((type, id, from) => events.push([type, id, from]), options);
  const freezeBots = () => m.players.forEach(p => p.brainCd = 200);
  freezeBots();
  function run(n) {
    for (let k = 0; k < n; k++) m.step(dt);
  }
  function goal(t) {
    Object.assign(m.players[2 * t], { x: 0, z: t ? -24 : -2 });
    m.star.owner = 2 * t;
    m.step(dt);
    freezeBots();
  }
  const count = name => events.filter(([type]) => type === name).length;
  return { m, events, run, goal, count };
}

// The timed format can play well beyond the old five kickoffs.
{
  const { m, goal, count, events } = fixture({ mode: 'rush' });
  assert.equal(m.remaining, 60);
  for (let k = 0; k < 12; k++) {
    goal(k % 3 ? 1 : 0);
    assert.equal(m.winner, -1);
    assert.ok(Number.isFinite(m.star.x));
  }
  assert.deepEqual(m.score, [4, 8]);
  while (m.time < 60 && m.winner < 0) m.step(.127);
  assert.equal(m.winner, 1);
  assert.equal(m.remaining, 0);
  near(m.time, 60);
  assert.equal(count('score'), 12);
  assert.equal(count('timeout'), 1);
  assert.deepEqual(events.at(-1), ['timeout', 2, 1]);
  const frozen = JSON.stringify(m);
  m.step(.25, { transform: true });
  assert.equal(JSON.stringify(m), frozen);
}

// Full time, a buzzer beater that ties, and one that only trims the deficit.
{
  const { m, run, goal, count } = fixture({ mode: 'rush' });
  run(3599);
  m.score[0] = 1;
  goal(1);
  assert.ok(m.overtime);
  assert.equal(m.winner, -1);
  assert.equal(count('overtime'), 1);
  assert.equal(count('timeout'), 0);
  goal(0);
  assert.deepEqual(m.score, [2, 1]);
  assert.equal(m.winner, 0);
  assert.equal(count('score'), 2);
}
{
  const { m, run, goal, count } = fixture({ mode: 'rush' });
  run(3599);
  m.score[1] = 2;
  goal(0);
  assert.equal(m.winner, 1);
  assert.equal(count('score'), 1);
  assert.equal(count('timeout'), 0);
}
{
  const { m, run, goal, count } = fixture({ mode: 'rush' });
  run(3599);
  m.step(.01);
  m.star.owner = 1;
  m.step(.02, {}, null);
  near(m.time, 3599 * dt + .03);
  assert.equal(m.star.owner, 1);
  assert.equal(count('overtime'), 1);
  goal(1);
  assert.equal(m.winner, 1);
}

// The two players can call, receive and switch on either side of the court.
for (const id of [0, 1, 2, 3]) {
  const { m, run, count, events } = fixture({ mode: 'relay', versus: true, level: 'hard' });
  assert.equal(m.level, 'normal');
  if (id < 2) m.controlled = id;
  else m.rival = id;
  const z = id < 2 ? -2 : -24;
  Object.assign(m.players[id ^ 1], { x: -.9, z });
  Object.assign(m.players[id], { x: .9, z });
  m.star.owner = id ^ 1;
  run(10);
  assert.equal(count('needPass'), 1);
  assert.equal(count('score'), 0);
  m.step(.2, { pass: id < 2 }, { pass: id >= 2 });
  assert.equal(count('throw'), 1);
  assert.deepEqual(events.find(([e]) => e === 'link'), ['link', id, id ^ 1]);
  assert.equal(m.score[id >> 1], 1);
  assert.equal(m.stats[id >> 1].passes, 1);
  assert.equal(m.star.owner, -1);
  assert.equal(m.relayReady, false);
}

function pass(interceptor = false) {
  const f = fixture({ mode: 'relay', versus: true });
  const { m } = f;
  Object.assign(m.players[0], { x: -3, z: -13 });
  Object.assign(m.players[1], { x: 3, z: -13 });
  if (interceptor) Object.assign(m.players[2], { x: 0, z: -13 });
  m.star.owner = 0;
  m.step(dt, { pass: true });
  return f;
}
{
  const { m, run } = pass(true);
  run(30);
  assert.equal(m.star.owner, 2);
  assert.equal(m.stats[1].steals, 1);
  assert.equal(m.stats[0].passes, 0);
  assert.equal(m.relayReady, false);
}
{
  const { m, run } = pass();
  Object.assign(m.players[1], { x: 10, z: -8 });
  run(50);
  assert.equal(m.star.owner, -1);
  Object.assign(m.players[1], { x: m.star.x, z: m.star.z });
  run(1);
  assert.equal(m.star.owner, 1);
  assert.equal(m.stats[0].passes, 0);
  assert.equal(m.relayReady, false);
}
{
  const { m, run } = pass();
  run(70);
  assert.equal(m.relayReady, true);
  assert.equal(m.stats[0].passes, 1);
  assert.ok(m.stats[0].possession > .8);
  Object.assign(m.players[2], { x: 5, z: -13 });
  m.step(dt, {}, { attack: true });
  run(9);
  assert.equal(m.stats[1].hits, 1);
  assert.equal(m.stats[1].steals, 1);
  assert.equal(m.star.owner, -1);
  assert.equal(m.relayReady, false);
}

// Mirror both players' inputs. Partners share the same movement rules, too.
{
  const m = createMatch(undefined, { versus: true, tactic: 'press', rivalTactic: 'press' });
  const cmd = { x: .7, z: -.3, transform: true, dash: true, jump: true };
  m.step(.25, cmd, { ...cmd, x: -cmd.x, z: -cmd.z });
  m.step(.22);
  for (const i of [0, 1]) {
    const a = m.players[i], b = m.players[i + 2];
    near(a.x, -b.x);
    near(a.z, -26 - b.z);
    near(a.y, b.y);
    near(a.dashCd, b.dashCd);
    near(a.superTime, b.superTime);
  }
  assert.ok(m.players[2].super && m.players[2].air);
}
{
  const m = createMatch(undefined, { tactic: 'press' });
  const [carrier, mate, defender] = m.players;
  Object.assign(carrier, { x: 0, z: -13 });
  Object.assign(mate, { x: 2, z: -10, brainCd: 0, dashCd: 1 });
  Object.assign(defender, { x: 0, z: -16, brainCd: 1 });
  m.star.owner = 0;
  m.step(.1);
  assert.ok(mate.vz < 0, 'move towards the pursuer');
  m.tactic = 'relay';
  m.step(.2);
  assert.ok(mate.vz > 0, 'run ahead for a pass');
}

// Real AI, no injected scores. Check all playlists at two input rates.
for (const hz of [30, 90]) for (const mode of ['classic', 'rush', 'relay']) {
  for (const level of ['easy', 'normal', 'hard']) {
    const m = createMatch(undefined, { mode, level });
    while (m.winner < 0 && m.time < 160) {
      const p = m.players[0], carrying = m.star.owner === p.id;
      const target = carrying ? { x: 0, z: -2 } : m.star;
      const x = target.x - p.x, z = target.z - p.z, d = Math.hypot(x, z);
      m.step(1 / hz, { x, z, dash: d > 3, attack: !carrying && d < 2.3,
        pass: carrying && mode === 'relay' && !m.relayReady });
    }
    assert.ok(m.winner >= 0, [mode, level, hz].join(' '));
    assert.ok(m.score[m.winner] > m.score[1 - m.winner]);
    if (mode === 'rush') assert.ok(m.overtime || Math.abs(m.time - 60) < 1e-7);
    else assert.equal(m.score[m.winner], 3);
    if (mode === 'relay') assert.ok(m.stats[m.winner].passes >= 3);
    assert.ok(m.stats[0].possession + m.stats[1].possession <= m.time + 1e-7);
    assert.ok(m.players.every(p => Number.isFinite(p.x + p.y + p.z)));
  }
}
console.log('PASS timed matches, golden star, relays, turnovers, team stats, local versus, tactics and 18 AI matches');
