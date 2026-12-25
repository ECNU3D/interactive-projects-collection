import {noise} from './campaign.js'
// Where a walker can go on one section, apart from drawing it. Lateral position
// x is measured from the middle of the valley (+ right, looking up the route), d
// along it. The flagged route wanders differently in every expedition.
const {sin,cos,abs,min,max,PI,hypot,atan2}=Math,clamp=(x,l,h)=>max(l,min(h,x)),ease=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)}
export const middle=(t,d)=>t==='ladder'||t==='bridge'?0:sin(d*.128)*1.28+sin(d*.32)*.24
export const bearing=(t,d)=>atan2(middle(t,d+1)-middle(t,d-1),2)
// Open ground: free to roam this far to both sides. Elsewhere a fixed rope holds
// the climber within reach of the line.
export const open={camp:13,bowl:13,glacier:12,bridge:11},tether={ladder:2.2,wall:1.9,wind:1.7,night:2.2,ridge:1.7,cornice:1.05}
// The fixed rope of a section: how far to the left of the middle it runs, and where
// it begins and ends. On the last section it stops at a picket below the top.
export const ROPE=.58,ROOM=.34
export const roped=(t,len,last=false)=>['ladder','wall','wind','night','ridge','cornice'].includes(t)?{from:-12,to:last?6*Math.floor((len-3.5)/6):len+12}:null
const wander={camp:2.4,bowl:3,glacier:1.6,bridge:1.2}
const cracksIn={bowl:6,glacier:8,bridge:8},findsIn={camp:3,bowl:4,glacier:3,bridge:2}
const cache=new Map()
export function terrain(seed,side,i,t,len){
 const key=[seed,side,i,t,len].join();if(cache.has(key))return cache.get(key)
 if(cache.size>12)cache.clear()
 const r=(...k)=>noise(seed,side,i,...k),amp=wander[t]||0,mid=len/2,p=r('a')*6.3,q=r('b')*6.3,sign=r('c')<.5?-1:1
 const lane=d=>amp?amp*sign*ease(t==='camp'?33:3,t==='camp'?46:15,d)*ease(3,14,len-d)*(t==='bridge'?ease(7.5,17,abs(d-mid)):1)*(.68*sin(d*.105+p)+.42*sin(d*.23+q)):0
 // Hidden crevasses start a safe distance from the flags and run outwards.
 const cracks=[],n=cracksIn[t]||0
 for(let k=0;k<n;k++){
  const d=8+(k+.15+.7*r('d',k))*(len-16)/n;if(t==='bridge'&&abs(d-mid)<9)continue
  const s=r('s',k)<.5?-1:1,from=1.5+1.5*r('f',k),long=3+5.5*r('l',k)
  cracks.push({k,d,s,from,long,w:.42+.5*r('w',k),tilt:(r('t',k)-.5)*.7,x:lane(d)+s*from})
 }
 const finds=[],kinds={camp:['view','bottle','cache'],bowl:['cache','shelter','bottle','view'],glacier:['cache','bottle','view'],bridge:['view','bottle']}[t]||[]
 for(let k=0;k<(findsIn[t]||0);k++){
  let d=(t==='camp'?42:10)+(k+.2+.6*r('fd',k))*(len-(t==='camp'?50:20))/kinds.length;if(t==='bridge'&&abs(d-mid)<11)d+=d<mid?-9:9
  const s=r('fs',k)<.5?-1:1;let x=lane(d)+s*(3.4+4.2*r('fx',k))
  for(const c of cracks)if(abs(c.d-d)<2.4&&c.s===s)d=c.d+(d<c.d?-2.6:2.6)
  finds.push({k,kind:kinds[k],x:clamp(x,-open[t]+2,open[t]-2),d,gift:['gel','tea','heat'][Math.floor(r('g',k)*3)]})
 }
 const mist=['bowl','glacier','wind'].includes(t)&&r('mist')<.42?{from:14+r('m1')*(len-50),long:16+r('m2')*12}:null
 const out={lane,cracks,finds,mist,open:!!open[t],reach:open[t]||tether[t]||2};cache.set(key,out);return out
}
// Distance from the marked route, and how deep the snow is there (0 packed, 1 deep).
export const off=(g,x,d)=>x-g.lane(d)
export function snow(g,t,x,d){
 if(!g.open)return 0
 const a=abs(off(g,x,d));return ease(.8,3.4,a)*(t==='camp'?.35:.82+.18*sin(x*1.3+d*.7))
}
export function crackAt(g,x,d,pad=0){
 for(const c of g.cracks){
  const u=(x-c.x)*c.s;if(u<-pad||u>c.long+pad)continue
  const taper=min(1,(u+pad)/.5,(c.long+pad-u)/.5);if(abs(d-c.d-c.tilt*u)<c.w*.5*taper+pad)return c
 }
 return null
}
// Move by one step. a: angle between the view and the valley, + is left.
export function step(s,t,len,g,{dt,speed,forward,lateral,yaw,span}){
 if(span)return {d:clamp(s.d+dt*speed*forward*s.dir,0,len),x:s.x}
 const l=clamp(hypot(forward,lateral),0,1)/(hypot(forward,lateral)||1),slow=forward<0?.72:1
 const f=forward*l*slow,r=lateral*l*(g.open?.82:1.2)
 return {d:clamp(s.d+dt*speed*(s.dir*f*cos(yaw)+r*sin(yaw)),0,len),x:s.x+dt*(speed*(r*cos(yaw)-s.dir*f*sin(yaw)))}
}
// Ice falling from the seracs, or stones on the face: a warning, then an impact.
export function danger(s,t,g,dt,moving,rate=1){
 if(!['glacier','bridge','wall','wind'].includes(t)||!moving&&!s.drop)return null
 if(s.drop){
  s.drop.t-=dt;if(s.drop.t>0)return null
  const q=s.drop;s.drop=null;s.nextDrop=26+noise(s.seed,'gap',s.i,s.falls)*34
  return hypot(q.x-s.x,q.d-s.d)<q.r+.28?'hit':'miss'
 }
 s.nextDrop=(s.nextDrop??16+noise(s.seed,'first',s.i,s.dir)*24)-dt*rate
 if(s.nextDrop>0)return null
 s.falls=(s.falls||0)+1;const n=k=>noise(s.seed,'drop',s.i,s.falls,k),near=n('near')<.62
 s.drop={t:3,r:.95+n('r')*.45,x:clamp(s.x+(near?(n('x')-.5)*.8:(n('x')<.5?-1:1)*(1.9+n('y')*2)),-g.reach,g.reach),d:s.d+s.dir*(near?1.2+n('d')*1.2:2+n('d')*5)}
 return 'drop'
}
export const mistAt=(g,d)=>g.mist?ease(0,5,d-g.mist.from)*ease(0,5,g.mist.from+g.mist.long-d):0
export {clamp,ease,PI}
