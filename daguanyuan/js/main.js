// 紅樓夢 · 入府遊 —— 分區載入 Blender 場景。
import * as THREE from 'three';
import { P } from './palette.js';
import { Garden, castModels, daylight, gardenTime } from './garden.js';
import { GardenClock, GardenLight } from './daylight.js';
import { timePanel } from './time-panel.js';
import { GardenCamera } from './optics.js';
import { Crowd, Figures } from './people.js';
import { WalkControls } from './controls.js';
import { regionAt, SPAWN } from './layout.js';
import { AudioSys } from './audio.js';
import { drawMiniMap, drawBigMap, hitBigMap, SPOT_NAME } from './map.js';
import { MAP_SPOTS } from './pois.js';

const qp = new URLSearchParams(location.search);
const still = qp.has('still');
const requestedHour=parseFloat(qp.get('hour'));
const time=new GardenClock(Number.isFinite(requestedHour)?requestedHour:16.3,!still && !Number.isFinite(requestedHour));
// 截圖／自檢用：只興造鏡頭附近的院落（軟件光柵化跑不動全園）
const NEAR = qp.has('near') ? parseFloat(qp.get('near')) : 0;
const shotX = parseFloat(qp.get('x') ?? '0');
const shotZ = parseFloat(qp.get('z') ?? '0');
const canvas = document.getElementById('scene');
const coarse = window.matchMedia('(pointer: coarse)').matches || qp.has('touch');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: !coarse, preserveDrawingBuffer: still });
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.02;

const scene = new THREE.Scene();
scene.background = new THREE.Color(P.fogColor);
scene.fog = new THREE.Fog(P.fogColor, 90, 420);

const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 2400);
const controls = new WalkControls(camera, canvas);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, controls.isTouch ? 1.15 : 2));
renderer.setSize(window.innerWidth, window.innerHeight);
const optics=new GardenCamera(renderer,controls.isTouch);

if (controls.isTouch) {
  const hint = document.querySelector('.hint-line');
  if (hint) hint.textContent = '左手推摇杆行走，右手滑动环顾。点「图」可直达景点，走近人物可听讲解。';
}

// ---------- UI ----------
const titleScreen = document.getElementById('title-screen');
const enterBtn = document.getElementById('enter-btn');
const muteBtn = document.getElementById('mute-btn');
const viewBtn = document.getElementById('view-btn');
const mapBtn = document.getElementById('map-btn');
const statusEl = document.getElementById('load-status');
const miniCv = document.getElementById('minimap-canvas');
const miniLabel = document.getElementById('minimap-label');
const bigmap = document.getElementById('bigmap');
const bigCv = document.getElementById('bigmap-canvas');
const setStatus = (t) => { if (statusEl) statusEl.textContent = t; };

// 興造中出錯時，把原因寫到標題頁上（自檢用）
window.addEventListener('error', (e) => setStatus(`ERR ${e.message} @${e.filename?.split('/').pop()}:${e.lineno}`));
window.addEventListener('unhandledrejection', (e) => setStatus(`ERR ${e.reason?.message ?? e.reason}`));

// ---------- 分階段興造 ----------
const world = { crowd: null, figures: null, interiors: null };
const audio = new AudioSys();
const visited = new Set();
let ready = false;

const nextFrame = () => (still ? Promise.resolve() : new Promise((r) => setTimeout(r, 12)));

let stageLabel = '';
const garden = new Garden(scene, controls.isTouch, err => {
  console.error('[Garden]', err);
  setStatus('园景读取失败，请刷新重试');
});
const initial = { x: qp.has('x') ? shotX : SPAWN.x, z: qp.has('z') ? shotZ : SPAWN.z };
let lighting;
let mapOpen = false;
const clockPanel=timePanel(time,visible=>{
  controls.frozen=visible || mapOpen;
  if(visible && document.pointerLockElement) document.exitPointerLock();
});
const STAGES = [
  ['展开园图', () => garden.open()],
  ['天光与园景', async () => {
    const [sun] = await Promise.all([daylight(scene, renderer, controls.isTouch),
      garden.view(initial, qp.has('fly'), NEAR)]);
    lighting=new GardenLight(scene,renderer,sun,garden.lamps,controls.isTouch);
    lighting.update(time.hour,controls.pos,camera,garden.water,0);
    garden.last = { ...initial, fly: qp.has('fly') };
  }],
  ['府中人物', async () => {
    const models = await castModels();
    if (!NEAR || qp.has('npc')) world.crowd = new Crowd(scene, models);
    world.figures = new Figures(scene, models);
    world.figures.onNear = f => {
      if (f && !audio.played.has(f.narr) && audio.playNarration(f.narr)) visited.add(f.narr);
    };
  }],
];
world.garden = garden;

enterBtn.disabled = true;
const loading = (async () => {
  const t0 = performance.now();
  for (let i = 0; i < STAGES.length; i++) {
    const [label, fn] = STAGES[i];
    stageLabel = `${label}（${i + 1}/${STAGES.length}）`;
    setStatus(`${stageLabel}⋯⋯`);
    await nextFrame();
    const ts = performance.now();
    try {
      await fn();
      console.log(`[BUILD] ${label} ${(performance.now() - ts).toFixed(0)}ms`);
    } catch (err) {
      setStatus(`${label}未能载入，请重试`);
      enterBtn.disabled=false;enterBtn.textContent='重新载入';
      enterBtn.addEventListener('click',()=>location.reload(),{once:true});
      console.error(`[STAGE-ERR] ${label}`, err);
      throw err;
    }
  }
  await nextFrame();
  console.log(`[BUILD] total ${(performance.now() - t0).toFixed(0)}ms`);
  if (!NEAR || qp.has('map')) { drawBigMap(bigCv, visited); mapDrawn = visited.size; }
  setStatus('府第已成，请入府');
  enterBtn.disabled = false;
  ready = true;
})();

audio.onTrigger = (id) => { visited.add(id); };

// ---------- 事件 ----------
enterBtn.addEventListener('click', () => {
  if (!ready) return;
  titleScreen.classList.add('gone');
  controls.start();
  audio.begin();
});

muteBtn.addEventListener('click', () => {
  const on = audio.toggleMute();
  muteBtn.classList.toggle('off', !on);
});
viewBtn.addEventListener('click', () => {
  controls.toggleFly();
  viewBtn.textContent = controls.flyMode ? '风' : '游';
});

let mapDrawn = -1;
function toggleMap() {
  clockPanel.open(false);
  mapOpen = !mapOpen;
  bigmap.classList.toggle('hidden', !mapOpen);
  mapBtn.classList.toggle('off', !mapOpen);
  controls.frozen = mapOpen;
  if (mapOpen) {
    if (mapDrawn !== visited.size) { drawBigMap(bigCv, visited); mapDrawn = visited.size; }
    if (document.pointerLockElement) document.exitPointerLock();
  }
}
mapBtn.addEventListener('click', toggleMap);
document.getElementById('map-close').addEventListener('click',toggleMap);
const destinations=document.getElementById('map-destination');
for(const spot of MAP_SPOTS) destinations.add(new Option(SPOT_NAME[spot.id],spot.id));
destinations.addEventListener('change',()=>{
  const spot=MAP_SPOTS.find(p=>p.id===destinations.value);
  destinations.value='';
  if(spot) travelTo({...spot,name:SPOT_NAME[spot.id]});
});
controls.onKey = (code) => {
  if (code === 'KeyM') toggleMap();
  if (code === 'KeyT' && !mapOpen) clockPanel.open(!clockPanel.visible);
  if (code === 'KeyF') viewBtn.textContent = controls.flyMode ? '风' : '游';
  if (code === 'Escape' && mapOpen) toggleMap();
  else if (code === 'Escape' && clockPanel.visible) clockPanel.open(false);
};

let traveling=false;
bigCv.addEventListener('click', e => travelTo(hitBigMap(bigCv,e.clientX,e.clientY)));
async function travelTo(hit) {
  if (!hit || traveling) return;
  traveling=true;
  const tip=document.getElementById('bigmap-tip'), previous=tip.textContent;
  tip.textContent=`正在前往 · ${hit.name}`;
  const destination={x:hit.x,z:hit.z+16};
  try {
    await garden.view(destination,controls.flyMode);
    if(!mapOpen) { garden.last=null; return; }
    controls.teleport(destination.x,destination.z,0);
    garden.last={...destination,fly:controls.flyMode};
    toggleMap();
    audio.showPlaque(`神游 · ${hit.name}`,3.5);
  } catch (e) {
    console.error(e); audio.showPlaque('园景载入失败，请再点一次',4);
    garden.last=null;
  } finally {
    tip.textContent=previous;traveling=false;
  }
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// ---------- 主循環 ----------
const clock = new THREE.Clock();
document.addEventListener('visibilitychange',()=>clock.getDelta());
let elapsed = 0;
let miniTick = 0;

function step(dt) {
  elapsed += dt;
  gardenTime(elapsed);
  controls.update(dt);
  const p = controls.pos;
  if (ready && !still && !traveling) garden.update(p, controls.flyMode);
  time.advance(dt);
  lighting?.update(time.hour,p,camera,garden.water,elapsed,controls.flyMode);
  clockPanel.sync();

  world.crowd?.update(dt, elapsed, p);
  world.figures?.update(dt, elapsed, p);

  audio.update(p, dt, lighting?.night ?? 0);

  // 小地圖（每 3 幀）
  if (++miniTick % 3 === 0 && !mapOpen) {
    drawMiniMap(miniCv, p.x, p.z, controls.yaw, visited);
    const rn = regionAt(p.x, p.z);
    if (miniLabel.textContent !== rn) miniLabel.textContent = rn;
  }
}

function tick() {
  requestAnimationFrame(tick);
  const dt = clock.getDelta();
  if (!controls.enabled || document.hidden) return;
  step(dt);
  optics.render(scene, camera);
}

if (!still) tick();

window.APP = { scene, camera, controls, renderer, world, audio, visited, loading, time, optics, get lighting(){return lighting;} };

// ---------- 調試機位 ----------
// ?shot=1&x=..&z=..&yaw=..&pitch=..&fly=1&still=1
if (qp.has('shot') || still) {
  loading.then(() => {
    titleScreen.style.display = 'none';
    controls.enabled = true;
    const x = parseFloat(qp.get('x') ?? String(SPAWN.x));
    const z = parseFloat(qp.get('z') ?? String(SPAWN.z));
    controls.teleport(x, z, parseFloat(qp.get('yaw') ?? String(SPAWN.yaw)));
    controls.pitch = parseFloat(qp.get('pitch') ?? '-0.05');
    if (qp.get('fly')) { controls.flyMode = true; controls.flyT = 1; controls.pos.y = parseFloat(qp.get('h') ?? '90'); }
    if (qp.get('sub')) audio.debugSubtitle(qp.get('sub'), 1);
    if (qp.get('map')) toggleMap();

    if (still) {
      // 同步連渲數幀（配合 preserveDrawingBuffer），不進 rAF，載入事件後畫面即最終幀
      for (let n = 0; n < 3; n++) {
        step(0.016);
        if (qp.get('fly')) { controls.flyT = 1; controls.pos.y = parseFloat(qp.get('h') ?? '90'); controls.update(0.016); }
        optics.render(scene, camera);
      }
      const r = renderer.info.render;
      console.log(`[PERF] calls=${r.calls} tris=${r.triangles} size=${renderer.domElement.width}x${renderer.domElement.height} aspect=${camera.aspect.toFixed(3)} pos=${controls.pos.x.toFixed(1)},${controls.pos.y.toFixed(2)},${controls.pos.z.toFixed(1)} yaw=${controls.yaw.toFixed(2)} 分区=${garden.blocks.filter(b=>b.group?.visible).length} region=${regionAt(controls.pos.x, controls.pos.z)}`);
      // 把畫面直接讀回 DOM，繞開無頭合成時序（tools/grab.sh 取用）
      try {
        const el = document.createElement('div');
        el.id = 'shot-data';
        el.style.display = 'none';
        // ?map=1 时取全图画布，便于单独验收地图排版
        const srcCanvas = qp.has('map') ? bigCv : renderer.domElement;
        el.textContent = srcCanvas.toDataURL('image/png');
        document.body.appendChild(el);
      } catch (e) { console.error('[SHOT] toDataURL failed', e); }
      document.title = 'ready';
    } else {
      setTimeout(() => {
        const r = renderer.info.render;
        console.log(`[PERF] calls=${r.calls} tris=${r.triangles}`);
      }, 2500);
    }
  });
}
