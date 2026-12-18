import {contactPhase,punchTime,runFactor,dashFactor} from './combat.js';
import {clamp,damp} from './art.js';
import {booths,mail,observatory,boxes,pad,shards,gateZ,walkable,floorHeight,solid} from './street.js';
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const near=(a,[x,z])=>Math.hypot(a.x-x,a.z-z)<2.5;
export function createWalk(emit,save) {
  const w={controlled:0,players:[0,1].map(id=>({id,super:false,energy:100,superTime:0,dashCd:0,attackCd:0})),
    obtained:save.shards,broken:save.shards[1],context,step,swap,reset,home};
  function home(){
    for(const p of w.players)Object.assign(p,{x:0,y:0,z:32.9,yaw:0,air:false,vx:0,vy:0,vz:0,speed:0,dash:0,attack:0,crateTarget:false,padCd:0});
  }
  home();
  function reset(){
    w.obtained.fill(false);w.broken=false;home();emit('reset');
  }
  function swap(){
    const a=w.players[w.controlled],b=w.players[w.controlled^1];
    for(const k of ['x','y','z','yaw','air','vx','vy','vz','speed','padCd'])b[k]=a[k];
    b.dash=0;b.attack=0;b.crateTarget=false;
    w.controlled^=1;emit('switch',b.id);
  }
  const crate=boxes[0];
  const nearCrate=p=>!w.broken&&dist(p,crate)<2.9;
  const strong=p=>p.id===1||p.super;
  function context(){
    const p=w.players[w.controlled];
    if(dist(p,{x:0,z:gateZ})<3.5)return '参加和平星争夺赛';
    if(nearCrate(p))return strong(p)?'击碎木箱':'切换金龟次郎破箱';
    if(near(p,observatory))return '前往天台 · 星光解谜';
    if(near(p,mail))return '查看寻星来信';
    if(booths.some(v=>near(p,v)))return '补充变身能量';
    return '';
  }
  function strikeCrate(p){
    p.yaw=Math.atan2(crate.x-p.x,crate.z-p.z);
    if(!strong(p)){
      emit('knock',p.id,crate);
      return;
    }
    w.broken=true;
    emit('smash',p.id,crate);
    // Award on impact even from the outer edge of the interaction zone.
    w.obtained[1]=true;
    emit('collect',1,{x:p.x,y:p.y+1,z:p.z});
  }
  function step(dt,input){
    let p=w.players[w.controlled];
    for(const h of w.players){
      for(const k of ['dashCd','attackCd','superTime'])h[k]=Math.max(0,h[k]-dt);
      if(h.super&&h.superTime===0){h.super=false;if(p===h)emit('expire',p.id)}
      if(!h.super)h.energy=Math.min(100,h.energy+dt*4);
    }
    if(input.transform){p.energy=0;p.super=true;p.superTime=20;emit('super',p.id)}
    const mag=Math.hypot(input.x,input.z);
    if(p.dash<.01&&mag>.01&&!p.crateTarget){
      const a=Math.atan2(input.x,input.z)-p.yaw;
      p.yaw+=Math.atan2(Math.sin(a),Math.cos(a))*(input.dash?1:1-Math.exp(-21*dt));
    }
    if(input.dash&&!p.dashCd&&!p.crateTarget){p.dash=1;p.dashCd=p.super?1.4:1.9;emit('dash',p.id)}
    if(input.jump&&!p.air){p.vy=p.super?8.8:7.5;p.air=true;emit('jump',p.id)}
    const atCrate=nearCrate(p);
    if(input.pass&&atCrate&&!strong(p)){
      swap();
      p=w.players[w.controlled];
    }
    if(input.pass&&!atCrate){
      const action=context();
      if(action==='参加和平星争夺赛'){emit('enter');return}
      if(action==='前往天台 · 星光解谜'){emit('puzzle');return}
      if(action==='查看寻星来信'){emit('letter');return}
      if(action==='补充变身能量'){
        for(const hero of w.players){if(hero.super)hero.superTime=20;else hero.energy=100}
        emit('vend',p.id);
      }
      if(!action&&(!w.broken||dist(p,crate)>3))emit('help',p.id,'靠近木箱、邮筒、售货机或赛场入口再互动');
    }
    // A displayed interaction must also work immediately after an ordinary punch.
    if(!p.crateTarget&&((atCrate&&input.pass)||(input.attack&&!p.attackCd))){
      p.attackCd=p.super?.45:.56;p.attack=1;emit('attack',p.id);
      p.crateTarget=atCrate;
      if(atCrate){
        p.yaw=Math.atan2(crate.x-p.x,crate.z-p.z);
        p.dash=p.vx=p.vz=0;
      }
    }
    p.attack=Math.max(0,p.attack-dt/punchTime(p));
    if(p.crateTarget&&p.attack<=contactPhase){
      p.crateTarget=false;
      strikeCrate(p);
    }
    p.dash=Math.max(0,p.dash-dt*3.5);
    p.padCd=Math.max(0,p.padCd-dt);
    const run=5.78*runFactor(p),impulse=16*dashFactor(p);
    const vx=p.crateTarget?0:p.dash?Math.sin(p.yaw)*impulse:input.x*run;
    const vz=p.crateTarget?0:p.dash?Math.cos(p.yaw)*impulse:input.z*run;
    p.vx=damp(p.vx,vx,p.dash?32:15,dt);p.vz=damp(p.vz,vz,p.dash?32:15,dt);
    if(p.padCd>1.23){p.vx=(pad.x-p.x)*8;p.vz=(pad.z-p.z)*8}
    const x=p.x+p.vx*dt,z=p.z+p.vz*dt;
    const valid=(x,z)=>walkable(x,z)&&!solid(x,z,!w.broken);
    if(valid(x,p.z))p.x=x;else p.vx=0;
    if(valid(p.x,z))p.z=z;else p.vz=0;
    p.speed=clamp(Math.hypot(p.vx,p.vz)/run);
    const onPad=dist(p,pad)<1.12;
    const ground=onPad?.21:floorHeight(p.x,p.z);
    p.vy-=dt*22;p.y+=p.vy*dt;
    if(p.y<=ground){
      p.vy=0;p.y=ground;p.air=false;
      if(onPad&&!p.padCd){p.padCd=1.7;p.vy=11.6;p.dash=0;p.air=true;emit('pad',p.id)}
    }else if(p.y-ground>.13)p.air=true;
    shards.forEach((s,i)=>{
      if(i===1||w.obtained[i])return;
      if(dist(p,s)<(i===0?1.82:1.25)&&Math.abs(p.y+.88-s.y)<1.23){
        w.obtained[i]=true;emit('collect',i);
      }
    });
  }
  return w;
}
