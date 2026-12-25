import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {cut,icefall} from '../src/khumbu.js'
import {bake} from '../src/radiance.js'
import {sleeveRig} from '../src/sleeve.js'

test('adjacent cells cut the same seam before separating',()=>{
 const ring=[[0,0],[4,0],[4,4],[0,4]]
 const seam=(a,b)=>cut(ring,a,2,b,2).filter(([x])=>x===2)
 assert.deepEqual(seam(1,3),[[2,0],[2,4]])
 assert.deepEqual(seam(3,1),seam(1,3))
})
test('the cut ice sheet leaves a continuous walking corridor on both sides of the ladder',()=>{
 let seed=219
 const random=(a,b)=>a+(b-a)*((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const g=icefall(random,d=>d*.08,82)
 const p=g.attributes.position
 assert.ok(p.count>10000)
 assert.ok(g.attributes.normal.array.every(Number.isFinite))
 const ids=g.index.array
 for(let k=g.userData.bankStart;k<ids.length;k++){
   const i=ids[k]
   if(Math.abs(p.getX(i))<.5)assert.ok(p.getY(i)<41*.08+.07)
 }
 for(let i=0;i<g.userData.bankStart;i+=3){
   const s=Math.sign(p.getX(ids[i]))
   for(let j=0;j<3;j++)assert.ok(s*p.getX(ids[i+j])>=1)
 }
})
test('sunlit snow returns more light than rock into the same empty space',()=>{
 const trail=new T.Group(),g=new T.PlaneGeometry(16,18,80,90)
 g.rotateX(-Math.PI/2);g.translate(0,0,-10)
 const floor=new T.Mesh(g)
 floor.userData.reflector='trail';trail.add(floor)
 const sun=new T.Vector3(.2,.91,.2).normalize(),index=4*(16+21*32+25*32*40)
 const snowy=bake(trail,0,sun,false),rock=bake(trail,0,sun,true)
 assert.ok(snowy[index+1]>rock[index+1]+35)
 assert.equal(snowy[index+3],rock[index+3])
 assert.equal(snowy[index+3],255)
})
test('the ends of both sleeves track the shoulders through wrist rotation',()=>{
 for(const sign of [-1,1]){
   const hand=new T.Group()
   hand.scale.x=sign
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute([0,0,0,0,0,.47],3))
   g.setAttribute('normal',new T.Float32BufferAttribute([1,0,0,1,0,0],3))
   const pose=sleeveRig(hand,g,new T.MeshStandardMaterial(),sign)
   hand.position.set(sign*.37,1.12,-.68)
   hand.rotation.set(.23,.38*sign,-.08)
   pose(new T.Vector3(),0,true,.5,.3,1.59)
   const arm=hand.children[0]
   const end=arm.localToWorld(new T.Vector3().fromBufferAttribute(arm.geometry.attributes.position,1))
   assert.ok(end.distanceTo(new T.Vector3(sign*.232,1.36,.102))<.00001)
 }
})
