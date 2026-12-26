// Plays the solo climb in the built game from the first screen to the last panel, the
// way a sensible player would: buttons and dialogues are real, only the walking runs
// faster than the clock. node qa/solo.mjs [seed ...] [--shots] [--toy]
// --toy plays the package of tools/toy.mjs, which fetches the light of each section.
import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
import http from 'node:http'
import assert from 'node:assert/strict'
const args=process.argv.slice(2),shots=args.includes('--shots'),dir='.cache/solo-play';fs.mkdirSync(dir,{recursive:true})
const list=args.filter(a=>/^\d+$/.test(a)).map(Number),seeds=list.length?list:[11,12,13]
const kinds={html:'text/html',js:'text/javascript',css:'text/css',json:'application/json',jpg:'image/jpeg',webp:'image/webp',mp3:'audio/mpeg',png:'image/png'}
const host=args.includes('--toy')&&http.createServer((q,r)=>{const f='.cache/toy/site'+decodeURI(q.url.split('?')[0]).replace(/\/$/,'/index.html');fs.readFile(f,(e,b)=>{r.writeHead(e?404:200,{'content-type':kinds[f.split('.').pop()]||'application/octet-stream'});r.end(b)})}).listen(0)
const url=host?'http://127.0.0.1:'+host.address().port+'/':pathToFileURL(process.cwd()+'/dist/index.html').href
const browser=await chromium.launch({channel:'chrome',args:['--use-angle=d3d11','--ignore-gpu-blocklist']}),errors=[],ends=[],fault=t=>errors.includes(t)||errors.push(t)
async function play(seed){
 const p=await browser.newPage({viewport:{width:1280,height:720}});p.setDefaultTimeout(20000)
 p.on('pageerror',e=>fault(seed+' '+e.message+(e.stack||'').slice(0,200)));p.on('console',m=>{if(m.type()==='error')fault(seed+' '+m.text())})
 if(host)await p.route(/^https:/,r=>r.fulfill({body:'',contentType:'text/javascript'}))
 await p.goto(url)
 const go=x=>p.locator('[data-go="'+x+'"]:visible').first().click(),cb=i=>p.locator('#panel [data-cb="'+i+'"]').click(),open=()=>p.locator('#cover').isVisible(),title=()=>p.locator('#panel h2').innerText()
 const snap=async n=>{if(shots){await p.waitForTimeout(350);await p.screenshot({path:dir+'/'+seed+'-'+n+'.jpg',type:'jpeg',quality:86})}}
 const calm=()=>p.waitForFunction(()=>!document.querySelector('#fade').classList.contains('on')&&!window.everestSolo()?.busy)
 const st=()=>p.evaluate(()=>{const l=everestSolo();if(!l)return null;const {run,s,M}=l,b=run.body,v=run.view;return {day:run.day,acc:run.acc,tire:run.tire,phase:run.phase,over:run.over,night:!!run.night,...b&&{h:b.h,hour:M.clock(b),min:b.min,brain:b.brain,lung:b.lung,frost:b.frost,fat:b.fatigue,water:b.water,gas:b.pack.gas,tent:b.pack.tent,stash:b.stash?.h,peak:b.peak,up:v.up,facing:v.facing,leg:v.leg,melted:v.melted}, look:M.outlook&&run.phase==='base'?[M.outlook(run,M.TOP),M.pit(run,7000)]:0}})
 await go('solo:begin');await p.evaluate(s=>{const r=Math.random;Math.random=()=>(s+.5)/1e9;document.querySelector('#panel [data-cb="0"]').click();Math.random=r},seed);assert.equal(await p.evaluate(()=>everestSolo().run.seed),seed);await p.locator('#prep').waitFor();await snap('base')
 // Before the climb: get used to the height, rest, wait for four quiet days.
 let q;for(let k=0;k<40;k++){
  q=await st();if(!q||q.over)break
  const [w,pit]=q.look,ready=q.acc>=7400&&q.tire<=.2
  if(ready&&w.slice(0,3).every(d=>!d.snow)&&w[2].wind<=38&&pit<.85)break
  const pick=ready||q.tire>.45?'rest':q.acc>=7000?'high':'ridge',b=p.locator('[data-go="solo:trip:'+pick+'"]')
  await (await b.isEnabled()?b:p.locator('[data-go="solo:trip:rest"]')).click();if(await open()){if((await title()).includes('登山季结束')){q=null;break}await cb(0)}
 }
 if(!q||q.over){ends.push([seed,'season']);await p.close();return}
 await go('solo:pit');await snap('pit');await go('solo:tab:pack');await snap('pack');await go('solo:depart');await p.locator('#cover').waitFor({state:'hidden'});await calm()
 let nights=0,seen={},seconds=0,slips=0,resumed=false;const camps=[7800,8230]
 for(let guard=0;guard<900&&!errors.length;guard++){
  await calm();q=await st();if(!q)break
  if(await open()){
   const t=await title();if(t.includes('载入')){await p.waitForTimeout(200);continue}if(!seen[t]){seen[t]=1;await snap('panel-'+Object.keys(seen).length)}
   if(q.over)break
   // A practised hand: press when the slider is inside the marked zone.
   if(t.includes('滑倒')){slips++;await p.evaluate(()=>new Promise(r=>{const f=()=>{const c=document.querySelector('#catcher'),b=document.querySelector('#track');if(!c||document.querySelector('#cover').hidden)return r();const x=b.getBoundingClientRect(),m=(c.getBoundingClientRect().left+2.5-x.left)/x.width,w=parseFloat(b.style.getPropertyValue('--b'))/100-.5;if(Math.abs(m-.5)<w*.7)document.querySelector('#panel [data-cb="0"]').click();requestAnimationFrame(f)};f()}));continue}
   await cb(0);await p.waitForTimeout(60);continue
  }
  if(await p.locator('#summit').isVisible()){await p.waitForTimeout(3000);await snap('summit');await go('onward');continue}
  if(q.night){
   if(!seen['night'+nights]){seen['night'+nights]=1;await snap('night'+nights)
    // A page that is closed in the tent opens in the tent again.
    if(!resumed){resumed=true;await p.reload();await go('solo:resume');await p.locator('#bivy').waitFor();const n=await st();assert.ok(n.night&&Math.abs(n.min-q.min)<1&&Math.abs(n.h-q.h)<1,'night after reload');continue}}
   const goal=(nights+1)*4.5
   if(q.up&&q.melted<goal&&q.gas>.05||!q.up&&q.water>.4&&q.gas>.05&&!seen['drunk'+Math.round(q.h)]&&(seen['m'+Math.round(q.h)]=(seen['m'+Math.round(q.h)]||0)+1)<4){await go('solo:melt:1');await p.waitForTimeout(1450);continue}
   const last=q.up&&q.h>8200,wake=last?2.5:q.up?6.5:6,left=(wake-q.hour+24)%24
   if(left>1.2&&left<20&&q.brain<.5){await go('solo:sleep:'+[8,6,4,2].find(h=>h<=left+.6||h===2));await p.waitForTimeout(1450);continue}
   if(q.brain>.5&&q.up){await go('solo:strike:down')}else{nights++;await go(last?'solo:light':'solo:strike')}
   await p.waitForTimeout(500);continue
  }
  if(!seen['leg'+q.leg+q.up]){seen['leg'+q.leg+q.up]=1;await p.waitForTimeout(500);await snap('leg'+q.leg+(q.up?'up':'down'))}
  if(q.up&&nights<2&&q.h>=camps[nights]-1){await go('solo:tent');continue}
  const steep=[0,2,3,4,5].includes(q.leg);if(q.up&&(q.brain>.55||q.frost>.2)){await go('solo:turn');await cb(0);continue}
  if(!q.up&&steep&&q.facing==='out'){await go('solo:face');await p.waitForTimeout(700);await snap('facing');continue}
  if(!q.up&&q.tent&&q.h>6900&&(q.hour>18.5||q.hour<4||q.fat>.75)&&!seen['down'+Math.round(q.h/300)]){seen['down'+Math.round(q.h/300)]=1;await go('solo:tent');continue}
  // Forty seconds of walking at a time, resting whenever the feet are unsure.
  const r=await p.evaluate(camp=>{let t=0,rests=0;const l=everestSolo();for(;t<40&&!everestSolo().busy&&!document.querySelector('#fade').classList.contains('on')&&document.querySelector('#cover').hidden&&document.querySelector('#summit').hidden;t+=.05){
    if(l.margin()<.01&&rests<12){rests++;document.querySelector('[data-go="solo:rest"]').click();continue}
    window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW'}));l.walk(.05);if(l.run.view.up&&l.run.body.h>=camp)break}window.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyW'}));return t},nights<2?camps[nights]:1e9);seconds+=r
  await p.waitForTimeout(40)
 }
 const last=await p.locator('#panel').innerText();await snap('end');ends.push([seed,q?.over,q?.peak,'slips '+slips,'walking '+(seconds/60).toFixed(1)+' min',last.split('\n').slice(0,3).join(' ')]);await p.close()
}
await Promise.all(seeds.map(s=>play(s).catch(e=>errors.push(s+' '+e.message))))
await browser.close();host&&host.close();for(const e of ends)console.log(e.join(' | '));for(const e of errors)console.log('ERROR',e)
assert.equal(errors.length,0);assert.equal(ends.length,seeds.length)
