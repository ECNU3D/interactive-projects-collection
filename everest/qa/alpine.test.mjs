import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {smooth,tileOf,LEFT,DOWN,SIDE,CELL} from '../src/massif.js'
import {climber,legIK} from '../src/climber.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshLambertMaterial,Vector3} from 'three'

test('the finer surface keeps to the survey and its tiles close up',async()=>{
 globalThis.window={}
 await import('../research/geo/grid.js')
 const raw=new Uint16Array(Uint8Array.from(atob(window.GRID),c=>c.charCodeAt()).buffer),fine=smooth(raw)
 assert.equal(fine.length,LEFT*DOWN)
 let off=0,n=0;for(let y=20;y<780;y+=7)for(let x=20;x<580;x+=7){if(Math.abs(y-568)<8)continue;let m=0;for(let j=0;j<4;j++)for(let i=0;i<4;i++)m+=fine[(4*y+j)*LEFT+4*x+i]/16;off+=Math.abs(m-4000-.1*raw[y*600+x]);n++}
 assert.ok(off/n<6,'mean difference '+off/n)
 for(const [i,j] of [[0,0],[4,6],[9,12]]){
  const make=tileOf(fine,i,j),coarse=make(14),close=make(1)
  for(const t of [coarse,close]){
   let area=0;for(let k=0;k<t.own;k+=3){const [a,b,c]=[0,1,2].map(q=>3*t.faces[k+q]),p=t.points;area+=((p[b+2]-p[a+2])*(p[c]-p[a])-(p[c+2]-p[a+2])*(p[b]-p[a]))/2}
   const w=Math.min(LEFT-1,(i+1)*SIDE)-i*SIDE,h=Math.min(DOWN-1,(j+1)*SIDE)-j*SIDE;assert.ok(Math.abs(area-w*h*CELL*CELL)<w*h*.02,[i,j,area,w*h*CELL*CELL].join())
   assert.ok(t.points.every(Number.isFinite)&&Math.max(...t.faces)<t.points.length/3)
  }
  assert.ok(close.own>coarse.own)
 }
})
test('leg solution reaches the requested ankle point',()=>{
 for(const z of [-.16,0,.16]){
 const [a,b]=legIK(.63,z)
 const hip=Math.atan2(.045,.37)-a,knee=-Math.atan2(.045,.38)-b
 const l1=Math.hypot(.37,.045),l2=Math.hypot(.38,.045)
 assert.ok(Math.abs(l1*Math.sin(hip)+l2*Math.sin(knee)-z)<1e-5)
 assert.ok(Math.abs(l1*Math.cos(hip)+l2*Math.cos(knee)-.63)<1e-5)
 }
})
test('rig clones animate independently and keep stance feet on flat ground',async()=>{
 const file=fs.readFileSync('assets/field.glb')
 const {scene}=await new GLTFLoader().parseAsync(file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength),'')
 const rig=scene.getObjectByName('ClimberRig')
 const [one,two]=[1,2].map(()=>climber(rig,new MeshLambertMaterial()))
 const body=one.getObjectByName('Partner')
 assert.equal(body.skeleton.bones.length,15)
 const weights=body.geometry.attributes.skinWeight
 for(let i=0;i<weights.count;i++)assert.equal(weights.getX(i),1)
 const other=two.getObjectByName('ShinL')
 const before=other.quaternion.clone()
 for(let i=0;i<36;i++){
 one.userData.pose(i/36,0,()=>0,()=>0,0,.3,i/36)
 one.updateMatrixWorld()
 const feet=['BootL','BootR'].map(n=>one.getObjectByName(n).getWorldPosition(new Vector3()).y)
 assert.ok(Math.abs(Math.min(...feet)-.16)<.003)
 }
 assert.ok(other.quaternion.equals(before))
})
