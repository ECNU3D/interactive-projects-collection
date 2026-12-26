import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Room, RULES } from '../server/room.js';

function match() {
  const room = new Room('1234', 0);
  room.join('a', '甲', 0);
  room.join('b', '乙', 0);
  return room;
}

// 打完一回合并进入下一阶段，返回新的时间。
function play(room, now, a, b) {
  room.choose('a', room.round, a, now);
  room.choose('b', room.round, b, now);
  room.advance(now + RULES.revealMs);
  return now + RULES.revealMs;
}

test('两个人到齐后开始，先赢三回合获胜', () => {
  const room = match();
  assert.equal(room.phase, 'choosing');
  let now = 1;
  now = play(room, now, 'rock', 'scissors');
  now = play(room, now, 'paper', 'rock');
  now = play(room, now, 'rock', 'rock'); // 平局不计分
  now = play(room, now, 'scissors', 'paper');
  assert.equal(room.phase, 'over');
  assert.equal(room.viewFor('a').matchResult, 'win');
  assert.equal(room.viewFor('b').matchResult, 'lose');
  assert.equal(room.viewFor('a').me.score, 3);
});

test('公布之前看不到对手出了什么', () => {
  const room = match();
  room.choose('a', 1, 'rock', 1);
  const view = room.viewFor('b');
  assert.equal(view.opponent.chosen, true);
  assert.equal(JSON.stringify(view).includes('rock'), false);
  room.choose('b', 1, 'paper', 2);
  assert.equal(room.viewFor('b').opponent.choice, 'rock');
  assert.equal(room.viewFor('b').roundResult, 'win');
});

test('不能改出拳，也不能把迟到的出拳算到下一回合', () => {
  const room = match();
  room.choose('a', 1, 'rock', 1);
  assert.throws(() => room.choose('a', 1, 'paper', 2), { code: 'already_chosen' });
  assert.throws(() => room.choose('b', 1, 'gun', 2), { code: 'bad_choice' });
  room.choose('b', 1, 'rock', 3);
  room.advance(3 + RULES.revealMs);
  assert.equal(room.round, 2);
  assert.throws(() => room.choose('a', 1, 'paper', 4 + RULES.revealMs), { code: 'too_late' });
});

test('超时没出拳的一方输掉回合，两人一直不出拳就结束', () => {
  const room = match();
  room.choose('a', 1, 'rock', 0);
  let now = RULES.chooseMs;
  room.advance(now);
  assert.equal(room.viewFor('a').roundResult, 'win');
  room.advance(now += RULES.revealMs);
  for (let i = 0; i < RULES.maxIdleRounds; i += 1) {
    room.advance(now += RULES.chooseMs);
    room.advance(now += RULES.revealMs);
  }
  assert.equal(room.phase, 'over');
  assert.equal(room.reason, 'idle');
  assert.equal(room.viewFor('a').matchResult, 'draw');
});

test('掉线时暂停倒计时，累计掉线太久判负', () => {
  const room = match();
  room.setOnline('b', false, 1_000);
  room.setOnline('b', true, 21_000);
  assert.equal(room.phase, 'choosing');
  assert.equal(room.remaining, RULES.chooseMs - 1_000);
  room.setOnline('b', false, 21_000); // 前面已经用掉 20 秒
  room.advance(30_999);
  assert.equal(room.phase, 'choosing');
  room.advance(31_000);
  assert.equal(room.phase, 'over');
  assert.equal(room.viewFor('a').matchResult, 'win');
  assert.equal(room.viewFor('b').reason, 'offline');
});

test('中途离开判负，两人都同意才再来一局', () => {
  const left = match();
  left.leave('b', 1);
  assert.equal(left.viewFor('a').matchResult, 'win');
  assert.throws(() => left.rematch('a', 2), { code: 'opponent_gone' });

  const room = match();
  let now = 1;
  for (let i = 0; i < 3; i += 1) now = play(room, now, 'rock', 'scissors');
  room.rematch('a', now);
  assert.equal(room.phase, 'over');
  room.rematch('b', now);
  assert.equal(room.phase, 'choosing');
  assert.equal(room.viewFor('a').me.score, 0);
});

test('满员后不能加入，空房间到时间会关闭', () => {
  assert.throws(() => match().join('c', '丙', 1), { code: 'room_full' });
  const room = new Room('1234', 0);
  room.join('a', '甲', 0);
  room.advance(RULES.waitingMs);
  assert.equal(room.closed, true);
});
