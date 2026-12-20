import * as T from 'three'
// 野外头目：每层一只巨魔兵，平时在巢穴里睡觉。
// 巢穴是一圈立石、散落的兽骨和中间的草窝。打倒头目后草窝旁出现头目宝箱，
// 打开后生命上限加 5，并得到饭团、火椒和力菇。
// data.chiefs[level]：1 表示已打倒，2 表示宝箱已打开。头目只打一次，不会重生。
// 头目的战斗逻辑和其他敌人一样写在 main.js（kind 为 chief）。
const PI=Math.PI,TAU=PI*2
const dist=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z)
function prng(seed){return()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
export const CHIEF_NAMES=['','岩原巨魔兵','碧林巨魔兵','砂海巨魔兵','冰原巨魔兵','钢城巨魔兵','南海巨魔兵','虹都巨魔兵']
export function chiefOpened(data){return Object.values(data.chiefs||{}).filter(v=>v===2).length}
export function chiefLair(scene,o){
 const {world,level,data,avoid=[],chief,announce,sound,effects,save,bag,player}=o
 const land=world.land,ground=world.ground,rnd=prng(5521+level*977)
 const chiefs=data.chiefs??={}
 // 找一块平坦的空地：离村镇和道路远，离其他机关也远
 function ok(x,z){
  const r=Math.hypot(x,z);if(r<180||r>520)return false
  const y=ground(x,z);if(y<.5)return false
  if(land&&(land.road(x,z).d<14||land.townNear(x,z)[0]<110))return false
  for(const q of avoid)if(dist(q,{x,z})<45)return false
  for(const ob of world.obstacles)if(Math.abs(ob.x-x)<14&&Math.abs(ob.z-z)<14&&dist(ob,{x,z})<(ob.r||1)+9)return false
  let s=0;for(let a=0;a<6;a++){s=Math.max(s,Math.abs(ground(x+Math.sin(a)*8,z+Math.cos(a)*8)-y))}
  return s<2.2
 }
 let spot=null,best=1e9
 for(let i=0;i<500;i++){
  const a=rnd()*TAU,r=200+rnd()*300,x=Math.sin(a)*r,z=Math.cos(a)*r
  if(!ok(x,z))continue
  let s=0;for(let k=0;k<6;k++)s+=Math.abs(ground(x+Math.sin(k)*8,z+Math.cos(k)*8)-ground(x,z))
  if(s<best){best=s;spot={x,z}}
  if(best<1.5&&i>120)break
 }
 if(!spot)for(let i=0;i<2000&&!spot;i++){const a=rnd()*TAU,r=150+rnd()*400,x=Math.sin(a)*r,z=Math.cos(a)*r;const y=ground(x,z);if(y>.5&&(!land||land.townNear(x,z)[0]>70&&land.road(x,z).d>8))spot={x,z}}
 spot??={x:260,z:260}
 const pos=new T.Vector3(spot.x,ground(spot.x,spot.z),spot.z)
 const root=new T.Group();scene.add(root)
 const stoneM=new T.MeshStandardMaterial({color:level===4?0xa8b4c6:level===3?0xc0a078:0x9a9286,flatShading:true,roughness:1})
 const boneM=new T.MeshStandardMaterial({color:0xe8e0cc,flatShading:true,roughness:.8})
 const hayM=new T.MeshStandardMaterial({color:0xc8a050,flatShading:true,roughness:1})
 const geos=[]
 const g=(geo)=>{geos.push(geo);return geo}
 // 立石圈：九块，朝外倾斜，留出两个缺口
 const slab=g(new T.DodecahedronGeometry(1,0))
 for(let k=0;k<11;k++){
  if(k===3||k===8)continue
  const a=k*TAU/11+rnd()*.15,r=11+rnd()*1.2,x=pos.x+Math.sin(a)*r,z=pos.z+Math.cos(a)*r,y=ground(x,z)
  const h=.8+rnd()*.5,m=new T.Mesh(slab,stoneM);m.scale.set(1.1,1.9*h,.8);m.position.set(x,y+1.4*h,z);m.rotation.set(0,a,.15*(rnd()-.5));m.rotateX(.16)
  m.castShadow=true;root.add(m);world.obstacles.push({x,z,r:1,y,h:3.4*h})
 }
 // 兽骨：弯曲的肋骨插在地上，几根散落
 const rib=g(new T.TorusGeometry(1.5,.13,5,10,PI*.8))
 for(let k=0;k<7;k++){
  const a=rnd()*TAU,r=4+rnd()*5,x=pos.x+Math.sin(a)*r,z=pos.z+Math.cos(a)*r
  const m=new T.Mesh(rib,boneM);m.position.set(x,ground(x,z)-.2,z);m.rotation.set(0,rnd()*TAU,PI/2+.2*(rnd()-.5));root.add(m)
 }
 const skull=new T.Mesh(g(new T.DodecahedronGeometry(.9,0)),boneM);skull.scale.set(1.3,.9,1);const sa=rnd()*TAU;skull.position.set(pos.x+Math.sin(sa)*6.5,ground(pos.x+Math.sin(sa)*6.5,pos.z+Math.cos(sa)*6.5)+.5,pos.z+Math.cos(sa)*6.5);root.add(skull)
 // 草窝
 const hay=g(new T.ConeGeometry(.5,1.2,5))
 for(let k=0;k<22;k++){const a=k*2.4,r=2.4+rnd()*1.4,m=new T.Mesh(hay,hayM);m.position.set(pos.x+Math.sin(a)*r,pos.y+.3,pos.z+Math.cos(a)*r);m.rotation.set(Math.cos(a)*.9,0,-Math.sin(a)*.9);root.add(m)}
 // 头目宝箱
 const chestM=new T.MeshStandardMaterial({color:0x5a3020,flatShading:true}),goldM=new T.MeshStandardMaterial({color:0xffc84a,emissive:0x604010,metalness:.5,roughness:.4,flatShading:true})
 const chest=new T.Group(),cx=pos.x+3.5,cz=pos.z;chest.position.set(cx,ground(cx,cz),cz)
 const box=new T.Mesh(g(new T.BoxGeometry(1.5,.9,1)),chestM);box.position.y=.45;chest.add(box)
 const lid=new T.Mesh(g(new T.CylinderGeometry(.5,.5,1.5,8,1,false,0,PI)),chestM);lid.rotation.z=PI/2;lid.position.y=.9;chest.add(lid)
 for(const sx of [-.55,.55]){const b=new T.Mesh(g(new T.BoxGeometry(.12,.95,1.04)),goldM);b.position.set(sx,.47,0);chest.add(b)}
 const lock=new T.Mesh(g(new T.OctahedronGeometry(.16,0)),goldM);lock.position.set(0,.7,.53);chest.add(lock)
 chest.visible=chiefs[level]===1;root.add(chest)
 const chestPos=chest.position
 let t=0,told=false
 function update(dt){
  t+=dt
  const f=chief?.()
  if(f&&f.hp<=0&&!chiefs[level]){
   chiefs[level]=1;save();chest.visible=true;sound.sfx('treasure')
   effects.burst(chestPos.clone().add(new T.Vector3(0,1,0)),0xffd76a,30,2)
   announce('打倒了'+CHIEF_NAMES[level],'巢穴里出现了头目宝箱',2.8)
  }
  if(chest.visible){lock.rotation.y=t*2;if(Math.floor(t*3)!==Math.floor((t-dt)*3))effects.burst(chestPos.clone().add(new T.Vector3(0,1.2,0)),0xffe9a0,2,.6)}
 }
 function near(add){
  if(chiefs[level]!==1)return
  add(chestPos,'打开头目宝箱',()=>{
   chiefs[level]=2;chest.visible=false;bag.meal+=3;bag.pepper=(bag.pepper||0)+2;bag.shroom=(bag.shroom||0)+2
   player.cap+=5;player.hp=player.cap;save();sound.sfx('treasure')
   effects.burst(chestPos.clone().add(new T.Vector3(0,1,0)),0xffd76a,36,2.2)
   announce('头目宝箱','生命上限 +5　·　饭团 +3　火椒 +2　力菇 +2',3)
  },2.6)
 }
 function dispose(){root.removeFromParent();for(const x of geos)x.dispose();for(const m of [stoneM,boneM,hayM,chestM,goldM])m.dispose()}
 return {pos,chestPos,update,near,dispose,get state(){return chiefs[level]||0}}
}
