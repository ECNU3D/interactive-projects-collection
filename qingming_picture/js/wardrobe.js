// 虹桥灯约。人物、绦结和灯衣共用纹样与配色，切换时保留船体及相机状态。
import * as THREE from 'three';

export const outfits = [
  {
    name: '青麻布衣',
    step: 0,
    detail: '素巾 · 木珠穗',
    light: '素纸灯',
    story: '一身轻，一盏灯，沿着汴河去赴约。',
    cloth: '#889c95',
    shade: '#3d565b',
    trim: '#f2ddb3',
    cord: '#98512f',
    paper: '#efc078',
  },
  {
    name: '柳芽春衫',
    step: 3,
    detail: '竹笠 · 柳叶穗',
    light: '垂柳灯',
    story: '折一枝新柳，别在笠边，捎去桥头。',
    cloth: '#83ab77',
    shade: '#235d4e',
    trim: '#f1db8f',
    cord: '#56844d',
    paper: '#ced875',
  },
  {
    name: '汴水青袍',
    step: 6,
    detail: '藏蓝巾帽 · 水纹佩',
    light: '水纹灯',
    story: '船过一湾春水，袖上多了几重波纹。',
    cloth: '#508eaa',
    shade: '#173758',
    trim: '#e2ca88',
    cord: '#177886',
    paper: '#7cd9cb',
  },
  {
    name: '绯云锦袍',
    step: 9,
    detail: '乌纱帽 · 如意结',
    light: '祥云灯',
    story: '捻一缕绯云作灯穗，天暗了也好认。',
    cloth: '#c75537',
    shade: '#732430',
    trim: '#f8ce76',
    cord: '#bc3621',
    paper: '#ff7951',
  },
  {
    name: '双鲤团花袍',
    step: 11,
    detail: '簪花巾 · 双鱼佩',
    light: '双鲤灯',
    story: '两尾金鲤游到一处，正像阿满和阿禾。',
    cloth: '#86679b',
    shade: '#382951',
    trim: '#f7cc72',
    cord: '#894165',
    paper: '#f8a695',
  },
];

const suit = (id) => outfits[id] || outfits[0];
const times = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('');
let serial = 0;

// Twelve-unit roundels. The same ink drawing is also printed on the paper lantern.
const emblems = [
  'M-6 0a6 6 0 1 0 12 0a6 6 0 1 0-12 0M-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0M-7 0h2M5 0h2',
  'M-5 6Q-3 1 5-7Q6 2-3 4Q-3-2 5-7M-1-1Q-5-6-6-5Q-6-1-1-1M0 3Q4 0 6 1Q4 5 0 3',
  'M-7 4q3-2 6 0t6 0M-7 1q4 0 5-3c2-5 8-5 8-1C6-1 3 0 2-2M-2 1Q1-3 4 1T7 0',
  'M-7 3h10c5 0 5-6 1-6Q2-8-2-4Q-8-4-6 0Q-3 3 0-1Q1-3 3-1Q4 1 1 1M-4 6h7',
  'M-7-1Q-5-7 3-4L6-7L6-2L3-4Q-3 1-7-1M-4-3h.1M7 1Q5 7-3 4L-6 7L-6 2L-3 4Q3-1 7 1M4 3h.1',
];

function emblem(id, color, x, y, scale = 1) {
  return `<path d="${emblems[id]}" transform="translate(${x} ${y}) scale(${scale})"
    stroke="${color}" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round" fill="none"/>`;
}

function blossom(x, y, scale, color) {
  return `<g transform="translate(${x} ${y}) scale(${scale})" stroke="#855229" stroke-width=".7">
    ${times(5, (i) => `<path transform="rotate(${72 * i})" d="M0 1C-11-1-5-11-1-8Q5-13 6-6Q7-2 0 1" fill="${color}"/>`)}
    <circle r="3.6" fill="#ffd880"/><circle r="1.5" fill="#a95a29"/></g>`;
}

function headwear(id, key, small) {
  const gold = `url(#${key}gold)`,
    ink = `url(#${key}ink)`;
  if (id === 0)
    return `
    <path fill="${ink}" d="M87 43Q81 25 101 24Q118 24 116 43Z"/>
    <path fill="#687974" d="M56 72C54 45 79 32 99 35C121 34 139 43 141 67L132 83Q111 55 56 72Z"/>
    <path fill="#d8d1af" d="M54 74Q53 64 59 59Q103 44 141 69L137 85C115 63 83 62 54 74Z"/>
    <path d="M56 69Q96 53 135 78M60 58Q77 44 120 54M79 51Q91 36 107 40" fill="none" stroke="#495754" stroke-width="1.1"/>
    <path d="M132 74q7-15 15-4l-5 14 13 9q-12 4-23-8z" fill="#b3b69e"/>`;
  if (id === 1)
    return `
    <path d="M19 78Q27 69 93 25Q102 19 113 26Q160 48 184 71C138 57 71 57 19 78Z" fill="#c58d44"/>
    <path d="M21 76Q43 58 96 27Q110 27 130 37L158 56Q86 49 21 76Z" fill="#efd18c" stroke="none"/>
    <g stroke="#88542a" fill="none" stroke-width=".85" opacity=".82">
      ${times(small ? 10 : 23, (i) => {
        const t = i / (small ? 9 : 22);
        return `<path d="M${96 + 13 * t} 26L${25 + 154 * t} ${60 + 13 * (1 - 2 * t) ** 2}"/>`;
      })}
      <path d="M46 57Q99 40 155 53M37 64Q98 45 169 61M62 47Q101 35 137 42"/>
    </g>
    <path d="M18 78Q47 59 99 58T185 71Q160 72 121 66Q65 66 18 78Z" fill="#764321"/>
    <path d="M20 75Q92 45 183 69" fill="none" stroke="#ffe29b" stroke-width="2.7"/>
    <path d="M94 27q5-11 17-2l5 4z" fill="#366957"/>
    <path d="M64 72Q66 123 88 135Q115 135 141 68" stroke="#956038" stroke-width="1.35" fill="none"/>
    <g fill="#486d33" stroke="#3d5c35" stroke-width=".8"><path d="M126 56Q145 49 177 32Q152 49 128 59Z"/>
    <path d="M140 52Q142 34 160 27Q151 42 140 52M149 47Q164 41 175 51Q157 49 149 47M159 41Q168 24 182 25Z"/></g>`;
  if (id === 2)
    return `
    <path d="M57 70L63 34Q65 27 85 23L108 18Q131 17 136 34L141 80Q113 51 57 70Z" fill="#1c3046"/>
    <path d="M65 49L69 35L109 20L122 23Q86 34 110 48Z" fill="#344c62" stroke="none"/>
    <path d="M56 72L56 57Q96 37 141 60L138 81Q109 59 56 72Z" fill="#234962"/>
    <path d="M58 60Q97 41 139 62M57 69Q101 54 137 76" stroke="${gold}" stroke-width="1.8" fill="none"/>
    <path d="M86 49l9 8-8 8-9-7z" fill="${gold}"/>
    <ellipse cx="86" cy="57" rx="4.6" ry="5.5" fill="#93dac9"/>`;
  if (id === 3)
    return `
    <path d="M56 71Q54 46 65 37Q82 25 98 26Q136 23 141 58L141 82Q102 59 56 71Z" fill="${ink}"/>
    <path d="M64 49C66 34 95 25 117 31Q108 40 108 51Z" fill="#3d4045" stroke="none"/>
    <path d="M53 72L55 56Q92 37 141 59L139 82Q92 58 53 72Z" fill="#25242b"/>
    <path d="M56 58Q93 41 139 61M54 70Q94 54 138 79" stroke="${gold}" stroke-width="1.9" fill="none"/>
    ${times(4, (i) => emblem(id, '#e0ae63', 67 + i * 19, 60 + (i - 1) * 2 + (i - 1) ** 2 * 1.4, 0.72))}
    <ellipse cx="86" cy="57" rx="9" ry="8" fill="${gold}"/>
    <ellipse cx="86" cy="57" rx="6" ry="5.6" fill="#a42b22"/><circle cx="84" cy="55" r="2" fill="#ffd781" stroke="none"/>`;
  return `
    <path d="M59 68Q62 47 78 34Q82 18 105 16Q126 15 133 40L141 73Z" fill="${ink}"/>
    <path d="M82 41L99 20L120 20L129 47Z" fill="#614369"/>
    <path d="M98 20L81 50M110 18L122 48M78 40Q104 45 126 27" stroke="${gold}" stroke-width="1.8" fill="none"/>
    <path d="M54 70L56 55Q95 34 140 57L138 80Q95 58 54 70Z" fill="#4c3250"/>
    <path d="M55 57Q92 38 140 59M56 68Q98 52 138 77" stroke="${gold}" stroke-width="2.6" fill="none"/>
    ${times(4, (i) => emblem(4, '#f5ce7c', 67 + i * 19, 58 + (i - 1) * 2 + (i - 1) ** 2 * 1.4, 0.85))}
    <path d="M117 60L161 32M130 57Q138 29 153 24Q151 49 130 57M137 57Q155 45 167 57Z" fill="#688352" stroke="#aa873b" stroke-width="1.7"/>
    ${blossom(134, 55, 1.42, '#f4b498')}${blossom(149, 47, 0.85, '#fff2c2')}${blossom(146, 64, 0.72, '#e86f54')}`;
}

// Keep the same traveller across all five paintings. IDs are scoped per portrait
// so an award, the large try-on view and a thumbnail can share the same page.
export function portrait(id, small = false) {
  const o = suit(id);
  id = outfits.indexOf(o);
  const key = 'qmp' + ++serial;
  const dye = (name) => `url(#${key}${name})`;
  const gradient = (
    name,
    colors,
    angle = 0,
  ) => `<linearGradient id="${key}${name}" gradientTransform="rotate(${angle} .5 .5)">
    ${colors.map((c, i) => `<stop offset="${i / (colors.length - 1)}" stop-color="${c}"/>`).join('')}</linearGradient>`;
  const left =
    id === 3
      ? 'M65 55L15 49Q5 55 12 63L60 68M136 61L194 52L195 66L137 74'
      : id === 4
        ? 'M136 57Q152 85 180 84L169 92L191 98Q161 107 135 79M137 76Q162 122 175 133L155 129Z'
        : 'M134 67Q151 77 168 115L157 112L162 132L134 102Z';
  const side = id === 0 ? '#607069' : id === 4 ? o.shade : '#29292a';
  return `<svg class="qm-portrait" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg"
      role="img" aria-label="${o.name}，${o.detail}">
    <defs>
      ${gradient('gold', ['#956029', '#f9db82', '#fff2b5', '#d9963f'], 30)}
      ${gradient('robe', [o.shade, o.cloth, o.shade], 15)}
      ${gradient('ink', ['#191f25', '#3b3734', '#16181f'], 50)}
      ${gradient('face', ['#eeae7c', '#ffe0b7', '#f6be8e', '#c67b50'], 25)}
      ${gradient('sky', ['#fff1c3', '#f2dab0', '#d7ae77'], 85)}
      <radialGradient id="${key}blush"><stop stop-color="#e57e63" stop-opacity=".58"/><stop offset="1" stop-color="#ee8873" stop-opacity="0"/></radialGradient>
      <clipPath id="${key}cut"><circle cx="100" cy="100" r="95.8"/></clipPath>
    </defs>
    <circle cx="100" cy="100" r="99" fill="#fce8bd" stroke="#a07a43" stroke-width="1.4"/>
    <g clip-path="${dye('cut')}">
      <circle cx="100" cy="100" r="96" fill="${dye('sky')}"/>
      <circle cx="54" cy="70" r="31" fill="#df8553" opacity=".55"/>
      <path d="M0 133L28 109L35 114L63 93L90 139L154 107L169 112L182 99L200 111V200H0Z" fill="#8b9b89" opacity=".54"/>
      <path d="M0 146Q24 117 88 129Q164 127 200 109V200H0Z" fill="#657c71" opacity=".6"/>
      <path d="M8 92H39Q54 92 47 86T32 84Q28 74 15 82M122 104H186Q195 94 181 95Q173 84 162 95H137M144 100H171M29 87H37" fill="none" stroke="#fff7d6" stroke-width="1.6"/>
      <g stroke="#543828" stroke-width="1.55">
        ${id === 1 ? '<path d="M19 78Q91 104 184 71Q104 39 19 78Z" fill="#67492d"/>' : `<path d="${left}" fill="${side}"/>`}
        <path d="M61 99Q41 75 69 47C84 30 140 33 141 74Q146 97 125 123L91 127Z" fill="${dye('ink')}"/>
        <path d="M83 112L81 138L105 163L130 137Q118 116 122 94Z" fill="${dye('face')}"/>
        <path d="M82 115L84 137Q98 145 117 118L121 99Z" fill="#b56340" opacity=".68" stroke="none"/>
        <path d="M10 180C19 137 33 146 69 124L79 121Q93 143 102 146L124 117Q137 128 159 132Q192 142 203 202H10Z" fill="${dye('robe')}"/>
        <path d="M23 171Q36 144 69 134L56 165L54 179L72 162L47 196Z" fill="${o.cloth}" opacity=".84" stroke="none"/>
        <path d="M154 133Q135 169 146 192L152 169Q150 192 158 200H199Q188 151 154 133Z" fill="${o.cloth}" opacity=".86" stroke="none"/>
        <path d="M36 177Q38 151 53 147M119 182L156 141M149 181L157 154L161 170M70 184L59 148" fill="none" stroke="${o.shade}" stroke-width="1.6"/>
        ${
          id > 0
            ? times(small ? 3 : 6, (i) => {
                const [x, y] = [
                  [52, 154],
                  [123, 175],
                  [163, 157],
                  [42, 179],
                  [140, 150],
                  [106, 191],
                ][i];
                return `<g opacity="${id > 2 ? 0.87 : 0.62}">${id === 4 ? blossom(x, y, 0.79, o.trim) : emblem(id, o.trim, x, y, 1.1)}</g>`;
              })
            : ''
        }
        <path d="M82 118Q90 139 104 144L124 117L137 126L103 174Q82 153 72 127Z" fill="#fff0ce"/>
        <path d="M68 123L79 118Q80 138 125 165L109 179Q80 158 68 123Z" fill="${o.shade}"/>
        <path d="M69 124Q85 154 113 172M76 121Q80 138 106 155" fill="none" stroke="${o.trim}" stroke-width="2.4"/>
        <path d="M123 113Q127 141 57 199L81 203Q132 155 138 125Z" fill="${o.shade}"/>
        <path d="M126 117Q127 144 63 198M136 125Q121 167 79 200" fill="none" stroke="${o.trim}" stroke-width="2.5"/>
        ${id > 1 ? times(6, (i) => `<path d="M0 -2L3 2L0 5L-3 2Z" fill="${o.trim}" stroke="none" transform="translate(${128 - 6 * i - i ** 2 * 0.27} ${130 + i * 9.9})"/>`) : ''}
        <path d="M145 131Q126 150 131 166L123 193" fill="none" stroke="${o.cord}" stroke-width="4"/>
        <path d="M145 131Q126 150 131 166L123 193" fill="none" stroke="#fae5a7" stroke-width="1.2"/>
        <path d="M129 173L136 199L116 199L125 175Z" fill="${o.cord}"/>
        <circle cx="129" cy="162" r="10.7" fill="${dye('gold')}"/>
        <circle cx="129" cy="162" r="8.7" fill="${o.shade}"/>
        ${emblem(id, '#ffdb8a', 129, 162, 0.95)}
        <circle cx="127" cy="176" r="3.5" fill="${dye('gold')}"/>
        <path d="M65 62Q56 77 61 90Q61 109 67 117L83 131Q91 138 102 132Q123 121 129 105L133 64L96 47Z" fill="${dye('face')}"/>
        <path d="M65 60L62 75Q96 55 121 83L122 102Q116 121 99 132Q119 126 128 103L131 68Z" fill="#a45738" stroke="none" opacity=".38"/>
        <path d="M126 92Q142 75 138 98Q135 114 123 111" fill="#efaf83"/>
        <path d="M129 96Q136 87 134 98Q133 103 129 104Q125 103 129 99" fill="none" stroke="#974d39" stroke-width="1.1"/>
        <path d="M58 81Q63 75 68 61Q88 70 102 66Q114 68 118 78L120 93L125 102Q122 83 138 83L134 56L98 46L61 55Z" fill="${dye('ink')}"/>
        <path d="M71 61Q77 68 86 70M106 66Q117 75 115 85M121 65Q129 76 125 85" stroke="#463328" stroke-width=".9" fill="none"/>
        <ellipse cx="105" cy="106" rx="14" ry="9" fill="${dye('blush')}" stroke="none"/>
        <ellipse cx="67" cy="103" rx="7" ry="9" fill="${dye('blush')}" stroke="none"/>
        <g stroke="none" fill="#362423">
          <path d="M62 84Q67 77 77 83Q81 86 77 86Q69 82 62 84M91 85Q103 76 115 81Q106 79 95 86Q91 88 91 85"/>
          <path d="M65 94Q70 88 79 94Q73 101 65 94M93 95Q101 86 112 91Q104 101 93 95" fill="#fff5df"/>
          <ellipse cx="71.5" cy="94" rx="3.9" ry="4.1"/><ellipse cx="101" cy="93.5" rx="4.6" ry="4.3"/>
          <circle cx="70" cy="92.6" r="1.27" fill="#fff7d2"/><circle cx="99.2" cy="92.1" r="1.5" fill="#fff7d2"/>
          <path d="M64 91Q71 87 79 94Q72 90 65 94ZM92 95Q100 86 110 90L114 89Q111 93 109 92Q101 90 92 95"/>
          <path d="M83 92Q85 98 80 105L86 108Q80 108 78 105Q82 101 83 92" fill="#b9664a"/>
          <path d="M81 116Q88 117 99 113Q89 124 81 116" fill="#c36a50"/>
          <path d="M80 115Q87 118 99 113" fill="none" stroke="#863f30" stroke-width="1.4"/>
        </g>
        ${headwear(id, key, small)}
      </g>
    </g>
    <circle cx="100" cy="100" r="95.9" fill="none" stroke="${dye('gold')}" stroke-width="2.1"/>
  </svg>`;
}

export function wardrobeMenu(level, worn) {
  const now = suit(worn);
  const count = outfits.filter((o) => level >= o.step).length;
  return `<div class="qm-wardrobe">
    <div class="eyebrow">虹桥灯约　·　已得 ${count} / 5</div>
    <h2>随身衣箱</h2>
    <div class="qm-tryon" style="--dye:${now.shade}">
      ${portrait(worn)}
      <div><strong>${now.name}</strong><span>${now.story}</span><small>船头挂着${now.light}</small></div>
    </div>
    <div class="qm-suits">${outfits
      .map((o, i) => {
        const locked = level < o.step;
        const wearing = o === now;
        const status = locked ? (i === 4 ? '通关后获得' : `解开第${o.step}题`) : wearing ? '已穿戴' : '换上';
        return `<button type="button" class="qm-suit" data-do="wear-${i}" aria-pressed="${wearing}"
          ${locked ? 'disabled' : ''} style="--dye:${o.shade}">
        ${portrait(i, true)}
        <span><b>${o.name}</b><small>${o.detail}</small></span>
        <em>${status}</em>
      </button>`;
      })
      .join('')}</div>
  </div>`;
}

// Keep the painted sling outside #mission, whose contents change as the player walks.
function sling(id) {
  const o = suit(id);
  return `<svg viewBox="-18 0 36 103" xmlns="http://www.w3.org/2000/svg">
    <path d="M-6-4Q-5 8 0 14Q5 8 6-4M0 6V64" fill="none" stroke="#6d3425" stroke-width="3.2"/>
    <path d="M-6-4Q-5 8 0 14Q5 8 6-4M0 4V65" fill="none" stroke="#f7d58b" stroke-width="1.4"/>
    <path d="M-3 58C-3 65-8 83-9 98L-3 99L0 90L0 101L7 99Q8 82 3 58Z" fill="${o.cord}" stroke="#542120" stroke-width=".8"/>
    <path d="M0 63L-3 93M-2 66L-7 96M2 64L3 98M3 68L6 95" stroke="${o.trim}" stroke-width=".88" opacity=".82" fill="none"/>
    <circle cy="16" r="4.6" fill="${o.cord}" stroke="#f9dfa0" stroke-width="1.6"/>
    <path d="M0 22L14 34L0 51L-14 34Z" stroke="#784526" stroke-width="1.5" fill="#e0af62"/>
    <circle cy="35" r="12" fill="${o.shade}" stroke="#ffe4a0" stroke-width="1.7"/>
    ${emblem(id, '#fff1b1', 0, 35, 1.2)}
    <circle cy="53" r="4.5" fill="${o.cloth}" stroke="#fbda8c" stroke-width="1.6"/>
    <path d="M-5 59h10M-5 62h10" stroke="#ffc77a" stroke-width="2"/>
  </svg>`;
}

// Assemble the small turned fittings into a single indexed surface per moving part.
function brasswork() {
  const pos = [],
    rgb = [],
    indices = [];
  const color = new THREE.Color();
  function append(geo, tone) {
    const offset = pos.length / 3;
    color.set(tone);
    const a = geo.attributes.position;
    for (let i = 0; i < a.count; i++) {
      pos.push(a.getX(i), a.getY(i), a.getZ(i));
      rgb.push(color.r, color.g, color.b);
    }
    for (const i of geo.index.array) indices.push(i + offset);
    geo.dispose();
  }
  return {
    tube(points, r, tone, n = 12) {
      const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
      append(new THREE.TubeGeometry(curve, n, r, 6), tone);
    },
    turn(profile, tone, x = 0) {
      append(
        new THREE.LatheGeometry(
          profile.map(([r, y]) => new THREE.Vector2(r, y)),
          12,
        ).translate(x, 0, 0),
        tone,
      );
    },
    finish(material) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(rgb, 3));
      geo.setIndex(indices);
      geo.computeVertexNormals();
      return new THREE.Mesh(geo, material);
    },
  };
}

function paintShade(canvas, id) {
  const o = suit(id);
  const g = canvas.getContext('2d');
  const light = g.createLinearGradient(0, 0, 0, 128);
  light.addColorStop(0, o.shade);
  light.addColorStop(0.13, o.paper);
  light.addColorStop(0.51, '#fff2b4');
  light.addColorStop(0.87, o.paper);
  light.addColorStop(1, o.shade);
  g.fillStyle = light;
  g.fillRect(0, 0, 512, 128);
  // Handmade paper with dyed edges and close-set bamboo hoops.
  const shadow = g.createLinearGradient(0, 0, 512, 0);
  shadow.addColorStop(0, '#58211b5c');
  shadow.addColorStop(0.225, '#501b1158');
  shadow.addColorStop(0.38, '#ffe49615');
  shadow.addColorStop(0.62, '#4d171157');
  shadow.addColorStop(1, '#58211b5c');
  g.fillStyle = shadow;
  g.fillRect(0, 0, 512, 128);
  g.fillStyle = '#65300c37';
  for (let y = 4; y < 128; y += 5) g.fillRect(0, y, 512, 0.75);
  g.fillStyle = '#733b208c';
  for (let x = 0; x < 512; x += 32) g.fillRect(x, 0, 1.5, 128);
  const motif = new Path2D(emblems[id]);
  const carp = new Path2D('M-7.7-1Q-5-8.4 3.1-4.8L6.1-6.4L5.7-4.4L7.8-2.3L3-3.8Q-2 .4-7.7-1Z');
  for (let x = 64; x < 512; x += 128) {
    g.save();
    g.translate(x, 64);
    g.scale(4.4, 3.75);
    g.strokeStyle = o.cord;
    g.fillStyle = '#ffefbb';
    g.beginPath();
    g.arc(0, 0, 9.5, 0, Math.PI * 2);
    g.fill();
    g.lineWidth = 0.75;
    g.stroke();
    g.strokeStyle = o.shade;
    g.lineWidth = 1.35;
    g.lineCap = g.lineJoin = 'round';
    if (id === 4) {
      for (const tint of ['#d25326', '#915031']) {
        g.fillStyle = tint;
        g.fill(carp);
        g.fillStyle = '#fff1be';
        g.beginPath();
        g.arc(-5.05, -2.99, 0.76, 0, Math.PI * 2);
        g.fill();
        g.strokeStyle = '#ffd678';
        g.lineWidth = 0.42;
        g.stroke(new Path2D('M-3-4.8Q-2-3-3-1.5M-1-5Q0-3.7-.8-2.4M1-4.8Q1.8-3.7 1.3-3.4'));
        g.rotate(Math.PI);
      }
      g.fillStyle = '#d79435';
      g.beginPath();
      g.arc(0, 0, 0.9, 0, Math.PI * 2);
      g.fill();
    } else g.stroke(motif);
    g.restore();
  }
  g.fillStyle = '#fbd47a';
  for (const y of [8, 12, 114, 118]) g.fillRect(0, y, 512, 1.7);
  for (let x = 0; x < 512; x += 16) {
    g.fillStyle = o.shade;
    g.fillRect(x, 15, 6, 3);
    g.fillRect(x, 109, 6, 3);
  }
}

function makeBoatLamp(boat) {
  // The sampan's curved gunwale starts at station .73. Clamp the bracket to
  // its existing hardwood post, on the side facing the initial boarding view.
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const stand = brasswork(),
    bronze = 0xdba14c,
    ebony = 0x61301f;
  stand.turn(
    [
      [0.046, 0.95],
      [0.046, 1.21],
      [0.028, 1.26],
      [0.023, 1.81],
      [0, 1.83],
    ],
    ebony,
  );
  for (const y of [1.03, 1.145, 1.245, 1.69, 1.765]) {
    stand.turn(
      [
        [0.022, y],
        [0.053, y + 0.006],
        [0.053, y + 0.032],
        [0.022, y + 0.037],
      ],
      bronze,
    );
  }
  stand.tube(
    [
      [0, 1.8, 0],
      [0, 1.87, 0],
      [-0.04, 1.963, -0.108],
      [-0.106, 1.96, -0.274],
      [-0.13, 1.91, -0.347],
      [-0.156, 1.95, -0.405],
    ],
    0.018,
    ebony,
  );
  stand.tube(
    [
      [0, 1.705, 0],
      [-0.037, 1.83, -0.095],
      [-0.072, 1.87, -0.193],
      [-0.087, 1.923, -0.226],
      [-0.056, 1.94, -0.147],
      [-0.049, 1.902, -0.13],
    ],
    0.009,
    bronze,
  );
  stand.tube(
    [
      [-0.13, 1.927, -0.347],
      [-0.13, 1.885, -0.347],
    ],
    0.011,
    bronze,
    1,
  );
  const support = stand.finish(mat);
  support.name = 'LanternBracket';
  support.position.set(-0.753, 0, 2.19);
  boat.add(support);
  const lamp = new THREE.Group();
  lamp.position.set(-0.13, 1.885, -0.347);
  support.add(lamp);

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const cloth = new THREE.MeshBasicMaterial({ map, toneMapped: false });
  const profile = [
    [0.068, -0.331],
    [0.095, -0.316],
    [0.126, -0.286],
    [0.141, -0.24],
    [0.145, -0.193],
    [0.141, -0.146],
    [0.126, -0.1],
    [0.095, -0.07],
    [0.068, -0.055],
  ];
  const paper = new THREE.Mesh(
    new THREE.LatheGeometry(
      profile.map((p) => new THREE.Vector2(...p)),
      24,
    ),
    cloth,
  );
  lamp.add(paper);
  let metal;
  return {
    support,
    lamp,
    dress(id) {
      const o = suit(id);
      paintShade(canvas, id);
      map.needsUpdate = true;
      const frame = brasswork();
      frame.turn(
        [
          [0.01, -0.067],
          [0.089, -0.067],
          [0.09, -0.042],
          [0.054, -0.035],
          [0.023, -0.017],
          [0.014, 0.006],
        ],
        o.shade,
      );
      frame.turn(
        [
          [0.086, -0.064],
          [0.094, -0.063],
          [0.094, -0.055],
          [0.086, -0.054],
        ],
        bronze,
      );
      frame.turn(
        [
          [0, -0.368],
          [0.054, -0.368],
          [0.089, -0.343],
          [0.089, -0.319],
          [0.036, -0.317],
        ],
        o.shade,
      );
      frame.turn(
        [
          [0.086, -0.339],
          [0.094, -0.337],
          [0.094, -0.326],
          [0.086, -0.324],
        ],
        bronze,
      );
      for (const x of [-0.035, 0.035]) {
        frame.turn(
          [
            [0, -0.531],
            [0.021, -0.53],
            [0.013, -0.462],
            [0.012, -0.437],
            [0.01, -0.404],
            [0.005, -0.363],
          ],
          o.cord,
          x,
        );
        frame.turn(
          [
            [0.014, -0.454],
            [0.015, -0.453],
            [0.013, -0.449],
          ],
          bronze,
          x,
        );
        for (const sign of [-1, 1]) {
          frame.tube(
            [
              [x, -0.425, 0],
              [x + sign * 0.011, -0.477, -0.007],
              [x + sign * 0.016, -0.536, -0.011],
            ],
            0.0025,
            o.trim,
            3,
          );
        }
        frame.turn(
          [
            [0.008, -0.434],
            [0.017, -0.43],
            [0.016, -0.418],
            [0.009, -0.414],
            [0.019, -0.401],
            [0.016, -0.39],
            [0.004, -0.384],
          ],
          bronze,
          x,
        );
      }
      if (metal) {
        lamp.remove(metal);
        metal.geometry.dispose();
      }
      metal = frame.finish(mat);
      lamp.add(metal);
    },
  };
}

export function createWardrobe(scene, camera, world) {
  const slingRoot = document.createElement('div');
  slingRoot.className = 'qm-sling';
  slingRoot.setAttribute('aria-hidden', 'true');
  slingRoot.hidden = true;
  const game = document.getElementById('game');
  const mission = document.getElementById('mission');
  game?.prepend(slingRoot);
  const align = () => {
    if (!mission) return;
    const rect = mission.getBoundingClientRect();
    if (rect.width > 0) {
      slingRoot.style.left = `${Math.round(rect.left + Math.min(32, rect.width * 0.17))}px`;
      slingRoot.style.top = `${Math.round(rect.bottom - 2)}px`;
    }
  };
  if (mission && typeof ResizeObserver !== 'undefined') new ResizeObserver(align).observe(mission);
  window.addEventListener('resize', align);
  const still = window.matchMedia('(prefers-reduced-motion: reduce)');
  let last = -1,
    dressed = -1,
    clock = 0,
    bow;
  return {
    update(dt, { worn = 0, running = false, aboard = false, visible = true }) {
      const onFoot = visible && !running && !aboard;
      if (onFoot && worn !== last) {
        slingRoot.innerHTML = sling(worn);
        last = worn;
      }
      if (slingRoot.hidden === onFoot) slingRoot.hidden = !onFoot;
      const boat = world.boats?.sampan?.g;
      const sailing = Boolean(visible && aboard && !running && boat);
      if (!bow && sailing) bow = makeBoatLamp(boat);
      if (!bow) return;
      bow.support.visible = sailing;
      if (!sailing) return;
      if (dressed !== worn) {
        bow.dress(worn);
        dressed = worn;
      }
      if (!still.matches) clock += Math.min(0.1, dt);
      bow.lamp.rotation.z = 0.049 * Math.sin(2.46 * clock) - 0.58 * boat.rotation.z;
      bow.lamp.rotation.x = 0.031 * Math.sin(1.93 * clock) + 0.041;
      bow.lamp.rotation.y = 0.315 + 0.075 * Math.sin(1.16 * clock);
    },
  };
}
