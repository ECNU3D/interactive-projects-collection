import * as THREE from 'three';
import { uniforms } from './materials.js';
import { buildTerrain } from './terrain.js';
import { daylight } from './daylight.js';
import { WalkControls } from './controls.js';
import { cullables } from './geo.js';
import { buildArchitecture } from './buildings.js';
import { buildVegetation } from './trees.js';
import { Crowd, preparePeople } from './people.js';
import { Animals } from './animals.js';
import { Boats, prepareBoats } from './boats.js';
import { Smoke, Birds } from './effects.js';
import { AudioSys } from './audio.js';
import { finishing } from './finish.js';
import { createLanterns } from './lanterns.js';
import { Journey } from './journey.js';
import { buildSpray } from './spray.js';

const $ = (id) => document.getElementById(id);
const canvas = $('scene');
const status = $('load-status');
const qp = new URLSearchParams(location.search);
function createRenderer() {
  try {
    return new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  } catch (err) {
    status.textContent = '无法启动三维画面，请在浏览器中开启硬件加速并刷新。';
    throw err;
  }
}
const renderer = createRenderer();
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
const scene = new THREE.Scene();
scene.background = new THREE.Color();
scene.fog = new THREE.Fog(0xe5d5bb, 22, 224);
const camera = new THREE.PerspectiveCamera(61, innerWidth / innerHeight, 0.11, 560);
const controls = new WalkControls(camera, canvas);
const audio = new AudioSys();
const world = {};
const finish = finishing(renderer, scene, camera);
renderer.info.autoReset = false;
audio.onTrigger = (id, pos) => world.animals?.cue(id, pos.x);
let level = controls.isTouch ? 0 : 1;
const sizes = [controls.isTouch ? 1.35 : 0.9, 1.32, 2];
// On high-DPI touch displays leave room for the UI at native resolution.
// Only the 3D canvas in 流畅 adapts. Steady windows avoid reacting to shader
// compilation, orientation changes or a single dropped frame.
let scale = 1,
  sampleTime = 0,
  sampleCount = 0,
  good = 0;
function pace(seconds) {
  if (level || !controls.isTouch || seconds <= 0 || seconds > 0.25) return;
  sampleCount++;
  sampleTime += seconds;
  if (sampleTime < 2.5) return;
  const fps = sampleCount / sampleTime;
  sampleCount = sampleTime = 0;
  good = fps > 47 ? good + 1 : 0;
  const next = fps < 25 ? Math.max(0.65, scale - 0.15) : good >= 3 ? Math.min(1, scale + 0.1) : scale;
  if (next !== scale) {
    good = 0;
    scale = next;
    resize();
  }
}
function resize() {
  const width = Math.max(1, innerWidth),
    height = Math.max(1, innerHeight);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  const budget = [1.3, 2.65, 5.5][level] * 1e6;
  renderer.setPixelRatio(
    Math.min(devicePixelRatio, sizes[level], Math.sqrt(budget / (width * height))) * scale,
  );
  renderer.setSize(width, height, false);
  finish.resize(level);
}
function quality(value) {
  level = value;
  scale = 1;
  sampleTime = sampleCount = good = 0;
  resize();
  world.lights?.quality(level);
  world.water?.setQuality(level);
  world.vegetation?.quality?.(level);
  world.architecture?.quality?.(level);
  world.crowd?.quality?.(level);
}
window.addEventListener('resize', resize);
resize();

const journey = new Journey({ scene, camera, controls, world, audio, quality, level });
window.APP = { scene, camera, renderer, controls, world, audio, journey };
let needsFrame = false;
window.addEventListener('resize', () => (needsFrame = true));
canvas.addEventListener('webglcontextlost', () => {
  journey.regatta?.pause();
  journey.toast('三维画面暂时中断，正在等待恢复。');
});
canvas.addEventListener('webglcontextrestored', () => {
  quality(level);
  needsFrame = true;
});
const marker = $('scroll-marker');
const view = $('view-btn');

// 顺着原卷自右向左，虹桥、城门等锚点之间线性插值。
const anchors = [
  [-40, 0.952],
  [85, 0.875],
  [300, 0.72],
  [376, 0.6],
  [396, 0.53],
  [436, 0.495],
  [484, 0.468],
  [506, 0.445],
  [660, 0.18],
  [768, 0.12],
  [924, 0.042],
  [1000, 0.022],
];
function paintingFrac(x) {
  for (let i = 1; i < anchors.length; i++) {
    const [x0, a] = anchors[i - 1],
      [x1, b] = anchors[i];
    if (x <= x1) return THREE.MathUtils.lerp(a, b, Math.max(0, (x - x0) / (x1 - x0)));
  }
  return anchors.at(-1)[1];
}
let time = 0,
  last = 0;
function render(dt) {
  time += dt;
  uniforms.uTime.value = time;
  world.boats.update(dt, time);
  controls.update(dt);
  journey.update(dt);
  const p = camera.position;
  camera.updateMatrixWorld();
  for (const m of cullables) {
    m.visible = p.x > m.userData.x0 - 235 && p.x < m.userData.x1 + 235;
  }
  world.water.visible = Math.abs(p.x - 436) < 245;
  // The 870 m terrain extends well beyond the opaque fog. Discard distant
  // rows on both sides of the camera for the main and reflection passes.
  const ground = world.ground.geometry;
  const { height, heightSegments, widthSegments } = ground.parameters;
  const row = height / heightSegments;
  const reach = scene.fog.far + 12;
  const from = Math.max(0, Math.floor((p.z + height / 2 - reach) / row));
  const to = Math.min(heightSegments, Math.ceil((p.z + height / 2 + reach) / row));
  ground.setDrawRange(from * widthSegments * 6, (to - from) * widthSegments * 6);
  world.lights.follow(p.x, p.z);
  world.architecture.update(p, camera);
  world.lanterns.update(dt, camera, {
    step: journey.regatta.active ? 10 : journey.step,
    night: journey.period === 3,
    finished: journey.profile.finished,
    aboard: !!controls.deck,
    running: journey.run.active || journey.regatta.active,
  });
  world.vegetation.update(camera);
  world.animals.update(dt, time, p);
  world.crowd.update(dt, time, p, camera);
  world.smoke.update(time);
  world.birds.update(dt, time);
  if (controls.enabled) audio.update(p, dt, controls);
  if (world.water.visible) {
    world.spray(world.boats, p, dt, canvas.height);
    if (journey.playing) audio.oars(p, world.boats.moving);
  }
  const mode = controls.deck
    ? controls.chase
      ? '回到舟中'
      : '舟外跟随'
    : controls.flyMode
      ? '落地'
      : '鸟瞰';
  if (view.dataset.mode !== mode) {
    view.dataset.mode = mode;
    const above = controls.chase || controls.flyMode;
    view.classList.toggle('active', !!above);
    view.title = mode + ' (M)';
    view.setAttribute('aria-label', mode);
    view.querySelector('use').setAttribute('href', above ? '#foot' : '#fly');
  }
  marker.style.left = paintingFrac(p.x) * 100 + '%';
  renderer.info.reset();
  if (world.water.visible) world.water.userData.current?.step(renderer, dt, time, world.boats);
  finish.render(journey.period);
}
function tick(now) {
  requestAnimationFrame(tick);
  // A menu or a background tab doesn't need a second, hidden 3D render loop.
  if (!journey.playing || document.hidden || (journey.paused && !needsFrame)) {
    last = 0;
    return;
  }
  needsFrame = false;
  if (last && !journey.paused) pace((now - last) / 1000);
  const dt = last ? Math.min(0.075, (now - last) / 1000) : 0;
  last = now;
  render(dt);
}
async function init() {
  world.lights = daylight(scene);
  Object.assign(world, buildTerrain(scene));
  // Let opaque hulls and bridge timbers fill the depth buffer before the
  // river, then shade the banks without also shading the hidden riverbed.
  world.water.renderOrder = 1;
  world.ground.renderOrder = 2;
  status.textContent = '铺展汴京街市…';
  // Register buildings before allocating vegetation and people outside their footprints.
  [world.architecture] = await Promise.all([buildArchitecture(scene), preparePeople(), prepareBoats()]);
  status.textContent = '堤柳初青…';
  world.vegetation = await buildVegetation(scene);
  world.crowd = new Crowd(scene);
  world.animals = new Animals(scene, world.crowd);
  world.boats = new Boats(scene, world.crowd);
  world.spray = buildSpray(scene);
  world.smoke = new Smoke(scene);
  world.birds = new Birds(scene);
  quality(level);
  world.lanterns = createLanterns(scene, world);
  journey.prepare();
  controls.travel(371, -9);
  controls.start();
  render(0);
  controls.pause();
  status.textContent = '';
  $('enter-btn').disabled = $('roam-btn').disabled = $('race-btn').disabled = false;
  if (qp.has('shot')) {
    journey.start(false, true);
    controls.travel(
      +(qp.get('x') ?? 30),
      +(qp.get('z') ?? 6),
      +(qp.get('yaw') ?? -Math.PI / 2),
      +(qp.get('pitch') ?? -0.05),
    );
    if (qp.has('fly')) {
      controls.flyMode = true;
      controls.flyT = 1;
      controls.pos.y = 55;
    }
    if (qp.has('cue')) world.animals.cue(qp.get('cue'), controls.pos.x);
    if (qp.has('audiotest')) audio.begin();
    if (qp.has('subtest')) audio.debugSubtitle('xumu', 2);
  }
  requestAnimationFrame(tick);
}
init().catch((err) => {
  console.error(err);
  status.textContent = '画卷加载失败，请刷新重试。' + err.message;
});
