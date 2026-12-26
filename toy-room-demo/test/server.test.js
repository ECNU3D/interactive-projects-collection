import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { WebSocket } from 'ws';
import { RULES } from '../server/room.js';
import { createRoomServer } from '../server/server.js';

const running = [];
after(() => Promise.all(running.map((server) => server.close())));

async function start(options) {
  const server = createRoomServer(options);
  running.push(server);
  return `ws://127.0.0.1:${await server.listen(0)}`;
}

class Client {
  constructor(url, options) {
    this.messages = [];
    this.waiters = [];
    this.ws = new WebSocket(url, options);
    this.closed = new Promise((resolve) => this.ws.once('close', resolve));
    this.ws.on('error', () => {});
    this.ws.on('message', (data) => {
      this.messages.push(JSON.parse(data));
      for (const check of [...this.waiters]) check();
    });
  }

  send(message) {
    this.ws.send(JSON.stringify(message));
  }

  // 取出第一条符合条件的消息，并丢掉它之前的消息。
  next(type, match = () => true) {
    return new Promise((resolve, reject) => {
      const check = () => {
        const index = this.messages.findIndex((m) => m.type === type && match(m));
        if (index < 0) return;
        clearTimeout(timer);
        this.waiters = this.waiters.filter((w) => w !== check);
        const [found] = this.messages.splice(0, index + 1).slice(-1);
        resolve(found);
      };
      const timer = setTimeout(() => reject(new Error(`没有等到消息 ${type}`)), 3000);
      this.waiters.push(check);
      check();
    });
  }

  room(phase, match = () => true) {
    return this.next('room', (m) => m.room?.phase === phase && match(m.room)).then((m) => m.room);
  }

  async hello(message = {}) {
    if (this.ws.readyState !== WebSocket.OPEN) {
      await new Promise((resolve) => this.ws.once('open', resolve));
    }
    this.send({ type: 'hello', ...message });
    return this.next('welcome');
  }
}

async function pair(url) {
  const a = new Client(url);
  const b = new Client(url);
  const welcomeA = await a.hello();
  await b.hello();
  a.send({ type: 'create' });
  const { code } = await a.room('waiting');
  b.send({ type: 'join', code });
  await a.room('choosing');
  await b.room('choosing');
  return { a, b, code, welcomeA };
}

test('两个客户端完成一回合，公布前不泄露对手的出拳', async () => {
  const { a, b } = await pair(await start({ allowGuest: true }));
  a.send({ type: 'choose', round: 1, choice: 'rock' });
  const seen = await b.room('choosing', (room) => room.opponent.chosen);
  assert.equal(seen.opponent.choice, null);
  b.send({ type: 'choose', round: 1, choice: 'scissors' });
  assert.equal((await a.room('reveal')).roundResult, 'win');
  assert.equal((await b.room('reveal')).opponent.choice, 'rock');
});

test('断线后用续连密钥回到原来的对局', async () => {
  const url = await start({ allowGuest: true });
  const { a, b, welcomeA } = await pair(url);
  a.send({ type: 'choose', round: 1, choice: 'paper' });
  await a.room('choosing', (room) => room.me.choice === 'paper');
  a.ws.terminate();
  assert.equal((await b.room('choosing', (room) => room.paused)).opponent.online, false);

  const again = new Client(url);
  assert.equal((await again.hello({ resume: welcomeA.resume })).name, welcomeA.name);
  assert.equal((await again.room('choosing')).me.choice, 'paper');
  assert.equal((await b.room('choosing', (room) => !room.paused)).opponent.online, true);
});

test('出拳赶上超时的时候，两边仍然会收到结算结果', async () => {
  // 出拳时间只有 1 毫秒，消息到达服务器时一定已经超时。
  const url = await start({ allowGuest: true, rules: { ...RULES, chooseMs: 1, revealMs: 60_000 } });
  const a = new Client(url);
  const b = new Client(url);
  await a.hello();
  await b.hello();
  a.send({ type: 'create' });
  const { code } = await a.room('waiting');
  b.send({ type: 'join', code });
  await b.room('choosing');
  await new Promise((resolve) => setTimeout(resolve, 5));
  b.send({ type: 'choose', round: 1, choice: 'rock' });
  assert.equal((await b.next('error')).code, 'too_late');
  assert.equal((await a.room('reveal')).roundResult, 'draw');
});

test('同一个玩家重新登录时，旧连接会断开', async () => {
  const url = await start({ verifyToken: async (token) => token });
  const first = new Client(url);
  await first.hello({ token: 'player-1' });
  const second = new Client(url);
  await second.hello({ token: 'player-1' });
  assert.equal(await first.closed, 4001);
});

test('没有令牌或令牌无效时不能进入', async () => {
  const url = await start({ verifyToken: async () => { throw new Error('bad'); } });
  const client = new Client(url);
  await new Promise((resolve) => client.ws.once('open', resolve));
  client.send({ type: 'create' });
  assert.equal((await client.next('error')).code, 'need_hello');
  client.send({ type: 'hello', resume: 'guess' });
  assert.equal((await client.next('error')).code, 'need_token');
  client.send({ type: 'hello', token: 'x' });
  assert.equal((await client.next('error')).code, 'bad_token');
});

test('拒绝来源不在名单里的网页', async () => {
  const url = await start({ allowGuest: true, allowedOrigins: ['https://www.bilibilitoy.com'] });
  const bad = new Client(url, { origin: 'https://example.com' });
  assert.equal(await bad.closed, 1006);
  const good = new Client(url, { origin: 'https://www.bilibilitoy.com' });
  await good.hello();
});

test('限制猜房间号的次数和消息频率', async () => {
  const url = await start({ allowGuest: true });
  const guesser = new Client(url);
  await guesser.hello();
  const codes = [];
  for (let i = 0; i < 11; i += 1) {
    guesser.send({ type: 'join', code: '0000' });
    codes.push((await guesser.next('error')).code);
    if (i === 5) await new Promise((resolve) => setTimeout(resolve, 1050)); // 避开消息频率限制
  }
  assert.deepEqual([codes[9], codes[10]], ['room_not_found', 'too_many_tries']);

  const flooder = new Client(url);
  await flooder.hello();
  for (let i = 0; i < 30; i += 1) flooder.send({ type: 'ping', at: i });
  assert.equal(await flooder.closed, 4003);
});

test('格式不对的消息只会断开发消息的人', async () => {
  const url = await start({ allowGuest: true });
  for (const text of ['not json', 'null', '1']) {
    const client = new Client(url);
    await client.hello();
    client.ws.send(text);
    assert.equal(await client.closed, 4004);
  }
  const client = new Client(url);
  await client.hello();
  client.send({ type: 'constructor' });
  assert.equal((await client.next('error')).code, 'not_in_room');
});

test('不同 Toy 的玩家不能进同一个房间', async () => {
  const url = await start({
    verifyToken: async (token) => {
      const [toyId, player] = token.split('/');
      return { toyId, player };
    },
  });
  const host = new Client(url);
  await host.hello({ token: '1/a' });
  host.send({ type: 'create' });
  const { code } = await host.room('waiting');
  const other = new Client(url);
  await other.hello({ token: '2/b' });
  other.send({ type: 'join', code });
  assert.equal((await other.next('error')).code, 'room_not_found');
  const friend = new Client(url);
  await friend.hello({ token: '1/b' });
  friend.send({ type: 'join', code });
  await friend.room('choosing');
});
