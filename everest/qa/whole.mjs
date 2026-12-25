// One uninterrupted expedition per side, from the first page to the challenge list.
// node qa/whole.mjs [S:std N:lean ...]
// Only the animation clock is sped up; every decision goes through the interface.
import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import * as C from '../src/campaign.js'
const url=pathToFileURL(process.cwd()+'/dist/index.html').href,errors=[]
const browser=await chromium.launch({channel:'chrome',args:['--use-angle=d3d11','--ignore-gpu-blocklist']})
async function run(side,plan){
 const p=await browser.newPage({viewport:{width:960,height:540}});p.setDefaultTimeout(8000)
 p.on('pageerror',e=>errors.push(side+' '+e.message));p.on('console',m=>m.type()==='error'&&errors.push(side+' '+m.text()))
 await p.addInitScript(()=>{const raf=requestAnimationFrame.bind(window),now=performance.now.bind(performance);let extra=0,seen=0;performance.now=()=>now()+extra;window.requestAnimationFrame=f=>raf(t=>{if(t!==seen){seen=t;extra+=document.body.dataset.screen==='climb'?130:0}f(t+extra)})})
 const go=x=>p.locator('[data-go="'+x+'"]:visible').first().click(),state=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('everest-v10')))
 const log=[],seen={},empty={};await p.goto(url);await go('prepare');await go('route:'+side);await go('preset:'+plan);await go('begin')
 for(const t0=Date.now();Date.now()-t0<240000;){
  await p.waitForTimeout(25)
  const u=await p.evaluate(()=>{const q=s=>document.querySelector(s);return {screen:document.body.dataset.screen,modal:!q('#cover').hidden,h:q('#panel h2')?.textContent,n:document.querySelectorAll('#panel [data-cb]').length,clip:!!q('#catcher'),fade:q('#fade').classList.contains('on'),task:q('#task').textContent,auto:!!q('#bottom .active'),v:[...document.querySelectorAll('#vitals small')].map(e=>parseFloat(e.textContent.replace(/[^\d.]/g,'')))}})
  if(u.fade)continue
  if(u.modal){
   if(!u.n)continue
   if(!u.clip&&u.h&&(!seen[u.h]||/失温/.test(u.h)&&log.at(-1)!==u.h+u.v)){seen[u.h]=1;log.push(/失温/.test(u.h)?u.h+u.v:u.h)}
   if(/被救援下山|登顶并安全返回|登山季结束|因病撤离/.test(u.h)){const t=(await p.locator('#panel .table').innerText()).replace(/\n+/g,' ');return console.log(side,plan,((Date.now()-t0)/1000|0)+'s',u.h,'|',t,'|',log.join(' > '))}
   await p.locator('#panel [data-cb="0"]').click({timeout:1500}).catch(()=>{});continue
  }
  if(await p.locator('#summit').isVisible()){await p.locator('#summit button').click({timeout:1500}).catch(()=>{});continue}
  if(u.screen==='climb'){
   const low=u.v[1]<34?'warm':u.v[0]<24?'stamina':'';// Opening the bag stops the walk, so an empty bag is not opened again and again.
   if(low&&!empty[low]){let used=false;await p.keyboard.press('KeyB');
    // An encounter may open at the same moment; that says nothing about the supplies.
    if(await p.locator('#panel h2').textContent({timeout:1500}).catch(()=>'')!=='随身物资'||!await p.locator('#cover').isVisible())continue
    for(const i of u.v[1]<34?[1,3]:[2,3]){const b=p.locator('[data-use="'+i+'"]');if(await b.isEnabled().catch(()=>false)){await b.click();used=true;break}}if(!used){empty[low]=true;log.push('no more '+low)}await p.locator('#panel [data-cb="0"]').click().catch(()=>{})}
   const k=/向左/.test(u.task)&&!/阵风/.test(u.task)?'KeyA':/向右/.test(u.task)?'KeyD':'';if(k){await p.keyboard.down(k);await p.waitForTimeout(40);await p.keyboard.up(k)}
   if(!u.auto){await p.keyboard.press('Space')}
   continue
  }
  const c=(await state())?.c;if(!c)continue
  // The same modest plan as the rules test: acclimatize, train, wait, move, summit.
  let deed='act:rest'
  if(c.camp===0){
   const r=C.rotations[side].map((r,i)=>[r,i]).reverse().find(([r])=>!C.rotationCheck(c,r)&&c.acc<r.cap-350&&c.day<13)
   if(r&&c.stam>r[0].stam+22)deed='rotate:'+r[1];else if(!C.gate(c).stop.length&&c.day>=c.sky.ropes-6&&c.stam>70)deed='next'
  }else if(c.camp<5){if(!C.gate(c).stop.length&&c.stam>42)deed='next';else if(C.daysLeft(c).gas<.8&&c.slot===2)deed='retreat'}
  else if(!C.summitReady(c).stop.length&&c.slot>0)deed='next';else if(C.daysLeft(c).food<.7&&c.slot===2)deed='retreat'
  if(!await p.locator('#side').isVisible())await go('affairs')
  if(deed==='next'){await go('next');await go(c.camp<5?'leave':'summit').catch(async e=>{log.push('blocked');await go('back')});await p.waitForTimeout(80)}
  else{await go('sheet:do');await go(deed);await p.waitForTimeout(60)}
 }
 console.log(side,plan,'TIMEOUT',log.join(' > '),JSON.stringify((await state())?.c?.log.slice(-3)));await p.screenshot({path:'.cache/v10/whole-'+side+'.png'});errors.push('timeout '+side)
}
const games=process.argv.slice(2);await Promise.all((games.length?games:['S:std','N:lean']).map(g=>run(...g.split(':'))).map(q=>q.catch(e=>errors.push(e.message.slice(0,600)))));await browser.close()
if(errors.length){console.log([...new Set(errors)].join('\n').slice(0,2000));process.exit(1)}
