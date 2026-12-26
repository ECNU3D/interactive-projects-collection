// 还原 tools/toy-models.mjs 压缩的模型，结果和 actors.js 里 batch 处理后的结构一致。
import * as T from 'three'
import {unzlibSync} from 'three/addons/libs/fflate.module.js'
import {MeshoptDecoder as D} from 'meshopt-reference'
import {bytes,loading} from './files.js'
export async function openModel(id,surface){
 loading.all++;loading.show?.()
 let data
 try{data=unzlibSync(new Uint8Array(await bytes(id+'.bin')))}finally{loading.done++;loading.show?.()}
 const view=new DataView(data.buffer,data.byteOffset),len=view.getUint32(0,true),h=JSON.parse(new TextDecoder().decode(data.subarray(4,4+len)))
 let at=4+len;const part=h.parts.map(n=>data.subarray(at,at+=n)),n=h.count
 const raw=new Uint8Array(n*h.stride);D.decodeVertexBuffer(raw,n,h.stride,part[0])
 const index=n>65535?new Uint32Array(h.index):new Uint16Array(h.index);D.decodeIndexBuffer(new Uint8Array(index.buffer),h.index,index.BYTES_PER_ELEMENT,part[1])
 const floats=new Float32Array(part[part.length-1].slice().buffer),read=([o,l])=>floats.slice(o,o+l)
 const dv=new DataView(raw.buffer),pos=new Float32Array(n*3),normal=new Float32Array(n*3),joint=new Uint8Array(n*4),weight=new Uint8Array(n*4),color=new Float32Array(n*3),glow=new Float32Array(n*3),finish=new Float32Array(n*2)
 for(let i=0;i<n;i++){
  const o=i*h.stride,c=h.palette[raw[o+6]]
  for(let k=0;k<3;k++){pos[i*3+k]=dv.getUint16(o+k*2,true)/65535*h.size+h.lo[k];normal[i*3+k]=dv.getInt8(o+8+k)/127;color[i*3+k]=c[k];glow[i*3+k]=c[3+k]}
  for(let k=0;k<4;k++){joint[i*4+k]=raw[o+12+k];weight[i*4+k]=raw[o+16+k]}
  finish[i*2]=c[6];finish[i*2+1]=c[7]
 }
 const g=new T.BufferGeometry(),put=(name,arr,size,norm)=>g.setAttribute(name,new T.BufferAttribute(arr,size,norm))
 put('position',pos,3);put('normal',normal,3);put('skinIndex',joint,4);put('skinWeight',weight,4,true);put('color',color,3);put('paintGlow',glow,3);put('paintFinish',finish,2)
 g.setIndex(new T.BufferAttribute(index,1))
 if(h.far){
  const lid=new Int16Array(n*4),out=new Float32Array(n*3);D.decodeVertexBuffer(new Uint8Array(lid.buffer),n,8,part[2])
  for(let i=0;i<n;i++)for(let k=0;k<3;k++)out[i*3+k]=lid[i*4+k]/32767*h.far
  const morph=new T.BufferAttribute(out,3);morph.name='Blink';g.morphAttributes.position=[morph];g.morphTargetsRelative=true
 }
 const nodes=h.nodes.map(q=>{const o=q.b?new T.Bone():new T.Group();o.name=q.n;o.position.fromArray(q.t,0);o.quaternion.fromArray(q.t,3);o.scale.fromArray(q.t,7);return o})
 h.nodes.forEach((q,i)=>{if(q.p>=0)nodes[q.p].add(nodes[i])})
 const scene=nodes[0],inv=read(h.inverse),mesh=new T.SkinnedMesh(g,surface())
 mesh.name='CharacterSkin';mesh.castShadow=mesh.receiveShadow=true
 scene.updateMatrixWorld(true)
 mesh.bind(new T.Skeleton(h.bones.map(i=>nodes[i]),h.bones.map((_,i)=>new T.Matrix4().fromArray(inv,i*16))),new T.Matrix4().fromArray(h.bind))
 scene.add(mesh)
 const tracks=h.tracks.map(([name,t,v,mode])=>new (name.endsWith('.quaternion')?T.QuaternionKeyframeTrack:T.VectorKeyframeTrack)(name,read(t),read(v),mode))
 return {scene,animations:[new T.AnimationClip(h.clip,h.duration,tracks)]}
}
