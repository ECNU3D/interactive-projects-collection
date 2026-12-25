import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {AnimationMixer,Vector3} from 'three'
import fs from 'node:fs'
const cycles=[],arms=[]
for(const name of ['35_01-walk','111_27-walking-up-stairs']){
 const b=fs.readFileSync('.cache/survey/'+name+'_skeleton.glb')
 const {scene,animations:[clip]}=await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')
 const mixer=new AnimationMixer(scene)
 mixer.clipAction(clip).play()
 const frames=[]
 for(let i=0;i<clip.duration*60;i++){
 mixer.setTime(i/60)
 const p=n=>scene.getObjectByName(n).getWorldPosition(new Vector3())
 frames.push(Object.fromEntries(['root','thorax','lfemur','rfemur','lfoot','rfoot','lhumerus','rhumerus','lradius','rradius','lwrist','rwrist','lhand','rhand','head'].map(n=>[n,p(n)])))
 }
 const v=frames.at(-1).root.clone().sub(frames[0].root);v.y=0;v.normalize()
 console.log(name,frames.length,v.toArray())
 if(process.argv.includes('--inspect'))for(let i=0;i<frames.length;i+=10){
 const f=frames[i]
 console.log(i,...[f.root.y,f.lfoot.y,f.rfoot.y,f.lfoot.clone().sub(f.root).dot(v),f.rfoot.clone().sub(f.root).dot(v)].map(x=>x.toFixed(2)))
 }
 // Heel-strike to heel-strike, resampled at equal fractions of the cycle.
 const stair=name.startsWith('111'),start=stair?187:70,end=stair?291:139
 const direction=frames[end].root.clone().sub(frames[start].root);direction.y=0;direction.normalize()
 const lateral=new Vector3(direction.z,0,-direction.x)
 const rows=[]
 for(let i=0;i<=48;i++){
 const u=i/48,f=frames[Math.round(start+(end-start)*u)]
 const travel=(p)=>p.clone().sub(f.root)
 const twist=f.lhumerus.clone().sub(f.rhumerus)
 const arm=s=>f[s+'radius'].clone().sub(f[s+'humerus']).dot(direction)
 const left=f.lfoot,right=f.rfoot
 const row=[f.root.y-u*(frames[end].root.y-frames[start].root.y),travel(f.thorax).dot(lateral),twist.dot(direction),arm('l'),arm('r'),travel(left).dot(direction),travel(right).dot(direction),left.y,right.y]
 for(const s of ['r','l']){
   const hand=f[s+'hand'].clone().sub(f.thorax)
   const elbow=f[s+'radius'].clone().sub(f.thorax)
   const forearm=f[s+'wrist'].clone().sub(f[s+'radius']).normalize()
   row.push(hand.dot(direction),hand.dot(lateral),hand.y,elbow.dot(lateral),elbow.y,elbow.dot(direction),forearm.y)
 }
 rows.push(row)
 }
 const means=rows[0].map((_,i)=>rows.reduce((s,r)=>s+r[i],0)/rows.length)
 const samples=rows.slice(0,48).map((row,j)=>row.map((value,i)=>{
 const t=j/48
 if(i===7||i===8){
 const s=i===7?Math.max(0,t-.5):Math.min(.5,t)
 return +Math.max(0,value-rows[0][i]-(rows[48][i]-rows[0][i])*s*2).toFixed(4)
 }
 return +(value-means[i]-(t-.5)*(rows[48][i]-rows[0][i])).toFixed(4)
 }))
 cycles.push(samples.map(row=>row.slice(0,9)))
 // Map each recorded arm to its own most forward hand position, then
 // low-pass across the loop boundary. Preserve the measured asymmetry.
 arms.push([9,16].map(col=>{
   const peak=samples.reduce((a,b,j)=>b[col]>samples[a][col]?j:a,0)
   return samples.map((_,i)=>Array.from({length:7},(_,k)=>+
     ([1,4,6,4,1].reduce((v,w,j)=>v+w*samples[(peak+i+j+46)%48][col+k],0)/16).toFixed(5)))
 }))
}
fs.writeFileSync('assets/arms.json',JSON.stringify(arms))
fs.writeFileSync('assets/stride.json',JSON.stringify(cycles))
