// Deterministic race mechanics, then real keyboard/touch input on the offline build.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs')
const {pathToFileURL}=require('node:url')
const {chromium}=require('playwright')
const shots=process.argv.includes('--shots')
const cache=path.resolve(__dirname,'../.cache')
fs.mkdirSync(cache,{recursive:true})

async function rules(){
 const {course,voyage,order,replay,pilot,result,ledger}=await import('./src/regattaRules.js')
 const day=Date.UTC(2026,11,15,16,0,0)
 assert.equal(course(3,day).id,'day-2026-12-16')
 assert.notEqual(course(3,day-1).id,course(3,day).id)
 const book=ledger()
 for(let index=0;index<4;index++){
  const t=course(index,day)
  assert.deepEqual(t,course(index,day))
  for(const [i,r] of t.rows.entries()){
   assert(['gold','blue'].includes(r.cells[r.lane]))
   if(i)assert(Math.abs(t.rows[i-1].lane-r.lane)<=1)
  }
  for(let boat=0;boat<3;boat++){
   const v=voyage(t,boat)
   while(!v.done){
    const row=t.rows[v.row]
    if(row&&row.at-v.distance<10&&row.lane!==v.lane)v.input(Math.sign(row.lane-v.lane))
    if(v.energy>=2&&!v.boost)v.input(0)
    v.tick()
   }
   assert.equal(v.best,t.count)
   const entry=result(v),r=replay(t,entry)
   while(!r.v.done)r.step()
   assert.deepEqual(result(r.v),entry)
   assert(order(entry,pilot(t))<0)
   book.add(t,entry);book.add(t,pilot(t))
  }
  assert.equal(book.list(t).length,5)
 }
 assert.equal(book.stored,false)
 const t=course(0)
 t.rows.forEach(r=>r.cells[1]='rock')
 const bamboo=voyage(t,0),crane=voyage(t,2)
 while(!bamboo.done)bamboo.tick()
 assert.equal(bamboo.blocks,4)
 assert(crane.input(0));assert(!crane.input(0))
 while(!crane.done)crane.tick()
 assert.equal(crane.blocks,0);assert.equal(crane.hits,t.count)
 console.log('Four courses, three boats, input replay, fuel, guards, ranking, UTC+8 rollover and storage fallback passed.')
}
async function play(browser,mobile){
 const viewport=mobile?{width:390,height:844}:{width:1280,height:720}
 const p=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile})
 const errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.error(e)})
 p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(-300))})
 await p.addInitScript(()=>{
  window.requestAnimationFrame=cb=>{window.frame8=cb}
  window.advance=(n,render)=>{
   for(let i=0;i<n;i++){
    window.skipDraw=!render||i!==n-1
    frame8(window.time8=(window.time8||performance.now())+125)
   }
   window.skipDraw=false
  }
  for(const ctx of [WebGLRenderingContext,WebGL2RenderingContext]){
   for(const name of ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced','clear']){
    const f=ctx.prototype[name]
    ctx.prototype[name]=function(...a){if(!window.skipDraw)return f.apply(this,a)}
   }
  }
 })
 const step=(n=1,draw=false)=>p.evaluate(([n,d])=>advance(n,d),[n,draw])
 async function snap(tag){
  if(!shots)return
  await p.waitForTimeout(80)
  await step(1,true);await p.waitForTimeout(160)
  await p.screenshot({path:path.join(cache,'v8-'+(mobile?'touch':'desk')+'-'+tag+'.jpg'),quality:94})
 }
 const click=async name=>{
  const sel=name.startsWith('#')||name.startsWith('[')?name:'[data-race="'+name+'"]'
  const b=await p.locator(sel).boundingBox()
  assert(b&&b.width&&b.height,'control visible '+sel)
  if(mobile)await p.touchscreen.tap(b.x+b.width/2,b.y+b.height/2)
  else await p.mouse.click(b.x+b.width/2,b.y+b.height/2)
 }
 const phase=async value=>assert.equal(await p.getAttribute('#regatta','data-phase'),value)
 const raceState=()=>p.evaluate(()=>localStorage.getItem('kohaku.regatta.8'))
 await p.goto(pathToFileURL(path.resolve(__dirname,'../output/千与千寻-3D漫游.html')).href)
 await step();await snap('story')
 const pose=await p.locator('#waypoint').innerText()
 const save=()=>p.evaluate(()=>localStorage.getItem('kohaku.journey.4'))
 const before=await save()
 await click('#moreTools')
 await click('[data-quality="light"]');await click('[data-quality="high"]');await click('[data-quality="auto"]')
 await snap('settings')
 await click('#moreTools');await step(1,true)
 if(mobile)await click('#raceBtn')
 else await p.keyboard.press('l')
 await phase('lobby');await step(1,true)
 await snap('dock')
 await click('rules');await phase('rules');await snap('rules')
 await p.keyboard.press('Escape')
 if(mobile){
  await p.setViewportSize({width:320,height:568})
  await snap('small')
  await p.setViewportSize({width:844,height:390})
  await snap('wide')
  await p.setViewportSize(viewport)
  await click('course1')
 }else{
  await click('course2');await snap('dawn')
  await click('course0')
 }
 await click('duel');await click('boat1');await click('start')
 await step(26,true);await phase('run')
 await step(20);await snap('race')
 const fuel=await p.locator('#rFuel i.full').count()
 if(mobile){
  await click('left');await click('boost')
 }else{await p.keyboard.press('a');await p.keyboard.press('Space')}
 assert.equal(await p.locator('#rFuel i.full').count(),fuel-2)
 await step(9);await snap('boost')
 await click('pause');await phase('pause')
 await step(25);await snap('pause')
 await click('resume');await step(18);await phase('run')
 await step(65);await snap('mid')
 if(mobile){
  await p.setViewportSize({width:844,height:390})
  await snap('landscape')
 }
 await step(480);await phase('finish');await snap('pass')
 await click('next');await step(27);await phase('run')
 await click('right');await step(15);await snap('duel')
 await step(480);await phase('finish');await snap('finish')
 await click('lobby');await click('board');await phase('board')
 assert.equal(await p.locator('#regatta tbody tr').count(),2)
 await snap('board')
 const score=await p.locator('#regatta tbody tr:first-child td:nth-child(5)').innerText()
 await click('watch0');await step(10);await click('rate');await step(22)
 await click('pause');await click('resume');await step(350)
 await phase('finish')
 assert.equal(await p.innerText('#regatta .rTotal strong'),score)
 await click('board');assert.equal(await p.locator('#regatta tbody tr').count(),2)
 await p.keyboard.press('Escape')
 await click('solo');await click('start');await step(29)
 assert((await p.innerText('#rDelta')).includes('最佳航迹'))
 await p.keyboard.press('Escape');await click('exit');await step(1,true)
 assert.equal(await save(),before);assert.equal(await p.locator('#waypoint').innerText(),pose)
 await click('#raceBtn');await click('course3');await click('start');await step(27,true)
 await p.evaluate(()=>dispatchEvent(new Event('blur')))
 await phase('pause');await click('exit');await step(1,true)
 const entries=JSON.parse(await raceState())
 assert.equal(entries[mobile?'course1':'course0'].length,2)
 await p.reload();await click('#raceBtn')
 if(mobile)await click('course1')
 await click('board')
 assert.equal(await p.locator('#regatta tbody tr').count(),2)
 assert.deepEqual(errors,[])
 console.log(mobile?'Touch portrait / landscape':'Desktop', 'offline board, duel, pause, resume, ghost, exit and reload passed')
 await p.close()
}
;(async()=>{
 await rules()
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 try{await play(b,false);await play(b,true)}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
