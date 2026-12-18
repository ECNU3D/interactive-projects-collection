const path=require('node:path'),assert=require('node:assert/strict')
const {checkManaBadges,checkDragCenter}=require('./fan.cjs')
const {chromium}=require(require.resolve('playwright',{paths:[process.cwd(),path.resolve(__dirname,'../../tiangong')]}))
const root=path.resolve(__dirname,'..'),out=path.resolve(root,'../.cache/siege')
const entry=process.argv[2]||path.resolve(root,'dist/星之封印·星灵觉醒.html')
;(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'})
 try{
 const p=await browser.newPage({viewport:{width:844,height:390},deviceScaleFactor:2,isMobile:true,hasTouch:true,offline:true})
 const errors=[]
 p.on('pageerror',e=>{errors.push(String(e));console.log('Error',String(e))})
 p.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,200))})
 p.setDefaultTimeout(4200)
 const el=a=>p.locator('[data-a="'+a+'"]').last(),tap=async a=>el(a).tap(),hold=ms=>p.waitForTimeout(ms)
 async function shot(id){await hold(370);await p.screenshot({path:path.join(out,'L'+id+'.jpg'),quality:93,scale:'css'})}
 const cdp=await p.context().newCDPSession(p)
 const spell=i=>el('hand-'+i).getAttribute('data-id')
 const cooling=()=>p.locator('.summon.dim').count()
 // The playfield rotates clockwise in portrait. Input.dispatchTouchEvent takes viewport CSS pixels.
 async function fieldPoint(y){
  const r=await p.locator('#battle').boundingBox()
  return r.width>r.height?[r.x+r.width*.54,r.y+r.height*y]:[r.x+r.width*(1-y),r.y+r.height*.54]
 }
 async function drag(source,y,{capture,cancel=false}={}){
  const r=await el(source).boundingBox(),x0=r.x+r.width/2,y0=r.y+r.height/2
  const [x1,y1]=await fieldPoint(y)
  const touch=(type,t)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:t==null?[]:[{
   id:1,x:x0+(x1-x0)*t,y:y0+(y1-y0)*t,radiusX:4,radiusY:4,force:.6
  }]})
  await touch('touchStart',0)
  for(let i=1;i<=9;i++)await touch('touchMove',i/9)
  await checkDragCenter(p,[x1,y1],capture||source)
  if(capture)await shot(capture)
  await touch(cancel?'touchCancel':'touchEnd')
  await p.locator('#held').waitFor({state:'hidden'})
 }
 async function layout(id){
  const issues=await p.evaluate(()=>[...document.querySelectorAll('#game button:not(.song,.slot),.console .card .ct,.heading,.panel,.nav,.energy,.viewer')].filter(e=>e.offsetWidth>0).filter(e=>{
    let r=e.getBoundingClientRect();return r.x< -3||r.y< -3||r.right>innerWidth+3||r.bottom>innerHeight+3||(e.className==='ct'&&e.scrollHeight>e.parentNode.clientHeight+2)
  }).map(e=>e.className+' '+e.innerText.slice(0,22)))
  if(issues.length)console.log('layout',id,issues.slice(0,5))
 }
 await p.goto(require('url').pathToFileURL(entry).href);await p.evaluate(()=>document.fonts.ready)
 await shot('title');await tap('music');await shot('music')
 await tap('shelf-1');assert.equal(await p.locator('.song').count(),16)
 await tap('listen-stage6');await tap('pin')
 await tap('shelf-2');assert.equal(await p.locator('.song').count(),14)
 await tap('listen-B22');await tap('pin');await tap('audio');await tap('audio');await tap('close')
 await tap('models');await shot('hero');await tap('model-8');await tap('skin-1');await tap('pose-2');await shot('view');await layout('view')
 await tap('close');await tap('book');await tap('read-10');await tap('demo-10');await shot('spell');await tap('close')
 await tap('help');await tap('guide-2');await shot('manual');await tap('close')
 await tap('start');await shot('tutorial');await tap('skipLesson')
 await tap('school-1');await shot('choose');await tap('begin');await shot('map');await layout('map')
 await tap('guide-2');await tap('deploy-1')
 await tap('fight-0')
 await shot('battle');await layout('battle')
 await checkManaBadges(p,'touch landscape')
 await p.touchscreen.tap(...await fieldPoint(.75));await shot('shift')
 await tap('hand-0');await p.locator('#inspect').waitFor({state:'visible'});await shot('inspect')
 await p.touchscreen.tap(...await fieldPoint(.3))
 assert.equal(await spell(0),'6','tap to inspect, followed by a lane tap, must not cast')
 await drag('hand-0',-.055)
 assert.equal(await spell(0),'6','dropping outside both lanes returns the card')
 await drag('hand-0',.3,{cancel:true})
 assert.equal(await spell(0),'6','interrupted touch returns the card')
 await tap('order-0');await p.touchscreen.tap(...await fieldPoint(.75))
 assert.equal(await cooling(),0,'tapping an order should only change the formation')
 await drag('aid',.75,{capture:'aidDrag'})
 assert.equal(await cooling(),1,'dropping the selected aid on the lower lane must start cooldown')
 await drag('aid',.3)
 assert.equal(await cooling(),1,'releasing again during cooldown should keep the aid unavailable')
 await drag('hand-0',.3,{capture:'drag'})
 assert.equal(await spell(0),'36','a touch drag should cast rain and draw exactly one replacement')
 await drag('hand-1',.3)
 await shot('combo')
 assert.equal(await spell(1),'4','a second consecutive drag should cast thunder')
 await tap('friend');await shot('friend')
 await tap('pause');await shot('pause');await tap('music');await tap('shelf-2');await tap('listen-B01');await tap('close');await tap('close')
 for(let [width,height] of [[667,375],[896,414],[915,412],[812,375],[960,360],[390,844],[1024,768]]){
  await p.setViewportSize({width,height});await hold(160)
  await layout(width);await shot(width)
  if(width===390){
   await checkManaBadges(p,'touch rotated')
   await p.locator('.summon:not(.dim)').waitFor({timeout:18000})
   await drag('order-2',.3,{capture:'rotatedAid'})
   assert.equal(await cooling(),1,'dragging a formation directly should deploy it')
   assert.equal(await p.locator('.order.on').textContent(),'控场')
   await drag('hand-3',.75,{capture:'rotatedDrag'})
   assert.equal(await spell(3),'22','touch drag on the rotated field should cast and replace star arrow')
  }
 }
 await p.setViewportSize({width:844,height:390});await hold(300)
 await tap('pause');await tap('home');await p.reload();await tap('resume')
 await p.waitForSelector('#battle');assert.equal(await p.locator('.order.on').textContent(),'控场')
 assert.deepEqual(errors,[]);console.log('Touch preview, cancellation, card and aid drags, soundtrack, guide, portrait rotation and session passed')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
