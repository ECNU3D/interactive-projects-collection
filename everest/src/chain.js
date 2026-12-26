import {routes} from './expedition.js'
import {middle} from './roam.js'
// The solo climb is one line from the foot of the ice to the top. Only one section is
// loaded at a time, but the ground on both sides of a join is made of the two that meet
// there, the same way whichever of them is loaded. So nothing changes at the join itself.
const {sin,cos,abs,min,max,exp,PI}=Math,clamp=(x,l,h)=>max(l,min(h,x)),ease=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)}
export const steepness={camp:.054,bowl:.09,glacier:.12,wall:.94,ladder:.18,ridge:.29,cornice:.23,night:.31,bridge:.08,wind:.19}
const START=-42,WIDE=65,JOIN=9,TURN=21 // metres to each side over which the ground changes, and the view turns
export const wrapped=a=>{while(a>PI)a-=2*PI;while(a<-PI)a+=2*PI;return a}
function piece(p,off,own){
 const [,,,,loc,len,t]=routes[p.side][p.i],slope=steepness[t],seed=loc*217+533,peak=p.i===(p.side==='N'?8:7)
 const ice=['glacier','bridge','wall'].includes(t),exposed=['ladder','wind','ridge','night','cornice'].includes(t),rock=t==='camp'||t==='ladder'||t==='night'
 // The random numbers of a section start with one for every point of its ground.
 let r=seed;const count=WIDE*((len+53-START)*4+1),grain=new Float32Array(count)
 for(let k=0;k<count;k++){r=Math.imul(r,1664525)+1013904223>>>0;grain[k]=-.08+.16*(r/4294967296)}
 const height=d=>d*slope-(peak?max(0,d-len+2)*.34+max(0,d-len-1)*1.25:0)+.17*sin(d*.28)+.069*cos(d*.58)
 const beside=(x,d)=>{
  const a=abs(x),margin=max(0,a-(exposed?1.12:2.25)),ripples=.29*sin(x*1.5+d*.82)+.14*sin(3*x-d*1.36)+.075*cos(x*9+d*4.35)+.04*sin(24*x-d*8)
  let out=exposed?(x>0?-margin*1.75:margin*(t==='ridge'?-.95:1.22)):margin*(.07+.065*cos(d*.17))
  // The wall beside the rock slope gets lower towards the top, or it would stand above the summit.
  if(t==='night'&&x<0)out=out*(.5-.4*ease(0,40,d))-max(0,-x-11)*1.5
  // Seen from the open face, the outer side of a gully falls away instead of ending in the air.
  if(t==='wall'&&x>7)out-=(x-7)*1.9
  if(peak){const k=clamp((d-len+16)/7,0,1);out+=(-max(0,a-2)*1.6-out)*k}
  return out+ripples*min(1,a*.31+.085)
 }
 const bank=(x,d)=>{if(!ice)return 0;const b=clamp((abs(x)-.46)*1.1,0,1);return b*(.101+.126*sin(x*3+d*.92)+.079*cos(4.7*x+d*2.5))+.065*b*abs(sin(x*13+d*7)*cos(d*1.64+x))}
 const tint=(x,d,i)=>{
  const row=Math.round((d-START)*4),n=grain[row*WIDE+i]??0
  let mix=clamp((rock?.7:.025)+.25*sin(d*.35+x)*cos(d*.89-x*.7)+n+(exposed?min(1,abs(x)*.2):0),0,1)
  if(!rock)mix=clamp((mix-(exposed?.56:.34))*(exposed?1.5:.5),0,.8);return mix
 }
 return {...p,key:p.side+p.i,own,off,t,len,slope,peak,ice,exposed,rock,mid:len/2,height,beside,bank,tint,after:r}
}
// place: the section as the climb uses it, and in `legs` all of them in order, this one at number n.
export function link(s){
 const [a,b]=s.place.track,me=piece({side:s.side,i:s.i,rocks:s.place.rock},0,true),row=q=>({side:q.scene[0],i:+q.scene[1],rocks:q.rock})
 // Every section that the loaded ground reaches, each with the place where it begins and ends here.
 const {legs,n:k0}=s.place,all=[me];me.a=k0?a:-1e9;me.b=k0<legs.length-1?b:1e9
 for(let k=k0-1,d=a;k>=0&&d>START-JOIN;k--){const [f,t]=legs[k].track,q=piece(row(legs[k]),d-t);q.b=d;d-=t-f;q.a=k?d:-1e9;all.unshift(q)}
 for(let k=k0+1,d=b;k<legs.length&&d<me.len+53+JOIN;k++){const [f,t]=legs[k].track,q=piece(row(legs[k]),d-f);q.a=d;d+=t-f;q.b=k<legs.length-1?d:1e9;all.push(q)}
 const share=(q,d,w=JOIN)=>ease(-w,w,d-q.a)-ease(-w,w,d-q.b)
 const sum=(f,d,w)=>{let t=0;for(const q of all){const k=share(q,d,w);if(k>0)t+=k*f(q,d-q.off)}return t}
 // Heights are added up along the line: a mixture of two slopes, not of two heights.
 const n=(me.len+53-START)*4+9,line=new Float32Array(n),H=.25
 for(let j=1;j<n;j++){const d=START+(j-.5)*H;line[j]=line[j-1]+sum((q,e)=>q.height(e+H/2)-q.height(e-H/2),d)}
 const read=d=>{const x=clamp((d-START)/H,0,n-1.001),j=x|0;return line[j]+(line[j+1]-line[j])*(x-j)},c=(a+b)/2,shift=me.height(c)-read(c)
 // The loaded ground ends in a rounded edge, not in a straight cut against the sky.
 const far=me.len+53-20,back=START+14,height=d=>read(d)+shift+(d<START?(d-START)*all[0].slope:0)-.07*max(0,d-far)**2-.06*max(0,back-d)**2
 return {all,me,a,b,share,height,
  ground:(x,d)=>height(d)+sum((q,e)=>q.beside(x,e),d),bank:(x,d)=>sum((q,e)=>q.bank(x,e),d),
  tint:(x,d,i)=>sum((q,e)=>q.tint(x,e,i),d),cold:d=>sum(q=>q.ice?1:0,d),
  curve:d=>sum((q,e)=>middle(q.t,e),d),slope:d=>sum(q=>q.slope,d),wall:d=>sum(q=>q.t==='wall'?1:0,d),
  // Which of the stones belong here: fewer and fewer of the one, more and more of the other.
  keep:(q,d,k)=>{const w=share(q,d,JOIN*.8),h=abs(sin(k*12.9898+q.off%1+q.len*78.233)*43758.5453)%1;return h<w}}
}
// The far mountains move with the climber, from the place where a section begins to that of the next.
export function journey(s,mountains){
 const tracks=q=>window.ROUTES[q.scene[0]].paths.flat(),loc=q=>routes[q.scene[0]][+q.scene[1]][4]
 const at=q=>q.at||tracks(q)[loc(q)],face=q=>{
  if(q.at&&q.look)return Math.atan2(q.look[0]-q.at[0],q.at[1]-q.look[1])
  const l=tracks(q),o=l[loc(q)],n=l[min(l.length-1,loc(q)+18)];return Math.atan2(n[0]-o[0],o[1]-n[1])
 }
 const {legs,n:k0,track:[a,b]}=s.place,own=legs[k0],last=legs[k0-1],next=legs[k0+1],from=at(own),to=next?at(next):own.end||from,yaw=face(own),before=last&&wrapped(face(last)-yaw),after=next&&wrapped(face(next)-yaw)
 const y0=mountains.height(from)+100,y1=next?mountains.height(to)+100:8878.86,N=24
 // Never through a ridge on the way: the straight line, lifted where the ground comes close.
 const lift=Array.from({length:N+1},(_,k)=>{const u=k/N,p=[from[0]+(to[0]-from[0])*u,from[1]+(to[1]-from[1])*u];return max(0,mountains.top(p)+(next?70:70-40*u)-(y0+(y1-y0)*u))*sin(PI*u)**.5})
 const soft=lift.map((_,k)=>max(...[-2,-1,0,1,2].map(j=>(lift[k+j]||0)*exp(-j*j*.18))));soft[0]=soft[N]=0
 return {from,to,at(d){
  const u=clamp((d-a)/(b-a),0,1),k=min(N-1,Math.floor(u*N)),f=u*N-k
  return {x:from[0]+(to[0]-from[0])*u,z:from[1]+(to[1]-from[1])*u,y:y0+(y1-y0)*u+soft[k]+(soft[k+1]-soft[k])*f,
   yaw:yaw+(last?before*(1-ease(-TURN,TURN,d-a)):0)+(next?after*ease(-TURN,TURN,d-b):0)}
 }}
}
