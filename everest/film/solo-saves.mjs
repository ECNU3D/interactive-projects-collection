// One climb of the solo mode, played through the game's own screens by a careful script,
// with the save kept at every moment that the film may want:
//   node film/solo-saves.mjs find 1 300      lists what happens in each season
//   node film/solo-saves.mjs keep 21 [way]   writes .cache/film/solo-saves/21[-way].json
// way: careful (default), hasty (fast and facing out all the way), late (no turning back).
import fs from 'node:fs'
import {Rig,G,store,clean,L,M,KEY} from '../qa/solo-rig.mjs'
const ways={careful:{},hasty:{pace:2,face:'out',rest:false},force:{force:true}}
// force: sets out on the first fine day although the pit shows that the snow will slide.
export async function climb(seed,plan={}){
 const p={pace:1,face:'warned',rest:true,turn:true,wake:2.5,camps:[7800,8230],...plan},saves=[];clean();const R=Rig(),l=R.lone
 const keep=t=>{l.save();if(store[KEY]){const r=JSON.parse(store[KEY]),b=r.body;saves.push({t,note:b?[Math.round(b.h),L.hm(b.min),M.legs[r.view.leg].name,'风'+Math.round(M.sky(b).wind),'雾'+M.sky(b).fog.toFixed(1),'累'+b.fatigue.toFixed(2),'腿'+(b.legs??0).toFixed(2),'手'+b.hand.toFixed(2)].join(' '):'第 '+r.day+' 天 适应 '+Math.round(r.acc),run:r})}}
 const press=i=>R.guard(R.modal.buttons[i][1]),rnd=Math.random;Math.random=()=>(seed+.5)/1e9;l.begin();press(0);Math.random=rnd;await R.pass(3000)
 const run=()=>l.look()?.run;keep('到营地')
 for(let k=0;k<60&&run()?.phase==='base';k++){
  const r=run(),w=M.outlook(r,M.TOP),ready=r.acc>=7400&&r.tire<.45
  if(ready&&w.slice(0,3).every(d=>!d.snow)&&w[2].wind<=38){const bad=Math.max(M.pit(r,7000),M.pit(r,7900));if(bad>1){l.go('pit');keep('雪层不行')}if(bad<.85||p.force&&bad>1){l.go('pit');keep('出发前');l.go('depart');if(R.modal?.buttons.length)press(1);await R.pass(3000);keep('出发');break}}
  const pick=ready||r.tire>.45?'rest':['high','ridge','col'].find(t=>!M.tripStop(r,t))||'rest';keep('准备 '+pick);l.go('trip',pick);if(R.modal?.title==='登山季结束')return {end:'wait',saves};if(R.modal)press(0)
 }
 if(run()?.phase!=='climb')return {end:'wait',saves}
 let nights=0,drunk=0,here=null,turned=-1,down=0,legs={},rested=0,dark=0
 for(let k=0;k<400000;k++){
  if(R.fade()||G.jobs.length)await R.pass(1500)
  if(G.errors.length)throw Error(seed+' '+G.errors[0])
  const r=run();if(!r)return {end:'?',saves};const b=r.body,v=r.view
  if(r.over){const last=saves.at(-1);return {end:b.over==='home'?b.peak?'win':'home':'dead',why:b.why,hours:(b.min-b.min0)/60,b,saves,slips:b.stumbles,frost:b.frost}}
  if(R.vista){keep('峰顶');R.vista=false;l.top();press(0);keep('开始下撤');continue}
  if(R.modal){const t=R.modal.title
   if(t==='滑倒了！'){const open=M.allowed(b.slip.m);keep('滑倒 '+(v.up?'上升 ':'下撤 ')+open.toFixed(2));R.brake(open>.12);continue}
   if(t==='脚下的雪层裂开了'){keep('雪裂 '+(v.up?'上升':'下撤'));press(v.up&&!p.turn?1:0);continue}
   if(t==='帐篷应该就在附近')keep('找帐篷');if(t==='回到了自己的帐篷')keep('回到帐篷')
   press(t==='时间不够了'&&!p.turn?1:0);continue}
  if(r.night){
   if(here!==r.night){here=r.night;drunk=0;keep('夜里 '+(v.up?'上':'下'))}
   const last=v.up&&b.h>=p.camps.at(-1)-1
   if(drunk<(v.up?4.5:2.5)&&b.pack.gas>.02){drunk++;l.go('melt',1);continue}
   const left=((last?p.wake:v.up?6.5:6)-M.clock(b)+24)%24
   if(left>1.2&&left<21&&b.brain<.5){l.go('sleep',[8,6,4,2].find(h=>h<=left+.6||h===2));continue}
   keep('要出发 '+(v.up?'上':'下'));if(b.brain>.5&&v.up)l.go('strike','down');else{nights++;l.go(last&&v.up?'light':'strike')}await R.pass(1500);keep('离开营地');continue
  }
  const id=v.leg+(v.up?'上':'下');if(!legs[id]){legs[id]=1;keep('进入 '+id)}
  if(v.up&&nights<p.camps.length&&b.h>=p.camps[nights]-1){keep('到营地高度');l.go('tent');continue}
  if(v.up&&(b.brain>M.ATAXIA||b.lung>M.ATAXIA||b.frost>.2)){l.go('turn');press(0);continue}
  l.go('pace',p.pace);const tech=M.legs[v.leg].tech>.4,m=l.look().margin()
  if(p.rest&&m<.02&&b.legs>.3&&b.min-rested>40){rested=b.min;l.go('rest');continue}
  if(!v.up){if(m<.05&&turned!==v.leg){turned=v.leg;keep('脚下不稳')}const want=p.face==='warned'&&tech&&turned===v.leg;if(want!==(v.facing==='in')){l.go('face');continue}}
  if(!v.up&&b.pack.tent&&b.h>6900&&(M.sky(b).night||b.fatigue>.72)&&down!==Math.floor(b.min/720)){down=Math.floor(b.min/720);l.go('tent');continue}
  const h=Math.floor(b.min/60);if(h!==dark){dark=h;keep('路上')}
  R.input=[1,0];R.auto=false;l.look().walk(.2)
 }
 return {end:'stuck',saves}
}
const [what,a,b]=process.argv.slice(2)
if(what==='find')for(let s=+a;s<=+b;s++){const r=await climb(s);if(r.end==='wait')continue;const n=r.saves.map(x=>x.t);console.log([s,r.end,r.why||'',Math.round(r.hours)+'时','第'+r.saves.find(x=>x.t==='出发')?.run.day+'天','打滑'+r.slips,...n.filter(t=>/滑倒|雪裂|找帐篷|回到帐篷|雪层不行/.test(t))].join(' '))}
if(what==='keep'){const r=await climb(+a,ways[b||'careful']);fs.mkdirSync('.cache/film/solo-saves',{recursive:true});fs.writeFileSync('.cache/film/solo-saves/'+a+(b?'-'+b:'')+'.json',JSON.stringify(r.saves));console.log(r.end,r.why,Math.round(r.hours),'小时');r.saves.forEach((x,i)=>console.log(i,x.t,'|',x.note))}
