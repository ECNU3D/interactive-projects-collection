import assert from 'node:assert/strict';
import { createMatch } from '../src/match.js';
import { impactClock, hitPause, contactPhase } from '../src/combat.js';

// This lane runs between the middle pads and the nearest row of crates.
// Keep the rest of the team still and measure actual position changes.
function fixture(hz, powered = false, armored = false) {
  const events = [];
  const match = createMatch((type, target, source) => events.push([type, target, source]));
  const [attacker, , defender] = match.players;
  for (const bot of match.players.slice(1)) bot.brainCd = 100;
  Object.assign(attacker, { x: -2, z: -10.5, yaw: Math.PI / 2 });
  Object.assign(defender, { x: 0, z: -10.5 });
  if (powered) match.step(1 / hz, { transform: true });
  if (armored) Object.assign(defender, { super: true, superTime: 20, energy: 0 });
  const step = input => match.step(1 / hz, input);
  function run(seconds, input) {
    for (let i = 0; i < Math.round(seconds * hz); i++) step(input);
  }
  function contact(command, expected) {
    events.length = 0;
    step(command);
    for (let i = 0; i < hz * .25 && !events.some(e => e[0] === expected); i++) step();
    const hits = events.filter(([type]) => ['guard', 'hit', 'deflect'].includes(type));
    assert.deepEqual(hits, [[expected, defender.id, attacker.id]]);
  }
  return { match, attacker, defender, events, step, run, contact };
}

function speed(hz, powered, carrying, dash) {
  const { match, attacker, defender, run, step } = fixture(hz, powered);
  defender.x = 10;
  if (carrying) match.star.owner = attacker.id;
  run(.5, { x: 1 });
  const start = attacker.x;
  step({ x: 1, dash });
  run(.1, { x: 1 });
  assert.equal(match.star.owner, carrying ? attacker.id : -1);
  return (attacker.x - start) / (.1 + 1 / hz);
}

function punch(hz, powered, armored, onCooldown = false) {
  const { match, defender, events, contact, run } = fixture(hz, powered, armored);
  match.star.owner = defender.id;
  if (onCooldown) {
    contact({ attack: true }, 'guard');
    run(.8);
    assert.ok(defender.armorCd > 0 && !defender.shield);
  }
  const start = defender.x;
  contact({ attack: true }, 'hit');
  assert.equal(match.star.owner, -1);
  assert.equal(events.filter(e => e[0] === 'drop').length, 1);
  const stagger = defender.stagger;
  run(.9);
  assert.equal(defender.stagger, 0);
  assert.equal(defender.y, 0);
  assert.equal(events.filter(e => e[0] === 'hit').length, 1);
  return { distance: defender.x - start, stagger };
}

function guard(hz, command) {
  const { match, attacker, defender, events, contact, run } = fixture(hz, false, true);
  match.star.owner = defender.id;
  // The defender is mid-swing facing away from the attacker.
  Object.assign(defender, { attack: .9, yaw: Math.PI / 2 });
  contact(command, 'guard');
  assert.ok(defender.attack > 0 && defender.guard > 0);
  if (command.dash) {
    assert.equal(attacker.dash, 0);
    assert.ok(attacker.vx < 0);
  }
  assert.equal(defender.stagger, 0);
  assert.equal(defender.hit, 0);
  assert.equal(match.star.owner, defender.id);
  assert.ok(!events.some(e => e[0] === 'drop'));
  assert.ok(Math.abs(defender.armorCd - 4) < .01);
  // Keep the claw across the pitch while the guard recharges.
  match.star.owner = 1;
  run(3.9);
  assert.ok(defender.armorCd > 0);
  run(.2);
  assert.equal(defender.armorCd, 0);
  Object.assign(attacker, { x: defender.x - 2, z: defender.z });
  contact({ attack: true }, 'guard');
}

for (const hz of [60, 120]) {
  for (const carrying of [false, true]) {
    const measure = powered => [false, true].map(dash => speed(hz, powered, carrying, dash));
    const [walk, dash] = measure(false);
    const [fastWalk, fastDash] = measure(true);
    assert.ok(Math.abs(fastWalk / walk - 1.5) < .01);
    assert.ok(Math.abs(fastDash / dash - 1.3) < .01);
    console.log(hz + ' Hz ' + (carrying ? 'carrying' : 'free'),
      'run', walk.toFixed(2), fastWalk.toFixed(2), 'dash', dash.toFixed(2), fastDash.toFixed(2), 'm/s');
  }
  guard(hz, { attack: true });
  guard(hz, { x: 1, dash: true });
  const ordinary = punch(hz, false, false);
  const heavy = punch(hz, true, false);
  const resisted = punch(hz, false, true, true);
  const clash = punch(hz, true, true);
  assert.ok(ordinary.distance > 1.5);
  assert.ok(heavy.distance / ordinary.distance > 1.75 && heavy.distance / ordinary.distance < 2.4);
  assert.ok(heavy.stagger > ordinary.stagger);
  assert.ok(resisted.distance > 0 && resisted.distance < ordinary.distance * .6);
  assert.ok(resisted.stagger < ordinary.stagger);
  assert.ok(clash.distance > resisted.distance && clash.distance < heavy.distance);
  console.log(hz + ' Hz knockback (m), stagger (ms)',
    Object.fromEntries(Object.entries({ ordinary, heavy, resisted, clash })
      .map(([name, result]) => [name, [+result.distance.toFixed(2), result.stagger * 1000]])));
}

// The clock is driven by real time, before steps are split for physics.
for (const hz of [30, 60, 120, 144]) {
  const clock = impactClock();
  for (const kind of ['punch','dash','heavy','ram','smash','knock','guard']) {
    clock.hit(kind);
    assert.ok(clock.frozen);
    const before = hitPause[kind];
    let advanced = 0;
    for (let i=0; i<hz; i++) advanced += clock.consume(1/hz);
    assert.ok(Math.abs(advanced - (1-before)) < 1e-8);
    assert.ok(!clock.frozen);
  }
  clock.hit('punch');
  clock.hit('heavy');
  clock.hit('guard');
  assert.equal(clock.consume(.1),0);
  assert.ok(Math.abs(clock.consume(.05)-.038)<1e-8);
  clock.hit('guard');
  clock.reset();
  assert.equal(clock.consume(.05),.05);
  const {attacker, defender, run, step, events} = fixture(hz);
  step({attack:true});
  run(.08);
  assert.ok(attacker.attack>contactPhase);
  assert.equal(defender.hit,0);
  run(.09);
  assert.ok(defender.hit>0);
  assert.equal(events.filter(e=>e[0]==='hit').length,1);
}
console.log('PASS contact timing, hit stop duration and overlapping impacts');
