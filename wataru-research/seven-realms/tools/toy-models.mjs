// 把人物和机甲模型压缩成 Toy 版用的 .bin 文件，电脑版和手机版各一份。
// 先用游戏自己的 batch 把几百个部件合成一个网格，再减面、量化、压缩。
// src/toy-model.js 在浏览器里还原。用法：node tools/toy-models.mjs <输出目录> [编号...]
import {registerHooks} from 'node:module'
import {spawn} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import zlib from 'node:zlib'
import crypto from 'node:crypto'
const here=path.dirname(fileURLToPath(import.meta.url)),vend=path.resolve(here,'../../../daguanyuan/node_modules'),glb=path.resolve(here,'../../本地素材库/Blender/全员精修/GLB')
const [out,...ids]=process.argv.slice(2)
// 主角和首领机甲离镜头近，保留得多一些；其余人物减得多一些
const star=/^(C00|M00|M01|M02|M05|M06|M08|M09|M58)$/
const TIERS={high:id=>star.test(id)?{tris:52000,error:.004}:{tris:30000,error:.006},low:id=>star.test(id)?{tris:20000,error:.022}:{tris:11000,error:.02}}
const files=fs.readdirSync(glb),source=id=>path.join(glb,files.find(f=>f.startsWith(id+'_')&&f.endsWith('.glb')))
const recipe=crypto.createHash('sha256').update(fs.readFileSync(fileURLToPath(import.meta.url))).digest('hex')
if(!process.env.TOY_MODEL_WORKER){
 for(const t in TIERS)fs.mkdirSync(path.join(out,t),{recursive:true})
 const stamp=id=>{const s=fs.statSync(source(id));return recipe+s.size+'-'+s.mtimeMs}
 const todo=ids.filter(id=>{try{return fs.readFileSync(path.join(out,id+'.key'),'utf8')!==stamp(id)||Object.keys(TIERS).some(t=>!fs.existsSync(path.join(out,t,id+'.bin')))}catch{return true}})
 const n=Math.min(8,Math.max(1,os.availableParallelism()-4),todo.length),runs=[]
 // 大文件和小文件轮流分给各个进程，结束时间更接近
 todo.sort((a,b)=>fs.statSync(source(b)).size-fs.statSync(source(a)).size)
 for(let i=0;i<n;i++)runs.push(new Promise((ok,no)=>spawn(process.execPath,[fileURLToPath(import.meta.url),out,...todo.filter((_,k)=>k%n===i)],{stdio:'inherit',env:{...process.env,TOY_MODEL_WORKER:'1'}}).on('exit',c=>c?no(Error('模型压缩失败')):ok())))
 await Promise.all(runs)
 for(const id of todo)fs.writeFileSync(path.join(out,id+'.key'),stamp(id))
 const sum=t=>ids.reduce((s,id)=>s+fs.statSync(path.join(out,t,id+'.bin')).size,0)
 console.log('models '+ids.length+' (rebuilt '+todo.length+'): high '+(sum('high')/1e6).toFixed(1)+' MB, low '+(sum('low')/1e6).toFixed(1)+' MB')
}else{
 registerHooks({resolve(id,ctx,next){
  if(id==='three')return {shortCircuit:true,url:new URL('file:///'+path.join(vend,'three/build/three.module.js').replaceAll('\\','/')).href}
  if(id==='meshopt-reference')return {shortCircuit:true,url:new URL('file:///'+path.join(vend,'meshoptimizer/meshopt_decoder_reference.js').replaceAll('\\','/')).href}
  if(id.startsWith('three/addons/'))return {shortCircuit:true,url:new URL('file:///'+path.join(vend,id.replace('three/addons/','three/examples/jsm/')).replaceAll('\\','/')).href}
  return next(id,ctx)}})
 const load=f=>import('file:///'+path.join(vend,f).replaceAll('\\','/'))
 const {MeshoptSimplifier:S}=await load('meshoptimizer/meshopt_simplifier.js'),{MeshoptEncoder:E}=await load('meshoptimizer/meshopt_encoder.js')
 await Promise.all([S.ready,E.ready])
 const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js'),{batch}=await import('../src/actors.js'),loader=new GLTFLoader()
 for(const id of ids){
  const raw=fs.readFileSync(source(id)),gltf=await loader.parseAsync(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.length),''),scene=gltf.scene
  batch(scene,id)
  const skins=[];scene.traverse(o=>{if(o.isSkinnedMesh)skins.push(o)})
  if(skins.length!==1)throw Error(id+' 没有合并成一个网格')
  const mesh=skins[0],g=mesh.geometry,a=g.attributes,n=a.position.count,morph=g.morphAttributes.position?.[0]
  // 骨架和骨骼动画
  const nodes=[],index=new Map()
  scene.traverse(o=>{if(o===mesh)return;index.set(o,nodes.length);nodes.push({n:o.name,p:o===scene?-1:index.get(o.parent),b:o.isBone?1:0,t:[...o.position.toArray(),...o.quaternion.toArray(),...o.scale.toArray()].map(v=>+v.toFixed(7))})})
  const clip=gltf.animations.find(c=>c.name.includes('IK'))||gltf.animations[0],floats=[],tracks=[],times=new Map()
  const put=arr=>{const at=floats.length;for(const v of arr)floats.push(v);return [at,arr.length]}
  for(const t of clip?.tracks||[]){
   const dot=t.name.lastIndexOf('.'),prop=t.name.slice(dot+1),bone=nodes.find(q=>q.n===t.name.slice(0,dot))
   if(!bone?.b||!['position','quaternion','scale'].includes(prop))continue
   if(![2300,2301].includes(t.getInterpolation()))throw Error(id+' 有不支持的动画插值')
   const k=[...t.times].join();if(!times.has(k))times.set(k,put(t.times))
   tracks.push([t.name,times.get(k),put(t.values),t.getInterpolation()])
  }
  const bones=mesh.skeleton.bones.map(b=>index.get(b)),inverse=put(mesh.skeleton.boneInverses.flatMap(m=>m.elements)),bind=mesh.bindMatrix.elements.map(v=>+v.toFixed(7))
  // 颜色、发光和金属度按部件固定，存成调色板编号
  const palette=[],known=new Map(),pal=new Uint8Array(n)
  for(let i=0;i<n;i++){
   const c=[a.color.getX(i),a.color.getY(i),a.color.getZ(i),a.paintGlow.getX(i),a.paintGlow.getY(i),a.paintGlow.getZ(i),a.paintFinish.getX(i),a.paintFinish.getY(i)].map(v=>+v.toFixed(4)),k=c.join()
   if(!known.has(k)){known.set(k,palette.length);palette.push(c)}pal[i]=known.get(k)
  }
  if(palette.length>255||bones.length>255)throw Error(id+' 的颜色或骨骼超过 255')
  g.computeBoundingBox();const lo=g.boundingBox.min.toArray(),size=Math.max(...g.boundingBox.max.toArray().map((v,i)=>v-lo[i]))
  // 每个顶点 20 字节：位置 u16×3、调色板 u8、空 u8、法线 i8×3、空、骨骼 u8×4、权重 u8×4；眨眼偏移另存
  const stride=20,all=Buffer.alloc(n*stride),lid=morph?new Int16Array(n*3):null
  let far=0;if(morph)for(const v of morph.array)far=Math.max(far,Math.abs(v))
  for(let i=0;i<n;i++){
   const o=i*stride,p=[a.position.getX(i),a.position.getY(i),a.position.getZ(i)]
   for(let k=0;k<3;k++)all.writeUInt16LE(Math.round((p[k]-lo[k])/size*65535),o+k*2)
   all[o+6]=pal[i]
   const m=[a.normal.getX(i),a.normal.getY(i),a.normal.getZ(i)],l=Math.hypot(...m)||1
   for(let k=0;k<3;k++)all.writeInt8(Math.round(m[k]/l*127),o+8+k)
   const w=[0,1,2,3].map(k=>Math.max(0,a.skinWeight.getComponent(i,k))),sum=w[0]+w[1]+w[2]+w[3]||1,q=w.map(v=>Math.round(v/sum*255));q[q.indexOf(Math.max(...q))]+=255-(q[0]+q[1]+q[2]+q[3])
   for(let k=0;k<4;k++){all[o+12+k]=q[k]?a.skinIndex.getComponent(i,k):0;all[o+16+k]=q[k]}
   if(lid)for(let k=0;k<3;k++)lid[i*3+k]=far?Math.round(morph.array[i*3+k]/far*32767):0
  }
  // 合并完全相同的顶点，减面时才不会裂开
  const same=new Map(),first=[],remap=new Uint32Array(n)
  for(let i=0;i<n;i++){const k=all.toString('latin1',i*stride,i*stride+stride)+(lid?lid.subarray(i*3,i*3+3).join():'');let j=same.get(k);if(j===undefined){j=first.length;same.set(k,j);first.push(i)}remap[i]=j}
  const idx=Uint32Array.from(g.index.array,i=>remap[i]),m=first.length,P=new Float32Array(m*3),A=new Float32Array(m*6)
  first.forEach((i,j)=>{for(let k=0;k<3;k++){P[j*3+k]=a.position.array[i*3+k];A[j*6+k]=a.normal.array[i*3+k];A[j*6+3+k]=lid?lid[i*3+k]/32767:0}})
  const line=[id,(idx.length/3|0)+' 面']
  for(const [tier,rule] of Object.entries(TIERS)){
   const {tris,error}=rule(id),target=Math.min(idx.length,tris*3)
   let [ind]=S.simplifyWithAttributes(idx,P,3,A,6,[.35,.35,.35,.5,.5,.5],null,target,error,['Prune'])
   ind=new Uint32Array(ind)
   const [order,count]=E.reorderMesh(ind,true,true),V=Buffer.alloc(count*stride),L=lid?new Int16Array(count*4):null
   for(let j=0;j<m;j++)if(order[j]!==0xffffffff){all.copy(V,order[j]*stride,first[j]*stride,first[j]*stride+stride);if(L)for(let k=0;k<3;k++)L[order[j]*4+k]=lid[first[j]*3+k]}
   const parts=[E.encodeVertexBuffer(new Uint8Array(V),count,stride),E.encodeIndexBuffer(new Uint8Array(ind.buffer),ind.length,4)]
   if(L)parts.push(E.encodeVertexBuffer(new Uint8Array(L.buffer),count,8))
   parts.push(new Uint8Array(Float32Array.from(floats).buffer))
   const head=Buffer.from(JSON.stringify({v:1,count,index:ind.length,stride,lo,size,far,palette,nodes,bones,inverse,bind,tracks,duration:clip?.duration||0,clip:clip?.name||'',parts:parts.map(p=>p.length)}))
   const len=Buffer.alloc(4);len.writeUInt32LE(head.length)
   fs.writeFileSync(path.join(out,tier,id+'.bin'),zlib.deflateSync(Buffer.concat([len,head,...parts]),{level:9,memLevel:9}))
   line.push(tier+' '+(ind.length/3)+' 面 '+Math.round(fs.statSync(path.join(out,tier,id+'.bin')).size/1024)+' KB')
  }
  console.log(line.join('  '))
 }
}
