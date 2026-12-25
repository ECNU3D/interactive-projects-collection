// Rules prototype for a solo alpine-style climb. Not used by the game yet.
// No DOM and no Math.random(): one seed and one list of decisions give one climb.
// Published figures are marked [P]; everything else is a tuning value of the game.
import {season,at,forecast,noise,clamp} from '../../src/campaign.js'
const {exp,max,min,pow,sqrt}=Math

// ---- The line of 1980: north ridge, across the face, Norton Couloir ----
// scene: section of the game that lends its near ground and its light
// extra: metres of effort beyond the height gained (the traverse is long and flat)
// tech: how steady one has to be, spot: metres between hard moves, deadly: a fall is not stopped
// slab: how readily fresh snow slides, cap: fastest descent facing out, m/h, bivy: hours to dig in
export const legs=[
 {name:'北坳冰壁',scene:'N2',from:6500,to:7028,extra:0,tech:.50,spot:75,deadly:0,slab:.75,cap:420,bivy:.8},
 {name:'北脊',scene:'N3',from:7028,to:7800,extra:60,tech:.30,spot:160,deadly:0,slab:.35,cap:460,bivy:1},
 {name:'北壁横切',scene:'S4',from:7800,to:8230,extra:330,tech:.42,spot:85,deadly:1,slab:1,cap:330,bivy:1.6},
 {name:'诺顿雪沟',scene:'S3',from:8230,to:8570,extra:0,tech:.60,spot:45,deadly:1,slab:.9,cap:300,bivy:3},
 {name:'顶峰岩坡',scene:'N5',from:8570,to:8690,extra:30,tech:.58,spot:40,deadly:1,slab:.4,cap:240,bivy:3},
 {name:'顶峰雪坡',scene:'N8',from:8690,to:8848.86,extra:10,tech:.46,spot:60,deadly:1,slab:.4,cap:300,bivy:3}
]
// ---- Tuning values, found with fit.mjs against 1980 and the wanted balance ----
export const K={cost:5.29,base:5.3,able:1.12,gap:0.0666,tire:0.156,dry:0.0329,worn:247,brain:0.013,spiral:4,ease:0.0175,push:0.687,limit:0.675,cold:1.42,steady:1,dark:0.06,gale:0.193,blind:0.0696,back:0.206,grip:3.19,load:0.929,camp:0.0796,rest:0.0785,drain:0.884}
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
 return {c,seed,h:HOME,best:HOME,min:hour*60,day0:day,acc,pack:{...pack},
  water:-.3,gly:1,fatigue:0,awake:2,worn:0,brain:0,lung:0,core:37,hand:1,frost:0,dex:0,used:false,melted:1,
  // How a body takes to height differs from person to person. Camp shows signs of it.
  touch:.5+.95*noise(seed,'touch'),form:.90+.18*noise(seed,'form'),stumbles:0,moved:0,track:1,lamp:6,hurt:0,peak:false,peakAt:0,over:null,why:'',log:[],n:0}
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
 if(dir<0)v=l.cap*clamp((vo2max(s.h)*able(s)*pace-3.6)/5,.10,1)/(1+.2*w.fresh)*(facing==='in'&&l.tech>.4?.52:1)
 v=min(v,l.cap)
 if(w.night)v*=s.lamp>0||s.pack.cells>0?.86:.25;v*=1-.55*clamp((w.wind-38)/45,0,1);v*=1-(dir<0?.45:.25)*w.fog
 return v*(1-.45*max(0,s.brain-.35))*(1-.35*s.hurt)
}
// Clear-headedness: drives slips, and in the game how exact the watch and map are.
export const mind=s=>clamp(1.02-.34*max(0,s.fatigue-.25)-.85*max(0,s.brain-.3)-.010*max(0,s.awake-16)-.05*max(0,s.water-1.5)-(s.gly<.15?.10:0)-(s.core<35.5?.25:0),.1,1)
// How surely a hard move goes. Nothing is drawn by lot: above 0 it always holds, below
// it the climber stumbles and has to stop the fall with the axe, in less and less time.
export function margin(s,a,w=sky(s),l=legAt(a.move<0?s.h-1:s.h)){
 const calm=clamp(mind(s)*(.72+.28*clamp(s.hand*1.6,0,1))*(1-.25*min(1,s.frost))*(1-.3*s.hurt),0,1)
 const light=s.lamp>0||s.pack.cells>0
 return K.steady*calm-l.tech-(w.night?(light?K.dark:.4):0)-K.gale*(max(0,w.wind-28)/30)**1.4-K.blind*w.fog-(a.move<0?(a.facing==='in'?.02:K.back):0)
  -.30*max(0,a.pace-.72)-(weigh(s.pack)>11?.012*(weigh(s.pack)-11):0)+(s.pack.rope&&a.move<0&&l.tech>.5?.14:0)
}
const chill=(t,v)=>v<5?t:13.12+.6215*t-11.37*pow(v,.16)+.3965*t*pow(v,.16)
const lose=(s,over,why)=>{if(!s.over){s.over=over;s.why=why}}

// act: {move:1|0|-1,pace,do:'rest'|'melt'|'sleep'}
export function step(s,a,dt=10){
 if(s.over)return s
 s.n++;const w=sky(s),hr=dt/60,h0=s.h,l=legAt(a.move<0?s.h-1:s.h),inside=!a.move&&s.pack.tent&&a.do!=='rest'
 let use=.16
 if(a.move){
  const v=speed(s,a.pace,a.move);s.h=clamp(s.h+a.move*v*hr,HOME,TOP);use=a.move>0?a.pace:a.pace*.62
  const gone=Math.abs(s.h-h0)
  s.fatigue+=hr*(K.ease+K.push*max(0,use-K.limit)**1.3)*(.55+.45*(weigh(s.pack)/12)**1.6)*(1+.5*max(0,s.h-7900)/950)
  s.moved+=gone
  if(s.moved>=l.spot){
   s.moved-=l.spot;const m=margin(s,a,w,l)
   if(m<0){
    // The player's own hand: 0 perfect, 1 far too late. The game measures it.
    const late=s.hand0??noise(s.seed,'reflex',s.n)**1.3;s.stumbles++;s.fatigue+=.03
    if(late>1/(1-K.grip*m*2.2)){if(l.deadly||s.hurt>=1)lose(s,'dead',a.move<0?'下撤滑坠':'上升滑坠');else{s.hurt+=.5;s.fatigue+=.12;s.h=max(l.from,s.h-40)}}
   }
  }
  // An overloaded slope speaks first: it settles with a thud and cracks run out from the feet.
  // Whoever goes on after that is taken with the snow; whoever turns round gets off it.
  if(slab(s,s.h,w)>1&&l.slab>.3&&gone){
   if(s.warned!==dayOf(s)){s.warned=dayOf(s);s.cracks=0;s.heard=true}
   else{s.cracks+=a.move>0?gone:gone*.25;if(s.cracks>90)lose(s,'dead','雪崩')}
  }
  if(w.night){s.lamp-=hr;if(s.lamp<=0&&s.pack.cells>0){s.pack.cells--;s.lamp=6}}
  // Footprints last until the wind has filled them.
  if(a.move>0)s.track=1
 }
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
 const quality=clamp(1.1-(s.h-6400)/2900,.22,1)*(s.pack.bag?1:.45)*(inside?1:.5)*(s.water>1.8?.7:1)*(1-.5*max(0,s.brain-.3))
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
 if(s.h<=HOME+.5&&a.move<0)lose(s,'home',s.peak?'登顶返回':'折返返回')
 return s
}
export {forecast,noise,clamp}
