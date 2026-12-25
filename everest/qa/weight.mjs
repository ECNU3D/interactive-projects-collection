// Graphics memory, script memory, loading time and frame time of the Toy package.
// node qa/weight.mjs      one page at a time, so that the numbers stay comparable
import {chromium} from 'playwright'
import {presets} from '../src/gear.js'
import * as C from '../src/campaign.js'
import {approach} from '../src/ascent.js'
import {serve,sdk} from './toy-host.mjs'
const host=await serve(),browser=await chromium.launch({channel:'chrome',args:['--use-angle=d3d11','--ignore-gpu-blocklist','--disable-frame-rate-limit','--disable-gpu-vsync']})
const hook=()=>{
 const P=WebGL2RenderingContext.prototype,size=new Map(),bound={},unit={v:0};let buffers=0;window.gpu=()=>({textures:Math.round([...size.values()].reduce((a,b)=>a+b,0)/1e6),buffers:Math.round(buffers/1e6)})
 const wide={0x8C43:4,0x8058:4,0x881A:8,0x8814:16,0x822E:4,0x822D:2,0x8229:1,0x822B:2,0x81A6:4,0x8CAC:4,0x81A5:2,0x88F0:4,0x8C3A:4}
 const on=(n,f)=>{const o=P[n];P[n]=function(...a){f(this,...a);return o.apply(this,a)}}
 on('bindTexture',(g,t,x)=>{bound[t]=x});on('deleteTexture',(g,x)=>size.delete(x));on('deleteRenderbuffer',(g,x)=>size.delete(x));on('bindRenderbuffer',(g,t,x)=>{bound.r=x})
 on('texStorage2D',(g,t,l,f,w,h)=>{const k=t>=0x8515&&t<=0x851A?0x8513:t;size.set(bound[k],w*h*(wide[f]||4)*(l>1?4/3:1))});on('texStorage3D',(g,t,l,f,w,h,d)=>size.set(bound[t],w*h*d*(wide[f]||4)*(l>1?4/3:1)))
 on('texImage2D',(g,t,l,f,w,h,...r)=>{if(!l&&typeof h==='number'&&r.length>2)size.set(bound[t],w*h*(wide[f]||4))})
 on('renderbufferStorageMultisample',(g,t,s,f,w,h)=>size.set(bound.r,w*h*s*(wide[f]||4)));on('renderbufferStorage',(g,t,f,w,h)=>size.set(bound.r,w*h*(wide[f]||4)))
 on('bufferData',(g,t,d)=>{buffers+=typeof d==='number'?d:d?.byteLength||0})
}
const c=C.begin({side:'S',...presets.std},77);c.pack=C.suggest(c);const s=approach(c,2);Object.assign(s,{i:1,d:12,hap:[],passed:{}})
for(const [name,q,run] of [['computer pictures, camp','high',{c,s:null}],['phone pictures, camp','low',{c,s:null}],['phone pictures, icefall','low',{c,s}]]){
 const x=await browser.newContext({viewport:{width:844,height:390},hasTouch:true,isMobile:true,deviceScaleFactor:3}),p=await x.newPage();await x.addInitScript(hook);await x.addInitScript(v=>{localStorage.setItem('everest-v10',v)},JSON.stringify(run))
 await p.route('**/toy-sdk.js',r=>r.fulfill({contentType:'text/javascript',body:sdk()}));const cdp=await x.newCDPSession(p);await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});let bytes=0;await cdp.send('Network.enable');cdp.on('Network.loadingFinished',e=>bytes+=e.encodedDataLength)
 await p.goto(host.url+'?quality='+q);const t=Date.now();await p.locator('#resume').tap();await p.locator('#cover').waitFor({state:'hidden',timeout:60000});const load=(Date.now()-t)/1000,first=bytes/1e6
 await p.waitForTimeout(2500);const out=await p.evaluate(async()=>{const g=[];let l=performance.now();for(let i=0;i<150;i++){const n=await new Promise(requestAnimationFrame);g.push(n-l);l=n}g.sort((a,b)=>a-b);const v=document.getElementById('view');return {...gpu(),frame:+g[75].toFixed(1),slow:+g[142].toFixed(1),picture:v.width+'x'+v.height,heap:Math.round(performance.memory.usedJSHeapSize/1e6)}})
 console.log(name.padEnd(26),JSON.stringify({...out,loadSecondsSlowCpu:+load.toFixed(1),downloadedMB:+first.toFixed(1)}));await x.close()
}
host.close();await browser.close()
