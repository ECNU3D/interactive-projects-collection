import * as THREE from 'three';
import { Courier } from './courier.js';
import { createWardrobe, outfits } from './wardrobe.js';
import { LanternRun } from './lanternRun.js';
import { Regatta } from './regatta.js';
import { chapter, readProfile, letters, giftCard } from './story.js';
import { opening, heading, button, journal, reward, entry } from './questBook.js';
import { walkHeight, colliders } from './layout.js';
import { makePuzzle, stops } from './cases.js';
import { Neighbors } from './neighbors.js';

const $ = (id) => document.getElementById(id);
const sheet = $('sheet'),
  content = $('content'),
  interact = $('interact');
const storeKey = 'qingming.journey.v1';
const ranks = '壹贰叁肆伍陆柒捌玖拾';
const bridgeIndex = stops.findIndex((s) => s.kind === 'orders');
const sites = [
  ['郊野春光', 67, 1, -1.49],
  ['漕运码头', 371, -9, -1.69],
  ['虹桥', 411, 0, -1.58],
  ['十千脚店', 496, -2, -0.9],
  ['汴京城门', 628, 1, -1.54],
  ['孙羊正店', 756, -3, -0.73],
  ['王家纸马', 804, 1, -2.3],
  ['赵太丞家', 912, -2, -0.81],
];
const glyph = (id) => `<svg aria-hidden="true"><use href="#${id}"/></svg>`;
function seals(done) {
  return `<div class="seals">${stops
    .map((c, i) => {
      const label = `<b>${ranks[i]}</b>${c.title}`;
      return i < done
        ? `<button class="done" data-do="note-${i}" aria-label="回看第${ranks[i]}程，${c.title}">${label}</button>`
        : `<span class="${i === done ? 'now' : ''}">${label}</span>`;
    })
    .join('')}</div>`;
}

function historicalNote(c, picture = false) {
  const image = picture
    ? `<div class="original" style="background-position:${(100 * c.detail) / (3840 - 400)}% 0" role="img" aria-label="清明上河图原卷局部"></div>`
    : '';
  return `<section class="fieldNote">${image}<b>画外一笔</b><p>${c.history}</p><small>据　${c.source}</small></section>`;
}

function load() {
  try {
    const n = Number(localStorage.getItem(storeKey));
    return Number.isInteger(n) && n >= 0 && n <= stops.length ? n : 0;
  } catch {
    return 0;
  }
}

export class Journey {
  constructor(opts) {
    Object.assign(this, opts);
    this.neighbors = new Neighbors(this);
    this.step = load();
    this.profile = readProfile(this.step);
    this.period = 0;
    this.playing = false;
    this.story = false;
    this.narrate = true;
    this.point = new THREE.Vector3();
    this.pin = document.createElement('button');
    this.pin.className = 'pin';
    this.pin.hidden = true;
    $('game').append(this.pin);
    this.pin.onclick = interact.onclick = () => this.engage();
    this.refreshTitle();
    $('enter-btn').onclick = () => this.start(true);
    $('roam-btn').onclick = () => this.start(false);
    $('skip').onclick = () => this.endFilm();
    $('view-btn').onclick = () => {
      if (!this.run?.active && !this.courier?.active) this.controls.toggleFly();
    };
    $('mute-btn').onclick = () => {
      const on = this.audio.toggleMute();
      $('mute-btn')
        .querySelector('use')
        .setAttribute('href', on ? '#sound' : '#muted');
      $('mute-btn').title = on ? '静音' : '打开声音';
      $('mute-btn').setAttribute('aria-label', $('mute-btn').title);
    };
    $('full').hidden = !document.fullscreenEnabled;
    $('full').onclick = async () => {
      try {
        if (document.fullscreenElement) await document.exitFullscreen();
        else await document.documentElement.requestFullscreen();
      } catch {
        this.toast('此窗口无法切换全屏');
      }
    };
    document.onfullscreenchange = () => ($('full').title = document.fullscreenElement ? '退出全屏' : '全屏');
    document.querySelectorAll('[data-open]').forEach((b) => (b.onclick = () => this.open(b.dataset.open)));
    $('close').onclick = () => this.close();
    sheet.oncancel = (e) => {
      e.preventDefault();
      this.close();
    };
    sheet.onclick = (e) => {
      if (e.target === sheet) {
        const b = sheet.getBoundingClientRect();
        if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom)
          this.close();
      }
    };
    content.addEventListener('click', (e) => {
      const action = e.target.closest('button')?.dataset.do;
      if (action) this.act(action);
    });
    document.addEventListener('keydown', (e) => {
      if (e.repeat || !this.playing || this.regatta?.active || this.regatta?.panel) return;
      if (this.run.active) {
        if (e.code === 'Escape') {
          e.preventDefault();
          this.run.stop();
          this.quitRun();
        }
        return;
      }
      if (this.courier.active) {
        if (e.code === 'Escape' || e.code === 'KeyJ') this.courier.stop();
        else if (e.code === 'KeyQ') this.courier.sprint();
        else if (e.code === 'KeyE') this.courier.faceTarget();
        return;
      }
      if (this.film && ['Escape', 'Space', 'KeyE'].includes(e.code)) {
        e.preventDefault();
        this.endFilm();
        return;
      }
      if (e.code === 'KeyJ' && !this.film) {
        if (sheet.open) this.close();
        else this.open('journal');
      } else if (!sheet.open && this.controls.enabled) {
        if (e.code === 'KeyE') this.engage();
        if (e.code === 'KeyQ') this.courier.sprint();
        if (e.code === 'KeyI') this.open('wardrobe');
        if (e.code === 'KeyB') this.boat();
        if (e.code === 'KeyP') this.open('settings');
        if (e.code === 'KeyH') this.open('help');
      }
    });
  }

  get paused() {
    return sheet.open;
  }
  get current() {
    return this.story ? stops[this.step] : null;
  }

  prepare() {
    this.npcs = stops.map((s) => {
      const npc = this.world.crowd.addGuide(s.x, s.z, s.role);
      npc.errand = s;
      return npc;
    });
    this.wardrobe = createWardrobe(this.scene, this.camera, this.world);
    this.courier = new Courier(this);
    this.regatta = new Regatta(this);
    this.run = new LanternRun({
      scene: this.scene,
      camera: this.camera,
      world: this.world,
      controls: this.controls,
      audio: this.audio,
      onFinish: (result) => this.afterRun(result),
      onQuit: () => this.quitRun(),
    });
    this.world.lights.period(this.period);
    this.refreshWorld();
  }
  refreshTitle() {
    const won = this.profile.finished;
    $('enter-btn').querySelector('span').textContent = won
      ? '重游灯夜'
      : this.step === 10
        ? '登船引灯'
        : this.step
          ? '继续灯约'
          : '虹桥灯约';
    $('story-status').textContent = won
      ? '双鲤归舟　·　最高 ' + this.profile.best + ' / 9 盏'
      : this.step
        ? chapter(this.step)[0] + '　' + this.step + ' / 10 印'
        : '十程修灯　·　驾舟接阿禾回家';
  }
  setPeriod(n) {
    this.period = n;
    this.world.lights?.period(n);
  }
  reunion() {
    // Only add the returning traveler (and her collision box) after the successful crossing.
    if (this.profile.finished && !this.sister) {
      const index = colliders.length;
      this.sister = this.world.crowd.addGuide(376.1, -7.54, 'woman');
      this.sister.color.set(0x65a599);
      this.sister.reunited = -1;
      this.npcs[0].reunited = 1;
      this.sister.errand = { actor: '阿禾', greeting: '你看，哥哥留的那盏灯，正好朝着我的这一尾呢。' };
      this.sisterBox = colliders[index];
      this.carpBox = { x0: 375.2, x1: 375.46, z0: -8.38, z1: -8.12 };
      colliders.push(this.carpBox);
    } else if (!this.profile.finished && this.sister) {
      for (const list of [this.world.crowd.guides, this.world.crowd.people, colliders]) {
        const i = list.indexOf(list === colliders ? this.sisterBox : this.sister);
        if (i >= 0) list.splice(i, 1);
      }
      const post = colliders.indexOf(this.carpBox);
      if (post >= 0) colliders.splice(post, 1);
      this.sister = null;
      this.npcs[0].reunited = 0;
    }
  }
  refreshWorld() {
    this.reunion();
    this.world.boats.setPassage(
      this.profile.finished || (this.story && this.step > bridgeIndex) ? 'saved' : 'waiting',
    );
    this.near = false;
    this.label = '';
    this.pin.hidden = interact.hidden = true;
  }
  save() {
    this.profile.level = Math.max(this.profile.level, this.step, this.profile.finished ? 11 : 0);
    try {
      localStorage.setItem(storeKey, String(this.step));
      localStorage.setItem('qingming.lantern.v1', JSON.stringify(this.profile));
    } catch {
      this.toast('无法保存到此浏览器，本次游玩仍可继续。');
    }
    this.refreshTitle();
  }
  start(story, debug = false) {
    if (story) this.setPeriod(this.step === 10 ? 3 : this.step >= 7 ? 2 : this.step >= 4 ? 1 : 0);
    this.story = story;
    this.playing = true;
    this.refreshWorld();
    document.body.classList.add('play');
    $('game').hidden = $('view-btn').hidden = false;
    $('title-screen').inert = true;
    $('title-screen').classList.add('gone');
    this.controls.start();
    if (story && this.step === 10) this.controls.travel(371, -8.25, -1.55, -0.08);
    else if (story) this.toGuide();
    else this.controls.travel(30, 4, -1.48);
    this.audio.guide = this.narrate && !story;
    if (!debug) {
      this.audio.begin(!story);
    }
    if (story && !debug) {
      if (this.step === 0) this.show(opening());
      else if (this.step === 10) this.open(this.profile.finished ? 'journal' : 'sail');
      else this.toast(chapter(this.step)[1]);
    }
  }
  home() {
    this.playing = false;
    this.courier.reset();
    $('toast').hidden = true;
    this.neighbors.clear();
    this.leaveBoat();
    this.controls.pause();
    this.audio.stopVoice();
    this.audio.played.clear();
    this.audio.leave();
    this.close();
    document.body.classList.remove('play');
    $('game').hidden = $('view-btn').hidden = true;
    $('title-screen').classList.remove('gone');
    $('title-screen').inert = false;
  }
  toGuide() {
    const s = this.current;
    if (!s) return;
    this.audio.stopVoice();
    this.controls.travel(s.x - 4.35, s.z + (this.camera.aspect < 1 ? 0.14 : 0.62), -1.54, -0.07);
  }
  toast(msg) {
    clearTimeout(this.hideToast);
    $('toast').textContent = msg;
    $('toast').hidden = false;
    this.hideToast = setTimeout(() => ($('toast').hidden = true), 3300);
  }
  tone(kind) {
    this.audio.cue(kind);
  }
  show(html) {
    this.neighbors.clear();
    this.controls.pause();
    if (!sheet.open) {
      this.audio.current?.pause();
      clearTimeout(this.audio.welcomeTimer);
      if (this.audio.started) this.audio.duck();
    }
    content.innerHTML = html;
    if (!sheet.open) sheet.showModal();
    sheet.scrollTop = 0;
    $('close').focus({ preventScroll: true });
  }
  close() {
    if (this.regatta?.panel) return this.regatta.dismiss();
    sheet.close();
    if (this.playing && !this.film) {
      this.controls.start();
      this.audio.current?.play().catch(() => this.audio.stopVoice());
    }
  }
  open(name) {
    if (this.film || this.run?.active || this.courier?.active) return;
    const page = entry(this, name);
    if (page) {
      this.show(page);
      return;
    }
    if (name === 'settings') {
      const choices = (key, labels, index) =>
        `<div class="choices">${labels.map((v, i) => `<button data-do="${key}-${i}" aria-pressed="${index === i}">${v}</button>`).join('')}</div>`;
      this.show(
        heading('入画游', '游览设置') +
          `<div class="line">画质${choices('quality', ['流畅', '均衡', '精细'], this.level)}</div>
         <div class="line">天光${choices('period', this.step >= 10 || this.profile.level >= 11 ? ['晨光', '晴昼', '夕照', '灯夜'] : ['晨光', '晴昼', '夕照'], this.period)}</div>
         <div class="line">声音${choices('sound', ['关闭', '开启'], +!this.audio.muted)}</div>
         <div class="line">配乐${choices('music', ['静音', '轻柔', '标准'], this.audio.musicLevel)}</div>
         <div class="line">漫游讲解${choices('voice', ['关闭', '开启'], +this.narrate)}</div>
         <p class="secondary">赴约时暂歇讲解。灯船修好后可夜游汴河。</p>
         <footer>${this.playing ? button('home', '返回题页') : ''}${button('help', '游玩指南')}${button('close', '完成', true)}</footer>`,
      );
    } else if (name === 'help') {
      const keys = this.controls.isTouch
        ? [
            ['移动', '左下摇杆行走，推满疾行'],
            ['环顾', '滑动画面转动视角'],
            ['对话', '靠近人物，轻触名字交谈或问路'],
            ['游览', '点风纹图标鸟瞰，再点落地'],
          ]
        : [
            ['行走', 'W A S D 或方向键，按住 Shift 疾行'],
            ['环顾', '按住鼠标拖动环顾，点击画面锁定鼠标，Esc 释放'],
            ['视角', 'Z / X 左右转，R / F 抬头低头，C 回正'],
            ['交谈', '面对路人或店主按 E 问路，金色菱形为委托人'],
            ['鸟瞰', 'M 升空或落地'],
            ['手卷', 'J 查看任务和地标，P 打开设置'],
            ['登舟', 'B 乘舟游河，再按一次下船'],
          ];
      this.show(
        heading('入画游', '游玩指南') +
          `<p>《虹桥灯约》里，你要替阿满救船、访市、修灯。十程之后亲自掌舵，在汴河收三盏莲灯，接阿禾回家。</p>
        <p>第一程学会踏风，行走时${this.controls.isTouch ? '点右侧「踏风」' : '按 Q'}加速。手卷里可以追纸鹤、读家书、换衣装${this.controls.isTouch ? '' : '（快捷键 I）'}。点朱印回看故事、原卷和史料。</p>
        <p>题页的「汴河竞渡」可直接开赛。金灯得分，青灯补风，冲刺时金灯翻倍。可与船手、本机最佳航迹或身边的朋友比赛。</p>
        <p>自由漫游从郊野入城，沿途有十三处讲解。登舟后可切换船头与舟外视角。</p>
        <dl>${keys.map(([title, desc]) => `<div><dt>${title}</dt><dd>${desc}</dd></div>`).join('')}</dl>
        <p class="secondary">点底部手卷可直达地标，也可乘舟穿过虹桥。每完成一段委托，进度会自动保存在本机浏览器。</p>
        <footer>${button('close', '知道了', true)}</footer>`,
      );
    } else if (name === 'about') {
      this.show(
        heading('北宋 · 张择端', '画卷小记') +
          `<div class="original"></div>
        <p>《清明上河图》卷，绢本设色，现藏故宫博物院。展卷自右而左，郊外的驴队、桥下的漕船与城内的酒楼渐次入眼。</p>
        <p>《虹桥灯约》借阿满兄妹的约定，串起桥下的号令、铺前的招牌和汴京市声。每程后有一则“画外一笔”，可从手卷重读。</p>
        <p class="secondary">画中场景为三维演绎。委托、对话及货单均属游戏虚构。上图为原卷局部。</p>
        <footer>${button('close', '合卷', true)}</footer>`,
      );
    } else if (name === 'journal') {
      const map = sites.map(([site], i) => button('site-' + i, site)).join('');
      this.show(journal(this, map, seals(this.step)));
    }
  }
  act(action) {
    const [key, value] = action.split('-'),
      n = Number(value);
    if (key === 'race') return this.regatta.action(value);
    if (key === 'letter') {
      const page = entry(this, key, n);
      if (page) this.show(page);
      return;
    }
    if (key === 'chase' && letters[n] && this.profile.level >= letters[n].step) {
      this.leaveBoat();
      this.close();
      this.courier.start(n);
      return;
    }
    if (key === 'wear' || key === 'equip') {
      if (!outfits[n] || outfits[n].step > this.profile.level) return;
      this.profile.worn = n;
      this.save();
      this.tone(0);
      if (key === 'wear') this.open('wardrobe');
      else {
        const b = content.querySelector('[data-do="equip-' + n + '"]');
        if (b) {
          b.disabled = true;
          b.textContent = '已穿戴';
        }
      }
      return;
    }
    if (key === 'run' || key === 'assist') {
      if (this.step !== 10 || this.run.active) return;
      this.leaveBoat();
      this.close();
      this.courier.reset();
      this.audio.stopVoice();
      this.setPeriod(3);
      this.world.boats.setPassage('saved');
      document.body.classList.add('sailing');
      this.run.start({ assist: key === 'assist', magnet: this.profile.level >= 4 });
      return;
    }
    if (key === 'night') {
      this.leaveBoat();
      this.setPeriod(3);
      if (this.camera.aspect < 1) this.controls.travel(395.7, 23, -0.96, -0.045);
      else this.controls.travel(395.6, 56, -0.6, -0.03);
      this.close();
      return;
    }
    if (key === 'note') {
      if (!Number.isInteger(n) || n < 0 || n >= this.step) return;
      const c = stops[n];
      this.show(
        heading('第' + ranks[n] + '程　·　' + c.place, c.title) +
          `<p>${c.result}</p><div class="memo">${c.prize}</div>` +
          giftCard(n + 1, this.profile.worn) +
          historicalNote(c, true) +
          `<footer>${button('journal', '返回手卷')}${button('close', '继续游览', true)}</footer>`,
      );
      return;
    }
    if (key === 'home') {
      this.home();
      return;
    }
    if (key === 'restart') {
      this.leaveBoat();
      this.profile.finished = false;
      this.score = 0;
      this.step = 0;
      this.save();
      this.close();
      this.start(true);
      return;
    }
    if (key === 'quality' || key === 'period' || key === 'sound' || key === 'voice' || key === 'music') {
      if (key === 'music') this.audio.setMusic(n);
      if (key === 'quality' && this.level !== n) {
        this.level = n;
        this.quality(n);
      }
      if (key === 'period') {
        this.setPeriod(n);
      }
      if (key === 'sound' && this.audio.muted === Boolean(n)) $('mute-btn').click();
      if (key === 'voice') {
        this.narrate = !!n;
        this.audio.guide = this.narrate && !this.story;
        if (!this.audio.guide) this.audio.stopVoice();
      }
      this.open('settings');
      return;
    }
    if (key === 'boat') {
      this.close();
      this.boat();
      return;
    }
    if (key === 'site' || key === 'guide') this.leaveBoat();
    if (key === 'site') {
      this.audio.stopVoice();
      this.controls.travel(...sites[n].slice(1));
      this.close();
      return;
    }
    if (key === 'guide') {
      this.toGuide();
      this.close();
      return;
    }
    if (key === 'roam') {
      this.story = false;
      this.audio.guide = this.narrate;
      this.refreshWorld();
      this.close();
      return;
    }
    if (key === 'close') {
      this.close();
      return;
    }
    this.open(key);
  }

  leaveBoat() {
    if (!this.controls.deck) return;
    this.controls.travel(...this.returnTo);
    $('view-btn').hidden = false;
    document.body.classList.remove('aboard');
    this.audio.guide = this.narrate && !this.story;
    this.label = '';
    interact.hidden = this.pin.hidden = true;
  }
  boat() {
    this.neighbors.clear();
    if (this.controls.deck) {
      this.leaveBoat();
      return;
    }
    this.audio.stopVoice();
    this.audio.guide = false;
    this.returnTo = this.controls.flyMode
      ? [371, -9, -1.6, -0.1]
      : [this.controls.pos.x, this.controls.pos.z, this.controls.yaw, this.controls.pitch];
    this.controls.travel(415, 58, -0.24, -0.055);
    this.controls.deck = this.world.boats.board();
    document.body.classList.add('aboard');
    $('view-btn').hidden = false;
    this.pin.hidden = true;
    this.label = '';
    this.toast(this.controls.isTouch ? '轻触风纹图标切换舟内外视角' : '泛舟汴河 · 按 M 切换舟内外视角');
  }
  engage() {
    if (!sheet.open && !this.controls.deck && this.story && this.step === 10 && !this.profile.finished) {
      this.open('sail');
      return;
    }
    if (this.neighbors.target && !sheet.open) {
      this.neighbors.ask();
      return;
    }
    if (this.controls.deck) {
      this.leaveBoat();
      return;
    }
    const c = this.current;
    if (!c || !this.near || sheet.open || this.film) return;
    this.show(
      heading('第' + ranks[this.step] + '程　·　' + c.place, c.title) +
        `<p class="speech"><b>${c.actor}</b>${c.line}</p><p class="task">${c.instruction}</p>
      <div class="stage"></div><div aria-live="polite" class="feedback"></div>
      <footer><button class="small" id="hint">讨个提示</button><button class="small primary" id="check">${c.submit}</button></footer>`,
    );
    const aid = makePuzzle(
      this.step,
      content,
      () => this.pass(),
      (kind) => this.tone(kind),
    );
    if (aid && this.profile.level >= 5) {
      const charm = document.createElement('button');
      charm.id = 'insight';
      charm.className = 'small';
      charm.textContent = '点睛';
      charm.title = '用朱绢点睛，帮你做对一步';
      $('hint').after(charm);
      charm.onclick = () => {
        const line = aid();
        if (line) {
          this.tone(1);
          charm.disabled = true;
          charm.textContent = '已点睛';
        }
        content.querySelector('.feedback').textContent = line || '都已对上，试试交卷吧。';
      };
    }
  }
  pass() {
    const c = this.current;
    this.step++;
    this.courier.reset();
    if (this.step === 4 || this.step === 7 || this.step === 10)
      this.setPeriod(this.step === 4 ? 1 : this.step === 7 ? 2 : 3);
    this.save();
    this.tone(1);
    this.label = '';
    this.near = false;
    interact.hidden = this.pin.hidden = true;
    if (c.kind === 'orders') {
      this.world.boats.setPassage('start');
      this.film = 'rescue';
      document.body.classList.add('film');
      $('skip').hidden = false;
      this.close();
      return;
    }
    this.result(c);
  }
  result(c) {
    this.show(reward(this, c, historicalNote(c)));
  }
  delivered(id, elapsed) {
    const l = letters[id],
      p = this.profile;
    const record = !p.times[id] || p.times[id] > elapsed;
    if (record) p.times[id] = elapsed;
    this.save();
    const all = p.times.every(Boolean);
    this.show(
      heading('纸鹤传书 · ' + p.times.filter(Boolean).length + ' / 3 封', l.name) +
        `<p class="speech"><b>${l.mark}</b>${l.text}</p>
       <div class="memo">${elapsed.toFixed(1)} 秒　·　${record ? '新纪录' : '最快 ' + p.times[id].toFixed(1) + ' 秒'}</div>
       <p class="recall">${all ? (p.finished ? '番外「一船纸鹤」已解锁' : '接到阿禾后，可读番外「一船纸鹤」。') : '再收 ' + p.times.filter((t) => !t).length + ' 封，可在结局读到番外。'}</p>
       <footer>${button('chase-' + id, '再跑一次')}${button('letters', '信匣')}${all && p.finished ? button('ending', '读番外', true) : this.current ? button('guide', '前往委托', true) : button('journal', '手卷', true)}</footer>`,
    );
  }
  quitRun() {
    document.body.classList.remove('sailing');
    this.label = '';
    this.open('sail');
  }
  afterRun({ score, combo }) {
    document.body.classList.remove('sailing');
    this.label = '';
    this.score = score;
    this.combo = combo;
    const p = this.profile;
    p.best = Math.max(p.best, score);
    p.combo = Math.max(p.combo, combo);
    if (score < 3) {
      this.save();
      this.open('lost');
      return;
    }
    p.finished = true;
    this.save();
    this.reunion();
    this.tone(1);
    this.audio.stopVoice();
    this.audio.guide = false;
    this.controls.pause();
    this.film = 'reunion';
    this.filmTime = 0;
    this.courier.reset();
    document.body.classList.add('film');
    $('skip').hidden = false;
    $('subtitle').hidden = false;
  }
  homecoming(dt) {
    const t = (this.filmTime += dt);
    const words =
      t < 3.8
        ? '阿满　「那边，桥那边也有一尾鱼！」'
        : t < 7.6
          ? '阿禾　「哥！我在这儿！」'
          : '虹桥灯约　·　双鲤归舟';
    if ($('subtitle').textContent !== words) $('subtitle').textContent = words;
    if (t < 3.8) {
      this.camera.position.set(419 + t * 1.1, 5 + t * 0.55, -38 + t * 2);
      this.camera.lookAt(436, 5, 0);
    } else if (t < 7.6) {
      this.camera.position.set((this.camera.aspect < 1 ? 370.9 : 372.75) + (t - 3.8) * 0.235, 1.42, -8.28);
      this.camera.lookAt(376, 1.21, -8.25);
    } else {
      this.camera.position.set(390 - (t - 7.6) * 1.1, 16 + (t - 7.6) * 1.6, 45);
      this.camera.lookAt(432, 3, 0);
    }
    if (t >= 11) this.endFilm();
  }
  endFilm() {
    if (!this.film) return;
    const ending = this.film === 'reunion';
    this.film = false;
    if (ending) {
      document.body.classList.remove('film');
      $('skip').hidden = $('subtitle').hidden = true;
      this.controls.travel(371.8, -8.25, -1.56, -0.11);
      this.audio.guide = this.narrate && !this.story;
      this.open('ending');
      return;
    }
    this.world.boats.setPassage('saved');
    document.body.classList.remove('film');
    $('skip').hidden = true;
    this.result(stops[bridgeIndex]);
  }

  update(dt = 0) {
    if (!this.playing) return;
    const running = this.run.active || this.regatta.active;
    this.wardrobe.update(dt, {
      worn: this.profile.worn,
      running,
      aboard: !!this.controls.deck,
      visible: !this.film && !this.viewfinder && !this.courier.active,
    });
    if (this.regatta.active) {
      this.regatta.update(dt);
      return;
    }
    if (running) {
      this.run.update(dt);
      return;
    }
    const chasing = this.courier.active;
    this.courier.update(dt);
    if (chasing) return;
    if (this.film === 'reunion') {
      this.homecoming(dt);
      return;
    }
    if (this.film) {
      const t = this.world.boats.passage;
      // Two real cameras on either side of the bridge. Cut as the bow passes underneath.
      if (t < 5.1) this.camera.position.set(422 + t, 5.1 - t * 0.35, -25 - t * 0.62);
      else this.camera.position.set(454 - (t - 5.1), 3.8 + (t - 5.1) * 0.82, 22 + (t - 5.1) * 2.7);
      const hull = this.world.boats.drama.g.position;
      this.camera.lookAt(hull.x, 2.55, hull.z);
      if (t >= 9.98) this.endFilm();
      return;
    }
    if (this.controls.deck) {
      if (this.controls.deck.position.z < -65) {
        this.leaveBoat();
        this.toast('舟行已毕，回到岸上。');
        return;
      }
      if (this.label !== 'boat') {
        $('mission').innerHTML =
          glyph('scroll') + '<span><strong>泛舟汴河</strong><small>观虹桥 · 约 44 秒</small></span>';
        interact.textContent = this.controls.isTouch ? '下船回岸' : 'E　下船回岸';
        interact.hidden = false;
        this.label = 'boat';
      }
      return;
    }
    const c = this.current,
      p = this.controls.pos;
    let label = '',
      sub = '';
    if (c) {
      const dx = c.x - p.x,
        dz = c.z - p.z;
      const distance = Math.hypot(dx, dz);
      this.near = distance < 5.5 && this.controls.flyT < 0.12;
      const a = Math.atan2(-dx, -dz) - this.controls.yaw;
      const dir =
        Math.cos(a) < -0.45
          ? '身后'
          : Math.abs(Math.sin(a)) < 0.22
            ? '前方'
            : Math.sin(a) > 0
              ? '左侧'
              : '右侧';
      label = '第' + ranks[this.step] + '程 · ' + c.title;
      sub = this.near ? '与' + c.actor + '交谈' : c.place + '　' + dir + ' ' + Math.round(distance) + ' 米';
      if (this.controls.flyMode && distance < 6) sub = '落地后与' + c.actor + '交谈';
      interact.hidden = !this.near;
      this.camera.updateMatrixWorld();
      const v = this.point.set(c.x, walkHeight(c.x, c.z) + 2.12, c.z).project(this.camera);
      this.pin.hidden =
        distance > 105 ||
        v.z > 1 ||
        v.z < 0 ||
        Math.abs(v.x) > 0.88 ||
        Math.abs(v.y) > 0.8 ||
        (1 - v.y) * innerHeight * 0.5 < 119;
      if (!this.pin.hidden) {
        this.pin.style.left = (v.x + 1) * 50 + '%';
        this.pin.style.top = (1 - v.y) * 50 + '%';
        this.pin.style.pointerEvents = this.near ? 'auto' : 'none';
        this.pin.tabIndex = this.near ? 0 : -1;
      }
    } else {
      const pending = this.story && !this.profile.finished;
      label = pending
        ? '终章 · 汴河引灯'
        : this.profile.finished
          ? this.profile.best === 9
            ? '汴河灯魁'
            : '双鲤归舟'
          : '手卷导览';
      sub = pending ? '驾灯船接阿禾回家' : this.controls.isTouch ? '点此打开手卷' : '按 J 展开手卷';
      this.near = false;
      interact.hidden = !pending;
      if (pending) interact.textContent = (this.controls.isTouch ? '' : 'E　') + '登船引灯';
    }
    if (this.story && this.step === 10 && !this.profile.finished) this.neighbors.clear();
    else this.neighbors.update();
    if (this.label !== label + sub) {
      this.label = label + sub;
      $('mission').innerHTML =
        glyph(this.story ? 'book' : 'compass') +
        `<span>${c ? `<em>${chapter(this.step)[0]}　${this.step}/10</em>` : ''}<strong>${label}</strong><small>${sub}</small></span>`;
      if (c) {
        interact.textContent = (this.controls.isTouch ? '' : 'E　') + '与' + c.actor + '交谈';
        this.pin.innerHTML = `<span>${c.actor}</span><i></i>`;
      }
    }
  }
}
