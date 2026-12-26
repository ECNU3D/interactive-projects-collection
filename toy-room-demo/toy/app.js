const LOCAL = ['localhost', '127.0.0.1'].includes(location.hostname);
// 正式服务器的地址。域名要和 Toy「外部服务访问」里获批的主机名完全一致。
const SERVER = LOCAL ? `ws://${location.host}` : 'wss://toy.tony-ai.cn';

const HANDS = { rock: '✊', scissors: '✌️', paper: '🖐️' };
const RESUME_KEY = 'toy-room-resume';
const $ = (id) => document.getElementById(id);

let ws = null;
let entered = false; // 玩家点过「开始联机」
let stopped = false; // 不再自动重连
let retries = 0;
let retryTimer = 0;
let lastPong = 0;
let myName = '';
let room = null;
let deadline = 0;
let identity = null;

// 续连密钥存在当前标签页里，刷新页面后还能回到原来的对局。
let resume = null;
try { resume = sessionStorage.getItem(RESUME_KEY); } catch { /* 浏览器禁用了存储，不影响游戏 */ }
function saveResume(value) {
  resume = value;
  try { sessionStorage.setItem(RESUME_KEY, value); } catch { /* 同上 */ }
}

function send(message) {
  if (ws?.readyState === WebSocket.OPEN) ws.send(JSON.stringify(message));
}

function notice(text = '') {
  $('notice').textContent = text;
  $('notice').hidden = !text;
}

function setLink(text) {
  $('link').textContent = text;
  $('link').hidden = !text;
}

async function getToken() {
  if (LOCAL) return undefined; // 本机试玩用访客身份
  const now = Date.now();
  if (!identity || identity.expiresAt - now < 30_000) {
    if (!window.toy) throw new Error('请在 B站里打开这个 Toy');
    const result = await toy.getIdentityToken();
    // 文档没有写明单位，秒和毫秒都兼容。
    const expiresAt = result.expiresAt < 1e12 ? result.expiresAt * 1000 : result.expiresAt;
    identity = { token: result.token, expiresAt };
  }
  return identity.token;
}

function tokenErrorText(error) {
  const code = `${error?.type ?? ''} ${error?.message ?? ''}`;
  if (code.includes('not_logged_in')) return '请先登录 B站，再点「开始联机」。';
  if (code.includes('user_denied')) return '需要你同意授权，才能识别对局里的玩家。';
  if (code.includes('unsupported')) return '这个 Toy 还没有开通联机权限。';
  return '登录没有成功，请再试一次。';
}

// 停止联机，回到最初的页面。
function backToStart(text) {
  stopped = true;
  entered = false;
  room = null;
  clearTimeout(retryTimer);
  ws?.close();
  setLink('');
  render();
  notice(text);
}

function connect() {
  clearTimeout(retryTimer);
  setLink(retries ? '正在重新连接' : '正在连接');
  const socket = new WebSocket(SERVER);
  ws = socket;

  socket.onopen = async () => {
    lastPong = Date.now();
    try {
      if (resume) send({ type: 'hello', resume });
      else send({ type: 'hello', token: await getToken() });
    } catch (error) {
      backToStart(tokenErrorText(error));
    }
  };

  socket.onmessage = ({ data }) => {
    if (socket === ws) receive(JSON.parse(data));
  };

  socket.onclose = ({ code }) => {
    if (socket !== ws || stopped) return;
    if (code === 4001) return backToStart('你在另一个页面打开了这个游戏，这里已经断开。');
    retries += 1;
    setLink('连接断开，正在重新连接');
    render();
    retryTimer = setTimeout(connect, Math.min(8000, 500 * 2 ** (retries - 1)));
  };
}

async function receive(message) {
  if (message.type === 'welcome') {
    retries = 0;
    myName = message.name;
    saveResume(message.resume);
    setLink('已连接');
    notice();
    send({ type: 'ping', at: Date.now() });
  } else if (message.type === 'room') {
    if (room && !message.room && room.phase !== 'over' && !leaving) notice('这个房间已经关闭了。');
    leaving = false;
    room = message.room;
    deadline = Date.now() + (room?.remainingMs ?? 0);
    render();
  } else if (message.type === 'pong') {
    lastPong = Date.now();
    setLink(`延迟 ${lastPong - message.at} 毫秒`);
  } else if (message.type === 'error') {
    if (message.code === 'need_token') {
      // 续连密钥已经失效，改用身份令牌重新登录。
      resume = null;
      try {
        send({ type: 'hello', token: await getToken() });
      } catch (error) {
        backToStart(tokenErrorText(error));
      }
    } else if (message.code === 'bad_token') {
      identity = null;
      backToStart(message.message);
    } else if (message.code !== 'too_late') {
      notice(message.message);
    }
  }
}

let leaving = false;
function leaveRoom() {
  leaving = true;
  notice();
  send({ type: 'leave' });
}

function statusText() {
  const { phase, me, opponent, roundResult, matchResult, reason } = room;
  const seconds = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
  if (phase === 'over') {
    if (reason === 'idle') return '两个人都很久没有出拳，这一局结束了。';
    if (reason === 'left') return '对手离开了，你赢了这一局。';
    if (reason === 'offline') return matchResult === 'win' ? '对手掉线太久，你赢了这一局。' : '你掉线太久，输了这一局。';
    const text = matchResult === 'win' ? '你赢了这一局！' : '对手赢了这一局。';
    if (!opponent) return `${text}对手已经离开。`;
    if (me.rematch) return `${text}正在等对手同意再来一局。`;
    return opponent.rematch ? `${text}对手想再来一局。` : text;
  }
  if (room.paused) return '对手掉线了，倒计时已暂停，正在等他回来。';
  if (phase === 'reveal') {
    if (!me.choice && !opponent.choice) return '两个人都没有出拳，这回合不计分。';
    if (!me.choice) return '你超时没有出拳，这回合输了。';
    if (!opponent.choice) return '对手超时没有出拳，这回合你赢了。';
    return { win: '这回合你赢了。', lose: '这回合你输了。', draw: '平局，再来一回合。' }[roundResult];
  }
  if (me.choice) return `你已经出拳，等对手出拳（${seconds} 秒）`;
  return `第 ${room.round} 回合，请出拳（${seconds} 秒）`;
}

function showHand(element, choice, placeholder) {
  element.textContent = choice ? HANDS[choice] : placeholder;
  element.classList.toggle('text', !choice);
}

function render() {
  const screen = !entered ? 'start' : !room ? 'lobby' : room.phase === 'waiting' ? 'waiting' : 'match';
  for (const id of ['start', 'lobby', 'waiting', 'match']) $(id).hidden = id !== screen;
  const online = ws?.readyState === WebSocket.OPEN;
  for (const button of document.querySelectorAll('#lobby button, .leave, #rematch')) button.disabled = !online;
  $('my-name').textContent = myName;
  if (screen === 'waiting') $('room-code').textContent = room.code;
  if (screen !== 'match') return;

  const { me, opponent, phase } = room;
  $('me-name').textContent = `${me.name}（你）`;
  $('me-score').textContent = me.score;
  $('opp-name').textContent = opponent?.name ?? '对手';
  $('opp-score').textContent = opponent?.score ?? '';
  showHand($('me-hand'), me.choice, phase === 'choosing' ? '还没出拳' : '没有出拳');
  showHand($('opp-hand'), opponent?.choice,
    !opponent ? '已离开' : !opponent.online ? '掉线了' : opponent.chosen ? '已出拳' : phase === 'choosing' ? '还没出拳' : '');
  $('status').textContent = statusText();
  $('hands').hidden = phase === 'over';
  for (const button of $('hands').children) {
    button.disabled = !online || phase !== 'choosing' || me.choice !== null;
    button.setAttribute('aria-pressed', String(button.dataset.choice === me.choice));
  }
  $('rematch').hidden = phase !== 'over' || !opponent || me.rematch;
}

$('enter').onclick = async () => {
  $('enter').disabled = true;
  notice();
  try {
    // 首次授权必须由玩家点击触发，所以在这里先取令牌。
    if (!resume) await getToken();
    entered = true;
    stopped = false;
    retries = 0;
    connect();
    render();
  } catch (error) {
    notice(tokenErrorText(error));
  } finally {
    $('enter').disabled = false;
  }
};
$('create').onclick = () => { notice(); send({ type: 'create' }); };
$('join').onsubmit = (event) => {
  event.preventDefault();
  notice();
  send({ type: 'join', code: $('code').value });
};
$('hands').onclick = (event) => {
  const button = event.target.closest('button');
  if (!button) return;
  notice();
  send({ type: 'choose', round: room.round, choice: button.dataset.choice });
};
$('rematch').onclick = () => { notice(); send({ type: 'rematch' }); };
for (const button of document.querySelectorAll('.leave')) button.onclick = leaveRoom;

// 每 5 秒测一次延迟。15 秒没有回应就主动断开重连，因为手机切换网络时浏览器不一定会通知。
setInterval(() => {
  if (ws?.readyState !== WebSocket.OPEN) return;
  if (Date.now() - lastPong > 15_000) ws.close();
  else send({ type: 'ping', at: Date.now() });
}, 5000);
setInterval(() => { if (room?.phase === 'choosing') $('status').textContent = statusText(); }, 250);

if (resume) $('enter').click(); // 刷新页面后自动回到对局
render();
