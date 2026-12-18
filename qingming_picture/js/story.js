import { outfits, portrait } from './wardrobe.js';

export const letters = [
  {
    step: 1,
    from: 381,
    to: 429,
    name: '桥头的纸鹤',
    mark: '阿满',
    text: '阿禾小时候怕过桥。我折只纸鹤搁在栏杆上，哄她再走三步。到桥那头，她手里有一大把鹤。',
  },
  {
    step: 5,
    from: 773,
    to: 810,
    name: '檐下的纸鹤',
    mark: '阿禾',
    text: '哥拿头一回挣的脚钱买了两盏鱼灯。他说，一条向东，一条向西，总有迎面碰上的时候。',
  },
  {
    step: 8,
    from: 704,
    to: 649,
    name: '城门的纸鹤',
    mark: '阿禾',
    text: '去年离京，哥在桥上追了好远。今夜轮到我先看见他了。我折了一船的纸鹤，想让他也当一回小孩子。',
  },
];
export function chapter(n) {
  if (n < 4) return ['壹 · 桥下惊涛', '救下漕船，挣回修灯的脚钱。'];
  if (n < 7) return ['贰 · 市井寻鲤', '寻红绢、访刻工，找回阿满的灯样。'];
  if (n < 10) return ['叁 · 一封家书', '找出阿禾的信，把灯样带回虹桥。'];
  return ['终章 · 汴河引灯', '驾船穿过虹桥，接住三盏莲灯，为阿禾引路。'];
}
export const gifts = [
  ['身法', '踏风步', '行走时按 Q 或点「踏风」，疾行 4 秒。'],
  ['引路', '金线引路', '发动踏风时，地上的金光会指向下一处委托。'],
  ['衣装', 1, '笠边一片柳，新衣配上柳叶穗饰。'],
  ['船具', '揽月钩', '收取纸鹤和莲灯的范围扩大四分之一。'],
  ['巧技', '朱绢点睛', '后五程可点「点睛」，每题帮你做对一步。'],
  ['衣装', 2, '换上水纹玉佩，登舟可见同色的船灯。'],
  ['身法', '踏风步 · 乘风', '疾行延长至 6 秒，回气只需 2 秒。'],
  ['家书', '阿禾的信', '最后一程纸鹤在城门外，集齐三封可看番外。'],
  ['衣装', 3, '锦袍系云结，赴一场灯火之约。'],
  ['灯船', '西游金鲤', '夜色已至。掌舵穿过虹桥，收三盏莲灯。'],
  ['衣装', 4, '两尾金鲤终于相逢。衣箱中可随时换上。'],
];
export function giftCard(n, worn) {
  const [type, item, desc] = gifts[n - 1];
  const suit = typeof item === 'number';
  const symbol = ['fly', 'compass', '', 'scroll', 'book', '', 'fly', 'book', '', 'scroll'][n - 1];
  return `<div class="gift"><div class="token">${suit ? portrait(item) : `<svg><use href="#${symbol}"/></svg>`}</div>
    <div><small>${type} · 已获得</small><strong>${suit ? outfits[item].name : item}</strong><span>${desc}</span></div>
    ${suit ? `<button class="small" data-do="equip-${item}" ${worn === item ? 'disabled' : ''}>${worn === item ? '已穿戴' : '穿戴'}</button>` : ''}</div>`;
}

// A small painted chapter strip. As the story advances, more lamps on the bridge light up.
export function riverArt(step = 0) {
  const lamps = Array.from({ length: 10 }, (_, i) => {
    const x = 32 + 42 * i,
      y = 28 + Math.pow((i - 4.5) / 4.5, 2) * 38;
    return `<g transform="translate(${x} ${y})"><path d="M0 5v-13h6" stroke="#d89658"/>
      <g transform="translate(6 -2)" opacity="${step > i ? 1 : 0.52}">
      ${step > i ? '<circle r="17" fill="url(#light)"/>' : ''}<ellipse rx="4.3" ry="5.7" fill="${step > i ? '#ffd175' : '#ad6a48'}" stroke="#e88142" stroke-width=".8"/>
      <path d="M0 6v3" stroke="#ee8f49"/></g></g>`;
  }).join('');
  return `<svg class="river-art" viewBox="0 0 448 108" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
   <defs><linearGradient id="skyInk" x2="0" y2="1"><stop stop-color="#102a33"/><stop offset=".72" stop-color="#557068"/><stop offset="1" stop-color="#263e3b"/></linearGradient>
   <radialGradient id="light"><stop stop-color="#ffae4a" stop-opacity=".9"/><stop offset="1" stop-color="#ffae4a" stop-opacity="0"/></radialGradient></defs>
   <path fill="url(#skyInk)" d="M0 0h448v108H0z"/>
   <circle cx="351" cy="30" r="19" fill="#ffe6ae"/>
   <path stroke="#eed49a" opacity=".43" d="M314 28h49m-24 3h54M68 17h38m-15-3h53M242 8h24"/>
   <path fill="#233e3e" d="M0 38l22 8 8-9 8 6 16 3 18-7 21 12 22 7 15-4 24 7 36 7 59-8 27 4 40-10 22 1 18-9 27-3 17-10 28 14 20-15v50H0z"/>
   <path fill="#142c2a" d="M0 48l24-10 22 10-6 1v25H0zm371 6 15-7 16 7-5 1v18h-20V55zm39-26q13 0 20-10 5 7 18 9v3l-5-1v7l5 3v3l-5-1v32h-28V42l-6-1 9-5v-7z"/>
   <path stroke="#e8aa56" stroke-width="3" stroke-dasharray="4 6" d="M8 52h27m343 6h17m26-25h21m-21 12h21"/>
   <path fill="#201e1b" d="M-5 74Q224-16 453 74v13h-91Q223 0 86 87H-5z"/>
   <path stroke="#cc8f59" stroke-width="3" d="M0 77Q224-13 448 77M84 86Q224-1 364 86"/>
   <path stroke="#cc8f59" stroke-dasharray="2 7" stroke-width="7" d="M0 71Q224-19 448 71"/>
   ${lamps}
   <path fill="#132b2a" d="M0 82h448v26H0z"/>
   <path stroke="#fed28a" opacity=".55" d="M8 86h53m9 3h27m-64 7h16m66-1h25m166-8h31m14 6h67m-34 4h37m-336-5h23m89 8h47m-73 4h38M28 100h38"/>
   <g class="lucky-boat"><path fill="#281e16" d="M161 80q46 8 106 0l-11 12h-78zm37 4V73q17-25 37 0v11"/>
   <path stroke="#d48a51" stroke-width="2" d="M162 80q55 8 105 0m-68-6q15-26 36 0m-46 9V53h-9"/>
   <circle cx="180" cy="63" r="25" fill="url(#light)"/><ellipse cx="180" cy="63" rx="6" ry="8" fill="#ffdb87"/><path stroke="#fbc271" d="M180 71v6m14 17h-25m9 3h10"/></g></svg>`;
}
export function chapters(step, done) {
  return `<div class="acts">${['救船', '访市', '修灯', '引舟'].map((t, i) => `<span class="${done || step >= [4, 7, 10, 11][i] ? 'won' : step >= [0, 4, 7, 10][i] ? 'active' : ''}">${t}</span>`).join('')}</div>`;
}
export function readProfile(step) {
  let data;
  try {
    data = JSON.parse(localStorage.getItem('qingming.lantern.v1'));
  } catch {}
  const valid = (n, max) => (Number.isInteger(n) && n >= 0 && n <= max ? n : 0);
  const best = valid(data?.best, 9),
    finished = step === 10 && best >= 3 && data?.finished === true;
  const level = Math.max(step, best >= 3 ? 11 : 0, valid(data?.level, 11));
  const worn = valid(data?.worn, outfits.length - 1);
  return {
    level,
    finished,
    best,
    combo: Math.min(best, valid(data?.combo, 9)),
    worn: outfits[worn].step <= level ? worn : 0,
    times: letters.map((_, i) => {
      const t = data?.times?.[i];
      return Number.isFinite(t) && t > 0 ? t : 0;
    }),
  };
}
