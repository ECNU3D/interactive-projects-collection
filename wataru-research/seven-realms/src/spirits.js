import * as T from 'three'
// 山灵：每层藏着十二个小山灵，找到一个生命上限加 1。
// 三种藏法：
//  石下：山头上有一块长着青苔的孤石，举起来下面就有山灵。
//  石圈：六块石头围成的圈缺了一块，把旁边那块石头搬回空位。
//  流光：草丛里的一点亮光，靠近就跳开，连追三次后才能抓住。
// 位置按层号固定生成，已找到的记在 data.spirits[level]。
const PI=Math.PI,TAU=PI*2
const dist=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z)
function prng(seed){return()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
export const SPIRITS_PER_LEVEL=12
export function spiritCount(data){let n=0;for(const k in data.spirits||{})n+=(data.spirits[k]||[]).length;return n}
export function createSpirits(scene,o){
 const {world,level,env,P,player,sound,say,announce,effects,data,save,near:nearObstacles,avoid=[]}=o
 const land=world.land,ground=world.ground,rnd=prng(9127+level*389)
 const found=(data.spirits??={})[level]??=[]
 const root=new T.Group();scene.add(root)
 const stoneM=new T.MeshStandardMaterial({color:level===4?0x9aa4b4:level===3?0xb09a7a:0x8a8a82,flatShading:true,roughness:1})
 const mossM=new T.MeshStandardMaterial({color:level===4?0xe8f2ff:level===3?0x9aa060:0x5e8a3a,flatShading:true,roughness:1})
 const petalM=new T.MeshStandardMaterial({color:0xfff6d0,emissive:0x806a30,flatShading:true})
 const stoneGeo=new T.DodecahedronGeometry(.5,0),pebbleGeo=new T.DodecahedronGeometry(.44,0),mossGeo=new T.SphereGeometry(.42,7,4,0,TAU,0,PI/2.6),petalGeo=new T.SphereGeometry(.07,5,4)
 // 判断一个点能不能放：不在水里、路上、村里，离树和建筑、离其他机关都有距离，地面不太陡
 const taken=[]
 function ok(x,z,pad=3){
  const r=Math.hypot(x,z);if(r<70||r>560)return false
  const y=ground(x,z);if(y<.35)return false
  if(land&&(land.road(x,z).d<4||land.townNear(x,z)[0]<46))return false
  for(const q of [...avoid,...taken])if(dist(q,{x,z})<22)return false
  for(const ob of nearObstacles({x,z}))if(dist(ob,{x,z})<(ob.r||1)+pad)return false
  const s=Math.max(Math.abs(ground(x+2,z)-y),Math.abs(ground(x-2,z)-y),Math.abs(ground(x,z+2)-y),Math.abs(ground(x,z-2)-y))
  return s<.9
 }
 // 按扇区找位置，让十二个山灵分散在整层
 function pick(sector,count,score=()=>0,pad=3){
  let best=null,bs=-1e9
  for(let i=0;i<count;i++){
   const a=(sector+rnd())*TAU/SPIRITS_PER_LEVEL,r=90+rnd()*450,x=Math.sin(a)*r,z=Math.cos(a)*r
   if(!ok(x,z,pad))continue
   const s=score(x,z);if(s>bs){bs=s;best={x,z}}
  }
  if(!best)for(let i=0;i<200&&!best;i++){const a=rnd()*TAU,r=80+rnd()*470,x=Math.sin(a)*r,z=Math.cos(a)*r;if(ok(x,z,pad))best={x,z}}
  if(best)taken.push(best)
  return best
 }
 const spots=[]
 // ---------- 山灵本体 ----------
 const bodyM=new T.MeshStandardMaterial({color:0xdaf5c0,emissive:0x5a8a3a,emissiveIntensity:.8,flatShading:true})
 const bodyGeo=new T.SphereGeometry(.28,10,8),eyeGeo=new T.SphereGeometry(.045,5,4),leafGeo=new T.ConeGeometry(.09,.3,4)
 const eyeM=new T.MeshBasicMaterial({color:0x1a2a1a}),leafM=new T.MeshStandardMaterial({color:0x6fcf4a,emissive:0x1f4a10,flatShading:true,side:T.DoubleSide})
 const popping=[]
 function popSpirit(s,at){
  if(s.done)return;s.done=true;found.push(s.i);save()
  const g=new T.Group(),inner=new T.Group();g.position.set(at.x,ground(at.x,at.z),at.z);g.add(inner);root.add(g)
  const body=new T.Mesh(bodyGeo,bodyM);body.scale.y=1.12;body.position.y=.3;inner.add(body)
  for(const sx of [-1,1]){const e=new T.Mesh(eyeGeo,eyeM);e.position.set(sx*.1,.36,.25);inner.add(e)}
  for(const sx of [-1,1]){const l=new T.Mesh(leafGeo,leafM);l.position.set(sx*.07,.66,0);l.rotation.z=-sx*.6;inner.add(l)}
  g.rotation.y=Math.atan2(P().x-at.x,P().z-at.z)
  popping.push({g,inner,t:0})
  sound.sfx('spirit');effects.burst(new T.Vector3(at.x,ground(at.x,at.z)+.6,at.z),0xd8ffb0,24,1.4)
  player.cap+=1;player.hp=Math.min(player.cap,player.hp+10)
  const n=found.length,all=spiritCount(data)
  announce('找到了山灵　'+n+' / '+SPIRITS_PER_LEVEL,'生命上限 +1　·　七层共找到 '+all+' 个',2.4)
 }
 // ---------- 石下 ----------
 function mossRock(i,sector){
  const at=pick(sector,40,(x,z)=>ground(x,z)+(rnd()*2))
  if(!at)return
  const g=new T.Group(),y=ground(at.x,at.z);g.position.set(at.x,y,at.z);g.rotation.y=rnd()*TAU
  const m=new T.Mesh(stoneGeo,stoneM);m.position.y=.38;m.scale.set(1,.8,1);g.add(m)
  const cap=new T.Mesh(mossGeo,mossM);cap.position.y=.52;cap.scale.set(1.05,.7,1.05);g.add(cap)
  for(let k=0;k<5;k++){const p=new T.Mesh(petalGeo,petalM);const a=k*TAU/5;p.position.set(Math.sin(a)*.09,.86,Math.cos(a)*.09);g.add(p)}
  const s={i,kind:'rock',pos:new T.Vector3(at.x,y,at.z),done:found.includes(i)}
  const q={g,pos:g.position,kind:'stone',r:.5,burn:0,broken:false,sturdy:true,
   onLift(){if(!s.done){popSpirit(s,s.pos)}}}
  env.addProp(q);s.q=q;spots.push(s)
 }
 // ---------- 石圈 ----------
 function stoneRing(i,sector){
  const at=pick(sector,30,()=>0,4)
  if(!at)return
  const y=ground(at.x,at.z),gap=Math.floor(rnd()*6),rot=rnd()*TAU,R=1.8
  const s={i,kind:'ring',pos:new T.Vector3(at.x,y,at.z),done:found.includes(i),gap:null}
  for(let k=0;k<6;k++){
   const a=rot+k*TAU/6,x=at.x+Math.sin(a)*R,z=at.z+Math.cos(a)*R
   if(k===gap){s.gap=new T.Vector3(x,ground(x,z),z);continue}
   const m=new T.Mesh(pebbleGeo,stoneM);m.position.set(x,ground(x,z)+.3,z);m.rotation.set(rnd(),rnd()*TAU,rnd());root.add(m)
  }
  // 缺的那块放在 5 到 9 米外，已经完成的放回空位
  let lx=at.x,lz=at.z
  for(let t=0;t<30;t++){const a=rnd()*TAU,r=5+rnd()*4;lx=at.x+Math.sin(a)*r;lz=at.z+Math.cos(a)*r;if(ground(lx,lz)>.35&&nearObstacles({x:lx,z:lz}).every(ob=>dist(ob,{x:lx,z:lz})>(ob.r||1)+1))break}
  if(s.done){lx=s.gap.x;lz=s.gap.z}
  const g=new T.Group();g.position.set(lx,ground(lx,lz),lz);const m=new T.Mesh(pebbleGeo,stoneM);m.position.y=.3;g.add(m)
  const q={g,pos:g.position,kind:'stone',r:.4,burn:0,broken:false,sturdy:true,ring:s,
   onLand(){if(!s.done&&dist(q.pos,s.gap)<1.1){q.pos.copy(s.gap);popSpirit(s,s.pos)}}}
  env.addProp(q);s.q=q;spots.push(s)
 }
 // ---------- 流光 ----------
 const glowTex=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');const r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(255,255,230,1)');r.addColorStop(.3,'rgba(220,255,170,.6)');r.addColorStop(1,'rgba(200,255,160,0)');g.fillStyle=r;g.fillRect(0,0,64,64);return new T.CanvasTexture(c)})()
 const glowM=new T.SpriteMaterial({map:glowTex,blending:T.AdditiveBlending,depthWrite:false,transparent:true})
 function wisp(i,sector){
  const at=pick(sector,30,()=>0,2)
  if(!at)return
  const path=[at]
  for(let h=0;h<3;h++){
   const last=path[path.length-1];let nx=null
   for(let t=0;t<40&&!nx;t++){const a=rnd()*TAU,r=9+rnd()*6,x=last.x+Math.sin(a)*r,z=last.z+Math.cos(a)*r;if(ground(x,z)>.35&&(!land||land.townNear(x,z)[0]>40)&&nearObstacles({x,z}).every(ob=>dist(ob,{x,z})>(ob.r||1)+1.2))nx={x,z}}
   path.push(nx||last)
  }
  const sp=new T.Sprite(glowM);sp.scale.setScalar(1.1);root.add(sp)
  const core=new T.Mesh(petalGeo,petalM);core.scale.setScalar(1.6);sp.add(core)
  const s={i,kind:'wisp',path,hop:0,t:1,from:null,sp,pos:new T.Vector3(at.x,ground(at.x,at.z),at.z),done:found.includes(i)}
  if(s.done)sp.visible=false
  place(s);spots.push(s)
 }
 function place(s){const q=s.path[s.hop];s.pos.set(q.x,ground(q.x,q.z),q.z)}
 // 十二个：5 个石下，3 个石圈，4 个流光，交错分配到各扇区
 const order=['rock','wisp','ring','rock','wisp','rock','ring','wisp','rock','ring','wisp','rock']
 order.forEach((k,i)=>(k==='rock'?mossRock:k==='ring'?stoneRing:wisp)(i,i))
 let hinted=false
 function update(dt,time){
  const p=P()
  for(const s of spots){
   if(s.kind!=='wisp'||s.done)continue
   const d=dist(s.pos,p)
   if(s.t<1){
    s.t=Math.min(1,s.t+dt*1.6);const u=s.t,q=s.path[s.hop]
    const x=s.from.x+(q.x-s.from.x)*u,z=s.from.z+(q.z-s.from.z)*u
    s.pos.set(x,ground(x,z),z);s.sp.position.set(x,s.pos.y+.7+Math.sin(u*PI)*3,z)
    continue
   }
   s.sp.position.set(s.pos.x,s.pos.y+.7+.15*Math.sin(time*3+s.i),s.pos.z)
   s.sp.material.opacity=.75+.25*Math.sin(time*5+s.i)
   if(d<10&&!hinted&&s.hop===0){hinted=true;say('草丛里有一点亮光，靠近看看',1.8)}
   if(d<2.4&&Math.abs(p.y-s.pos.y)<2.5){
    if(s.hop<s.path.length-1){s.from={x:s.pos.x,z:s.pos.z};s.hop++;s.t=0;sound.sfx('hop');effects.burst(s.sp.position.clone(),0xf0ffd0,8,.8)}
    else{s.sp.visible=false;popSpirit(s,s.pos)}
   }else if(d>45&&s.hop>0){s.hop=0;place(s)}
  }
  for(let i=popping.length-1;i>=0;i--){
   const q=popping[i];q.t+=dt
   // 从地里冒出来，原地蹦几下，最后转一圈消失
   const rise=Math.min(1,q.t/.45),e=1-Math.pow(1-rise,3)
   q.inner.position.y=-.6+e*.9+(q.t>.45&&q.t<2.6?.12*Math.abs(Math.sin((q.t-.45)*7)):0)
   q.g.rotation.y+=dt*(q.t>2.6?9:0)
   if(q.t>2.6){const k=Math.max(0,1-(q.t-2.6)/.4);q.g.scale.setScalar(k)}
   if(q.t>3){effects.burst(q.g.position.clone().add(new T.Vector3(0,.8,0)),0xd8ffb0,14,1);q.g.removeFromParent();popping.splice(i,1)}
  }
 }
 // 举着石圈的石块走到空位旁，按 E 可以直接放进去
 function placeSpot(){
  const q=env.carrying;if(!q?.ring||q.ring.done)return null
  return dist(P(),q.ring.gap)<3.2?q.ring.gap:null
 }
 function dispose(){
  root.removeFromParent()
  for(const g of [stoneGeo,pebbleGeo,mossGeo,petalGeo,bodyGeo,eyeGeo,leafGeo])g.dispose()
  for(const m of [stoneM,mossM,petalM,bodyM,eyeM,leafM,glowM])m.dispose();glowTex.dispose()
 }
 return {spots,update,placeSpot,dispose,get found(){return found.length},hide(v){root.visible=!v}}
}
