import {registerHooks}from 'node:module';
import {readFile,readdir}from 'node:fs/promises';
const vend=new URL('../../../daguanyuan/node_modules/three/',import.meta.url);
registerHooks({resolve(id,ctx,next){
  if(id==='three')return {shortCircuit:true,url:new URL('build/three.module.js',vend).href};
  if(id==='meshopt-reference')return {shortCircuit:true,url:new URL('../meshoptimizer/meshopt_decoder_reference.js',vend).href};
  if(id.startsWith('three/addons/'))return {shortCircuit:true,url:new URL(id.replace('three/addons/','examples/jsm/'),vend).href};
  return next(id,ctx)
}});
const T=await import('three');
const path=new URL('../../本地素材库/Blender/全员精修/GLB/',import.meta.url);
const fs=await readdir(path);
globalThis.realmBytes=async id=>readFile(new URL(fs.find(f=>f.startsWith(id+'_')),path));
// Standalone CPU-side regression checks. Run with Node 24 from seven-realms.
import assert from 'node:assert/strict';
const {loadActor,preload}=await import('../src/actors.js');
const ids=(await readFile(new URL('../tools/build.cjs',import.meta.url),'utf8')).match(/const ids='([^']+)'/)[1].split(' ');
const motions=['idle','run','guard','attack','jump','hit','roll','dead'];
const count=new Map(),source=globalThis.realmBytes;
globalThis.realmBytes=async id=>{
  count.set(id,(count.get(id)||0)+1);
  return source(id);
};
await Promise.all([preload('C00'),preload('C00')]);
const [hero,copy]=await Promise.all([loadActor('C00',1.5),loadActor('C00',1.9)]);
assert.equal(count.get('C00'),1);
let rig1=hero.root.getObjectByName('CharacterSkin');
let rig2=copy.root.getObjectByName('CharacterSkin');
assert.equal(rig1.geometry,rig2.geometry);
assert.notEqual(rig1.skeleton,rig2.skeleton);
let saved=copy.root.getObjectByName('handR').matrixWorld.clone();
hero.update(1/30,'attack',.5,.2);
assert(saved.equals(copy.root.getObjectByName('handR').matrixWorld));
hero.dispose();copy.dispose();
let cases=0;
for(const id of ids){
  const a=await loadActor(id,2);
  const meshes=[];
  a.root.traverse(o=>{if(o.isSkinnedMesh)meshes.push(o)});
  assert.equal(meshes.length,1,id+' batching');
  const mesh=meshes[0],bones=mesh.skeleton.bones;
  let box=new T.Box3().setFromObject(a.root,true);
  assert(Math.abs(box.max.y-box.min.y-2)<.04,id+' height');
  assert(Math.abs(box.min.y)<.12,id+' feet or hover');
  const hand=a.root.getObjectByName('handR'),sword=a.root.getObjectByName('Sword');
  let initialGrip=null;
  for(const mode of motions)for(let t=0;t<=24;t++){
    a.update(1/24,mode,t/24,t/24);
    for(const b of bones)assert(b.matrixWorld.elements.every(Number.isFinite),id+' '+mode);
    if(hand&&sword){
      const grip=sword.matrixWorld.clone().premultiply(hand.matrixWorld.clone().invert());
      initialGrip??=grip;
      const drift=Math.max(...grip.elements.map((x,i)=>Math.abs(x-initialGrip.elements[i])));
      assert(drift<.002,id+' '+mode+' grip '+drift);
    }
    cases++;
  }
  a.dispose();
}
console.log(ids.length+' GLB skins, '+cases+' sampled poses. Cache reuse, independent skeletons, height, single-pass geometry, matrices and sword grip passed.');

