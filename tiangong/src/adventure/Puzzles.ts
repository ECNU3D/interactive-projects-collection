import {
  ALL,
  elements,
  flip,
  initialSky,
  mirrorStart,
  notes,
  ports,
  recipe,
  skyHint,
  stars,
  trace,
  tune,
  type Progress,
} from './Stars';
import { chart, ink, seal } from './Art';

export const button = (action: string, label: string, primary = false) =>
  '<button type="button" data-do="' +
  action +
  '" class="az-btn' +
  (primary ? ' primary' : '') +
  '">' +
  label +
  '</button>';
const status = '<p class="az-feedback" role="status"></p>';
const instruments = [
  seal(4),
  ink(
    '<ellipse cx="24" cy="12" rx="17" ry="6"/><path d="M7 12Q2 24 7 36Q24 47 41 36Q46 24 41 12M6 18Q24 29 42 18M6 32Q24 43 42 32"/><circle cx="24" cy="28" r="2"/>',
  ),
  ink('<path d="M5 25L20 10L44 28L38 36L20 23L11 32ZM20 10V3M15 4H25"/><circle cx="20" cy="17" r="2"/>'),
];

export type Sound = (frequency: number, instrument?: number) => void;

/** 谜题与星图共用原生模态框。离开面板即取消所有尚未发出的音符。 */
export class Puzzles {
  private timers: number[] = [];
  constructor(
    private panel: HTMLElement,
    private p: Progress,
    private sound: Sound,
    private save: () => void,
  ) {}

  stop() {
    this.timers.forEach(clearTimeout);
    this.timers.length = 0;
  }
  private later(fn: () => void, delay: number) {
    this.timers.push(window.setTimeout(fn, delay));
  }
  private find(sel: string) {
    return this.panel.querySelector<HTMLElement>(sel)!;
  }
  private bind(key: string, fn: () => void) {
    this.find('[data-do="' + key + '"]').onclick = fn;
  }
  private say(text: string) {
    this.find('.az-feedback').textContent = text;
  }

  music(won: () => void) {
    this.panel.innerHTML =
      '<p>听六拍钟鼓，按原序敲回。也可以看亮起的乐器。</p>' +
      '<div class="az-beats">' +
      tune.map(() => '<i></i>').join('') +
      '</div>' +
      '<div class="az-keys">' +
      notes.map((name, i) => '<button data-note="' + i + '">' + instruments[i] + name + '</button>').join('') +
      '</div>' +
      status +
      '<div class="az-row">' +
      button('assist', '看乐谱') +
      button('play', '再听一次', true) +
      '</div>';
    const keys = [...this.panel.querySelectorAll<HTMLButtonElement>('[data-note]')];
    const bars = [...this.panel.querySelectorAll<HTMLElement>('.az-beats i')];
    let step = 0,
      playing = false,
      assisted = false;
    const beat = (i: number) => {
      this.sound([392, 122, 659][i], i);
      keys[i].classList.add('struck');
      this.later(() => keys[i].classList.remove('struck'), 300);
    };
    const reset = () => {
      step = 0;
      bars.forEach((b, j) => {
        b.className = '';
        b.textContent = assisted ? notes[tune[j]] : '';
      });
    };
    const play = () => {
      this.stop();
      reset();
      playing = true;
      keys.forEach((k) => {
        k.disabled = true;
        k.className = '';
      });
      this.say('听一听，留意每一拍。');
      tune.forEach((n, j) =>
        this.later(
          () => {
            beat(n);
            bars[j].textContent = notes[n];
            bars[j].className = 'lit';
          },
          350 + j * 590,
        ),
      );
      this.later(
        () => {
          playing = false;
          keys.forEach((k) => (k.disabled = false));
          reset();
          this.say('轮到你了');
        },
        350 + tune.length * 590,
      );
    };
    keys.forEach(
      (key, i) =>
        (key.onclick = () => {
          if (playing) return;
          beat(i);
          if (tune[step] !== i) {
            this.say('第 ' + (step + 1) + ' 拍不合。重头再奏。');
            reset();
            return;
          }
          bars[step].className = 'lit';
          bars[step].textContent = notes[i];
          step++;
          this.say('已奏 ' + step + ' / ' + tune.length + ' 拍');
          if (step === tune.length) won();
        }),
    );
    this.bind('play', play);
    this.bind('assist', () => {
      this.stop();
      playing = false;
      keys.forEach((k) => {
        k.disabled = false;
        k.className = '';
      });
      assisted = !assisted;
      this.find('[data-do="assist"]').textContent = assisted ? '收起乐谱' : '看乐谱';
      reset();
      this.say(assisted ? '照着上方乐谱，从左到右敲击。' : '凭记忆再试一次。');
    });
    play();
  }

  fire(won: () => void) {
    this.panel.innerHTML =
      '<p>依丹诀次第入炉，每种只可用一次。</p>' +
      '<blockquote>雨润青枝，枯木生焰。<br>余烬归尘，土中藏金。</blockquote>' +
      '<div class="az-beats">' +
      elements.map(() => '<i></i>').join('') +
      '</div>' +
      '<div class="az-keys">' +
      elements
        .map((e, i) => '<button data-element="' + i + '">' + seal([4, 1, 2, 6, 5][i]) + e + '</button>')
        .join('') +
      '</div>' +
      status +
      '<div class="az-row">' +
      button('hint', '求一字') +
      button('undo', '退一步') +
      button('reset', '重排') +
      '</div>';
    const keys = [...this.panel.querySelectorAll<HTMLButtonElement>('[data-element]')];
    const bars = [...this.panel.querySelectorAll<HTMLElement>('.az-beats i')];
    const order: number[] = [];
    const draw = () => {
      bars.forEach((b, j) => {
        b.textContent = elements[order[j]] ?? '';
        b.className = j < order.length ? 'lit' : '';
      });
      keys.forEach((k, i) => (k.disabled = order.includes(i)));
      this.say(order.length === 5 ? '顺序有误，退一步或重排。' : '');
    };
    this.bind('reset', () => {
      order.length = 0;
      draw();
    });
    this.bind('undo', () => {
      order.pop();
      draw();
    });
    this.bind('hint', () => {
      const j = recipe.findIndex((v, i) => order[i] !== v);
      this.say('第 ' + (j + 1) + ' 位应为「' + elements[recipe[j]] + '」。');
    });
    keys.forEach(
      (key, i) =>
        (key.onclick = () => {
          order.push(i);
          this.sound(320 + i * 73);
          if (recipe.every((v, j) => order[j] === v)) won();
          else draw();
        }),
    );
  }

  moon(won: () => void) {
    this.panel.innerHTML =
      '<p>点按镜片，顺时针转动九十度。让左上方的月光流入右下方的玉盏。</p>' +
      '<div class="az-mirror">' +
      mirrorStart.map((_, i) => '<button data-tile="' + i + '"></button>').join('') +
      '</div>' +
      status +
      '<div class="az-row">' +
      button('hint', '指点一格') +
      button('reset', '复原') +
      '</div>';
    const tiles = [...this.panel.querySelectorAll<HTMLButtonElement>('[data-tile]')];
    const draw = () => {
      const { lit, won: solved } = trace(this.p.mirror);
      if (solved) {
        won();
        return;
      }
      tiles.forEach((tile, i) => {
        const mask = ports(i, this.p.mirror[i]);
        const dirs = [0, 1, 2, 3].filter((d) => mask & (1 << d));
        const [a, b] = dirs.map((d) => ['24 0', '48 24', '24 48', '0 24'][d]);
        const path = 'M' + a + ' Q24 24 ' + b;
        tile.innerHTML = ink(
          '<path d="' +
            path +
            '" stroke-width="7" opacity=".21"/><path d="' +
            path +
            '" stroke-width="2"/>' +
            '<path d="M3 10V3H10 M38 45H45V38" stroke-width=".8" opacity=".5"/>',
        );
        tile.className = lit.includes(i) ? 'lit' : '';
        tile.setAttribute(
          'aria-label',
          '镜片 ' +
            (i + 1) +
            '，连通' +
            dirs.map((d) => '上右下左'[d]).join('和') +
            (lit.includes(i) ? '，已照亮' : ''),
        );
      });
      this.say('月光已流经 ' + lit.length + ' / 9 片');
      this.save();
    };
    tiles.forEach(
      (tile, i) =>
        (tile.onclick = () => {
          this.p.mirror[i] = (this.p.mirror[i] + 1) % 4;
          this.sound(320 + 50 * i);
          draw();
        }),
    );
    this.bind('hint', () => {
      const path = [0, 1, 2, 5, 4, 3, 6, 7, 8];
      const masks = [10, 10, 12, 6, 10, 9, 3, 10, 10];
      const first = path.find((i) => ports(i, this.p.mirror[i]) !== masks[i])!;
      tiles.forEach((tile, i) => tile.classList.toggle('focus', i === first));
      this.say(
        '让金框中的镜片连通' +
          [0, 1, 2, 3]
            .filter((d) => masks[first] & (1 << d))
            .map((d) => '上右下左'[d])
            .join('和') +
          '。',
      );
    });
    this.bind('reset', () => {
      this.p.mirror = [...mirrorStart];
      draw();
    });
    draw();
  }

  finale(won: () => void) {
    this.panel.innerHTML =
      '<div class="az-split"><div class="az-sky"></div><div class="az-detail">' +
      '<h3>七曜归位</h3><p>点一颗星，它和左右两颗邻星都会明暗反转。点亮七星，唤醒大圣的「流金星轮」。</p>' +
      status +
      '<div class="az-row">' +
      button('hint', '指点一步') +
      button('reset', '复原') +
      '</div></div></div>';
    const draw = (hint = -1, focus = -1) => {
      const sky = this.find('.az-sky');
      const lit = (i: number) => !!(this.p.sky & (1 << i));
      sky.innerHTML = chart(lit, hint, true);
      this.say(
        hint >= 0
          ? '试着拨动「' + stars[hint].name + '曜」。'
          : '已点亮 ' + stars.filter((_, i) => lit(i)).length + ' / 7 颗',
      );
      sky.querySelectorAll<HTMLButtonElement>('button').forEach((btn, i) => {
        if (i === focus) btn.focus({ preventScroll: true });
        btn.onclick = () => {
          this.sound(392 + i * 62);
          this.p.sky = flip(this.p.sky, i);
          if (this.p.sky === ALL) {
            won();
            return;
          }
          this.save();
          draw(-1, i);
        };
      });
    };
    this.bind('hint', () => draw(skyHint(this.p.sky)));
    this.bind('reset', () => {
      this.p.sky = initialSky;
      this.save();
      draw();
    });
    draw();
  }
}
