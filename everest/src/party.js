import * as T from 'three'
import {walker,turn} from './walker.js'
import {key} from './expedition.js'
import {ropeHand} from './rope.js'
import {ROPE} from './roam.js'
// Everyone else on the mountain. Each person is a walker with their own speed
// and place, so they pull ahead, slow down, stop to breathe and look back.
const {clamp}=T.MathUtils,{atan2,hypot,abs,max,min,sin,PI}=Math
const jobs={mingma:{pose:'mug',hold:'mug',look:.25},pasang:{pose:'rope',hold:'rope',nod:.22},yangjin:{pose:'bottle',hold:'bottle',nod:.34},nima:{pose:'pot',hold:'pot'},doctor:{pose:'read',hold:'read',nod:.30},hans:{pose:'seat',hold:'flask',seat:.44,look:-.3}}
// Places in metres to the side and up the path, and the way the body faces
// (0 looks down the path). People move on after a while.
const base={mingma:[[-1.95,4.9,.8],[.95,13.6,-.5],[-2.3,14.2,.9]],pasang:[[.15,5.4,-.5],[1.7,14.9,-.7]],yangjin:[[1.6,4.9,-.95],[5.5,16.6,-2.5]],nima:[[-.62,7.4,.12],[-2.9,15.4,.8]],doctor:[[1.5,8.6,-.35],[6.4,22.6,-.8]],hans:[[-2.55,7.6,.6]]}
const upper={mingma:[[-1.35,4.4,.7]],pasang:[[.45,5.3,-.5]],yangjin:[[1.55,4.8,-.9]],nima:[[-.5,6.4,.2]]}
export function company({figure,trail,kit,t,len,mid,rope,peak,lane,curve,ground,s,lampAt}){
 const at=(d,x)=>[curve(d)+x,-d],go=(n,job)=>{const f=figure(n,trail,job);f.visible=false;return f}
 const solo=!!s.solo,team=(solo?[]:['red','gold','blue']).map((n,k)=>{const w=walker(go(n),0,0);return {w,k,still:0}})
 const others=(solo?[]:['orange','blue','red','gold']).map((n,k)=>({w:walker(go(n),0,0),k}))
 const queue=t==='night'&&!solo?Array.from({length:7},(_,j)=>({w:walker(go(['blue','gold','orange','red'][j%4]),0,0),j})):[]
 const crew=s.i>5||solo?[]:Object.entries(t==='camp'?base:upper).map(([name,stops],k)=>{
  const f=go(name,jobs[name]),[x,d,a]=stops[0],[X,Z]=at(d,x),w=walker(f,X,Z,a);f.name=name
  const p={name,w,stops,n:0,wait:26+k*13,job:jobs[name],legs:null,k}
  if(name==='hans'&&kit){const box=new T.Mesh(kit.shapes.Case,kit.gear);trail.add(box);box.castShadow=box.receiveShadow=true;box.position.set(X,ground(X,Z)-.012,Z);box.rotation.y=a;p.box=box}
  return p})
 // The people one meets on the way: hurt or worn out ones sit on their bag beside the path.
 const met=s.camp||solo?[]:[...(s.hap||[]).filter(h=>h.i===s.i&&h.dir===s.dir&&(h.id==='ankle'||h.id==='porter')),...(t==='night'&&s.dir<0?[{d:34,id:'rescue'}]:[])].map(({d,id})=>{
  const sits=id!=='porter',D=clamp(d+s.dir*3,1,len-1),x=(s.dir>0?1:-1)*(sits?.95:.8),f=go(id==='porter'?'gold':id==='ankle'?'blue':'orange'),[X,Z]=at(D,lane(D)+x),w=walker(f,X,Z,(s.dir>0?0:PI)+(x>0?-1:1)*(s.dir>0?.75:-.75)),p={w,sits,look:0}
  if(sits&&kit){const box=new T.Mesh(kit.shapes.Case,kit.gear);trail.add(box);box.castShadow=box.receiveShadow=true;box.position.set(X,ground(X,Z)-.02,Z);box.rotation.y=w.yaw;p.box=box}
  return p})
 // Members of other teams on their way through base camp.
 const strangers=t==='camp'&&s.camp&&!solo?['orange','blue'].map((n,k)=>({w:walker(go(n),...at(k?27:-4,k?-.8:.8),k?0:PI),k,dir:k?-1:1})):[]
 // On a fixed rope people go one behind the other with a hand on it, and spread
 // out only where it has ended. Elsewhere they make room at the end of a section.
 const beside=(k,u,dir)=>rope?[-.10,-.16,-.06][k]+(peak&&dir>0?T.MathUtils.smoothstep(u,rope.to+.35,rope.to+2.6)*[1.7,-1.5,1.85][k]:0):[.3,-.3,.2][k]+clamp((9-(dir>0?len-u:u))/6,0,1)*[1.4,-1.4,2.3][k]
 // How far they go before they wait: at the summit each has a place, on the other ropes they walk on.
 const last=(k,dir)=>rope&&!(peak&&dir>0)?(dir>0?len+8.5-1.9*k:-7.5+1.9*k):dir>0?len-(peak?[2.5,2.0,1.0][k]:1.2):1.2
 // Nobody gets closer to the rope than an arm's width, let alone through it.
 const GAP=.36,grips=[],R=new T.Vector3()
 function clear_(w){
  const u=-w.z;if(!rope||u>rope.to+.3||u<rope.from||t==='ladder')return
  const x=rope.at(u,R).x+GAP;if(w.x<x){w.x=x;w.figure.position.x=x}
 }
 // The hand beside the rope takes it, keeps its place while the body passes, and moves on.
 function hold(w,dt,dir,o){
  const h=w.hand??=ropeHand(),u=-w.z,off=rope?w.x-rope.at(clamp(u,rope.from,rope.to),R).x:9
  if(!rope||t==='ladder'||off>.74||u>rope.to-.25||u<rope.from+.5||Math.abs(turn(w.yaw,dir>0?PI:0))>.6||!w.figure.visible){h.drop();return o}
  const y=w.y??ground(w.x,w.z),wish=(x,out)=>{rope.at(x,out);const rise=out.y-(t==='wall'?.74:.92)-y;out.y=max(out.y,y+1.0+.6*rise);out.x+=max(0,(w.x-.36-curve(u)+curve(x))-out.x)*.8;return out}
  h.move(dt,rope,{d:u,dir,lo:dir>0&&t!=='wall'?.10:.04,hi:t==='wall'?.30:dir>0?.42:.34,time:.4,wish,follow:w.go<.3?1.5:0});h.side=dir>0?'L':'R';grips.push(w)
  return {...o,hands:{[h.side]:h.p}}
 }
 let ready=false,pace=0,lastD=s.d
 const place=(w,d,x,dir)=>{[w.x,w.z]=at(d,x);w.yaw=dir>0?PI:0;w.y=undefined}
 function start(s){
  ready=true
  for(const p of team){const u=clamp(s.d+s.dir*(5.6+2.7*p.k+(s.party?0:9)),1,len-1);place(p.w,u,lane(u)+beside(p.k,u,s.dir),s.dir)}
  for(const p of others){const u=t==='cornice'?mid+2.6+1.9*p.k:s.dir>0?len*.68+2.2*p.k:len*.32-2.2*p.k;p.at=u;place(p.w,u,rope?.74:.35,-s.dir)}
  for(const p of queue){const u=s.dir>0?s.d+13+p.j*5.6:s.d-13-p.j*5.6;place(p.w,u,.1,s.dir)}
 }
 function along(w,dt,want,dir,off,o){
  const d=-w.z+dir*1.7;return w.move(dt,want,atan2(curve(d)+lane(clamp(d,0,len))+off-w.x,dir*-1.7),ground,o)
 }
 function render(s,dt,clock,wind,eye,light,span){
  if(!ready)start(s)
  pace+=(clamp((s.d-lastD)*s.dir/max(dt,.001),0,1.6)-pace)*(1-Math.exp(-dt*1.2));lastD=s.d
  grips.length=0
  const party=s.party??1,high=s.i>=5?1:s.i>=3?.55:0,o={high,wind,time:clock},towards=w=>atan2(eye.x-w.x,eye.z-w.z)
  for(const p of team){
   const w=p.w,f=w.figure,u=-w.z,gap=(u-s.d)*s.dir,goal=5.6+2.7*p.k+(party?0:9)
   f.visible=!s.camp&&(p.k<party||!p.k)&&!['ladder'].includes(t)&&u>(rope?-9:.5)&&u<len+(rope?10:.5)
   if(!f.visible&&s.camp)continue
   if(abs(gap-goal)>34){const e=clamp(s.d+s.dir*goal,1,len-1);place(w,e,lane(e)+beside(p.k,e,s.dir),s.dir)}
   // Nobody waits on the ladder: before it they stay here, after it they are across.
   if(t==='bridge'){
    const near=(u-mid)*s.dir;if(near>-8&&near<8.2)place(w,mid+s.dir*(8.4+p.k*1.5),[.95,-1,.9][p.k],-s.dir)
    if((s.d-mid)*s.dir<7){if(near<0)f.visible=near<-9||false;w.move(dt,0,towards(w),ground,o);continue}
   }
   let want=clamp(pace+(goal-gap)*.32,0,1.2),back=gap>goal+9
   if((u-last(p.k,s.dir))*s.dir>0&&!back)want=0
   // On the top each one walks to a place of their own, well apart, and stays there.
   const top=rope&&peak&&s.dir>0&&u>rope.to+.2,[tx,tz]=top?at(last(p.k,1),beside(p.k,len,1)):[0,0],off=top?hypot(tx-w.x,tz-w.z):0
   if(top)want=off>(p.there?.6:.2)?.75:0,p.there=!want
   if(back)want=.8
   // At the end of a section they wait beside the path, not on it.
   p.still=want<.08?p.still+dt:0
   if(p.still>1.6&&hypot(eye.x-w.x,eye.z-w.z)>3)w.hand?.drop(),w.move(dt,0,towards(w),ground,o)
   else if(top)w.move(dt,want,want?atan2(tx-w.x,tz-w.z):PI,ground,o)
   else along(w,dt,want<.08?0:want,back?-s.dir:s.dir,(gap<2.4?.95:0)+beside(p.k,u,s.dir),back?o:hold(w,dt,s.dir,o))
   clear_(w)
  }
  // On the route it is the others who make room for the player.
  if(!s.camp)for(const p of [...team,...others,...queue]){
   const w=p.w;if(!w.figure.visible)continue
   const dx=w.x-eye.x,dz=w.z-eye.z,q=hypot(dx,dz);if(q>.95)continue
   const a=q>.05?dx/q:1,b=q>.05?dz/q:0,k=min(.95-q,dt*1.6);w.x+=(a+.35*(a<0?-1:1))*k;w.z+=b*k;clear_(w);w.figure.position.x=w.x;w.figure.position.z=w.z
  }
  // People going the other way. In the narrow stretch they wait their turn.
  for(const p of others){
   const w=p.w,f=w.figure,u=-w.z,ahead=(u-s.d)*s.dir,open=t!=='cornice'||Object.keys(s.passed).some(q=>q===key(s,mid))
   f.visible=!s.camp&&(t==='cornice'&&s.dir>0||t==='ridge'&&p.k<2)&&p.k<(s.queue??2)&&ahead>-7&&ahead<46&&u>.3
   if(!f.visible)continue
   const lead=others[p.k-1]?.w,room=lead&&p.k?abs(-lead.z-u)>1.5:true
   if(open&&room&&ahead<30)along(w,dt,ahead<4&&ahead>-1?.42:.62,-s.dir,rope?.74:ahead<6?.62:.3,o)
   else w.move(dt,0,atan2(0,s.dir)+.35*sin(p.k*2.1),ground,o)
  }
  for(const p of queue){
   const w=p.w,f=w.figure,u=-w.z,ahead=(u-s.d)*s.dir
   f.visible=!s.camp&&ahead>-5&&u<len+6&&u>-6;if(p.lamp)p.lamp.visible=f.visible&&light.night
   if(!f.visible)continue
   along(w,dt,.24+max(0,9.5+p.j*2.6-ahead)*.35,s.dir,(rope?-.12:0)+.05*sin(p.j*3),hold(w,dt,s.dir,{...o,high:1}));clear_(w)
   if(p.lamp){f.updateMatrixWorld();f.lampAt(p.lamp.position);trail.worldToLocal(p.lamp.position)}
  }
  for(const p of met){
   const w=p.w,f=w.figure,far=hypot(eye.x-w.x,eye.z-w.z);f.visible=far<45;if(p.box)p.box.visible=f.visible;if(!f.visible)continue
   const face=turn(w.yaw,towards(w));p.look+=((far<7?clamp(face,-1,1):-.1)-p.look)*(1-Math.exp(-dt*2.5))
   if(p.box){f.position.set(w.x,p.box.position.y,w.z);f.rotation.y=w.yaw;f.sit(clock,.44,p.look,'seat',0,0,0)}
   else w.move(dt,0,far<6?towards(w):w.yaw,ground,{...o,look:clamp(face,-.6,.6)})
  }
  const calm=light.sky>.10&&wind<.72
  for(const p of crew){
   const w=p.w,f=w.figure,hired=['mingma','pasang','yangjin','nima'].includes(p.name)
   f.visible=!!s.camp&&calm&&!(s.away||[]).includes(p.name)&&(!hired||!s.crew||s.crew.includes(p.name));if(p.box)p.box.visible=f.visible
   if(!f.visible)continue
   const dist=hypot(eye.x-w.x,eye.z-w.z),face=turn(w.yaw,towards(w)),talk=s.talk===p.name,notice=!s.inside&&dist<3.2&&abs(face)<1.9
   if(p.box){f.position.set(w.x,p.box.position.y,w.z);f.rotation.y=w.yaw;p.look=(p.look||0)+((notice||talk?clamp(face,-1.05,1.05):-.25)-(p.look||0))*(1-Math.exp(-dt*3));f.sit(clock,.44,p.look,'seat',0,0,talk&&s.mouth?1:0);continue}
   if(talk||notice&&!p.legs){
    // The body follows only when the head alone cannot reach.
    w.move(dt,0,abs(face)>(talk?.35:.9)?towards(w):w.yaw,ground,{...o,high:0,look:clamp(face,-.9,.9),nod:talk?.03+.05*sin(clock*3.1)*sin(clock*1.3):0,pose:p.job.pose,hold:1,talk:talk&&s.mouth?1:0});continue}
   if(p.legs){
    const [X,Z]=p.legs[0],far=hypot(X-w.x,Z-w.z);p.stuck=far<(p.best??1e9)-.02?0:(p.stuck||0)+dt;p.best=min(p.best??1e9,far)
    if(far<.35||p.stuck>3){p.legs.shift();p.best=1e9;p.stuck=0;if(!p.legs.length)p.legs=null}
    const stop=dist<1.1&&abs(face)<1
    w.move(dt,stop?0:.82+.06*sin(p.k*4),atan2(X-w.x,Z-w.z),ground,{...o,high:0,pose:p.job.pose,hold:p.job.pose==='pot'?1:.85})
    if(clear)[w.x,w.z]=clear(w.x,w.z,.3,p)
    continue}
   if(p.stops.length>1&&(p.wait-=dt)<0){
    p.n=(p.n+1)%p.stops.length;p.wait=34+18*((p.k*7+p.n*3)%4);const [x,d]=p.stops[p.n],x0=w.x-curve(-w.z)
    p.legs=[[clamp(x0,-1.1,1.1),-w.z+.4*Math.sign(d+w.z)],[clamp(x,-.9,.9),d-.4*Math.sign(d+w.z)],[x,d]].map(([x,d])=>at(d,x));continue}
   w.move(dt,0,p.stops[p.n][2],ground,{...o,high:0,look:p.job.look||0,nod:p.job.nod||0,pose:p.job.pose,hold:1})
  }
  for(const p of strangers){
   const w=p.w,f=w.figure,u=-w.z;f.visible=!!s.camp&&calm;if(!f.visible)continue
   if(p.dir>0?u>33:u<-5){p.rest=(p.rest??9)-dt;f.visible=false;if(p.rest<0){p.rest=12+p.k*9;p.dir*=-1;w.yaw+=PI}continue}
   const d=u+p.dir*1.8,gap=hypot(eye.x-w.x,eye.z-w.z),close=gap<(s.talk?3.4:1)&&abs(turn(p.dir>0?PI:0,towards(w)))<(s.talk?1.2:.6)
   w.move(dt,close?0:.95,atan2(curve(d)+(p.dir>0?.85:-.85)-w.x,-p.dir*1.8),ground,{...o,high:0})
   if(!close&&clear)[w.x,w.z]=clear(w.x,w.z,.3,p)
  }
 }
 let clear=null
 const everyone=()=>[...team,...others,...queue,...crew,...strangers,...met].filter(p=>p.w.figure.visible)
 return {render,queue,crew,
  // An arm that is a little too short takes the rope along: it is drawn through the palm.
  holds:()=>grips.map(w=>{const p=w.hand.at??=new T.Vector3();w.figure.palm(w.hand.side,p);const l=p.distanceTo(w.hand.p);if(l>.16)w.hand.p.lerp(p,.25);return {d:w.hand.d,p}}),
  avoid(f){clear=f},bodies:()=>everyone().map(p=>[p.w.x,p.w.z,.30,p]),crewAt:()=>crew.filter(p=>p.w.figure.visible).map(p=>({id:p.name,x:p.w.x,z:p.w.z,yaw:p.w.yaw}))}
}
