// The market counts, errands and miniature bridge are game models. Historical
// observations and book references are kept with the corresponding stop.
function flags(stage, say) {
  const counts = [0, 0];
  let sign;
  const baskets = () => counts[0] + counts[1];
  const flags = () => counts[0] * 6 + counts[1] * 9;
  stage.innerHTML =
    `<div class="bales">
      <div class="bannerChoice"><strong>收旗人</strong>
        <button data-sign="foot" aria-pressed="false">脚店</button>
        <button data-sign="main" aria-pressed="false">正店</button></div>
      ` +
    ['青篓', '朱篓']
      .map(
        (name, i) => `<div class="loadRow">
        <strong>${name}<small>每篓${i ? '九' : '六'}面</small></strong>
        <button data-less="${i}" aria-label="卸下一只${name}">−</button>
        <output>0</output>
        <button data-basket="${i}" aria-label="装上一只${name}">＋</button></div>`,
      )
      .join('') +
    `<div class="cargoCount" aria-hidden="true"></div><output class="countTotal"></output></div>`;
  function display() {
    stage.querySelectorAll('.loadRow').forEach((row, i) => {
      row.querySelector('output').textContent = counts[i];
      row.querySelector('[data-less]').disabled = !counts[i];
      row.querySelector('[data-basket]').disabled = baskets() >= 10;
    });
    stage.querySelector('.cargoCount').innerHTML = Array.from(
      { length: 10 },
      (_, i) => `<i class="${i < counts[0] ? 'blue' : i < baskets() ? 'rust' : ''}"></i>`,
    ).join('');
    stage.querySelector('.countTotal').textContent = `已装 ${baskets()} / 10 篓　共 ${flags()} / 72 面`;
  }
  display();
  return {
    pick({ sign: choice, less, basket }) {
      if (choice) {
        sign = choice;
        for (const b of stage.querySelectorAll('[data-sign]'))
          b.setAttribute('aria-pressed', b.dataset.sign === choice);
      } else if (less !== undefined && counts[less]) counts[less]--;
      else if (basket !== undefined && baskets() < 10) counts[basket]++;
      display();
      if (baskets() === 10 && flags() !== 72) say('十篓都装满了，先卸下一篓再换。');
    },
    error() {
      if (!sign) return '先选收旗的人家，想想哪一类恰有七十二户。';
      if (sign !== 'main') return '脚店远不止七十二户，再看看伙计的话。';
      if (baskets() < 10) return `还空着 ${10 - baskets()} 只篓。`;
      if (flags() !== 72)
        return flags() > 72
          ? '多了 ' + (flags() - 72) + ' 面。换几只小篓试试。'
          : '还差 ' + (72 - flags()) + ' 面。换几只大篓试试。';
    },
  };
}

function signs(stage, say) {
  const names = ['久住王員外家', '趙太丞家', '劉家上色沉檀揀香'];
  const jobs = ['香料铺', '邸店 · 住宿', '医馆'];
  const pairs = [1, 2, 0];
  const clues = ['留心“久住”二字。', '太丞的官衔与医药有关。', '沉、檀说的是两种香木。'];
  let selected;
  const matched = new Set();
  stage.innerHTML = `<div class="shingleRack">
    <div>${names.map((name, i) => `<button data-shingle="${i}" aria-pressed="false">${name}</button>`).join('')}</div>
    <div>${jobs.map((job, i) => `<button data-trade="${i}">${job}</button>`).join('')}</div>
  </div>`;
  const signs = [...stage.querySelectorAll('[data-shingle]')];
  return {
    aid() {
      const i = selected ?? signs.findIndex((b) => !b.disabled);
      if (i < 0) return;
      this.pick({ shingle: i });
      this.pick({ trade: pairs[i] }, stage.querySelector('[data-trade="' + pairs[i] + '"]'));
      return '已配好「' + names[i] + '」。' + clues[i];
    },
    pick({ shingle, trade }, button) {
      if (shingle !== undefined) {
        selected = +shingle;
        for (const [i, b] of signs.entries()) b.setAttribute('aria-pressed', i === selected);
        say('替「' + names[selected] + '」选个行当。');
      } else if (selected === undefined) say('请先点左边的招牌。');
      else if (pairs[selected] !== +trade) say('这两家对不上。' + clues[selected]);
      else {
        matched.add(selected);
        const b = signs[selected];
        b.setAttribute('aria-pressed', false);
        b.disabled = button.disabled = true;
        b.className = button.className = 'paired';
        for (const el of [b, button])
          el.insertAdjacentHTML('afterbegin', `<b>${'壹贰叁'[matched.size - 1]}</b>`);
        selected = undefined;
        say(matched.size === 3 ? '三家招牌已配齐，请核对。' : '对上了，还剩 ' + (3 - matched.size) + ' 家。');
      }
    },
    error() {
      if (matched.size < 3) return '还有招牌没有配上行当。';
    },
  };
}

function route(stage, say) {
  // Source is the existing 3840 × 180 handscroll, not the in-game map.
  const views = [
    [1734, '河面上跨着木桥'],
    [90, '沿街商铺与行人'],
    [3180, '稀疏树木间的郊野小路'],
    [520, '夯土城墙和高门楼'],
  ];
  const path = [2, 0, 3, 1];
  const order = [];
  stage.innerHTML = `<div class="scrollScenes">${views
    .map(
      ([x, alt], i) =>
        `<button data-scene="${i}" style="--scene-offset:${(100 * x) / (3840 - 360)}%" aria-label="${alt}"><b></b></button>`,
    )
    .join('')}</div>`;
  const show = () =>
    stage.querySelectorAll('[data-scene]').forEach((el, i) => {
      const pos = order.indexOf(i);
      el.firstElementChild.textContent = pos < 0 ? '' : '壹贰叁肆'[pos];
      el.setAttribute('aria-pressed', pos >= 0);
      el.setAttribute('aria-label', views[i][1] + (pos >= 0 ? '，已选第' + (pos + 1) + '景' : ''));
    });
  show();
  return {
    aid() {
      const i = path.findIndex((v, k) => order[k] !== v);
      if (i < 0) return;
      const rest = order.indexOf(path[i]);
      if (rest >= 0) order.splice(rest, 1);
      order.splice(i, 0, path[i]);
      show();
      return '第' + '一二三四'[i] + '景是' + views[path[i]][1] + '，已归位。';
    },
    pick({ scene }) {
      const i = order.indexOf(+scene);
      if (i < 0) order.push(+scene);
      else order.splice(i, 1);
      show();
      say(order.length === 4 ? '四景已齐，核对后装卷。' : `已选 ${order.length} / 4 景`);
    },
    error() {
      if (order.length < 4) return '还缺 ' + (4 - order.length) + ' 幅画。';
      const wrong = order.findIndex((n, i) => n !== path[i]);
      if (wrong !== -1) {
        order.length = 0;
        show();
        return (
          ['第一景要先见郊野。', '离开郊野，先到汴河边。', '街市之前还要经过城门。'][wrong] + '请重新点选。'
        );
      }
    },
  };
}

function bridge(stage) {
  const choices = [
    ['梁材', 'stone', '条石', 'wood', '巨木'],
    ['支承', 'arch', '跨河无柱', 'pier', '河心立柱'],
    ['栏色', 'green', '青碧', 'red', '朱红'],
  ];
  const plan = ['stone', 'pier', 'green'];
  stage.innerHTML = `<div class="bridgePlan">
    <svg viewBox="0 0 450 126" role="img" aria-label="虹桥试样">
      <circle cx="338" cy="31" r="23" fill="#ce754e" opacity=".55"/>
      <path d="M0 86 Q30 76 78 90 T200 91 T320 90 T450 87 V126H0Z" fill="#698e81" opacity=".52"/>
      <g fill="none" stroke="#627461" stroke-width="1.5">
        <path d="M16 103h41m6 0h55m-48 8h32m14-11h22m-10 16h53m100-8h45m12-8h40m9 12h26m-12-14h39M245 119h82"/>
        <path d="m144 17 6 4 7-6m12 7 6 4 7-6m-61 10 6 4 7-6"/>
      </g>
      <path class="pier" d="M211 41h28v48h8v6h-44v-6h8z" fill="#817259" stroke="#5b503e" stroke-width="2"/>
      <path class="stone" d="M14 87Q225 -14 436 87L432 97Q225 4 18 97Z" fill="#988c74" stroke="#5f5139" stroke-width="2"/>
      <g class="wood" stroke="#66412b" fill="none" stroke-width="5">
        <path d="M15 91l109-46 120-9m191 55L326 45l-120-9M45 88l96-37 94-8 74 8 96 37"/>
        <path d="M92 53l7 18m17-23 5 13m208-13-5 13m34-8-7 18M164 38v13m122-13v13" stroke-width="3"/>
      </g>
      <g class="railing" stroke-width="3" fill="none">
        <path d="M14 86Q225 -14 436 86M14 71Q225 -29 436 71"/>
        ${Array.from({ length: 19 }, (_, i) => `<path d="M${14 + (i * 422) / 18} ${69 - (i * (18 - i) * 50) / 81}v17"/>`).join('')}
      </g>
      <path d="M0 82h38l17 17H0zm450 0h-38l-17 17h55z" fill="#8c7951"/>
      <g class="sampleBoat" fill="#674228"><path d="M-31 90h62l-9 7h-43z"/><path d="M-15 90q1-28 28-11l2 11" stroke="#593426" fill="#bc9353" stroke-width="2"/><path d="m-20 80-16 23" stroke="#694428" stroke-width="2"/></g>
    </svg>
    ${choices.map(([label, a, one, b, two], i) => `<div><b>${label}</b><button data-bridge="${a}" data-row="${i}">${one}</button><button data-bridge="${b}" data-row="${i}">${two}</button></div>`).join('')}
  </div>`;
  const display = () => {
    const svg = stage.querySelector('svg');
    svg.setAttribute('class', plan.join(' '));
    for (const button of stage.querySelectorAll('[data-bridge]'))
      button.setAttribute('aria-pressed', plan.includes(button.dataset.bridge));
    svg.setAttribute(
      'aria-label',
      '桥样：' + plan.map((key, i) => choices[i][choices[i].indexOf(key) + 1]).join('、'),
    );
  };
  display();
  return {
    aid() {
      const correct = ['wood', 'arch', 'red'];
      const row = correct.findIndex((v, i) => plan[i] !== v);
      if (row < 0) return;
      this.pick({ row, bridge: correct[row] });
      return [
        '“巨木虚架”，已把梁材换成巨木。',
        '“其桥无柱”，已撤去河心的桥柱。',
        '“饰以丹雘”，已把桥栏漆成朱红。',
      ][row];
    },
    pick({ row, bridge }) {
      plan[row] = bridge;
      display();
    },
    error() {
      if (plan[1] === 'pier') return '船行河心，前头有柱。该把水路让出来。';
      if (plan[0] === 'stone') return '河面已通。再看“巨木虚架”，桥梁该换什么材料？';
      if (plan[2] === 'green') return '还差一笔丹雘。试试另一种栏色。';
    },
  };
}

const creators = { flags, signs, route, bridge };
export function makeCityPuzzle(kind, root, pass, tone) {
  const stage = root.querySelector('.stage');
  const say = (message) => (root.querySelector('.feedback').textContent = message);
  const puzzle = creators[kind](stage, say);
  stage.onclick = (event) => {
    const button = event.target.closest('button');
    if (!button || button.disabled) return;
    say('');
    tone(0);
    puzzle.pick(button.dataset, button);
  };
  root.querySelector('#check').onclick = () => {
    const error = puzzle.error();
    if (!error) return pass();
    say(error);
    tone(-1);
  };
  if (puzzle.aid) return () => puzzle.aid();
}
