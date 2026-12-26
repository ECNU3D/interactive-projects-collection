// A climber who follows one plan. Each field is a decision the player would make;
// changing one at a time shows what that decision is worth. The climber knows only
// what a player can find out: the forecast, a snow pit, the watch, the own body.
import * as M from './model.mjs'
export const wise={
 acc:7450,           // how high the body was prepared before the climb
 patience:18,        // days to wait for a window
 wind:38,settle:1.0, // most summit wind in the forecast, most fresh snow at the start
 pit:.85,            // turn back or wait when the slope carries more than this share of its strength
 hour:4,             // leaving 6,500 m
 pack:{tent:1,bag:1,mat:1,stove:1,gas:3,food:4,rope:0,med:1,spare:1,wands:1,cells:2},
 pace:.62,summitPace:.68,
 camps:[7800,8230],drink:4.5, // bivouacs, litres melted in each
 light:true,         // leave the tent and the bag at the last bivouac
 next:7,go:3,        // hours of leaving the lower bivouacs and the last one
 back:18,            // to be at the tent again by this hour, or turn round
 heed:M.ATAXIA,hands:.20, // turn round at this much swelling or frostbite
 careful:true,       // face the slope on the way down wherever walking upright is unsafe
 scare:4,            // turn round after this many stumbles
 wait:1              // nights spent waiting in a bivouac when the day is bad
}
export function climb(seed,plan={}){
 const p={...wise,...plan,pack:{...wise.pack,...plan.pack}},heaven=M.TOP
 // Preparation: 185 m of acclimatization a day on average, as in the rotations of the game.
 const c0=M.start(seed,{day:0,acc:p.acc,pack:p.pack,hour:0}).c,n=p.camps.length;let day=Math.ceil(3+(p.acc-5450)/185),ok=false
 for(let k=0;k<=p.patience&&day<31;k++,day++){
  c0.day=day;const days=[0,1,2,3,4].map(d=>M.forecast(c0,d,heaven)),fresh=c0.sky.days[day-1].snow*.7+c0.sky.days[day].snow
  // A pit at the foot of the wall on the morning of the start.
  if(p.pit<2&&M.slab({c:c0,seed,day0:day,min:p.hour*60,h:7000},7000,{...M.sky({c:c0,seed,day0:day,min:p.hour*60,h:7000}),sun:true})>p.pit)continue
  if(fresh<=p.settle&&days[n].wind<=p.wind&&days.slice(0,n+1).every(d=>!d.snow&&d.wind<p.wind+25)||p.blind){ok=true;break}
 }
 if(!ok)return {over:'home',why:'没有等到窗口',best:6500,peak:false,frost:0,hours:0,day}
 const s=M.start(seed,{day,acc:p.acc,pack:p.pack,hour:p.hour}),log=t=>s.log.push([M.dayOf(s)-s.day0,+M.clock(s).toFixed(1),Math.round(s.h),t])
 let mode='up',stop=0,waited=0,stash=null,eased=0,night=-1
 const down=why=>{mode='down';log(why)}
 const at=h=>Math.abs((M.clock(s)-h+36)%24-12)<.12
 const till=(f,a,most=170)=>{let k=0;while(!s.over&&!f()&&k++<most)M.step(s,a)}
 const melt=litres=>{let got=0,k=0;while(!s.over&&got<litres&&s.pack.gas>0&&s.pack.stove&&k++<60){const m=s.melted,w=s.water;M.step(s,{do:'melt'});got+=Math.max(0,s.melted-m+Math.max(0,w-s.water))}}
 const pitch=()=>{const l=M.legs.find(l=>s.h<=l.to+2)||M.legs.at(-1),h=l.bivy*(s.pack.tent?1:.6);s.fatigue+=M.K.camp*h;const t=s.min;till(()=>s.min-t>=h*60,{do:'rest'})}
 const drug=()=>{if(s.pack.med&&!s.used&&(s.brain>.5||s.lung>.5)){s.used=true;s.dex=9;s.lung*=.8;log('用药')}}
 const sick=()=>s.brain>p.heed||s.lung>p.heed||s.frost>p.hands,snow=()=>M.slab(s,s.h,{...M.sky(s),sun:true})
 const bad=h=>{const w=M.sky(s,Math.min(heaven,h+300));return w.wind>p.wind+14||w.snow||M.slab(s,h,{...w,sun:true})>p.pit}
 for(let guard=0;guard<4000&&!s.over;guard++){
  drug()
  if(mode==='up'){
   if(sick()){down('身体出现症状，折返');continue}
   if(stop<n&&s.h>=p.camps[stop]-1){
    log('扎营');const final=stop===n-1,leave=final?p.go:p.next;pitch();melt(p.drink);till(()=>at(leave)||sick(),{do:'sleep'})
    if(s.over)break
    if(sick())continue
    if(bad(s.h)){if(waited++<p.wait&&s.pack.gas>.4){log('天气或雪况不好，等一天');melt(p.drink*.7);till(()=>sick(),{do:'sleep'},30);till(()=>at(leave)||sick(),{do:'sleep'})}if(s.over)break;if(sick())continue;if(bad(s.h)){down('天气或雪况没有好转，折返');continue}}
    stop++;log('出发')
    if(final&&p.light){stash={h:s.h,...s.pack,food:s.pack.food*.6};s.pack={...s.pack,tent:0,bag:0,mat:0,stove:0,gas:0,food:s.pack.food*.4}}
    s.lead=s.min
   }
   if(stop>=n){
    // The watch: time to the top at the present speed, and down again to the tent.
    const v=M.speed(s,p.summitPace),t=M.clock(s)+(s.min-(s.lead||0)>1080?24:0),up=(heaven-s.h)/Math.max(12,v*.88),tent=p.camps.at(-1)||6500,day_=t<p.go-1?24:0
    const late=t+day_+up+(heaven-tent)/165
    if(late>p.back+(p.go>18?24:0)&&s.h<heaven-15){down('来不及在天黑前回到帐篷，折返');continue}
    if(M.sky(s).wind>p.wind+26){down('风太大，折返');continue}
   }
   if(M.speed(s,p.pace)<12){down('走不动了，折返');continue}
   if(s.heard&&p.scare<20){down('脚下的雪层开裂，折返');continue}
   if(s.stumbles>=p.scare){down('连续打滑，折返');continue}
   if(snow()>p.pit){down('雪层不稳，折返');continue}
   // Waiting for the legs to stop shaking, as often as the plan allows.
   if(p.pause&&(s.eased=s.eased||0)<p.pause&&M.margin(s,{move:1,pace:p.pace})<.02){s.eased++;M.step(s,{do:'rest'},15);continue}
   s.eased=0;M.step(s,{move:1,pace:stop>=n?p.summitPace:p.pace,facing:'in'})
   if(s.peak){log('登顶');till(()=>false,{do:'rest'},2);mode='down'}
  }else{
   if(stash&&s.h<=stash.h+1){
    // One small tent on a wide face: in the dark or in cloud, with the footprints gone, it has to be searched.
    const w=M.sky(s),blind=Math.min(1,(w.night?.6:0)+.8*w.fog)*(1-.8*s.track),hours=blind<.15?0:blind*5*(p.pack.wands?.25:1)*(1.5-.5*M.mind(s))
    if(hours){log('找帐篷 '+hours.toFixed(1)+' 小时');s.fatigue+=.03*hours;const t=s.min;till(()=>s.min-t>=hours*60,{do:'rest'})}
    if(s.over)break
    for(const k of ['tent','bag','mat','stove','gas'])s.pack[k]=stash[k];s.pack.food+=stash.food;stash=null;log('回到帐篷')
    if(s.water>1)melt(2)
   }
   const w=M.sky(s),steep=M.margin(s,{move:-1,pace:.6,facing:'out'},w)<.05,facing=(p.careful||s.stumbles>=p.scare)&&steep?'in':'out',m=M.margin(s,{move:-1,pace:.6,facing},w)
   // A tent and a tired body: stay for the night.
   if(s.pack.tent&&s.h>6900&&night!==M.dayOf(s)&&(w.night||s.fatigue>.72||snow()>p.pit)&&p.careful&&!(s.brain>.45&&s.h>s.acc+250)){night=M.dayOf(s)+(M.clock(s)>12?1:0);log('过夜');pitch();melt(2.5);till(()=>false,{do:'sleep'},30);till(()=>at(6.5),{do:'sleep'});night=M.dayOf(s);continue}
   // A short rest helps a shaking hand.
   if(p.careful&&m<0&&eased++<8){M.step(s,{do:'rest'});continue}
   M.step(s,{move:-1,pace:.6,facing});if(s.moved<15)eased=0
  }
 }
 return {over:s.over||'stuck',why:s.why||'没有走完',peak:s.peak,best:s.best,frost:s.frost,hours:(s.min-p.hour*60)/60,day:s.day0,log:s.log,s}
}
export function many(plan,n=2000,from=1){
 const r={n,win:0,home:0,dead:0,stuck:0,wait:0,peak:0,frost:0,hours:0,why:{}}
 for(let i=0;i<n;i++){const x=climb(from+i*17,plan),win=x.over==='home'&&x.peak;if(win){r.win++;r.hours+=x.hours;if(x.frost>.15)r.frost++}else if(x.over==='home'){r.home++;if(!x.hours)r.wait++}else r[x.over]++;if(x.peak)r.peak++
  const why=x.over==='home'&&!x.peak&&x.hours?(x.log.findLast(l=>/折返/.test(l[3]))?.[3]||x.why):x.why;r.why[why]=(r.why[why]||0)+1}
 r.hours/=r.win||1;return r
}
