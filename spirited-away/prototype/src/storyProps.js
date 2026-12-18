import * as T from '../lib/three.module.js'
import {PI,V,group,box,oval,cyl,obj,halo,shadow,line,rng,batch,plaque} from './art.js'
import {createParentsPigs} from './passage.js'
import {createFarewell} from './crowd.js'
import {createDragon} from './dragon.js'
import {cels} from './paint.js'
import {keepsakes} from './chapters.js'

// Movable story items live outside of the batched scenery. The comparison
// camera can therefore clear the current episode without dropping progress.
export function props(area,root){
 const base=group(root),items=[],glints=[],r=rng(164)
 const stage=(ids,x,y,z,fn)=>{
  const node=group(base,x,y,z);node.visible=false
  items.push({ids:ids.split(' '),node,fn});return node
 }
 const brass=0xc49351,iron=0x483a3c
 if(area==='town'){
  const family=createParentsPigs()
  const shop=stage('pigs flood breath sneak stairs',3.27,0,22.6,t=>family.update(t))
  shop.add(family.root);shop.rotation.y=-PI/2
  let crowd
  const cheering=stage('cheer bye',0,0,0,t=>{
   if(!crowd){
    crowd=createFarewell();cheering.add(crowd.root);cels(crowd.root)
   }
   crowd.update(t)
  })
  const marker=stage('stairs',-2.95,0,-23.12)
  box(marker,0x572e26,0,.736,0,.09,1.472,.09)
  plaque(marker,'釜場',0,1.32,.058,.783,.362,'#3f3330','#f9d782')
  halo(marker,0,1.29,.08,2.18,'#ff911e',.29)
 }
 if(area==='hall'){
  const polluted=stage('token water thorn pull',-4.45,0,3.1,t=>polluted.position.y=.015*Math.sin(t*2))
  const mud=group(polluted)
  cyl(mud,0x816436,0,.797,0,1.688,.066,1.63,36)
  for(let i=0;i<77;i++){
   const a=i*2.40,d=Math.sqrt(i/77)*1.26,f=.29+r()*.247
   oval(mud,[0x806342,0x6b5333,0x796236,0x705535][i%4],d*Math.sin(a),.881+(1.46-d)*.588,d*Math.cos(a),f,f*1.16,f)
  }
  for(let j=0;j<88;j++){
   const a=r()*PI*2,d=.78+r()*.62
   line(mud,j%2?0xa98a4a:0x61442b,[d*Math.sin(a),1.14+r()*.363,d*Math.cos(a)],[d*1.08*Math.sin(a),.875,d*1.08*Math.cos(a)],.025+r()*.076,.021)
  }
  const wheel=group(mud,1.185,1.48,.075)
  wheel.rotation.x=-.58;wheel.rotation.z=-.38
  obj(wheel,new T.TorusGeometry(.395,.038,8,36),iron)
  for(let i=0;i<9;i++)line(wheel,brass,[.39*Math.cos(i*PI/9),.39*Math.sin(i*PI/9),0],[-.39*Math.cos(i*PI/9),-.39*Math.sin(i*PI/9),0],.007)
  line(wheel,iron,[0,0,0],[.095,.64,0],.032)
  line(wheel,iron,[.095,.64,-.31],[.095,.64,.31],.035)
  batch(mud)
  const rope=stage('pull',0,0,0)
  line(rope,0xd5ad71,[-2.95,2.01,3],[-.75,1.12,.69],.029)
  line(rope,0xd5ad71,[-.75,1.12,.69],[1.12,.94,-4.7],.025)
  const valve=stage('water thorn pull',-2.482,0,-2.41)
  box(valve,0x602f28,0,.797,0,.174,1.63,.417)
  const tap=group(valve,.116,1.34,.02)
  tap.rotation.y=1.06;obj(tap,new T.TorusGeometry(.198,.028,7,24),brass)
  for(let i=0;i<4;i++)line(tap,brass,[0,0,0],[.198*Math.cos(i*PI/2),.198*Math.sin(i*PI/2),0],.017)
  batch(valve)
  const table=stage('banquet release',0,0,2.11)
  for(const sign of [-1,1]){
   const x=sign*1.45
   box(table,0x972f23,x,.727,0,.945,.113,2.77)
   for(let s of [-1,1])box(table,0x602a21,x,.339,s*1.17,.682,.681,.19)
   for(let k=0;k<5;k++){
    const z=(k-2)*.495
    cyl(table,k%2?0x4d6967:0xfaf3cd,x,.808,z,.229,.104,.138,20)
    for(let i=0;i<9;i++){
     const a=i*2.4
     oval(table,[0xe8cb83,0xfaf1d6,0xc35436,0x96a151,0xd6974a][k],x+.12*Math.sin(a),.897+r()*.128,z+.118*Math.cos(a),.081,.068,.086)
    }
   }
  }
  batch(table)
 }
 if(area==='boiler'){
  const coal=stage('coal',-3.42,0,2.31)
  for(let i=0;i<7;i++)obj(coal,new T.DodecahedronGeometry(.133+r()*.065),i%2?0x1b1c25:0x221e21,r()*.4-.2,.116+r()*.123,r()*.42-.21)
  for(const s of [-1,1]){
   oval(coal,0xfff5cd,s*.038,.116,.289,.032,.043,.023)
   oval(coal,0x191b20,s*.038,.121,.309,.012,.017,.007)
  }
  batch(coal)
  const pot=stage('furnace',4.45,0,-.174)
  cyl(pot,iron,0,.271,0,.338,.461,.286)
  for(let i=0;i<48;i++)oval(pot,[0xe091a4,0xa6c495,0xf6e080,0xfff2c9][i%4],r()*.388-.194,.498+r()*.09,r()*.329-.169,.043,.044,.042)
  batch(pot)
 }
 if(area==='marsh'||area==='boiler'){
  const ground=area==='boiler'
  let dragon
  const body=stage(ground?'heal ticket backHall':'sky',ground?-.153:1.86,.38,ground?1.54:1.45,t=>{
   if(!dragon){
    dragon=createDragon();body.add(dragon.root);cels(dragon.root)
    body.scale.setScalar(ground?.817:1)
    body.rotation.y=ground?1.33:1.055
   }
   dragon.update(t,ground?0:.24)
  })
  shadow(body,0,0,0,1.5,5.1)
 }
 if(area==='hall'||area==='office'){
  const birds=[]
  const flock=stage('paper baby drop',area==='hall'?4.83:1.64,2.18,area==='hall'?-7.17:-.081,t=>{
   birds.forEach((b,i)=>{
    b.position.set(Math.cos(i+t*.82)*1.18,Math.sin(1.14*t+i)*.57,Math.sin(i+t*.82)*1.03)
    b.rotation.set(.79*Math.cos(i+t),i+.74*t,.9*Math.sin(i+t*2))
   })
  })
  for(let i=0;i<11;i++){
   const b=group(flock);birds.push(b)
   box(b,0xfff9dc,0,0,0,.064,.168,.01)
   oval(b,0xfff8e5,0,.118,0,.037,.04,.012)
   box(b,0xfffdf1,0,.046,0,.223,.039,.01)
   for(let s of [-1,1])box(b,0xe6efea,.043*s,-.098,0,.036,.103,.01).rotation.z=s*.43
   batch(b,false)
  }
 }
 for(const [i,[zone,x,z]] of keepsakes.entries()){
  if(zone!==area&&!(zone==='market'&&area==='town'))continue
  const m=group(base,x,.72,z)
  obj(m,new T.OctahedronGeometry(.115),new T.MeshBasicMaterial({color:0xfffdda}))
  halo(m,0,0,0,1.173,'#ffe4a6',.9)
  glints.push({i,m})
 }
 return {
  show(id,t){
   for(const {node,ids,fn} of items){
    node.visible=ids.includes(id)
    if(node.visible&&fn)fn(t)
   }
   if(root.userData.lowerBath)root.userData.lowerBath.visible=!['token','water','thorn','pull'].includes(id)
   for(const {m} of glints){m.position.y=.73+.087*Math.sin(t*1.96);m.rotation.y=t*1.36}
  },
  notes(found,locked){for(const {i,m} of glints)m.visible=!locked&&!found.includes(i)}
 }
}
