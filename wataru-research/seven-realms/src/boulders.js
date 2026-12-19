import * as T from 'three'
// 巨石：放在敌营上坡和石球机关旁。巨石沿坡加速滚动，速度够快能撞伤敌人和小渡。
// 出剑砍中巨石会把它往前推，走过去顶着也能慢慢推动。
// 石球机关：把巨石推到压板上，石门落下，宝箱可以打开。
const PI=Math.PI,TAU=PI*2,G=9.8
const dist=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z)
const clamp=(n,l=0,h=1)=>Math.max(l,Math.min(h,n))
function prng(seed){return()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
export function createBoulders(scene,o){
 const {world,level,data,P,player,sound,say,announce,save,effects,near:nearObstacles,avoid=[],camps=[]}=o
 const land=world.land,ground=world.ground
 const root=new T.Group();scene.add(root)
 const geos=[],mats=[]
 const std=(c,e=0,ei=0)=>{const m=new T.MeshStandardMaterial({color:c,flatShading:true,emissive:e,emissiveIntensity:ei});mats.push(m);return m}
 const rockMat=std([0,0x8b7f74,0x7c8a72,0xb58a5c,0x9aa9b8,0x6f6b78,0x7d8f8c,0x8a7891][level]),plateMat=std(0x6e6a78),glyph=std(0x6fe0ff,0x2aa8ff,.0),gateMat=std(0x8d8796),chestMat=std(0x9b5a2c),gold=std(0xffcf52,0x7a4a00,.35)
 const rockGeo=new T.IcosahedronGeometry(1.05,1);geos.push(rockGeo)
 {const p=rockGeo.attributes.position;for(let i=0;i<p.count;i++){const k=.88+.12*Math.sin(i*12.9898)*Math.sin(i*4.1);p.setXYZ(i,p.getX(i)*k,p.getY(i)*k,p.getZ(i)*k)}rockGeo.computeVertexNormals()}
 const list=[],plates=[]
 function boulder(x,z,tag){
  const m=new T.Mesh(rockGeo,rockMat);root.add(m)
  const b={mesh:m,pos:m.position,home:new T.Vector3(x,0,z),vx:0,vz:0,r:1.05,rest:0,tag,cool:new Map(),speed:0}
  reset(b);list.push(b);return b
 }
 function reset(b){b.pos.set(b.home.x,ground(b.home.x,b.home.z)+b.r*.92,b.home.z);b.vx=b.vz=0;b.rest=0;b.wake=false}
 // 敌营上坡：找营地周围 14~20 米内最高的点，比营地高 1.5 米以上才放
 for(const c of camps){
  let best=null
  for(let a=0;a<16;a++)for(const r of [14,18,22]){
   const x=c.x+Math.cos(a*TAU/16)*r,z=c.z+Math.sin(a*TAU/16)*r,h=ground(x,z)
   if(!best||h>best.h)best={x,z,h}
  }
  if(best&&best.h-ground(c.x,c.z)>1.5)boulder(best.x,best.z,'camp')
  else{const a=c.x*.1;boulder(c.x+Math.cos(a)*13,c.z+Math.sin(a)*13,'camp')}
 }
 // 石球机关：平地上一块压板、一扇石门挡着宝箱，巨石在九米外
 const rnd=prng(733+level*4111)
 // 平整度打分：圆周上的高差越小越好，挑候选里最平的一处
 const flat=(x,z,rad)=>{
  const r=Math.hypot(x,z);if(r<100||r>520)return -1
  if(land&&(land.townNear(x,z)[0]<70||land.road(x,z).d<8))return -1
  const y=ground(x,z);if(y<.3)return -1
  let worst=0
  for(let a=0;a<12;a++){const yy=ground(x+Math.cos(a*PI/6)*rad,z+Math.sin(a*PI/6)*rad);if(yy<.2)return -1;worst=Math.max(worst,Math.abs(yy-y))}
  for(const ob of world.obstacles)if(Math.abs(ob.x-x)<ob.r+rad+2&&Math.abs(ob.z-z)<ob.r+rad+2)return -1
  for(const q of avoid)if(dist(q,{x,z})<80)return -1
  return worst
 }
 let pick=null
 for(let i=0;i<2500;i++){
  const a=rnd()*TAU,r=110+rnd()*400,x=Math.cos(a)*r,z=Math.sin(a)*r,w=flat(x,z,11)
  if(w>=0&&(!pick||w<pick.w))pick={x,z,w}
  if(pick&&pick.w<.4)break
 }
 data.fire??={}
 if(pick){
  const {x,z}=pick
  const id=level+'-p',done=!!data.fire[id],y=ground(x,z)
  const g=new T.Group();g.position.set(x,y,z);root.add(g)
  const plate=new T.Mesh(new T.CylinderGeometry(1.7,1.8,.18,8),plateMat);geos.push(plate.geometry);plate.position.y=.09;g.add(plate)
  const ring=new T.Mesh(new T.TorusGeometry(1.3,.06,6,24),glyph);geos.push(ring.geometry);ring.rotation.x=PI/2;ring.position.y=.2;g.add(ring)
  // 宝箱在压板后方 4 米，三面矮墙、一面石门
  const ca=rnd()*TAU,cx=Math.cos(ca)*4.5,cz=Math.sin(ca)*4.5
  const shrine=new T.Group();shrine.position.set(cx,0,cz);shrine.rotation.y=-ca+PI/2;g.add(shrine)
  for(const [wx,wz,w,d] of [[-1.3,0,.3,2.6],[1.3,0,.3,2.6],[0,1.3,2.9,.3]]){const m=new T.Mesh(new T.BoxGeometry(w,1.6,d),gateMat);geos.push(m.geometry);m.position.set(wx,.8,wz);shrine.add(m)}
  const gate=new T.Mesh(new T.BoxGeometry(2.3,1.6,.25),gateMat);geos.push(gate.geometry);gate.position.set(0,.8,-1.3);shrine.add(gate)
  const chest=new T.Group();shrine.add(chest)
  const body=new T.Mesh(new T.BoxGeometry(1.1,.62,.75),chestMat),trim=new T.Mesh(new T.BoxGeometry(1.15,.12,.8),gold);geos.push(body.geometry,trim.geometry)
  body.position.y=.31;trim.position.y=.62;chest.add(body,trim)
  const lid=new T.Group();lid.position.set(0,.64,.37);chest.add(lid)
  const lidm=new T.Mesh(new T.BoxGeometry(1.12,.22,.78),chestMat);geos.push(lidm.geometry);lidm.position.set(0,.11,-.37);lid.add(lidm)
  const bx=x-Math.cos(ca)*9,bz=z-Math.sin(ca)*9
  const ball=boulder(bx,bz,'plate')
  const p={id,pos:new T.Vector3(x,y,z),gate,chest,lid,ring,shrine,ball,pressed:done,open:done,done,seen:false,title:'石球机关',
   hint:'压板要很重的东西才压得下去，人站上去不够。附近那块巨石，出剑砍它一下就会往前滚。注意站的方向，把它推到压板正中。',
   chestPos:()=>chest.getWorldPosition(new T.Vector3())}
  if(done){gate.position.y=-1.5;lid.rotation.x=-1.9;glyph.emissiveIntensity=1.2;ball.home.set(x,0,z);reset(ball)}
  // 石门和墙参与碰撞：用三段墙和门的近似圆
  const wp=new T.Vector3()
  for(const m of shrine.children.filter(c=>c.isMesh)){m.getWorldPosition(wp);p.walls=p.walls||[];p.walls.push({x:wp.x,z:wp.z,r:m===gate?1.1:1,gate:m===gate})}
  plates.push(p)
 }
 function confine(q,isPlayer){
  for(const b of list){
   const d=dist(q,b.pos),r=b.r+(isPlayer?.5:.6)
   if(d<r&&q.y<b.pos.y+b.r*.8){
    const a=Math.atan2(q.x-b.pos.x,q.z-b.pos.z)
    q.x=b.pos.x+Math.sin(a)*r;q.z=b.pos.z+Math.cos(a)*r
    // 顶着巨石走会慢慢推动它
    if(isPlayer&&b.speed<1.6&&player.motion==='run'){b.vx=-Math.sin(a)*1.5;b.vz=-Math.cos(a)*1.5;b.rest=0;b.wake=true}
   }
  }
  for(const p of plates)for(const w of p.walls||[]){
   if(w.gate&&p.open)continue
   if(q.y>p.pos.y+1.5)continue
   const d=dist(q,w),r=w.r+.45
   if(d<r&&d>1e-4){q.x=w.x+(q.x-w.x)*r/d;q.z=w.z+(q.z-w.z)*r/d}
  }
 }
 // 出剑：正前方的巨石被推出去
 function strike(pos,face,reach,mech){
  let hit=false
  for(const b of list){
   const d=dist(pos,b.pos);if(d>reach+b.r+.3)continue
   const a=Math.atan2(b.pos.x-pos.x,b.pos.z-pos.z)
   if(Math.cos(a-face)<.2)continue
   const k=mech?15:7.5;b.vx+=Math.sin(a)*k;b.vz+=Math.cos(a)*k;b.rest=0;b.wake=true;hit=true
   effects.burst(b.pos.clone(),0xd8c8a8,10,1);sound.sfx('block')
  }
  return hit
 }
 function update(dt){
  const p=P()
  for(const b of list){
   // 没被碰过的巨石稳稳停在原处，砍一下或顶着推才开始滚
   if(!b.wake)continue
   const x=b.pos.x,z=b.pos.z
   const gx=(ground(x+.5,z)-ground(x-.5,z)),gz=(ground(x,z+.5)-ground(x,z-.5))
   const slope=Math.hypot(gx,gz)
   let ax=-G*.62*gx/Math.sqrt(1+slope*slope),az=-G*.62*gz/Math.sqrt(1+slope*slope)
   let s=Math.hypot(b.vx,b.vz)
   if(s<.3&&Math.hypot(ax,az)<1.6){b.vx=b.vz=0;s=0;b.rest+=dt}
   else{
    b.rest=0;b.vx+=ax*dt;b.vz+=az*dt;s=Math.hypot(b.vx,b.vz)
    const drag=Math.min(s,(1.4+.12*s)*dt);if(s>0){b.vx-=b.vx/s*drag;b.vz-=b.vz/s*drag}
    s=Math.hypot(b.vx,b.vz)
   }
   b.speed=s
   if(s>0){
    const nx=x+b.vx*dt,nz=z+b.vz*dt
    // 撞上树、房子、岩石会弹回
    let bounced=false
    for(const ob of nearObstacles({x:nx,z:nz})){
     if(ob.halfW)continue
     const d=Math.hypot(nx-ob.x,nz-ob.z),r=ob.r+b.r
     if(d<r&&d>1e-4){const ux=(nx-ob.x)/d,uz=(nz-ob.z)/d,dot=b.vx*ux+b.vz*uz;if(dot<0){b.vx-=1.5*dot*ux;b.vz-=1.5*dot*uz};bounced=true;if(s>3)sound.sfx('land',clamp(s/12))}
    }
    for(const pl of plates)for(const w of pl.walls||[]){
     if(w.gate&&pl.open)continue
     const d=Math.hypot(nx-w.x,nz-w.z),r=w.r+b.r
     if(d<r&&d>1e-4){const ux=(nx-w.x)/d,uz=(nz-w.z)/d,dot=b.vx*ux+b.vz*uz;if(dot<0){b.vx-=1.6*dot*ux;b.vz-=1.6*dot*uz};bounced=true}
    }
    if(!bounced){b.pos.x=nx;b.pos.z=nz}
    if(Math.hypot(b.pos.x,b.pos.z)>612){b.vx*=-.4;b.vz*=-.4}
    const axis=new T.Vector3(b.vz,0,-b.vx).normalize()
    b.mesh.rotateOnWorldAxis(axis,s*dt/b.r)
   }
   b.pos.y=ground(b.pos.x,b.pos.z)+b.r*.92
   // 撞到敌人和小渡
   for(const [f,t] of b.cool)if(t-dt<=0)b.cool.delete(f);else b.cool.set(f,t-dt)
   if(s>3.2){
    for(const f of o.foes()){
     if(f.hp<=0||f.dormant||b.cool.has(f)||dist(f.pos,b.pos)>b.r+.9)continue
     b.cool.set(f,.8);o.hit(f,Math.round(10+s*4.5),true);f.kb=Math.max(f.kb||0,s*1.3);f.kbA=Math.atan2(b.vx,b.vz);f.stun=Math.max(f.stun||0,1)
     b.vx*=.8;b.vz*=.8
    }
    if(dist(p,b.pos)<b.r+.5&&p.y<b.pos.y+b.r&&!b.cool.has('you')){b.cool.set('you',1);o.harm(Math.round(4+s*1.6),b.pos)}
   }
   // 滚进水里或走失太远，几秒后回到原处
   if(ground(b.pos.x,b.pos.z)<-.3||(b.rest>6&&dist(b.pos,b.home)>70&&dist(p,b.pos)>30)){effects.burst(b.pos.clone(),0xd8c8a8,14,1.4);reset(b)}
  }
  for(const pl of plates){
   if(!pl.seen&&!pl.done&&dist(pl.pos,p)<30){pl.seen=true;say(pl.title+'　·　按 H 查看线索',3)}
   if(!pl.pressed){
    for(const b of list)if(dist(b.pos,pl.pos)<1.45&&b.speed<6.5){
     pl.pressed=true;b.vx=b.vz=0;b.pos.x=pl.pos.x;b.pos.z=pl.pos.z;b.home.set(pl.pos.x,0,pl.pos.z)
     sound.sfx('solve');announce(pl.title+' 已解开','石门落下了');effects.wave(pl.pos,0x6fe0ff,6,.6);glyph.emissiveIntensity=1.2
    }
   }
   if(pl.pressed&&!pl.open){pl.gate.position.y-=dt*1.6;if(pl.gate.position.y<-1.5){pl.gate.position.y=-1.5;pl.open=true}}
  }
 }
 function near(add){
  for(const pl of plates){
   if(!pl.open||pl.done)continue
   const cp=pl.chestPos();if(dist(cp,P())>3)continue
   add(cp,'打开石纹宝箱',()=>{
    pl.done=true;data.fire[pl.id]=1;save();pl.lid.rotation.x=-1.9
    player.cap+=3;player.hp=player.cap;o.bag().meal+=2
    sound.sfx('treasure');effects.burst(cp.clone().add(new T.Vector3(0,1,0)),0xffd25a,30,1.6)
    announce('石纹宝箱','生命上限 +3　·　饭团 +2',2.6)
   },2.4)
  }
 }
 function hint(){
  for(const pl of plates)if(!pl.done&&dist(pl.pos,P())<30){o.talk?.(pl.title,pl.hint);return true}
  return false
 }
 function dispose(){root.removeFromParent();geos.forEach(g=>g.dispose());mats.forEach(m=>m.dispose())}
 return {update,strike,confine,near,hint,dispose,list,plates,hide(v){root.visible=!v}}
}
