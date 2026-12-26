// Real play, recorded frame by frame with a clock of our own:
//   node film/play.mjs <outdir> [--still] scene ...
// Every frame is a page screenshot, so the interface is exactly what players see.
// Sounds the game asks for are written to <scene>.json and rendered by film/sound.mjs.
import {build} from 'esbuild'
import {chromium} from 'playwright'
import http from 'node:http'
import fs from 'node:fs'
import {spawn} from 'node:child_process'
import {scenes as team} from './scenes.mjs'
import {scenes as lone} from './solo-scenes.mjs'
const scenes={...team,...lone}
export const FF='C:/Users/shang/zheyu/视频克隆/tools/ffmpeg/bin/ffmpeg.exe'
const args=process.argv.slice(2),out=args.shift(),still=args[0]==='--still'&&args.shift();fs.mkdirSync(out,{recursive:true})
const read=f=>fs.readFileSync(f,'utf8').replace(/\r\n/g,'\n'),swap=(t,a,b)=>{if(t.split(a).length!==2)throw Error('hook '+a);return t.replace(a,()=>b)}
// The step-by-step bob feels right to whoever is walking, but shakes the picture for someone watching. Keep a third of it.
const STEADY=[['(moving?(span?.011:.023+.02*deep)*sin(phase)','(moving?.33*(span?.011:.023+.02*deep)*sin(phase)'],['stride*(crossing?.007:.006)*cos(phase)','.33*stride*(crossing?.007:.006)*cos(phase)'],['transfer=stride*sin(phase*.5)','transfer=.5*stride*sin(phase*.5)']]
const hooks={name:'film',setup(b){
 b.onLoad({filter:/src[\\/]main\.js$/},()=>({loader:'js',resolveDir:'src',contents:read('src/main.js')+'\n;window.peek=()=>({s,c,look,world,aim:v=>{aim=v},auto:v=>{auto=v},update,save,call,C});'}))
 b.onLoad({filter:/src[\\/]world\.js$/},()=>({loader:'js',resolveDir:'src',contents:(process.env.FILM==='raw'?[]:STEADY).reduce((t,[a,b])=>swap(t,a,b),swap(swap(read('src/world.js'),'Math.min(1.55,devicePixelRatio,1750/w)','devicePixelRatio'),'sleeves[a>0?0:1](base,bodyYaw,true,phase,stride,bodyHeight)','sleeves[a>0?0:1](base,bodyYaw,true,phase,stride,bodyHeight);window.arms?.(mode,hand.position.distanceTo(place(a*.232,bodyHeight-.23,.102,spot)),hand.visible,slope)'))}))
 b.onLoad({filter:/src[\\/]sound\.js$/},()=>({loader:'js',contents:`export function Soundscape(){const L=window.heard=[],t=()=>performance.now()/1000,keep=['side','i','d','dir','x','time','stamina','weather','hour','walked','air','camp','inside','wind0','clock']
  return {frame(s,m){const o={};for(const k of keep)o[k]=typeof s[k]==='object'?{...s[k]}:s[k];L.push([t(),'f',o,m,s.lamps[s.i]!==undefined])},cue(id){L.push([t(),'cue',id])},plant(a,g){L.push([t(),'plant',a,g])},mix(){},active(){}}}`}))
 b.onLoad({filter:/src[\\/]voice\.js$/},()=>({loader:'js',contents:`export function Voices(){let end=0;return {level(){},duck(){},stop(){end=0;window.heard?.push([performance.now()/1000,'hush'])},busy:()=>performance.now()<end,say(id){window.heard?.push([performance.now()/1000,'voice',id]);end=performance.now()+(window.lengths[id]||2)*1000}}}`}))
}}
fs.mkdirSync('.cache/film/site',{recursive:true})
const js=await build({entryPoints:['src/main.js'],bundle:true,write:false,target:'es2020',plugins:[hooks],loader:{'.glb':'binary','.bin':'binary','.jpg':'dataurl','.jpeg':'dataurl','.webp':'dataurl'}})
const files={'/':[read('src/index.html').replace('game.js','g.js').replace('game.css','g.css'),'text/html'],'/g.js':[js.outputFiles[0].contents,'text/javascript'],'/g.css':[read('src/game.css'),'text/css']}
const server=http.createServer((q,r)=>{const f=files[q.url.split('?')[0]];if(!f){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':f[1]+';charset=utf-8'});r.end(f[0])}).listen(0,'127.0.0.1');await new Promise(r=>server.on('listening',r))
const url='http://127.0.0.1:'+server.address().port+'/'
const lengths=fs.existsSync('.cache/film/lengths.json')?JSON.parse(read('.cache/film/lengths.json')):{}
const browser=await chromium.launch({channel:'chrome',args:['--use-angle=d3d11','--ignore-gpu-blocklist','--force-device-scale-factor=1.5','--window-size=1280,807']}),errors=[]
// Width of the page. A smaller page gives larger letters in the same 1080p picture.
const WIDE=+(process.env.WIDE||1280)
const names=args.length?args:Object.keys(scenes)
// The page's own clock: timers, animation frames and CSS animations all follow it.
const clock=()=>{
 let vt=1000,id=1,timers=[],frames=[],seen=new Map();performance.now=()=>vt;const base=Date.UTC(2026,4,20);Date.now=()=>base+vt
 window.setTimeout=(f,ms=0,...a)=>{timers.push({id:++id,at:vt+(+ms||0),f:()=>f(...a)});return id};window.clearTimeout=i=>{timers=timers.filter(t=>t.id!==i)}
 window.setInterval=(f,ms)=>{const me=++id,go=()=>{f();timers.push({id:me,at:vt+ms,f:go})};timers.push({id:me,at:vt+ms,f:go});return me};window.clearInterval=window.clearTimeout
 window.requestAnimationFrame=f=>{frames.push({id:++id,f});return id};window.cancelAnimationFrame=i=>{frames=frames.filter(t=>t.id!==i)}
 window.tick=ms=>{vt+=ms;for(let n=0;n<50;n++){const due=timers.filter(t=>t.at<=vt).sort((a,b)=>a.at-b.at);if(!due.length)break;timers=timers.filter(t=>t.at>vt);due.forEach(t=>t.f())}
  const now=frames;frames=[];now.forEach(q=>q.f(vt))
  for(const a of document.getAnimations()){if(!seen.has(a)){a.pause();seen.set(a,vt)}const t=vt-seen.get(a),e=a.effect?.getComputedTiming().endTime;if(e!==undefined&&isFinite(e)&&t>=e){a.finish()}else a.currentTime=t}
  return vt}
}
async function open(phone){
 const x=phone&&await browser.newContext({viewport:{width:844,height:390},deviceScaleFactor:2,hasTouch:true,isMobile:true}),p=await (x?x.newPage():browser.newPage({viewport:{width:WIDE,height:WIDE*9/16},deviceScaleFactor:1920/WIDE}));p.setDefaultTimeout(6000)
 p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>m.type()==='error'&&!/404/.test(m.text())&&errors.push(m.text().slice(0,400)))
 await p.addInitScript(clock);await p.addInitScript(l=>{window.lengths=l},lengths)
 await p.goto(url);const cdp=await p.context().newCDPSession(p)
 await p.evaluate(()=>{const e=document.createElement('div');e.id='pointer';e.hidden=true;e.style.cssText='position:fixed;left:0;top:0;z-index:99999;pointer-events:none;width:34px;height:34px;filter:drop-shadow(0 2px 3px #0009)';e.innerHTML='<svg viewBox="0 0 24 24" width="34" height="34"><path d="M4 2l15 12.2-6.7.7 3.7 7.3-2.8 1.3-3.6-7.4L4 21z" fill="#fff" stroke="#16202a" stroke-width="1.2"/></svg>';document.body.appendChild(e)})
 return {p,cdp}
}
async function record(name){
 const {p,cdp}=await open(name.startsWith('phone')),down=new Map();let ff=null,count=0,clip='',from=0,mouse=[640,470],shown=false,total=0;const t0=Date.now(),dt=1000/30
 const close=async()=>{if(!clip)return;const heard=await p.evaluate(()=>window.heard||[]);fs.writeFileSync(out+'/'+clip+'.json',JSON.stringify({sec:count/30,heard:heard.filter(h=>h[0]>=from-.001).map(h=>[+(h[0]-from).toFixed(3),...h.slice(1)])}));if(ff){ff.stdin.end();await new Promise(r=>ff.on('close',r))}clip='';ff=null}
 const q={p,
  tick:(ms=dt)=>p.evaluate(ms=>window.tick(ms),ms),
  // Advance without recording.
  async skip(sec){for(let k=0;k<sec*30;k++)await q.tick()},
  async cut(n){await close();clip=n;count=0;from=(await p.evaluate(()=>performance.now()))/1000;if(!still)ff=spawn(FF,['-y','-loglevel','error','-f','image2pipe','-framerate','30','-c:v','mjpeg','-i','-','-c:v','h264_nvenc','-preset','p5','-cq','16','-vf','scale=out_color_matrix=bt709:out_range=tv','-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-pix_fmt','yuv420p',out+'/'+n+'.mp4'],{stdio:['pipe','inherit','inherit']})},
  async shot(){const {data}=await cdp.send('Page.captureScreenshot',{format:'jpeg',quality:94,optimizeForSpeed:true});return Buffer.from(data,'base64')},
  async run(sec,each){const n=Math.round(sec*30);for(let k=0;k<n;k++){if(each)await each(k/30,k/n);await q.tick();count++;total++
   if(still){if(k===n-1)fs.writeFileSync(out+'/'+clip+'-'+String(count).padStart(4,'0')+'.jpg',await q.shot())}
   else{const b=await q.shot();if(!ff.stdin.write(b))await new Promise(r=>ff.stdin.once('drain',r))}}},
  key:k=>p.keyboard.press(k),down:k=>p.keyboard.down(k),up:k=>p.keyboard.up(k),
  async hold(k,sec){await p.keyboard.down(k);await q.run(sec);await p.keyboard.up(k)},
  async pointer(on){shown=on;await p.evaluate(([on,x,y])=>{const e=document.querySelector('#pointer');e.hidden=!on;e.style.transform='translate('+x+'px,'+y+'px)'},[on,...mouse])},
  async at(sel){const e=p.locator(sel.includes('>>')?sel:sel+':visible').first();await e.evaluate(e=>e.scrollIntoViewIfNeeded());const b=await e.boundingBox();if(!b)throw Error('no '+sel);return [b.x+b.width*.55,b.y+b.height*.6]},
  async glide(to,sec=.5){const a=[...mouse],b=typeof to==='string'?await q.at(to):to;await q.run(sec,async(_,v)=>{const k=v*v*(3-2*v);mouse=a.map((x,i)=>x+(b[i]-x)*k);await p.mouse.move(...mouse);await q.pointer(shown)});mouse=b;await p.mouse.move(...b)},
  async click(sel,sec=.5){if(sec)await q.glide(sel,sec);else mouse=await q.at(sel);await p.mouse.click(...mouse);if(sec)await q.pointer(shown)},
  go:(x,sec)=>q.click('[data-go="'+x+'"]',sec),cb:(i=0,sec=0)=>q.click('#panel [data-cb="'+i+'"]',sec),
  peek:(f,a)=>p.evaluate(([f,a])=>{const P=window.peek();return new Function('P','s','c','world','a',f)(P,P.s,P.c,P.world,a)},[f,a]),
  // Continue from a prepared save, through the same button a player uses.
  async put(v,at='everest-v10',sel='#resume',world=true){await p.evaluate(([at,v])=>{localStorage.setItem(at,JSON.stringify(v))},[at,v]);await p.reload();await p.evaluate(()=>{const e=document.createElement('div');e.id='pointer';e.hidden=true;e.style.cssText='position:fixed;left:0;top:0;z-index:99999;pointer-events:none;width:34px;height:34px;filter:drop-shadow(0 2px 3px #0009)';e.innerHTML='<svg viewBox="0 0 24 24" width="34" height="34"><path d="M4 2l15 12.2-6.7.7 3.7 7.3-2.8 1.3-3.6-7.4L4 21z" fill="#fff" stroke="#16202a" stroke-width="1.2"/></svg>';document.body.appendChild(e)})
   await q.tick();await p.locator(sel)[p.viewportSize().width<900?'tap':'click']();await (world?q.ready():q.skip(.6))},
  async ready(){for(const a=Date.now();Date.now()-a<60000;){await q.tick();if(await p.evaluate(()=>document.querySelector('#cover').hidden||!/正在载入/.test(document.querySelector('#panel').textContent))&&await p.evaluate(()=>!!window.peek().world))break;await new Promise(r=>setTimeout(r,60))}await q.skip(1.6)},
  // One finger of a phone: puts it down, or drags it to a new place over some seconds. A pale ring marks it.
  async finger(id,x,y,sec=0){
   const old=down.get(id),send=type=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:[...down].map(([id,[x,y]])=>({id,x,y}))}),mark=()=>p.evaluate(([id,x,y])=>{let e=document.getElementById('f'+id);if(!e){e=document.createElement('div');e.id='f'+id;e.style.cssText='position:fixed;left:-24px;top:-24px;z-index:99999;pointer-events:none;width:48px;height:48px;border-radius:50%;background:#ffffff4d;border:2px solid #ffffffc0;box-shadow:0 1px 6px #0007';document.body.appendChild(e)}e.hidden=false;e.style.transform='translate('+x+'px,'+y+'px)'},[id,...down.get(id)])
   if(!old){down.set(id,[x,y]);await send('touchStart');return mark()}
   await q.run(sec,async(_,v)=>{const k=v*v*(3-2*v);down.set(id,[old[0]+(x-old[0])*k,old[1]+(y-old[1])*k]);await send('touchMove');await mark()})
  },
  async lift(id){down.delete(id);await cdp.send('Input.dispatchTouchEvent',{type:down.size?'touchMove':'touchEnd',touchPoints:[...down].map(([id,[x,y]])=>({id,x,y}))});await p.evaluate(id=>{document.getElementById('f'+id).hidden=true},id)},
  text:s=>p.locator(s).innerText().catch(()=>''),visible:s=>p.locator(s).first().isVisible()
 }
 try{await scenes[name](q);await close();console.log('ok',name,(total/30).toFixed(1)+'s film in',((Date.now()-t0)/1000).toFixed(0)+'s')}
 catch(e){await close().catch(()=>{});await p.screenshot({path:out+'/FAIL-'+name+'.jpg',type:'jpeg'}).catch(()=>{});console.log('FAIL',name,e.message.slice(0,500),e.stack.split('\n').find(l=>l.includes('scenes.mjs'))||'');process.exitCode=1}
 await p.close()
}
const list=[...names];await Promise.all(Array.from({length:Math.min(+(process.env.WORKERS||3),list.length)},async()=>{while(list.length)await record(list.shift())}))
await browser.close();server.close();if(errors.length)console.log([...new Set(errors)].join('\n').slice(0,1500))
