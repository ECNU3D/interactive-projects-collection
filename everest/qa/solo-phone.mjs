// Pictures of the solo mode on a phone, lying down and upright, and frame times.
import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
import * as M from '../src/solo.js'
const dir='.cache/solo-phone';fs.mkdirSync(dir,{recursive:true});const url=pathToFileURL(process.cwd()+'/dist/index.html').href
const browser=await chromium.launch({channel:'chrome',args:['--use-angle=d3d11','--ignore-gpu-blocklist']}),errors=[]
const at=(h,over={},view={},more={})=>{const r=M.base(70018);Object.assign(r,{acc:7600,day:18,tire:.1});const s=M.set(r);s.h=h;s.min=2*1440+600;Object.assign(s,over);const leg=M.legs.findIndex(l=>h<l.to);r.view={leg,up:true,facing:'out',pace:1,x:0,walked:0,marks:[],melted:4,warned:Object.fromEntries([0,1,2,3,4,5].map(i=>['leg'+i,1])),...view};return Object.assign(r,more)}
const scenes={
 couloir:at(8400),back:at(8420,{peak:true},{up:false,facing:'in',topped:true,warned:{face:1}}),ridgeback:at(8760,{peak:true},{up:false,facing:'in',topped:true,warned:{face:1}}),rockback:at(8630,{peak:true},{up:false,facing:'in',topped:true,warned:{face:1}}),
 slip:at(8420,{peak:true,slip:{m:-.2,up:false,deadly:1,from:8230}},{up:false,topped:true}),tent:at(7800,{water:1.4,fatigue:.5},{},{night:{tent:true}}),ledge:at(8300,{water:1.4},{},{night:{tent:false}}),
 mine:at(8262,{peak:true,stash:{h:8240,tent:1,bag:1,mat:1,stove:1,gas:1,food:1}},{up:false,topped:true,warned:{face:1}}),storm:at(7900,{brain:.6,hand:.2})}
const sizes={wide:[1280,720,false],flat:[812,375,true],tall:[390,844,true]}
await Promise.all(Object.entries(sizes).map(async([size,[width,height,touch]])=>{
 const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,deviceScaleFactor:touch?2:1});p.on('pageerror',e=>{errors.push(size+' '+e.message);console.log(size,e.message,(e.stack||'').slice(0,300))})
 await p.goto(url);const shot=n=>p.screenshot({path:dir+'/'+size+'-'+n+'.jpg',type:'jpeg',quality:85});await shot('hero')
 await p.locator('[data-go="solo:begin"]').click();await p.locator('#panel [data-cb="0"]').click();await p.waitForTimeout(200);await shot('base')
 for(const [n,run] of Object.entries(scenes)){if(size!=='wide'&&['ridgeback','rockback','mine','ledge'].includes(n))continue
  await p.evaluate(r=>{localStorage.setItem('everest-solo-1',JSON.stringify(r))},run);await p.evaluate(()=>{window.onbeforeunload=null});await p.addInitScript(r=>localStorage.setItem('everest-solo-1',r),JSON.stringify(run));await p.reload();await p.locator('[data-go="solo:resume"]').click()
  await p.waitForFunction(()=>!document.querySelector('#hud').hidden&&(document.querySelector('#cover').hidden||!!document.querySelector('#catcher')),null,{timeout:20000});if(['back','couloir','ridgeback','rockback'].includes(n))await p.evaluate(()=>{const l=everestSolo();for(let i=0;i<20;i++)window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW'}))});await p.waitForTimeout(n==='slip'?250:2600);await shot(n)
  if(n==='couloir')console.log(size,'frame ms',await p.evaluate(()=>new Promise(r=>{const t=[];let l=performance.now();const f=n=>{t.push(n-l);l=n;t.length<60?requestAnimationFrame(f):r(t.sort((a,b)=>a-b)[30].toFixed(1))};requestAnimationFrame(f)})))
 }await p.close()}))
await browser.close();console.log(errors.length?errors.join('\n'):'no errors')
