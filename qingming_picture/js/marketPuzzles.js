// The woodcuts and menus are interactive reconstructions. The shop and wares
// are historical, but the loose blocks, customers, quantities and prices are fictional.
function printShop(stage) {
  const blocks = [
    { glyph: '家', reversed: true },
    { glyph: '王', reversed: true },
    { glyph: '馬', reversed: false },
    { glyph: '紙', reversed: false },
  ];
  const places = ['一', '二', '三', '四'];
  stage.innerHTML = `<div class="mk-print">
    <div class="mk-type">
      <b class="mk-title">木版</b>
      <div class="mk-board">${blocks
        .map((_, i) => `<button type="button" data-flip="${i}"><span></span></button>`)
        .join('')}</div>
    </div>
    <div class="mk-switch">
      ${places
        .slice(0, 3)
        .map(
          (n, i) => `<button type="button" data-swap="${i}"
        aria-label="对调第${n}、第${places[i + 1]}字">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 20V3l-5 5M16 4v17l5-5"/></svg>
      </button>`,
        )
        .join('')}
    </div>
    <div class="mk-impression">
      <b class="mk-title">试印</b>
      <div class="mk-slip" role="img">${'<span></span>'.repeat(4)}</div>
    </div>
  </div>`;
  const buttons = stage.querySelectorAll('[data-flip]');
  const sample = stage.querySelector('.mk-slip');
  // In some fonts 王 is perfectly symmetrical. Never reject its mirror.
  const backwards = (b) => b.glyph !== '王' && !b.reversed;
  function render() {
    blocks.forEach(({ glyph, reversed }, i) => {
      const button = buttons[i];
      const wood = button.firstElementChild;
      const paper = sample.children[i];
      const orientation = glyph === '王' ? '左右近似对称' : reversed ? '反字' : '正字';
      button.setAttribute('aria-label', `第${places[i]}块，${glyph}，${orientation}，点击翻面`);
      wood.textContent = paper.textContent = glyph;
      wood.classList.toggle('mk-reversed', reversed);
      paper.classList.toggle('mk-reversed', !reversed);
    });
    sample.setAttribute(
      'aria-label',
      '试印自上而下为' + blocks.map((b) => (backwards(b) ? '反字' : '') + b.glyph).join('、'),
    );
  }
  render();
  return {
    choose({ swap, flip }) {
      if (swap != null) {
        const i = Number(swap);
        [blocks[i], blocks[i + 1]] = [blocks[i + 1], blocks[i]];
      } else {
        blocks[flip].reversed = !blocks[flip].reversed;
      }
      render();
    },
    aid() {
      const i = blocks.findIndex((b, k) => b.glyph !== '王家紙馬'[k]);
      if (i >= 0) {
        const correct = blocks.findIndex((b) => b.glyph === '王家紙馬'[i]);
        const [item] = blocks.splice(correct, 1);
        blocks.splice(i, 0, item);
        render();
        return '已把「' + item.glyph + '」移到第' + places[i] + '位。木版的左右也要留心。';
      }
      const bad = blocks.find(backwards);
      if (!bad) return;
      bad.reversed = true;
      render();
      return '已翻转「' + bad.glyph + '」的木版。看，纸上的印迹正了。';
    },
    validate() {
      const misplaced = blocks.findIndex((b, i) => b.glyph !== '王家紙馬'[i]);
      if (misplaced !== -1) return '试印的第' + places[misplaced] + '字排错了。先把店名顺过来。';
      const wrong = blocks.findIndex(backwards);
      if (wrong !== -1) return '纸上的「' + blocks[wrong].glyph + '」印反了，木版得反着刻。';
    },
  };
}

// The products occur together in Meng Yuanlao, Dongjing meng hua lu, vol. 8.
const goods = [
  [
    '冰雪凉水',
    3,
    `<path fill="#d3ded0" d="M8 16 22 7l12 5 7-4 10 10Z"/>
    <path fill="#faf5de" d="m15 15 7-8 5 6-4 4m8-5 10-4-3 7"/>
    <path fill="#66968c" d="M5 17h50q-3 12-20 14v3H25v-3Q8 29 5 17Z"/>
    <path stroke="#fbf2da" d="M10 21h40m-38 3h36"/>`,
  ],
  [
    '荔枝膏',
    4,
    `<ellipse fill="#af4a37" cx="30" cy="15" rx="17" ry="5"/>
    <path fill="#d8ad69" d="M11 15q19 7 38 0l-6 14-8 2v3H25v-3l-8-2Z"/>
    <path d="m35 16 16-12 4 2-17 11" fill="#91724c"/>
    <path stroke="#724137" d="M16 22q14 5 28 0m-26 4q12 4 24 0"/>`,
  ],
  [
    '卫州白桃',
    4,
    `<path fill="#7b9468" d="M32 12Q17-3 6 6q8 9 26 6Z"/>
    <path fill="#f4d7bd" d="M29 5c4 8 17 1 17 16S22 37 16 27q-7-14 13-22Z"/>
    <path stroke="#b76956" d="M29 6q10 9 5 19"/>`,
  ],
  [
    '金杏',
    2,
    `<path fill="#8c9c58" d="M29 14Q34 0 48 5q-2 7-19 9Z"/>
    <path d="M28 16 23 3"/><circle fill="#d8943f" cx="39" cy="22" r="10"/>
    <circle fill="#efb044" cx="22" cy="21" r="12"/><path stroke="#be6827" d="M25 10q8 9 1 18"/>`,
  ],
  [
    '红菱',
    3,
    `<path fill="#a94432" d="M3 9q9 10 19 2 8-6 16 0 10 8 19-2-1 13-15 13-12 19-24 0Q5 22 3 9Z"/>
    <path stroke="#ecc293" d="M23 16q7-6 14 0M30 17v8"/>`,
  ],
];

function drinksShop(stage, say, check) {
  const tickets = [
    { name: '阿满', budget: 5, clue: '饮名里有个雪字' },
    { name: '书生', budget: 7, clue: '果子在水里生长' },
  ];
  const orders = [
    [null, null],
    [null, null],
  ];
  let active = 0;
  const full = (order) => !order.includes(null);
  const price = (order) => order.reduce((sum, item) => sum + (goods[item]?.[1] || 0), 0);
  function menu(from, to) {
    return goods
      .slice(from, to)
      .map(
        ([name, cost, icon], index) => `
      <button type="button" data-item="${from + index}">
        <svg viewBox="0 0 60 38" aria-hidden="true">${icon}</svg>
        <b>${name}</b><small>${cost} 文</small>
      </button>`,
      )
      .join('');
  }
  stage.innerHTML = `<div class="mk-stall">
    <div class="mk-tickets">${tickets
      .map(
        ({ name, budget, clue }, i) => `
      <button type="button" data-ticket="${i}">
        <b>${name} <em>${budget} 文</em></b>
        <span>${clue}</span><small></small>
      </button>`,
      )
      .join('')}</div>
    <div class="mk-menu"><span>凉饮</span>${menu(0, 2)}</div>
    <div class="mk-menu"><span>鲜果</span>${menu(2, 5)}</div>
  </div>`;
  const bills = stage.querySelectorAll('[data-ticket]');
  const items = stage.querySelectorAll('[data-item]');
  function render() {
    bills.forEach((button, i) => {
      button.setAttribute('aria-pressed', i === active);
      const [drink, fruit] = orders[i];
      button.querySelector('small').textContent =
        (goods[drink]?.[0] || '待选饮') + ' · ' + (goods[fruit]?.[0] || '待选果');
    });
    items.forEach((button, i) => button.setAttribute('aria-pressed', orders[active].includes(i)));
    check.disabled = !orders.every(full);
  }
  render();
  return {
    choose({ ticket, item }) {
      if (ticket != null) active = Number(ticket);
      else {
        const order = orders[active];
        const id = Number(item);
        order[id < 2 ? 0 : 1] = id;
        if (full(order) && !full(orders[1 - active])) active = 1 - active;
      }
      render();
      const ticketName = tickets[active].name;
      say(
        check.disabled
          ? '正在配单 · ' + ticketName + '，已选 ' + price(orders[active]) + ' 文。'
          : orders.map((order, i) => tickets[i].name + ' ' + price(order) + ' 文').join('　·　'),
      );
    },
    aid() {
      const correct = [
        [0, 3],
        [1, 4],
      ];
      for (const i of [active, 1 - active]) {
        const k = orders[i].findIndex((v, j) => v !== correct[i][j]);
        if (k < 0) continue;
        const id = correct[i][k];
        active = i;
        this.choose({ item: id });
        return '已给' + tickets[i].name + '配上' + goods[id][0] + '，花去' + goods[id][1] + '文。';
      }
    },
    validate() {
      for (const [i, order] of orders.entries()) {
        const { name, budget } = tickets[i];
        const sum = price(order);
        if (sum !== budget)
          return (
            name + '的单子' + (sum > budget ? '多' : '少') + '了' + Math.abs(sum - budget) + '文，再算算。'
          );
        if (i === 0 && order[0] !== 0) return '阿满惦记的是名字里有「雪」的那一盏。';
        if (i === 1 && order[1] !== 4) return '书生要的是水里长的鲜果，再看一眼果盘。';
      }
    },
  };
}

export function makeMarketPuzzle(kind, root, pass, tone) {
  const stage = root.querySelector('.stage');
  const check = root.querySelector('#check');
  const feedback = root.querySelector('.feedback');
  const say = (text) => (feedback.textContent = text);
  const puzzle = kind === 'print' ? printShop(stage) : drinksShop(stage, say, check);
  stage.onclick = (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    tone(0);
    say('');
    puzzle.choose(button.dataset);
  };
  check.onclick = () => {
    const error = puzzle.validate();
    if (!error) return pass();
    tone(-1);
    say(error);
  };
  return () => puzzle.aid();
}
