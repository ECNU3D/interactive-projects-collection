import {worn,supplies,crew,extras,bill,stockKg,wornKg,BONUS,BUDGET} from './gear.js'
import {work,news,goingOn,tired,askStop} from './tactics.js'
// Expedition calendar: weather, acclimatization, stores and the days in camp.
// No DOM and no Math.random(), so a season can be replayed from its seed.
export const clamp=(x,l,h)=>Math.max(l,Math.min(h,x))
const {round,max,min,exp,floor,ceil}=Math
export function noise(...keys){
 let h=2166136261
 for(const k of keys.join('|')){h^=k.charCodeAt(0);h=Math.imul(h,16777619)}
 h^=h>>>13;h=Math.imul(h,1274126177);h^=h>>>16;h=Math.imul(h,2246822519);h^=h>>>13
 return (h>>>0)/4294967296
}
const bell=(...k)=>noise(...k,'a')+noise(...k,'b')+noise(...k,'c')+noise(...k,'d')-2
// Index = route section that starts at this camp. null: walked through without stopping.
export const camps={
 S:[['南坡大本营',5364],null,['一号营地',6060],['二号营地',6400],['三号营地',7100],['南坳四号营地',7920]],
 N:[['北坡大本营',5200],['过渡营地',5800],['前进营地',6500],['北坳一号营地',7028],['北脊二号营地',7790],['突击营地',8300]]
}
export const SEASON={S:28,N:31},SUMMIT=8848.86
export const dateOf=day=>{const d=new Date(Date.UTC(2026,4,1+day));return (d.getUTCMonth()+1)+' 月 '+d.getUTCDate()+' 日'}
export const slots=['上午','下午','晚上']

// Jet stream over the summit: strong in early May, displaced north for a while
// when the monsoon builds, then unsettled again.
export function season(seed,side){
 const middle=16+noise(seed,'mid')*7,width=3.4+noise(seed,'width')*2.4,second=noise(seed,'two')<.45?middle+7+noise(seed,'gap')*3:-9
 const days=[];let drift=0,snow=0
 for(let d=0;d<48;d++){
  drift=drift*.62+bell(seed,'jet',d)*17
  if(snow>0)snow--;else if(noise(seed,'snow',d)<.13)snow=1+floor(noise(seed,'len',d)*2.7)
  const lull=66*exp(-(((d-middle)/width)**2))+48*exp(-(((d-second)/2.1)**2))
  const wind=clamp(94-lull-(d>10?6:0)+drift+(snow?13:0),8,135)
  days.push({wind,snow:snow?1+floor(noise(seed,'depth',d)*2.4):0,cold:bell(seed,'cold',d)*5})
 }
 // Rope teams need calm-enough days above the South Col.
 let work=0,ropes=0
 for(let d=6;d<48;d++){if(days[d].wind<82&&!days[d].snow)work++;if(work>=4){ropes=d+1;break}}
 return {days,ropes:max(9,ropes)}
}
const share=alt=>clamp(.20+.80*((alt-5200)/3650)**1.5,.2,1)
export function at(c,day,alt){
 const w=c.sky.days[clamp(day,0,47)]
 return {wind:round(w.wind*share(alt)),snow:w.snow,temp:round(-4-(alt-5300)*.0072+w.cold-(w.snow?2:0)),cloud:w.snow?1:w.wind>85?.25:.06}
}
export const has=(c,id)=>c.crew.includes(id)
export function forecast(c,ahead,alt){
 const real=at(c,c.day+ahead,alt)
 const q=(c.kit.forecast?.5:1)*(has(c,'mingma')?.72:1)
 const err=ahead*q
 const wind=max(3,round(real.wind+bell(c.seed,'fc',c.day,ahead)*13*err*share(alt)**.5))
 const miss=noise(c.seed,'fs',c.day,ahead)<err*.075
 return {...real,wind,snow:miss?(real.snow?0:1):real.snow,sure:clamp(round(100-err*13),35,100)}
}
// 0 go, 1 risky, 2 closed
export function verdict(w,summit=false){
 const [a,b]=summit?[42,62]:[40,62]
 if(w.wind>=b||w.snow>=3||summit&&w.snow>=2)return 2
 return w.wind>=a||w.snow?1:0
}
export function begin(plan,seed){
 const c={v:10,side:plan.side,seed,worn:{...plan.worn},base:{...plan.stock},pack:{},kit:{...plan.kit},crew:[...plan.crew],
  spent:bill(plan),plan:JSON.parse(JSON.stringify(plan)),day:0,slot:0,camp:0,acc:5450,fit:50,ice:20,bal:20,
  morale:72,health:100,stam:92,cough:0,hauled:0,haulKg:0,closed:-1,budget:BUDGET,bond:{},talk:{},done:{},once:{},log:[],best:0,o2used:0,checked:false,order:[],waited:0,over:null,phase:'camp',tire:{},orders:{},did:{},scouted:{},shift:{},heard:{},met:{},frost:0,intel:-1,visited:{0:true}}
 c.sky=season(seed,plan.side);note(c,'抵达'+camps[c.side][0][0]);return c
}
export function note(c,text){c.log.push([c.day,text])}
export const stock=c=>c.camp?c.pack:c.base
export const alt=c=>camps[c.side][c.camp][1]
export const place=c=>camps[c.side][c.camp][0]
export const heads=c=>1+c.crew.length
export const top=c=>clamp(round(100-c.cough*9-(100-c.health)*.45),25,100)
export const capacity=c=>14+c.crew.reduce((t,id)=>t+round(crew[id].carry*(1-tired(c,id)*.005)),0)+round((c.fit-50)*.06)
export const next=c=>{let i=c.camp+1;while(!camps[c.side][i])i++;return i}
export function load(c,pack=c.pack,to=next(c)){
 // Loads left at a higher camp during a rotation do not have to be carried again.
 const early=c.hauled>=to?Math.min(c.haulKg,stockKg(pack)*.7):0
 const kg=stockKg(pack)-early+wornKg(c.worn),cap=capacity(c),trips=max(1,ceil((kg-.01)/cap))
 const mine=max(5,min(24,kg/trips-(cap-14)))
 return {kg,cap,trips,mine,early}
}
export const eats=c=>heads(c)*(has(c,'nima')?.8:1)
export const burns=c=>heads(c)*.21*(has(c,'nima')?.85:1)
export function daysLeft(c,s=stock(c)){return {food:(s.food||0)*5/eats(c),gas:c.camp?(s.gas||0)/burns(c):99}}
function take(s,k,n){s[k]=max(0,(s[k]||0)-n);if(s[k]<.001)s[k]=0}
export function night(c){
 const h=alt(c),s=stock(c),w=at(c,c.day,h),out=work(c),moral=c.morale
 c.waited++
 if((s.food||0)*5>=eats(c)-.01)take(s,'food',eats(c)/5)
 else{take(s,'food',99);c.health-=7;c.morale-=9;c.stam-=12;out.push('口粮吃完了，大家饿着睡下。')}
 if(c.camp){const g=burns(c)*(w.snow?1.25:1);if((s.gas||0)>=g-.01)take(s,'gas',g);else{take(s,'gas',99);c.health-=8;c.stam-=10;out.push('气罐用完，没法融雪烧水，全队缺水。')}}
 let breath=0
 if(h>7000&&worn.mask.options[c.worn.mask].flow&&c.sleepO2!==false&&(s.o2||0)>=.2){take(s,'o2',.2);c.o2used+=.2;breath=900}
 const gap=h-breath-c.acc
 if(gap>250){const hurt=(gap-250)/1000*15;c.health-=hurt;c.stam-=hurt*.6;if(hurt>5)out.push('海拔超出身体的适应范围，头痛，几乎没睡着。')}
 c.acc+=gap>0?clamp(150-gap*.05,55,140):clamp((h+700-c.acc)*.11,0,60)
 if(h>7600){c.health-=breath?6:13;out.push('这个高度身体无法恢复，停留越久越虚弱。')}
 const comfort=clamp(1.15-(h-5300)/2700,.06,1.1)
 c.stam+=36*comfort*worn.bag.options[c.worn.bag].rest*(has(c,'nima')?1.18:1)*(.7+c.morale*.004)
 if(h<7000)c.health+=4*comfort
 // Dry cold air and thirty teams sharing a glacier.
 if(noise(c.seed,'cough',c.day)<.07+(100-c.health)*.0016&&c.cough<3){c.cough++;out.push(c.cough>1?'咳嗽加重，夜里咳醒了好几次。':'嗓子又干又疼，开始咳嗽。')}
 else if(c.cough&&h<6000&&noise(c.seed,'heal',c.day)<.33){c.cough--;out.push('咳嗽好了一些。')}
 if(c.frost&&h<6000&&noise(c.seed,'thaw',c.day)<.3){c.frost--;out.push('手指上的冻伤好了一些。')}
 c.morale-=(w.snow||w.wind>45?4:2)+(c.kit.phone&&!c.camp?-1:0)
 c.day++;c.slot=0;c.done={}
 if(arrive(c))out.push('订购的物资送到了大本营。')
 settle(c)
 if(moral>30&&c.morale<=30)out.push('等得太久，大家都有些泄气。')
 return out
}
export function settle(c){
 c.health=clamp(c.health,0,100);c.morale=clamp(c.morale,0,100);c.stam=clamp(c.stam,0,top(c))
 for(const k of ['fit','ice','bal'])c[k]=clamp(c[k],0,100)
 c.best=max(c.best,alt(c));news(c);return c
}
export function spend(c,n=1){c.slot+=n;return c.slot>2?night(c):[]}
// Every camp activity. can() explains why something is unavailable.
// A meal in the dining tent: no calendar time, once a day, counted by how much was eaten.
export function dine(c,dish,share){
 if(c.done.meal)return c
 take(c.base,'food',.12+.1*share);c.stam+=dish.stam*share;c.morale+=dish.morale*share*(share>=1?1.15:1);if(share>=.6)c.health+=1.5
 c.done.meal=true;c.meals=(c.meals||0)+1;return settle(c)
}
// Small games in camp: they lift the mood once a day and cost nothing.
export function fun(c,id,morale,also={}){
 if(c.done[id])return false
 c.done[id]=true;c.morale+=morale;for(const k in also)c[k]+=also[k];settle(c);return true
}
export const acts={
 rest:{name:'睡觉休整',tip:'体力 +20，健康 +3',can:()=>'',run(c){c.stam+=20*clamp(1.2-(alt(c)-5300)/3200,.25,1);c.health+=alt(c)<7000?3:0}},
 meal:{name:'加餐',tip:'消耗 1 人份口粮',can:c=>c.done.meal?'今天已经加过餐':(stock(c).food||0)<.2?'没有多余的口粮':'',run(c){take(stock(c),'food',.2);if(c.camp)take(stock(c),'gas',.08);c.stam+=11;c.morale+=6;c.done.meal=true}},
 hike:{name:'徒步适应',tip:'适应 +，体能 +，体力 −14',can:c=>c.camp?'只能在大本营进行':c.stam<30?'体力不足':verdict(at(c,c.day,6000))>1?'天气太差':'',run(c){c.stam-=14;c.acc=max(c.acc,min(5950,c.acc+95));c.fit+=1.6}},
 check:{name:'检查装备',tip:'冲顶时面罩和冰爪更不容易出故障',can:c=>c.checked?'装备刚检查过':'',run(c){c.checked=true}},
 phone:{name:'给家里打电话',tip:'士气 +12',can:c=>!c.kit.phone?'没有卫星电话':c.done.phone?'今天已经打过电话':'',run(c){c.morale+=12;c.done.phone=true}},
 cure:{name:'服药治疗',tip:'消耗 1 份急救药品',can:c=>!(stock(c).med>=1)?'没有急救药品':c.health>88&&!c.cough&&!c.frost?'身体状况良好':'',run(c){take(stock(c),'med',1);c.health+=32;c.cough=max(0,c.cough-2);c.frost=max(0,(c.frost||0)-1)}},
 ask:{name:'去别的队伍打听计划',tip:'知道每支队伍打算哪天冲顶，士气 +3',can:c=>askStop(c),run(c){c.intel=c.day;c.morale+=3}}
}
export function act(c,id){acts[id].run(c);settle(c);return spend(c)}
export function train(c,skill,score){
 // score 0..1 from the exercise itself. Returns fall off as skill rises.
 const gain=(4+13*score)*(1-c[skill]/125)*(has(c,'yangjin')?1.35:1);c[skill]+=gain;c.fit+=.6;c.stam-=13;settle(c);return gain
}
// Rotations: climb high, sleep low, leave loads up there. Calendar only.
export const rotations={
 S:[{to:2,days:2,gain:420,cap:6550,stam:24},{to:3,days:4,gain:820,cap:7000,stam:38},{to:4,days:6,gain:1200,cap:7500,stam:54}],
 N:[{to:1,days:2,gain:380,cap:6400,stam:20},{to:2,days:4,gain:800,cap:6950,stam:34},{to:3,days:6,gain:1200,cap:7500,stam:52}]}
export const rotationName=(c,r)=>'往返'+camps[c.side][r.to][0]
export function rotationCheck(c,r){
 if(c.camp)return '需要从大本营出发'
 if(c.slot)return '需要清晨出发'
 if(c.closed>=c.day)return '路线正在修复'
 if(c.stam<r.stam*.75+15)return '体力不足'
 if((c.base.food||0)*5<eats(c)*r.days)return '口粮不够'
 if((c.base.gas||0)<burns(c)*(r.days-1))return '气罐不够'
 if(r.days>5&&c.day<4)return '路绳 5 月 5 日之后才能用'
 return verdict(forecast(c,0,camps[c.side][r.to][1]))>1?'今天天气太差':''
}
export function rotate(c,r){
 const out=[];let bad=0
 for(let k=0;k<r.days;k++){
  if(verdict(at(c,c.day,camps[c.side][r.to][1]))>1)bad++
  take(c.base,'food',eats(c)/5);if(k<r.days-1)take(c.base,'gas',burns(c));c.day++
 }
 c.slot=0;c.done={};c.waited+=r.days
 c.acc=max(c.acc,min(r.cap,c.acc+r.gain*max(.3,(1-.22*bad)*(1-.10*c.cough))))
 c.stam-=r.stam*.55+bad*9;c.health-=bad*5+r.days*.6;c.fit+=r.days*1.1;c.ice+=r.days*.9;c.bal+=c.side==='S'?r.days*1.3:r.days*.6;c.morale+=bad?-4:5
 for(const id of c.crew)c.tire[id]=max(0,min(60,tired(c,id)+18-4*r.days));c.did={}
 if(r.to>=c.hauled){c.hauled=r.to;c.haulKg=min(46,c.haulKg+capacity(c)*.7)}
 if(noise(c.seed,'rot',c.day)<.14+.1*bad){c.cough=min(3,c.cough+1);out.push('冷干空气让你开始咳嗽。')}
 if(bad)out.push('途中遇到 '+bad+' 天坏天气，适应效果打了折扣。')
 arrive(c);note(c,rotationName(c,r)+'，历时 '+r.days+' 天');settle(c);return out
}
function arrive(c){for(const [k,n] of c.order)c.base[k]=(c.base[k]||0)+n;const had=c.order.length;c.order=[];return had}
export function buy(c,k,n=1){
 const cost=round(supplies[k].price*1.5*n);if(c.camp||c.spent+cost>c.budget)return false
 c.spent+=cost;c.order.push([k,n]);return true
}
// What the packers would put together for a push to the high camp.
export function suggest(c){
 const p={},b=c.base,h=heads(c),stay=8
 for(const k in supplies)p[k]=0
 p.o2=b.o2||0;p.food=min(b.food||0,ceil(eats(c)*stay/5));p.gas=min(b.gas||0,ceil(burns(c)*(stay-1)))
 for(const k of ['gel','tea','heat','med','cell','beacon','mitt'])p[k]=floor(b[k]||0)
 return p
}
export function gate(c){
 // Reasons why the team cannot leave for the next camp today.
 const to=next(c),[name,h]=camps[c.side][to],w=at(c,c.day,h),stop=[],l=load(c,c.camp?c.pack:suggest(c),to)
 if(c.slot)stop.push('今天已经过了出发时间，明天清晨再走')
 if(c.stam<35)stop.push('体力低于 35，需要先休整')
 if(c.closed>=c.day)stop.push('路线正在修复，'+dateOf(c.closed+1)+'恢复通行')
 if(to>=4&&c.day<5)stop.push('路绳 5 月 6 日之后才能用')
 if(verdict(w)>1)stop.push(w.snow>=3?'大雪封路，所有队伍都在等':'路线上风力 '+w.wind+' 公里/小时，所有队伍都在等')
 return {w,level:verdict(w),stop,name,to,alt:h,trips:l.trips}
}
// Relay carries happen on the days before the team moves up.
export function depart(c,pack){
 if(!c.camp){c.pack={...pack};for(const k in pack)c.base[k]=max(0,(c.base[k]||0)-pack[k])}
 const l=load(c,c.pack)
 for(let i=1;i<l.trips;i++){take(c.pack,'food',eats(c)/5);if(c.camp)take(c.pack,'gas',burns(c));c.day++;c.stam-=6;c.waited++}
 for(const id of c.crew)c.tire[id]=min(100,tired(c,id)+10);c.did={}
 c.slot=0;c.done={};settle(c);return l
}
export function reach(c,to,stam,slot=1){
 c.camp=to;c.slot=slot;c.done={};c.stam=stam;c.visited[to]=true;c.checked=false;note(c,'到达'+camps[c.side][to][0]);return settle(c)
}
export function hurt(c){
 // Carried down by the team after collapsing on the way up.
 for(const k in c.pack)c.pack[k]*=.6
 for(const k of ['o2','gel','tea','heat','med','cell','beacon','mitt'])c.pack[k]=floor(c.pack[k]||0)
 descend(c);c.day+=2;c.health-=24;c.stam=35;c.morale-=14;note(c,'途中失温，被队友护送回大本营');return settle(c)
}
export function descend(c){
 const days=c.camp>=4?2:1
 for(const k in c.pack)c.base[k]=(c.base[k]||0)+c.pack[k];c.pack={}
 for(let i=0;i<days;i++)take(c.base,'food',eats(c)/5)
 c.day+=days;c.slot=0;c.done={};c.camp=0;c.stam-=14;c.morale-=5;note(c,'撤回大本营休整');settle(c);return days
}
export function summitReady(c){
 const w=at(c,c.day+1,SUMMIT),out=[]
 if(c.day+1<c.sky.ropes)out.push('路绳还没有架到顶峰，预计 '+dateOf(c.sky.ropes)+' 完成')
 if(c.stam<30)out.push('体力低于 30，先休整')
 if(verdict(w,true)>1)out.push(w.snow>1?'明天峰顶大雪，没有队伍出发':'明天峰顶风力 '+w.wind+' 公里/小时，没有队伍出发')
 return {w,level:verdict(w,true),stop:out}
}
// The four teams of tactics.js with their own plans, and small parties held back
// by the same storm that leave together.
export function crowd(c,day=c.day+1){
 let held=0;for(let d=day-1;d>=0&&d>=day-6;d--)if(verdict(at(c,d,SUMMIT),true)>0||d<c.sky.ropes)held++;else break
 const calm=verdict(at(c,day,SUMMIT),true)===0,named=goingOn(c,day).reduce((n,t)=>n+t.size,0)
 return clamp((calm?.12:.05)+held*.035+named/42+(noise(c.seed,'crowd',day)-.5)*.14,.05,1)
}
export function bonus(c,count){const n=count*BONUS;c.spent+=n;return n}
// Things that happen overnight. Each has a choice and is drawn from the seed.
export const events=[
 {id:'serac',when:c=>c.side==='S'&&c.camp===0,p:.09,title:'冰瀑垮塌',text:'凌晨昆布冰瀑中段垮了一片，两架横梯掉进裂缝。冰川医生说修路需要两天。',opts:[['等待修路',c=>{c.closed=c.day+1}],['派人帮忙运梯子',c=>{c.closed=c.day;c.stam-=16;c.bal+=4;c.morale+=4}]]},
 {id:'ask',when:c=>(stock(c).med||0)>=1&&c.camp<4,p:.07,title:'隔壁队伍来借药',text:'一支小队有人得了肺水肿，他们的药已经用完，想借你的急救药品，等直升机来接。',opts:[['把药给他们',c=>{take(stock(c),'med',1);c.morale+=14;c.karma=true}],['说明自己只有这一份',c=>{c.morale-=7}]]},
 {id:'storm',when:c=>c.camp>=2&&at(c,c.day-1,alt(c)).wind>42,p:.5,title:'夜里帐篷被吹歪',text:'后半夜风力突然增大，一根帐杆弯了，门厅里的东西埋进雪里。',opts:[['连夜出去加固',c=>{c.stam-=14;c.health-=3}],['留在睡袋里等天亮',c=>{const s=stock(c);take(s,'gas',1);take(s,'gel',2);c.morale-=5}]]},
 {id:'puja',when:c=>c.camp===0&&c.day>=2&&c.crew.length>0,p:.5,title:'煨桑仪式',text:'喇嘛从庞布切上来，在石堆前为全队祈福。向导们希望大家都参加，仪式会占用一个上午。',opts:[['参加仪式',c=>{c.morale+=14;c.slot=1;for(const id of c.crew)c.bond[id]=(c.bond[id]||0)+1}],['留在帐篷里整理装备',c=>{c.checked=true;c.morale-=4}]]},
 {id:'leak',when:c=>(stock(c).o2||0)>=2,p:.05,title:'一只氧气瓶漏气',text:'清点时发现一只氧气瓶的压力表掉了一半，阀门接口结了冰。',opts:[['花半天修好阀门',c=>{c.slot=1;take(stock(c),'o2',.2)}],['先不管它',c=>take(stock(c),'o2',.5)]]},
 {id:'heli',when:c=>c.camp===0&&c.side==='S',p:.05,title:'补给直升机到达',text:'一架直升机送来新鲜蔬菜和鸡蛋，飞行员愿意按平价分给你一箱。',opts:[['买下，90 美元',c=>{c.spent+=90;c.base.food=(c.base.food||0)+1;c.morale+=6}],['不买',()=>{}]]}
]
export function happening(c){
 for(const e of events)if(!c.once[e.id]&&e.when(c)&&noise(c.seed,e.id,c.day)<e.p){c.once[e.id]=true;return e}
 return null
}
// Loads in the climbing bag, in the order the climb uses them.
export const BAG=['o2','heat','gel','tea','beacon','med','cell','mitt']
export {worn,supplies,crew,extras}
