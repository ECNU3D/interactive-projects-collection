import {thaw,soft} from './tactics.js'
import {terrain,snow,crackAt,step,danger,mistAt,roped,ROPE,ROOM} from './roam.js'
// Path index selects a station on the OSM overview, not an exact climbing waypoint.
// Each row defines an independently traversable section. Distance is scaled for play.
export const routes={
S:[
['南坡大本营','昆布冰瀑',5364,5700,18,74,'camp','跟着红旗出发。离开冰碛，进入碎裂的冰塔群。'],
['昆布冰瀑','一号营地',5700,6060,219,82,'bridge','冰面在响。靠近横梯挂上保护扣，用左右移动保持平衡。'],
['西部冰斗','二号营地',6060,6400,363,86,'bowl','雪地反光很强。跟随旗标通过雪盆，留意体力。'],
['洛子壁','三号营地',6400,7100,522,85,'wall','沿固定绳分段上升，遇到锚点时换扣。'],
['黄带 · 日内瓦岩肋','南坳 C4',7100,7920,582,95,'wind','横风会把你推向外侧。阵风时停步稳住，风弱再走。'],
['南坳 · 冲顶夜','阳台',7920,8400,635,88,'night','冲顶开始。跟随头灯，给返程留一瓶氧。'],
['东南脊','南峰',8400,8749,658,78,'ridge','翻过南峰才能看见主峰。留意雪檐的边缘。'],
['希拉里台阶段','珠峰顶',8749,8848.86,671,85,'cornice','在狭脊上给下撤队让行，再通过最后一段。']
],
N:[
['北坡大本营','过渡营地',5200,5800,8,85,'camp','沿着红旗进入绒布谷地。控制步速，保留体力。'],
['东绒布冰川','前进营地',5800,6500,600,90,'glacier','沿蓝冰边缘进入山坳。远处凹陷的雪鞍就是北坳。'],
['北坳冰壁','北坳 C1',6500,7028,832,98,'wall','贴着固定绳上升，遇到锚点时逐段换扣。'],
['大风口','北脊 C2',7028,7790,888,94,'wind','观察飞雪。阵风时停步稳住身体，风弱时再上。'],
['北脊岩带','突击营地 C3',7790,8300,929,94,'ridge','高处的碎岩很难落脚。准备取回托运物资。'],
['黄带 · 第一台阶','东北脊',8300,8550,973,92,'night','夜里岩层看起来很相似。跟紧沿线的红旗。'],
['第二台阶 · 中国梯','岩阶上沿',8550,8610,989,90,'ladder','贴岩上竖梯。抬头检查锚点，抓牢后逐段上攀。'],
['第三台阶','顶峰雪坡',8610,8690,995,78,'cornice','前方有下撤队。注意给对方留出通道。'],
['顶峰雪坡','珠峰顶',8690,8848.86,1000,76,'ridge','最后一段了。登顶以后还要回突击营地。']
]}
export const items=[
 ['备用氧瓶','低于 8% 自动接入',4,2.8,2,'cylinder'],
 ['保温包','恢复 45 点温度',2,1.2,3,'heat'],
 ['能量胶','恢复 48 点体力',1,.25,5,'bolt'],
 ['热姜茶','温度 +25，体力 +16',2,.65,4,'cup'],
 ['路标灯','在冲顶段留灯，照亮回程',1,.4,2,'light']
]
export const preset=[1,1,2,1,1],cost=bag=>bag.reduce((t,n,i)=>t+items[i][2]*n,0),kg=bag=>bag.reduce((t,n,i)=>t+items[i][3]*n,0)
export function create(side,bag,hour=2){
 return {side,initial:[...bag],bag:[...bag],hour,i:0,d:0,x:0,time:0,leg:0,stamina:100,warm:100,oxygen:100,dir:1,peak:false,done:'',passed:{},lamps:{},aid:false,max:routes[side][0][2],weather:Math.random()*7,seed:Math.floor(Math.random()*1e9),slips:0,alarm:false,log:[]}
}
export const seg=s=>routes[s.side][s.i]
export const field=s=>{const r=seg(s);return terrain(s.seed||0,s.side,s.i,r[6],r[5])}
export const altitude=s=>s.place?s.place.from+(s.place.to-s.place.from)*(s.place.track?(s.d-s.place.track[0])/(s.place.track[1]-s.place.track[0]):s.d/seg(s)[5]):seg(s)[2]+(seg(s)[3]-seg(s)[2])*s.d/seg(s)[5]
export const high=s=>s.i>=5
export const clamp=(x,l,h)=>Math.max(l,Math.min(h,x))
// Breathing: litres per minute against pace, effort and cold.
export const flows=[0,1,2,4]
const pace={0:.74,1:.90,2:1,4:1.13},effort={0:2.3,1:1.45,2:1,4:.76}
export const breathing=s=>s.iced||!(s.oxygen>0)?0:s.flow
export const litres=s=>12*s.oxygen+1200*s.bag[0]
export const hoursLeft=s=>s.flow?litres(s)/60/s.flow:Infinity
export function feature(s){
 const own=route(s);if(!s.hap)return own
 return own.concat(s.hap.filter(h=>h.i===s.i&&h.dir===s.dir).map(h=>[h.d,h.id]))
}
function route(s){
 let t=seg(s)[6],mid=seg(s)[5]/2
 if(t==='bridge')return [[mid-6,'bridge'],[mid+6,'exit']]
 if(t==='ladder')return [[mid-6,'ladder'],[mid,'clip'],[mid+6,'exit']]
 if(t==='wall')return [[20,'clip'],[45,'clip'],[70,'clip']]
 if(t==='wind')return [[32,'shelter']]
 if(t==='cornice')return [[mid,'yield']]
 if(t==='night')return [[34,'beacon']]
 if(t==='bowl'||t==='glacier')return [[41,'detour']]
 return []
}
export const gust=s=>seg(s)[6]==='wind'&&(!s.solo||s.air.wind>.25)&&Math.sin(s.time*.59+s.weather)>.41
export const onSpan=s=>['bridge','ladder'].includes(seg(s)[6])&&Math.abs(s.d-seg(s)[5]/2)<6
export const key=(s,d)=>s.i+'/'+s.dir+'/'+d
export function advance(s){
 if(s.dir<0&&s.i===5){s.done=s.peak?'登顶并安全返营':'主动折返 · 安全返营';return}
 if(s.dir<0&&s.i===0){s.done='主动折返 · 安全返营';return}
 if(s.dir>0&&s.i===routes[s.side].length-1){s.peak=true;s.dir=-1}
 else {s.i+=s.dir;s.d=s.dir===1?0:seg(s)[5]}
 s.x=0;s.leg=0;s.drop=null;s.nextDrop=undefined
 if(s.dir===1&&s.i<=5&&!s.mod){
 s.stamina=100;s.warm=100
 if(s.i===5){s.oxygen=100;s.bag[2]++;s.bag[3]++}
 }
}
export function use(s,i){
 if(!s.bag[i])return false
 if(i===4){if(s.lamps[s.i]!==undefined)return false;s.lamps[s.i]=s.d}
 s.bag[i]--
 const heat=s.mod?{1:38,3:22}:{1:45,3:25},fuel=s.mod?{2:26,3:10,5:22}:{2:48,3:16}
 if(i===0)s.oxygen=100
 if(heat[i])s.warm=Math.min(100,s.warm+heat[i])
 if(fuel[i])s.stamina=Math.min(s.cap||100,s.stamina+fuel[i])
 if(i===5){s.warm=Math.min(100,s.warm+15);s.sick=false}
 if(i===6){s.cell=360;s.dark=false}
 if(i===7)s.bare=false
 return true
}
export function pass(s,minutes){
 // Standing still for a while: a queue, a repair, a rest.
 s.clock+=minutes
 if(high(s)&&s.flow&&!s.iced)spendOxygen(s,minutes)
 s.warm-=minutes*(.17+.25*(s.air?.wind||0))*s.mod.cold;s.stamina=clamp(s.stamina+minutes*.05,0,s.cap)
}
function spendOxygen(s,minutes){
 s.oxygen-=minutes*s.flow/12
 while(s.oxygen<=0&&s.bag[0]){s.bag[0]--;s.oxygen+=100;s.swap=true}
 s.oxygen=Math.max(0,s.oxygen)
}
// The afternoon belongs to the wind.
export function sky(s){
 const h=s.clock/60-(s.push?24:0),late=s.push?clamp((h-10.5)/5,0,1):clamp((h-12)/6,0,1)*.4
 s.air={wind:clamp((s.wind0*(1+.95*late)-10)/72,0,1),cloud:clamp(s.cloud0+.75*late,0,1)};s.kmh=Math.round(s.wind0*(1+.95*late))
}
function climb(s,dt,moving,rush,deep){
 const m=s.mod,[,,,,,,t]=seg(s),up=high(s),b=up?breathing(s):2,span=onSpan(s)
 const fast=rush&&s.stamina>20&&!span&&t!=='wall',minutes=dt*s.rate
 let speed=1.05*m.pace*(1-Math.min(.26,Math.max(0,s.load-4)*.011))*(fast?1.25:1)*(s.dir<0?1.18:1)*pace[b]
 s.clock+=minutes;sky(s)
 const hour=s.clock/60%24,night=hour<4.8||hour>18.9
 if(night&&!s.dark){s.cell-=minutes;if(s.cell<=0){if(s.bag[6]){use(s,6);s.bag[6]=Math.max(0,s.bag[6]);s.log.push('更换头灯电池')}else s.dark=true}}
 if(night&&s.dark)speed*=.58
 if(s.stamina<12)speed*=.6
 const drain=(fast?.62:.2)*effort[b]*m.drain*(1+Math.max(0,s.load-6)*.02)*(s.dir<0?.82:1)*(up?1.32:1.05)*(up&&!b?m.thin??1:1)*(1+1.25*deep)
 s.stamina=clamp(s.stamina+dt*(moving?-drain:gust(s)?.08:(up?[.10,.18,.26,,.34][b]:.62)),0,s.cap)
 if(s.warm<22&&(s.chill=(s.chill||0)+dt)>30&&(s.frost||0)<2){s.chill=0;s.frost=(s.frost||0)+1;s.bite=true}
 s.warm-=dt*((up?.17:.13)+.30*s.air.wind+(night?.05:0)+(b?0:.15*(m.thin??1))+(s.stamina<=0?.30:0)+(moving?0:.05))*m.cold*(s.bare?1.4:1)
 if(up&&s.flow&&!s.iced)spendOxygen(s,minutes)
 return speed
}
// yaw: angle between the view and the valley. The defaults walk along the valley.
export function tick(s,dt,forward,lateral,rush=false,yaw=0){
 let [,,,h,,len,t]=seg(s),span=onSpan(s),wind=gust(s),moving=Math.hypot(forward,span?0:lateral)>.04
 const g=field(s),deep=span?0:snow(g,t,s.x,s.d),mist=mistAt(g,s.d);s.deep=deep;s.mist=mist
 let fast=rush&&s.stamina>20&&!span&&t!=='wall'
 let speed=s.mod?0:(1.02-Math.min(.2,kg(s.bag)*.014))*(fast?1.27:1)*(s.dir===-1?1.08:1)
 if(s.mod)speed=climb(s,dt,moving,rush,deep)
 if(s.mod&&soft(s)&&!s.push)speed*=t==='bowl'||t==='glacier'||t==='bridge'?.94-.1*deep:1
 speed*=(1-.44*deep)*(1-.22*mist)
 if(span||t==='wall')speed*=.81
 if(wind)speed*=.52
 if(s.stamina<15&&!s.mod)speed*=.62
 s.time+=dt;s.leg+=dt
 if(!s.mod){
 s.stamina=clamp(s.stamina+dt*(moving?-(fast?.82:(high(s)?.185:.35)):.82),0,100)
 s.warm-=dt*((high(s)?.185:.23)+(wind?.44:0)+(s.dir<0&&s.hour===4?.055:0))
 if(high(s))s.oxygen=Math.max(0,s.oxygen-dt*(moving?.255:.16)*(fast?1.26:1))
 if(!s.oxygen)s.warm-=dt*.85
 if(s.oxygen<8&&s.bag[0]){use(s,0);s.log.push('已接入备用氧瓶');return 'oxygen'}
 }else if(s.swap){s.swap=false;return 'oxygen'}
 else if(s.bite){s.bite=false;return 'frost'}
 // Emergency medicine buys one more chance.
 if(s.warm<=0&&s.mod&&s.bag[5]){use(s,5);s.warm=34;s.stamina=Math.max(s.stamina,24);s.log.push('使用急救药品');return 'saved'}
 if(s.warm<=0){s.done=s.oxygen?'失温 · 结束远征':'缺氧失温 · 结束远征';return 'fail'}
 const orig=s.d,gap=span&&t==='bridge',to=step(s,t,len,g,{dt,speed,forward,lateral,yaw,span})
 let next=to.d;const headway=(next-orig)*s.dir>0
 s.x=to.x+dt*((gap?lateral*.49:0)+(wind&&moving?.83*(s.sway||1):0)+(gap&&moving?.125*(s.sway||1)*Math.sin(s.time*1.55+s.weather)+.043:0))
 const limit=gap?.29:g.reach,fall=gap||wind||t==='cornice'||t==='ridge'||s.x>0&&(t==='night'||t==='wind')
 if(Math.abs(s.x)>limit&&fall){
 s.x=0;s.slips++;s.stamina=Math.max(0,s.stamina-9);s.warm-=4;return 'slip'}
 s.x=clamp(s.x,-limit,limit)
 // The rope runs at hip height: nobody walks through it.
 const line=s.solo?null:roped(t,len,s.i===routes[s.side].length-1);if(line&&next<line.to+.3)s.x=Math.max(s.x,ROOM-ROPE)
 if(t==='ladder'&&span)s.x=0
 if(s.mod&&g.open&&!span){
  // The wide crevasse can only be crossed on the ladder.
  const mid=len/2
  if(t==='bridge'&&Math.abs(next-mid)<6.4&&Math.abs(orig-mid)>=6){
   if(Math.abs(s.x)>.85){s.d=mid+Math.sign(orig-mid)*6.4;return 'edge'}
   s.x=clamp(s.x,-.24,.24)
  }
  const c=crackAt(g,s.x,next)
  if(c&&!s.passed['crack'+s.i+'/'+c.k]){s.passed['crack'+s.i+'/'+c.k]='open';s.slips++;s.x-=c.s*.2;return {id:'crevasse',crack:c}}
 }
 if(s.mod){const e=danger(s,t,g,dt,moving,s.push?1:thaw(s)*(s.calm?.6:1));if(e){s.d=next;if(e==='hit'){s.stamina=Math.max(0,s.stamina-13);s.warm-=5;s.slips++}return e}}
 for(let [d,id] of feature(s)){
 if(s.passed[key(s,d)]||!headway)continue
 if((orig-d)*s.dir<=0&&(next-d)*s.dir>=0){
 s.d=d;if(!g.open||t==='bridge')s.x=0
 return {id:s.dir<0&&id==='exit'?'ladder':(s.dir<0&&['ladder','beacon'].includes(id)?(id==='ladder'?'exit':'rescue'):id),d}
 }}
 s.d=next;s.max=Math.max(s.max,altitude(s))
 if(headway&&(s.dir>0?s.d>=len:s.d<=0))return 'end'
 return null
}

// The turn that keeps to the flags, for walking by itself.
export function steer(s,ahead=2.6){
 const g=field(s),len=seg(s)[5];if(!g.open)return Math.atan2(s.dir*s.x*.6,ahead)
 return Math.atan2(-s.dir*(g.lane(clamp(s.d+s.dir*ahead,0,len))-s.x),ahead)
}
// Things lying about off the route. Returns what happened, or null.
export const foundKey=(s,f)=>'find'+s.i+'/'+f.k
export function nearFind(s,r=1.7){
 for(const f of field(s).finds)if(!s.passed[foundKey(s,f)]&&Math.hypot(f.x-s.x,f.d-s.d)<r)return f
 return null
}
export function take(s,f){
 s.passed[foundKey(s,f)]=true
 if(f.kind==='cache'){const i={gel:2,tea:3,heat:1}[f.gift];s.bag[i]+=f.gift==='gel'?2:1;return f.gift}
 if(f.kind==='bottle'){s.trash=(s.trash||0)+1;s.load+=1.6;return 'bottle'}
 if(f.kind==='shelter'){pass(s,15);s.stamina=Math.min(s.cap||100,s.stamina+14);s.warm=Math.min(100,s.warm+10);return 'shelter'}
 s.views=(s.views||0)+1;return 'view'
}
// Feel for hollow snow with the pole: opens every crevasse within reach.
export function probe(s,yaw=0){
 pass(s,2);s.stamina=Math.max(0,s.stamina-1);const g=field(s);let n=0
 for(let r=.4;r<=5;r+=.2)for(let a=-.7;a<=.7;a+=.1){
  const c=crackAt(g,s.x+r*(-Math.sin(yaw+a)*s.dir),s.d+r*Math.cos(yaw+a)*s.dir,.12)
  if(c&&!s.passed['crack'+s.i+'/'+c.k]){s.passed['crack'+s.i+'/'+c.k]='seen';n++}
 }
 return n
}
