import * as M from './solo.js'
import {routes,gust,field,clamp} from './expedition.js'
import {supplies} from './gear.js'
import {dateOf} from './campaign.js'
import {pic} from './prep.js'
import {can} from './toy.js'
// The solo alpine-style climb: screens, walking and saving. The normal expedition
// lives in main.js and knows this file only through the object made here.
// run: the whole climb. b = run.body: the climber (solo.js). v = run.view: where the
// walker stands in the lent section. s: what the renderer shows.
const KEY='everest-solo-1',BEST='everest-solo-best-1',BOARD=3
export const paces=[['慢',.58],['稳',.67],['快',.80]]
const things=[
 ['tent','帐篷',null,'没有帐篷只能挖雪台坐着过夜，睡不好，也更冷'],['bag','睡袋',null,'在高处过夜时保暖'],['mat','防潮垫',null,'隔开雪面，睡得更好'],['stove','炉具','gas','没有炉具就没有水喝'],
 ['gas','气罐','gas','在高处融 1 升雪水大约用掉五分之一罐',6],['food','食物','food','一份是一天的量，高处胃口很差',7],['cells','头灯电池','cell','头灯里已经有一组，每组用 6 小时',4],
 ['rope','细绳和雪锥',null,'下撤经过冰壁、雪沟和岩坡时，站得更稳'],['med','地塞米松','med','脑水肿或肺水肿时争取几个小时，只能用一次'],['spare','备用手套','mitt','减轻冻伤']]
const slopes=[['北坳冰壁',7000],['北壁横切',7900],['诺顿雪沟',8300]]
const load=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}}
const dayName=k=>['今天','明天','后天'][k]||k+' 天后'
export const kilos=n=>n.toFixed(1)+' 公斤'
export const firm=x=>x>1?['会滑动','v2']:x>.85?['很不稳','v2']:x>.5?['一般','v1']:['稳定','v0']
export const hm=m=>String(Math.floor(m/60)%24).padStart(2,'0')+':'+String(Math.floor(m%60)).padStart(2,'0')
export const later=(m,now)=>{const n=Math.floor(m/1440)-Math.floor(now/1440);return n<1?'':n===1?'第二天 ':n+' 天后的 '}
export const near=m=>{const h=Math.round(m/30)/2;return Math.floor(h)%24+(h%1?' 点半':' 点')}
// The moment to brake: half width of the marked zone, seconds until the speed is too
// high, one sweep of the slider, seconds lost by a miss, seconds before it counts.
export const SWEEP=.7,MISS=.45,LEAD=.6
export const grip=open=>({w:.03+.10*open,time:1.1+1.5*open})
// What a climber can find out about the own body. No numbers of the rules are shown.
export function signs(b,muddled=b.brain>.7){
 const pick=(x,l)=>l.find(([a])=>x<a)[1],w=b.water
 const out=[
  ['呼吸',b.lung>.55?['平躺也喘不上气，胸口有水泡声',2]:b.lung>.3?['休息时也很急促，开始咳嗽',1]:pick(b.h,[[7300,['走几步喘几口，停下来能平复',0]],[8200,['每走十来步就要停下来喘',0]],[Infinity,['每走两三步就要喘很久',0]]])],
  ['头和脚步',pick(b.brain,[[.18,['头脑清楚',0]],[.38,['有些头痛',0]],[M.ATAXIA,['头痛厉害，恶心',1]],[.8,['沿直线走不稳，已经是脑水肿',2]],[Infinity,['意识模糊，随时会昏迷',2]]])],
  ['口渴',pick(w,[[.5,['不渴，尿的颜色正常',0]],[1.3,['口干，尿很黄',0]],[2.2,['嘴唇开裂，几乎没有尿',1]],[Infinity,['严重脱水，血很黏稠',2]]])],
  ['手指',b.frost>.5?['发白发硬，已经冻伤',2]:pick(b.hand,[[.34,['没有知觉，正在冻伤',2]],[.6,['发麻，握冰镐很费力',1]],[Infinity,['冷，但是能活动',0]]])],
  ['力气',pick(b.fatigue+(b.gly<.18?.2:0),[[.25,['还很充足',0]],[.5,['腿开始发沉',0]],[.75,['很累，动作变慢',1]],[Infinity,['快要走不动了',2]]])],
  ['睡意',pick(b.awake,[[14,['清醒',0]],[24,['有些困',0]],[Infinity,['困得睁不开眼，容易出错',1]]])]]
 out.splice(5,0,['双腿',pick(b.legs??.3,[[.45,['站得很稳',0]],[.68,['有些发抖，休息一刻钟会好',1]],[Infinity,['抖得厉害，很容易滑倒',2]]])])
 if(b.hurt)out.push(['伤势',['摔伤的地方很疼，走得更慢',b.hurt>.5?2:1]])
 return muddled?out.map(([k],i)=>[k,i===1?['你沿着雪面走了几步，走不成直线',2]:['你数了几遍，每次的结果都不一样',1]]):out
}
const signTable=b=>'<div class="table signs">'+signs(b).map(([k,[t,l]])=>'<div class="line l'+l+'"><span>'+k+'</span><b>'+t+'</b></div>').join('')+'</div>'

export function Lone(ui){
 const {$,panel,close,toast,words}=ui
 let run=null,b=null,v=null,s=null,busy=false,paintAt=0,saveAt=0,shelf='days',falling=0,visit=0,calm=0,preparing=''
 const legs=M.legs,leg=()=>legs[v.leg],row=()=>routes[s.side][s.i]
 // crossing: standing at a join while the next section is laid out. halt: stopped until the breath is back.
 // v.debt: how short of air (solo.js, gasp). effort, heart, bow: breath, heart and back follow it.
 let crossing=false,halt=false,effort=.2,beat=0,heart=90,thump=0,bow=0
 const strength=()=>M.force(b)
 const saved=()=>load(KEY)
 function save(){if(!run)return true;try{run.over?localStorage.removeItem(KEY):localStorage.setItem(KEY,JSON.stringify(run));return true}catch{return false}}
 // ---- Base: days, stores, setting out ----
 function start(seed=Math.floor(Math.random()*1e9)){run=M.base(seed);b=v=s=null;shelf='days';save();camp()}
 function begin(){
  const old=saved();if(old)return panel('重新开始吗','上一次的单人攀登还没有结束，重新开始以后会被覆盖。',[['重新开始',()=>{close();intro()}],['取消',close]])
  intro()
 }
 function intro(){
  panel('阿式单人攀登','你一个人从北坡攀登珠峰，没有路绳、路标旗、氧气瓶，也没有人能来救你。所有东西都要自己背，喝的水要自己融雪。\n\n登顶只算完成一半，回到 6,500 米的前进营地才算成功。遇难以后不能读取存档重来。\n\n路线参考 1980 年的首次单人登顶，经过北坳、北脊，横切北壁，从诺顿雪沟到达顶峰。这是虚构的体验，不能作为登山指南。',[['开始',()=>{close();start()}],['返回',close]],'','单人挑战')
 }
 function resume(){
  run=saved();if(!run)return ui.hero()
  b=run.body;v=run.view;if(run.phase==='base')return camp()
  enter(()=>{if(b.over)finish();else if(run.night)bivouac();else if(b.slip)slip();else if(b.peak&&v.up)top();else tell()})
 }
 function camp(){
  ui.show('prep');$('prep').style.setProperty('--photo','url('+ui.backdrop+')');const box=$('prep'),old=box.querySelector('.shelf'),y=old?.dataset.tab===shelf?old.scrollTop:0
  box.innerHTML=page();const now=box.querySelector('.shelf');now.dataset.tab=shelf;now.scrollTop=y
 }
 function skyTable(){
  const top=M.outlook(run,M.TOP),low=M.outlook(run,7300),cell=(w,a,z)=>'<td class="v'+(w.snow||w.wind>=z?2:w.wind>=a?1:0)+'"><b>'+w.wind+'</b><small>'+(w.snow?'有雪':w.temp+'°')+'</small></td>'
  return '<table><tr><th></th>'+top.map((w,k)=>'<th>'+(k?dateOf(w.day).replace(/ /g,''):'今天')+'</th>').join('')+'</tr><tr><th>峰顶</th>'+top.map(w=>cell(w,32,48)).join('')+'</tr><tr><th>7,300 米</th>'+low.map(w=>cell(w,40,60)).join('')+'</tr></table><p class="lead">数字是风速，单位公里/小时。表里是上午的风速，下午三点左右会接近两倍。越往后的预报越不准。从出发到登顶一般需要三天，下撤还要一到两天。北壁上下午经常起雾。</p>'
 }
 function page(){
  const kg=M.weigh(run.pack),left=M.SEASON-run.day,p=run.pack;let body=''
  if(shelf==='days'){
   const pits=run.pit===run.day?slopes.map(([n,h])=>{const [t,c]=firm(M.pit(run,h));return '<div class="line"><span>'+n+'</span><b class="tag '+c+'">'+t+'</b></div>'}).join(''):''
   body='<h3>天气预报</h3>'+skyTable()+'<h3>今天做什么</h3><div class="deeds">'+Object.entries(M.trips).map(([k,t])=>{const why=M.tripStop(run,k);return '<button class="deed" data-go="solo:trip:'+k+'" '+(why?'disabled':'')+'><b>'+t.name+'</b><small>'+(why||t.tip)+'</small></button>'}).join('')+'</div><h3>雪况</h3>'+(pits?'<div class="table">'+pits+'</div><p class="lead">这是今天的情况，按太阳晒到以后估计。显示“很不稳”时不要出发，显示“会滑动”时走上去会引发雪崩。</p>':'<button class="btn" data-go="solo:pit">挖一个雪坑，检查今天的雪层</button>')
    +'<h3>冰镐制动</h3><button class="btn" data-go="solo:brake">练习滑倒以后停下来</button><h3>记录</h3><div class="table">'+run.notes.slice(-5).reverse().map(([d,t])=>'<div class="line"><span>'+t+'</span><b>'+dateOf(d)+'</b></div>').join('')+'</div>'
  }else body='<p class="lead">全部东西都由你一个人背。衣服、冰爪、冰镐和水一共 '+kilos(M.goods.shell)+'，不能减少。背得越重，走得越慢，陡坡上也越不稳。</p><div class="goods">'+things.map(([k,name,art,tip,most])=>{
   const n=p[k]||0,icon=art?pic(supplies[art].art):'',text='<div><b>'+name+'</b><small>'+tip+'</small><em>'+kilos(M.goods[k]).replace(/^0\.0/,'0.1')+'</em></div>'
   return most?'<div class="good">'+icon+text+'<div class="step"><button aria-label="减少'+name+'" data-go="solo:pack:'+k+':-1" '+(n?'':'disabled')+'>−</button><strong>'+n+'</strong><button aria-label="增加'+name+'" data-go="solo:pack:'+k+':1" '+(n>=most?'disabled':'')+'>＋</button></div></div>'
    :'<button class="good'+(n?' on':'')+'" data-go="solo:pack:'+k+'">'+icon+text+'<span class="tick">'+(n?'已带':'不带')+'</span></button>'}).join('')+'</div>'
  const warn=[]
  if(run.acc<7300)warn.push('适应高度只有 '+(Math.round(run.acc/50)*50).toLocaleString('en-US')+' 米左右，到 7,800 米以上很容易得脑水肿。')
  if(run.tire>=.45)warn.push('身体还没有恢复，建议先休息。')
  if(!p.stove||!p.gas)warn.push('没有炉具或者气罐，路上没有水喝。')
  if(p.stove&&p.gas===1)warn.push('一个气罐大约只能融 5 升水，不够两个晚上。')
  if(!p.tent||!p.bag)warn.push('没有帐篷或者睡袋，很难在高处休息。')
  if(kg>15.5)warn.push('背包很重，速度会明显变慢。')
  const bad=run.pit===run.day&&slopes.map(([n,h])=>[n,M.pit(run,h)]).filter(([,x])=>x>.85)
  if(run.pit!==run.day)warn.push('今天还没有检查雪层。')
  else for(const [f,end] of [[x=>x>1,'会滑动，今天不要出发。'],[x=>x<=1,'很不稳，今天不适合出发。']]){const l=bad.filter(([,x])=>f(x));if(l.length)warn.push('雪坑显示'+l.map(([n])=>n).join('、')+end)}
  const w=M.outlook(run,M.TOP,3)[2];if(w.wind>40||w.snow)warn.push('预报显示后天峰顶'+(w.snow?'有雪':'风速 '+w.wind+' 公里/小时')+'。')
  return '<header><button class="back" data-go="home">返回</button><h2>单人攀登　'+dateOf(run.day)+'</h2></header><div class="work"><div class="shop"><nav><button data-go="solo:tab:days" class="'+(shelf==='days'?'on':'')+'">适应和天气</button><button data-go="solo:tab:pack" class="'+(shelf==='pack'?'on':'')+'">背包</button></nav><div class="shelf">'+body+'</div></div>'
   +'<aside><div class="table"><div class="line"><span>登山季还剩</span><b>'+left+' 天</b></div><div class="line"><span>身体适应的高度</span><b>约 '+(Math.round(run.acc/50)*50).toLocaleString('en-US')+' 米</b></div><div class="line"><span>疲劳</span><b>'+(run.tire<.2?'已经恢复':run.tire<.45?'有些累，可以出发':'很累')+'</b></div><div class="line"><span>背包总重</span><b>'+kilos(kg)+'</b></div></div>'
   +(warn.length?'<ul class="warn soft">'+warn.map(t=>'<li>'+t+'</li>').join('')+'</ul>':'<p class="fine2">身体、天气和雪层都适合出发。</p>')
   +'<div class="field"><span>出发时间</span><div class="seg">'+[2,4,6].map(h=>'<button data-go="solo:hour:'+h+'" class="'+(run.hour===h?'on':'')+'">'+h+' 点</button>').join('')+'</div></div><button class="go" data-go="solo:depart">今天出发<small class="sum">背包 '+kilos(kg)+'</small></button></aside></div>'
 }
 const at={
  tab:k=>{shelf=k;camp()},hour:h=>{run.hour=+h;save();camp()},pit:()=>{run.pit=run.day;shelf='days';ui.cue('probe');save();camp()},
  pack:(k,n)=>{const t=things.find(t=>t[0]===k);run.pack[k]=n?clamp((run.pack[k]||0)+ +n,0,t[4]):run.pack[k]?0:1;save();camp()},
  trip:k=>{if(M.tripStop(run,k))return;const a=Math.round(run.acc/10)*10,out=M.goTrip(run,k),up=Math.round((run.acc-a)/10)*10;run.notes.at(-1)[1]=M.trips[k].name+'，适应高度 +'+Math.max(0,up)+' 米';save();if(run.day>=M.SEASON)return late();camp();panel(M.trips[k].name,out.join('\n')+(up>5?'\n身体适应的高度提高了大约 '+up+' 米。':''),[['知道了',close]],'',dateOf(run.day))},
  depart:()=>{if(run.pit!==run.day)return panel('今天还没有检查雪层','新雪和大风以后，北坳冰壁和北壁横切容易雪崩。挖一个雪坑可以看出今天能不能走。',[['先检查雪层',()=>{close();at.pit()}],['直接出发',()=>{close();off()}],['取消',close]]);if(slopes.some(([,h])=>M.pit(run,h)>1))return panel('雪层会滑动','雪坑显示今天有陡坡会滑动，走上去会引发雪崩。',[['改天再出发',close],['仍然出发',()=>{close();off()}]]);off()},
  pace:k=>{v.pace=+k;paint()},rest:()=>rest(),check:()=>check(),tent:()=>settle(),turn:()=>turn(),face:()=>face(),
  brake:()=>practise(),melt:n=>night('融雪',()=>M.melt(b,+n)),sleep:h=>night('睡觉',()=>M.sleep(b,+h)),drug:()=>night('服药',()=>{M.drug(b);M.sleep(b,.5)}),
  light:()=>pull(true),strike:()=>pull(false),fold:()=>{$('bivy').classList.toggle('shut')}
 }
 const late=()=>{run.over='season';save();panel('登山季结束','季风已经到来，北壁上每天都在下雪。你没有等到合适的机会，收拾东西离开了营地。',[['回到首页',ui.hero]],'','单人挑战')}
 function off(){
  b=M.set(run);v=run.view={leg:0,up:true,facing:'out',pace:1,x:0,walked:0,marks:[],melted:0,warned:{}};mark('从 6,500 米出发')
  enter(()=>toast(words('点自动行进开始走。左上角可以调整步速，走得越快越容易累。','按空格键自动行进，按 1、2、3 调整步速。走得越快越容易累。'),9))
 }
 const mark=t=>v.marks.push([Math.round(b.min),Math.round(b.h),t])
 // ---- The lent section ----
 // Where a height lies along the track of the section shown, also when it belongs to another one.
 function along(h){
  const k=Math.max(0,legs.findIndex(l=>h<l.to-1e-6)),l=legs[k],[a,z]=l.track;let d=a+clamp((h-l.from)/(l.to-l.from),0,1)*(z-a)
  for(let j=v.leg;j<k;j++)d+=legs[j].track[1]-legs[j+1].track[0];for(let j=v.leg;j>k;j--)d+=legs[j].track[0]-legs[j-1].track[1]
  return d
 }
 function stage(soft){
  const old=s
  const l=leg(),side=l.scene[0],i=+l.scene[1],n=routes[side][i][5],w=M.sky(b)
  const place={from:l.from,to:l.to,rock:l.rock,track:l.track,legs,n:v.leg}
  s={solo:true,side,i,place,d:along(clamp(b.h,l.from,l.to-1e-3)),x:v.x,time:soft&&old?old.time:0,soft:!!(soft&&old),leg:0,walked:v.walked,dir:1,seed:run.seed,stamina:80,warm:80,weather:M.noise(run.seed,'sway',M.dayOf(b))*7,lamps:{},passed:{},hour:2,party:0,crew:[],guests:[],clock:b.min,air:{wind:0,cloud:0},tent:{}}
  if(b.stash&&!run.night&&M.search(b)<=.05){const d=along(b.stash.h);if(d>-34&&d<n+44)s.tentAt=d}
  pose(w);ui.s=s
 }
 function pose(w=M.sky(b)){
  s.dir=v.up||v.facing==='in'?1:-1;s.back=!v.up&&v.facing==='in';s.clock=b.min;s.air.wind=clamp((w.wind-10)/72,0,1);s.air.cloud=clamp((w.snow?1:.06)+.75*w.fog,0,1);s.kmh=Math.round(w.wind);s.mist=.8*w.fog
  s.dark=!(b.lamp>0||b.pack.cells>0);s.stamina=100*strength().now
 }
 // A few steps, and the heart races and the breath tears; a stop, and both come down again.
 function breathe(dt,moving){
  const a=moving?{move:v.up?1:-1,pace:paces[v.pace][1],facing:v.facing}:{move:0},d=v.debt=M.gasp(b,v.debt||0,dt,a,v.spent=M.weary(b,v.spent||0,dt,a)),up=clamp((b.h-6500)/2350,0,1)
  const want=clamp(.10+.10*up+.85*d**1.5+(b.lung>.3?.18:0),.10,1),pulse=M.pulse(b,d)
  effort+=(want-effort)*(1-Math.exp(-dt/(want>effort?.7:.9)));heart+=(pulse-heart)*(1-Math.exp(-dt/(pulse>heart?1.2:1.9)))
  bow+=((halt?clamp(1.5*d-.35,0,1):0)-bow)*(1-Math.exp(-dt/(halt?.7:.5)))
  beat+=dt/(3.6-2.35*effort);thump+=dt*heart/60;s.breath={at:beat,effort,bow};s.heart={at:thump,rate:heart,force:clamp((d-.45)/.5,0,1)}
 }
 // The picture before melts into the picture after, instead of a cut.
 function change(f,seconds=.8){
  const off=s&&world()?.render&&ui.veil?.(()=>world().render(s,ui.look,false,s.time));f();if(off){world().render(s,ui.look,false,s.time);off(seconds)}
 }
 async function enter(then){
  await ui.ready(()=>{draw();then?.()},legs[v.leg].scene)
  for(const l of [...legs].sort((a,z)=>Math.abs(legs.indexOf(a)-v?.leg)-Math.abs(legs.indexOf(z)-v?.leg)))try{await ui.prepare(l.scene)}catch{break}
 }
 function draw(){
  ui.show('solo');change(()=>{stage();ui.look={x:0,y:0};world().load(s)},1.2);$('flow').innerHTML='';drawn='';close();paint();save()
 }
 const world=()=>ui.world
 // Into the next section, up or down. The climber stops for breath, the next section is
 // laid out in the meantime, and the ground at the join is the same in both.
 async function cross(step){
  // Leaving the climb while the section loads ends all that is still to come of it.
  if(busy)return;busy=crossing=true;const id=visit,late=setTimeout(()=>{if(id===visit&&crossing)toast('正在载入前面的路段',30)},2500)
  v.leg+=step;b.h=step>0?leg().from:leg().to
  const near=[legs[v.leg-1],legs[v.leg+1]].filter(Boolean).map(l=>Promise.resolve(ui.prepare(l.scene)).catch(()=>{})),wait=new Promise(r=>setTimeout(r,900))
  try{await ui.prepare(leg().scene)}catch{clearTimeout(late);if(id!==visit)return;ui.auto=busy=crossing=false;v.leg-=step;b.h=step>0?leg().to:leg().from;return panel('场景载入失败','请检查网络以后再试。',[['重试',()=>{close();cross(step)}],['回到首页',ui.hero]])}
  await Promise.all([wait,...near]);clearTimeout(late)
  if(id!==visit)return
  change(()=>{stage(true);breathe(0,false);world().load(s)},.9);busy=crossing=false;halt=(v.debt||0)>.3;save();paint();toast('');tell()
 }
 const tips=['冰面很陡。滑块出现时，要在橙色区域按下，用冰镐停住滑坠。','北脊风大。阵风来的时候停下来，风小了再走。','从这里开始都是陡坡，滑下去停不住就会遇难。中午前后太阳晒热雪面，雪层更容易裂开。','最陡的一段。累的时候先停下休息，再走。','岩石上只盖着一层薄雪，冰爪很难站稳。','最后一段雪坡。看一下时间，下撤要在天黑以前完成。']
 const back=['快到营地了。这里仍然很陡，看好脚下。','已经离开北壁。这一段不太陡，累了可以就地扎营。','横切北壁往回走。下午风会变大，雪面晒热以后也容易裂开。','最陡的一段。脚下不稳的时候倒着下。','岩坡上只有一层薄雪，面朝外走很容易打滑。','']
 function tell(){
  const id=(v.up?'leg':'back')+v.leg;if(!v.warned[id]){v.warned[id]=1;const t=(v.up?tips:back)[v.leg];if(t)toast(t,8)}
  // Two places where a night is worth a thought. Nothing to ask of someone who has just slept.
  if(v.up&&b.pack.tent&&!ui.modal&&(v.leg===2||v.leg===3)&&!v.warned['stay'+v.leg]&&b.h<leg().from+20&&!(v.camped>b.h-120)){
   ui.stop();const now=M.clock(b),key='stay'+v.leg
   panel(v.leg===2?'到了 7,800 米的雪台':'到了诺顿雪沟口',(v.leg===2?'这里比较平，搭帐篷大约要一个半小时，再往上更陡，要花的时间更多。':'再往上很陡，搭帐篷要三个小时。很多人从这里轻装冲顶，把帐篷留在原地。')+(now>=11||now<4?'下午风会变大，天黑以后也很难走。':'')+'要在这里过夜吗？',[['在这里扎营',()=>{v.warned[key]=1;close();settle()}],['继续向上',()=>{v.warned[key]=1;close();save()}]],'',hm(b.min))
  }
 }
 // ---- Walking ----
 // Hours pass with the metres climbed: a slow climber needs more of the day for them.
 // With the heart in the throat the edges of the view go dark with every beat.
 function throb(){
  const q=$('throb'),h=s.heart;if(!q||!h)return;const k=h.at%1,p=Math.exp(-k*7)+.55*Math.exp(-(((k-.3)/.09)**2));q.style.opacity=(h.force*(.26+.42*p)).toFixed(3)
 }
 function frame(dt,now){
  if(!run)return
  if(crossing){s.time+=dt;breathe(dt,false);throb();world().render(s,ui.look,false,s.time);ui.sound?.frame(s,false);return}
  if(busy)return
  if(now>saveAt){saveAt=now+5000;save()}
  if(run.night){s.time+=dt;world().render(s,ui.look,false,s.time);ui.sound?.frame(s,false);return}
  const here=s,moving=walk(dt)
  if(!run||s!==here||busy)return
  throb();if(now>paintAt){paintAt=now+160;paint()}
  ui.sound?.frame(s,moving);for(const side of world().render(s,ui.look,moving,s.time))ui.sound?.plant(side,row()[6])
 }
 // One stretch of time on the slope, and whatever comes of it. The tests run it without the picture.
 // Nobody hurries up here: a step, a breath, a step, and every few metres a stop to get
 // the breath back. The more tired, the slower the steps and the more often the stops.
 function walk(dt){
  if(crossing)return false
  const [f0,x]=ui.input(),windy=gust(s),wish=ui.auto?(windy?0:1):Math.max(0,f0),l=leg(),[a,z]=l.track,pace=paces[v.pace][1],before=b.h,fresh=clamp(strength().now/.55,0,1),debt=v.debt||0;let moving=false
  s.x=clamp(s.x+dt*(.5*x*s.dir-(ui.auto?s.x*.6:0)),-field(s).reach,field(s).reach);v.x=s.x
  if(debt>=.97){if(!halt&&!v.warned.gasp){v.warned.gasp=1;toast('你喘不上气，停了下来。缓过来以后会接着走，放慢步速可以多走几步。',7)}halt=true}else if(debt<=.24)halt=false
  const f=halt?0:wish
  if(f>.05){
   const speed=Math.max(4,M.speed(b,pace,v.up?1:-1,v.facing)),wall=row()[6]==='wall',usual=v.up?wall?.31:.54:s.back?wall?.30:.42:wall?.42:.62
   const beat=(1+.7*Math.sin(v.walked*4*Math.PI/1.04-.9))/.714,rate=(l.to-l.from)/(z-a),go=usual*f*clamp(Math.sqrt(speed/(v.up?110:330)),.5,1.25)*(.58+.42*fresh*(2-fresh))*(1.08-.38*debt*debt)
   const minutes=Math.min(dt*14,go*beat*dt*rate/speed*60)
   M.step(b,{move:v.up?1:-1,pace,facing:v.facing,gust:windy},minutes);moving=true
  }else M.step(b,{do:'rest'},dt*(halt?.06:.5))
  if(v.up&&b.h>=l.to-.01)b.h=l.to;if(!v.up&&b.h<l.from)b.h=l.from
  const gone=Math.abs(b.h-before)/(l.to-l.from)*(z-a);s.d=a+clamp((b.h-l.from)/(l.to-l.from),0,1)*(z-a)
  s.walked=v.walked+=(s.back?-1:1)*Math.min(gone,.4);s.time+=dt;pose();breathe(dt,moving)
  const event=happen(moving);return event?false:moving
 }
 function happen(moving){
  const l=leg()
  if(b.over)return finish(),1
  if(b.slip)return slip(),1
  if(b.heard)return crack(),1
  if(b.peak&&!v.topped){v.topped=true;mark('登顶');ui.stop();paint();save();ui.cue('summit');return ui.vista(),1}
  if(!v.up&&b.stash&&b.h<=b.stash.h+.5){b.h=b.stash.h;return found(),1}
  if(v.up&&v.leg<legs.length-1&&b.h>=l.to-.01)return cross(1),1
  if(!v.up&&v.leg&&b.h<=l.from+.01)return cross(-1),1
  if(v.up&&moving)watch()
  // Walking by itself stops once in every section before the first stumble.
  const shaky=(v.up?'shakyUp':'shakyDown')+v.leg
  if(moving&&ui.auto&&!ui.modal&&!v.warned[shaky]&&M.margin(b,{move:v.up?1:-1,pace:paces[v.pace][1],facing:v.facing})<0){v.warned[shaky]=1;ui.auto=false;ui.cue('slip');paint();toast('脚下很不稳，你停了下来。',5)}
  if(!v.up&&v.leg&&!v.warned.face&&legs[v.leg].tech>.4){v.warned.face=1;toast('面朝外走得快，但是容易打滑。'+words('点倒着下','按 V 键')+'可以转身面朝雪坡，更稳，但是慢一半。',9)}
 }
 // The turnaround: once for every promise broken.
 function watch(){
  // Whoever carries the tent can stop for the night anywhere.
  if(b.pack.tent||b.min-(v.asked||0)<60||b.h>M.TOP-60||b.h<7800)return
  const r=M.reckon(b,paces[v.pace][1]),day=Math.floor(b.min/1440),dusk=(day+(b.min%1440>1140?1:0))*1440+1080;if(r.back<dusk+(b.stash?0:1440)||v.warned['dusk'+day])return
  ui.stop();const told=()=>{v.warned['dusk'+day]=1;v.asked=b.min}
  panel('时间不够了','按现在的速度，大约 '+later(r.top,b.min)+near(r.top)+'到顶，回到'+(b.stash?'帐篷':'下面的营地')+'要到 '+later(r.back,b.min)+near(r.back)+'。天黑以后很难看清脚下，也很难找到帐篷。',[['现在掉头下撤',()=>{told();close();turn(true)}],['继续向上',()=>{told();mark('过了折返时间，继续向上');close()}]],'',hm(b.min))
 }
 function crack(){
  ui.stop();ui.cue('thud');save()
  panel('脚下的雪层裂开了','你听到一声闷响，裂纹从脚边向两侧延伸出去。整片雪坡随时会滑下去。'+(v.up?'现在掉头还来得及。':'要尽快离开这片雪坡，也可以就地扎营，等雪层稳定。'),v.up?[['马上掉头',()=>{b.heard=false;mark('雪层开裂，掉头');close();turn(true)}],['继续向上走',()=>{b.heard=false;mark('雪层开裂，继续向上');close();save()}]]:[['继续下撤',()=>{b.heard=false;close();save()}]],'',hm(b.min))
 }
 // Sliding: the axe has to bite before the speed is too high. A worse foothold leaves a
 // narrower moment. The clock stands still while the page is hidden.
 function brake(title,text,open,note,over){
  const {w,time}=grip(open),id=++falling;let left=time+LEAD,last=performance.now(),done=false
  const end=held=>{if(done)return;done=true;const q=$('catcher');if(q)q.style.animationPlayState='paused';over(held)}
  const bite=()=>{
   if(done)return;const r=$('track').getBoundingClientRect(),p=($('catcher').getBoundingClientRect().left+2.5-r.left)/r.width
   if(Math.abs(p-.5)<w)return end(true)
   left-=MISS;ui.cue('ice');$('clipTip').textContent='镐尖从硬雪上弹开了，速度更快了，再试一次！'
  }
  panel(title,text,[['制动',bite]],'<div id="track" style="--a:'+(50-w*100)+'%;--b:'+(50+w*100)+'%"><i id="catcher" style="animation-duration:'+SWEEP+'s"></i></div><div class="load slide"><i></i></div><small id="clipTip">'+note+'</small>',b?'海拔 '+Math.round(b.h).toLocaleString('en-US')+' 米':'练习')
  const tick=now=>{if(done||id!==falling||!run)return;left-=clamp((now-last)/1000,0,.1);last=now;const bar=$('panel').querySelector('.slide i');if(bar)bar.style.width=100*clamp(1-left/time,0,1)+'%';if(left<=0)return end(false);requestAnimationFrame(tick)};requestAnimationFrame(tick)
 }
 function slip(){
  // Closing the page does not give a second chance: each return leaves less time.
  const sky=M.sky(b);v.fall={wind:sky.wind,night:sky.night,hand:b.hand,legs:b.legs,tired:b.fatigue,up:v.up,facing:v.facing};if(b.slip.seen)b.slip.m-=.15;b.slip.seen=1;ui.stop();ui.cue('slip');save()
  brake('滑倒了！','滑块进入橙色区域时，把镐尖压进雪里。',M.allowed(b.slip.m),b.slip.deadly?'下面是几千米的北壁，停不住就会遇难。':b.hurt>=1?'你已经伤得很重，再摔一次就会遇难。':'停不住会摔伤。',held=>{
   const r=M.arrest(b,held?0:1);if(r!=='dead')mark(r==='held'?'打滑，用冰镐停住':'滑坠受伤');save();calm=performance.now()+900;if(b.over)return finish()
   ui.cue(r==='held'?'lock':'slip');close();paint();toast(r==='held'?'冰镐吃住了雪面，你停了下来。先喘几口气，看看还能不能继续走。':'你滑下去几十米才停住，身上受了伤，以后会走得更慢。',6)
   if(r==='hurt'){while(v.leg&&b.h<leg().from)v.leg--;draw()}
  })
 }
 function practise(open=.8){
  brake('练习用冰镐制动','你在营地旁边的缓坡上故意滑倒，练习停下来。滑块进入橙色区域时按下制动。人越累、越冷，橙色区域越窄，时间也越短。',open,'这里很安全，停不住也没有关系。',held=>{
   // A late press for the axe must not choose the next thing.
   const from=performance.now(),after=f=>()=>performance.now()-from>450&&f(),again=['再练一次',after(()=>practise(open))]
   panel(held?'停住了':'没有停住',held?'镐尖压进了雪里。':'你一直滑到了坡底，拍掉身上的雪走了回来。',[...(held?[['再练一次，难一些',after(()=>practise(Math.max(.2,open*.75)))],again]:[again,...(open<.8?[['再练一次，容易一些',after(()=>practise(Math.min(.8,open/.75)))]]:[])]),['回营地',after(()=>{close();camp()})]],'','练习')
  })
 }
 // ---- Decisions on the way ----
 const pass=(minutes,a={do:'rest'})=>{v.debt=(v.debt||0)*Math.exp(-minutes/2);v.spent=(v.spent||0)*Math.exp(-minutes/5);halt=false;for(let k=0;k<minutes&&!b.over;k+=5)M.step(b,a,Math.min(5,minutes-k))}
 function after(text,sec=5){pose();paint();save();if(b.over)return finish();if(text)toast(text,sec)}
 function rest(){if(ui.modal||busy||run.night)return;ui.stop();const c=b.min;pass(15);after('你靠着冰镐休息了 '+Math.round(b.min-c)+' 分钟，'+(b.legs<.3?'双腿不抖了。':'双腿还有些发抖。')+(b.h>7500?'停得越久越冷。':''))}
 function face(){if(v.up||ui.modal||busy)return;v.facing=v.facing==='in'?'out':'in';ui.stop();change(()=>{ui.look={x:0,y:0};pose()});paint();save();toast(v.facing==='in'?'你转过身，面朝雪坡，用两把冰镐往下退。':'你转过身，面朝外往下走。',4)}
 function turn(sure){
  if(busy||run.night||ui.modal&&sure!==true)return;ui.stop()
  const go=()=>{v.up=!v.up;v.facing='out';mark(v.up?'重新向上':'开始下撤');close();if(s.tentAt===undefined&&b.stash)draw();else change(()=>{ui.look={x:0,y:0};pose()});paint();save();toast(v.up?'重新向上走。':'开始下撤。回到 6,500 米才算结束。',5)}
  if(b.peak)return v.up?go():toast('已经登过顶了，继续下撤')
  if(sure===true)return go()
  panel(v.up?'掉头下撤吗':'重新向上吗',v.up?'现在是 '+hm(b.min)+'，海拔 '+Math.round(b.h).toLocaleString('en-US')+' 米。掉头以后，体力和天气允许时还可以再往上走。':'继续向上会用掉更多的体力和时间。',[[v.up?'掉头下撤':'继续向上',go],['取消',close]])
 }
 function check(){
  if(ui.modal||busy)return;ui.stop();pass(3);after();if(b.over||b.slip)return
  const r=M.reckon(b,paces[v.pace][1]),when=m=>later(m,b.min)+near(m)
  const gear=[['气罐',b.pack.gas?b.pack.gas.toFixed(1)+' 个':'没有'],['水壶',b.melted>.1?b.melted.toFixed(1)+' 升':'空的'],['食物',b.pack.food>.05?b.pack.food.toFixed(1)+' 份':'吃完了'],['头灯',s.dark?'没有电':'还能用约 '+Math.round(b.lamp+6*b.pack.cells)+' 小时'],['背包',kilos(M.weigh(b.pack))]]
  const l=leg(),goal=b.min+60*(v.up?l.to-b.h:b.h-l.from)/Math.max(4,M.speed(b,paces[v.pace][1],v.up?1:-1,v.facing)),to=v.up?l.goal:['前进营地','北坳','7,800 米的雪台','诺顿雪沟口','雪沟顶部','岩坡顶部'][v.leg],low=b.stash?.h||M.HOME,home=b.min+60*(b.h-low)/Math.max(20,M.speed(b,paces[v.pace][1],-1,v.facing)*.9)
  panel('检查身体','按现在的步速，大约 '+when(goal)+'走到'+(/^\d/.test(to)?' ':'')+to+(!v.up&&(b.stash||v.leg)?'，'+when(home)+'回到'+(b.stash?'帐篷':'前进营地'):v.up&&b.h>=7750?'，'+when(r.top)+'到顶，'+when(r.back)+'回到'+(b.stash?'帐篷':'前进营地'):'')+'。'+(b.brain>.4?'你不太确定自己算得对不对。':''),[['继续',close]],signTable(b)+'<div class="table">'+gear.map(([a,t])=>'<div class="line"><span>'+a+'</span><b>'+t+'</b></div>').join('')+'</div>',hm(b.min))
 }
 // ---- Nights ----
 function settle(){
  if(ui.modal||busy)return;ui.stop();const h=M.digging(b,v.up),t=b.pack.tent
  panel(t?'在这里扎营吗':'在这里坐着过夜吗',(t?'把雪坡挖平、搭好帐篷':'挖一个能坐下的雪台')+'大约需要 '+(h<1?Math.round(h*60)+' 分钟':h.toFixed(1)+' 小时')+'。'+(h>2?'这里很陡，挖起来很费力。':'')+(b.stash?'帐篷留在 '+Math.round(b.stash.h).toLocaleString('en-US')+' 米了。':''),[[t?'扎营':'挖雪台',()=>{close();M.pitch(b,v.up);if(b.over)return after();run.night={tent:!!t};v.camped=b.h;v.nights=(v.nights||0)+1;mark(t?'扎营':'挖雪台过夜');bivouac()}],['取消',close]],'',hm(b.min))
 }
 let nightAuto=false
 function bivouac(){
  ui.stop();v.debt=v.spent=0;if($('throb'))$('throb').style.opacity=0;ui.show('solo');change(()=>{stage();s.camp=true;s.inside=run.night.tent;s.dir=1;s.back=false;ui.look=run.night.tent?{x:innerWidth<736&&innerHeight>innerWidth?0:-.24,y:-.04}:{x:0,y:0}
  world().load(s)},1.2);close();toast('');save();nights()
 }
 const night=(title,f)=>{
  if(busy||!run.night)return;busy=true;const c=b.min,id=visit;$('fade').innerHTML='<b>'+title+'</b>';$('fade').classList.add('on')
  setTimeout(()=>{if(id!==visit)return;const r=f();save();if(title==='融雪')v.melted+=r;pose();s.dir=1;s.back=false;s.tent.cooking=title==='融雪';$('fade').innerHTML='<b>'+title+'</b><small>'+hm(c)+' 到 '+hm(b.min)+'</small>'
   setTimeout(()=>{if(id!==visit)return;$('fade').classList.remove('on');busy=false;if(b.over)return finish();nights();if(r==='sick')panel('头痛把你惊醒了','你想坐起来，身体却往一边倒。这是脑水肿的症状，在这个高度继续睡会昏迷。',[['知道了',close]],signTable(b),hm(b.min));else if(title==='融雪')toast(r>.05?'融了 '+r.toFixed(1)+' 升水。水会自己慢慢喝完，喝不完的装进水壶。':'气罐空了，没有水。',5)},900)},430)
 }
 function nights(){
  const box=$('bivy');box.hidden=false;$('hud').classList.add('night');const w=M.sky(b),h=M.clock(b),first=h<12?0:1,n=[first,first+1].map(k=>M.omen(b,k)),gas=b.pack.gas,can=b.pack.stove&&gas>.01,[snow,c]=firm(M.slab(b,b.h,{...w,sun:true})),y=box.querySelector('.sheet')?.scrollTop||0
  const sleeps=[2,4,6,8].map(k=>'<button class="small" data-go="solo:sleep:'+k+'">'+k+' 小时<br><small>到 '+near(b.min+k*60)+'</small></button>').join('')
  const tent=run.night.tent,light=v.up&&tent&&b.h>7500
  box.innerHTML='<button id="tuck" data-go="solo:fold">收起</button><div class="sheet"><h2>'+(tent?'帐篷里':'雪台上')+'　'+hm(b.min)+'</h2><small>'+dateOf(M.dayOf(b))+'，海拔约 '+(Math.round(b.h/10)*10).toLocaleString('en-US')+' 米</small>'
   +'<h3>身体</h3>'+signTable(b)
   +'<h3>融雪</h3><p class="lead">剩余气罐 '+gas.toFixed(1)+' 个，每升大约用 '+M.perLitre(b).toFixed(2)+' 个。在这个高度，每晚至少要喝 4 升。这次攀登已经融了 '+v.melted.toFixed(1)+' 升。</p><div class="seg"><button class="small" data-go="solo:melt:1" '+(can?'':'disabled')+'>融 1 升<br><small>约 '+Math.round((26+9*(b.h-6500)/1700)/(tent?1:.7))+' 分钟</small></button><button class="small" data-go="solo:melt:2.5" '+(can?'':'disabled')+'>融 2.5 升<br><small>约 '+((26+9*(b.h-6500)/1700)*2.5/60/(tent?1:.7)).toFixed(1)+' 小时</small></button></div>'
   +'<h3>睡觉</h3><div class="seg">'+sleeps+'</div>'+(b.pack.med&&!b.used?'<button class="small med" data-go="solo:drug">吃地塞米松，只能用一次</button>':'')
   +'<h3>外面</h3><div class="table"><div class="line"><span>现在</span><b>'+(w.snow?'下雪':w.fog>.4?'有雾':w.night?'夜空清晰':'能看见远处')+'，风速约 '+Math.round(w.wind/5)*5+'</b></div>'+n.map((o,k)=>'<div class="line"><span>看云判断'+dayName(k+first)+'峰顶</span><b>'+(o.snow?'可能下雪':o.wind>60?'风很大':o.wind>40?'风偏大':'风不大')+'</b></div>').join('')+'<div class="line"><span>这里的雪层</span><b class="tag '+c+'">'+snow+'</b></div></div></div>'
   +'<div class="leave">'+(light?'<button class="go" data-go="solo:light">轻装出发，帐篷留在这里</button><button class="btn" data-go="solo:strike">收起帐篷，全部背上</button>':'<button class="go" data-go="solo:strike">'+(tent?'收起帐篷出发':'出发')+'</button>')+(v.up?'<button class="btn" data-go="solo:strike:down">收拾东西下撤</button>':'')+'</div>'
  box.querySelector('.sheet').scrollTop=y;$('read').innerHTML='';$('task').textContent='';$('vitals').innerHTML='';$('flow').innerHTML='';drawn=''
 }
 function pull(light){
  const down=pull.down;pull.down=false;if(busy||!run.night)return
  pass(light?20:run.night.tent?40:10);if(light){M.leave(b);mark('轻装出发，帐篷留在原地')}else mark(run.night.tent?'收起帐篷出发':'离开雪台')
  run.night=null;$('bivy').hidden=true;$('hud').classList.remove('night');if(down&&v.up){v.up=false;v.facing='out';mark('开始下撤')}
  b.melted=Math.min(M.CARRY,b.melted);if(b.over)return finish();b.heard=false;draw();toast(light?'帐篷、睡袋和炉具都留下了。回来的时候要能找到这里。':'东西都装进了背包。',6)
 }
 at.strike=dir=>{pull.down=dir==='down';pull(false)}
 // The tent on the way down. In the dark or in cloud it is not simply there.
 function found(){
  ui.stop();const need=M.search(b)
  if(need>.05&&!(v.sought>=need)){
   const w=M.sky(b);save()
   return panel('帐篷应该就在附近',(w.fog>.4?'雾里只能看见几米远':'天已经黑了，头灯只能照亮脚下')+(b.track<.4?'，上山时的脚印已经被风吹平了。':'，脚印断断续续。')+(v.sought?'你已经找了 '+(v.sought*60).toFixed(0)+' 分钟。':'')+(b.hand<.5?'手指已经发麻，再找下去会冻伤。':b.fatigue>.8?'你快要走不动了。':''),[['在附近找半个小时',()=>{M.seek(b,.5);v.sought=(v.sought||0)+.5;close();if(b.over)return after();pose();paint();found()}],['放弃帐篷，继续下山',()=>{b.stash=null;mark('没有找到帐篷，继续下撤');v.sought=0;close();draw()}]],'',hm(b.min))
  }
  // Nothing is packed before the choice: a page closed here opens here again.
  v.sought=99;ui.cue('bag');save();const take=()=>{v.sought=0;M.collect(b);mark('回到帐篷');close()}
  panel('回到了自己的帐篷','帐篷还在，门口积了一层雪。可以进去休息，也可以收起来继续下山。',[['进帐篷休息',()=>{take();run.night={tent:!!b.pack.tent};bivouac()}],['收起帐篷，继续下山',()=>{take();pass(40);if(b.over)return after();draw()}]],'',hm(b.min))
 }
 // ---- What the climber notices without stopping ----
 function warning(){
  const w=M.sky(b),m=M.margin(b,{move:v.up?1:-1,pace:paces[v.pace][1],facing:v.facing,gust:gust(s)},w)
  if(gust(s))return ui.auto?'阵风，你停下来等风小一些':'阵风，停下来稳住身体'
  if(v.up&&M.speed(b,paces[v.pace][1])<8)return '你已经走不动了。'+(b.pack.tent?'扎营喝水休息，或者掉头下撤':'必须马上掉头下撤')
  if(b.brain>M.ATAXIA)return '你走不成直线了，必须马上往下走'
  if(b.lung>M.ATAXIA)return '停下来也喘不上气，必须马上往下走'
  // Name the cause that the player can do most about.
  if(m<.05){
   const sure=m<0?'随时会滑倒':'脚下不太稳',steep=!v.up&&v.facing==='out'
   if(w.wind>58)return '风太大，'+(m<0?'站不稳，休息没有用。':'脚下不太稳。')+(b.pack.tent?'要扎营等风变小'+(v.up?'，或者掉头':steep?'，或者倒着下':''):steep?'倒着下会稳一些':v.up?'要掉头下撤':'走慢一点，尽快离开这里')
   if(b.hand<.45)return '手指冻僵了，握不稳冰镐。'+(b.pack.tent?'要尽快扎营取暖':'尽快往下走')
   if((b.legs??0)>.5)return '双腿发抖，'+sure+'。休息一会儿'+(steep?'，或者倒着下':v.pace?'，或者走慢一点':'')
   if(steep)return sure+'，倒着下会稳一些'
   if(b.fatigue>.7)return '太累了，'+sure+(b.pack.tent?'。要扎营睡觉才能恢复':v.up?'。要掉头下撤':'')
   if(w.night)return '天太黑，'+sure+(v.pace?'。走慢一点':'')
   return sure+(v.pace?'。走慢一点，或者先休息':'。先休息一会儿')
  }
  const f=strength();if(f.now<.25)return '体力快见底了，停下来也缓不过来多少。'+(f.cap<.4?(b.pack.tent?'要扎营睡觉才能恢复':'要省着用，尽快往下走'):'先休息一会儿'+(v.pace?'，或者走慢一点':''))
  if(b.hand<.34)return '手指没有知觉，正在冻伤'
  if(s.dark&&w.night)return '头灯没电了，看不清路'
  if(b.water>1.8)return '嘴唇干裂，需要扎营融雪'
  if(w.fog>.5)return '起雾了，看不清前面的路'
  return b.awake>26?'困得睁不开眼':''
 }
 let drawn=''
 function paint(){
  if(run.night||crossing)return
  const w=M.sky(b),l=leg(),pct=Math.round(100*(b.h-l.from)/(l.to-l.from)),f=strength()
  if(!$('lines'))$('read').innerHTML='<div id="lines"></div><div id="force"><span></span><i><u></u><b></b></i><em></em></div>'
  const bar=$('force').querySelector('i'),now=Math.round(100*f.now*(1-.22*(v.debt||0))*(1-.38*(v.spent||0))),bpm=Math.round(heart);if(bar){bar.previousSibling.textContent='体力 '+now;bar.firstChild.style.width=100*f.cap+'%';bar.lastChild.style.width=now+'%';$('force').className=now<20?'low':now<42?'mid':'';const h=$('force').querySelector('em');if(h){h.textContent='心率 '+bpm;h.className=bpm>158?'hot':bpm>138?'warm':''}}
  $('lines').innerHTML='<b>'+l.name+'　约 '+(Math.round(b.h/10)*10).toLocaleString('en-US')+' 米</b><small>'+dateOf(M.dayOf(b))+' '+hm(b.min)+'　风速约 '+Math.round(w.wind/5)*5+' 公里/小时</small><small>'+(v.up?'前往'+(/^\d/.test(l.goal)?' ':'')+l.goal+'，已走 '+pct:b.peak?'登顶以后下撤，本段还剩 '+pct:'下撤，本段还剩 '+pct)+'%</small>'
  $('vitals').innerHTML='';$('task').textContent=warning()
  const cold=clamp(.6-b.hand,0,.6),dim=clamp(b.brain-.3,0,.7);$('effect').style.boxShadow='inset 0 0 '+(70+Math.round(260*cold+240*dim))+'px '+(cold>dim?'#ddf6ffd0':'#02070ed8')
  const fog=s.mist;$('effect').style.background=fog>.02?'linear-gradient(rgba(214,223,231,'+(.9*fog).toFixed(2)+') 40%,rgba(214,223,231,'+(.6*fog).toFixed(2)+') 72%,rgba(214,223,231,'+(.2*fog).toFixed(2)+'))':''
  if(w.night)$('effect').style.background=''
  const key=[v.pace,v.up,b.peak,v.facing,ui.auto,l.tech>.4,b.pack.tent].join();if(key===drawn)return;drawn=key
  $('flow').innerHTML='<small>步速</small>'+paces.map(([t],i)=>'<button data-go="solo:pace:'+i+'" class="'+(i===v.pace?'on':'')+'">'+t+'</button>').join('')
  const k=t=>'<kbd>'+t+'</kbd>'
  $('lone').innerHTML='<button data-action="auto" class="'+(ui.auto?'active':'')+'">'+(ui.auto?'停下':'自动行进')+'</button><button data-go="solo:rest">休息'+k('R')+'</button><button data-go="solo:check">检查身体'+k('C')+'</button><button data-go="solo:tent">'+(b.pack.tent?'扎营':'过夜')+k('T')+'</button>'+(v.up?'':'<button data-go="solo:face" class="'+(v.facing==='in'?'active':'')+'">'+(v.facing==='in'?'面朝外走':'倒着下')+k('V')+'</button>')+(b.peak&&!v.up?'':'<button data-go="solo:turn">'+(b.peak?'开始下撤':v.up?'掉头':'向上')+'</button>')
 }
 function top(){
  const r=M.reckon(b,paces[v.pace][1])
  panel('登顶，8,848.86 米','现在是 '+hm(b.min)+'。你一个人站在世界最高处，周围没有别人。\n只走完了一半的路。'+(b.stash?'按现在的情况，回到帐篷大约要到 '+later(r.back,b.min)+near(r.back)+'。':''),[['开始下撤',()=>{v.up=false;v.facing='out';mark('开始下撤');close();change(()=>{ui.look={x:0,y:0};pose()});paint();save()}],['拍摄峰顶照片',()=>ui.photo(top)],['继续看风景',()=>ui.vista(true)]],'','出发后 '+Math.round((b.min-b.min0)/60)+' 小时');$('cover').className='low top'
 }
 function map(){panel('单人路线','北坳、北脊、北壁横切、诺顿雪沟、顶峰，原路下撤。',[['返回',close]],legs.map((l,i)=>'<div class="row '+(i===v?.leg?'here':'')+'">'+(i+1)+'　'+l.name+(b?.stash&&b.stash.h>=l.from&&b.stash.h<l.to?'，帐篷在这一段':'')+'<small>'+Math.round(l.from).toLocaleString('en-US')+' 到 '+Math.round(l.to).toLocaleString('en-US')+' 米</small></div>').join(''))}
 function pause(){ui.stop();const ok=save();panel('暂停',ok?'进度已经保存。':'这个浏览器不允许保存数据，关闭页面以后进度会丢失。',[['继续',close],['操作说明',help],['声音设置',ui.mixer],['保存并回到首页',ui.hero]]);ui.sound?.active(0)}
 function help(){panel('操作说明',words('点自动行进一直往前走，再点一次停下。也可以推动左下方的摇杆。在画面其他地方拖动，可以转动视线。','按空格键自动行进，再按一次停下。也可以按住 W 键前进，拖动画面转动视线。')+'\n\n步速：稳步可以一直走。快走一段时间以后双腿会发抖，容易滑倒，休息一刻钟可以恢复。慢走最稳，但是花的时间多。\n\n左上角的体力和心率会实时变化。海拔越高，走几步心率就会冲上去，体力掉得很快，人会自己停下来喘气，缓过来以后再接着走。海拔越高，能连续走的步数越少，缓过来需要的时间越长。放慢步速可以多走几步，累了、没有适应好或者没有喝够水，会更快喘不上气。体力条上浅色的部分是现在能恢复到的最高值，要扎营睡觉、喝水、吃东西才能提高。点检查身体'+words('','（C 键）')+'，可以知道呼吸、头脑和手指的情况。\n\n滑倒以后，滑块进入橙色区域时按下制动'+words('','，或者按空格键')+'。人越累、越冷，留给你的时间越短。\n\n水只能在扎营以后融雪得到。每晚至少要喝 4 升。\n\n冲顶前可以把帐篷留在原地，轻装上去。天黑或者起雾以后，回来时要花时间找帐篷。\n\n下撤时可以倒着下，速度慢一半，站得更稳。',[['知道了',close]])}
 // ---- The end ----
 const list=()=>load(BEST)||[]
 const why={'下撤滑坠':'你在下撤时滑倒，没有停住。疲劳、寒冷和天黑都会让脚步变得不稳。下次可以更早出发，在陡坡上倒着下，站不稳时先休息。','上升滑坠':'你在上升时滑倒，没有停住。脚步不稳的时候，停下来休息或者掉头更安全。','雪崩':'脚下的雪层滑了下去。新雪和大风以后，要等雪层稳定再走上陡坡。听到雪层开裂，要马上离开。','失温':'身体热量耗尽。在高处停留太久，又没有帐篷和睡袋，很快就会失温。','脑水肿昏迷':'脑水肿让你失去了意识。走路不稳就是最后的警告，必须马上下撤。出发前需要适应得更高。','肺水肿':'肺里的积水让你无法呼吸。休息时也喘不上气，就必须马上下撤。','严重脱水':'你太久没有喝水，身体再也支撑不住。水只能用气罐融雪得到，气罐快用完时就要下撤。','体力耗尽，无法移动':'你坐下来以后再也没有站起来。在高处走得太快，水和食物又不够，体力会突然耗尽。'}
 // What went wrong this time, from the state in which it happened.
 function lesson(){
  const f=v.fall
  if(!/滑坠/.test(b.why)||!f)return why[b.why]||b.why
  const facts=[f.wind>50&&'风速约 '+Math.round(f.wind/5)*5+' 公里/小时',f.hand<.45&&'手指已经冻僵',f.legs>.6&&'双腿抖得厉害',f.night&&'天已经黑了',f.tired>.6&&'你已经非常疲劳'].filter(Boolean).slice(0,3)
  const next=!v.nights&&b.awake>13?'你连续走了 '+Math.round((b.min-b.min0)/60)+' 个小时，没有扎营'+(v.melted?'':'，也没有融雪喝水')+'。下次到 7,800 米就扎营，融 4 升水，睡一觉再走。'
   :f.wind>50?'下次选风更小的一天登顶，或者更早出发。风大的时候先扎营，等风变小。':f.night?'下次更早出发，过了折返时间就掉头。':f.hand<.45?'下次多喝水，手指发麻时尽快扎营取暖。'
   :f.legs>.6?'双腿发抖的时候，先休息一刻钟，或者把步速放慢。':!f.up&&f.facing==='out'?'在陡坡上倒着下会稳得多。':'下次扎营时多睡几个小时，喝够水再走。'
  return '你在'+(f.up?'上升':'下撤')+'时滑倒，没有停住。'+(facts.length?'当时'+facts.join('，')+'。':'')+next
 }
 function finish(){
  ui.stop();paint();const done=b.over==='home',win=done&&b.peak,hours=(b.min-b.min0)/60,p=M.points(b);run.over=b.over;let rank=0
  mark(done?'回到前进营地':b.why)
  if(win){const l=list(),e={points:p,hours:Math.round(hours),day:run.day,at:new Date().toISOString().slice(0,10),seed:run.seed};l.push(e);l.sort((a,z)=>z.points-a.points);rank=l.indexOf(e)+1;try{localStorage.setItem(BEST,JSON.stringify(l.slice(0,40)))}catch{}}
  save();const seed=run.seed,rows=[['用时',Math.round(hours)+' 小时'],['最高到达',Math.round(b.best).toLocaleString('en-US')+' 米'],...(b.peak?[['登顶时间',hm(b.peakAt)]]:[]),['打滑',b.stumbles+' 次'],['冻伤',b.frost>.5?'严重':b.frost>.12?'手指轻度冻伤':'没有'],['一共融雪',v.melted.toFixed(1)+' 升'],...(win?[['得分',p+' 分，本机第 '+rank+' 名']]:[])]
  const steps=v.marks.slice(-14).map(([m,h,t])=>'<div class="line"><span>'+t+'<small>'+h.toLocaleString('en-US')+' 米</small></span><b>第 '+(Math.floor(m/1440)+1)+' 天 '+hm(m)+'</b></div>').join('')
  ui.cue(done?'finish':'slip');$('bivy').hidden=true;$('hud').classList.remove('night')
  panel(win?'一个人登顶，安全返回':done?'安全返回':b.peak?'登顶，未返回':'遇难',win?'你独自登上珠峰，又靠自己走回了前进营地。':done?'这次没有登顶，但是你活着回来了。山还在那里，下次可以再来。':lesson()+(b.peak?'\n登顶以后没有回到营地，不计入成绩。':''),[['重新开始，换一次天气',()=>{close();start()}],['用同样的天气再来一次',()=>{close();start(seed)}],['回到首页',ui.hero]],'<div class="table">'+rows.map(([a,t])=>'<div class="line"><span>'+a+'</span><b>'+t+'</b></div>').join('')+'</div><h3>经过</h3><div class="table">'+steps+'</div><small id="sent"></small>','单人挑战',true)
  if(win)submit(p).then(t=>{if($('sent'))$('sent').textContent=t})
 }
 async function submit(score){
  const api=await can('submitScore');if(!api)return ''
  try{await api.submitScore({board:BOARD,score});return '成绩已经提交到在线排行榜。'}catch(e){return e?.type==='not_logged_in'?'登录哔哩哔哩以后，成绩才能进入在线排行榜。':'成绩已经保存在本机。'}
 }
 // Kept for a while: opening the list again must not ask the platform again.
 let asked=null
 async function rank(){
  const mine=list().map(e=>({...e,mine:true})),draw=l=>[...mine,...l].sort((a,z)=>z.points-a.points).slice(0,30).map((e,i)=>'<div class="rank'+(e.mine?' mine':'')+'"><b>'+(i+1)+'</b><div>'+(e.mine?'本机记录':ui.esc(e.name))+'<small>'+(e.mine?e.at+'，用时 '+e.hours+' 小时':'在线玩家')+'</small></div><strong>'+e.points+' 分</strong></div>').join('')||'<p>还没有成绩。</p>'
  panel('挑战榜','单人攀登登顶并安全返回以后才有成绩。满分 1,000 分，用时、打滑、受伤和冻伤都会扣分。',[['返回',close]],'<div class="seg"><button data-go="board:S">南坡</button><button data-go="board:N">北坡</button><button data-go="solo:rank" class="on">单人</button></div><div id="ranks">'+draw([])+'</div>','珠峰攀登模拟器',true)
  if(!asked||Date.now()-asked.at>60000){const api=await can('getRankList');if(!api)return;try{const l=await api.getRankList({board:BOARD,limit:20});asked={at:Date.now(),list:Array.isArray(l)?l.map(e=>({name:String(e.nickname||'匿名').slice(0,16),points:e.score})):[]}}catch{return}}
  if($('ranks')&&$('panel').querySelector('[data-go="solo:rank"]'))$('ranks').innerHTML=draw(asked.list)
 }
 function key(code){
  const i=['Digit1','Digit2','Digit3'].indexOf(code);if(run.night||busy)return
  if(i>=0)at.pace(i);// The key that has just stopped a fall must not send the climber on.
  if(code==='Space'&&performance.now()<calm)return;({Space:()=>{ui.auto=!ui.auto;paint()},KeyR:rest,KeyC:check,KeyT:settle,KeyV:face})[code]?.()
  if(code==='KeyS'||code==='KeyW')ui.auto=false
 }
 return {begin,resume,saved,save,frame,key,pause,map,top,help,go:(k,...a)=>{const free={begin,resume,rank}[k];if(free)free();else if(run)at[k](...a)},
  label(){const r=saved();return r?dateOf(r.phase==='climb'?r.body.day0+Math.floor(r.body.min/1440):r.day)+'，'+(r.phase==='climb'?'海拔约 '+Math.round(r.body.h/10)*10+' 米':'前进营地'):''},
  leave(){save();falling++;visit++;run=b=v=s=null;busy=crossing=false;halt=false;bow=0;$('bivy').hidden=true;$('fade').classList.remove('on');$('hud').classList.remove('night');$('effect').style.background=$('effect').style.boxShadow='';if($('throb'))$('throb').style.opacity=0},
  // Read by the tests.
  look:()=>run&&{run,s,busy,walk,crossing,halt,margin:()=>M.margin(b,{move:v.up?1:-1,pace:paces[v.pace][1],facing:v.facing,gust:gust(s)}),M}}
}
