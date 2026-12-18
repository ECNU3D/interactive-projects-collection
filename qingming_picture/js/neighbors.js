import * as THREE from 'three';
import { walkHeight } from './layout.js';

const voices = {
  Silk: [
    '绸铺掌柜',
    '这匹缃色的绢，挪到日头底下瞧，才看得出经纬。',
    '前头那匹青的已经有人订了。若不急，等伙计再取一匹。',
  ],
  Herbs: ['香药掌柜', '刚把柜里的纸包分拣好，认准了签儿再拿。', '且等一等，伙计正去后架上给客人取货呢。'],
  Wine: ['酒家掌柜', '要一盏新酒，还是上楼临窗坐坐？', '河上来了一船客人，楼上只余两张空桌。'],
  Goods: ['行商', '今早才卸的货，还带着汴河上的水气。', '好货都在筐底，您慢慢挑。'],
  stall: ['摊主', '往前近些瞧。赶集的人多，留神脚下。', '日头高了，得把这摊子往阴凉处挪挪。'],
  assistant: ['伙计', '掌柜的叫我去取货。客官稍等，我这就来。', '前柜还有客人，劳驾让个身。'],
  buyer: ['买主', '从河那边走过来，就为赶这一回早市。', '我再问问价，待会儿还得往城里去。'],
  porter: ['脚夫', '我挑的这担子沉，过桥得贴着桥栏走。', '码头上有人记数，少了哪袋都得回去找。'],
  worker: ['力夫', '别挡在挑担人的前头，他们可不好收脚。', '脚程快的，来回跑两趟还能赶上饭点。'],
  farmer: ['农夫', '地头草上还有露，小心打湿了鞋。', '这几日风软，田边新抽的穗子最惹鸟儿。'],
  child: ['小童', '你听，桥上有人喊！我踮起脚才看得见船。', '我跟着大人来赶集。你瞧见卖饮子的摊子了么？'],
  woman: ['行人', '前头人挤人，跟着挑担的走倒快些。', '逛得渴了，城里街边有卖饮子的。'],
  scholar: ['读书人', '站上虹桥，往两岸看，一河的舟楫都收在眼里。', '只顾抬头认招牌，险些撞了扁担。'],
  merchant: ['商客', '过了城门还得核货，单子可不能丢。', '我同船家说好了，卸完货便来街口碰面。'],
  townsman: ['街坊', '要听市声就往城里去，要看船就上虹桥。', '在桥头歇一歇吧，等抬轿的过去再走。'],
};
function voice(p) {
  if (p.errand) return [p.errand.actor, p.errand.greeting];
  const k = p.shop?.kind;
  if (k === 'shop') {
    const place = p.shop.job.place;
    if (place.x === 924)
      return [
        '药铺掌柜',
        '这里是赵太丞家。门前两块长牌子，隔街也认得。',
        '这柜子有好些小抽屉，可别把药签儿弄混了。',
      ];
    if (place.x === 680)
      return ['书吏', '来交货的？把单据拿来，我替你查一查。', '客商过了关，先把货单交来。'];
    if (place.x === 814)
      return ['纸马铺掌柜', '新裁的纸还搁在里头，吹了风就乱了。', '来瞧瞧这新糊的纸马。路上可别叫人挤坏了。'];
    return voices[place.kind] || voices.Goods;
  }
  return voices[k] || voices[p.role] || voices.townsman;
}
function directions(x, c) {
  const target = c.place + '的' + c.actor;
  if (x < 388 && c.x > 484)
    return '找' + target + '？过虹桥，' + (c.x > 660 ? '穿城门，' : '') + '看路旁的招牌。';
  if (x > 660 && c.x < 660) return '找' + target + '？先出城门，顺大路往汴河走。';
  if (c.x === 436) return '老艄公在虹桥桥心，循着桥下船工的喊声去找他。';
  if (c.x === 376) return '阿满在西岸，挨着桥头那棵大柳树，挑担的便是。';
  if (c.x === 768 && x < 660) return '进了城沿街走，彩楼下写着孙羊正店，账房在门口。';
  if (c.x === 505 && x > 484) return '桥东头寻一座彩门，挂着「腳店」的就是了。';
  return '找' + target + '？沿着大路往' + (x < c.x ? '东' : '西') + '走，留神看金色的记号。';
}

export class Neighbors {
  constructor(game) {
    this.game = game;
    this.action = document.getElementById('ask');
    this.reply = document.getElementById('reply');
    this.action.onclick = () => this.ask();
    this.reply.onclick = () => this.clear();
    this.point = new THREE.Vector3();
  }
  clear() {
    if (this.speaker) {
      this.speaker.addressed = false;
      this.speaker = null;
      this.game.audio.chatting = false;
      document.body.classList.remove('asking');
      const { audio, playing } = this.game;
      if (playing && audio.current?.paused) audio.current.play().catch(() => audio.stopVoice());
    }
    this.reply.hidden = this.action.hidden = true;
    this.target = null;
  }
  ask() {
    if (this.speaker) {
      this.clear();
      return;
    }
    const p = this.target;
    if (!p) return;
    const { audio, current } = this.game;
    audio.chatting = true;
    audio.current?.pause();
    this.speaker = p;
    p.addressed = true;
    this.until = performance.now() + 5200;
    this.action.hidden = true;
    const [name, ...lines] = voice(p);
    p.questions = (p.questions ?? 0) + 1;
    const game = this.game;
    const completed = game.npcs.indexOf(p);
    const text =
      game.profile.finished && p === game.npcs[0]
        ? '阿禾到家啦。她带回来一船纸鹤，说是要一只只送给街坊。'
        : completed >= 0 && completed < game.step
          ? p.errand.after
          : current
            ? directions(p.x, current)
            : lines[(p.questions + Math.floor(p.seed)) % lines.length];
    this.reply.querySelector('b').textContent = name;
    this.reply.querySelector('span').textContent = text;
    this.reply.hidden = false;
    document.body.classList.add('asking');
  }
  update() {
    const { controls: c, camera, world, current, near } = this.game;
    const eye = c.pos;
    if (c.flyMode || c.flyT > 0.07 || (current && near)) {
      if (this.target || this.speaker) this.clear();
      return;
    }
    if (this.speaker) {
      if (performance.now() > this.until || Math.hypot(this.speaker.x - eye.x, this.speaker.z - eye.z) > 6)
        this.clear();
      return;
    }
    camera.updateMatrixWorld();
    let target,
      best = Infinity,
      anchorX,
      anchorY;
    for (const p of world.crowd.people) {
      if (
        p.parent ||
        p.external ||
        (p.guide && (!p.errand || p.errand === current)) ||
        p.shuttle ||
        p.task === 'watch' ||
        p.task === 'haul' ||
        p.shop?.kind === 'gallery'
      )
        continue;
      const dx = p.x - eye.x,
        dz = p.z - eye.z,
        d2 = dx * dx + dz * dz;
      if (d2 > (p.shop?.interior ? 21 : 10.5) || d2 < 0.25) continue;
      if (p.shop?.interior && dx * Math.sin(p.shop.facing) + dz * Math.cos(p.shop.facing) > -0.45) continue;
      const y = (p.fixedY ?? p.yGround ?? walkHeight(p.x, p.z) ?? 0) + 1.53 * p.s;
      if (Math.abs(y - eye.y) > 1.6) continue;
      const q = this.point.set(p.x, y, p.z).project(camera);
      if (q.z > 1 || q.z < 0 || Math.abs(q.x) > 0.46 || Math.abs(q.y) > 0.54) continue;
      const score = (q.x * q.x + q.y * q.y * 0.36) * 16 + d2 * 0.099 - (this.target === p ? 0.45 : 0);
      if (score < best) {
        target = p;
        best = score;
        anchorX = (1 + q.x) * 0.5;
        anchorY = (1 - q.y) * 0.5;
      }
    }
    if (!target) {
      this.action.hidden = true;
      this.target = null;
      return;
    }
    if (target !== this.target || this.action.hidden) {
      this.action.textContent =
        (c.isTouch ? '' : 'E　') +
        (current ? '向' + voice(target)[0] + '问路' : '与' + voice(target)[0] + '说话');
    }
    this.target = target;
    this.action.hidden = false;
    const x = THREE.MathUtils.clamp(innerWidth * anchorX, 98, innerWidth - 98);
    const y = Math.max(105, anchorY * innerHeight - 55);
    this.action.style.transform =
      'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0) translate(-50%,-100%)';
  }
}
