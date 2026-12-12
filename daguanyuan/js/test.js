// Inspect the same exported Blender meshes that appear in the walk.
import * as THREE from 'three';
import { daylight, loadGardenModel, waitForGardenTextures } from './garden.js';

const examples = [
  ['荣国府门楼','court-1-0','rong-gate'],
  ['省亲别墅','court-2-8','yuan-shengqin'],
  ['潇湘馆','court-0-4','yuan-xiaoxiang'],
  ['荣禧堂陈设','rooms-1','in-rongxitang'],
  ['太湖石','taihu-near','taihu_0'],
  ['翠竹','zhu-near','zhu_0'],
  ['垂柳','liu-near','liu_0'],
  ['芍药','peony-near','peony_0'],
  ['林黛玉','figures','fig_daiyu'],
  ['贾宝玉','figures','fig_baoyu'],
];
const canvas = document.querySelector('#scene'), select = document.querySelector('#models');
const status = document.querySelector('#log'), query = new URLSearchParams(location.search);
const renderer = new THREE.WebGLRenderer({canvas, antialias:true, preserveDrawingBuffer:query.has('still')});
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(42, 1, .01, 4000);
const sky = await daylight(scene, renderer, false);
scene.background = new THREE.Color(0xd7d5c9);
sky.position.set(24, 38, 30);
const target = new THREE.Vector3();
let distance = 10, azimuth = .36, elevation = .18, selected, generation = 0;

function render() {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight, false);
  const horizontal = distance * Math.cos(elevation);
  camera.position.set(horizontal * Math.sin(azimuth), distance * Math.sin(elevation),
    horizontal * Math.cos(azimuth)).add(target);
  camera.lookAt(target);
  renderer.render(scene, camera);
}
async function show() {
  const version = ++generation;
  const [label,file,key] = examples[Number(select.value)];
  status.textContent = '正在读取' + label + '…';
  try {
    const group = await loadGardenModel(file);
    await waitForGardenTextures();
    if (version !== generation) return;
    const source = group.getObjectByName(key);
    if (!source) throw Error('缺少模型 ' + key);
    source.updateWorldMatrix(true, false);
    const copy = source.clone();
    source.matrixWorld.decompose(copy.position,copy.quaternion,copy.scale);
    const box = new THREE.Box3().setFromObject(copy, true);
    const center = box.getCenter(new THREE.Vector3());
    copy.position.sub(center);
    if (selected) scene.remove(selected);
    selected = copy;
    scene.add(selected);
    const size = box.getSize(new THREE.Vector3());
    distance = Math.max(size.y, size.x / Math.min(1,innerWidth / innerHeight), size.z) * 1.65;
    azimuth = .36; elevation = .18;
    render();
    document.title = query.has('still') ? 'ready' : label + ' · 大观园';
    status.textContent = '拖动旋转 · 滚轮缩放';
  } catch (error) {status.textContent = error.message; console.error(error);}
}
examples.forEach(([label],i) => select.add(new Option(label,String(i))));
const initial = examples.findIndex(([,file,key])=>key===query.get('model'));
if (initial>=0) select.value = String(initial);
select.addEventListener('change', show);
canvas.addEventListener('pointerdown', e=>canvas.setPointerCapture(e.pointerId));
canvas.addEventListener('pointermove', e=>{
  if (!canvas.hasPointerCapture(e.pointerId)) return;
  azimuth -= e.movementX * .009;
  elevation = THREE.MathUtils.clamp(elevation + e.movementY * .009,-1.45,1.45);
  render();
});
canvas.addEventListener('wheel', e=>{
  e.preventDefault();distance = THREE.MathUtils.clamp(distance * Math.exp(e.deltaY * .001), .35, 1300);render();
},{passive:false});
window.addEventListener('resize', render);
await show();
