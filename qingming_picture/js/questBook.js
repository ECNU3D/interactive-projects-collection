import { outfits, wardrobeMenu } from './wardrobe.js';
import { chapter, chapters, riverArt, giftCard, letters, gifts } from './story.js';

export const button = (action, label, primary = false) =>
  `<button data-do="${action}" class="small ${primary ? 'primary' : ''}">${label}</button>`;
export const heading = (label, title) => `<div class="eyebrow">${label}</div><h2>${title}</h2>`;
const footer = (...actions) => '<footer>' + actions.join('') + '</footer>';
const back = button('journal', '返回手卷');

export function opening() {
  return (
    heading('汴京 · 漕运码头', '虹桥灯约') +
    riverArt(1) +
    '<p class="speech"><b>阿满</b>“我和妹妹各有一盏鲤鱼灯。她随爹下江南那天，说好了，回京时就在虹桥下对灯。”</p>' +
    '<p>今夜阿禾的船就到。偏偏一阵风，撕碎了阿满的鱼灯。</p>' +
    chapters(0, false) +
    '<p class="recall">替阿满挣回脚钱，修好灯船，亲自掌舵接她回家。</p>' +
    footer(button('close', '应下灯约', true))
  );
}

export function journal(g, map, seals) {
  const { step, profile: p, current: s, story } = g;
  const [act, goal] = chapter(step);
  const canSail = step === 10;
  const lead = s
    ? button('guide', '去找' + s.actor, true)
    : canSail
      ? button('sail', p.finished ? '再战汴河' : '登船引灯', true)
      : '';
  const section = story || step > 0;
  return (
    heading(
      section ? '虹桥灯约　·　' + step + ' / 10 印' : '汴京行纪',
      story ? (p.finished ? '双鲤归舟' : act) : '手卷导览',
    ) +
    (story
      ? chapters(step, p.finished) +
        `<p class="recall">${p.finished ? '阿禾已平安回家。夜游虹桥，或再收一河灯火。' : goal}</p>`
      : '') +
    `<div class="chapterRow">${lead}${button('wardrobe', '衣箱 · ' + outfits[p.worn].name)}${p.level ? button('letters', '纸鹤传书 ' + p.times.filter(Boolean).length + '/3') : ''}</div>` +
    (s ? `<p class="recall">${s.place} · ${s.title}　下个奖励　${rewardName(step + 1)}</p>` : '') +
    (canSail
      ? `<div class="chapterRow">${p.finished ? button('ending', '重温结局') + button('night', '夜游虹桥') : ''}${button('again', '重开故事')}</div>`
      : '') +
    (section ? seals + (step ? '<p class="recall">点朱印回看故事、奖励与原卷局部</p>' : '') : '') +
    `<div class="original map"></div><div class="sites">${map}</div>
      <div class="board">${button('boat', g.controls.deck ? '下船回岸' : '乘舟游河')}</div>` +
    footer(
      button('home', '返回题页'),
      button('help', '指南'),
      story ? button('roam', '自由漫游') : button('close', '继续游览', true),
    )
  );
}

function rewardName(n) {
  const item = gifts[n - 1][1];
  return typeof item === 'number' ? outfits[item].name : item;
}
export function reward(g, c, note) {
  const { step: n, current: next, profile: p } = g;
  const index = letters.findIndex((r) => r.step === n);
  const newChapter = n === 4 || n === 7;
  return (
    heading(
      `${chapter(n - 1)[0]}　·　${n} / 10 印`,
      [
        '',
        '河上传来一声喊',
        '大船脱险',
        '画背的地址',
        '两枚印，合了',
        '半幅旧灯皮',
        '成对的鲤鱼',
        '迟到的口信',
        '东游与西游',
        '金鳞跃纸',
        '灯船已成',
      ][n],
    ) +
    chapters(n, false) +
    `<p>${c.result}</p>` +
    giftCard(n, p.worn) +
    `<p class="recall">${newChapter || !next ? chapter(n)[0] + '　' + chapter(n)[1] : `下一程　${next.place} · ${next.actor}`}</p>` +
    (index >= 0 && !p.times[index]
      ? '<p class="trail-call">路上有三只纸鹤，追上它们，读一封兄妹旧信。</p>'
      : '') +
    (next
      ? footer(
          button('close', '自行前往'),
          button('guide', index >= 0 ? '直达' : '直达下一程', index < 0 || !!p.times[index]),
          index >= 0 ? button('letter-' + index, '踏风追鹤', !p.times[index]) : '',
        )
      : footer(button('journal', '查看手卷'), button('sail', '出发接阿禾', true))) +
    `<details class="history"><summary>画外一笔 · ${c.title}</summary>${note}</details>`
  );
}

function records(p) {
  return `<div class="stats"><span>最高收灯 <b>${p.best} / 9</b></span><span>最长连收 <b>${p.combo}</b></span></div>`;
}
export function entry(g, key, id) {
  const { step, profile: p } = g;
  const total = p.times.filter(Boolean).length;
  if (key === 'wardrobe')
    return wardrobeMenu(p.level, p.worn) + footer(back, button('close', '回到画中', true));
  if (key === 'again')
    return (
      heading('虹桥灯约', '再赴灯约') +
      '<p>重新出发会清空这次的十程印记，保留衣装、身法、纸鹤来信和引灯纪录。</p>' +
      footer(button('close', '取消'), button('restart', '重新出发', true))
    );
  if (key === 'letters') {
    return (
      heading('支线　·　拾得 ' + total + ' / 3 封', '纸鹤传书') +
      '<p>沿街追上三只纸鹤，拼出一封旧信。集齐三封，通关后可读番外「一船纸鹤」。</p>' +
      letters
        .map(
          ({ name, step: n }, i) =>
            `<div class="line">${name}${p.level >= n ? button('letter-' + i, p.times[i] ? '读信 · ' + p.times[i].toFixed(1) + ' 秒' : '追纸鹤', !p.times[i]) : `<small>第 ${n} 程解锁</small>`}</div>`,
        )
        .join('') +
      footer(
        back,
        total === 3 && p.finished ? button('ending', '读番外', true) : button('close', '继续旅程', true),
      )
    );
  }
  if (key === 'letter' && letters[id] && p.level >= letters[id].step) {
    const l = letters[id];
    return (
      heading('纸鹤传书　·　其' + '一二三'[id], l.name) +
      (p.times[id]
        ? `<p class="speech"><b>${l.mark}</b>${l.text}</p><p class="recall">最快 ${p.times[id].toFixed(1)} 秒　·　已收 ${total} / 3 封</p>`
        : '') +
      `<p>${g.controls.isTouch ? '推摇杆前进，滑动画面转身，点「踏风」加速。' : '用 W 前进，A / D 横移，按 Q 踏风加速。'}顺着金光，依次靠近三只纸鹤。</p>
    <p class="secondary">迈步开始计时，不限时。${g.controls.isTouch ? '点上方距离' : '按 E'}转向纸鹤。收信后可直达下一程。</p>` +
      footer(button('letters', '信匣'), button('chase-' + id, p.times[id] ? '挑战纪录' : '沿街追鹤', true))
    );
  }
  if (key === 'sail' && step === 10) {
    return (
      heading('终章 · 虹桥灯约', '汴河引灯') +
      riverArt(10) +
      '<p class="speech"><b>阿满</b>“我来撑篙，你来掌舵。咱们顺着灯火过桥，她准能认出这尾鲤鱼！”</p>' +
      `<p>小舟会自动前进。${g.controls.isTouch ? '按住屏幕两侧的舵钮' : '按住 A / D 或 ← / →'}左右转向，松开直行。瞄准发光的莲灯，九盏中收齐<b>三盏</b>就能接到阿禾。</p>` +
      records(p) +
      '<p class="recall">揽月钩已挂好　·　助航模式航速更慢，收灯范围更大</p>' +
      footer(button('assist', '助航出发'), button('run', '掌舵出发', true))
    );
  }
  if (key === 'lost' && step === 10) {
    return (
      heading('汴河引灯 · ' + g.score + ' / 9 盏', '再借一点灯火') +
      `<p>还差 ${3 - g.score} 盏。老艄公把船送回了桥头。早些转舵，等莲灯对准船头就松手。</p>` +
      records(p) +
      footer(button('journal', '回岸'), button('run', '再来一次'), button('assist', '助航再试', true))
    );
  }
  if (key === 'ending' && p.finished) {
    return (
      heading('虹桥灯约 · 全剧终', p.best === 9 ? '九灯映双鲤' : '双鲤归舟') +
      riverArt(10) +
      '<p>一盏小灯从船篷后探出来。两尾鲤鱼隔水相望，水纹一荡，像是游在了一起。</p>' +
      '<p class="speech"><b>阿禾</b>“哥，这回是我先看见你的。”</p>' +
      (g.score >= 3 ? `<p class="recall">本次收灯 ${g.score} / 9　·　连收 ${g.combo} 盏</p>` : '') +
      records(p) +
      giftCard(11, p.worn) +
      (total === 3
        ? '<div class="extra"><b>番外 · 一船纸鹤</b><p>阿满掀开船篷，纸鹤从脚边一直铺到船尾。阿禾捡起一只，退开三步，向他招手。“这回换我领你过桥啦！”</p></div>'
        : `<p class="recall">纸鹤来信 ${total} / 3　·　集齐解锁番外「一船纸鹤」</p>`) +
      (p.best === 9 ? '<p class="recall">九盏全收 · 获得「汴河灯魁」称号</p>' : '') +
      footer(button('letters', '纸鹤传书'), button('sail', '再战汴河'), button('night', '夜游虹桥', true))
    );
  }
}
