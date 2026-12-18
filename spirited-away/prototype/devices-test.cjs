// Real-time browser smoke test. Use --webkit after installing Playwright's
// WebKit build to repeat the touch flow on a second engine.
const {chromium,webkit}=require('playwright')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const path=require('node:path')
const fs=require('node:fs')
const safari=process.argv.includes('--webkit')
const shots=process.argv.includes('--shots')
const folder=path.resolve(__dirname,'../.cache')
fs.mkdirSync(folder,{recursive:true})
;(async()=>{
 const b=await (safari?webkit:chromium).launch(safari?{}:{channel:'chrome',args:['--enable-unsafe-swiftshader']})
 try{
  const p=await b.newPage({isMobile:true,hasTouch:true,viewport:{width:390,height:844},deviceScaleFactor:2})
  p.setDefaultTimeout(16000)
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(-250))})
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
  const cdp=!safari&&await p.context().newCDPSession(p)
  const touch=async(type,...coords)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:coords.map(([x,y],id)=>({x,y,id}))})
  const tap=sel=>p.tap(sel)
  const snap=async id=>{
   if(!shots)return
   await p.waitForTimeout(450)
   await p.screenshot({path:path.join(folder,'v8-'+(safari?'webkit':'chrome')+'-'+id+'.jpg'),quality:95})
  }
  await p.goto(pathToFileURL(path.resolve(__dirname,'../output/千与千寻-3D漫游.html')).href)
  await p.waitForSelector('#waypoint')
  await snap('intro')
  for(const [width,height] of [[320,568],[667,375],[844,390],[390,844]]){
   await p.setViewportSize({width,height})
   await p.waitForFunction(w=>innerWidth===w,width)
   await p.waitForTimeout(180)
   const issues=await p.evaluate(()=>{
    const visible=['#place','#raceBtn','#journal','#collectionBtn','#audioBtn','#moreTools','#joystick','#mobileRun']
    const boxes=visible.map(id=>document.querySelector(id).getBoundingClientRect())
    return visible.filter((id,i)=>{
     const r=boxes[i]
     return r.x<0||r.y<0||!r.width||!r.height||r.right>innerWidth+.01||r.bottom>innerHeight+.01||
       boxes.some((b,j)=>j!==i&&b.right>r.left&&b.bottom>r.top&&r.right>b.left&&r.bottom>b.top)
    })
   })
   assert.deepEqual(issues,[],'overlapping or clipped controls at '+width+' '+issues.join(','))
   // Check the composited frame too. WebGL readPixels alone can return
   // correct colours while a rotated canvas has gone blank in the page.
   const image=await p.screenshot({clip:{x:Math.floor(width/2)-90,y:Math.floor(height/2)-52,width:180,height:104},scale:'css'})
   assert(image.length>3500,'missing scene after resize to '+width+'x'+height)
  }
  if(cdp){
   await touch('touchStart',[130,380],[240,380])
   await touch('touchMove',[80,392],[320,392])
   await touch('touchEnd')
   await touch('touchStart',[130,380],[270,380])
   await touch('touchMove',[175,375],[231,375])
   await touch('touchEnd')
   const {x,y,width,height}=await p.locator('#waypoint span').boundingBox()
   await touch('touchStart',[Math.round(x+width*.5),Math.round(y+height*.5)])
   await p.waitForSelector('#act')
   await touch('touchEnd')
   await tap('#act');await p.waitForSelector('dialog.event')
   await tap('[data-continue]')
   await p.waitForFunction(()=>document.getElementById('way').innerText.includes('追上'))
  }
  await tap('#moreTools')
  await tap('[data-quality=light]');await tap('[data-quality=high]');await tap('[data-quality=auto]')
  await tap('#shiftBtn');await p.waitForSelector('.nsBoard')
  await snap('shift')
  await tap('[data-turn="0"]');await tap('#close')
  await tap('#journal');await tap('#toShift')
  assert((await p.innerText('.nsStatus')).includes('第 2'))
  await tap('#close')
  await tap('#journal');await tap('#toRace')
  const button=id=>'[data-race="'+id+'"]'
  await p.waitForSelector(button('start'));await snap('lobby')
  await tap(button('course1'));await tap(button('start'))
  await p.waitForSelector('[data-phase=run]')
  if(cdp){
   await touch('touchStart',[150,440]);await touch('touchMove',[199,439]);await touch('touchEnd')
  }else await tap(button('right'))
  await tap(button('boost'))
  await p.waitForFunction(()=>document.getElementById('rBoost').textContent.length>2)
  await snap('run')
  await tap(button('pause'));await tap(button('exit'))
  await p.waitForSelector('#hud')
  await tap('#audioBtn');await tap('[data-song=rail]')
  assert.equal(await p.innerText('#trackNow'),'第六站')
  await tap('#close')
  await p.reload()
  await p.waitForSelector('#waypoint')
  if(cdp)assert((await p.innerText('#way')).includes('追上'))
  await tap('#moreTools');await tap('#shiftBtn')
  assert((await p.innerText('.nsStatus')).includes('第 2'))
  assert.deepEqual(errors,[])
  console.log((safari?'WebKit':'Chrome')+' mobile viewport, settings, night shift, race, music, reload and controls OK.')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
