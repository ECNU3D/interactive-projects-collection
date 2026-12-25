import {routes,seg,sky} from './expedition.js'
import {worn} from './gear.js'
import {BAG,SUMMIT,at,camps,clamp,crowd,has,load,noise,note,settle,top,bonus,stock} from './campaign.js'
import {encounters,mark,tipFor,firstUp} from './tactics.js'
// Joins the calendar to the first-person climb: what the body, the clothing and
// the stores bring to one section, and what is left of them afterwards.
export function body(c,h){
 const w=k=>worn[k].options[c.worn[k]],gap=Math.max(0,h-c.acc-2000)/1000
 return {pace:(w('boots').move||1)*(has(c,'mingma')?1.04:1)*(.93+c.fit*.0014),drain:(1.22-c.fit*.0036)*(1+gap*.42)*(1+c.cough*.06),
  cold:1/(w('suit').warm*.72+w('boots').warm*.28)**1.35*(1+.12*(c.frost||0)),
  // Climbing without bottled gas depends on how high and how hard the body was prepared.
  thin:clamp(1.18-(c.acc-7000)*.00042-(c.fit-55)*.009,.56,1.3),ice:c.ice*.01*w('tools').climb}
}
const pack=c=>BAG.map(k=>Math.floor((c.pack[k]||0)+.001))
function base(c,i,h){
 const bag=pack(c),wd=at(c,c.day,h),m=body(c,h)
 return {side:c.side,i,seed:c.seed,d:0,x:0,time:0,leg:0,walked:0,stamina:c.stam,cap:top(c),warm:100,oxygen:0,dir:1,peak:false,done:'',passed:{},lamps:{},aid:false,max:routes[c.side][i][2],
  weather:noise(c.seed,'sway',c.day)*7,slips:0,log:[],hour:2,bag,start:[...bag],mod:m,cell:360,flow:0,party:c.crew.length,crew:[...c.crew],wind0:wd.wind,cloud0:wd.cloud,
  // Trained hands get a wider moment to close the gate; trained feet sway less.
  clip:clamp(.085+m.ice*.13+(has(c,'yangjin')?.03:0)-.02*(c.frost||0),.07,.24),sway:clamp(1.5-c.bal*.012-(has(c,'yangjin')?.12:0),.45,1.5),hap:[]}
}
// start: hour of departure. An early start costs sleep, a late one gives some back.
export function approach(c,to,start=5.5){
 const s=base(c,c.camp,camps[c.side][to][1]);s.to=to;s.load=load(c,c.pack,to).mine;s.clock=start*60;s.rate=3.4;s.queue=2;s.stamina=clamp(s.stamina+(start<5?-6:start>8?6:0),10,s.cap)
 s.hap=encounters(c,to);s.word=tipFor(c);if(c.scouted?.[to]){mark(s,c.camp,to);s.calm=true}
 sky(s);return s
}
export const bottlesFor=(c,going)=>Math.max(0,Math.min(2+2*going.length,Math.floor(stock(c).o2+.001)-going.length))
export function push(c,{hour,flow,bottles,going,turn}){
 const day=c.day+1,s=base(c,5,SUMMIT),wd=at(c,day,SUMMIT),late=hour<12
 Object.assign(s,{push:true,clock:(hour+(late?24:0))*60,clock0:(hour+(late?24:0))*60,turn:(turn+24)*60,wind0:wd.wind,cloud0:wd.cloud,rate:c.side==='S'?1.7:1.45,flow,party:going.length,crew:going,going})
 s.bag[0]=Math.max(0,bottles-1);s.oxygen=bottles?100:0;s.bottles=bottles;if(!bottles)s.flow=0
 s.start[0]=0;s.load=4+3.8*Math.min(2,bottles)+(s.bag[1]+s.bag[2])*.08+s.bag[3]*.35
 if(going.includes('nima')){s.bag[3]+=2;s.start[3]+=2}
 s.jam=clamp(crowd(c,day)*({21:.5,23:1,1:.72}[hour]),.03,1);s.queue=Math.round(1+s.jam*3)
 const last=routes[c.side].length-1,kit=worn.mask.options[c.worn.mask],n=k=>noise(c.seed,k,c.day)
 if(bottles&&n('ice')<(c.checked?.16:.52))s.hap.push({i:6,dir:1,d:Math.round(14+n('ice2')*30),id:'mask'})
 if(n('mitt')<(c.checked?.10:.26))s.hap.push({i:last,dir:1,d:Math.round(8+n('mitt2')*14),id:'mitt'})
 if(n('blur')<.22+(c.cough>1?.2:0))s.hap.push({i:6,dir:-1,d:Math.round(30+n('blur2')*20),id:'dizzy'})
 if(s.bag[0]>=2)s.hap.push({i:6,dir:1,d:4,id:'stash'})
 s.spare=!!kit.spare;sky(s);return s
}
// Bring what is left of the climbing bag back into the camp stores.
export function unload(c,s){
 BAG.forEach((k,i)=>{if(i===0&&s.push)return;c.pack[k]=Math.max(0,(c.pack[k]||0)-(s.start[i]-s.bag[i]));s.start[i]=s.bag[i]})
 if(s.frost){c.frost=Math.min(3,(c.frost||0)+s.frost);c.health-=6*s.frost;s.frost=0}
 if(s.push){const used=s.bottles?s.bottles-s.bag[0]-s.oxygen/100:0;c.pack.o2=Math.max(0,(c.pack.o2||0)-used-s.going.length);c.o2used+=used}
 if(s.trash){c.trash=(c.trash||0)+s.trash;s.trash=0}if(s.views){c.morale+=4*s.views;s.views=0}
 c.stam=s.stamina;c.best=Math.max(c.best,s.max);return settle(c)
}
export function home(c,s){
 unload(c,s);c.day++;c.slot=1;c.done={};c.checked=false
 const h=(s.clock-s.clock0)/60
 if(!s.peak){c.stam=Math.min(c.stam,30);c.health-=8;note(c,'冲顶途中折返，最高 '+Math.round(s.max)+' 米');settle(c);return null}
 if(s.going.length)bonus(c,s.going.length)
 const early=firstUp(c,c.day);c.day+=3;c.over='summit'
 const badges=[];if(!s.bottles)badges.push('无氧');if(!c.crew.length)badges.push('无夏尔巴随队');if(early)badges.push('本季最先登顶');if(c.day<=20)badges.push('20 天内完成');if(c.karma||s.aid)badges.push('帮助过别人')
 note(c,'登顶后安全返回');c.result={side:c.side,spent:Math.round(c.spent),days:c.day,badges,o2:s.bottles,crew:c.crew.length,hours:h,slips:s.slips,score:grade(c,s)};return c.result
}
export function grade(c,s){return Math.round(c.health*.4+Math.max(0,30-c.day)*1.2+Math.max(0,24-s.slips*4)+(s.aid||c.karma?12:0)-(c.frost||0)*8)}
export const RESCUE=15000
export function rescued(c,s){
 unload(c,s);c.over='rescue';c.health=Math.min(c.health,20)
 if(!c.kit.insurance){c.spent+=RESCUE;note(c,'高海拔救援，自付 '+RESCUE+' 美元')}else note(c,'高海拔救援，费用由保险承担')
}
export {seg}
