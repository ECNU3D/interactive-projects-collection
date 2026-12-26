import { randomBytes, randomInt, randomUUID } from 'node:crypto';
import { createServer } from 'node:http';
import { WebSocketServer } from 'ws';
import { Room, RULES, RuleError } from './room.js';

const COLORS = ['红色', '橙色', '金色', '绿色', '青色', '蓝色', '紫色', '银色'];
const ANIMALS = ['狐狸', '海豹', '猫头鹰', '水獭', '刺猬', '企鹅', '松鼠', '鲸鱼', '熊猫', '柴犬'];
// 昵称由服务器随机生成。网页传来的昵称可以伪造，不能直接展示给别的玩家。
const randomName = () => COLORS[randomInt(COLORS.length)] + ANIMALS[randomInt(ANIMALS.length)];

const HELLO_TIMEOUT_MS = 10_000;
const HEARTBEAT_MS = 15_000;
const TICK_MS = 200;
const SESSION_KEEP_MS = 60_000;
const MESSAGES_PER_SECOND = 10;
const FAILED_JOINS_PER_MINUTE = 10;

/**
 * @param {object} options
 * @param {(token: string) => Promise<string | {toyId: string, player: string}>} [options.verifyToken] 验证 Toy 身份令牌
 * @param {boolean} [options.allowGuest] 允许不带令牌的访客，只用于本机调试
 * @param {string[] | null} [options.allowedOrigins] 允许连接的网页来源，null 表示不检查
 * @param {import('node:http').RequestListener} [options.onRequest] 处理普通 HTTP 请求
 */
export function createRoomServer({
  verifyToken,
  allowGuest = false,
  allowedOrigins = null,
  onRequest,
  rules = RULES,
  maxConnections = 200,
  maxRooms = 200,
} = {}) {
  if (!verifyToken && !allowGuest) throw new Error('没有配置身份验证，也没有允许访客');

  const rooms = new Map(); // 房间号 → Room
  const sessions = new Map(); // 续连密钥 → 会话
  const byPlayer = new Map(); // 玩家标识 → 会话

  const http = createServer((req, res) => {
    if (req.url === '/healthz') {
      res.setHeader('content-type', 'application/json');
      res.end(JSON.stringify({ ok: true, connections: wss.clients.size, rooms: rooms.size }));
    } else if (onRequest) {
      onRequest(req, res);
    } else {
      res.writeHead(404).end();
    }
  });

  const wss = new WebSocketServer({
    server: http,
    maxPayload: 4096,
    verifyClient({ origin }, done) {
      if (allowedOrigins && !allowedOrigins.includes(origin)) {
        console.warn('拒绝了来源不在名单里的连接：', String(origin).slice(0, 100));
        return done(false, 403);
      }
      if (wss.clients.size >= maxConnections) return done(false, 503);
      done(true);
    },
  });

  const send = (ws, message) => {
    if (ws && ws.readyState === ws.OPEN) ws.send(JSON.stringify(message));
  };

  // 房间可能已经关闭，或者已经把这个玩家移出，所以每次都重新核对。
  const roomOf = (session) => {
    if (session.room && !session.room.has(session.id)) session.room = null;
    return session.room;
  };

  const sendRoom = (session) => {
    const room = roomOf(session);
    send(session.ws, { type: 'room', room: room ? room.viewFor(session.id) : null });
  };

  // 操作房间，然后通知操作前后在房间里的所有人。操作报错时也要通知，
  // 因为房间会先按时间推进，可能已经结算了一回合。
  function update(room, action) {
    const ids = new Set(room.players.map((p) => p.id));
    try {
      return action();
    } finally {
      for (const p of room.players) ids.add(p.id);
      for (const id of ids) {
        const session = byPlayer.get(id);
        if (session) sendRoom(session);
      }
    }
  }

  async function authenticate(message) {
    if (typeof message.resume === 'string' && sessions.has(message.resume)) {
      return sessions.get(message.resume);
    }
    let id;
    let toyId = ''; // 不同 Toy 的玩家不能进同一个房间
    if (typeof message.token === 'string' && verifyToken) {
      try {
        const verified = await verifyToken(message.token);
        const { player } = typeof verified === 'string' ? { player: verified } : verified;
        toyId = verified.toyId ?? '';
        id = `toy:${toyId}:${player}`;
      } catch (error) {
        console.warn('身份令牌没有通过验证：', error.code ?? error.message);
        throw new RuleError('bad_token', '登录信息验证失败，请重新进入');
      }
    } else if (allowGuest) {
      id = `guest:${randomUUID()}`;
    } else {
      throw new RuleError('need_token', '请重新登录');
    }
    const existing = byPlayer.get(id);
    if (existing) return existing;
    const session = {
      key: randomBytes(24).toString('base64url'),
      id, toyId, name: randomName(), ws: null, room: null, offlineSince: Date.now(),
    };
    sessions.set(session.key, session);
    byPlayer.set(id, session);
    return session;
  }

  async function hello(ws, message) {
    if (ws.session || ws.authenticating) return;
    ws.authenticating = true;
    let session;
    try {
      session = await authenticate(message);
    } finally {
      ws.authenticating = false;
    }
    if (ws.readyState !== ws.OPEN) return; // 验证期间连接已经断开
    clearTimeout(ws.helloTimer);

    const previous = session.ws;
    session.ws = ws;
    ws.session = session;
    if (previous) {
      previous.session = null;
      previous.close(4001, 'replaced');
    }
    send(ws, { type: 'welcome', resume: session.key, name: session.name });
    const room = roomOf(session);
    if (room) update(room, () => room.setOnline(session.id, true, Date.now()));
    else sendRoom(session);
  }

  function createRoom(session) {
    if (roomOf(session)) throw new RuleError('in_room', '你已经在一个房间里了');
    if (rooms.size >= maxRooms) throw new RuleError('server_full', '房间已经满了，请稍后再试');
    let code;
    do code = String(randomInt(1000, 10_000)); while (rooms.has(code));
    const room = new Room(code, Date.now(), rules);
    room.toyId = session.toyId;
    rooms.set(code, room);
    session.room = room;
    update(room, () => room.join(session.id, session.name, Date.now()));
  }

  function joinRoom(ws, session, code) {
    if (roomOf(session)) throw new RuleError('in_room', '你已经在一个房间里了');
    // 房间号只有四位，限制试错次数，避免有人挨个去试。
    const now = Date.now();
    ws.failedJoins = ws.failedJoins.filter((at) => now - at < 60_000);
    if (ws.failedJoins.length >= FAILED_JOINS_PER_MINUTE) {
      throw new RuleError('too_many_tries', '试的次数太多了，请一分钟后再试');
    }
    const room = rooms.get(String(code));
    try {
      if (!room || room.toyId !== session.toyId) throw new RuleError('room_not_found', '没有找到这个房间');
      update(room, () => {
        room.join(session.id, session.name, now);
        session.room = room;
      });
    } catch (error) {
      ws.failedJoins.push(now);
      throw error;
    }
  }

  function handle(ws, message) {
    const { session } = ws;
    if (message.type === 'ping') return send(ws, { type: 'pong', at: message.at });
    if (!session) throw new RuleError('need_hello', '还没有登录');
    if (message.type === 'create') return createRoom(session);
    if (message.type === 'join') return joinRoom(ws, session, message.code);

    const room = roomOf(session);
    if (!room) throw new RuleError('not_in_room', '你不在房间里');
    const now = Date.now();
    const actions = {
      choose: () => room.choose(session.id, message.round, message.choice, now),
      rematch: () => room.rematch(session.id, now),
      leave: () => room.leave(session.id, now),
    };
    if (!Object.hasOwn(actions, message.type)) throw new RuleError('bad_message', '不支持的消息');
    update(room, actions[message.type]);
  }

  wss.on('connection', (ws) => {
    ws.alive = true;
    ws.session = null;
    ws.failedJoins = [];
    ws.windowStart = 0;
    ws.messageCount = 0;
    ws.helloTimer = setTimeout(() => ws.close(4002, 'hello timeout'), HELLO_TIMEOUT_MS);
    ws.on('pong', () => { ws.alive = true; });
    ws.on('error', () => {}); // 出错后 ws 会接着触发 close

    ws.on('message', async (data, isBinary) => {
      const now = Date.now();
      if (now - ws.windowStart >= 1000) {
        ws.windowStart = now;
        ws.messageCount = 0;
      }
      if (++ws.messageCount > MESSAGES_PER_SECOND) return ws.close(4003, 'too many messages');
      let message;
      try {
        message = isBinary ? null : JSON.parse(data.toString());
      } catch { /* 下面统一处理 */ }
      if (typeof message !== 'object' || message === null) return ws.close(4004, 'bad message');
      try {
        if (message.type === 'hello') await hello(ws, message);
        else handle(ws, message);
      } catch (error) {
        if (!(error instanceof RuleError)) {
          console.error(error);
          return send(ws, { type: 'error', code: 'internal', message: '服务器出错了，请稍后再试' });
        }
        send(ws, { type: 'error', code: error.code, message: error.message });
      }
    });

    ws.on('close', () => {
      clearTimeout(ws.helloTimer);
      const { session } = ws;
      if (!session || session.ws !== ws) return;
      session.ws = null;
      session.offlineSince = Date.now();
      const room = roomOf(session);
      if (room) update(room, () => room.setOnline(session.id, false, Date.now()));
    });
  });

  const tick = setInterval(() => {
    const now = Date.now();
    for (const [code, room] of rooms) {
      const members = room.players.map((p) => byPlayer.get(p.id));
      if (room.advance(now)) for (const session of members) if (session) sendRoom(session);
      if (room.closed) rooms.delete(code);
    }
    for (const session of sessions.values()) {
      if (!session.ws && !roomOf(session) && now - session.offlineSince > SESSION_KEEP_MS) {
        sessions.delete(session.key);
        byPlayer.delete(session.id);
      }
    }
  }, TICK_MS);

  const heartbeat = setInterval(() => {
    for (const ws of wss.clients) {
      if (!ws.alive) {
        ws.terminate();
        continue;
      }
      ws.alive = false;
      ws.ping();
    }
  }, HEARTBEAT_MS);

  return {
    listen: (port, host = '127.0.0.1') => new Promise((resolve, reject) => {
      http.once('error', reject);
      http.listen(port, host, () => resolve(http.address().port));
    }),
    close: () => new Promise((resolve) => {
      clearInterval(tick);
      clearInterval(heartbeat);
      for (const ws of wss.clients) ws.terminate();
      wss.close();
      http.close(() => resolve());
    }),
  };
}
