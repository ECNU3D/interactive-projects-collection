// Thousands of climbs with random buttons, page reloads and interruptions; every line
// after the three of the summary is a broken promise of the game.
//   node qa/solo-fuzz.mjs climbs firstSeed [verbose]
import {Rig,G,store,M,clean,KEY,rng} from './solo-rig.mjs'
const once=new Set(),N=+process.argv[2]||300,S0=+process.argv[3]||1,found={},ends={},seen={},t00=Date.now()
const note=(k,seed,extra='')=>{if(/^(AWAKE|WATER|SLIP says)/.test(k)){if(once.has(k+seed))return;once.add(k+seed)}const f=found[k]??={n:0,seeds:[]};f.n++;if(f.seeds.length<3&&!f.seeds.some(x=>x.startsWith(seed+' ')))f.seeds.push(seed+' '+extra)}
const flat=(o,p,out)=>{for(const k in o){const v=o[k];if(typeof v==='number'){if(!Number.isFinite(v))out.push(p+k)}else if(v&&typeof v==='object')flat(v,p+k+'.',out)}return out}
let steps=0;const tops={n:0}
for(let q=0;q<N;q++){
 const seed=S0+q,rnd=rng(seed*7919),pick=a=>a[Math.floor(rnd()*a.length)];clean();let R=Rig(),last=null,trace=[],reloads=0
 const strong=rnd()<.6,calmSky=rnd()<.7,wild=rnd()<.35?.05:rnd()<.5?.008:.001,dt=rnd()<.25?.15:.15*(2+3*rnd()),hold=.5+.5*rnd(),paceP=pick(['0','1','1','2'])
 const run=()=>R.lone.look()?.run,where=()=>{const b=run()?.body,v=run()?.view;return b?'h='+b.h.toFixed(1)+' t='+(b.min/60).toFixed(1)+' leg='+v?.leg+' up='+v?.up+' ['+trace.slice(-6).join(' > ')+']':'['+trace.slice(-6).join(' > ')+']'}
 let abandoned=0,initial=null
 const text=()=>{for(const [k,t] of [['modal',R.modal&&R.modal.title+R.modal.text+R.modal.html],['toast',R.toast],['bivy',R.nodes.bivy.innerHTML],['read',R.nodes.read?.innerHTML],['prep',R.screen==='prep'?R.nodes.prep.innerHTML:'']]){const m=t&&/.{0,20}(NaN|undefined|null|Infinity|\[object).{0,10}/.exec(t);if(m)note('TEXT '+k+' '+m[0].replace(/\d/g,'#'),seed,where())}}
 const check=()=>{
  for(const e of G.errors.splice(0))note(e.replace(/\(?file:[^|]*bundle-\d+\.mjs/g,'').slice(0,200),seed,where())
  const r=run();if(!r)return
  const bad=flat(r,'',[]);if(bad.length)note('NONFINITE '+bad[0],seed,where())
  if(r.phase!=='climb'||!r.body||!r.view)return
  const b=r.body,v=r.view,l=M.legs[v.leg]
  if(!initial)initial={...r.pack}
  if(b.h<6500||b.h>8848.86)note('HEIGHT',seed,where())
  if(!l)return note('LEG none',seed,where())
  if(!R.lone.look().busy&&!r.over&&(b.h<l.from-.02||b.h>l.to+.02))note('LEG/HEIGHT off by '+(b.h<l.from?'below':'above')+' (<=1 m: '+(Math.min(Math.abs(b.h-l.from),Math.abs(b.h-l.to))<=1)+')',seed,where())
  for(const k in b.pack)if(b.pack[k]<0)note('PACK<0 '+k,seed,where())
  if(b.stash&&b.pack.tent)note('TWO TENTS',seed,where())
  if(abandoned===0)for(const k of ['tent','bag','mat','stove'])if((b.pack[k]||0)+(b.stash?.[k]||0)!==initial[k])note('GEAR '+k,seed,where())
  for(const k of ['rope','spare'])if(b.pack[k]!==initial[k])note('GEAR '+k,seed,where())
  if((b.pack.gas||0)+(b.stash?.gas||0)>initial.gas+1e-9||(b.pack.food||0)+(b.stash?.food||0)>initial.food+1e-9||b.pack.cells>initial.cells)note('GEAR grew',seed,where())
  if(last){if(b.min<last.min-1e-9)note('TIME back',seed,where());if(!abandoned&&b.pack.gas+(b.stash?.gas||0)>last.gas+1e-9)note('GAS grew',seed,where());if(Math.abs(b.h-last.h)>60&&!R.lone.look().busy)note('JUMP',seed,where()+' from '+last.h);if(b.peak<last.peak)note('PEAK lost',seed,where())}
  if(b.peak&&!last?.peak)tops.n++;last={min:b.min,h:b.h,peak:b.peak,gas:(b.pack.gas||0)+(b.stash?.gas||0)}
  if(b.water>8)note('WATER>8 alive',seed,where()+' w='+b.water.toFixed(1))
  if(r.night&&R.nodes.bivy.hidden&&!r.over&&!R.modal&&!R.loading)note('NIGHT without sheet',seed,where())
 }
 const doIt=async(o)=>{const st=run(),had=st?.body?.stash;trace.push(o.t);if(/放弃帐篷/.test(o.t))abandoned++;R.guard(o.f,o.t);if(R.fade()&&rnd()<.15){ // meddling while the picture is dark
    await R.pass(rnd()*1300);const p=rnd();if(p<.4&&!R.modal){R.guard(R.lone.pause,'pause');trace.push('pause@fade');if(rnd()<.4){const h=R.options().find(o=>/首页/.test(o.t));if(h){trace.push('home@fade');R.guard(h.f)}}}else{for(const x of R.options())if(x.k==='key'&&rnd()<.4&&!R.modal){trace.push(x.t+'@fade');R.guard(x.f,x.t)}}}
   if(!R.loading&&rnd()<.03&&o.k==='go'&&/strike|light|sleep|melt|tent|rest|depart|turn|face/.test(o.t)){const same=R.options().find(x=>x.t===o.t);if(same){trace.push(o.t+'x2');R.guard(same.f,o.t)}}
   if(R.lone.look()?.run?.body?.over&&R.modal===null&&!R.fade()&&!run().over)note('DEAD without end screen',seed,where())
   await R.pass(4000)}
 const reload=async()=>{const a=run();if(!a||a.over)return;const soft=rnd()<.5,title=R.modal?.title,before=JSON.stringify(a),oa=R.modal?null:new Set(R.options().filter(o=>o.k==='go').map(o=>o.t))
  R.lone.save();const kept=store[KEY];if(kept!==JSON.stringify(a))note('SAVE differs',seed,where());JSON.parse(kept)
  if(soft)R.ui.hero();G.jobs.length=0;G.raf.length=0;R=Rig();reloads++;trace.push('RELOAD('+(title||'')+')');R.guard(()=>R.lone.go('resume'),'resume');await R.pass(4000)
  const b=run();if(!b)return note('RESUME lost',seed,where());const x=JSON.parse(before),y=JSON.parse(JSON.stringify(b));if(x.body&&y.body&&(x.body.h!==y.body.h||x.body.min!==y.body.min||!!x.night!==!!y.night))note('RESUME differs',seed,where())
  const ob=new Set(R.options().filter(o=>o.k==='go').map(o=>o.t));if(oa&&!R.modal&&y.phase==='climb')for(const o of oa)if(!ob.has(o)&&!/^auto/.test(o))note('BUTTON lost by reload '+o,seed,where())
  if(b.body?.peak&&b.view?.up&&!R.modal&&!R.vista&&b.view.topped&&!b.night)note('SUMMIT without a way down after reload('+(title||'vista')+')',seed,where())
 }
 // ---- base
 R.pick(/begin/);R.pick(/开始/);await R.pass(100)
 { // fixed seed
  const r=run();if(!r){note('NO RUN',seed);continue}
  const nr=M.base(seed);nr.seed=seed;Object.assign(r,nr)}
 const goal=5500+2400*rnd();let guard=0
 while(run()&&run().phase==='base'&&!run().over&&guard++<200){
  if(rnd()<.04){await reload();check();continue}
  const o=R.options();if(!o.length){note('NO OPTIONS base',seed,where());break}
  if(R.modal&&/冰镐|停住/.test(R.modal.title)){if(/练习用/.test(R.modal.title)){R.hit=rnd()<.5;R.guard(R.modal.buttons[0][1]);if(R.modal&&/练习用/.test(R.modal.title))for(let q=0;q<60&&G.raf.length&&/练习用/.test(R.modal.title);q++)G.raf.shift()(performance.now()+100*q);R.hit=false}else await doIt(pick(o));check();continue}
  let c;const r=run();if(!R.modal&&r.acc>=goal&&rnd()<.6){if(strong){r.acc=Math.max(r.acc,8300);r.tire=0}c=o.find(x=>/depart/.test(x.t))}
  else if(!R.modal&&rnd()<.7)c=pick(o.filter(x=>/trip/.test(x.t)).concat(o.filter(x=>/pack|hour|tab|pit/.test(x.t))));c??=pick(o.filter(x=>x.t!=='home').concat(o[0]))
  await doIt(c);text();check()
  if(R.screen==='hero'&&!R.modal){R.guard(()=>R.lone.go('resume'));await R.pass(4000)}
 }
 if(!run()||run().over||run().phase==='base'){const e=run()?.over||'base?';ends[e]=(ends[e]||0)+1;if(store[KEY]&&run()?.over)note('SAVE kept after the end',seed);continue}
 // ---- climb, first with random meddling, then only trying to get home with what is on the screen
 let k=0,escape=false,ended=false,calm=0;const camps=[7000+300*rnd(),7800+300*rnd()].filter(()=>rnd()<.7);let limit=9000+rnd()*9000|0
 for(;k<60000;k++){
  steps++;const r=run();if(!r){if(R.screen==='hero'&&store[KEY]){R.guard(()=>R.lone.go('resume'));await R.pass(4000);check();continue}note('RUN GONE',seed,where());break}
  if(r.over){ended=true;break}
  const b=r.body,v=r.view;if(k>limit)escape=true
  if(rnd()<wild*.25)await reload(),check()
  if(R.modal){const t=R.modal.title;seen[t]=(seen[t]||0)+1;text()
   if(/滑倒了/.test(t)){if(rnd()<.1){await reload();if(!/滑倒了/.test(R.modal?.title))note('SLIP lost by reload',seed,where());continue}
    const h=rnd()<hold,fatal=b.slip.deadly||b.hurt>=1,said=/遇难/.test(R.modal.html);if(fatal!=said)note('SLIP says harmless but kills',seed,where()+' hurt='+b.hurt);trace.push('slip '+(h?'held':'lost'));R.brake(h);await R.pass(3000);check();continue}
   if(rnd()<.05&&!/遇难|返回$|未返回/.test(t)){await reload();check();continue}
   let o=R.options();if(!o.length){note('MODAL dead end '+t,seed,where());break}
   if(escape){o=[(b.peak&&v.up&&o.find(x=>/扎营|挖雪台|开始下撤/.test(x.t)))||o.find(x=>/掉头|下撤|继续下|收起|放弃|关闭|继续|知道|返回|取消/.test(x.t))||o[0]]}
   await doIt(pick(o));check();continue}
  const o=R.options();if(!o.filter(x=>x.t!=='map'&&x.t!=='pause').length&&!R.vista){note('NO OPTIONS',seed,where());await R.pass(5000);if(!R.options().length)break}
  if(R.vista){await doIt(o[0]);check();continue}
  if(r.night){text();const g=o.filter(x=>x.k==='go');if(!g.length){note('NIGHT no buttons',seed,where());break}
   let c=pick(g);if(escape||rnd()<.2)c=g.find(x=>/strike:down/.test(x.t))||g.find(x=>/strike/.test(x.t));else if(rnd()<.35)c=g.find(x=>/light/.test(x.t))||c
   await doIt(c);check();continue}
  if(escape){
   if(v.up){const c=o.find(x=>/^solo:turn/.test(x.t));if(!c){if(b.peak){note('ESCAPE: up at the top, no button to go down',seed,where());const s=o.find(x=>x.t==='solo:tent');if(!s){note('STUCK',seed,where());break}await doIt(s);continue}note('ESCAPE no turn',seed,where());break}await doIt(c);check();continue}
   if(!R.auto){const c=o.find(x=>x.t==='auto');if(!c){note('ESCAPE no auto',seed,where());break}R.guard(c.f)}
  }else{
   if(v.up&&camps.length&&b.h>camps[0]){camps.shift();await doIt(o.find(x=>x.t==='solo:tent'));check();continue}
   if(rnd()<wild){await doIt(pick(o.filter(x=>x.t!=='pause')));text();check();continue}
   if(!R.auto){const c=o.find(x=>x.t==='auto');if(c)R.guard(c.f);if(String(v.pace)!==paceP)await doIt({k:'go',t:'solo:pace',f:()=>R.lone.go('pace',paceP)})}
   if(!v.up&&v.facing!=='in'&&rnd()<.01)await doIt(o.find(x=>x.t==='solo:face'))
  }
  if(strong){if(calmSky)for(const d of b.c.sky.days){d.snow=0;d.wind=Math.min(d.wind,30)}b.fatigue=Math.min(b.fatigue,calmSky?.3:.6);b.awake=Math.min(b.awake,calmSky?12:200);b.water=Math.min(b.water,1.5);b.gly=Math.max(b.gly,.3)}
  const h=b.h;R.frame(dt);if(R.lone.look()?.busy)await doIt({t:'cross',f(){}});check()
  calm=Math.abs(b.h-h)<1e-9?calm+1:0;if(calm===3000){note('NO PROGRESS in 3000 frames (up='+v.up+', peak='+b.peak+', slow='+(M.speed(b,.67,v.up?1:-1)<4)+')',seed,where())}
 }
 check();const r=run();if(!ended){note('NEVER ENDS',seed,where());ends.never=(ends.never||0)+1;continue}
 const e=r.over==='home'?(r.body.peak?'win':'home'):r.body.why;ends[e]=(ends[e]||0)+1
 if(store[KEY])note('SAVE kept after the end',seed);if(!R.modal)note('END without a panel',seed,where());else{text();R.pick(/回到首页/);await R.pass(3000);if(R.lone.saved())note('SAVE after home',seed)}
 check()
}
console.log('climbs',N,'steps',steps,((Date.now()-t00)/1000).toFixed(0)+' s');console.log('tops',tops.n,JSON.stringify(ends));console.log(JSON.stringify(seen))
for(const [k,f] of Object.entries(found).sort((a,b)=>b[1].n-a[1].n))console.log('\n'+f.n+'x '+k+'\n   '+f.seeds.join('\n   '))
