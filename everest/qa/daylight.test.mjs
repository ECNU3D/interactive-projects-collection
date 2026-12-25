import {test} from 'node:test'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {unzlibSync} from 'three/addons/libs/fflate.module.js'
import maps from '../assets/daylight.json' with {type:'json'}
import {grip} from '../src/poles.js'
import {routes} from '../src/expedition.js'

test('independent finger targets include bindings but never move the pole shaft',async()=>{
 const b=readFileSync('assets/field.glb')
 const {scene}=await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')
 const mesh=scene.getObjectByName('Pole')
 assert.deepEqual(mesh.morphTargetInfluences,[0,0,0,0,0])
 assert.deepEqual(Object.keys(mesh.morphTargetDictionary),['Index','Middle','Ring','Little','Thumb'])
 const g=mesh.geometry,used=new Set()
 assert.equal(g.morphTargetsRelative,true)
 for(const [j,attr] of g.morphAttributes.position.entries()){
   let motion=0
   for(let i=0;i<attr.count;i++){
     const length=new T.Vector3().fromBufferAttribute(attr,i).length()
     if(length<1e-6)continue
     assert.ok(!used.has(i))
     used.add(i)
     const p=new T.Vector3().fromBufferAttribute(g.attributes.position,i)
     assert.ok(p.y>-.088&&p.y<.08)
     for(const weight of [0,.25,.5,.75,1]){
       const q=p.clone().addScaledVector(new T.Vector3().fromBufferAttribute(attr,i),weight)
       assert.ok(Math.hypot(q.x,q.z/1.17)>.0195,'finger '+j+' intersects grip')
     }
     motion=Math.max(motion,length)
   }
   assert.ok(motion>.008&&motion<.06)
 }
})
test('release is phased and all fingertips close again by contact',()=>{
 const hand={morphTargetInfluences:Array(5).fill(0)}
 const w=hand.morphTargetInfluences
 for(let j=0;j<=100;j++){
   grip(hand,j/100,1,0,j/100,.01,1)
   if(j===56)assert.ok(w[3]>w[1]&&w[1]>w[0])
   if(j===77)assert.ok(w[3]>.85&&w[4]>.57&&w[0]<.55)
 }
 assert.ok(w.every(x=>x<.062))
})
test('all 17 sections have aligned sky, sun and reflection buffers',()=>{
 assert.deepEqual(Object.keys(maps).sort(),Object.entries(routes).flatMap(([k,path])=>path.map((_,i)=>k+i)).sort())
 const read=s=>unzlibSync(Buffer.from(s,'base64'))
 for(const [key,m] of Object.entries(maps)){
   const length=routes[key[0]][key[1]][5]
   assert.equal(read(m.trail).length,65*((length+95)*4+1)*8)
   const data=read(m.volume)
   assert.equal(data.length,20*16*168*8)
   assert.equal(read(m.env).length,96*48*16*4)
   // Rock may return very little red skylight. Check both energy and coverage.
   for(const offset of [0,4]){
     let peak=0,lit=0
     for(let i=offset;i<data.length;i+=8){
       const sum=data[i]+data[i+1]+data[i+2]
       peak=Math.max(peak,sum)
       if(sum>=3)lit++
     }
     assert.ok(peak>24&&lit>data.length/8*.05,key+' channel '+offset+' peak '+peak+' lit '+lit)
   }
 }
})
