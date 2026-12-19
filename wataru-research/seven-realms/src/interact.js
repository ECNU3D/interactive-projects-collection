import * as T from 'three'
import {scorch,SCORCH_SPAN,CUT_N} from './scorch.js'
// 环境互动：
// 割草：出剑扫过的草会被砍掉，约九十秒后长回来，偶尔掉出野果或药草。
// 剑风：出剑扬起的风把附近的草吹倒。
// 树：砍树干会落叶，第一次砍有机会掉野果。
// 木箱、木桶、陶罐：砍碎、被巨石撞碎、被火烧掉，里面有补给。
// 掉落物会弹跳落地，走近自动拾取。
// 沙地和雪地留下脚印，走进水里溅起水花。
const PI=Math.PI,TAU=PI*2
const dist=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z)
const clamp=(n,l=0,h=1)=>Math.max(l,Math.min(h,n))
const CELL=SCORCH_SPAN/CUT_N,HALF=SCORCH_SPAN/2
function prng(seed){return()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
export function createInteract(scene,o){
 const {world,level,P,player,sound,say,effects,fire,near:nearObstacles}=o
 const land=world.land,ground=world.ground
 const root=new T.Group();scene.add(root)
 // ---------- 割草 ----------
 const cut=new Uint8Array(CUT_N*CUT_N),cutTex=new T.DataTexture(cut,CUT_N,CUT_N,T.RedFormat)
 cutTex.magFilter=cutTex.minFilter=T.NearestFilter;cutTex.needsUpdate=true;scorch.cut.value=cutTex
 const regrow=[];let cutDirty=false,clock=0,cutCount=0
 const grassy=(x,z)=>{const r=Math.hypot(x,z);if(r<21||r>617)return false;if(ground(x,z)<-.3)return false;return !land||(land.road(x,z).d>.3&&land.townNear(x,z)[0]>51)}
 function cutAt(x,z,rad){
  let fresh=0
  const i0=Math.floor((x-rad+HALF)/CELL),i1=Math.floor((x+rad+HALF)/CELL),j0=Math.floor((z-rad+HALF)/CELL),j1=Math.floor((z+rad+HALF)/CELL)
  for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){
   if(i<0||j<0||i>=CUT_N||j>=CUT_N)continue
   const cx=(i+.5)*CELL-HALF,cz=(j+.5)*CELL-HALF
   if(Math.hypot(cx-x,cz-z)>rad+CELL*.5)continue
   const k=j*CUT_N+i;if(cut[k]||!grassy(cx,cz))continue
   cut[k]=255;regrow.push([k,clock+80+Math.random()*30]);fresh++;cutDirty=true
   effects.burst(new T.Vector3(cx,ground(cx,cz)+.3,cz),level===4?0xdff4ff:0x8fd45a,3,.6)
   if(Math.random()<.035)drop(cx,ground(cx,cz)+.4,cz,Math.random()<.6?'fruit':'herb')
  }
  cutCount+=fresh;return fresh
 }
 // ---------- 掉落物 ----------
 const items=[]
 const itemGeo={fruit:new T.SphereGeometry(.17,8,6),herb:new T.ConeGeometry(.12,.34,5),meal:new T.CylinderGeometry(.18,.2,.16,6)}
 const itemMat={fruit:new T.MeshStandardMaterial({color:0xff6a4a,emissive:0x401008,flatShading:true}),herb:new T.MeshStandardMaterial({color:0x6fdc6a,emissive:0x0c3010,flatShading:true}),meal:new T.MeshStandardMaterial({color:0xfff2d8,flatShading:true})}
 const NAME={fruit:'野果',herb:'药草',meal:'饭团'}
 function drop(x,y,z,kind){
  const m=new T.Mesh(itemGeo[kind],itemMat[kind]);m.position.set(x,y,z);root.add(m)
  const a=Math.random()*TAU,s=.8+Math.random()*1.4
  items.push({m,kind,vx:Math.sin(a)*s,vz:Math.cos(a)*s,vy:3+Math.random()*2,age:0,rest:false})
 }
 // ---------- 树 ----------
 const shaken=new Set()
 function shake(tr){
  const h=ground(tr.x,tr.z)+(tr.h||5)*.75
  for(let i=0;i<3;i++)effects.burst(new T.Vector3(tr.x+(Math.random()-.5)*2,h+Math.random(),tr.z+(Math.random()-.5)*2),[0,0x7fc94e,0x6fbd58,0xf0a050,0xdff4ff,0x8a9a6a,0x6abd6a,0xe07aa0][level],8,1.4)
  sound.sfx('rustle')
  if(!shaken.has(tr)){shaken.add(tr);if(Math.random()<.45){const n=1+Math.floor(Math.random()*2);for(let i=0;i<n;i++)drop(tr.x+(Math.random()-.5)*1.5,h,tr.z+(Math.random()-.5)*1.5,'fruit');say('树上掉下了野果',1.2)}}
 }
 // ---------- 木箱、木桶、陶罐 ----------
 const rnd=prng(3301+level*733),props=[]
 const woodM=new T.MeshStandardMaterial({color:0x9a6a3c,flatShading:true}),bandM=new T.MeshStandardMaterial({color:0x5a4a3a,flatShading:true}),potM=new T.MeshStandardMaterial({color:[0,0xc8784a,0xd08a50,0xc89a62,0x9ab8d0,0x9a8a9a,0x5fa8a0,0xc07a8a][level],flatShading:true})
 const crateGeo=new T.BoxGeometry(.9,.9,.9),barrelGeo=new T.CylinderGeometry(.42,.42,1,10),hoopGeo=new T.TorusGeometry(.43,.04,4,14),potGeo=new T.SphereGeometry(.42,9,7)
 function place(x,z,kind){
  const y=ground(x,z);if(y<-.2)return
  for(const ob of nearObstacles({x,z}))if(dist(ob,{x,z})<(ob.r||1)+1)return
  for(const q of props)if(dist(q.pos,{x,z})<1.4)return
  const g=new T.Group();g.position.set(x,y,z);g.rotation.y=rnd()*TAU;root.add(g)
  if(kind==='crate'){const b=new T.Mesh(crateGeo,woodM);b.position.y=.45;g.add(b);const t=new T.Mesh(new T.BoxGeometry(.94,.1,.94),bandM);t.position.y=.85;g.add(t)}
  else if(kind==='barrel'){const b=new T.Mesh(barrelGeo,woodM);b.position.y=.5;g.add(b);for(const hy of [.2,.8]){const h=new T.Mesh(hoopGeo,bandM);h.rotation.x=PI/2;h.position.y=hy;g.add(h)}}
  else{const b=new T.Mesh(potGeo,potM);b.scale.y=1.15;b.position.y=.45;g.add(b);const n=new T.Mesh(new T.CylinderGeometry(.18,.24,.2,8),potM);n.position.y=.95;g.add(n)}
  props.push({g,pos:g.position,kind,r:kind==='pot'?.45:.55,burn:0,broken:false})
 }
 for(const b of o.camps||[])for(let i=0;i<4;i++){const a=i*TAU/4+rnd(),r=5.5+rnd()*2;place(b.x+Math.cos(a)*r,b.z+Math.sin(a)*r,['crate','barrel','pot','crate'][i])}
 for(const rd of world.roads||[]){
  for(let k=0;k<3;k++){
   const [x,z]=rd.line[Math.floor(rnd()*rd.line.length)],a=rnd()*TAU,off=(rd.width||4)/2+2.2
   const px=x+Math.cos(a)*off,pz=z+Math.sin(a)*off
   if(land&&(land.townNear(px,pz)[0]<62||land.road(px,pz).d<1.6))continue
   if(Math.hypot(px,pz)<40)continue
   place(px,pz,['pot','crate','barrel'][k%3])
  }
 }
 function smash(q,how='hit'){
  if(q.broken)return;q.broken=true;q.g.visible=false
  const at=q.pos.clone().add(new T.Vector3(0,.5,0))
  effects.burst(at,q.kind==='pot'?potM.color.getHex():0xb88a5a,18,1.2);sound.sfx(q.kind==='pot'?'pot':'smash')
  const r=Math.random()
  if(how!=='fire'||r<.5){if(r<.45)drop(at.x,at.y,at.z,'fruit');else if(r<.75)drop(at.x,at.y,at.z,'herb');else if(r<.85)drop(at.x,at.y,at.z,'meal')}
 }
 // ---------- 脚印与水花 ----------
 const printTex=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');g.fillStyle='#000';g.beginPath();g.ellipse(32,24,13,18,0,0,TAU);g.fill();g.beginPath();g.ellipse(32,50,10,10,0,0,TAU);g.fill();return new T.CanvasTexture(c)})()
 const printMat=new T.MeshBasicMaterial({map:printTex,transparent:true,depthWrite:false,color:level===4?0x7a90b0:0x8a5a30,opacity:.45})
 const printGeo=new T.PlaneGeometry(.26,.38);printGeo.rotateX(-PI/2)
 const prints=[];let stride=0,side=1,splashT=0
 const soft=level===3||level===4
 function footprints(dt){
  if(!soft||player.jump>.05||player.glide||!player.body?.root.visible)return
  const p=P()
  if(player.motion!=='run'&&player.motion!=='climb')return
  stride+=dt*(player.noise===2?7.8:5.3)
  if(stride<.85)return;stride=0;side=-side
  if(land&&land.road(p.x,p.z).d<.2)return
  const a=player.face,m=new T.Mesh(printGeo,printMat.clone())
  m.position.set(p.x+Math.cos(a)*.13*side,ground(p.x,p.z)+.03,p.z-Math.sin(a)*.13*side);m.rotation.y=a;m.renderOrder=3;root.add(m)
  prints.push({m,age:0});if(prints.length>70){const q=prints.shift();q.m.removeFromParent();q.m.material.dispose()}
 }
 // ---------- 每帧 ----------
 let gust=0
 function update(dt){
  clock+=dt
  if(gust>0){gust=Math.max(0,gust-dt*2.2);scorch.gust.value.w=gust}
  while(regrow.length&&regrow[0][1]<clock){cut[regrow.shift()[0]]=0;cutDirty=true}
  if(cutDirty){cutTex.needsUpdate=true;cutDirty=false}
  const p=P()
  for(let i=items.length-1;i>=0;i--){
   const it=items[i];it.age+=dt
   if(!it.rest){
    it.vy-=dt*14;it.m.position.x+=it.vx*dt;it.m.position.z+=it.vz*dt;it.m.position.y+=it.vy*dt
    const gy=ground(it.m.position.x,it.m.position.z)+.17
    if(it.m.position.y<gy){it.m.position.y=gy;if(Math.abs(it.vy)>1.5){it.vy*=-.4;it.vx*=.6;it.vz*=.6}else{it.rest=true}}
   }else it.m.rotation.y+=dt*1.5
   if(it.age>.4&&dist(it.m.position,p)<1.25&&Math.abs(it.m.position.y-p.y)<2){
    o.bag()[it.kind]=(o.bag()[it.kind]||0)+1;sound.sfx('pickup');effects.number(it.m.position.clone().add(new T.Vector3(0,.6,0)),'+1 '+NAME[it.kind],'#d8ffb0')
    it.m.removeFromParent();items.splice(i,1);o.save?.();continue
   }
   if(it.age>150){it.m.removeFromParent();items.splice(i,1)}
  }
  for(const q of props){
   if(q.broken)continue
   if(q.burn>0){q.burn+=dt;if(q.burn>2.4)smash(q,'fire');continue}
   if(q.kind!=='pot'&&fire?.burningAt?.(q.pos.x,q.pos.z,1.3)){q.burn=.01;sound.sfx('ignite')}
   for(const b of o.boulders?.()||[])if(b.speed>2.5&&dist(b.pos,q.pos)<b.r+q.r){smash(q);break}
  }
  for(let i=prints.length-1;i>=0;i--){const q=prints[i];q.age+=dt;q.m.material.opacity=.45*(1-clamp((q.age-10)/6));if(q.age>16){q.m.removeFromParent();q.m.material.dispose();prints.splice(i,1)}}
  footprints(dt)
  // 水花
  splashT-=dt
  if(ground(p.x,p.z)<-.2&&player.jump<.1&&player.motion==='run'&&splashT<=0){
   splashT=.28;const at=new T.Vector3(p.x,-.4,p.z);effects.wave(at,0xcff4ff,.9,.35,.02);effects.burst(at.clone().add(new T.Vector3(0,.15,0)),0xe8faff,6,.7);sound.sfx('splash')
  }
 }
 // 出剑：割草、扬风、摇树、打碎箱罐；燃剑会点燃箱子
 function strike(pos,face,reach){
  const r=Math.min(reach,3.2),front=new T.Vector3(pos.x+Math.sin(face)*r*.6,pos.y,pos.z+Math.cos(face)*r*.6)
  let n=0
  for(let a=-1;a<=1;a+=.5)for(const d of [.9,1.7,2.5])if(d<=r)n+=cutAt(pos.x+Math.sin(face+a*.8)*d,pos.z+Math.cos(face+a*.8)*d,.55)
  if(n)sound.sfx('cut')
  gust=1;scorch.gust.value.set(front.x,pos.y,front.z,1)
  for(const ob of nearObstacles(front))if(ob.tree&&dist(ob,front)<ob.r+1.6&&Math.abs((ob.y||0)-pos.y)<3)shake(ob)
  for(const q of props)if(!q.broken&&dist(q.pos,front)<q.r+1.3&&Math.abs(q.pos.y-pos.y)<2){if(player.flame>0&&q.kind!=='pot'){q.burn=.01;sound.sfx('ignite')}else smash(q)}
 }
 function confine(p){
  for(const q of props){if(q.broken)continue;const d=dist(p,q.pos),r=q.r+.45;if(d<r&&d>1e-4&&p.y<q.pos.y+1){p.x=q.pos.x+(p.x-q.pos.x)*r/d;p.z=q.pos.z+(p.z-q.pos.z)*r/d}}
 }
 function draw(){for(const q of props)if(q.burn>0&&!q.broken){q.g.rotation.z=.05*Math.sin(clock*30);effects.burst(q.pos.clone().add(new T.Vector3(0,1,0)),0xffa040,1,.6)}}
 function dispose(){
  root.removeFromParent();cutTex.dispose()
  const blank=new T.DataTexture(new Uint8Array([0]),1,1,T.RedFormat);blank.needsUpdate=true;scorch.cut.value=blank
  for(const g of [...Object.values(itemGeo),crateGeo,barrelGeo,hoopGeo,potGeo,printGeo])g.dispose()
  for(const m of [...Object.values(itemMat),woodM,bandM,potM,printMat])m.dispose();printTex.dispose()
  for(const q of prints)q.m.material.dispose()
 }
 return {update(dt){update(dt);draw()},strike,confine,dispose,props,items,shaken,get cutCount(){return cutCount},cutAt,drop,hide(v){root.visible=!v}}
}
