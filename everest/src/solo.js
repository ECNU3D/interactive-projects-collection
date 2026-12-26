// Rules of the solo alpine-style climb, apart from the normal expedition: the body, the
// weather on the face, steep ground and the days before the climb. research/solo plays
// thousands of climbs with this file to keep the difficulty where it is.
// No DOM and no Math.random(): one seed and one list of decisions give one climb.
// Published figures are marked [P]; everything else is a tuning value of the game.
import {season,at,forecast,noise,clamp} from './campaign.js'
const {exp,max,min,pow,sqrt}=Math

// ---- The line of 1980: north ridge, across the face, Norton Couloir ----
// scene: section of the game that lends its near ground and its light
// at, look: where the mountains are seen from and the point ahead, on the grid of the survey
// rock: the ice towers of the lent section are drawn as rock
// extra: metres of effort beyond the height gained (the traverse is long and flat)
// tech: how steady one has to be, spot: metres between hard moves, deadly: a fall is not stopped
// track: the stretch of the lent section that is walked, metres. One ends where the next begins.
// slab: how readily fresh snow slides, cap: fastest descent facing out, m/h, bivy: hours to dig in
export const legs=[
 {name:'北坳冰壁',goal:'北坳',scene:'N2',track:[8,48],from:6500,to:7028,extra:0,tech:.50,spot:75,deadly:0,slab:.75,cap:420,bivy:.8},
 {name:'北脊',goal:'7,800 米的雪台',scene:'N3',track:[10,56],from:7028,to:7800,extra:60,tech:.30,spot:160,deadly:0,slab:.35,cap:460,bivy:1},
 {name:'北壁横切',goal:'诺顿雪沟口',scene:'S4',track:[26,72],at:[11470,17000],look:[11400,17740],from:7800,to:8230,extra:330,tech:.42,spot:85,deadly:1,slab:1,cap:330,bivy:1.6},
 {name:'诺顿雪沟',goal:'雪沟顶部',scene:'S3',track:[18,54],at:[11400,17740],look:[11330,18050],rock:true,from:8230,to:8570,extra:0,tech:.60,spot:45,deadly:1,slab:.9,cap:300,bivy:3},
 {name:'顶峰岩坡',goal:'顶峰雪坡',scene:'N5',track:[14,52],at:[11330,18050],look:[11160,18330],from:8570,to:8690,extra:30,tech:.58,spot:40,deadly:1,slab:.4,cap:240,bivy:3},
 {name:'顶峰雪坡',goal:'珠峰顶',scene:'N8',track:[32,76],at:[11205,18255],end:[11167,18354],from:8690,to:8848.86,extra:10,tech:.46,spot:60,deadly:1,slab:.4,cap:300,bivy:3}
]
// ---- Tuning values, found with fit.mjs against 1980 and the wanted balance ----
export const K={cost:5.29,base:5.3,able:1.08,gap:0.0666,tire:0.156,dry:0.0329,worn:247,brain:0.013,spiral:4,ease:0.0175,push:0.687,limit:0.675,cold:1.42,steady:1,dark:0.06,gale:0.193,blind:0.0696,back:0.235,grip:3.19,load:0.929,camp:0.0796,shake:.24,haste:.5,rush:1.2,slow:.55,calm:14,tense:38,rest:0.0785,drain:0.884}
export const ATAXIA=.55 // below: headache, nausea. Above: staggering, the sign that nobody may ignore
export const CARRY=1.5 // litres in the bottles
export const TOP=8848.86,HOME=6500
const legAt=h=>legs.find(l=>h<l.to-1e-6)||legs.at(-1)

// ---- Air ----
export const pressure=h=>exp(6.63268-.1112*h/1000-.00149*(h/1000)**2) // [P] West 1996
export const inspired=h=>.2093*(pressure(h)-47)
// [P] end points: 49.1 at sea level, 15.3 ml/kg/min at PIO2 43 (Operation Everest II)
export const vo2max=h=>{const p=inspired(h);return max(8,15.3+33.8*(1-pow(max(0,149-p)/106,1.6)))}

// ---- Things to carry, kg ----
export const goods={shell:6.2,tent:1.4,bag:1.6,mat:.4,stove:.45,gas:.38,food:.62,rope:1.5,med:.15,spare:.35,wands:.5,cells:.12}
export const weigh=p=>goods.shell+['tent','bag','mat','stove','rope','med','spare'].reduce((t,k)=>t+(p[k]?goods[k]:0),0)+(p.wands?goods.wands:0)+goods.cells*(p.cells||0)+goods.gas*(p.gas||0)+goods.food*(p.food||0)

export function start(seed,{day,acc,pack,hour}){
 const c={seed,side:'N',sky:season(seed,'N'),day,kit:{forecast:true},crew:[]}
 return {c,seed,h:HOME,best:HOME,min:hour*60,min0:hour*60,day0:day,acc,pack:{...pack},
  water:-.3,gly:1,fatigue:0,awake:2,worn:0,brain:0,lung:0,core:37,hand:1,frost:0,dex:0,used:false,melted:1,
  // How a body takes to height differs from person to person. Camp shows signs of it.
  touch:.5+.95*noise(seed,'touch'),form:.90+.18*noise(seed,'form'),stumbles:0,moved:0,track:1,lamp:6,hurt:0,peak:false,peakAt:0,over:null,why:'',log:[],n:0,legs:.3}
}
export const clock=s=>s.min/60%24
export const dayOf=s=>s.day0+Math.floor(s.min/1440)
export function sky(s,h=s.h){
 const w=at(s.c,dayOf(s),h),t=clock(s),late=clamp((t-10.5)/5,0,1)*(t<21?1:.4),night=t<5||t>19
 // Fresh snow settles over two to three days.
 let fresh=0;for(let k=0;k<4;k++){const d=dayOf(s)-k;if(d>=0)fresh+=s.c.sky.days[clamp(d,0,47)].snow*[1,.7,.35,.12][k]}
 // Load on the slopes: fresh snow, more where the wind has carried it, more in the sun.
 // What a slope bears is fixed for the day. A snow pit shows how close the two are.
 return {wind:w.wind*(1+.95*late),snow:w.snow,
  // Cloud comes up the face on some afternoons. There are no flags to follow.
  fog:w.snow?1:late*(noise(s.seed,'fog',dayOf(s))<.55?.9:.25),temp:w.temp-(night?7:0),night,fresh:min(3,fresh),sun:!night&&t>10&&t<16}
}
export function slab(s,h=s.h,w=sky(s,h)){
 const drift=max(0,...[0,1].map(k=>s.c.sky.days[clamp(dayOf(s)-k,0,47)].wind-30))/60
 const load=w.fresh*(.45+.5*drift)*legAt(h).slab*(w.sun?1.25:1)*K.load
 return load/(.55+.75*noise(s.seed,'layer',dayOf(s)))
}
export function able(s,h=s.h){
 // Share of the oxygen uptake the body can still use.
 const gap=max(0,h-s.acc-1300)/1000
 const dry=1-K.dry*max(0,s.water-.5),empty=s.gly<.18?.72+.28*s.gly/.18:1,sleepy=1-.012*max(0,s.awake-18)
 return clamp((K.able-K.gap*gap)*s.form*dry*empty*sleepy*(1-K.tire*s.fatigue)*(1-.38*s.lung)*(1-.22*s.worn),.2,1.4)
}
// Climbing speed, metres of height per hour, at a share of the present maximum.
export function speed(s,pace,dir=1,facing='out'){
 const w=sky(s),l=legAt(dir>0?s.h:s.h-1),load=1+(weigh(s.pack)+min(CARRY,s.melted))/78,wade=1+.30*w.fresh*(l.slab>.3?1:.5)
 const o2=vo2max(s.h)*able(s)*pace,steep=(l.to-l.from)/(l.to-l.from+l.extra)
 // Cost of height fitted to the hours of 1980 (see check() in sim.mjs): breaking trail
 // alone takes far more oxygen than the lifting itself.
 let v=max(0,o2-K.base)/K.cost*100/(load*wade)*steep
 // Going down needs far less oxygen, so an exhausted climber still creeps.
 if(dir<0)v=l.cap*clamp((vo2max(s.h)*able(s)*pace-3.6)/5,.10,1)/(1+.2*w.fresh)*(facing==='in'?K.slow:1)
 v=min(v,l.cap)
 if(w.night)v*=s.lamp>0||s.pack.cells>0?.86:.25;v*=1-.55*clamp((w.wind-38)/45,0,1);v*=1-(dir<0?.45:.25)*w.fog
 return v*(1-.45*max(0,s.brain-.35))*(1-.35*s.hurt)
}
// Clear-headedness: drives slips, and in the game how exact the watch and map are.
export const mind=s=>clamp(1.02-.34*max(0,s.fatigue-.25)-.85*max(0,s.brain-.3)-.010*max(0,s.awake-16)-.05*max(0,s.water-1.5)-(s.gly<.15?.10:0)-(s.core<35.5?.25:0),.1,1)
// The strength on the screen, 0 to 1. cap: what is left of it today, only sleep, food and
// water bring it back. now: falls while climbing, comes back within minutes of standing still.
export function force(s){
 const cap=clamp(1-.72*s.fatigue-(s.gly<.18?.12:0)-.10*clamp((s.h-HOME)/(TOP-HOME),0,1),.08,1)
 return {cap,now:cap*(1-.82*clamp(((s.legs??.3)-.1)/.9,0,1))}
}
// Short of air, 0 to 1, in seconds of the player's time. Low down a steady pace can be
// kept up. High up a few steps use up what the blood holds; standing still brings most of
// it back, the more slowly the higher. The hours of the climb already count these stops.
// spent: what the muscles have used up. It goes with every step and comes back several
// times more slowly than the breath, so a longer stop buys more steps afterwards.
const lasting=(s,a)=>66*exp(-(s.h-HOME)/1000)*clamp(able(s)/.85,.6,1.2)*(.67/a.pace)**2.6*(a.move>0?1:a.facing==='in'?2:3.2)
export function weary(s,q,dt,a){
 const up=clamp((s.h-HOME)/(TOP-HOME),0,1);return clamp(a.move?q+dt*(.22/lasting(s,a)-q*(1-up)/60):q*exp(-dt/(13+25*up)),0,1)
}
export function gasp(s,d,dt,a,spent=0){
 const up=clamp((s.h-HOME)/(TOP-HOME),0,1),fit=clamp(able(s)/.85,.6,1.2)
 if(!a.move)return max(0,d*exp(-dt*fit/(2.6+2.4*up))-dt*.004)
 const hold=lasting(s,a)*(1-.25*spent)
 return min(1,d+dt*(1/hold-.011*(1-up)*d))
}
// Beats per minute that go with it; the heart itself follows a moment later.
export const pulse=(s,d)=>84+24*clamp((s.h-HOME)/(TOP-HOME),0,1)+70*d+8*clamp(s.fatigue,0,1)
// How surely a hard move goes. Nothing is drawn by lot: above 0 it always holds, below
// it the climber stumbles and has to stop the fall with the axe, in less and less time.
export function margin(s,a,w=sky(s),l=legAt(a.move<0?s.h-1:s.h)){
 const calm=clamp(mind(s)*(.72+.28*clamp(s.hand*1.6,0,1))*(1-.25*min(1,s.frost))*(1-.3*s.hurt),0,1)
 const light=s.lamp>0||s.pack.cells>0
 return K.steady*calm-l.tech-(w.night?(light?K.dark:.4):0)-K.gale*(max(0,w.wind-28)/30)**1.4-K.blind*w.fog-(a.move<0?(a.facing==='in'?.02:K.back):0)
  -(a.gust?.16*clamp((w.wind-20)/30,0,1):0)-K.haste*(a.pace-.67)-K.shake*((s.legs??.3)-.4)-(weigh(s.pack)>11?.012*(weigh(s.pack)-11):0)+(s.pack.rope&&a.move<0&&l.tech>.5?.14:0)
}
// Stopping a fall with the axe. late: 0 at once, 1 far too late. Returns what happened.
export const allowed=m=>1/(1-K.grip*m*2.2)
export function arrest(s,late){
 const {m,up,deadly,from}=s.slip;s.slip=null
 if(late<=allowed(m))return 'held'
 if(deadly||s.hurt>=1){lose(s,'dead',up?'上升滑坠':'下撤滑坠');return 'dead'}
 s.hurt+=.5;s.fatigue+=.12;s.h=max(from,s.h-40);return 'hurt'
}
const chill=(t,v)=>v<5?t:13.12+.6215*t-11.37*pow(v,.16)+.3965*t*pow(v,.16)
const lose=(s,over,why)=>{if(!s.over){s.over=over;s.why=why}}

// act: {move:1|0|-1,pace,facing:'out'|'in',gust,do:'rest'|'melt'|'sleep'}
export function step(s,a,dt=10){
 if(s.over)return s
 s.n++;const w=sky(s),hr=dt/60,h0=s.h,l=legAt(a.move<0?s.h-1:s.h),inside=!a.move&&s.pack.tent&&a.do!=='rest'
 let use=.16
 if(a.move){
  const v=speed(s,a.pace,a.move,a.facing);s.h=clamp(s.h+a.move*v*hr,HOME,TOP);use=a.move>0?a.pace:a.pace*.62
  const gone=Math.abs(s.h-h0)
  s.fatigue+=hr*(K.ease*(a.pace/.67)**3+K.push*K.rush*max(0,use-K.limit)**1.3)*(.55+.45*(weigh(s.pack)/12)**1.6)*(1+.5*max(0,s.h-7900)/950)
  s.moved+=gone
  // Legs begin to shake under effort and settle within a quarter of an hour of rest.
  // A steady pace keeps them usable for hours; a fast one only for a short stretch.
  const want=clamp((a.pace-.52)/.30,.1,1)*(a.move<0&&a.facing==='in'?.75:1);s.legs=want+((s.legs??.3)-want)*exp(-dt/K.tense)
  if(s.moved>=l.spot){
   s.moved-=l.spot;const m=margin(s,a,w,l)
   if(m<0){
    // In the game the player's own hand stops the fall; the tables of research/solo draw it.
    s.stumbles++;s.fatigue+=.03;s.slip={m,up:a.move>0,deadly:l.deadly,from:l.from}
    if(!s.live)arrest(s,noise(s.seed,'reflex',s.n)**1.3)
   }
  }
  // An overloaded slope speaks first: it settles with a thud and cracks run out from the feet.
  // Whoever goes on after that is taken with the snow; whoever turns round gets off it.
  if(slab(s,s.h,w)>1&&l.slab>.3&&gone){
   if(s.warned!==dayOf(s)){s.warned=dayOf(s);s.cracks=0;s.heard=true}
   else{s.cracks+=a.move>0?gone:gone*.12;if(s.cracks>90)lose(s,'dead','雪崩')}
  }
  if(w.night){s.lamp-=hr;if(s.lamp<=0&&s.pack.cells>0){s.pack.cells--;s.lamp=6}}
  // Footprints last until the wind has filled them.
  if(a.move>0)s.track=1
 }
 if(!a.move)s.legs=(s.legs??.3)*exp(-dt/K.calm)
 s.track=max(0,s.track-hr*(.02+.10*max(0,w.wind-22)/20+(w.snow?.25:0)))
 // ---- Water, fuel, sleep ----
 if(a.move)s.melted=min(CARRY,s.melted)
 const o2=(a.move?vo2max(s.h)*able(s)*use:5.2)
 s.water+=hr*K.drain*(.055+.020*o2/(1+.03*max(0,18-o2))*(s.h>7000?1.12:1))*1.02
 if(a.do==='melt'&&s.pack.stove&&s.pack.gas>0){
  // One litre from snow: about 35 minutes and 42 g of gas (.18 of a 230 g can) at 8,000 m.
  const l_=dt/(26+9*(s.h-6500)/1700)*(s.pack.tent?1:.7),g=l_*(.15+.035*(s.h-6500)/1700)*(s.pack.tent?1:1.5),k=min(1,s.pack.gas/g)
  s.pack.gas=max(0,s.pack.gas-g*k);s.melted+=l_*k
 }
 if(s.melted>0){const sip=min(s.melted,max(0,s.water+.4),hr*(a.move?.35:1.4));s.melted-=sip;s.water-=sip}
 const kcal=o2*75*.005*60*hr,appetite=clamp(1.15-(s.h-6500)/3600,.4,1)*(s.water>2?.5:1)
 s.gly-=kcal*(.26+.85*max(0,use-.4))/2000
 if(s.pack.food>0&&s.gly<.97){const e=min(s.pack.food,hr*(a.move?.035:.085)*appetite*(a.do==='sleep'?.35:1));s.pack.food-=e;s.gly+=e*2600*.62/2000}
 s.gly=clamp(s.gly,0,1)
 const quality=clamp(1.1-(s.h-6400)/2900,.22,1)*(s.pack.bag?1:.45)*(s.pack.mat?1:.8)*(inside?1:.3)*(s.water>1.8?.7:1)*(1-.5*max(0,s.brain-.3))
 if(a.do==='sleep'){s.awake=max(0,s.awake-hr*3.1*quality);s.fatigue=max(0,s.fatigue-hr*K.rest*quality*(s.gly>.2?1:.6))}
 else{s.awake+=hr*(a.move?1:.6);if(!a.move)s.fatigue=max(0,s.fatigue-hr*.045*quality)}
 // ---- Altitude ----
 // Swelling feeds on itself once symptoms are clear; only going down stops it.
 if(s.h>7500)s.worn+=hr/K.worn*(1+(s.h-7500)/700);else s.worn=max(0,s.worn-hr/90)
 const gap=(s.h-s.acc-250)/1000*(s.dex>0?.45:1)
 s.brain+=hr*(gap>0?K.brain*gap**1.2*s.touch*(1+.18*max(0,s.water-1)+.5*max(0,use-.6))*(1+K.spiral*max(0,s.brain-ATAXIA+.05)):-.045);s.brain=max(0,s.brain)
 s.lung+=hr*(gap>.15?.0085*(gap-.15)**1.2*(2-s.touch)*(1+1.1*max(0,use-.58))*(w.temp<-28?1.2:1):-.040);s.lung=max(0,s.lung)
 if(s.dex>0)s.dex-=hr
 // ---- Cold ----
 const wc=chill(w.temp,w.wind*(a.move?.62:.5)),heat=min(1,o2/11),cover=inside?.80:0,open=!a.move&&!inside&&s.h>7500
 const cold=(max(0,-wc-20)/38+max(0,w.wind-25)/170)*(1-cover)*(s.pack.bag&&a.do==='sleep'?.45:1)
 const wantHand=clamp(1.15-K.cold*cold+.30*heat-.10*max(0,s.water-1)-.25*max(0,s.fatigue-.6),-.2,1),wantCore=37-2.1*max(0,cold-.45-.55*heat)-(s.gly<.1?.7:0)-(s.fatigue>.95?.8:0)-(open?1.6*cold*(1+max(0,s.water-1.5)*.35):0)
 s.hand+=(wantHand-s.hand)*(1-exp(-hr*1.5));s.core+=(wantCore-s.core)*(1-exp(-hr*.35))
 if(s.hand<.34)s.frost+=hr*(.34-s.hand)*.55*(s.pack.spare?.75:1)
 s.fatigue=min(1.2,s.fatigue)
 s.min+=dt;s.best=max(s.best,s.h)
 if(s.h>=TOP-.01&&!s.peak){s.peak=true;s.peakAt=s.min}
 if(s.core<32)lose(s,'dead','失温')
 if(s.brain>=1)lose(s,'dead','脑水肿昏迷');if(s.lung>=1)lose(s,'dead','肺水肿')
 if(s.fatigue>=1.15&&s.h>7900&&(s.gly<.05||s.water>4))lose(s,'dead','体力耗尽，无法移动')
 if(s.water>6.5)lose(s,'dead','严重脱水')
 if(s.h<=HOME+.5&&a.move<0)lose(s,'home',s.peak?'登顶返回':'折返返回')
 return s
}
export {forecast,noise,clamp}

// ---- The days before: getting used to the height from the camp at 6,500 m ----
export const SEASON=31,ARRIVED=3
export const trips={
 rest:{name:'在营地休息一天',tip:'恢复疲劳，适应高度小幅增加',days:1,gain:80,cap:6900,tire:-.6},
 col:{name:'往返北坳，当天回来',tip:'最高 7,028 米',days:1,gain:340,cap:7000,tire:.12,top:7028},
 ridge:{name:'在北坳过一夜',tip:'最高 7,300 米，用两天',days:2,gain:700,cap:7500,tire:.22,top:7300},
 high:{name:'到北脊高处过一夜',tip:'最高 7,700 米，用三天，适应高度达到 7,000 米以后才能去',days:3,gain:950,cap:8000,tire:.34,top:7700,need:7000}
}
export function base(seed){
 const run={v:1,seed,phase:'base',day:ARRIVED,acc:5450,tire:.15,hour:4,pack:{tent:1,bag:1,mat:1,stove:1,gas:3,food:4,rope:0,med:1,spare:1,cells:2},notes:[],pit:-1,body:null}
 run.notes.push([run.day,'你到达 6,500 米的前进营地。这里只有你一个人。']);return run
}
const camp=run=>({seed:run.seed,side:'N',sky:season(run.seed,'N'),day:run.day,kit:{forecast:true},crew:[]})
export const outlook=(run,h,n=5)=>{const c=camp(run);return Array.from({length:n},(_,k)=>({day:run.day+k,...forecast(c,k,h)}))}
// On the mountain there is no radio: only the sky, and that says little beyond tomorrow.
export const omen=(s,k)=>forecast({...s.c,day:dayOf(s),kit:{}},k,TOP)
export function tripStop(run,id){
 const t=trips[id],w=forecast(camp(run),0,t.top||HOME)
 if(!t.top)return ''
 if(run.day+t.days>=SEASON)return '登山季马上结束'
 if(t.need&&run.acc<t.need)return '适应高度达到 7,000 米以后才能去'
 if(run.tire+t.tire>1)return '太累了，先休息'
 if(run.pit===run.day&&pit(run,7000)>1)return '雪坑显示冰壁会滑动'
 return w.snow>1||w.wind>62?'今天天气太差':''
}
// Signs of the body on a trip: they tell how this climb will go.
const touchy=run=>.5+.95*noise(run.seed,'touch'),shape=run=>.90+.18*noise(run.seed,'form')
export function goTrip(run,id){
 const t=trips[id],c=camp(run),k=touchy(run),f=shape(run);let bad=0
 for(let i=0;i<t.days;i++){const w=at(c,run.day+i,t.top||HOME);if(t.top&&(w.snow||w.wind>55))bad++}
 run.day+=t.days;run.acc=max(run.acc,min(t.cap,run.acc+t.gain*(1-.3*bad)));run.tire=clamp(run.tire+t.tire+.12*bad,0,1)
 const out=[]
 if(t.top){
  out.push(k>1.15?'到了高处头痛得厉害，几乎没有睡着。你对高度比较敏感，需要适应得更充分。':k>.8?'到了高处有些头痛，喝水休息以后好了一些。':'在高处只有轻微头痛，胃口也不错。你对高度的反应比较小。')
  out.push(f>1.02?'你走得比预计快，呼吸也稳得住。':f>.96?'你走得和预计差不多。':'你走得比预计慢，经常要停下来喘气。')
  if(bad)out.push('途中有 '+bad+' 天天气不好，适应的效果打了折扣。')
 }else out.push('你睡了很久，把水壶和手套都烤干了。')
 run.notes.push([run.day,t.name+'。'+out[0]]);return out
}
// How close the snow is to breaking, dug out on the morning itself.
export function pit(run,h){
 const s={c:camp(run),seed:run.seed,day0:run.day,min:run.hour*60,h};return slab(s,h,{...sky(s,h),sun:true})
}
export function set(run){
 const s=start(run.seed,{day:run.day,acc:run.acc,pack:run.pack,hour:run.hour});s.fatigue=max(0,run.tire-.15)*.5;s.live=true;s.stash=null
 run.phase='climb';run.body=s;return s
}

// ---- Bivouac ----
const spend=(s,minutes,a)=>{for(let left=minutes;left>.01&&!s.over;left-=10)step(s,a,min(10,left))}
export const legOf=(h,up=true)=>up?legAt(h):legAt(h-1)
export const digging=(s,up=true)=>legOf(s.h,up).bivy*(s.pack.tent?1:.8)
export function pitch(s,up=true){const h=digging(s,up);s.fatigue+=K.camp*h;spend(s,h*60,{do:'rest'})}
export const perLitre=s=>(.15+.035*(s.h-6500)/1700)*(s.pack.tent?1:1.5)
export function melt(s,litres=1){
 let got=0;for(let k=0;k<30&&!s.over&&got<litres-.02&&s.pack.stove&&s.pack.gas>0;k++){const m=s.melted,w=s.water,was=s.pack.gas;step(s,{do:'melt'},min(5,(litres-got)*(26+9*(s.h-6500)/1700)/(s.pack.tent?1:.7)));got+=(was-s.pack.gas)/perLitre(s)||max(0,s.melted-m+w-s.water)}
 return got
}
export function sleep(s,hours){const from=s.min,calm=s.brain<ATAXIA;while(s.min<from+hours*60-.01&&!s.over){step(s,{do:'sleep'},min(10,from+hours*60-s.min));if(calm&&s.brain>ATAXIA)return 'sick'}return ''}
export function drug(s){if(!s.pack.med||s.used)return false;s.used=true;s.pack.med=0;s.dex=9;s.lung*=.8;return true}
const heavy=['tent','bag','mat','stove','gas']
export function leave(s){
 s.stash={h:s.h,food:s.pack.food*.6};for(const k of heavy){s.stash[k]=s.pack[k];s.pack[k]=0}
 s.pack.food*=.4;s.lead=s.min
}
export function collect(s){for(const k of heavy)s.pack[k]=(s.pack[k]||0)+s.stash[k];s.pack.food+=s.stash.food;s.stash=null}
// One small tent on a wide face: in the dark or in cloud, with the footprints gone, it has to be searched.
export function search(s){
 const w=sky(s),blind=min(1,(w.night?.6:0)+.8*w.fog)*(1-.8*s.track);return blind<.15?0:blind*5*(s.pack.wands?.25:1)*(1.5-.5*mind(s))
}
export function seek(s,hours){s.fatigue+=.03*hours;spend(s,hours*60,{do:'rest'})}
// The watch: when the top is reached at this pace, and when the tent. A swollen brain reckons badly.
// Most of the way is walked by daylight, whatever the hour of leaving.
export function reckon(s,pace){
 // Height is gained at another rate on every section: the traverse is long and flat.
 const steep=l=>(l.to-l.from)/(l.to-l.from+l.extra),v=max(12,speed(s,pace)*.88/(sky(s).night?.86:1))/steep(legAt(s.h)),slip=1-.35*max(0,s.brain-.25)*(noise(s.seed,'watch',dayOf(s))<.7?1:-1)
 const up=legs.reduce((t,l)=>t+max(0,l.to-max(s.h,l.from))/(v*steep(l)),0)*slip,home=s.stash?.h||HOME;return {top:s.min+up*60,back:s.min+(up+(TOP-home)/165*slip)*60}
}
export const points=s=>max(1,Math.round(1000-3*(s.min-s.min0)/60-40*s.stumbles-150*s.hurt-300*s.frost))
