// Replay specific reports in a fresh browser against the shipped HTML.
// Fixtures start at the affected checkpoint. The continuous run is in route.cjs.
const {chromium}=require('playwright')
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {pathToFileURL}=require('node:url')
process.chdir(path.resolve(__dirname,'..'))
const url=pathToFileURL(path.resolve('output/千与千寻-3D漫游.html')).href
const shots=process.argv.includes('--shots')
fs.mkdirSync('.cache',{recursive:true})
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 const p=await browser.newPage({viewport:{width:1100,height:660}}),errors=[]
 p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(-280))})
 p.setDefaultTimeout(6000)
 await p.addInitScript(()=>{
  // Keep the real keyboard, audio, timing and collision code. Only submit
  // intermediate WebGL draws when the image will be inspected.
  window.requestAnimationFrame=fn=>window.nextFrame=fn
  window.simulate=(n,render=true)=>{
   for(let i=0;i<n;i++){
    window.discard=!render||i!==n-1
    window.ms=(window.ms||performance.now())+95
    nextFrame(ms)
   }
   window.discard=false
  }
  for(const c of [WebGLRenderingContext,WebGL2RenderingContext]){
   for(const k of ['drawArrays','drawElements','drawElementsInstanced','drawArraysInstanced','clear']){
    const draw=c.prototype[k]
    c.prototype[k]=function(...args){if(!window.discard)return draw.apply(this,args)}
   }
  }
 })
 const frames=(n=1)=>p.evaluate(n=>simulate(n),n)
 const hit=async k=>{await p.keyboard.press(k);await frames()}
 const click=sel=>p.locator(sel).evaluate(el=>el.click())
 const action=()=>p.locator('#act').evaluate(el=>el.hidden?'':el.dataset.action)
 const checkpoint=async (id,pos,extras={})=>{
  await p.evaluate(v=>localStorage.setItem('kohaku.journey.4',v),JSON.stringify({id,pos,bag:[],notes:[],pens:[],...extras}))
  await p.reload();await frames()
 }
 const shot=async name=>{
  if(!shots)return
  await p.evaluate(()=>Promise.all(Array.from(document.querySelectorAll('dialog img')).map(i=>i.decode())))
  await p.waitForTimeout(165)
  await p.screenshot({path:'.cache/live6-'+name+'.jpg',quality:93})
 }
 const walk=async (key,count,fast=false)=>{
  if(fast)await p.keyboard.down('Shift')
  await p.keyboard.down(key);await frames(count);await p.keyboard.up(key)
  if(fast)await p.keyboard.up('Shift')
 }
 const fits=async sel=>{
  const inside=await p.locator(sel).evaluate(e=>{
   const box=e.getBoundingClientRect(),bottom=e.closest('dialog').getBoundingClientRect().bottom
   return box.width>0&&box.top>=document.querySelector('header').getBoundingClientRect().bottom-.5&&box.bottom<=bottom+.5
  })
  assert(inside,'hidden control or reply '+sel)
 }
 const follow=async label=>{
  // Reorient at each new landmark, as the on-screen instruction suggests.
  const result=await p.evaluate(label=>{
   const key=(code,type)=>dispatchEvent(new KeyboardEvent(type,{code,bubbles:true,cancelable:true}))
   const tag=document.querySelector('#waypoint span'),action=document.querySelector('#act')
   const turns=[]
   let seen=''
   for(let i=0;i<65;i++){
    if(!action.hidden&&action.dataset.action===label)break
    const marker=tag.textContent.replace(/[‹›]/g,'').split('·')[0].trim()
    if(marker!==seen){
     key('KeyQ','keydown');key('KeyQ','keyup')
     turns.push(marker);seen=marker
    }
    key('KeyW','keydown');simulate(1,false);key('KeyW','keyup')
   }
   simulate(1)
   return turns
  },label)
  console.log(label,result)
  assert.equal(await action(),label)
 }
 try{
  await p.goto(url);await frames()
  assert(await p.locator('#bar').isVisible())
  await shot('start')
  await checkpoint('stall');await hit('q');await walk('w',39,true)
  assert.equal(await action(),'看看花束')
  await shot('market')
  await checkpoint('ask');await hit('q');await walk('w',8,true)
  assert(await p.locator('#waypoint').isHidden())
  await shot('office');await hit('e')
  assert.equal(await p.locator('[data-say=ask2]').count(),0)
  await fits('[data-answer="2"]');await shot('ask');await hit('2')
  assert(await p.locator('[data-say=ask2]').isVisible())
  await hit('e');await hit('e');await fits('#letter');await shot('name')
  assert(!await p.locator('dialog').innerText().then(t=>t.includes('荻野千寻')))
  await click('#letter');await fits('.reply')
  for(const k of '4321')await hit(k)
  await fits('[data-continue]');await shot('signed')
  await checkpoint('invite',['bridge',1.8,-7.68,-.52]);await hit('q');await frames(17);await shot('invite')
  await checkpoint('token');await hit('q');await walk('w',1,true)
  assert.equal(await action(),'接过药浴牌')
  assert(await p.locator('#waypoint').isHidden());await shot('token')
  await checkpoint('banquet',['hall',1.04,-3.63,0]);await hit('q');await walk('w',7,true)
  assert.equal(await action(),'拒绝金子');await shot('banquet')
  await checkpoint('paper',['hall',-1.38,-2.492,0],{activity:{id:'paper',payload:{step:2,assisted:false}}})
  await hit('q');await walk('a',2);await shot('fan')
  await checkpoint('heal');await hit('q');await walk('w',6);await hit('e')
  assert.equal(await p.locator('[data-say=heal2]').count(),0);await shot('heal')
  await hit('1');await fits('[data-say=heal2]');await hit('e')
  await frames(2);await shot('detour')
  await follow('接过旧车票');await hit('e');await hit('e')
  await follow('乘电梯上楼')
  await checkpoint('board');await hit('e')
  await fits('[data-answer="2"]');await shot('ticket')
  await checkpoint('train',null,{album:{shots:['house','egrets','station']}})
  await hit('c');await click('[data-watch=album]');await fits('#albumTitle');await shot('album')
  await click('#close');await frames();await hit('Space');await fits('#albumTitle')
  await checkpoint('weave',['marsh',2.37,-8.12,0]);await hit('e')
  for(let i=0;i<6;i++){
   const side=i%2?2:0
   assert.equal(await p.locator('[data-yarn="'+side+'"]').innerText(),await p.locator('.nextThread').innerText())
   await click('[data-yarn="'+side+'"]')
   if(i===2)await shot('weave')
  }
  await hit('e');await follow('系好发绳');await hit('e');await hit('e')
  await follow('和白龙出发');await shot('sky')
  await checkpoint('fly');await hit('o');await hit('o');await frames(2)
  assert(!(await p.locator('body').innerText()).includes('琥珀川'));await shot('fly')
  await checkpoint('trial',['pen',0,3.5,0],{pens:[0,1,2]})
  await hit('e');await hit('1');await fits('.reply');await shot('wrong')
  for(const [width,height] of [[844,390],[390,844],[768,620]]){
   await p.setViewportSize({width,height});await p.waitForTimeout(85);await hit('2')
   await fits('.reply')
   assert(await p.locator('dialog').evaluate(el=>el.scrollWidth<=el.clientWidth+1))
  }
  await p.setViewportSize({width:1100,height:660})
  await checkpoint('return');await hit('q');await walk('w',26,true)
  await walk('s',3)
  assert(await p.locator('#toast').isHidden())
  await walk('s',2);await frames()
  assert.match(await p.locator('#toast').innerText(),/别往回走/)
  await shot('back')
  assert.deepEqual(errors,[])
  console.log('Replay passed: desktop controls, all 8 chapters, delayed replies, two-way detour, album shortcut, braid, short window, reverse travel.')
 }catch(e){
  console.error(e,errors,await p.locator('body').innerText().catch(()=>''))
  await p.screenshot({path:'.cache/replay6-failed.jpg'}).catch(()=>{})
  process.exitCode=1
 }finally{await browser.close()}
})()