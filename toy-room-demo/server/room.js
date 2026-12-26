// 猜拳房间的全部规则。这里不碰网络，时间由调用方传入，方便测试。

export const CHOICES = ['rock', 'paper', 'scissors'];
const BEATS = { rock: 'scissors', paper: 'rock', scissors: 'paper' };

export const RULES = {
  winScore: 3, // 先赢几回合算获胜
  chooseMs: 15_000, // 每回合的出拳时间
  revealMs: 3_000, // 公布结果后停留多久
  offlineMs: 30_000, // 一局里每人累计可以掉线多久
  overOfflineMs: 60_000, // 对局结束后，掉线的人保留多久
  waitingMs: 10 * 60_000, // 没人加入时，房间保留多久
  overMs: 5 * 60_000, // 对局结束后，房间保留多久
  maxIdleRounds: 3, // 连续几回合两人都没出拳就结束
};

export class RuleError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}

export class Room {
  constructor(code, now, rules = RULES) {
    this.code = code;
    this.rules = rules;
    this.at = now;
    this.players = [];
    this.phase = 'waiting'; // waiting → choosing ⇄ reveal → over
    this.remaining = rules.waitingMs;
    this.round = 0;
    this.idleRounds = 0;
    this.roundWinnerId = null;
    this.winnerId = null;
    this.reason = null; // score | offline | left | idle
  }

  get closed() {
    return this.players.length === 0;
  }

  has(id) {
    return this.players.some((p) => p.id === id);
  }

  join(id, name, now) {
    this.advance(now);
    if (this.has(id)) return;
    if (this.closed && this.round > 0) throw new RuleError('room_not_found', '没有找到这个房间');
    if (this.phase !== 'waiting' || this.players.length >= 2) {
      throw new RuleError('room_full', '这个房间已经满了');
    }
    this.players.push({
      id, name, online: true, score: 0, choice: null, rematch: false,
      offlineLeft: this.rules.offlineMs,
    });
    if (this.players.length === 2) this.#startMatch();
  }

  choose(id, round, choice, now) {
    this.advance(now);
    const player = this.#player(id);
    if (!CHOICES.includes(choice)) throw new RuleError('bad_choice', '出拳内容不正确');
    // 带上回合号，网络慢时，上一回合迟到的出拳不会算到下一回合。
    if (this.phase !== 'choosing' || round !== this.round) {
      throw new RuleError('too_late', '这一回合已经结束了');
    }
    if (player.choice) throw new RuleError('already_chosen', '这一回合已经出过拳了');
    player.choice = choice;
    if (this.players.every((p) => p.choice)) this.#settleRound();
  }

  rematch(id, now) {
    this.advance(now);
    const player = this.#player(id);
    if (this.phase !== 'over') throw new RuleError('not_over', '这一局还没有结束');
    if (this.players.length < 2) throw new RuleError('opponent_gone', '对手已经离开房间');
    player.rematch = true;
    if (this.players.every((p) => p.rematch)) this.#startMatch();
  }

  leave(id, now) {
    this.advance(now);
    if (!this.has(id)) return;
    const playing = this.phase === 'choosing' || this.phase === 'reveal';
    this.players = this.players.filter((p) => p.id !== id);
    if (playing) this.#finish(this.players[0].id, 'left');
  }

  setOnline(id, online, now) {
    this.advance(now);
    const player = this.players.find((p) => p.id === id);
    if (player) player.online = online;
  }

  // 按经过的时间推进房间，返回状态有没有变化。
  advance(now) {
    const passed = Math.max(0, now - this.at);
    this.at = now;
    if (this.closed || passed === 0) return false;

    const offline = this.players.filter((p) => !p.online);
    for (const p of offline) p.offlineLeft -= passed;
    const expired = offline.filter((p) => p.offlineLeft <= 0);

    if (this.phase === 'waiting' || this.phase === 'over') {
      this.remaining -= passed;
      if (this.remaining <= 0) {
        this.players = [];
        return true;
      }
      if (expired.length === 0) return false;
      this.players = this.players.filter((p) => !expired.includes(p));
      return true;
    }

    if (offline.length > 0) {
      // 有人掉线时暂停倒计时，掉线太久判负。
      if (expired.length === 0) return false;
      if (expired.length === 2) this.players = [];
      else this.#finish(this.players.find((p) => p !== expired[0]).id, 'offline');
      return true;
    }

    this.remaining -= passed;
    if (this.remaining > 0) return false;
    if (this.phase === 'choosing') this.#settleRound();
    else this.#afterReveal();
    return true;
  }

  // 某个玩家能看到的内容。公布之前，只告诉他对手有没有出拳，不告诉他出了什么。
  viewFor(id) {
    const me = this.#player(id);
    const other = this.players.find((p) => p.id !== id) ?? null;
    const showChoice = this.phase === 'reveal' || (this.phase === 'over' && this.reason === 'score');
    const outcome = (winnerId) => (winnerId === null ? 'draw' : winnerId === id ? 'win' : 'lose');
    return {
      code: this.code,
      phase: this.phase,
      round: this.round,
      winScore: this.rules.winScore,
      remainingMs: Math.max(0, this.remaining),
      paused: this.players.some((p) => !p.online),
      me: { name: me.name, score: me.score, choice: me.choice, rematch: me.rematch },
      opponent: other && {
        name: other.name,
        score: other.score,
        online: other.online,
        chosen: other.choice !== null,
        choice: showChoice ? other.choice : null,
        rematch: other.rematch,
      },
      roundResult: showChoice ? outcome(this.roundWinnerId) : null,
      matchResult: this.phase === 'over' ? outcome(this.winnerId) : null,
      reason: this.reason,
    };
  }

  #player(id) {
    const player = this.players.find((p) => p.id === id);
    if (!player) throw new RuleError('not_in_room', '你不在这个房间里');
    return player;
  }

  #startMatch() {
    for (const p of this.players) {
      p.score = 0;
      p.rematch = false;
      p.offlineLeft = this.rules.offlineMs;
    }
    this.round = 0;
    this.idleRounds = 0;
    this.winnerId = null;
    this.reason = null;
    this.#startRound();
  }

  #startRound() {
    for (const p of this.players) p.choice = null;
    this.round += 1;
    this.roundWinnerId = null;
    this.phase = 'choosing';
    this.remaining = this.rules.chooseMs;
  }

  #settleRound() {
    const [a, b] = this.players;
    let winner = null;
    if (a.choice && b.choice) {
      if (BEATS[a.choice] === b.choice) winner = a;
      else if (BEATS[b.choice] === a.choice) winner = b;
    } else {
      winner = a.choice ? a : b.choice ? b : null; // 超时没出拳的一方输掉这回合
    }
    this.idleRounds = a.choice || b.choice ? 0 : this.idleRounds + 1;
    if (winner) winner.score += 1;
    this.roundWinnerId = winner?.id ?? null;
    this.phase = 'reveal';
    this.remaining = this.rules.revealMs;
  }

  #afterReveal() {
    const champion = this.players.find((p) => p.score >= this.rules.winScore);
    if (champion) this.#finish(champion.id, 'score');
    else if (this.idleRounds >= this.rules.maxIdleRounds) this.#finish(null, 'idle');
    else this.#startRound();
  }

  #finish(winnerId, reason) {
    this.phase = 'over';
    this.winnerId = winnerId;
    this.reason = reason;
    this.remaining = this.rules.overMs;
    for (const p of this.players) p.offlineLeft = this.rules.overOfflineMs;
  }
}
