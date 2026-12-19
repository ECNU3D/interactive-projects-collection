import * as T from 'three'
// 雷雨和寒冷。
// 雷雨：雨势大时（沙漠和雪原除外）每隔七到十五秒落一道雷。小渡在高空滑翔、站在高处
// 或柱顶时，雷会冲着他来：剑身先噼啪闪光一秒多，这时赶紧移开。雷能点燃草地、打伤敌人。
// 寒冷：雪原层夜里或下雪时，离火太远会冷。冷的时候体力恢复变慢，生命慢慢下降（不会降到 10 以下）。
// 靠近火堆、让剑身着火、吃饭团后三分钟内都不会冷。
const dist=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z)
export function createWeather(scene,o){
 const {world,level,data,P,player,sound,say,effects,fire}=o
 const root=new T.Group();scene.add(root)
 const boltMat=new T.MeshBasicMaterial({color:0xe8f6ff,transparent:true,opacity:0,toneMapped:false,depthWrite:false,blending:T.AdditiveBlending})
 const segs=14,boltGeo=new T.BufferGeometry(),arr=new Float32Array(segs*6*3);boltGeo.setAttribute('position',new T.BufferAttribute(arr,3))
 const bolt=new T.Mesh(boltGeo,boltMat);bolt.frustumCulled=false;root.add(bolt)
 let timer=9,warn=null,boltT=0,coldT=0,coldTold=false,storm=false,cold=false,sparkT=0
 function shapeBolt(x,y,z){
  let px=x,pz=z,top=y+70,w=.35
  for(let i=0;i<segs;i++){
   const y0=top-(top-y)*i/segs,y1=top-(top-y)*(i+1)/segs
   const nx=i===segs-1?x:x+(Math.random()-.5)*5*(1-i/segs),nz=i===segs-1?z:z+(Math.random()-.5)*5*(1-i/segs)
   const k=i*18
   arr.set([px-w,y0,pz, nx-w,y1,nz, nx+w,y1,nz, px-w,y0,pz, nx+w,y1,nz, px+w,y0,pz],k)
   px=nx;pz=nz
  }
  boltGeo.attributes.position.needsUpdate=true;boltGeo.computeBoundingSphere()
 }
 function strike(x,z){
  const y=world.ground(x,z),p=P(),d=Math.hypot(p.x-x,p.z-z)
  shapeBolt(x,y,z);boltT=.32;boltMat.opacity=1
  o.flare('#dfefff',d<40?.75:.35);sound.sfx('zap');setTimeout(()=>sound.sfx('thunder',Math.max(.3,1-d/150)),Math.min(1800,d*6))
  effects.wave(new T.Vector3(x,y,z),0xbfe8ff,5,.5);effects.burst(new T.Vector3(x,y+.5,z),0xe8f6ff,30,1.8)
  fire?.ignite(x,z,60)
  for(const f of o.foes())if(f.hp>0&&!f.dormant&&!f.big&&dist(f.pos,{x,z})<4.2){o.hit(f,40,true);f.stun=Math.max(f.stun||0,2)}
  if(d<3.6&&!o.isMech())o.harm(26,{x,z})
 }
 function update(dt){
  const sun=world.sun?.()||{},wet=sun.wet||0,p=P(),night=(data.hour??12)<5.6||(data.hour??12)>19.4
  storm=wet>.55&&level!==3&&level!==4&&!o.indoors()
  if(boltT>0){boltT-=dt;boltMat.opacity=Math.max(0,boltT/.32)*(boltT>.2||Math.random()>.4?1:.3)}
  if(storm&&!o.isMech()){
   if(warn){
    warn.t-=dt;sparkT-=dt
    if(sparkT<0){sparkT=.12;effects.burst(p.clone().add(new T.Vector3(.3,1.2,0)),0xbfe8ff,4,.5)}
    if(warn.t<=0){strike(warn.x,warn.z);warn=null}
   }else if((timer-=dt)<=0){
    timer=7+Math.random()*8
    const high=player.jump>9||world.ground(p.x,p.z)>26||(p.y-world.ground(p.x,p.z))>6
    if(high&&Math.random()<.6){
     warn={t:1.4,x:p.x,z:p.z};sound.sfx('zap')
     say('剑身噼啪作响，雷要落下来了，快离开这里',1.6)
    }else{const a=Math.random()*Math.PI*2,r=10+Math.random()*28;strike(p.x+Math.sin(a)*r,p.z+Math.cos(a)*r)}
   }
  }else warn=null
  // 寒冷
  const warmth=fire?.warmAt(p,7)||player.flame>0||(player.warm||0)>0
  if(player.warm>0)player.warm-=dt
  cold=level===4&&(night||wet>.3)&&!warmth&&!o.indoors()&&!o.isMech()
  if(cold){
   if(!coldTold){coldTold=true;say('寒气逼人。靠近火堆、让剑身着火，或吃个饭团暖暖身子',4)}
   coldT+=dt;if(coldT>5){coldT=0;if(player.hp>10){player.hp=Math.max(10,player.hp-2);effects.number(p.clone().add(new T.Vector3(0,1.6,0)),'寒 −2','#a8e4ff')}}
  }else coldT=0
 }
 function dispose(){root.removeFromParent();boltGeo.dispose();boltMat.dispose()}
 return {update,dispose,strike,get storm(){return storm},get cold(){return cold},get warning(){return !!warn}}
}
