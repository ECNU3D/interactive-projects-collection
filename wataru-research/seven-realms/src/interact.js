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
 const itemGeo={fruit:new T.SphereGeometry(.17,8,6),herb:new T.ConeGeometry(.12,.34,5),meal:new T.CylinderGeometry(.18,.2,.16,6),pepper:new T.CapsuleGeometry(.07,.26,3,6),shroom:new T.SphereGeometry(.2,8,5,0,TAU,0,PI/2)}
 const itemMat={fruit:new T.MeshStandardMaterial({color:0xff6a4a,emissive:0x401008,flatShading:true}),herb:new T.MeshStandardMaterial({color:0x6fdc6a,emissive:0x0c3010,flatShading:true}),meal:new T.MeshStandardMaterial({color:0xfff2d8,flatShading:true}),pepper:new T.MeshStandardMaterial({color:0xff3a1e,emissive:0x501008,flatShading:true}),shroom:new T.MeshStandardMaterial({color:0xd8453a,emissive:0x300808,flatShading:true})}
 const NAME={fruit:'野果',herb:'药草',meal:'饭团',pepper:'火椒',shroom:'力菇'}
 function drop(x,y,z,kind){
  const m=new T.Mesh(itemGeo[kind],itemMat[kind]);m.position.set(x,y,z);root.add(m)
  const a=Math.random()*TAU,s=.8+Math.random()*1.4
  items.push({m,kind,vx:Math.sin(a)*s,vz:Math.cos(a)*s,vy:3+Math.random()*2,age:0,rest:false})
 }
 // 长在地上的火椒和力菇：不弹跳、不消失，走过去拾取。力菇下面加一根白色菌柄。
 const stemGeo=new T.CylinderGeometry(.06,.08,.16,6),stemMat=new T.MeshStandardMaterial({color:0xf4ead6,flatShading:true})
 function plant(x,z,kind){
  const y=ground(x,z),m=new T.Mesh(itemGeo[kind],itemMat[kind])
  if(kind==='shroom'){m.position.set(x,y+.16,z);const st=new T.Mesh(stemGeo,stemMat);st.position.y=-.08;m.add(st)}
  else{m.position.set(x,y+.12,z);m.rotation.z=1.2}
  root.add(m);items.push({m,kind,vx:0,vz:0,vy:0,age:1,rest:true,stay:true})
 }
 // ---------- 树 ----------
 const shaken=new Set()
 // 砍倒的树：倒下的动画，落地后剩一截树干，树干能被点燃
 const fallen=[],charM=new T.MeshStandardMaterial({color:0x2c2420,flatShading:true})
 const trunkM=new T.MeshStandardMaterial({color:0x7a5030,flatShading:true}),crownM=new T.MeshStandardMaterial({color:[0,0x5aa040,0x4aa060,0x6aa850,0x2f7a6a,0x5a6a80,0x4aa080,0xc0507a][level],flatShading:true})
 function fell(tr,face){
  tr.felled=true;world.chop(tr.x,tr.z);tr.r=.01;tr.h=0
  const fl=(o.data.felled??={})[level]??=[];fl.push([tr.x,tr.z,Date.now()]);while(fl.length>16)fl.shift();o.save?.()
  const k=tr.tree||1,y=ground(tr.x,tr.z),g=new T.Group();g.position.set(tr.x,y,tr.z);g.rotation.y=face;root.add(g)
  const pivot=new T.Group();g.add(pivot)
  const trunk=new T.Mesh(new T.CylinderGeometry(.22*k,.3*k,3.4*k,7),trunkM);trunk.position.y=1.7*k;pivot.add(trunk)
  const crown=new T.Mesh(new T.IcosahedronGeometry(1.9*k,0),crownM);crown.position.y=3.6*k;crown.scale.y=.85;pivot.add(crown)
  fallen.push({g,pivot,crown,trunk,k,t:0,tr,face,landed:false,burning:0,burnt:false})
  sound.sfx('creak')
 }
 function shake(tr){
  const h=ground(tr.x,tr.z)+(tr.h||5)*.75
  for(let i=0;i<3;i++)effects.burst(new T.Vector3(tr.x+(Math.random()-.5)*2,h+Math.random(),tr.z+(Math.random()-.5)*2),[0,0x7fc94e,0x6fbd58,0xf0a050,0xdff4ff,0x8a9a6a,0x6abd6a,0xe07aa0][level],8,1.4)
  sound.sfx('rustle')
  tr.hits=(tr.hits||0)+1
  if(tr.hits>=3&&!tr.felled&&!o.isMech?.()){fell(tr,player.face);say('树倒了',1)}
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
 // 每层十个火椒长在开阔草地上，十个力菇长在树根旁；重新进入这一层会重新长出来
 {const fr=prng(771+level*131);let n=0
  for(let t=0;t<400&&n<10;t++){const a=fr()*TAU,r=60+fr()*480,x=Math.sin(a)*r,z=Math.cos(a)*r
   if(ground(x,z)<.4||!grassy(x,z)||nearObstacles({x,z}).some(ob=>dist(ob,{x,z})<(ob.r||1)+1.5))continue
   plant(x,z,'pepper');n++}
  const trees=world.obstacles.filter(ob=>ob.tree&&!ob.felled&&Math.hypot(ob.x,ob.z)>50);n=0
  for(let t=0;t<200&&n<10&&trees.length;t++){const ob=trees[Math.floor(fr()*trees.length)],a=fr()*TAU,x=ob.x+Math.sin(a)*((ob.r||.8)+.7),z=ob.z+Math.cos(a)*((ob.r||.8)+.7)
   if(ground(x,z)<.3||items.some(it=>it.kind==='shroom'&&dist(it.m.position,{x,z})<20))continue
   plant(x,z,'shroom');n++}}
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
   }else if(!it.stay)it.m.rotation.y+=dt*1.5
   if(it.age>.4&&dist(it.m.position,p)<1.25&&Math.abs(it.m.position.y-p.y)<2){
    o.bag()[it.kind]=(o.bag()[it.kind]||0)+1;sound.sfx('pickup');effects.number(it.m.position.clone().add(new T.Vector3(0,.6,0)),'+1 '+NAME[it.kind],'#d8ffb0')
    it.m.removeFromParent();items.splice(i,1);o.save?.();continue
   }
   if(it.age>150&&!it.stay){it.m.removeFromParent();items.splice(i,1)}
  }
  for(const q of props){
   if(q.broken)continue
   if(q.burn>0){q.burn+=dt;if(q.burn>2.4)smash(q,'fire');continue}
   if(q.kind!=='pot'&&!q.sturdy&&fire?.burningAt?.(q.pos.x,q.pos.z,1.3)){q.burn=.01;sound.sfx('ignite')}
   if(!q.sturdy)for(const b of o.boulders?.()||[])if(b.speed>2.5&&dist(b.pos,q.pos)<b.r+q.r){smash(q);break}
  }
  for(const f of fallen){
   if(!f.landed){
    f.t+=dt;const u=Math.min(1,f.t/1.3),e=u*u*u
    f.pivot.rotation.x=e*PI/2*.97
    if(u>=1){f.landed=true;sound.sfx('thud');o.shake?.(.25)
     const tip=new T.Vector3(f.tr.x+Math.sin(f.face)*3.6*f.k,ground(f.tr.x,f.tr.z)+.5,f.tr.z+Math.cos(f.face)*3.6*f.k)
     for(let j=0;j<4;j++)effects.burst(tip.clone().add(new T.Vector3((Math.random()-.5)*2,Math.random(),(Math.random()-.5)*2)),crownM.color.getHex(),10,1.5)
     effects.wave(tip,0xd8c8a8,3,.4);f.crown.visible=false
     for(let j=0;j<1+Math.floor(Math.random()*2);j++)drop(tip.x,tip.y+.5,tip.z,'fruit')
     f.mid=new T.Vector3(f.tr.x+Math.sin(f.face)*1.7*f.k,ground(f.tr.x,f.tr.z),f.tr.z+Math.cos(f.face)*1.7*f.k)
     for(const foe of o.foes?.()||[])if(foe.hp>0&&!foe.dormant&&!foe.big&&dist(foe.pos,tip)<2.6){o.hit?.(foe,30,true);foe.stun=1.5}
    }
   }else if(!f.burnt){
    if(f.burning>0){f.burning-=dt;f.trunk.material=f.burning<20?charM:trunkM;if(f.burning<=0){f.burnt=true;f.g.visible=false}}
    else if(fire?.burningAt?.(f.mid.x,f.mid.z,2)){f.burning=45;fire.burnSpot(f.mid,45)}
   }
  }
  for(let i=prints.length-1;i>=0;i--){const q=prints[i];q.age+=dt;q.m.material.opacity=.45*(1-clamp((q.age-10)/6));if(q.age>16){q.m.removeFromParent();q.m.material.dispose();prints.splice(i,1)}}
  footprints(dt)
  // 水花
  splashT-=dt
  if(ground(p.x,p.z)<-.2&&player.jump<.1&&player.motion==='run'&&splashT<=0){
   splashT=.28;const at=new T.Vector3(p.x,-.4,p.z);effects.wave(at,0xcff4ff,.9,.35,.02);effects.burst(at.clone().add(new T.Vector3(0,.15,0)),0xe8faff,6,.7);sound.sfx('splash')
  }
 }
 // ---------- 举起和扔出 ----------
 // 陶罐、木箱、木桶可以顶在头上，再按 E 或 J 扔出去，砸中敌人造成伤害，落地就碎
 const KIND={pot:'陶罐',crate:'木箱',barrel:'木桶',stone:'石块'}
 let carry=null,toldThrow=false
 const flying=[]
 function lift(q){carry=q;q.lifted=true;q.onLift?.(q);sound.sfx('jump');if(!toldThrow){toldThrow=true;say('按 E 或 J 把它扔出去',1.8)}}
 function throwIt(){
  if(!carry)return;const q=carry;carry=null
  const a=player.face;flying.push({q,vx:Math.sin(a)*9.5,vz:Math.cos(a)*9.5,vy:4.2});sound.sfx('throw')
 }
 function placeAt(at){if(!carry)return;const q=carry;carry=null;q.lifted=false;q.pos.set(at.x,ground(at.x,at.z),at.z);q.g.rotation.x=0;sound.sfx('thud');effects.burst(q.pos.clone().add(new T.Vector3(0,.3,0)),0xb8a888,10,.9);q.onLand?.(q)}
 function dropCarry(){if(!carry)return;const q=carry;carry=null;q.lifted=false;const x=P().x+Math.sin(player.face)*1.2,z=P().z+Math.cos(player.face)*1.2;q.pos.set(x,ground(x,z),z);q.g.rotation.x=0;q.onLand?.(q)}
 function near(add){
  if(carry)return
  for(const q of props)if(!q.broken&&!q.lifted&&!(q.burn>0)&&dist(q.pos,P())<1.75&&Math.abs(q.pos.y-P().y)<1.5)add(q.pos,'举起'+KIND[q.kind],()=>lift(q),1.75)
 }
 function updateCarry(dt){
  if(carry){const p=P();carry.pos.set(p.x,p.y+(carry.kind==='stone'?1.84:1.86),p.z);carry.g.rotation.y=player.face}
  for(let i=flying.length-1;i>=0;i--){
   const f=flying[i],q=f.q
   f.vy-=dt*14;q.pos.x+=f.vx*dt;q.pos.z+=f.vz*dt;q.pos.y+=f.vy*dt;q.g.rotation.x+=dt*6
   let hitSomething=q.pos.y<=ground(q.pos.x,q.pos.z)+.25
   for(const foe of o.foes?.()||[])if(foe.hp>0&&!foe.dormant&&dist(foe.pos,q.pos)<1.3&&Math.abs(q.pos.y-foe.pos.y-1)<1.6){o.hit?.(foe,q.kind==='pot'?20:26,true);foe.stun=Math.max(foe.stun||0,1.2);hitSomething=true}
   for(const ob of nearObstacles(q.pos))if(!ob.halfW&&dist(ob,q.pos)<(ob.r||1)+.3&&q.pos.y<(ob.y||0)+(ob.h||3))hitSomething=true
   if(hitSomething){q.lifted=false;q.pos.y=Math.max(q.pos.y,ground(q.pos.x,q.pos.z));flying.splice(i,1)
    if(q.sturdy){q.pos.y=ground(q.pos.x,q.pos.z);q.g.rotation.x=0;sound.sfx('thud');effects.burst(q.pos.clone().add(new T.Vector3(0,.3,0)),0xb8a888,10,.9);q.onLand?.(q)}else smash(q)}
  }
 }
 // ---------- 飘落的树叶和花粉 ----------
 const MOTES=150,mpos=new Float32Array(MOTES*3),mcol=new Float32Array(MOTES*3),mv=[]
 const leafC=new T.Color([0,0x8fd45a,0x6fbd58,0xf0a050,0xdff4ff,0xb0c0d8,0x7fd0a0,0xf08ab0][level]),pollenC=new T.Color(level===4?0xe8f8ff:0xfff2b0)
 const mg=new T.BufferGeometry();mg.setAttribute('position',new T.BufferAttribute(mpos,3));mg.setAttribute('color',new T.BufferAttribute(mcol,3))
 const moteTex=(()=>{const c=document.createElement('canvas');c.width=c.height=32;const g=c.getContext('2d');g.fillStyle='#fff';g.beginPath();g.ellipse(16,16,6,13,.7,0,TAU);g.fill();return new T.CanvasTexture(c)})()
 const mm=new T.PointsMaterial({size:.24,map:moteTex,vertexColors:true,transparent:true,depthWrite:false,alphaTest:.1})
 const motes=new T.Points(mg,mm);motes.frustumCulled=false;root.add(motes)
 let treeCache=[],treeT=0
 function spawnMote(i){
  const p=P(),tr=treeCache.length&&Math.random()<.65?treeCache[Math.floor(Math.random()*treeCache.length)]:null
  let x,y,z,leaf=false
  if(tr){x=tr.x+(Math.random()-.5)*3;z=tr.z+(Math.random()-.5)*3;y=ground(tr.x,tr.z)+(tr.h||5)*(.55+Math.random()*.35);leaf=true}
  else{const a=Math.random()*TAU,r=4+Math.random()*26;x=p.x+Math.sin(a)*r;z=p.z+Math.cos(a)*r;y=ground(x,z)+.4+Math.random()*2.6}
  mpos.set([x,y,z],i*3);const c=leaf?leafC:pollenC;mcol.set([c.r,c.g,c.b],i*3)
  mv[i]={leaf,ph:Math.random()*TAU,life:leaf?6+Math.random()*5:5+Math.random()*6}
 }
 for(let i=0;i<MOTES;i++)spawnMote(i)
 function updateMotes(dt){
  const p=P();treeT-=dt
  if(treeT<=0){treeT=1.2;treeCache=world.obstacles.filter(ob=>ob.tree&&!ob.felled&&Math.abs(ob.x-p.x)<32&&Math.abs(ob.z-p.z)<32)}
  const night=o.night?.()
  mm.opacity=night?.35:.9
  for(let i=0;i<MOTES;i++){
   const m=mv[i];m.life-=dt;m.ph+=dt*(m.leaf?2.3:.9)
   let x=mpos[i*3],y=mpos[i*3+1],z=mpos[i*3+2]
   if(m.leaf){y-=dt*(.55+.25*Math.sin(m.ph));x+=dt*(.5+.6*Math.sin(m.ph*.7));z+=dt*.35*Math.cos(m.ph)}
   else{y+=dt*.12*Math.sin(m.ph);x+=dt*.25*Math.cos(m.ph*.6);z+=dt*.25*Math.sin(m.ph*.5)}
   mpos[i*3]=x;mpos[i*3+1]=y;mpos[i*3+2]=z
   if(m.life<=0||y<ground(x,z)||Math.abs(x-p.x)>40||Math.abs(z-p.z)>40)spawnMote(i)
  }
  mg.attributes.position.needsUpdate=true;mg.attributes.color.needsUpdate=true
 }
 // 出剑：割草、扬风、摇树、打碎箱罐；燃剑会点燃箱子
 function strike(pos,face,reach){
  const r=Math.min(reach,3.2),front=new T.Vector3(pos.x+Math.sin(face)*r*.6,pos.y,pos.z+Math.cos(face)*r*.6)
  let n=0
  for(let a=-1;a<=1;a+=.5)for(const d of [.9,1.7,2.5])if(d<=r)n+=cutAt(pos.x+Math.sin(face+a*.8)*d,pos.z+Math.cos(face+a*.8)*d,.55)
  if(n)sound.sfx('cut')
  gust=1;scorch.gust.value.set(front.x,pos.y,front.z,1)
  for(const ob of nearObstacles(front))if(ob.tree&&!ob.felled&&dist(ob,front)<ob.r+1.6&&Math.abs((ob.y||0)-pos.y)<3)shake(ob)
  for(const f of fallen)if(f.landed&&!f.burnt&&!f.burning&&player.flame>0&&dist(f.mid,front)<2.4){f.burning=45;fire?.burnSpot(f.mid,45);say('树干烧起来了，可以取暖，也能乘热气流',2)}
  for(const q of props)if(!q.broken&&!q.lifted&&!q.sturdy&&dist(q.pos,front)<q.r+1.3&&Math.abs(q.pos.y-pos.y)<2){if(player.flame>0&&q.kind!=='pot'){q.burn=.01;sound.sfx('ignite')}else smash(q)}
 }
 function confine(p){
  for(const q of props){if(q.broken||q.lifted)continue;const d=dist(p,q.pos),r=q.r+.45;if(d<r&&d>1e-4&&p.y<q.pos.y+1){p.x=q.pos.x+(p.x-q.pos.x)*r/d;p.z=q.pos.z+(p.z-q.pos.z)*r/d}}
 }
 function draw(){for(const q of props)if(q.burn>0&&!q.broken){q.g.rotation.z=.05*Math.sin(clock*30);effects.burst(q.pos.clone().add(new T.Vector3(0,1,0)),0xffa040,1,.6)}}
 function dispose(){
  root.removeFromParent();cutTex.dispose();for(const f of fallen){f.trunk.geometry.dispose();f.crown.geometry.dispose()}trunkM.dispose();crownM.dispose();charM.dispose()
  const blank=new T.DataTexture(new Uint8Array([0]),1,1,T.RedFormat);blank.needsUpdate=true;scorch.cut.value=blank
  for(const g of [...Object.values(itemGeo),stemGeo,crateGeo,barrelGeo,hoopGeo,potGeo,printGeo])g.dispose()
  for(const m of [...Object.values(itemMat),stemMat,woodM,bandM,potM,printMat,mm])m.dispose();printTex.dispose();moteTex.dispose();mg.dispose()
  for(const q of prints)q.m.material.dispose()
 }
 // 读档时恢复半小时内砍倒的树
 for(const [x,z,t] of (o.data?.felled?.[level]||[])){if(Date.now()-t>30*60*1000)continue;const ob=world.obstacles.find(b=>b.tree&&Math.abs(b.x-x)<.05&&Math.abs(b.z-z)<.05);if(ob){ob.felled=true;ob.r=.01;ob.h=0;world.chop(x,z)}}
 return {addProp(q){props.push(q);root.add(q.g);return q},near,lift,throwIt,placeAt,dropCarry,get carrying(){return carry},flying,fallen,update(dt){update(dt);updateCarry(dt);updateMotes(dt);draw()},strike,confine,dispose,props,items,shaken,get cutCount(){return cutCount},cutAt,drop,hide(v){root.visible=!v}}
}
