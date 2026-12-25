import * as C from './campaign.js'
import {worn,supplies,extras,crew,others,money,stockKg,wornKg} from './gear.js'
import {bottlesFor} from './ascent.js'
import {routes} from './expedition.js'
import {chat} from './talk.js'
import {pic,face} from './prep.js'
import {teams,teamDay,goingOn,jobs,jobStop,tired,starts,readiness,postponeStop} from './tactics.js'
// Side sheets shown over the camp. Everything here only reads the campaign.
export const people={...crew,...others}
export const present=c=>[...c.crew,...(c.camp===0?['doctor','hans']:[])]
const levels=['可以出发','有风险','不能通行'],bar=(n,v,t,cls='')=>'<div class="meter '+cls+'"><small>'+n+'<b>'+t+'</b></small><i style="--v:'+Math.max(0,Math.min(100,v))+'%"></i></div>'
export function meters(c){
 return bar('体力',c.stam,Math.round(c.stam),c.stam<35?'low':'')+bar('健康',c.health,Math.round(c.health)+(c.cough?'，咳嗽':'')+(c.frost?'，冻伤':''),c.health<50||c.cough>1?'low':'')+bar('士气',c.morale,Math.round(c.morale),c.morale<30?'low':'')+bar('适应高度',(c.acc-5200)/24,Math.round(c.acc)+' 米')+bar('体能',c.fit,Math.round(c.fit))+bar('攀冰',c.ice,Math.round(c.ice))+bar('平衡',c.bal,Math.round(c.bal))
}
const wx=w=>(w.snow>=3?'大雪':w.snow?'有雪':w.cloud>.2?'多云':'晴')+'，风 '+w.wind+' 公里/小时，'+w.temp+'℃'
export function heading(c){const w=C.at(c,c.day,C.alt(c));return '<b>'+C.place(c)+'</b><span>'+C.alt(c).toLocaleString('en-US')+' 米</span><small>'+C.dateOf(c.day)+' '+C.slots[c.slot]+'　第 '+(c.day+1)+' 天</small><small>'+wx(w)+'</small>'}
export const sheets=[['do','活动'],['stock','物资'],['sky','天气'],['team','队员'],['log','日志']]
const item=(go,title,tip,why,extra='')=>'<button class="deed" data-go="'+go+'" '+(why?'disabled':'')+'><b>'+title+'</b><small>'+(why||tip)+'</small>'+extra+'</button>'
// Why there is no training right now.
export const trainStop=c=>c.stam<22?'体力不足，先休息':C.verdict(C.at(c,c.day,C.alt(c)))>1&&c.camp?'外面风雪太大':c.slot>1?'天黑了，明天再练':c.camp>3?'这里没有可以练习的地方':''
export function sheet(c,tab){
 if(tab==='do'){
  const no=trainStop(c),a=C.acts
  let h='<h3>离冲顶还差什么</h3><div class="ready">'+readiness(c).map(([n,ok,t])=>'<div class="'+(ok?'yes':'no')+'"><b>'+n+'</b><small>'+t+'</small></div>').join('')+'</div><h3>'+C.slots[c.slot]+'做什么</h3><p class="lead">除了标明不占用时间的项目，每项活动占用半天。晚上的活动结束后进入第二天，全队消耗一天的口粮'+(c.camp?'和气罐':'')+'。</p><div class="deeds">'
  h+=item('act:rest',a.rest.name,a.rest.tip,'')+(c.camp?item('act:meal',a.meal.name,a.meal.tip,a.meal.can(c)):item('dine','去餐厅帐篷吃饭','不占用时间，每天一顿，体力和士气 +',c.done.meal?'今天已经吃过了':''))
  if(c.camp<4)h+=item('drill:ice','攀冰训练','练习挥镐时机，攀冰 +，体力 −13',no)+item('drill:bal','走横梯训练','练习保持平衡，平衡 +，体力 −13',no)
  h+=item('drill:cards','和队友打牌','一局五张牌，士气 +',c.kit.cards?'':'没有带扑克牌')
  if(!c.camp)h+=item('drill:goat','下虎羊棋','尼泊尔的棋，不占用时间，每天一次士气 +','')+item('visit:throw','扔石子打罐子','不占用时间，每天一次士气 +',c.slot>1?'天黑了，看不清罐子':'')+item('drill:breath','测血氧，练习呼吸','不占用时间，每天一次健康和适应高度 +','')
  if(!c.camp)h+=item('act:hike',a.hike.name,a.hike.tip,c.slot>1?'天黑了，明天再去':a.hike.can(c))
  h+=item('act:ask',a.ask.name,a.ask.tip,a.ask.can(c))+item('act:check',a.check.name,a.check.tip,a.check.can(c))+item('act:phone',a.phone.name,a.phone.tip,a.phone.can(c))+item('act:cure',a.cure.name,a.cure.tip,a.cure.can(c))+item('sleep','休息到明天早上','剩余时间都用来睡觉，体力恢复最多','')+'</div>'
  if(!c.camp)h+='<h3>适应性往返</h3><p class="lead">爬到高营地住一两晚再下来，身体才能适应冲顶的高度，同时把一部分物资先背上去。冲顶前适应高度最好达到 7,000 米。</p><div class="deeds">'+C.rotations[c.side].map((r,i)=>item('rotate:'+i,C.rotationName(c,r),r.days+' 天，适应高度最多到 '+r.cap.toLocaleString('en-US')+' 米，体力 −'+Math.round(r.stam*.55),C.rotationCheck(c,r))).join('')+'</div>'
  else h+='<h3>下撤</h3><div class="deeds">'+item('retreat','撤回大本营','用时 '+(c.camp>=4?2:1)+' 天，剩余物资一起带回，可以在低处恢复体力和健康','')+'</div>'
  return h
 }
 if(tab==='stock'){
  const s=C.stock(c),d=C.daysLeft(c)
  return '<h3>'+(c.camp?'高营地的物资':'大本营的物资')+'</h3><p class="lead">全队 '+C.heads(c)+' 人，口粮还能吃 '+Math.floor(d.food+.01)+' 天'+(c.camp?'，气罐还能用 '+Math.floor(d.gas+.01)+' 天':'')+'。</p><div class="goods">'+Object.entries(supplies).map(([k,o])=>'<div class="good">'+pic(o.art)+'<div><b>'+o.name+'</b><small>'+o.tip+'</small></div><strong class="n">'+(Math.round((s[k]||0)*10)/10)+'</strong>'+(c.camp?'':'<button class="small" data-go="buy:'+k+'" '+(c.spent+o.price*1.5>c.budget?'disabled':'')+'>加购 '+money(o.price*1.5)+'</button>')+'</div>').join('')+'</div>'+(c.camp?'':'<p class="lead">加购的价格是出发前的 1.5 倍，第二天早上送到，计入总花费。'+(c.order.length?'明天会送到：'+c.order.map(([k,n])=>supplies[k].name+' × '+n).join('、')+'。':'')+'</p>')
 }
 if(tab==='sky'){
  const to=c.camp<5?C.next(c):0,h=to?C.camps[c.side][to][1]:0
  const cell=(w,top)=>{const v=C.verdict(w,top);return '<td class="v'+v+'"><b>'+w.wind+'</b><small>'+(w.snow>1?'大雪':w.snow?'小雪':'无雪')+'</small></td>'}
  const f=[0,1,2,3,4,5].map(k=>[k,C.forecast(c,k,C.SUMMIT),to?C.forecast(c,k,h):null])
  return '<h3>天气预报</h3><p class="lead">表中是风速，单位公里/小时。绿色适合行动，黄色有风险，红色不能通行。越往后的日期越不准'+(c.kit.forecast||C.has(c,'mingma')?'。':'，专业预报和资深向导能减小误差。')+'</p><table><tr><th></th>'+f.map(([k])=>'<th>'+(k?C.dateOf(c.day+k).replace(' 月 ','/').replace(' 日',''):'今天')+'</th>').join('')+'</tr>'+(to?'<tr><th>'+C.camps[c.side][to][0]+'</th>'+f.map(x=>cell(x[2])).join('')+'</tr>':'')+'<tr><th>峰顶</th>'+f.map(x=>cell(x[1],true)).join('')+'</tr><tr><th>可信度</th>'+f.map(x=>'<td><small>'+x[1].sure+'%</small></td>').join('')+'</tr></table>'
  +rivals(c)+'<div class="table"><div class="line"><span>通往峰顶的路绳</span><b>'+(c.day>=c.sky.ropes?'已经架设完成':'预计 '+C.dateOf(c.sky.ropes)+' 完成')+'</b></div><div class="line"><span>登山季结束</span><b>'+C.dateOf(C.SEASON[c.side])+'，还有 '+(C.SEASON[c.side]-c.day)+' 天</b></div></div>'
 }
 if(tab==='team')return '<h3>营地里的人</h3><p class="lead">聊天不占用时间，每人每天可以聊一次。'+(c.crew.length?'每名夏尔巴每天可以安排一项工作，晚上过夜以后算完成。疲劳越高，出发时能背的东西越少，也越容易受伤。':'')+'</p>'+present(c).map(id=>{const t=chat(c,id),done=c.done['chat'+id],o=people[id];return '<div class="mate">'+face(o.face)+'<div><b>'+o.name+'</b><small>'+o.role+'</small></div><button class="small" data-go="talk:'+id+'" '+(!t||done?'disabled':'')+'>'+(!t?'没有新话题':done?'今天聊过了':'聊天')+'</button></div>'+(c.crew.includes(id)?duty(c,id):'')}).join('')+(present(c).length?'':'<p class="lead">高营地里只有你自己。</p>')
 return '<h3>远征日志</h3><div class="table">'+[...c.log].reverse().map(([d,t])=>'<div class="line"><span>'+t+'</span><b>'+C.dateOf(d)+'</b></div>').join('')+'</div><div class="table"><div class="line"><span>目前总花费</span><b>'+money(c.spent)+'</b></div><div class="line"><span>最高到达</span><b>'+Math.round(c.best).toLocaleString('en-US')+' 米</b></div></div>'
}
// Work for one Sherpa: what he or she did yesterday and does today.
function duty(c,id){
 const now=c.orders?.[id]||'rest',n=tired(c,id),why=Object.keys(jobs).filter(j=>j!=='rest').map(j=>jobStop(c,id,j)).filter(Boolean)
 return '<div class="duty"><small>疲劳 '+n+(c.did?.[id]?'，昨天：'+c.did[id]:'')+'</small><div class="seg">'+Object.entries(jobs).map(([j,[name]])=>'<button data-go="job:'+id+':'+j+'" class="'+(now===j?'on':'')+'" '+(jobStop(c,id,j)?'disabled':'')+'>'+name+'</button>').join('')+'</div><small>'+(now==='rest'&&why.length===3?why[0]:jobs[now][1])+'</small></div>'
}
// Plans of the other teams, known only after asking.
function rivals(c){
 const known=c.intel>=0
 return '<h3>其他队伍的冲顶日期</h3><p class="lead">'+(known?'同一天出发的人越多，'+(c.side==='S'?'希拉里':'第三')+'台阶前排队越久。派一名夏尔巴帮对方背一天绳子，对方愿意推迟一天。':'同一天出发的人越多，路上排队越久。先在活动里安排一次打听，才能知道他们的计划。')+'</p><div class="table">'+teams.map(t=>{
  const d=teamDay(c,t.id),done=c.heard?.[t.id],why=known&&!done?postponeStop(c,t.id):'';return '<div class="line team"><span>'+t.name+'，'+t.size+' 人<small>'+(done?(done>1?'有 '+(done-1)+' 人登顶':'没有人登顶'):t.tip)+'</small></span><b>'+(done||known?C.dateOf(d):'还不知道')+'</b>'+(known&&!done?'<button class="small" data-go="postpone:'+t.id+'" '+(why?'disabled title="'+why+'"':'')+'>商量推迟</button>':'')+'</div>'}).join('')+'</div>'
}
// Moving up one camp.
export function leaving(c,pack,start=5.5){
 const g=C.gate(c),l=C.load(c,pack,g.to),d={food:pack.food*5/C.eats(c),gas:pack.gas/C.burns(c)},warn=[]
 if(c.acc<g.alt-1900)warn.push('适应高度偏低，到达后会有明显的高原反应。')
 if(!c.camp&&c.day+4<c.sky.ropes-4)warn.push('路绳要到 '+C.dateOf(c.sky.ropes)+' 才架到峰顶，太早上去会在高营地空等。')
 if(d.food<6)warn.push('口粮只够 '+Math.floor(d.food)+' 天，从这里到冲顶一般需要 6 到 8 天。')
 if(d.gas<5)warn.push('气罐只够 '+Math.floor(d.gas)+' 天。')
 let h='<h3>前往'+g.name+'</h3><p class="lead">海拔 '+g.alt.toLocaleString('en-US')+' 米。今天路线上'+wx(g.w)+'，'+levels[g.level]+'。</p>'
 if(!c.camp)h+='<p class="lead">从大本营出发后，后面几个营地只能用这次带上去的物资。</p><div class="goods">'+Object.entries(supplies).filter(([k])=>c.base[k]>=1||pack[k]).map(([k,o])=>'<div class="good">'+pic(o.art)+'<div><b>'+o.name+'</b><small>大本营有 '+Math.floor(c.base[k]||0)+'</small></div><div class="step"><button data-go="load:'+k+':-1" '+(pack[k]>=1?'':'disabled')+'>−</button><strong>'+Math.floor(pack[k])+'</strong><button data-go="load:'+k+':1" '+(pack[k]+1<=(c.base[k]||0)+.01?'':'disabled')+'>＋</button></div></div>').join('')+'</div>'
 h+='<div class="table"><div class="line"><span>物资总重</span><b>'+l.kg.toFixed(1)+' 公斤'+(l.early>1?'，已提前运上去 '+Math.round(l.early)+' 公斤':'')+'</b></div><div class="line"><span>全队一趟能背</span><b>'+l.cap+' 公斤</b></div><div class="line"><span>需要搬运</span><b>'+l.trips+' 趟'+(l.trips>1?'，多用 '+(l.trips-1)+' 天':'')+'</b></div><div class="line"><span>你自己背</span><b>'+l.mine.toFixed(1)+' 公斤</b></div></div>'
 const at=starts.find(o=>o.h===start);h+='<div class="field tall"><span>出发时间<small>'+at.tip+'</small></span><div class="seg">'+starts.map(o=>'<button data-go="start:'+o.h+'" class="'+(o.h===start?'on':'')+'">'+o.name+'</button>').join('')+'</div></div>'+(c.scouted?.[g.to]?'<p class="lead">夏尔巴已经探过这段路，裂缝都插了标记，也知道哪里容易掉冰。</p>':'')
 h+=g.stop.length?'<ul class="warn">'+g.stop.map(t=>'<li>'+t+'</li>').join('')+'</ul>':warn.length?'<ul class="warn soft">'+warn.map(t=>'<li>'+t+'</li>').join('')+'</ul>':''
 return h+'<button class="go" data-go="leave" '+(g.stop.length?'disabled':'')+'>出发</button>'
}
export function planning(c){
 const going=[...c.crew],max=worn.mask.options[c.worn.mask].flow?bottlesFor(c,going):0
 return {hour:23,flow:max?2:0,bottles:max,going,turn:13}
}
// The numbers a climber would work out in the tent the evening before.
export function estimate(c,p){
 const base=(c.side==='S'?15.2:17.1)*({0:1.35,1:1.11,2:1,4:.89}[p.flow])*(1.09-c.fit*.0018),jam=C.crowd(c)*({21:.5,23:1,1:.72}[p.hour])*1.7
 return {hours:base+jam,jam,air:p.flow?p.bottles*20/p.flow:0,top:(p.hour+(base*.6+jam))%24}
}
const clock=h=>String(Math.floor(h)).padStart(2,'0')+':'+String(Math.floor(h%1*6)*10).padStart(2,'0')
export function summitView(c,p){
 const r=C.summitReady(c),e=estimate(c,p),max=worn.mask.options[c.worn.mask].flow?bottlesFor(c,p.going):0,o2=Math.floor(C.stock(c).o2||0),pick=(k,list,f)=>'<div class="seg">'+list.map(v=>'<button data-go="plan:'+k+':'+v+'" class="'+(p[k]===v?'on':'')+'">'+f(v)+'</button>').join('')+'</div>',warn=[]
 if(p.flow&&e.air<e.hours+1)warn.push('按这个流量，氧气会在回到营地之前用完。冲顶途中可以调低流量。')
 if(!p.flow)warn.push('不使用氧气，速度会慢很多，温度下降更快。')
 if((c.pack.cell||0)<1&&p.hour===21)warn.push('晚上九点出发要摸黑走八个小时，头灯只有一组电池。')
 if(c.acc<6900)warn.push('适应高度只有 '+Math.round(c.acc)+' 米，体力消耗会明显加快。')
 if(c.stam<60)warn.push('体力只有 '+Math.round(c.stam)+'，建议多休整一天。不过在这个高度停留，健康也会下降。')
 return '<h3>冲顶计划</h3><p class="lead">明天峰顶'+wx(r.w)+'，'+levels[r.level]+'。预计有'+(e.jam>.7?'很多':'少量')+'队伍同时出发，排队约 '+Math.round(e.jam*60)+' 分钟。'+(c.intel>=0&&goingOn(c,c.day+1).length?goingOn(c,c.day+1).map(t=>t.name).join('、')+'也打算明天冲顶。':'')+'</p>'
 +'<div class="field"><span>出发时间<small>早出发排队少，但夜路更长</small></span>'+pick('hour',[21,23,1],v=>clock(v))+'</div>'
 +'<div class="field"><span>自己用的氧气<small>营地有 '+o2+' 瓶，每名随队夏尔巴自己用 1 瓶</small></span><div class="step"><button data-go="bottle:-1" '+(p.bottles?'':'disabled')+'>−</button><strong>'+p.bottles+'</strong><button data-go="bottle:1" '+(p.bottles<max?'':'disabled')+'>＋</button></div></div>'
 +(p.bottles?'<div class="field"><span>起始流量<small>每分钟升数，途中随时可以调整</small></span>'+pick('flow',[1,2,4],v=>v+' 升')+'</div>':'')
 +(c.crew.length?'<div class="field"><span>随队夏尔巴<small>每人替你多背两瓶氧气</small></span><div class="seg">'+c.crew.map(id=>'<button data-go="going:'+id+'" class="'+(p.going.includes(id)?'on':'')+'">'+crew[id].name.split('·')[0]+'</button>').join('')+'</div></div>':'')
 +'<div class="field"><span>最晚折返时间<small>到点还没登顶就往回走</small></span>'+pick('turn',[11,13,15],v=>clock(v))+'</div>'
 +'<div class="table"><div class="line"><span>预计往返用时</span><b>'+e.hours.toFixed(1)+' 小时</b></div><div class="line"><span>氧气可以支持</span><b>'+(p.flow?e.air.toFixed(1)+' 小时':'不使用')+'</b></div><div class="line"><span>预计登顶时间</span><b>'+clock(e.top)+'</b></div></div>'
 +(r.stop.length?'<ul class="warn">'+r.stop.map(t=>'<li>'+t+'</li>').join('')+'</ul>':warn.length?'<ul class="warn soft">'+warn.map(t=>'<li>'+t+'</li>').join('')+'</ul>':'')
 +'<button class="go" data-go="summit" '+(r.stop.length?'disabled':'')+'>'+C.dateOf(c.day+(p.hour<12?1:0))+' '+clock(p.hour)+' 出发冲顶</button>'
}
export const night=c=>c.slot>1
export {routes,extras,stockKg,wornKg}
