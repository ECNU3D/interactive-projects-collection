import {alt,at,camps,capacity,clamp,crew,dateOf,forecast,gate,has,heads,load,next,noise,note,rotations,stock,verdict,SEASON,SUMMIT} from './campaign.js'
import {routes} from './expedition.js'
import {terrain} from './roam.js'
// Decisions beyond one's own body: the other teams on the mountain, work for the
// Sherpas, the hour of departure and what turns up on the way. All of it is drawn
// from the seed; there is no DOM and no Math.random() here.

// ---- Other teams ----
export const teams=[
 {id:'firm',name:'云杉登山公司',size:22,tip:'人数最多，只在第一个好天气出发'},
 {id:'light',name:'三人轻装队',size:3,tip:'路绳一通就走，不太挑天气'},
 {id:'north',name:'北海联合队',size:9,tip:'会等风力最小的那一天'},
 {id:'old',name:'老朋友登山队',size:12,tip:'让别人先走，等第二个好天气'}
]
const plans=new Map()
// The day each team means to stand on the summit, before anyone talks to them.
function planned(c){
 const key=c.seed+c.side,known=plans.get(key);if(known)return known
 const from=c.sky.ropes0??c.sky.ropes,days=[];for(let d=from;d<SEASON[c.side]+2;d++)days.push([d,at(c,d,SUMMIT)])
 const open=days.filter(([,w])=>verdict(w,true)<2),calm=days.filter(([,w])=>!verdict(w,true)),first=(calm[0]||open[0]||[from+4])[0]
 const best=open.slice(0,9).sort((a,b)=>a[1].wind-b[1].wind)[0]?.[0]??first
 const out={firm:first,light:(open[0]||[from+1])[0],north:best,old:(calm.find(([d])=>d>first)||open.find(([d])=>d>first)||[first+2])[0]}
 if(plans.size>400)plans.clear();plans.set(key,out);return out
}
export const teamDay=(c,id)=>planned(c)[id]+(c.shift?.[id]||0)
export const goingOn=(c,day)=>teams.filter(t=>teamDay(c,t.id)===day)
// What a team reached, once its day is over.
export function news(c){
 const heard=c.heard??={}
 for(const t of teams){
  const d=teamDay(c,t.id);if(heard[t.id]||d>=c.day)continue
  const w=at(c,d,SUMMIT),n=Math.round(t.size*clamp(1.05-(w.wind-12)/70-w.snow*.2,0,.92));heard[t.id]=n+1
  c.log.push([d,t.name+(n?'有 '+n+' 人登顶':'在途中折返，没有人登顶')])
 }
}
export const firstUp=(c,day)=>teams.every(t=>teamDay(c,t.id)>=day)
export const askStop=c=>c.intel===c.day?'今天已经打听过了':c.slot>1?'天黑了，明天再去':''
// Someone of ours carries rope for them; in return they start a day later.
export function postponeStop(c,id){
 if(c.shift?.[id])return '已经推迟过一次'
 if(teamDay(c,id)<=c.day+1)return '来不及改了'
 return c.crew.some(k=>tired(c,k)<55)?'':'没有体力足够的夏尔巴可以帮忙'
}
export function postpone(c,id){
 const who=[...c.crew].sort((a,b)=>tired(c,a)-tired(c,b))[0];(c.shift??={})[id]=1;c.tire[who]=tired(c,who)+35
 const t=teams.find(t=>t.id===id);note(c,crew[who].name.split('·')[0]+'帮'+t.name+'背了一天绳子，对方答应推迟一天冲顶');return who
}

// ---- Work for the Sherpas ----
export const jobs={rest:['休息','疲劳 −32'],haul:['背物资','疲劳 +28，提前往上搬一批物资'],rope:['修路绳','疲劳 +30，路绳可以更早架到峰顶'],scout:['探路','疲劳 +24，下一段路的裂缝会被标出来']}
export const tired=(c,id)=>Math.round((c.tire??={})[id]||0)
export function jobStop(c,id,job){
 if(job==='rest')return ''
 if(tired(c,id)>=70)return '太累了，需要先休息'
 if(job==='haul')return c.camp===5?'已经是最高的营地':(c.haulKg||0)>=46&&c.hauled>=next(c)?'能提前搬的都搬完了':''
 if(job==='rope')return c.day>=c.sky.ropes?'路绳已经架设完成':(c.early||0)>=2?'进度已经不能再快':''
 return c.camp===5?'冲顶路线没有裂缝区':c.scouted?.[next(c)]?'下一段路已经探过':''
}
export function setJob(c,id,job){(c.orders??={})[id]=jobStop(c,id,job)?'rest':job}
// One day of work, settled overnight. Returns only what everybody has to hear.
export function work(c){
 const out=[],tell=t=>{out.push(t);note(c,t)};c.did={}
 for(const id of c.crew){
  const name=crew[id].name.split('·')[0];let job=c.orders?.[id]||'rest'
  if(jobStop(c,id,job)){job='rest';c.orders[id]='rest'}
  const to=c.camp<5?next(c):5,w=at(c,c.day,camps[c.side][to][1])
  if(job!=='rest'&&verdict(w)>1){c.did[id]='天气太差，没有出门';job='rest'}
  if(job==='rest'){(c.tire??={})[id]=Math.max(0,tired(c,id)-32);c.did[id]??='在营地休息';continue}
  c.tire[id]=Math.min(100,tired(c,id)+{haul:28,rope:30,scout:24}[job])
  if(job==='haul'){const kg=Math.round(crew[id].carry*.6);if(c.hauled<to){c.hauled=to;c.haulKg=0}c.haulKg=Math.min(46,c.haulKg+kg);c.did[id]='往'+camps[c.side][to][0]+'背了 '+kg+' 公斤物资'}
  if(job==='rope'){
   c.ropeWork=(c.ropeWork||0)+(id==='yangjin'?1.5:1);c.did[id]='帮修路队往上背了一天绳子'
   if(c.ropeWork>=3&&c.sky.ropes>Math.max(9,c.day+2)){c.ropeWork-=3;c.sky.ropes0??=c.sky.ropes;c.sky.ropes--;c.early=(c.early||0)+1;tell('有了'+name+'帮忙，路绳预计提前一天架到峰顶，现在是 '+dateOf(c.sky.ropes)+'。')}
  }
  if(job==='scout'){(c.scouted??={})[to]=true;c.did[id]='探好了去'+camps[c.side][to][0]+'的路';tell(name+'探好了去'+camps[c.side][to][0]+'的路，路上的裂缝都插了标记。');c.orders[id]='rest'}
  // Every trip through the ice is a real risk for the person who makes it.
  if(noise(c.seed,'hurt',c.day,id)<.03+(tired(c,id)>65?.04:0)){c.tire[id]=100;c.orders[id]='rest';c.morale-=7;c.bond[id]=Math.max(0,(c.bond[id]||0)-1);tell(name+'在路上被掉下来的冰块擦伤了腿，伤得不重，但是需要休息三天。')}
 }
 return out
}

// ---- When to leave ----
export const starts=[
 {h:3,name:'凌晨 3 点',tip:'冰冻得结实，掉冰最少，也能在下午早些时候到达。前几个小时又黑又冷，睡眠不足，体力 −6。'},
 {h:5.5,name:'清晨 5 点半',tip:'大多数队伍的出发时间，走到中午以后冰面开始松动。'},
 {h:9,name:'上午 9 点',tip:'多睡三个小时，体力 +6，也不冷。中午的太阳会让冰塔频繁掉冰，雪也更软，天黑前后才能到。'}
]
// How restless the ice is, 1 = an ordinary morning.
export const thaw=s=>{const h=s.clock/60%24;return h<6?.45:h<10?.9:h<16?1.75:1.1}
export const soft=s=>{const h=s.clock/60%24;return h>=11&&h<18?1:0}
export const arrival=s=>s.clock>17.5*60?2:1
// Everything the scouts marked is visible from the start.
export function mark(s,from,to){
 for(let i=from;i<to;i++){const r=routes[s.side][i];for(const k of terrain(s.seed||0,s.side,i,r[6],r[5]).cracks)s.passed['crack'+i+'/'+k.k]??='seen'}
}

// ---- On the way ----
const lose=(s,n)=>{s.stamina=Math.max(0,s.stamina-n)}
const ice=['bridge','glacier','wall'],snowy=['bowl','glacier','bridge','wall']
// opts(s,c,u): u is a number 0..1 fixed for this place. A third entry explains why not.
export const haps={
 rope:{on:['wall','wind'],title:'路绳冻在冰里',text:'前面十几米的路绳被冰盖住了，保护扣挂不上去。',opts:(s,c,u)=>[['把冰刨开，用时 10 分钟，体力 −4',t=>{t(10);lose(s,4);return '路绳露出来了，后面的人也能用。'}],['不挂路绳，用冰镐直接爬过去',()=>{if(c.ice>=45||u<.35){lose(s,3);return '你稳稳地爬了过去，没有耽误时间。'}lose(s,14);s.warm-=6;s.slips++;return '你滑了一下，靠冰镐才停住。体力 −14，体温 −6。'}]]},
 ankle:{on:snowy,title:'前面的登山者扭伤了脚',text:'他一个人坐在路边，队友在前面，还没有发现他掉队了。',opts:(s,c)=>[['帮他固定脚踝，等他的队友回来，用时 25 分钟',t=>{t(25);s.aid=c.karma=true;c.morale+=9;return '他的队友赶了回来，向你道谢。士气 +9。'}],[s.bag[3]?'分给他一份热姜茶，再用对讲机通知他的队伍':'热姜茶已经喝完了',t=>{s.bag[3]--;t(8);s.aid=c.karma=true;c.morale+=5;return '他说队友十分钟就到。士气 +5。'},!s.bag[3]],['告诉他队友应该就在前面，继续走',()=>{c.morale-=5;return '走远以后，你又回头看了几次。士气 −5。'}]]},
 rumble:{on:ice,title:'头顶传来一声闷响',text:'上面的冰壁塌了一块，雪雾正往这边冲过来，只有几秒钟时间。',opts:(s,c,u)=>[['跑到最近的冰塔后面，体力 −9',()=>{lose(s,9);return '雪雾从两边冲过去，你没有受伤。'}],['原地蹲下，护住口鼻',()=>{if(u<.5)return '雪雾在上面就散开了，只落了一身雪。';s.warm-=17;return '雪灌进了领口和袖子，体温 −17。'}],['往前冲过去',()=>{if(c.bal>=50){lose(s,5);return '你脚下很稳，及时跑出了雪雾的范围。体力 −5。'}lose(s,13);s.slips++;return '你跑的时候绊了一跤，体力 −13。'}]]},
 strap:{on:[...snowy,'wind','ridge'],need:c=>!c.checked,title:'冰爪的绑带松了',text:'左脚的冰爪开始左右晃动。出发前没有仔细检查过装备。',opts:s=>[['停下来重新绑紧，用时 9 分钟',t=>{t(9);return '绑带重新收紧了。'}],['先这样走，到营地再说',()=>{s.sway*=1.35;s.mod.pace*=.94;return '冰爪一直在晃，走得更慢，过横梯的时候也更不稳。'}]]},
 porter:{on:snowy,title:'遇到下撤的夏尔巴',text:'他刚把物资送到上面的营地，正在往回走，停下来和你打招呼。',opts:s=>[[s.bag[3]?'请他喝一份热姜茶，问清楚前面的路':'热姜茶已经喝完了',t=>{s.bag[3]--;t(7);mark(s,s.i,s.to);s.calm=true;return '他在你的地图上标出了裂缝和经常掉冰的地方。'},!s.bag[3]],['问一下上面的天气，用时 3 分钟',t=>{t(3);return s.word||'他说上面和这里差不多。'}],['点头打个招呼，继续走',()=>'']]},
 sun:{on:['bowl','glacier'],title:'谷地里没有一点风',text:'太阳照在四周的雪坡上，热气散不出去，羽绒服里全是汗。',opts:s=>[['停下来脱掉一层衣服，用时 8 分钟',t=>{t(8);return '衣服收进了背包，可以继续走了。'}],['不停下，继续走，体力 −10',()=>{lose(s,10);s.warm=Math.min(100,s.warm+8);return '汗湿了里层的衣服。'}]]},
 cloud:{on:[...snowy,'wind'],title:'云从山谷里涌上来',text:'十几米外的红旗已经看不清了。',opts:(s,c,u)=>[['等云散开，用时 20 分钟',t=>{t(20);return '云散了一些，又能看到路了。'}],['盯着脚印慢慢往前走',()=>{if(c.crew.includes('mingma')||u<.45){lose(s,4);return '沿着前面的脚印，你们没有走错。'}lose(s,12);s.clock+=15;return '你们走错了一段，又折回来，体力 −12，用时 15 分钟。'}]]},
 pack:{on:['bowl','glacier','wall'],title:'雪里露出一个背包',text:'背包已经褪色，看起来在这里放了不止一年。',opts:(s,c,u)=>[['打开看看，用时 6 分钟',t=>{t(6);if(u<.45){s.bag[2]+=2;return '里面有两支没有过期的能量胶。'}if(u<.7){s.bag[6]++;return '里面有一组还能用的头灯电池。'}return '里面只有冻硬的衣服。'}],['用对讲机把位置报给大本营，用时 4 分钟',t=>{t(4);c.morale+=5;return '大本营说会联系失主的家人。士气 +5。'}]]},
 stash:{title:'要不要在这里存一瓶氧气',text:'这里是阳台附近的平地，下撤时还会经过。把一瓶备用氧气插在雪里，往上走会轻很多，但是上面这一段就少一瓶可用。',opts:s=>[['存下一瓶，背包轻 3.8 公斤',()=>{s.bag[0]--;s.load=Math.max(4,s.load-3.8);s.stash=true;s.hap.push({i:6,dir:-1,d:4,id:'fetch'});return '氧气瓶插在红旗旁边，瓶身上写了你的名字。'}],['全部带上去',()=>'']]},
 fetch:{title:'找到了存放的氧气瓶',text:'瓶子还在红旗旁边，压力表显示是满的。',opts:s=>[['换上这瓶氧气',t=>{t(3);s.bag[0]++;s.load+=2;s.stash=false;if(!s.flow)s.flow=2;return '氧气接好了，继续下撤。'}]]}
}
export const chance=(s,id)=>noise(s.seed,'u',s.i,id,Math.round(s.clock0||0))
// Which of these wait on the legs of this climb. Each happens at most once a season.
export function encounters(c,to){
 const met=c.met??={},out=[]
 for(let i=c.camp;i<to;i++){
  const [,,,,,len,t]=routes[c.side][i],n=k=>noise(c.seed,'way',c.day,i,k);if(n('any')<.22)continue
  const can=Object.keys(haps).filter(id=>haps[id].on?.includes(t)&&!met[id]&&(!haps[id].need||haps[id].need(c)));if(!can.length)continue
  const id=can[Math.floor(n('which')*can.length)],spots=[];for(let d=13;d<len-9;d++)if(!(t==='bridge'&&Math.abs(d-len/2)<11)&&![20,32,41,45,70].some(f=>Math.abs(d-f)<4))spots.push(d)
  if(!spots.length)continue;met[id]=true;out.push({i,dir:1,d:spots[Math.floor(n('where')*spots.length)],id})
 }
 return out
}
export function tipFor(c){
 const w=at(c,c.day+1,SUMMIT);return '他说明天峰顶的风大约 '+w.wind+' 公里/小时'+(w.snow?'，还会下雪。':'，不会下雪。')
}

// ---- Is the team ready? ----
export function readiness(c){
 const days=[0,1,2,3,4,5].map(k=>[c.day+k,forecast(c,k,SUMMIT)]).filter(([d,w])=>d>=c.sky.ropes&&verdict(w,true)<2).map(([d])=>dateOf(d).replace(/^\d+ 月 /,''))
 const out=[['适应高度',c.acc>=7000,Math.round(c.acc).toLocaleString('en-US')+' 米，需要 7,000 米'],['体力',c.stam>=60,Math.round(c.stam)+'，最好在 60 以上']]
 if(!c.camp)out.push(['攀冰和平衡',c.ice>=45&&c.bal>=45,Math.round(c.ice)+' 和 '+Math.round(c.bal)+'，最好都达到 45'],['往上搬运',load(c,{...c.base}).trips<2,load(c,{...c.base}).trips<2?'一趟可以搬完':'需要 '+load(c,{...c.base}).trips+' 趟，可以先让夏尔巴背一部分'])
 else{const s=stock(c);out.push(['氧气',(s.o2||0)>=1+c.crew.length,(Math.round((s.o2||0)*10)/10)+' 瓶'])}
 if(c.crew.length){const m=Math.round(c.crew.reduce((n,id)=>n+tired(c,id),0)/c.crew.length);out.push(['夏尔巴的疲劳',m<40,'平均 '+m+'，超过 40 会少背很多东西'])}
 out.push(['路绳',c.day>=c.sky.ropes,c.day>=c.sky.ropes?'已经架到峰顶':'预计 '+dateOf(c.sky.ropes)+'完成'],['峰顶天气',days.length>0,days.length?'预报 '+days.join('、')+'可以冲顶':'未来五天没有合适的日子'])
 return out
}
export {alt,gate,heads,rotations,capacity,has}
