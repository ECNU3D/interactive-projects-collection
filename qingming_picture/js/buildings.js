// 建筑：宋式木构、虹桥、城门、街市布局（材质通道 + 细部构件）
import * as THREE from 'three';
import { GeoBuilder, cullables } from './geo.js';
import { P } from './palette.js';
import { addCollider, BRIDGE, WALL, PIERS, bridgeY } from './layout.js';
import { uniforms } from './materials.js';
import { createArchitecture } from './architecture.js';
import { furnish } from './shops.js';
import { terrainY } from './terrain.js';

export const smokeSpots = [];   // 炊烟位置（effects.js 使用）
// 供人物系统直接读取的世界坐标。每间店保留各自的柜后通道与挑台。
export const shopBays = [];
export const marketStalls = [];

/* ================= 招牌 / 旗幡 ================= */

function signTexture(text, opts = {}) {
  const { vertical = false, bg = '#e8dcbc', fg = '#3a2c18', border = '#7a5a30', pad = 18 } = opts;
  const fs = 56;
  const cv = document.createElement('canvas');
  const ctx0 = cv.getContext('2d');
  ctx0.font = `${fs}px "KaiTi", "Kaiti SC", "STKaiti", serif`;
  if (vertical) {
    cv.width = fs + pad * 2;
    cv.height = fs * text.length + pad * 2 + 8 * (text.length - 1);
  } else {
    cv.width = ctx0.measureText(text).width + pad * 2 + 10 * (text.length - 1);
    cv.height = fs + pad * 2;
  }
  const ctx = cv.getContext('2d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, cv.width, cv.height);
  // 旧匾斑驳
  for (let i = 0; i < 40; i++) {
    ctx.fillStyle = `rgba(150,130,95,${0.04 + Math.random() * 0.07})`;
    ctx.beginPath();
    ctx.arc(Math.random() * cv.width, Math.random() * cv.height, 2 + Math.random() * 8, 0, 7);
    ctx.fill();
  }
  ctx.strokeStyle = border;
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, cv.width - 6, cv.height - 6);
  ctx.fillStyle = fg;
  ctx.font = `${fs}px "KaiTi", "Kaiti SC", "STKaiti", serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (vertical) {
    for (let i = 0; i < text.length; i++) {
      ctx.fillText(text[i], cv.width / 2, pad + fs / 2 + i * (fs + 8));
    }
  } else {
    ctx.fillText(text, cv.width / 2, cv.height / 2 + 3);
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return { tex, aspect: cv.width / cv.height };
}

const signMeshes = [];
export function makeSign(text, opts = {}) {
  const { h = 1, x = 0, y = 0, z = 0, ry = 0, vertical = false, double = true, bg, fg, border } = opts;
  const { tex, aspect } = signTexture(text, { vertical, bg, fg, border });
  const w = h * aspect;
  const mat = new THREE.MeshLambertMaterial({ map: tex, side: double ? THREE.DoubleSide : THREE.FrontSide });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  mesh.name = text;
  mesh.userData.bracket = opts.bracket;
  mesh.receiveShadow = true;
  mesh.position.set(x, y, z);
  mesh.rotation.y = ry;
  mesh.userData.x0 = x; mesh.userData.x1 = x;
  signMeshes.push(mesh);
  cullables.push(mesh);
  return mesh;
}

// 布旗（酒旗）：带风摆
export function makeFlag(text, opts = {}) {
  const { x = 0, y = 0, z = 0, ry = Math.sign(z) * Math.PI / 2, w = 1.6, h = 2.4, bg = '#ded0a8', fg = '#8a2c1e' } = opts;
  const { tex } = signTexture(text, { vertical: true, bg, fg, border: fg, pad: 14 });
  const geo = new THREE.PlaneGeometry(w, h, 6, 8);
  const wind = new Float32Array(geo.attributes.position.count);
  for (let i = 0; i < wind.length; i++) {
    const px = geo.attributes.position.getX(i);
    wind[i] = Math.max(0, (px / w + 0.5)) * 0.5;   // 自由边摆动
  }
  geo.setAttribute('aWind', new THREE.BufferAttribute(wind, 1));
  const mat = new THREE.MeshLambertMaterial({ map: tex, side: THREE.DoubleSide });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uniforms.uTime;
    // 酒幌两面分别反映布面的起伏，避免背面文字呈镜像。
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `
      vec2 flagUV = gl_FrontFacing ? vMapUv : vec2(1.0-vMapUv.x, vMapUv.y);
      diffuseColor *= texture2D(map,flagUV);
    `);
    shader.vertexShader = `
      attribute float aWind;
      uniform float uTime;
    ` + shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      float phF = position.y * 2.1;
      transformed.z += (sin(uTime * 3.1 + phF + position.x * 3.0) * 0.5 + sin(uTime * 5.3 + phF) * 0.22) * aWind;
      transformed.x += cos(uTime * 2.2 + phF) * aWind * 0.12;`
    );
  };
  const mesh = new THREE.Mesh(geo, mat);
  // 旗边与杆之间留出系绳宽度。自由边最大偏移为切向 .06、侧向 .36 米。
  mesh.userData.gap = .13;
  geo.computeBoundingSphere();
  geo.boundingSphere.radius += .37;
  mesh.name = text;
  mesh.receiveShadow = true;
  mesh.position.set(x, y, z);
  mesh.rotation.y = ry;
  mesh.userData.x0 = x; mesh.userData.x1 = x;
  signMeshes.push(mesh);
  cullables.push(mesh);
  return mesh;
}

/* ================= 木构构件 ================= */

// 每个开间以 10 × 8 米木构为基准。近处使用挑廊、瓦当和铺作，远处保留轮廓。
function house(gb, x, z, opts = {}) {
  const {
    w = 10, d = 8, floors = 1, storyH = 3.4, open = true,
    roofType = 'gable', thatchRoof = false, grand = false, background = false,
    ry = 0, baseY = terrainY(x, z), riverfront = 0,
  } = opts;
  const { put, detailRange } = gb.arch;
  const facing = z > 0 ? -1 : 1;
  const angle = riverfront ? riverfront * Math.PI / 2 : ry + (z > 0 ? Math.PI : 0);
  const topY = baseY + storyH * floors;
  const near = grand ? 104 : (background ? detailRange * .62 : detailRange);
  const shape = { sx: w / 10, sz: d / 8, ry: angle };
  const tint = [0xffedce,0xeedcd2,0xfffaff,0xe1e4dc,0xfff5df][Math.abs(Math.round(x + z)) % 5];
  if (open) {
    const c = Math.cos(angle), s = Math.sin(angle);
    const y = baseY + .35 * storyH / 3.4;
    // Shop 构件的货架前缘在局部 z=1.82，柜背在 z=3.49。
    const row = (elevation, depth) => [-.32,0,.32].map(t => ({
      x: x + c*w*t + s*d*depth/8,
      y: elevation,
      z: z - s*w*t + c*d*depth/8,
    }));
    shopBays.push({
      x, y, z, yaw: angle, width: w, depth: d, range: near, baseY, sy: storyH / 3.4,
      counterY: baseY + 1.2825 * storyH / 3.4,
      passageWidth: w * .91, passageDepth: d * 1.67 / 8,
      bays: row(y,2.64),
      galleries: Array.from({ length:floors-1 }, (_,i) => row(baseY+(i+1)*storyH+.2,4.57)),
    });
  }
  for (let f = 0; f < floors; f++) {
    const y = baseY + f * storyH;
    const size = { ...shape, sy: storyH / 3.4, tint };
    put(f || !open ? 'Residence' : 'Shop', x, y, z, { ...size, max: near });
    put('FarFloor', x, y, z, { ...size, near });
    if (f) put('Balcony', x, y, z, { ...shape, max: near });
  }
  const roofName = thatchRoof ? 'Thatch' : roofType === 'hip' ? 'Hip' : 'Gable';
  const roofSize = { ...shape, sy: .62 + d * .048, tint };
  put(roofName, x, topY, z, { ...roofSize, max: near });
  put('FarRoof', x, topY, z, { ...roofSize, tint: thatchRoof ? 0xffb571 : tint, near });
  if (!thatchRoof && !background) {
    if (grand || floors > 1) put('Brackets', x, topY, z, { ...shape, max: near });
    if (roofType === 'gable') put('TileEnds', x, topY, z, { ...roofSize, max: detailRange * .76 });
    if (open) {
      for (const side of [-1, 1]) {
        const px = x + (riverfront ? riverfront*d*.57 : w*side*.395);
        const pz = z + (riverfront ? w*side*.395 : facing*d*.57);
        gb.box(.083,.10,d*.14,P.woodDark,{ x:px-riverfront*d*.03, y:baseY+3.07, z:pz-(riverfront?0:facing*d*.03),ry:angle });
        put('Lantern', px, baseY + 3.08, pz,
          { tint: grand || x % 3 ? 0xfff1ce : 0xf9b983, max: near });
      }
    }
  }
  const hx = (riverfront ? d : w) / 2 + .4;
  const hz = (riverfront ? w : d) / 2 + .4;
  addCollider(x - hx, x + hx, z - hz, z + hz);
}

function thatchHut(gb, x, z, opts = {}) {
  const { w = 6, d = 5, ry = 0, chimney = true } = opts;
  const y = terrainY(x, z);
  const angle = ry + (z > 0 ? Math.PI : 0);
  gb.arch.put('Hut', x, y, z, { ry: angle, sx: w / 6, sz: d / 5 });
  gb.arch.put('Thatch', x, y + 2.5, z, { ry: angle, sx: w / 9.5, sy: .69, sz: d / 7.6 });
  addCollider(x - w / 2 - .3, x + w / 2 + .3, z - d / 2 - .3, z + d / 2 + .3);
  if (chimney) smokeSpots.push([x + w * .3 * Math.cos(angle), y + 5.17, z - w * .3 * Math.sin(angle)]);
}

// 篱笆
function fence(gb, x0, z0, x1, z1) {
  const len = Math.hypot(x1 - x0, z1 - z0);
  const n = Math.floor(len / 1.1);
  const ry = Math.atan2(x1 - x0, z1 - z0) + Math.PI / 2;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    gb.box(0.12, 1.15, 0.12, P.woodLight, { x: x0 + (x1 - x0) * t, y: 0.57, z: z0 + (z1 - z0) * t, ch: 'wood' });
  }
  gb.box(len, 0.1, 0.08, P.woodLight, { x: (x0 + x1) / 2, y: 0.85, z: (z0 + z1) / 2, ry, ch: 'wood' });
  gb.box(len, 0.1, 0.08, P.woodLight, { x: (x0 + x1) / 2, y: 0.45, z: (z0 + z1) / 2, ry, ch: 'wood' });
}

// 水井、草垛
function well(gb, x, z) {
  gb.arch.put('Well',x,terrainY(x,z),z,{max:130});
  addCollider(x-1,x+1,z-.8,z+.8);
}

function haystack(gb, x, z, s = 1) {
  gb.arch.put('Hay',x,terrainY(x,z),z,{max:130,sx:s,sy:s,sz:s});
  addCollider(x-s,x+s,z-s,z+s);
}

// 坟茔
function grave(gb, x, z, s = 1) {
  gb.sphere(1.1 * s, P.mud, { x, y: 0.1, z, sy: 0.55 });
}

// 摊位与货品独立实例，便于在大小不同的铺面上复用。
function stall(gb, x, z, opts = {}) {
  const { ry = 0, awning = true, goods = P.paper, y = terrainY(x, z), slope = 0 } = opts;
  const { put, detailRange } = gb.arch;
  const angle = z > 0 ? Math.PI + ry : ry;
  const pitch = z > 0 ? -slope : slope;
  marketStalls.push({ x, y, z, yaw: angle, slope, awning });
  put('Table', x, y, z, { ry: angle, slope: pitch });
  put(x % 3 === 1 ? 'Jars' : 'Fruit', x, y, z, { ry: angle, slope: pitch, max: detailRange });
  if (awning) put('Awning', x, y, z, { ry: angle, slope: pitch, tint: new THREE.Color(goods).lerp(new THREE.Color(0xffffff), .44) });
  addCollider(x - 1.26, x + 1.26, z - .68, z + .68);
}

function umbrella(gb, x, z, color = P.mat, y = terrainY(x,z)) {
  gb.arch.put('Parasol',x,y,z,{ tint: color, max: 130 });
  if (!marketStalls.some(s => Math.abs(s.x-x)<1.34 && Math.abs(s.z-z)<.76)) addCollider(x-.058,x+.058,z-.058,z+.058);
}

// 独轮车、太平车
function wheelbarrow(gb, x, z, ry = 0) {
  gb.arch.put('Barrow',x,terrainY(x,z),z,{ry,max:106});
  addCollider(x-.80,x+.80,z-.69,z+.69);
}

function cart(gb, x, z, ry = 0) {
  gb.arch.put('Wagon',x,terrainY(x,z),z,{ry,max:138});
  addCollider(x-1.61,x+1.61,z-1.18,z+1.18);
}

// 轿子（y0 用于桥顶等抬高位置）
function sedan(gb, x, z, ry = 0, willowOnTop = false, y0 = 0) {
  gb.arch.put('Sedan', x, y0, z, { ry, max: 155 });
  addCollider(x-.60, x+.60, z-.56, z+.56);
  if (willowOnTop) {
    for (let i = 0; i < 4; i++) {
      gb.box(0.06, 0.8, 0.06, P.willow, { x: x + (Math.random() - 0.5) * 0.8, y: y0 + 2.4, z: z + (Math.random() - 0.5) * 0.8, rx: (Math.random() - 0.5) * 0.6, rz: (Math.random() - 0.5) * 0.6, wind: 0.25 });
    }
  }
}

// 彩楼欢门 · 彩帛、结穗和挑梁
function huanmen(gb, x, z, { h = 9, w = 8, rich = false } = {}) {
  gb.arch.put('SilkArch', x, 0, z, { sx: w/9, sy: h/9, max: 152 });
  for (const side of [-1,1]) {
    const px = x + side * w/2;
    gb.arch.put('Lantern',px, h*.91, z+1.63, { max: 100 });
    if (rich) gb.arch.put('Lantern',x + side*w/6, h*.66, z+1.65, {max:100});
    addCollider(px-.25,px+.25,z-1.41,z+1.41);
  }
}

// 望火楼
function watchtower(gb, x, z) {
  const y = terrainY(x,z);
  gb.arch.put('Lookout', x, y, z);
  gb.arch.put('Hip', x, y + 14.45, z, { sx: .53, sy: .64, sz: .58 });
  addCollider(x - 2, x + 2, z - 2, z + 2);
}

/* ================= 虹桥 ================= */

function rainbowBridge(gb) {
  const { x0, x1, cx, deckHalfW } = BRIDGE;
  const { put } = gb.arch;
  put('Deck', cx, 0, 0);
  for (let x = x0; x < x1; x += 4) {
    const ya = bridgeY(x), yb = bridgeY(x + 4);
    put('ArchSpan', x + 2, (ya + yb) / 2 - .024, 0, { slope: (yb - ya) / 4 });
  }
  for (const x of [x0 + 2, x1 - 2]) {
    for (const s of [-1,1]) put('Crane', x, 0, s * (deckHalfW + 1.4), { ry: x < cx ? 0 : Math.PI });
  }
  const xs = [397,406,415,423,450,458,468,475];
  xs.forEach((x,i) => {
    const side = i % 2 ? 1 : -1;
    const z = side * 4.3;
    const slope = (bridgeY(x + 1) - bridgeY(x - 1)) / 2;
    stall(gb, x, z, { y: bridgeY(x) + .026, slope, awning: i % 3 === 2, goods: P.banner });
    if (i % 3 !== 2) {
      const dx = i % 2 ? .68 : -.68;
      umbrella(gb, x + dx, z + side * .54, [0xf9cfa4,0xe88d68,0xa1bdc1,0xffe3bd][i%4], bridgeY(x + dx));
    }
  });
}

/* ================= 城墙与城门 ================= */

function cityWallAndGate(gb) {
  const { x, thick, gateHalf } = WALL;
  for (const [z0, z1] of [[-230, -gateHalf], [gateHalf, 230]]) {
    const len = z1 - z0;
    const n = Math.ceil(len / 12);
    for (let i = 0; i < n; i++) {
      gb.arch.put('Rampart',x,0,z0+(i+.5)*len/n,{sz:len/n/12});
    }
    addCollider(x - thick / 2, x + thick / 2, z0, z1);
  }
  const { put } = gb.arch;
  const gate = { ry: -Math.PI / 2 };
  put('CityGate', x, 0, 0, gate);
  put('Residence', x, 14.47, 0, { ...gate, sx: 2.12, sy: 1.42, sz: 1.25 });
  put('Hip', x, 19.3, 0, { ...gate, sx: 2.35, sy: 1.63, sz: 1.56 });
  for (const ry of [-Math.PI / 2,Math.PI / 2]) {
    put('Brackets', x, 19.42, 0, { ry, sx: 2.18, sy: 1.82, sz: 1.28 });
  }
  for (const s of [-1,1]) {
    addCollider(x - thick / 2, x + thick / 2, s > 0 ? 6.76 : -gateHalf, s > 0 ? gateHalf : -6.76);
    for (const dx of [-7.48, 7.48]) {
      put('Lantern', x + dx, 10.86, 6.44*s, { sx: 1.78, sy: 1.78, sz: 1.78 });
    }
  }
  gb.cyl(.8, .8, .6, 0x8a3a28, { x: x - 6.25, y: 15.61, z: -9.04, rz: Math.PI / 2, seg: 16 });
}

// 街道后第二排巷弄、河埠仓屋。固定种子保持同一地点布局可复现。
function backstreets(gb) {
  let seed = 12345;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (const [start,end,z] of [
    [308,378,-57],[302,374,37], [510,627,36],[510,622,-42],
    [688,986,-44],[712,988,38],[693,996,59],[705,982,-65],
  ]) {
    for (let x = start; x < end; x += 14.6 + random() * 4.5) {
      const w = 9 + random() * 3;
      const floors = x > 490 && random() < .44 ? 2 : 1;
      house(gb, x, z + random()*4 - 2, {
        w, d: 8 + random()*2.6, floors, open: false, background: true,
        thatchRoof: x < 390 && random() < .58, roofType: random() < .44 ? 'hip' : 'gable',
      });
    }
  }
  for (const [x,z] of [[360,19],[376,19],[504,14.2],[515,23],[530,-20],[545,-19],[573,17],
                         [589,18],[606,18],[620,18],[698,17],[759,19],[779,17],[785,-18],
                         [860,18],[898,-19],[911,17],[928,20],[946,-19],[980,22]]) {
    house(gb,x,z,{w:9,d:8,floors:random()<.28 ? 2 : 1});
  }
}

// 汴河两岸的货栈门朝河面。栈桥在纤道上留出通路，避开漕船及居中的通航水域。
function waterfront(gb) {
  const { put } = gb.arch;
  for (const side of [-1,1]) {
    const ry = side * Math.PI / 2;
    const west = side > 0;
    const zs = west ? [-147,-133,-113,-95,-81,-68,55,70,89,104,121,143]
                    : [-143,-122,-107,-87,-71,-54,-38,-22,25,40,56,73,96,111,130,146];
    zs.forEach((z, i) => {
      const x = west ? 375 - i%4 : z === -22 ? 491.6 : z === -107 ? 497 : 494 + i%3;
      const w = 9 + i%4;
      house(gb,x,z,{
        w, d: 7 + i%3, riverfront:side, floors: i%4 === 1 ? 3 : i%3 ? 2 : 1,
        open:i%3 !== 0, roofType:i%3 ? 'gable' : 'hip', background:Math.abs(z)>52,
      });
      if (Math.abs(z)>70 && i%4!==0) {
        house(gb, x-side*17, z+4, {
          w:11, d:9, floors:i%3+1, open:false, background:true, riverfront:side,
        });
      }
      if (i%2 && z!==-22) put('Cargo',x+side*6, terrainY(x+side*6,z), z,{ry,max:80,solid:true});
      if (i%3 === 2) smokeSpots.push([x, 8.35, z+2]);
    });
    const {x, zs:piers, cargoOffset} = PIERS[west ? 0 : 1];
    for (const [i,z] of piers.entries()) {
      put('Pier',x,.07,z,{ry,max:185});
      put('Cargo',x+side*cargoOffset,.07,z+2.55,{ry,tint:i%2?0xd7cbb4:0xffffeb,max:106,solid:true});
      if (i%3) {
        const cx=x+side*1.79;
        put('Cargo',cx,.07,z-2.6,{ry,max:106,solid:true});
      }
      if (i%2===0) {
        gb.cyl(.057,.102,5.8,P.woodDark,{x,y:2.93,z:z-3.5,ch:'wood'});
        addCollider(x-.102,x+.102,z-3.602,z-3.398);
        gb.box(1.59,.08,.09,P.wood,{x:x+side*.62,y:5.56,z:z-3.5,ch:'wood'});
        put('Lantern',x+side*1.26,5.57,z-3.5,{max:135});
      }
    }
  }
  // 码头两端留出通路，让玩家从岸上看清桥下的险情。
  for (const [x,z] of [[381,-11],[384,16],[485,-22],[488,31],[370,8],[493,-9]]) {
    stall(gb,x,z,{ awning:x%2===0, goods:x%3?P.mat:P.paper });
    if (x%2!==0) umbrella(gb,x+.81,z+.5,0xe3ae81);
  }
  for (const [x,z,text] of [[372,-12.1,'米行'],[382.6,23,'茶'],[485,-35.35,'酒'],[489,26,'腳店']]) {
    makeFlag(text,{x,y:4.36,z,h:2.43,w:1.25,fg:'#893225',bg:'#dabc8d'});
  }
}

/* ================= 总布局 ================= */

export async function buildArchitecture(scene) {
  shopBays.length = 0;
  marketStalls.length = 0;
  const gb = new GeoBuilder();
  gb.arch = await createArchitecture(scene);
  backstreets(gb);
  waterfront(gb);

  /* ---- 一、郊野 ---- */
  thatchHut(gb, 52, -26, { ry: 0.2 });
  thatchHut(gb, 60, -34, { w: 5, d: 4.5, ry: -0.3 });
  fence(gb, 46, -20, 66, -20); fence(gb, 46, -20, 46, -40);
  haystack(gb, 68, -28); well(gb, 65, -21);

  thatchHut(gb, 108, 30, { ry: -0.15 });
  thatchHut(gb, 118, 38, { w: 5.5, d: 4.5, ry: 0.4, chimney: false });
  fence(gb, 100, 24, 126, 24); haystack(gb, 124, 32, 0.8);

  thatchHut(gb, 168, -40, { w: 7, d: 5.5 });
  haystack(gb, 176, -46); haystack(gb, 180, -42, 0.7); well(gb, 160, -34);
  fence(gb, 158, -32, 182, -32);

  thatchHut(gb, 232, 26, { ry: 0.1 });
  thatchHut(gb, 240, 34, { w: 5, d: 4, ry: -0.2, chimney: false });
  fence(gb, 224, 20, 250, 20);

  grave(gb, 120, 74); grave(gb, 126, 78, 0.8); grave(gb, 116, 80, 0.7);
  grave(gb, 200, -80); grave(gb, 206, -76, 0.85);

  house(gb, 270, -16.85, { w: 8, d: 6, thatchRoof: true, roofType: 'gable' });
  makeFlag('小酒', { x: 266.25, y: 4.6, z: -10.3, w: 1.2, h: 2.0 });

  sedan(gb, 96, 6.5, 0.3, true);
  sedan(gb, 92, 8.5, 0.1, true);

  /* ---- 二、汴河西岸 ---- */
  for (let i = 0; i < 4; i++) {
    house(gb, 318 + i * 13, -30 - (i % 2) * 10, { w: 10, d: 8, open: false, roofType: 'gable' });
  }
  gb.box(26, 0.5, 14, P.bridgeWood, { x: 382, y: 0.25, z: -32, ch: 'wood' });
  // 两道背粮小径沿 z=-30.5、-35.5 贯穿码头，货物集中在通道之间和外围。
  gb.arch.put('Cargo',376,.50,-33.76,{solid:true});
  gb.arch.put('Cargo',389.46,.50,-28.8,{ry:Math.PI/2,solid:true});
  gb.arch.put('Cargo',375.9,.50,-28.5,{ry:Math.PI,tint:0xedceb4,solid:true});
  gb.arch.put('Cargo',381.1,.50,-37.52,{ry:.11,sy:.87,tint:0xd8bf95,solid:true});
  stall(gb, 372, -16, { ry: 0.2, goods: 0xc8b088 });
  stall(gb, 366, -20, { ry: -0.1, goods: 0xa89058 });
  umbrella(gb, 369, -12);

  house(gb, 330, 14, { w: 9, d: 7 });
  house(gb, 344, 15, { w: 8, d: 7 });
  makeFlag('茶', { x: 335.4, y: 4.4, z: 8.05, w: 1.1, h: 1.8 });
  umbrella(gb, 352, 12, P.paper);

  stall(gb, 356, -47, { ry: 0.4, awning: true, goods: 0xb09868 });

  /* ---- 三、虹桥 ---- */
  rainbowBridge(gb);

  // 十千脚店
  house(gb, 506, -22, { w: 14, d: 10, floors: 2, roofType: 'gable', grand: true });
  huanmen(gb, 506, -13.5, { h: 8.5, w: 9 });
  makeSign('十千腳店', { h: 2.47, x: 502.85, y: 1.50, z: -12.72, vertical: true, bg: '#ede2c2' });
  makeSign('腳店', { h: .92, x: 506, y: 3.93, z: -11.79, bracket:.42, bg: '#e8dcbc' });
  makeFlag('新酒', { x: 512.55, y: 9.6, z: -12.47, w: 1.5, h: 2.4, bg: '#e2d4ac', fg: '#8a2c1e' });
  gb.arch.put('ShopLight',502.85,0,-13.26,{sx:.88,sy:.94});
  addCollider(502.45,503.25,-13.66,-12.86);

  house(gb, 528, 16, { w: 10, d: 8 });
  house(gb, 541, 17, { w: 9, d: 8 });
  makeFlag('酒', { x: 534.28, y: 4.6, z: 9.3, w: 1.1, h: 1.8 });
  stall(gb, 520, 10, { goods: 0x9a7a4a });
  stall(gb, 549, 11, { ry: -0.2, goods: P.paper });
  umbrella(gb, 526, 9);

  house(gb, 560, -18, { w: 11, d: 9, floors: 2 });
  makeSign('久住王員外家', { h: 0.7, x: 560, y: 5.54, z: -12.76, bracket:.87, bg: '#e5d8b5' });
  house(gb, 575, -16, { w: 9, d: 8 });

  watchtower(gb, 694, 38);
  house(gb, 610, -20, { w: 10, d: 8, open: false });
  fence(gb, 603, -14, 617, -14);

  /* ---- 四、城墙城门 ---- */
  cityWallAndGate(gb);

  /* ---- 五、城内街市 ---- */
  house(gb, 680, 20, { w: 12, d: 9, open: true });
  makeSign('稅', { h: 0.9, x: 680, y: 3.0, z: 14.95, bracket:.43, ry: Math.PI, vertical: true, bg: '#ddcfa8' });   // 面向街道（南）
  gb.arch.put('Cargo',675.25,terrainY(675.25,12.5),12.5,{ry:-.12,solid:true});
  cart(gb, 671, 9, 0.3);

  house(gb, 700, -16, { w: 9, d: 8, floors: 2 });
  makeSign('解', { h: 1.3, x: 700, y: 3.91, z: -10.65, bracket:.33, bg: '#e8dcbc', fg: '#2a2a3a' });

  const shopsN = [
    { x: 718, w: 10, sign: '弓箭鋪' }, { x: 731, w: 9, sign: null },
    { x: 744, w: 10, sign: '綵帛鋪' }, { x: 800, w: 9, sign: null },
    { x: 814, w: 11, sign: '王家紙馬' }, { x: 830, w: 9, sign: null },
    { x: 872, w: 10, sign: '劉家上色沉檀楝香' }, { x: 886, w: 9, sign: null },
  ];
  for (const s of shopsN) {
    const floors = s.x % 3 ? 1 : 2;
    const z = 16 + s.x % 5 * .37;
    house(gb, s.x, z, { w: s.w, d: 8, floors });
    if (s.sign) makeSign(s.sign, { h: .84, x: s.x, y: floors > 1 ? 4.06 : 3.06, z: z - (floors > 1 ? 5.48 : 4.47), bracket:.37, ry: Math.PI, bg: '#e5d8b5' });
  }
  gb.arch.put('ShopLight',810,0,11,{sx:1.23,sz:1.24,sy:.86});
  gb.arch.put('ShopLight',812.4,0,11.4,{sy:.66});

  const shopsS = [
    { x: 716, w: 10, sign: '肉' }, { x: 729, w: 9, sign: null },
    { x: 742, w: 9, sign: null }, { x: 796, w: 10, sign: '香藥鋪' },
    { x: 810, w: 9, sign: null }, { x: 838, w: 10, sign: null },
    { x: 884, w: 10, sign: null },
  ];
  for (const s of shopsS) {
    const floors = s.x % 4 ? 1 : 2;
    const z = s.x === 838 ? -20 : -17 - s.x % 4 * .51;
    house(gb, s.x, z, { w: s.w, d: 8, floors });
    if (s.sign) makeSign(s.sign, { h: s.sign.length > 1 ? .84 : 1.1, x: s.x, y: floors > 1 ? 4.06 : 3.06, z: z + (floors > 1 ? 5.48 : 4.47), bracket:.37, bg: '#e5d8b5' });
  }

  // 孙羊正店（三层 + 斗拱 + 彩楼欢门）
  {
    const sx = 768, sz = -24;
    house(gb, sx, sz, { w: 18, d: 13, floors: 3, storyH: 3.3, roofType: 'hip', grand: true });
    huanmen(gb, sx, sz + 10.5, { h: 11, w: 13, rich: true });
    makeSign('孫羊店', { h: 2.36, x: sx - 4.2, y: 1.65, z: sz + 12.2, vertical: true, bg: '#ede2c2' });
    makeSign('正店', { h: 2.0, x: sx + 4.2, y: 1.65, z: sz + 12.2, vertical: true, bg: '#ede2c2' });

    for (const side of [-1,1]) {
      const px = sx + side * 4.2;
      gb.arch.put('ShopLight',px,0,sz+11.70,{sx:1.06});
      addCollider(px-.5,px+.5,sz+11.1,sz+12.1);
    }
    makeSign('孫羊正店', { h: 1.15, x: sx, y: 5.06, z: sz + 12.65, bracket:.85, bg: '#e8dcbc', fg: '#5a2018' });
    makeFlag('香醪', { x: sx + 9, y: 12.5, z: sz + 11.9, w: 1.6, h: 2.6 });
    stall(gb, sx - 9, sz + 13, { goods: 0x9a5a48, awning: true });
    smokeSpots.push([sx - 5, 11.72, sz - 5]);
  }

  makeFlag('北望朱雀門', { x: 852, y: 7.6, z: 6.6, w: 1.2, h: 3.2, bg: '#d8c8a0', fg: '#3a3048' });

  umbrella(gb, 838, -10, P.paper);
  umbrella(gb, 843, -12, P.mat);
  stall(gb, 840, -13, { awning: false, goods: 0xc8a868 });
  makeSign('飲子', { h: 0.72, x: 838, y: 1.9, z: -8.6, bg: '#eee2c0' });
  makeSign('香飲子', { h: 0.6, x: 843.5, y: 1.8, z: -10.6, bg: '#eee2c0' });
  stall(gb, 858, -12, { awning: true, goods: P.paper });
  for (const [x,text] of [[856.6,'神課'],[858.1,'看命'],[859.6,'決疑']]) {
    makeSign(text,{h:1.15,x,y:2.0,z:-9.5,vertical:true,bg:'#ece0be'});
  }

  {
    const sx = 924, sz = -20;
    house(gb, sx, sz, { w: 13, d: 10, floors: 2, grand: true });
    makeSign('趙太丞家', { h: 1.0, x: sx, y: 5.53, z: sz + 5.86, bracket:.96, bg: '#e8dcbc', fg: '#28303e' });
    makeSign('治酒所傷真方集香丸', { h: 3.4, x: sx - 5.6, y: 2.4, z: sz + 6.93, vertical: true, bg: '#ece0be' });
    makeSign('大理中丸醫腸胃冷', { h: 3.1, x: sx + 5.6, y: 2.3, z: sz + 6.93, vertical: true, bg: '#ece0be' });
    for (const side of [-1,1]) {
      const x = sx + side * 5.6;
      addCollider(x-.07,x+.07,sz+6.72,sz+6.86);
      gb.box(.095,4.22,.095,P.woodDark,{ x,y:2.11,z:sz+6.786 });
      gb.box(.78,.09,.23,P.wood,{ x,y:4.20,z:sz+6.786 });
    }
    // 算盘靠着药柜侧面的空位，避开柜上瓷罐和明柱。
    const ax = sx - 2.81, az = sz + 5.03;
    gb.box(.50,.026,.30,0x392516,{x:ax,y:1.314,z:az});
    for (let i=-1;i<=1;i++) gb.box(.50,.041,.024,0x845331,{x:ax,y:1.344,z:az+i*.141-.021*(i===0)});
    for (let i=-5;i<=5;i++) {
      const x = ax+i*.042;
      gb.box(.007,.012,.265,0xc2a060,{x,y:1.348,z:az});
      for (const z of [-.10,-.069,.005,.038,.074,.11]) {
        gb.sphere(.0175,0x895338,{x,y:1.348,z:az+z,w:5,h:3,sz:.8});
      }
    }
  }
  house(gb, 952, 20, { w: 16, d: 12, open: false, roofType: 'hip', grand: true });
  house(gb, 968, -18, { w: 14, d: 11, open: false, roofType: 'hip' });
  fence(gb, 942, 12, 964, 12);

  // 沿街摊贩与杂物
  const streetStalls = [
    [706, 10.5, 0x9a7a4a], [726, -10.5, 0xc8a868], [758, 10.5, 0x8a8a5a],
    [794, -10.5, 0x9a5a48], [806, 10.5, 0xb09868], [848, 10.5, 0x9a7a4a],
    [878, -10.5, 0xc8b088], [896, 10.5, 0xa89058], [912, -10.5, 0x8a8a5a],
  ];
  for (const [sx2, sz2, gc] of streetStalls) {
    stall(gb, sx2, sz2, { ry: (Math.random() - 0.5) * 0.4, goods: gc, awning: Math.random() < 0.7 });
  }
  // 茶棚、香铺、果担沿街零散分布，避开主道与三家可辨识的大店。
  for (const [x,z] of [[692,-7.2],[712,7.5],[737,-6.87],[751,6.5],[777,6.8],[789,-7.2],
                       [819,6.8],[829,-7.1],[850,-6.8],[869,7.53],[888,7.3],[904,-7],[934,7]]) {
    stall(gb,x,z,{ ry:.16*Math.sin(x), awning:x%3===0, goods:x%2?P.banner:P.mat });
    if (x%3) umbrella(gb,x+.48,z+Math.sign(z)*.72,[0xe0af7e,0xe38d6f,0xeae0b8,0x8eb6ac][x%4]);
  }
  for (const [x,z,text] of [[710,-10,'布'],[732,10,'茶'],[753.3,-10.1,'酒'],[779,10,'麵'],
                             [800,-10,'香'],[832.1,9.34,'紙'],[872,-9,'茶'],[912,10,'藥']]) {
    makeFlag(text,{x,y:4.65,z,w:1.25,h:2.12,fg:'#722818',bg:'#d9be88'});
  }
  for (const [ux, uz] of [[718, -10], [772, 10.5], [822, -10.5], [906, 10]]) umbrella(gb, ux, uz, Math.random() < 0.5 ? P.mat : P.paper);
  for (const [x,z] of [[688,-10],[700,9.4],[731,10],[751,-10],[782,10],[807,-9],[828,10.16],
                        [846,-10],[867,10],[875,-11],[904,10.34],[936,-11]]) {
    gb.arch.put('Cargo',x,0,z,{sx:.63,sy:.77,sz:.66,ry:Math.sin(x)*.39,max:86,solid:true});
  }
  for (const hx of [694, 734, 776, 818, 868, 908]) {
    gb.box(0.16, 1.2, 0.16, P.woodDark, { x: hx, y: 0.6, z: 9.2, ch: 'wood' });
    gb.sphere(0.11, P.woodDark, { x: hx, y: 1.25, z: 9.2 });
  }
  for (const [bx2, bz2] of [[712, 11.5], [762, -11], [842, 11], [902, -11.5]]) {
    gb.box(1.6, 0.1, 0.35, P.woodLight, { x: bx2, y: 0.5, z: bz2, ch: 'wood' });
    gb.box(0.1, 0.5, 0.3, P.woodLight, { x: bx2 - 0.65, y: 0.25, z: bz2, ch: 'wood' });
    gb.box(0.1, 0.5, 0.3, P.woodLight, { x: bx2 + 0.65, y: 0.25, z: bz2, ch: 'wood' });
  }

  stall(gb, 494, 6, { goods: 0xb09868 });
  stall(gb, 560, -9, { ry: 0.3, goods: 0x9a7a4a });
  umbrella(gb, 500, 8, P.paper);

  wheelbarrow(gb, 712, 4, 0.4);
  wheelbarrow(gb, 800, -6, -0.9);
  cart(gb, 748, 6, 0.1);
  sedan(gb, 782, 5, 1.2);

  // 牌匾木框与旗杆由招牌的实际尺寸定位，避免穿入店面或面向街道的背面。
  for (const mesh of signMeshes) {
    const {x,y,z} = mesh.position;
    const {width:w,height:h} = mesh.geometry.parameters;
    const ry = mesh.rotation.y;
    if (mesh.geometry.hasAttribute('aWind')) {
      const top = y + h/2 + .17;
      const gap = mesh.userData.gap;
      const px = x - Math.cos(ry) * (w/2 + gap);
      const pz = z + Math.sin(ry) * (w/2 + gap);
      gb.cyl(.058,.083,top,P.woodDark,{x:px,y:top/2,z:pz,seg:9,ch:'wood'});
      gb.cyl(.13,.17,.23,P.brick,{x:px,y:.115,z:pz,seg:8,ch:'brick'});
      gb.sphere(.091,0xb9894b,{x:px,y:top+.05,z:pz});
      for (const side of [-1,1]) {
        const py = y + side * (h*.5-.063);
        gb.cyl(.073,.073,.093,P.rope,{x:px,y:py,z:pz,seg:9});
        gb.box(gap+.014,.042,.038,P.rope,{ x:px+Math.cos(ry)*gap*.5, y:py, z:pz-Math.sin(ry)*gap*.5, ry });
      }
      addCollider(px-.11,px+.11,pz-.11,pz+.11);
    } else {
      gb.box(w+.10,h+.10,.082,0x52352a,{ x,y,z:z-.055*Math.cos(ry),ry,ch:'wood' });
      const bracket = mesh.userData.bracket;
      if (bracket) {
        for (const side of [-1,1]) {
          gb.box(.10,.15,bracket,P.woodDark,{
            x:x+side*w*.34,y:y-(h*.2),z:z-(.085+bracket*.5)*Math.cos(ry),ry,
          });
        }
      }
      if (x > 830 && x < 860) {
        const top = x > 850 ? 2.20 : 2.54;
        gb.box(.046,top,.058,P.woodDark,{x,y:top/2,z:z-.125});
        addCollider(x-.05,x+.05,z-.16,z-.09);
      }
    }
  }

  /* ---- 构建 ---- */
  furnish(gb.arch.put, shopBays);
  scene.add(gb.buildMeshes({ name: 'architecture' }));
  for (const s of signMeshes) scene.add(s);
  return gb.arch.build();
}
