import { LanternRun, lights } from './lanternRun.js';
import { raceArt } from './regattaArt.js';
import {
  HZ,
  START,
  FINISH,
  PROW,
  boats,
  today,
  course,
  ahead,
  seconds,
  skipper,
  step,
  playFrame,
  opponent,
  RaceBook,
} from './regattaRules.js';

const sheet = document.getElementById('sheet');
const icons = {
  gold: '<path d="M12 20Q2 12 12 3Q22 12 12 20ZM12 20Q3 20 2 8L7 11M12 20Q21 20 22 8L17 11M2 18Q12 25 22 18"/>',
  jade: '<use href="#fly"/>',
  flag: '<path d="M5 22V3M5 4Q9 1 14 4T22 4L20 14Q16 16 12 13T5 13"/>',
  pause: '<path stroke-width="4" d="M8 5V19M16 5V19"/>',
  left: '<path d="M20 3L11 12L20 21M12 3L3 12L12 21" stroke-width="2.5"/>',
};
const icon = (id) => `<svg viewBox="0 0 24 24" aria-hidden="true">${icons[id]}</svg>`;
const btn = (id, label, hot = false) =>
  `<button class="small ${hot ? 'primary' : ''}" data-do="race-${id}">${label}</button>`;
const modes = ['虹桥初赛', '每日竞渡', '双人轮赛'];
const copy = (el, str) => {
  if (el.textContent !== str) el.textContent = str;
};
const header = (name, kicker) => `<div class="rg-paper-head"><small>${kicker}</small><h2>${name}</h2></div>`;
const rules = `<div class="rg-tips">
    <span>${icon('gold')}金灯 <b>100</b> 分</span>
    <span>${icon('jade')}青灯 <b>50</b> 分，补一阵风</span></div>`;

function boatCard(index, selected) {
  const b = boats[index];
  const sails = [
    '<path d="M13 30Q16 12 31 12T49 30Z" fill="#69a39a"/><path d="M18 29Q23 8 29 29M27 29Q32 8 38 29M36 29Q41 13 46 29"/>',
    '<path d="M33 29V3L48 11L33 14" fill="#cd5639"/><path d="M15 27Q22 8 35 17L42 24L48 21L45 27L51 29" fill="#f7c87c"/>',
    '<path d="M29 30V2Q48 11 48 27Z" fill="#426886"/><path d="M25 27L24 8L12 26Z" fill="#95bdd2"/><path d="M31 12L43 15M31 20L47 21"/>',
  ];
  return `<button data-do="race-hull${index}" aria-pressed="${selected === index}">
    <svg aria-hidden="true" viewBox="0 0 66 46">${sails[index]}
      <path d="M3 26Q28 33 63 25L52 35Q18 39 11 34Z" fill="#b67642"/>
      <path d="M3 40Q8 38 15 40T28 40T41 40T54 40T64 40"/></svg>
      <b>${b.name}</b><small>${b.trait}</small></button>`;
}
function hud(touch, label, rival) {
  const root = document.createElement('section');
  root.id = 'regatta';
  root.setAttribute('aria-label', '汴河竞渡');
  root.innerHTML = `
    <div class="rg-top">
      <div class="rg-score"><span>${label} <b data-r="score">0</b></span>
        <div data-r="dots">${'<i></i>'.repeat(10)}</div></div>
      <div class="rg-time"><b data-r="clock">0.0 秒</b><small data-r="remain"></small></div>
      <div class="rg-rival"><span>${rival}</span> <b data-r="other">0</b></div>
      <button data-r="pause" aria-label="暂停比赛" title="暂停比赛 (Esc)">${icon('pause')}</button>
    </div>
    <div class="rg-count" data-r="count"></div>
    <div class="rg-feedback" role="status" data-r="feedback"></div>
    <div class="rg-guide"><strong data-r="guide"></strong><span data-r="dist"></span>
      <div class="rg-channel" data-r="channel">
        <i class="gold">${icon('gold')}</i><i class="jade">${icon('jade')}</i><em></em>
      </div>
    </div>
    <div class="rg-pad">
      <button data-rudder="-1" aria-label="左舵">${icon('left')}${touch ? '左舵' : 'A'}</button>
      <button data-r="boost" aria-label="冲刺" title="冲刺 (空格)">${icon('jade')}<span><b data-r="wind"></b><small data-r="charge"></small></span></button>
      <button data-rudder="1" aria-label="右舵">${icon('left')}${touch ? '右舵' : 'D'}</button>
    </div>`;
  document.body.append(root);
  return {
    root,
    buttons: [...root.querySelectorAll('[data-rudder]')],
    ...Object.fromEntries([...root.querySelectorAll('[data-r]')].map((el) => [el.dataset.r, el])),
  };
}

export class Regatta extends LanternRun {
  constructor(game) {
    super(game);
    this.game = game;
    this.book = new RaceBook();
    this.mode = this.hull = 0;
    this.panel = '';
    document.getElementById('race-btn').onclick = () => this.lobby();
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.pause();
    });
  }
  show(panel, html) {
    this.panel = panel;
    sheet.classList.add('race-page');
    this.game.show(`<section class="rg-sheet">${html}</section>`);
  }
  hide() {
    this.panel = '';
    sheet.classList.remove('race-page');
    sheet.close();
  }
  dismiss() {
    if (this.panel === 'pause') {
      this.hide();
      this.release();
      this.audio.racePause(false);
    } else if (this.panel === 'rules') this.lobby();
    else this.home();
  }
  home() {
    if (this.active) this.stop();
    this.hide();
    this.first = null;
    if (this.game.playing) {
      this.game.setPeriod(this.oldPeriod);
      this.game.home();
    }
    document.body.classList.remove('sailing');
  }
  lobby() {
    const second = !!this.first;
    if (!second) this.day = this.mode ? today() : '';
    this.route = course(this.day);
    const silk = this.route.flatMap((r, i) => (r.silk ? [i + 1] : [])).join('、');
    const best = this.mode === 2 ? null : this.book.best(this.day);
    if (!best) this.shadow = false;
    const record = best ? `纪录 ${best.score} 分 · ${seconds(best)} 秒` : '本机暂无纪录';
    const status = second
      ? `甲舟 ${this.first.score} 分　·　请乙舟选船`
      : this.mode === 2
        ? '两人用同一台设备，依次掌舵比总分'
        : this.mode === 1
          ? `${this.day.slice(5).replace('-', '月')}日　·　${record}`
          : '固定航道　·　' + record;
    this.show(
      'lobby',
      header('汴河竞渡', second ? '双人轮赛　·　下半场' : '穿虹桥　·　夺十灯') +
        (second
          ? ''
          : `<div class="rg-modes">${modes.map((n, i) => `<button data-do="race-mode${i}" aria-pressed="${i === this.mode}">${n}</button>`).join('')}</div>`) +
        `<div class="rg-caption">${status}</div>
      <div class="rg-fleet">${boats.map((_, i) => boatCard(i, this.hull)).join('')}</div>
      <div class="rg-trait">${boats[this.hull].hint}</div>
      ${rules}
      ${silk ? `<div class="rg-silk">第 ${silk} 排金灯换锦灯，值 180 分</div>` : ''}
      <p>每排择一盏，冲刺时金灯翻倍。<br>${this.controls.isTouch ? '按住左右舵转向，点中间冲刺' : '按住 A / D 或方向键转向，空格冲刺'}。</p>
      ${best ? `<button class="rg-ghost" aria-pressed="${!!this.shadow}" data-do="race-shadow">${this.shadow ? '✓ 对阵本机最佳航迹' : '改与本机最佳航迹比赛'}</button>` : ''}
      <footer>${btn('rules', '赛规')}${btn('go', this.mode === 2 ? (second ? '乙舟出发' : '甲舟出发') : this.shadow ? '挑战纪录' : '掌舵出发', true)}</footer>`,
    );
  }
  action(action) {
    if (action.startsWith('mode')) {
      this.mode = Number(action.at(-1));
      this.shadow = false;
      this.lobby();
    } else if (action.startsWith('hull')) {
      this.hull = Number(action.at(-1));
      this.lobby();
    } else if (action === 'rules') {
      this.show(
        'rules',
        header('汴河竞渡', '赛规　·　总分高者胜') +
          rules +
          `<p>船头过光圈时收灯。看下方航道，白色船头与金莲或青风对齐就松舵。正中灯心得 30 分，飞燕得 60 分。</p>
         <p>开局有一阵风，最多存两阵。冲刺耗一阵，提速六成，持续 3 秒，逐浪持续 4 秒。瞄准相邻两盏金灯再发力。</p>
         <p>每日和双人赛有三盏带朱红菱标的锦灯，冲刺收下可拿 360 分。记好排数，提前攒风。</p>
         <p>连收每次多加 10 分，上限 40 分，漏灯断连。比 40 秒每快一秒加 20 分。同分用时短者胜。</p>
         <p>蓝影是对手的航迹，互不挡路。每日赛道按北京时间零点更换。双人各跑一趟，乙舟追甲舟的航迹。</p>
         <footer>${btn('lobby', '返回选船', true)}</footer>`,
      );
    } else if (action === 'shadow') {
      this.shadow = !this.shadow;
      this.lobby();
    } else if (action === 'go') this.start();
    else if (action === 'lobby') this.lobby();
    else if (action === 'home') this.home();
    else if (action === 'resume') this.dismiss();
    else if (action === 'retry') {
      this.stop();
      this.start();
    } else if (action === 'again') {
      this.first = null;
      this.lobby();
    } else if (action === 'pass') {
      this.first = this.me;
      this.lobby();
    } else if (action === 'mute') {
      document.getElementById('mute-btn').click();
      this.pause();
    }
  }
  start() {
    const g = this.game;
    if (!g.playing) {
      this.oldPeriod = g.period;
      g.start(false, true);
    }
    this.hide();
    this.audio.begin(false);
    this.audio.guide = false;
    document.body.classList.add('sailing');
    g.setPeriod(this.mode === 0 ? 3 : this.mode === 1 ? 2 : 3);
    this.world.boats.setPassage('saved');
    this.embark();
    // Move the barge clear of both competitors, including its long sweep.
    this.oldLane = this.barge.x;
    this.barge.x = 428.5;
    this.me = skipper(this.hull);
    const shadow = this.shadow && this.book.best(this.day);
    this.target = this.first || shadow || opponent(this.route, this.mode === 1);
    this.rivalName = this.first ? '甲舟' : shadow ? '纪录' : this.mode === 1 ? '潮生' : '阿满';
    this.ghost = skipper(this.target.hull);
    this.lamps = lights(
      this.scene,
      this.boat.g,
      this.route.flatMap((r) => [
        [r.gold, r.z],
        [r.jade, r.z],
      ]),
    );
    this.art = raceArt(this.scene, this.boat.g, this.hull, this.route);
    this.ui = hud(
      this.controls.isTouch,
      this.mode === 2 ? (this.first ? '乙舟' : '甲舟') : '我舟',
      this.rivalName,
    );
    this.route.forEach(({ silk }, i) => {
      if (silk) this.ui.dots.children[i].className = 'prize';
    });
    this.radius = boats[this.hull].radius;
    this.ui.channel.style.setProperty('--reach', (this.radius / 12) * 100 + '%');
    this.active = true;
    this.t = this.pending = 0;
    this.lastHit = -10;
    this.fire = false;
    this.bind();
    const { signal } = this.inputs;
    this.ui.pause.addEventListener('click', () => this.pause(), { signal });
    this.ui.boost.addEventListener('click', () => this.sprint(), { signal });
    window.addEventListener(
      'keydown',
      (e) => {
        if (e.repeat || this.panel || e.ctrlKey || e.altKey || e.metaKey) return;
        if (e.code === 'Space') {
          e.preventDefault();
          this.sprint();
        }
        if (e.code === 'Escape' || e.code === 'KeyP') {
          e.preventDefault();
          this.pause();
        }
      },
      { signal },
    );
    window.addEventListener('blur', () => this.pause(), { signal });
    this.audio.raceStart();
    this.update(0);
  }
  sprint() {
    if (this.t >= 3 && this.me.wind && !this.me.boost && !this.panel) this.fire = true;
  }
  pause() {
    if (!this.active) return;
    this.fire = false;
    this.release();
    this.audio.racePause(true);
    this.show(
      'pause',
      header('暂停', modes[this.mode] + '　·　已过 ' + this.me.gates.length + ' / 10 排') +
        rules +
        `<p>金灯冲刺翻倍，青灯补风。对准下方标记，松舵直行。</p>
        <footer>${btn('home', '回题页')}${this.first ? '' : btn('retry', '重新开始')}${btn('mute', this.audio.muted ? '开声音' : '静音')}${btn('resume', '继续', true)}</footer>`,
    );
  }
  stop() {
    if (!this.active) return;
    this.art.dispose();
    this.art = null;
    this.barge.x = this.oldLane;
    this.audio.raceEnd(!this.me.finished ? 'quit' : ahead(this.me, this.target) > 0 ? 'win' : 'finish');
    super.stop();
    this.controls.pause();
  }
  result() {
    this.stop();
    const s = this.me,
      r = this.target,
      diff = ahead(s, r);
    const record = this.mode !== 2 && this.book.record(this.day, s);
    const handover = this.mode === 2 && !this.first;
    const name = this.mode === 2 ? (handover ? '甲舟' : '乙舟') : boats[this.hull].name;
    const verdict = handover
      ? '甲舟抵岸'
      : !diff
        ? '平局'
        : this.first
          ? diff > 0
            ? '乙舟胜'
            : '甲舟胜'
          : diff > 0
            ? '夺魁'
            : '完赛';
    const reason =
      s.score === r.score
        ? diff
          ? '同分，用时短者胜'
          : '同分同秒'
        : `相差 ${Math.abs(s.score - r.score)} 分`;
    const advice =
      s.gold + s.jade < 9
        ? '看下方白色船头，进入光带就松舵。'
        : s.doubled < 4
          ? '过金灯前再冲刺，试着一口气连收两盏。'
          : s.core < 8
            ? '正中灯心有加分，试试让船头压住标记。'
            : s.hull === 1
              ? '手稳如弦！换条航线再试试身手。'
              : '试试飞燕，正中灯心可多拿 30 分。';
    this.show(
      'result',
      header(verdict, modes[this.mode] + (record ? '　·　新纪录' : '')) +
        `<div class="rg-duel">
          <div>${name}<b>${s.score}</b>${seconds(s)} 秒</div>
          <span>${reason}</span>
          <div>${this.rivalName}<b>${r.score}</b>${seconds(r)} 秒</div>
        </div>
        <div class="rg-gates">${s.gates.map((g) => `<span class="${g.silk ? 'silk' : g.kind}">${g.kind === 'miss' ? '×' : icon(g.kind)}<small>${g.points}</small></span>`).join('')}</div>
        <p>最长 ${s.combo} 连收　·　正中 ${s.core}　·　翻倍 ${s.doubled}<br>收灯 ${s.score - s.bonus} 分　＋　竞速 ${s.bonus} 分</p>
        <div class="rg-caption">${handover ? '请将设备交给乙舟，下一程追甲舟的航迹。' : advice}</div>
        ${this.book.temporary && this.mode !== 2 ? '<div class="rg-caption">本次纪录仅在当前页面保留</div>' : ''}
        <footer>${btn('home', '回题页')}${handover ? btn('pass', '交给乙舟', true) : this.first ? btn('again', '再比一场', true) : btn('lobby', '换船') + btn('go', '再战', true)}</footer>`,
    );
  }
  collect(i) {
    const { me: s, ui } = this,
      g = s.gates[i];
    this.lastHit = this.t;
    if (g.kind !== 'miss') this.lamps.hit(i * 2 + (g.kind === 'jade' ? 1 : 0), this.t);
    this.audio.raceNote(g.kind, s.streak);
    ui.dots.children[i].className = g.silk ? 'silk' : g.kind;
    ui.feedback.className = 'rg-feedback ' + (g.silk ? 'silk' : g.kind);
    const note = g.kind === 'jade' ? '青灯补风' : (g.silk ? '锦灯' : '金灯') + (g.doubled ? '翻倍' : '');
    ui.feedback.textContent =
      g.kind === 'miss'
        ? '漏灯'
        : `${g.core ? '正中 · ' : ''}${note} +${g.points}${s.streak > 1 ? '　' + s.streak + ' 连收' : ''}`;
  }
  update(dt) {
    if (!this.active || this.panel) return;
    const { ui, me: s, ghost: r } = this;
    this.t += dt;
    this.pending += Math.min(dt, Math.max(0, this.t - 3)) * HZ;
    while (this.pending >= 1 && !s.finished) {
      this.pending--;
      const i = s.gates.length;
      if (this.fire) this.audio.raceNote('boost', s.streak);
      step(s, this.route, this.turn, this.fire);
      this.fire = false;
      if (!r.finished) playFrame(r, this.route, this.target.tape);
      if (s.gates.length > i) this.collect(i);
    }
    this.vx = s.vx;
    this.speed = boats[s.hull].speed * (s.boost ? 1.6 : 1);
    this.boat.force = s.boost ? 2.1 : 1.39;
    this.placeBoat(s.x, s.z, dt);
    this.follow(dt);
    this.lamps.update(this.t, s, s.gates.length * 2, this.t - this.lastHit, this.radius);
    this.art.update(this.t, dt, s, r);
    this.audio.racePulse((START - s.z) / (START - FINISH), s.streak, !!s.boost, this.t);
    this.audio.update(this.controls.pos, dt, this.controls);
    ui.count.hidden = this.t > 3.55;
    if (!ui.count.hidden) copy(ui.count, ['起航', '一', '二', '三'][Math.max(0, Math.ceil(3 - this.t))]);
    ui.feedback.hidden = this.t - this.lastHit > 1.3;
    copy(ui.score, String(s.score));
    copy(ui.other, String(r.score));
    copy(ui.clock, (s.tick / HZ).toFixed(1) + ' 秒');
    copy(ui.remain, '余 ' + Math.max(0, Math.ceil(s.z - FINISH)) + ' 米');
    ui.boost.disabled = !!s.boost || !s.wind || this.t < 3;
    ui.root.classList.toggle('surging', !!s.boost);
    copy(ui.wind, s.boost ? (s.boost / HZ).toFixed(1) + ' 秒' : s.wind ? '冲刺 ×' + s.wind : '收青灯');
    copy(
      ui.charge,
      s.boost ? '金灯翻倍' : !s.wind ? '补一阵风' : this.controls.isTouch ? '轻触发动' : '空格发动',
    );
    const gate = this.route[s.gates.length];
    ui.channel.hidden = !gate;
    if (gate) {
      const align = ['gold', 'jade'].find((k) => Math.abs(s.x - gate[k]) <= this.radius);
      const prize = gate.silk ? '锦灯' : '金灯';
      const tag = align === 'gold' ? prize : '青灯';
      ui.channel.classList.toggle('silk-row', gate.silk);
      copy(
        ui.guide,
        align
          ? tag + (this.turn ? ' · 松舵' : Math.abs(s.x - gate[align]) <= 0.58 ? ' · 正中' : ' · 对准')
          : s.x < gate.gold
            ? prize + '在右 →'
            : '← ' + prize + '在左',
      );
      copy(ui.dist, Math.ceil(s.z - PROW - gate.z) + ' 米');
      ui.guide.className = align === 'gold' && gate.silk ? 'silk' : align || '';
      for (const [prop, x] of [
        ['gold', gate.gold],
        ['jade', gate.jade],
        ['pilot', s.x],
      ])
        ui.channel.style.setProperty('--' + prop, (((x - 409) / 12) * 100).toFixed(2) + '%');
    } else {
      copy(ui.guide, '冲过终点');
      copy(ui.dist, '');
    }
    if (s.finished) this.result();
  }
}
