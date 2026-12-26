// The joins between the sections of the solo climb in the built game: walks over each of
// them, keeps a picture before, during and after, and measures how long the view stands still.
//   node qa/solo-joins.mjs [down] [--phone] [leg ...]    pictures in .cache/solo-joins
import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import * as M from '../src/solo.js'
const args=process.argv.slice(2),down=args.includes('down'),phone=args.includes('--phone'),only=args.filter(a=>/^\d$/.test(a)).map(Number),dir='.cache/solo-joins';fs.mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--use-angle=d3d11','--ignore-gpu-blocklist']}),errors=[]
// A still day with firm snow, so that nothing but the join stops the climber.
const quiet=(()=>{for(let seed=1;;seed++)for(let day=12;day<26;day++){const run=M.base(seed);Object.assign(run,{acc:7600,day,tire:.1});const s=M.set(run);s.min=2040;if([6800,7500,8100,8400,8650,8800].every(h=>{const w=M.sky(s,h);return w.wind<22&&w.fog<.2&&!w.snow&&M.slab(s,h)<.8}))return [seed,day]}})()
async function join(k){
 const run=M.base(quiet[0]);Object.assign(run,{acc:7600,day:quiet[1],tire:.1});const b=M.set(run),l=M.legs[k],near=M.legs[k+1]
 const metre=(q)=>(q.to-q.from)/(q.track[1]-q.track[0]);b.h=down?near.from+1.2*metre(near):l.to-1.2*metre(l);b.min=1440+10*60;b.fatigue=.1+.1*k;if(down)b.peak=true
 run.view={leg:down?k+1:k,up:!down,facing:'out',pace:1,x:0,walked:30,marks:[],melted:0,topped:down,warned:{face:1,stay2:1,stay3:1,shakyUp0:1,shakyUp1:1,shakyUp2:1,shakyUp3:1,shakyUp4:1,shakyDown1:1,shakyDown2:1,shakyDown3:1,shakyDown4:1,shakyDown5:1,leg1:1,leg2:1,leg3:1,leg4:1,leg5:1}}
 const p=await browser.newPage({viewport:phone?{width:844,height:390}:{width:1280,height:720},hasTouch:phone,isMobile:phone});p.on('pageerror',e=>errors.push(e.stack));p.on('console',m=>m.type()==='error'&&errors.push(m.text()))
 await p.addInitScript(r=>localStorage.setItem('everest-solo-1',r),JSON.stringify(run));await p.goto(pathToFileURL(process.cwd()+'/dist/index.html').href)
 await p.locator('[data-go="solo:resume"]').click();await p.locator('#cover').waitFor({state:'hidden',timeout:40000});await p.waitForTimeout(2500)
 const id=(down?'down':'up')+k+(phone?'-phone':''),snap=n=>p.screenshot({path:dir+'/'+id+'-'+n+'.jpg',type:'jpeg',quality:85})
 await p.evaluate(()=>{window.gaps=[];let last=performance.now();const f=()=>{const n=performance.now();if(n-last>60)gaps.push([Math.round(n-last),!!everestSolo()?.crossing]);last=n;requestAnimationFrame(f)};f()})
 await snap('0');await p.evaluate(()=>{const t=setInterval(()=>{if(everestSolo().crossing){clearInterval(t);window.met=performance.now()}},5)});await p.locator('[data-action=auto]:visible').first().click()
 await p.waitForFunction(()=>window.met,null,{timeout:30000});
 // The last picture of the old section against the first one of the new.
 await p.evaluate(()=>{const f=()=>{const v=document.querySelector('#veil');if(v.hidden)return setTimeout(f,0);const cut=c=>{const o=document.createElement('canvas');o.width=640;o.height=360;o.getContext('2d').drawImage(c,0,0,640,360);return o},a=cut(v),b=cut(document.querySelector('#view')),q=c=>c.getContext('2d').getImageData(0,0,640,360).data,x=q(a),y=q(b);let n=0;for(let i=0;i<x.length;i+=4)n+=Math.abs(x[i]-y[i])+Math.abs(x[i+1]-y[i+1])+Math.abs(x[i+2]-y[i+2]);window.pair=[a.toDataURL('image/jpeg',.9),b.toDataURL('image/jpeg',.9),n/x.length*4/3]};const w=setInterval(()=>{if(!document.querySelector('#veil').hidden){clearInterval(w);f()}},1)});await p.waitForTimeout(350);await snap('1');await p.waitForFunction(()=>!everestSolo().crossing);await p.waitForTimeout(500);await snap('2');await p.waitForTimeout(1300);await snap('3');await p.waitForTimeout(6000);await snap('4')
 const pair=await p.evaluate(()=>window.pair);for(const i of [0,1])fs.writeFileSync(dir+'/'+id+'-cut'+i+'.jpg',Buffer.from(pair[i].split(',')[1],'base64'))
 const at=await p.evaluate(()=>({leg:everestSolo().run.view.leg,h:everestSolo().run.body.h,fade:document.querySelector('#fade').classList.contains('on'),gaps}));assert.equal(at.leg,down?k:k+1);assert.equal(at.fade,false)
 console.log(id,'height',Math.round(at.h),'change of the picture 0-255',pair[2].toFixed(1),'longest stand-still ms',Math.max(0,...at.gaps.map(g=>g[0])),JSON.stringify(at.gaps.slice(0,8)));await p.close()
}
// Two at a time; name one leg to measure the stand-still by itself.
const list=only.length?only:[0,1,2,3,4];await Promise.all([0,1].map(async()=>{while(list.length){const k=list.shift();await join(k).catch(e=>errors.push(k+' '+e.message))}}))
await browser.close();for(const e of errors)console.log('ERROR',e);assert.equal(errors.length,0)
