function assert(condition){if(!condition)throw new Error('Pose check failed')}
assert.equal=(x,y)=>assert(x===y)
import * as T from './lib/three.module.js'
import {createResident,createTraveler} from './src/people.js'

// Check a full stroke with the same heave, gunwale roll, offset and
// character scale as the live canal shot. Measure the two grips in
// shaft-local space and the shoulder-to-wrist spans in world space.
export function checkPoses(){
const lin=createResident(2),boat=new T.Group(),oar=new T.Group()
const girl=createTraveler(),points=[],v=()=>new T.Vector3()
boat.add(oar)
function world(node){return node.getWorldPosition(v())}
const hips=lin.root.getObjectByName('重心'),chest=lin.root.getObjectByName('上身')
const head=lin.root.getObjectByName('头部')
let minTurn=Infinity,maxTurn=-Infinity,drift=0
for(let i=0;i<180;i++){
 const t=i*Math.PI*2/2.25/180,y=.035*Math.sin(2*t)
 boat.position.y=y-.025
 boat.rotation.z=.018*Math.sin(t*1.64)
 lin.root.position.set(-.47,.156+y,.4)
 lin.root.rotation.y=Math.PI/2
 lin.update(t,0,true)
 lin.root.userData.row(t,oar)
 if(!i)lin.root.traverse(node=>{if(node.name==='手腕')points.push(node)})
 assert.equal(points.length,2)
 const hands=points.map(world)
 assert(Math.abs(hands[0].distanceTo(hands[1])-.323)<.0001)
 for(const [j,w] of points.entries()){
  assert(hands[j].distanceTo(world(w.parent.parent.parent))<=.487)
  const local=oar.worldToLocal(hands[j])
  drift=Math.max(drift,Math.hypot(local.x,local.z))
  assert(local.y>=1.21&&local.y<=1.55)
 }
 // The gaze stays on the same side as the hips as the torso winds up.
 assert(world(head).y>world(chest).y)
 assert(head.getWorldDirection(v()).dot(hips.getWorldDirection(v()))>.85)
 minTurn=Math.min(minTurn,chest.rotation.y)
 maxTurn=Math.max(maxTurn,chest.rotation.y)
 girl.update(t)
 girl.root.userData.recoil(t)
 const ankles=[]
 girl.root.traverse(a=>{if(a.name==='踝')ankles.push(world(a))})
 assert.equal(ankles.length,2)
 assert(Math.abs(ankles[0].y-ankles[1].y)<.015)
 assert(Math.abs(ankles[0].z-ankles[1].z)>.12)
}
assert(drift<1e-5)
assert(maxTurn-minTurn>.24)
return {samples:180,drift,range:maxTurn-minTurn}
}
