import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Object3D,Vector3} from 'three'
import {polePair,groundSampler,LENGTH} from '../src/poles.js'

test('diagonal and both terrain triangles',()=>{
 const sample=groundSampler([-1,0,0,1,4,0,-1,6,-.25,1,2,-.25],2,0)
 assert.equal(sample(0,-.125),1)
 assert.equal(sample(.5,-.0625),2.5)
 assert.equal(sample(-.5,-.1875),3.5)
})
for(const dir of [1,-1])test('pole tips stay planted, clear slope on swing and settle on stopping '+dir,()=>{
 const sample=(x,z)=>.13*x-.18*z
 const pose=polePair(sample),pair=[new Object3D(),new Object3D()]
 const last=[null,null]
 let touches=0,stationary=0
 for(let i=0;i<200;i++){
 const z=-dir*Math.min(i,172)/45
 const base=new Vector3(0,sample(0,z),z)
 touches+=pose(pair,base,dir===1?0:Math.PI,1/45,i/45,1.6,.55).length
 for(const [j,hand] of pair.entries()){
 const tip=hand.localToWorld(new Vector3(0,-LENGTH,0)),gap=tip.y-sample(tip.x,tip.z)
 assert.ok(gap>-.00001)
 if(i>190)assert.ok(gap<.00001)
 if(last[j]?.distanceTo(tip)<1e-6&&i<172)stationary++
 last[j]=tip
 }
 }
 assert.ok(stationary>140&&touches>=6)
})

