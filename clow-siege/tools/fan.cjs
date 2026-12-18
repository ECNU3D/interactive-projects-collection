// Exercise the offline build with real touch input in isolated, disposable Chrome profiles.
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const {pathToFileURL}=require('node:url')
const root=path.resolve(__dirname,'..'),out=path.resolve(root,'../.cache/siege')
const {chromium}=require(require.resolve('playwright',{paths:[root,path.resolve(root,'../tiangong')]}))
const entry=path.resolve(process.argv[2]||path.join(root,'dist/星之封印·星灵觉醒.html'))

// Compare the actual numeral outline to its badge, independently of the SVG
// viewport and line height. Map both into the same rotated/scaled screen space.
async function checkManaBadges(page,tag){
 const errors=await page.locator('.hand .card .jewel').evaluateAll(badges=>badges.map(badge=>{
  const path=badge.querySelector('svg path')
  if(!path)return Infinity
  const b=badge.getBoundingClientRect(),ink=path.getBBox()
  if(!ink.width||!ink.height||!b.width||!b.height)return Infinity
  const center=new DOMPoint(ink.x+ink.width/2,ink.y+ink.height/2).matrixTransform(path.getScreenCTM())
  return Math.hypot(center.x-(b.left+b.width/2),center.y-(b.top+b.height/2))
 }))
 assert.equal(errors.length,4,tag+' mana badge count')
 errors.forEach((d,i)=>assert.ok(d<=.75,tag+' mana digit in slot '+i+' is '+d.toFixed(2)+'px off-center'))
}

// CDP may coalesce the last move into the next frame. Compare the rendered
// card to the requested point in viewport CSS pixels, even close to an edge.
async function checkDragCenter(page,[x,y],tag){
 await page.locator('#held').waitFor({state:'visible',timeout:2000})
 const [cx,cy]=await page.locator('#held').evaluate(async el=>{
  await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
  const r=el.getBoundingClientRect()
  return [r.left+r.width/2,r.top+r.height/2]
 })
 assert.ok(Math.hypot(cx-x,cy-y)<=1.5,tag+' held center '+[cx,cy]+' differs from pointer '+[x,y])
}
module.exports={checkManaBadges,checkDragCenter}

async function check(browser,width,height,mode){
 const tag='fan-'+width+'-'+mode
 const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:2,offline:true,isMobile:true,hasTouch:true})
 page.setDefaultTimeout(9000)
 const errors=[]
 page.on('pageerror',e=>errors.push(String(e)))
 const cdp=await page.context().newCDPSession(page)
 const shot=state=>page.screenshot({path:path.join(out,tag+'-'+state+'.jpg'),scale:'css',quality:95})
 const tap=a=>page.locator('[data-a="'+a+'"]').last().tap()
 const ids=()=>page.locator('.hand .card').evaluateAll(els=>els.map(e=>Number(e.dataset.id)))
 const box=async s=>{
  const r=await page.locator(s).boundingBox()
  assert.ok(r,s+' is missing on '+tag)
  return r
 }
 const touch=(type,xy)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:xy?[{
  id:1,x:xy[0],y:xy[1],radiusX:4,radiusY:4,force:.62
 }]:[]})
 let finger
 async function glide(to,n){
  const [x,y]=finger
  for(let j=1;j<=n;j++){
   const t=j/n
   await touch('touchMove',[x+(to[0]-x)*t,y+(to[1]-y)*t])
   await page.waitForTimeout(12)
  }
  finger=to
 }
 async function checkBounds(){
  const issues=await page.evaluate(()=>{
   const bottom=document.querySelector('#battle').getBoundingClientRect().bottom
   const errors=[]
   for(const el of document.querySelectorAll('.hand,#fan3d,#inspect,.hand .card')){
    const r=el.getBoundingClientRect()
    if(!r.width||!r.height)continue
    if(r.top<bottom-1||r.bottom>innerHeight+1||r.left< -1||r.right>innerWidth+1)
     errors.push({element:el.id||el.className,rect:r.toJSON(),battleBottom:bottom})
   }
   return errors
  })
  assert.deepEqual(issues,[],tag+' hand or effect text extends into the battlefield or offscreen')
 }
 try{
  await page.goto(pathToFileURL(entry).href)
  await page.evaluate(()=>document.fonts.ready)
  await tap('start');await tap('skipLesson');await tap('school-0');await tap('begin');await tap('fight-0')
  await page.waitForSelector('#fan3d[data-mode]',{state:'attached'})
  await page.waitForTimeout(950)
  const fan=page.locator('#fan3d')
  assert.equal(await fan.getAttribute('data-mode'),mode,tag+' renderer')
  if(mode==='webgl')assert.ok(await fan.isVisible(),tag+' missing 3D canvas')
  if(mode==='fallback'){
   assert.equal(await page.locator('.card.printOnly .print:visible').count(),4,tag+' lost fallback faces')
   assert.ok(await page.locator('.card .print img').evaluateAll(list=>list.every(i=>i.complete&&i.naturalWidth>0)))
  }
  const initial=[2,11,1,37],names=['翔','剑','风','火']
  assert.deepEqual(await ids(),initial,tag+' starting hand')
  await checkBounds()
  await checkManaBadges(page,tag+' resting')
  const angles=await page.locator('.hand .card').evaluateAll(cards=>
   cards.map(el=>parseFloat(getComputedStyle(el).getPropertyValue('--angle'))))
  assert.ok(angles[0]*angles[3]<0,tag+' expected outer cards to tilt in opposite directions: '+angles)
  await shot('rest')

  // Keep a single finger down while crossing the hand in both directions. Fixed targets
  // ensure the moving card faces never push the next touch target away from the finger.
  const centers=[]
  for(let i=0;i<4;i++){
   const r=await box('[data-a="hand-'+i+'"]')
   centers.push([r.x+r.width*.5,r.y+r.height*.5])
  }
  const baseline=centers.reduce((sum,p)=>sum+p[1],0)/4
  finger=[centers[0][0],baseline]
  await touch('touchStart',finger)
  const timer=await page.locator('#time').textContent()
  for(const [step,i] of [0,1,2,3,2,1].entries()){
   if(step)await glide([centers[i][0],baseline+[0,1.5,-1,2,-1.5,1][step]],6)
   await page.waitForFunction(index=>{
    const active=document.querySelectorAll('.hand .card.active')
    const lift=el=>parseFloat(getComputedStyle(el).getPropertyValue('--lift'))
    return active.length===1&&active[0].dataset.a==='hand-'+index&&lift(active[0])>.9
   },i,{timeout:3500})
   assert.equal(await page.locator('#held').isVisible(),false,tag+' swipe started a drag')
   const info=page.locator('#inspect')
   assert.ok(await info.isVisible(),tag+' effect panel hidden')
   const text=await info.innerText()
   assert.ok(text.includes(names[i])&&text.includes(['5','95','42','132'][i]),tag+' stale or missing spell description: '+text)
   assert.deepEqual(await ids(),initial,tag+' browsing cast a spell')
   await checkBounds()
   await checkManaBadges(page,tag+' lifted '+i)
   if(step===3||step===5)await shot('lift-'+i)
  }
  assert.equal(await page.locator('#time').textContent(),timer,tag+' reading should freeze combat')

  // Release the last inspected spell, not the original card under touchStart.
  const stage=await box('#battle')
  const upper=[finger[0]+9,stage.y+stage.height*.28]
  await glide(upper,12)
  await checkDragCenter(page,finger,tag+' upper lane')
  await glide([stage.x+stage.width-7,stage.y+stage.height-7],7)
  await checkDragCenter(page,finger,tag+' lower lane at right edge')
  assert.deepEqual(await ids(),initial,tag+' crossing lanes cast a spell before release')
  await glide(upper,7)
  await checkDragCenter(page,finger,tag+' back to upper lane')
  await page.waitForFunction(()=>document.querySelector('.hand .card.inFlight'))
  assert.equal(await page.locator('.hand .card.inFlight .jewel').evaluate(el=>getComputedStyle(el).opacity),'0')
  await shot('aim')
  await touch('touchEnd')
  await page.locator('#held').waitFor({state:'hidden'})
  await page.waitForTimeout(510)
  assert.deepEqual(await ids(),[2,13,1,37],tag+' cast the wrong slot or drew extra cards')
  await checkBounds()
  await checkManaBadges(page,tag+' replacement')
  await shot('refill')
  assert.deepEqual(errors,[],tag+' browser errors')
  console.log(tag,'fan, lift, bidirectional browsing, battlefield clearance and drag-to-cast passed')
 }catch(error){
  await shot('failure').catch(()=>{})
  if(errors.length)console.error(tag,errors)
  throw error
 }finally{await page.close()}
}

async function run(){
 fs.mkdirSync(out,{recursive:true})
 for(const mode of ['webgl','fallback']){
  const browser=await chromium.launch({
   headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',
   args:mode==='webgl'?['--use-gl=angle','--use-angle=swiftshader']:['--disable-webgl','--disable-webgl2']
  })
  try{
   const sizes=mode==='webgl'?[[667,375],[844,390],[915,412]]:[[844,390]]
   for(const [w,h] of sizes)await check(browser,w,h,mode)
  }finally{await browser.close()}
 }
}
if(require.main===module)run().catch(e=>{console.error(e);process.exitCode=1})
