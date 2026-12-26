// The solo mode itself, without a picture: many climbs through the same screens and
// buttons, with a player who brakes like a person. Prints how the ways of playing end.
//   node qa/solo-many.mjs [seasons] [part/parts] [name of the way]
//   SOLO_K='{"back":.2}' node qa/solo-many.mjs   tries other tuning values
// face: 'warned' turns to the slope when the screen says the feet are unsteady, 'in' on
// every steep section, 'out' never. down: pace of the descent. ease: rests when shaky.
import {build} from 'esbuild'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
const out=process.cwd()+'/.cache/solo-many-'+process.pid+'.mjs'
await build({entryPoints:['src/lone.js'],bundle:true,format:'esm',platform:'node',outfile:out,logLevel:'error',loader:{'.webp':'empty','.jpg':'empty','.jpeg':'empty','.json':'json'}})
const jobs=[];globalThis.setTimeout=f=>{jobs.push(f);return 0};globalThis.innerWidth=1280;globalThis.innerHeight=720
const store={};globalThis.localStorage={getItem:k=>store[k]??null,setItem(k,v){store[k]=v},removeItem(k){delete store[k]}}
globalThis.document={getElementById:()=>null};let raf=null;globalThis.requestAnimationFrame=f=>{raf=f}
const {Lone,grip,SWEEP,MISS,LEAD}=await import(pathToFileURL(out).href);fs.unlinkSync(out)
const M=await import('../src/solo.js')
const el=()=>({style:{setProperty(){}},classList:{add(){},remove(){},toggle(){}},dataset:{},innerHTML:'',textContent:'',hidden:false,querySelector:()=>null,getBoundingClientRect:()=>({left:0,width:100})})
let hit=false;const nodes={catcher:{...el(),getBoundingClientRect:()=>({left:hit?47.5:0,width:5})}},$=k=>nodes[k]??={...el(),querySelector:q=>q==='.shelf'||q==='.sheet'?el():null}
const drain=async()=>{for(let k=0;k<30&&(jobs.length||k<2);k++){while(jobs.length)jobs.shift()();await null;await null;await null}}
const erf=x=>{const t=1/(1+.3275911*x);return 1-((((1.061405429*t-1.453152027)*t+1.421413741)*t-.284496736)*t+.254829592)*t*Math.exp(-x*x)}
// sd: how far off the press is, in seconds. .06 is an attentive player.
export function hold(open,sd,rnd){const {w,time}=grip(open),chance=erf(w/(1.57*.95/SWEEP)/(sd*Math.SQRT2));let left=time+LEAD;for(let t=SWEEP*1.5;t<left;t+=SWEEP){if(rnd()<chance)return true;left-=MISS}return false}
async function climb(seed,plan){
 const p={acc:7400,wind:38,camps:[7800,8230],drink:4.5,wake:2.5,pace:1,last:1,back:true,care:true,sd:.06,pit:.85,face:'warned',ease:true,stop:true,gusts:true,...plan};let modal=null,vista=false,n=0;const rnd=()=>M.noise(seed,'player',n++)
 const ui={$,backdrop:'',panel:(title,text,buttons)=>{modal={title,buttons}},close:()=>{modal=null},toast(){},words:a=>a,stop(){},show(){},hero(){},photo(){},mixer(){},esc:x=>x,input:()=>[1,0],ready:async go=>{go()},prepare:async()=>{},cue(){},vista:()=>{vista=true},world:{load(){},render:()=>[]},look:{x:0,y:0},auto:false,s:null,get modal(){return !!modal},sound:null}
 const l=Lone(ui),press=i=>modal.buttons[i][1](),go=(...a)=>l.go(...a);const random=Math.random;Math.random=()=>(seed+.5)/1e9;l.begin();press(0);if(modal?.title==='重新开始吗')press(0);if(modal)press(0);Math.random=random
 const run=()=>l.look()?.run;if(process.env.SOLO_K)Object.assign(l.look().M.K,JSON.parse(process.env.SOLO_K))
 for(let k=0;k<60&&run()&&run().phase==='base';k++){
  const r=run(),w=M.outlook(r,M.TOP),ready=r.acc>=p.acc&&r.tire<.45
  if(ready&&(p.blind||w.slice(0,3).every(d=>!d.snow)&&w[2].wind<=p.wind)&&Math.max(M.pit(r,7000),M.pit(r,7900))<p.pit){go('pit');if(p.pack)for(const [a,b] of Object.entries(p.pack))r.pack[a]=b;go('depart');await drain();break}
  const pick=ready||r.tire>.45?'rest':['high','ridge','col'].find(t=>!M.tripStop(r,t))||'rest';go('trip',pick);if(modal?.title==='登山季结束')return {end:'wait'};if(modal)press(0)
 }
 if(run()?.phase!=='climb')return {end:'wait'}
 let halts=0,halted=false,turned=-1,inside=0,nights=0,seconds=0,slips=0,rests=0,drunk=0,here=null
 for(let k=0;k<60000;k++){
  await drain();const r=run();if(!r)return {end:'?'};const b=r.body,v=r.view
  if(r.over)return {inside,marks:v.marks,end:b.over==='home'?b.peak?'win':'home':'dead',why:b.why,seconds,slips,peak:b.peak,hours:(b.min-b.min0)/60}
  if(vista){vista=false;l.top();press(0);continue}
  if(modal){const t=modal.title
   if(t==='滑倒了！'){slips++;if(hold(M.allowed(b.slip.m),p.sd,rnd)){hit=true;press(0);hit=false}else for(let q=0,now=performance.now();q<90&&raf;q++){const f=raf;raf=null;now+=100;f(now)}raf=null;continue}
   press(t==='时间不够了'&&!p.back?1:0);continue}
  if(r.night){
   if(here!==r.night){here=r.night;drunk=0}
   const last=v.up&&b.h>=p.camps.at(-1)-1
   if(drunk<(v.up?p.drink:2.5)&&b.pack.gas>.02){drunk++;go('melt',1);continue}
   const left=((last?p.wake:v.up?6.5:6)-M.clock(b)+24)%24
   if(left>1.2&&left<21&&b.brain<.5){go('sleep',[8,6,4,2].find(h=>h<=left+.6||h===2));continue}
   if(b.brain>.5&&v.up)go('strike','down');else{if(halted)halted=false;else nights++;go(last&&v.up?'light':'strike')}continue
  }
  if(v.up&&nights<p.camps.length&&b.h>=p.camps[nights]-1){go('tent');continue}
  if(v.up&&p.back&&(b.brain>M.ATAXIA||b.lung>M.ATAXIA||b.frost>.2)){go('turn');press(0);continue}
  go('pace',v.up?nights>=p.camps.length?p.last:p.pace:p.down??p.pace);const tech=M.legs[v.leg].tech>.4
  if(!v.up){
   // The screen says so when the legs shake or the feet are unsteady.
   if(turned!==v.leg&&l.look().margin()<.05)turned=v.leg
   const want=p.face==='in'?tech:p.face==='out'?false:turned===v.leg
   if(want!==(v.facing==='in')){go('face');inside+=want?1:0;continue}
  }
  if(!v.up&&p.stop&&b.pack.tent&&b.h>6900&&(M.sky(b).night||b.fatigue>.72||M.sky(b).wind>62&&l.look().margin()<.05)&&!(b.brain>.45&&b.h>b.acc+250)&&here!==Math.floor(b.min/720)){here=Math.floor(b.min/720);go('tent');continue}
  // A storm on the way up: the tent goes up, and the climb goes on when it has passed.
  if(v.up&&p.stop&&b.pack.tent&&M.sky(b).wind>62&&l.look().margin()<.02&&halts<3){halts++;halted=true;go('tent');continue}
  if(p.ease&&l.look().margin()<0&&(b.legs>.3)&&rests++<8){go('rest');continue}
  const s=l.look().s;ui.input=()=>[Math.sin(s.time*.59+s.weather)>.41&&s.air.wind>.25&&['N3','S4'].includes(s.side+s.i)&&p.gusts?0:1,0]
  if(l.look().walk(.2)&&l.look()?.margin()>.03)rests=0;seconds+=.2
 }
 return {end:'stuck',marks:l.look()?.run.view?.marks,at:l.look()&&[l.look().run.body.h,l.look().run.body.min,l.look().run.night,modal?.title,l.look().margin(),l.look().busy]}
}
if(process.argv[2]==='trace'){for(const s of process.argv.slice(3)){for(const q in store)delete store[q];const x=await climb(+s,{});console.log(s,x.end,x.why||'',JSON.stringify(x.at||''),(x.marks||[]).map(m=>m[1]+' '+(m[0]/60).toFixed(1)+' '+m[2]).join(' > '))}process.exit()}
const [part,parts]=(process.argv[3]||'1/1').split('/').map(Number),only=process.argv[4]
const n=+process.argv[2]||60,ways={
 '两次扎营，看提示倒着下':{},'两次扎营，陡坡全部倒着下':{face:'in'},'两次扎营，一直面朝外':{face:'out'},'面朝外快走下山':{face:'out',down:2},
 '全程快走':{pace:2,last:2},'只在冲顶时快走':{last:2},'只在下撤时快走':{down:2},'全程慢走':{pace:0,last:0},'三次扎营':{camps:[7028,7800,8230]},'晚出发，不肯折返':{wake:7,back:false},'反应慢的玩家':{sd:.1},'从不休息':{ease:false,gusts:false},
 '第一次玩，按屏幕提示做':{acc:7300,wind:40,drink:4,wake:4,sd:.1},
 '新手':{acc:6700,wind:60,pit:9,drink:2,pace:2,last:2,wake:6,back:false,face:'out',ease:false,stop:false,gusts:false,sd:.09,pack:{gas:2,cells:1}}}
const jobsList=Object.entries(ways).filter(([k])=>!only||k===only)
for(const [name,p] of jobsList){
 // Every way of playing gets the same seasons, dealt out to the parts.
 const r=[];for(let i=part-1;i<n;i+=parts){for(const q in store)delete store[q];r.push(await climb(70001+i*17,p))}
 console.log(JSON.stringify([name,r.map(x=>[x.end,x.why||'',Math.round(x.seconds||0),x.slips||0,x.inside||0,x.peak?1:0,Math.round(x.hours||0)])]))}
