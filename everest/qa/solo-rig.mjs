// For qa/solo-fuzz.mjs. A stand-in for main.js: timers, frames, visible buttons, modal, fade, vista, keys.
import {build} from 'esbuild'
import {pathToFileURL,fileURLToPath} from 'node:url'
import fs from 'node:fs'
import path from 'node:path'
const here=path.dirname(fileURLToPath(import.meta.url)),root=path.dirname(here)
const out=root+'/.cache/solo-rig-'+process.pid+'.mjs'
await build({entryPoints:[root+'/src/lone.js'],bundle:true,format:'esm',platform:'node',outfile:out,logLevel:'error',loader:{'.webp':'empty','.jpg':'empty','.jpeg':'empty','.json':'json'}})
export const G={jobs:[],t:0,raf:[],errors:[],prepareFails:false}
globalThis.setTimeout=(f,ms=0)=>{G.jobs.push({at:G.t+ms,f});return 0}
let pnow=0;performance.now=()=>pnow
globalThis.innerWidth=1280;globalThis.innerHeight=720
export const store={};globalThis.localStorage={getItem:k=>store[k]??null,setItem(k,v){store[k]=String(v)},removeItem(k){delete store[k]}}
globalThis.document={getElementById:()=>null};globalThis.window=globalThis;globalThis.requestAnimationFrame=f=>{G.raf.push(f)}
export const L=await import(pathToFileURL(out).href);fs.unlinkSync(out)
export const M=await import(pathToFileURL(root+'/src/solo.js').href)
process.on('unhandledRejection',e=>{G.errors.push('REJECT '+(e?.stack||e).split('\n').slice(0,3).join(' | '))})
const parse=h=>[...String(h).matchAll(/<button([^>]*)>/g)].map(m=>({go:/data-go="([^"]*)"/.exec(m[1])?.[1],action:/data-action="([^"]*)"/.exec(m[1])?.[1],off:/\sdisabled/.test(m[1])})).filter(b=>!b.off)
export function Rig(){
 const nodes={},cls=()=>{const s=new Set();return {add:k=>s.add(k),remove:k=>s.delete(k),toggle:(k,v)=>{(v??!s.has(k))?s.add(k):s.delete(k)},has:k=>s.has(k)}}
 const el=()=>({style:{setProperty(){}},classList:cls(),dataset:{},innerHTML:'',textContent:'',hidden:false,querySelector:()=>null,getBoundingClientRect:()=>({left:0,width:100})})
 const $=k=>nodes[k]??={...el(),querySelector:q=>q==='.shelf'||q==='.sheet'?el():null}
 const R={$,modal:null,screen:'hero',vista:false,loading:false,auto:false,input:[0,0],s:null,look:{x:0,y:0},toast:'',vistas:0,hit:false,nodes}
 $('bivy').hidden=true;nodes.catcher={...el(),getBoundingClientRect:()=>({left:R.hit?47.5:0,width:5})}
 const ui={$,backdrop:'',panel:(title,text,buttons,html='',label='',wide)=>{R.modal={title,text,buttons,html,label};ui.stop()},close:()=>{R.modal=null},toast:t=>{R.toast=t},words:(a,b)=>b??a,
  stop(){R.auto=false;R.input=[0,0]},show:n=>{R.screen=n},hero(){R.vista=false;R.lone.leave();ui.stop();R.modal=null;R.screen='hero';R.s=null},photo(back){R.modal={title:'照片',text:'',buttons:[['返回',back]],html:''}},mixer(){R.modal={title:'声音',text:'',buttons:[['返回',ui.close]],html:''}},esc:x=>x,input:()=>R.input,
  ready:async go=>{if(R.loading)return;R.loading=true;ui.panel('正在载入','',[]);await null;try{go()}catch(e){G.errors.push('READY '+e.stack.split('\n').slice(0,3).join(' | '));R.modal={title:'场景载入失败',text:'',buttons:[['返回',ui.hero]],html:''}}finally{R.loading=false}},
  prepare:async()=>{if(G.prepareFails)throw Error('net')},cue(){},vista:()=>{R.modal=null;ui.stop();R.vista=true;R.vistas++},world:{load(){},render:()=>[]},
  get look(){return R.look},set look(v){R.look=v},get auto(){return R.auto},set auto(v){R.auto=v},get s(){return R.s},set s(v){R.s=v},get modal(){return !!R.modal},sound:null}
 const l=R.lone=L.Lone(ui);R.ui=ui
 R.fade=()=>$('fade').classList.has('on')
 // What a mouse can reach now, and what the keyboard can.
 R.options=()=>{
  if(R.loading)return []
  if(R.modal)return R.modal.buttons.map(([t,f,off],i)=>({k:'modal',t,f})).filter(b=>b.f)
  if(R.vista)return [{k:'onward',t:'onward',f:()=>{R.vista=false;l.top()}}]
  if(R.screen==='hero')return store['everest-solo-1']?[{k:'go',t:'resume',f:()=>l.go('resume')}]:[{k:'go',t:'begin',f:()=>l.go('begin')}]
  const o=[],add=(h)=>{for(const b of parse(h))o.push({k:'go',t:b.go||b.action,f:()=>{if(b.action==='auto')R.auto=!R.auto;else{const [v,...r]=b.go.split(':');if(v==='home')ui.hero();else if(v==='solo')l.go(...r)}}})}
  if(R.screen==='prep'){add($('prep').innerHTML);return o}
  if(R.screen==='solo'){
   const night=$('hud').classList.has('night')
   if(!R.fade()){if(!$('bivy').hidden)add($('bivy').innerHTML);if(!night){add($('lone').innerHTML);add($('flow').innerHTML);o.push({k:'act',t:'map',f:l.map})}}
   o.push({k:'key',t:'pause',f:l.pause})
   for(const c of ['Space','KeyR','KeyC','KeyT','KeyV','Digit1','Digit3'])o.push({k:'key',t:c,f:()=>l.key(c)})
  }
  return o
 }
 R.guard=(f,name='')=>{try{const p=f();if(p?.catch)p.catch(e=>G.errors.push('ASYNC '+name+' '+e.stack.split('\n').slice(0,3).join(' | ')))}catch(e){G.errors.push('THROW '+name+' '+e.stack.split('\n').slice(0,3).join(' | '))}}
 R.pick=re=>{const o=R.options().find(o=>re.test(o.t));if(!o)return false;R.guard(o.f,o.t);return true}
 R.frame=dt=>{pnow+=dt*1000;G.t+=dt*1000;if(R.screen==='solo'&&!R.modal&&!R.vista&&R.s)R.guard(()=>l.frame(dt,pnow),'frame')}
 // timers that are due after ms
 R.pass=async ms=>{const end=G.t+ms;for(;;){for(let i=0;i<4;i++)await null;const due=G.jobs.filter(j=>j.at<=end).sort((a,b)=>a.at-b.at)[0];if(!due)break;G.jobs.splice(G.jobs.indexOf(due),1);G.t=Math.max(G.t,due.at);R.guard(due.f,'timer')}G.t=end;for(let i=0;i<4;i++)await null}
 R.brake=held=>{ // answer the slip panel
  if(held){G.raf.length=0;R.hit=true;R.guard(R.modal.buttons[0][1],'brake');R.hit=false}
  else{for(let q=0;q<90&&G.raf.length&&/滑倒了/.test(R.modal?.title);q++){const f=G.raf.shift();pnow+=100;R.guard(()=>f(pnow),'raf')}G.raf.length=0}
 }
 return R
}
export const clean=()=>{for(const k in store)delete store[k];G.jobs.length=0;G.raf.length=0;G.errors.length=0;G.prepareFails=false}
export function rng(seed){let a=seed>>>0;return ()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}}
export const KEY='everest-solo-1'
// Put a climber somewhere: saved like the game would, then resumed.
export async function place(seed,{b={},v={},run={},night=null,pack={}}={}){
 clean();const r=M.base(seed);Object.assign(r,{acc:7600,day:18,tire:.1},run);Object.assign(r.pack,pack);const s=M.set(r);Object.assign(s,b)
 const leg=M.legs.findIndex(l=>s.h<l.to-1e-6);r.view={leg:leg<0?5:leg,up:true,facing:'out',pace:1,x:0,walked:0,marks:[],melted:0,warned:{},...v};if(night)r.night=night
 store[KEY]=JSON.stringify(r);const R=Rig();R.lone.go('resume');await R.pass(5000);return R
}
