// Whole-route acceptance test. Builds an isolated debug bundle. Production
// data and code remain untouched. Run node prototype/route.cjs from spirited-away.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url')
process.chdir(path.resolve(__dirname,'..'))
const {chromium}=require('playwright'),esbuild=require('esbuild')
fs.mkdirSync('.cache',{recursive:true})
const shots=process.argv.includes('--shots')
const perfect=process.argv.includes('--perfect')
const src=path.resolve('prototype/src'),read=p=>fs.readFileSync(p,'utf8')
let main=read(src+'/main.js'),css=read('prototype/style.css')
// Probe exposes read-only getters into main.js. Drive time through the real
// frame callback and send keyboard events through main.js. Skip GPU draws
// between scenes, but always execute actor updates, free(), travel(), story,
// puzzles, and the complete ride / flight simulation.
const probe=[
 "import {checkPoses} from '../pose-test.mjs'",
 "window.testPoses=checkPoses",
 "import {beats as QAsteps,keepsakes as QAmemos} from './chapters.js'",
 "const qaRender=painter.render.bind(painter)",
 "painter.render=(...args)=>{if(window.r4draw)qaRender(...args)}",
 "window.r4={steps:QAsteps,memos:QAmemos,free,read:()=>({id:story.id,area,mode,yaw,tilt,distance,timer:story.timer,x:feet.x,y:feet.y,z:feet.z,elapsed,boatTime,railTime,boatLength,railLength,score:world.score,direction:world.direction,done:world.done,action:$('act').hidden?'':$('act').dataset.action,desc:$('way').textContent,modal:popup.open,uniform:story.uniform,stored:JSON.parse(localStorage.getItem('kohaku.journey.4'))})}"
].join('\n')
const data=n=>'data:image/jpeg;base64,'+fs.readFileSync('prototype/assets/chihiro'+String(n).padStart(3,'0')+'.jpg').toString('base64')
esbuild.buildSync({define:{GARDEN_STILLS:JSON.stringify({23:data(23),50:data(50)}),SUNSET_JPEG:JSON.stringify(data(43))},stdin:{contents:main+'\n'+probe,resolveDir:src},format:'iife',outfile:'.cache/r5debug.js',bundle:true,charset:'utf8'})
fs.writeFileSync('.cache/r5run.html',read('prototype/index.html').replace(/<link rel="stylesheet" href="([\w-]+\.css)">/g,(_,name)=>'<style>'+read('prototype/'+name)+'</style>') .replace('<script src="game.js">','<script>window.__assetRoot="../prototype/";window.__stills=Object.fromEntries(Array.from({length:51},(_,j)=>[j,"../prototype/assets/chihiro"+String(j).padStart(3,"0")+".jpg"]))</script><script src="r5debug.js">'))

function install(){
 const perfect=window.perfect
 const q=s=>document.querySelector(s),all=s=>Array.from(document.querySelectorAll(s))
 const check=(v,msg)=>{if(!v)throw Error(msg)}
 const D=window.r4,R=D.read
 let clock=performance.now(),frames=0,meters=0
 function step(dt=0,draw=false){
  window.r4draw=draw;clock+=dt*1000;window.r4frame(clock);frames++
  window.r4draw=false
 }
 const send=(code,type)=>window.dispatchEvent(new KeyboardEvent(type,{code,bubbles:true,cancelable:true}))
 function tap(code='KeyE'){send(code,'keydown');send(code,'keyup')}
 function hold(list,dt){
  list.forEach(c=>send(c,'keydown'));step(dt);list.forEach(c=>send(c,'keyup'))
 }
 function click(selector){
  const el=typeof selector==='string'?q(selector):selector
  check(el&&!el.disabled&&el.getClientRects().length,'missing or disabled control '+selector)
  el.click()
 }
 function report(){return {...R(),frames,meters}}
 function wait(sec){
  step()
  for(let t=0;t<sec;t+=.125)step(Math.min(.125,sec-t))
 }
 function walk(tx,tz,radius){
  step()
  const s=R(),h=.25,rot=Math.round(s.yaw/Math.PI)%2?-1:1
  check(!s.modal,'walking while dialog open')
  check(Math.abs(Math.sin(s.yaw))<.0001,'unexpected camera yaw '+s.yaw)
  check(D.free(s.x,s.z),'blocked spawn in '+s.id+' at '+s.x+', '+s.z)
  const directions=[[0,-1,'KeyW'],[1,0,'KeyD'],[0,1,'KeyS'],[-1,0,'KeyA']]
  const queue=[{i:0,j:0,d:0,parent:null}],seen=new Set(['0,0'])
  let goal,best=Infinity
  const tolerance=radius??.93
  for(let cursor=0;cursor<queue.length;cursor++){
   const p=queue[cursor],x=s.x+p.i*h,z=s.z+p.j*h
   const dist=Math.hypot(x-tx,z-tz)
   if(dist<tolerance){goal=p;break}
   if(dist<best){best=dist;goal=p}
   for(const [a,b,key] of directions){
    const i=p.i+a*rot,j=p.j+b*rot,id=i+','+j
    if(seen.has(id))continue
    // The production runner subdivides .25m into three .0833m moves.
    let open=true
    for(let n=1;n<=3;n++)if(!D.free(x+rot*a*h*n/3,z+rot*b*h*n/3))open=false
    if(open){seen.add(id);queue.push({i,j,d:p.d+1,key,parent:p})}
   }
  }
  const route=[]
  for(let p=goal;p.parent;p=p.parent)route.push(p)
  for(const p of route.reverse()){
   hold([p.key,'ShiftLeft'],h/5.25)
   const at=R()
   meters+=h
   check(Math.hypot(at.x-(s.x+p.i*h),at.z-(s.z+p.j*h))<.005,'movement differs from planned path at '+s.id+' '+JSON.stringify([at.x,at.z,s.x+p.i*h,s.z+p.j*h]))
   check(D.free(at.x,at.z),'entered obstacle at '+s.id)
   if(at.id!==s.id)break
  }
  step()
  return report()
 }
 function flight(){
  step()
  let last=0,visited=[],lamp=false,plume=false,ring=false
  const labels=[['向左','KeyA'],['向右','KeyD'],['上升','KeyW'],['下降','KeyS']]
  // Deliberately miss both lanterns by flying above them, then choose the
  // right-hand route on the first reach. Follow only the public HUD after it.
  for(let i=0;i<500&&!R().done;i++){
   const d=R().direction,keys=['ShiftLeft']
   check(labels.some(([text])=>d.includes(text))||d.includes('保持航向'),'no steering hint: '+d)
   lamp ||= d.includes('选河灯')
   plume ||= d.includes('追风羽')
   ring ||= d.includes('穿光环')
   if(i<25)keys.push('KeyW')
   else if(i<32)keys.push('KeyD','KeyS')
   else for(const [label,k] of labels)if(d.includes(label))keys.push(k)
   hold(keys,.1)
   const s=R()
   if(i===24)check(s.score===0&&s.direction.includes('选河灯'),'miss did not retry at the fork')
   if(s.score!==last){
    check(s.score===last+1&&lamp&&plume&&ring,'skipped a memory or a stage')
    last=s.score
    visited.push({score:last,x:s.x,y:s.y,seconds:(i+1)/10})
    lamp=plume=ring=false
   }
  }
  check(R().done&&last===3,'flight could not finish '+R().direction)
  return visited
 }

 async function solve(game){
  const expected={ask:1,heal:0,release:2,stop:2,river:1,trial:3}
  const later={ask:['ask2'],name:['contract','contract2'],heal:['heal','heal2'],release:['release']}[game]||[]
  const shown=k=>!!q('[data-say="'+k+'"]')
  check(!later.some(shown),'response revealed before '+game)
  if(game in expected){
   const n=expected[game]
   click('[data-answer="'+(n===0?1:0)+'"]')
   check(q('.reply').textContent&&!q('[data-continue]'),'incorrect answer accepted')
   check(!later.some(shown),'response revealed on wrong choice '+game)
   check(q('.reply').getBoundingClientRect().bottom<=q('dialog').getBoundingClientRect().bottom+1,'feedback hidden for '+game)
   tap('Digit'+(n+1))
  }else if(game==='name'){
   check(!q('dialog').innerText.includes('荻野千寻'),'contract shows the answer')
   click('#letter');check(q('.reply').textContent.includes('荻野千寻'),'missing card')
   click('#undo')
   for(const ch of '荻野千寻')click(all('.tiles button').find(el=>el.textContent===ch))
  }else if(game==='sugar'){
   const trays=all('.trays>div').map(el=>el.querySelectorAll('i').length)
   check(trays.join()==='2,1,3','wrong soot count')
   for(const [i,k] of trays.entries())for(let j=0;j<k;j++)click('[data-add="'+i+'"]')
  }else if(game==='pipes'){
   click('#pipeHint');click('#pipeReset')
   // W-S, S-E, W-S / N-E, W-N, N-S / unused, unused, N-E.
   for(const [i,n] of [1,3,3,3,3,1,0,0,3].entries())for(let j=0;j<n;j++)click('[data-pipe="'+i+'"]')
  }else if(game==='pull'){
   if(!perfect)click('#slow')
   // Observe the real moving marker. No forged animation or score.
   const until=performance.now()+13000
   for(let n=0;n<3;n++){
    let away=n===0
    while(true){
     const f=q('.taut b').getBoundingClientRect(),bar=q('.taut').getBoundingClientRect()
     const u=(f.left+f.width/2-bar.left)/bar.width
     if(u<.26||u>.74)away=true
     if(away&&u>.4&&u<.60){tap();break}
     check(performance.now()<until,'rope gauge stopped at '+u)
     await new Promise(r=>setTimeout(r,28))
    }
   }
  }else if(game==='weave'){
   if(!perfect)click('#weaveReset')
   for(let i=0;i<6;i++){
    const color=q('.nextThread').textContent
    check(q('[data-yarn="'+(i%2?2:0)+'"]').textContent===color,'weave order disagrees with dialogue')
    click(all('[data-yarn]').find(el=>!el.disabled&&el.textContent===color))
   }
  }else throw Error('unhandled puzzle '+game)
  check(q('.solved')&&q('[data-continue]'),'puzzle incomplete '+game)
  check(later.every(shown),'response missing after '+game)
  return q('.solved').textContent
 }
async function testTrail(id){
 const point=(el,u,v)=>{
  const rect=el.getBoundingClientRect()
  el.dispatchEvent(new MouseEvent('click',{clientX:rect.left+rect.width*u,clientY:rect.top+rect.height*v,detail:1,bubbles:true}))
 }
 if(id==='stall'){
  for(const [k,x,z,u,v] of [[0,-3.2,39.35,.56,.33],[1,3.2,31.5,.222,.67],[2,-3.2,26.65,.791,.666]]){
   const at=walk(x,z,.69)
   check(at.action&&at.action.includes('看看'),'cannot inspect '+k+' '+at.action)
   tap()
   const el=q('.trailFrame')
   check(el,'missing observation surface '+k)
   await el.querySelector('img').decode()
   point(el,.45,.55)
   check(!el.disabled,'wrong detail accepted')
   click('[data-glimpse]')
   check(!el.querySelector('b').hidden,'hint did not identify the detail')
   if(!k){
    for(const key of [39,39,39,38,38,38,38,38,38,38])el.dispatchEvent(new KeyboardEvent('keydown',{code:key===39?'ArrowRight':'ArrowUp'}))
    el.click()
   }else point(el,u,v)
   check(el.disabled,'detail did not register '+k)
   tap();step()
   check(!R().modal&&R().id==='stall','should continue searching')
  }
  walk(3.12,22.6,.49);tap()
  const pair=(token,seat)=>{click('[data-token="'+token+'"]');click('[data-seat="'+seat+'"]')}
  if(perfect){pair(1,0);pair(0,1);pair(2,2);tap()}
  else {
   pair(2,0);pair(0,1);pair(1,2);click('[data-recall]')
   check(q('[data-recall]'),'incorrect arrangement accepted')
   pair(1,0);tap()
  }
  check(q('.storyStill')&&q('[data-continue]'),'original story missing after solving memory')
  await q('.storyStill').decode()
  tap();step()
  check(R().id==='warn','stall did not advance')
  return perfect?'first-try seating chart':'3 detail hunts, reticle, hint, memory mismatch, swapping, original story'
 }
 if(id==='sneak'){
  // First rush directly through a moving guest. The crossing must reject it.
  step()
  if(!perfect){
   for(let k=0;k<10;k++)hold(['KeyW','ShiftLeft'],.1)
   check(R().z>-1&&R().id==='sneak','straight rush was not intercepted')
  }
  const path=[]
  for(let k=0;k<320&&R().id==='sneak';k++){
   const s=R(),msg=q('#sub').textContent
   const stop=msg.includes('圈外')||msg.includes('折返')
   const count=Number(s.desc.match(/(\d)\s*\/\s*3/)?.[1])
   if(path.at(-1)!==count&&Number.isFinite(count))path.push(count)
   // Wait about 2m before the next lane. Take the centre only on green.
   if(stop&&s.z-[-4.2,-10.23,-16.1][count]<2.35)step(.1)
   else hold(['KeyW','ShiftLeft'],.1)
  }
  check(R().id==='stairs','bridge challenge not completed')
  check(path.join(',')==='0,1,2','missing traffic checkpoints '+path)
  return perfect?'three clearings without a collision':'first collision, timed waits, three clearings, no escort'
 }
}

async function testRiver(){
 tap()
 const aim=()=>q('#riverAim')
 check(aim(),'wash close-up did not open')
 const press=code=>{
  aim()?.dispatchEvent(new KeyboardEvent('keydown',{key:code==='Space'?' ':code,code,bubbles:true}))
  aim()?.dispatchEvent(new KeyboardEvent('keyup',{key:code==='Space'?' ':code,code,bubbles:true}))
 }
 check(q('.riverMeter progress').value===0,'unexpected initial cleanliness')
 // The first shot is in empty water, then the on-screen guide helps aim.
 for(let i=0;i<28;i++)press('ArrowRight')
 press('Space')
 check(q('.riverMeter progress').value===0,'wrong aim accepted')
 const scrub=()=>{
  const p=q('.riverMeter progress').value
  click('#riverGuide')
  for(let j=0;j<3;j++)press('Space')
  check(q('.riverMeter progress').value>p,'mud did not wash away')
 }
 scrub()
 const partial=q('.riverMeter progress').value
 click('#close');step();tap()
 check(q('.riverMeter progress').value===partial,'washing progress lost')
 scrub()
 for(const k of [0,2]){
  click('[data-angle="'+k+'"]')
  check(q('[data-angle="'+k+'"]').getAttribute('aria-pressed')==='true','view did not change')
  scrub();scrub()
 }
 check(q('.riverMeter progress').value===100,'unclean bath')
 for(let i=0;i<28;i++)press('ArrowLeft')
 press('Space')
 check(aim(),'wrong object counted as grip')
 click('#riverGuide');press('Space')
 check(q('.storyStill')&&q('[data-continue]'),'original handlebar story missing')
 await q('.storyStill').decode()
 return 'six clay patches, three angles, resume progress and handlebar hit test'
}

 window.agent={testTrail,testRiver,walk,step,flight,report,wait,tap,solve,hold}
}

;(async()=>{
 console.time('full route')
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
 const results=[],errors=[]
 const page=await browser.newPage({viewport:{width:1000,height:610}})
 page.on('pageerror',e=>{errors.push(e.stack);console.error(e.stack)})
 page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.log(m.text())}})
 page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('network '+r.url())})
 await page.addInitScript(()=>{window.requestAnimationFrame=fn=>(window.r4frame=fn,1)})
 await page.addInitScript(flag=>{window.perfect=flag},perfect)
 const act=(method,...args)=>page.evaluate(([m,args])=>agent[m](...args),[method,args])
 const state=()=>act('report')
 const go=async (x,z,d)=>act('walk',x,z,d)
 const push=async (key='KeyE')=>act('tap',key)
 const step=()=>act('step')
 const snap=async title=>{
  await act('step',0,true)
  await page.screenshot({path:'.cache/r5-'+title+'.jpg',quality:90})
 }
 const advance=async puzzle=>{
  await push()
  const s=await state()
  if(s.modal){
   await page.evaluate(()=>Promise.all([...document.querySelectorAll('dialog img')].map(el=>el.decode())))
   if(puzzle)console.log(' solved',puzzle,await act('solve',puzzle))
   assert.equal(await page.locator('dialog [data-continue]').count(),1)
   await push()
  }else if(puzzle)throw Error('missing puzzle '+puzzle)
  await step()
 }

 const lanterns=async()=>{
  const hit=async()=>{await push();await step();return state()}
  const visit=async(x,z,name)=>{
   const s=await go(x,z,.98)
   assert.equal(s.action,'点亮'+name+'灯')
   if(shots)await snap('lamp-'+name)
   return hit()
  }
  // Return to the path from the garden note. Ask the partner, test reset/cancel.
  await go(0,10.35,.38)
  assert.equal((await state()).action,'请引路灯帮忙')
  await hit()
  const press=async name=>page.locator('[data-lamp="'+name+'"]').evaluate(el=>el.click())
  await press('next');await press('next')
  assert.equal(await page.locator('[data-lamp="assist"]').count(),1)
  await press('reset');await press('cancel');await step()
  assert.match((await state()).desc,/0\s*\/\s*3/)
  assert.match((await visit(2.54,9.72,'枫叶')).desc,/0\s*\/\s*3/,'wrong lantern advanced the puzzle')
  assert.match((await visit(-2.54,9.72,'月牙')).desc,/1\s*\/\s*3/)
  await go(0,8.15,.34);await hit()
  await press('reset');await press('confirm');await step()
  assert.match((await state()).desc,/0\s*\/\s*3/)
  assert.match((await visit(-2.54,9.72,'月牙')).desc,/1\s*\/\s*3/)
  assert.match((await visit(2.38,3.32,'梅花')).desc,/2\s*\/\s*3/)
  const end=await visit(-2.56,-.12,'枫叶')
  assert.equal(end.id,'tea')
  assert.match(end.desc,/印章/)
  console.log('Verified garden help, retry, restart, all three lanterns and the handoff to the tea table.')
 }


 // In the route loop replace the generic walk for furnace with:
 // }else if(id==='furnace')await soot()
 // else if(!b.ride)await go(b.x,b.z,b.auto?.09:.99)
 // Continue with the usual action/advance('sugar') check.
 const soot=async()=>{
  const select=async action=>{
   await push()
   await page.locator('[data-soot="'+action+'"]').evaluate(el=>el.click())
   await step()
  }
  const start=await state()
  await select('mode')
  assert.match((await state()).desc,/挑战/)
  await act('wait',.86)
  await go(start.x+3.45,start.z,.22)
  assert.equal((await state()).action,'捡起煤块','sprinting in challenge must drop the coal')
  await push();await step()
  await select('restart')
  assert(Math.hypot((await state()).x-start.x,(await state()).z-start.z)<.05)
  await select('mode')
  assert.match((await state()).desc,/伙伴 1\/3/)
  await go(4.36,.21,.87)
  await act('wait',2.29)
  assert.match((await state()).desc,/伙伴 3\/3/,'friends did not join at the sweets tin')
  assert(!(await state()).modal,'sugar puzzle opened before reaching actual furnace')
  if(shots)await snap('sootFriends')
  await select('aid')
  assert.match((await state()).desc,/合力/)
  await go(-3.31,.83,.69)
  await act('wait',1.98)
  assert.equal((await state()).action,'放下煤块，分金平糖')
  console.log('Verified coal drop, pickup, retry and aid, two friends joining and delivery at the left-hand boiler.')
 }


 // Call if(id==='paper')await papers() before the ordinary go(b.x,b.z).
 // The original elevator interaction and story card are still required.
 const papers=async()=>{
  const throwPaper=async()=>{
   assert.equal((await state()).action,'挥扇送出纸人')
   await push();await act('wait',1.27)
   return state()
  }
  const assist=async()=>{
   await push()
   await page.locator('[data-paper="help"]').evaluate(el=>el.click())
   await step()
  }
  await go(-.64,1.884,.66)
  assert.equal((await state()).action,'接住带红印的纸人')
  await push();await step()
  await go(0,.816,.24)
  assert.match((await throwPaper()).desc,/1\s*\/\s*2/,'misaligned wind accepted')
  await go(1.39,.816,.232)
  if(shots)await snap('fan')
  assert.match((await throwPaper()).desc,/2\s*\/\s*2/)
  assert.equal((await state()).action,'追踪提示与援助')
  if(!perfect)await assist()
  await go(perfect?-1.39:0,-2.492,.24)
  assert.match((await throwPaper()).desc,/顶层/)
  console.log('Verified both paper hoops',perfect?'manually':'with assistance')
 }


 const notesAt={stone:0,stall:1,coal:2,lift:3,ask:4,tea:5}
 const scenes={stone:'passage',stall:'town',breath:'town',coal:'boiler',lift:'hall',ask:'office',garden:'hall',rice:'town',token:'hall',baby:'office',heal:'boiler',release:'hall',boat:'ride',lamp:'marsh',fly:'flight',pens:'pen',cheer:'town',return:'passage'}
 const expectedBag=new Set()
 let noteCount=0,expectedArea=''
 try{
  await page.goto(pathToFileURL(path.resolve('.cache/r5run.html')).href)
  await page.evaluate(install)
  console.log('180 rowing and recoil pose samples',await page.evaluate(()=>testPoses()))
  const {steps,memos}=await page.evaluate(()=>({steps:r4.steps,memos:r4.memos}))
  await step()
  for(const [idx,b] of steps.entries()){
   const {id}=b
   let s=await state()
   console.log(String(idx+1).padStart(2),s.id,s.area,s.x.toFixed(2),s.z.toFixed(2),s.desc)
   if(scenes[id])expectedArea=scenes[id]
   assert.equal(s.id,id)
   assert.equal(s.area,expectedArea,'unexpected area at '+id)
   assert.equal(s.stored.id,id,'checkpoint failed')
   assert.deepEqual(s.stored.bag,[...expectedBag])
   if(id==='end'){
    assert(s.modal,'final journal missing')
    assert.equal(await page.locator('dialog .contents .past').count(),8)
    assert.equal(await page.locator('dialog [data-memo]').count(),6)
    assert.equal(s.stored.pens.length,3)
    results.push(s)
    await page.screenshot({path:'.cache/r5-final.jpg',quality:92})
    break
   }
   if(id in notesAt){
    const n=notesAt[id],[,x,z]=memos[n]
    s=await go(x,z,.76)
    assert.match(s.action,/拾遗/,'cannot collect note '+n+' at '+s.x+','+s.z+' '+s.action)
    await advance()
    s=await state()
    assert.equal(s.id,id)
    assert(s.stored.notes.includes(n))
    noteCount++
   }
   if(id==='stall'||id==='sneak'){
    if(shots)await snap(id)
    results.push(s)
    console.log('Trail',await act('testTrail',id))
    assert.equal((await state()).id,steps[idx+1].id)
    continue
   }
   if(id==='tea')await lanterns()
   if(id==='paper')await papers()
   if(id==='return'&&!perfect){
    await go(0,-9.7,.25)
    await act('hold',['KeyS'],.14)
    await act('hold',['KeyS'],.14)
    assert((await state()).z>-12,'brief backwards tap should be safe')
    await act('hold',['KeyS'],.14)
    assert((await state()).z< -15,'walking backwards should reset the exit')
    await act('hold',['KeyD'],.12)
    await act('hold',['KeyA'],.12)
    await go(0,-10.6,.3)
    await page.mouse.move(610,346);await page.mouse.down();await page.mouse.move(190,346);await page.mouse.up()
    await step()
    assert((await state()).z< -15,'looking back failed to restart')
   }
   if(id==='boat'){
    assert.equal(s.action,'')
    await act('wait',s.boatLength+.5)
   }else if(id==='train'){
    await act('wait',3)
    await push('KeyC')
    assert.equal((await state()).mode,'side')
    await act('wait',7)
    if(shots)await snap('side')
    const drag=async (x,y)=>{await page.mouse.move(458,272);await page.mouse.down();await page.mouse.move(458+x,272+y,{steps:3});await page.mouse.up();await step()}
    const angles=async ()=>{const {yaw,tilt,distance}=await state();return [yaw,tilt,distance]}
    await drag(-120,106)
    await page.mouse.wheel(0,-197);await page.waitForTimeout(70)
    const side=await angles()
    assert(side[0]>.5&&side[1]<-.45&&side[2]<36)
    if(shots)await snap('outside')
    await push('KeyC');await step()
    assert.deepEqual(await angles(),[0,0,2.32])
    await drag(137,16)
    await page.mouse.wheel(0,102);await page.waitForTimeout(70)
    const seat=await angles()
    assert(seat[0]<-.56&&seat[1]<0&&seat[2]>2.32)
    if(shots)await snap('inside')
    await push('KeyC');await step()
    assert.deepEqual(await angles(),side)
    await drag(-429,50);const stop=await angles()
    await drag(-410,0);assert.deepEqual((await angles())[0],stop[0])
    assert(stop[0]>side[0]&&stop[0]<Math.PI/2)
    await drag(55,-30);assert((await angles())[0]<stop[0])
    await page.mouse.dblclick(515,302);await step();assert.deepEqual(await angles(),[0,0,36])
    await push('KeyC')
    assert.equal((await state()).mode,'seat')
    assert.deepEqual(await angles(),seat)
    await drag(429,0);const seatStop=await angles();await drag(422,0)
    assert.equal((await angles())[0],seatStop[0])
    assert(seatStop[0]<seat[0]&&seatStop[0]>-Math.PI/2)
    await page.mouse.dblclick(515,300);await step();assert.deepEqual(await angles(),[0,0,2.32])
    console.log('Verified interior and exterior camera directions, independent framing, reset and zoom.')
    assert((await state()).railTime>=9)
    await act('wait',s.railLength-9)
    assert.equal((await state()).railTime,s.railLength)
    await page.locator('[data-watch=replay]').evaluate(el=>el.click())
    await step()
    for(let t of [6,10,10]){
     await act('wait',t)
     if(shots)await snap('shutter'+Math.round((await state()).railTime))
     await push('Space');await step()
    }
    assert.equal((await state()).stored.album.shots.length,3)
    const savedTime=(await state()).railTime
    await page.locator('[data-watch="album"]').evaluate(el=>el.click())
    assert.equal(await page.locator('dialog[open] .watch-prints img').count(),3)
    assert(await page.locator('#albumTitle').evaluate(el=>el.getBoundingClientRect().top>=document.querySelector('header').getBoundingClientRect().bottom-1))
    await page.locator('#close').evaluate(el=>el.click())
    await step()
    assert.equal((await state()).railTime,savedTime)
    console.log('Train rewind and three landscape photos verified')
    await act('wait',7)
    assert.equal((await state()).railTime,s.railLength)
   }else if(id==='fly'){
    assert(!await page.locator('body').innerText().then(t=>t.includes('琥珀川')))
    if(shots)await snap('fly')
    console.log('rings',await act('flight'))
    assert(!await page.locator('body').innerText().then(t=>t.includes('琥珀川')))
   }else if(id==='pens'){
    for(const i of [1,0,2]){
     const at=await go((i-1)*4.7,.42,.92)
     assert.equal(at.action,'检查'+['左栏','中栏','右栏'][i])
     if(shots)await snap('pen'+i)
     await advance()
     assert((await state()).stored.pens.includes(i))
    }
   }else if(id==='furnace')await soot()
   else if(!b.ride)await go(b.x,b.z,b.auto?.09:.99)
   s=await state()
   results.push({...s,id,puzzle:b.puzzle})
   if(id==='thorn'){
    console.log(await act('testRiver'))
    await push();await step()
   }else if(!b.auto&&!b.pens){
    assert.equal(s.action,b.verb,'expected action at '+id+' but found '+s.action+' near '+s.x+', '+s.z)
    if(shots)await snap(id)
    await advance(b.puzzle)
   }
   if(b.lose)for(const k of b.lose.split('|'))expectedBag.delete(k)
   if(b.gain)for(const k of b.gain.split('|'))expectedBag.add(k)
   assert.equal((await state()).id,steps[idx+1].id,'unexpected next step')
   assert.equal(errors.length,0,'runtime errors')
  }
  assert.equal(noteCount,6)
  const final=await state()
  const ledger=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('kohaku.collection.7')))
  const awards=(await ledger()).earned
  console.log('Earned in story:',Object.keys(awards))
  for(const id of ['gate','bridge','spring','seal','rail','teapot','moon','ribbon','book','camera','shell'])assert(awards[id],id)
  for(const id of ['clover','lantern','tag','fish','spool','shoe'])assert.equal(!!awards[id],perfect,'challenge: '+id)
  assert(!awards.stamp)
  console.log('Journey',steps.length,'steps across',new Set(steps.map(b=>b.chapter)).size,'chapters;',steps.filter(b=>b.puzzle).length,'puzzles;',noteCount,'notes;',final.meters,'metres;',final.frames,'simulation frames.')
  await page.reload()
  await page.evaluate(install)
  await step()
  const restored=await state()
  assert.equal(restored.id,'end')
  assert.deepEqual(restored.stored.notes,final.stored.notes)
  await push('KeyJ')
  assert.equal(await page.locator('dialog .contents .past').count(),8)
  const openings=steps.filter((b,i)=>!i||steps[i-1].chapter!==b.chapter)
  const jump=async i=>page.locator('[data-chapter="'+i+'"]').evaluate(el=>el.click())
  assert.equal(openings.length,8)
  await jump(5)
  await page.locator('#close').evaluate(el=>el.click())
  assert.equal((await state()).id,'end')
  for(const [i,b] of openings.entries()){
   await push('KeyJ')
   await jump(i)
   await push();await step()
   const s=await state()
   assert.equal(s.stored.id,b.id)
   assert.equal(s.area,results.find(f=>f.id===b.id).area)
   assert.deepEqual(s.stored.notes,final.stored.notes)
   assert.deepEqual(s.stored.bag,results.find(f=>f.id===b.id).stored.bag)
   if(!b.ride)assert(await page.evaluate(()=>{const s=r4.read();return r4.free(s.x,s.z)}),'Blocked chapter start '+b.id)
  }
  console.log('All eight chapter starts, cancel, inventory and keepsakes verified')
  const click=selector=>page.locator(selector).evaluate(el=>el.click())
  const {relics}=await import('./src/archive.js')
  const checkpoint=(await state()).stored
  await push('KeyJ');await click('#toBook');await click('[data-filter="0"]')
  assert.equal(await page.locator('.mark.received').count(),8)
  if(shots)await snap('marks')
  await click('[data-tab="1"]')
  await click('[data-relic="0"]');await click('.relicText summary')
  assert(await page.locator('.relicText details').evaluate(el=>el.open))
  if(shots)await snap('clue')
  await click('#goHunt')
  for(const r of relics){
   if(r.i){
    await push('KeyM')
    // Come to the market from the river, so the camera stays axis-aligned.
    await click('[data-place="'+(r.place==='market'?'bank':r.place)+'"]')
   }
   await step()
   assert(await page.evaluate(([x,z])=>r4.free(x,z),[r.x,r.z]),'item in wall: '+r.id)
   await go(r.x,r.z,.72)
   if(r.condition==='dry'){
    await push('KeyR');await step()
    assert(!await page.locator('#findRelic').isVisible())
    await push('KeyR');await go(r.x,r.z,.72)
   }
   if(['dusk','night'].includes(r.condition)){
    for(let j=0;j<(r.condition==='night'?2:1);j++){
     assert(!await page.locator('#findRelic').isVisible())
     await push('KeyT');await step()
    }
    await act('wait',2)
   }
   assert(await page.locator('#findRelic').isVisible(),'missing '+r.id)
   if(shots)await snap('world-'+r.id)
   await push('KeyX')
   if(!r.i){
    await click('#close')
    assert(!(await ledger()).found[r.id])
    await click('#findRelic')
   }
   assert.equal(await page.locator('.relicText h3').textContent(),r.name)
   if(shots)await snap('look-'+r.id)
   await push()
   if(r.i%4===3){
    assert.deepEqual(await page.locator('#print canvas').evaluate(el=>[el.width,el.height]),[1600,960])
    if(shots)await snap('letter'+r.set)
    await push()
   }
   await step()
   assert.equal(Object.keys((await ledger()).found).length,r.i+1)
   assert(!await page.locator('#findRelic').isVisible())
   assert.deepEqual((await state()).stored,checkpoint)
   console.log('Collected',r.i+1,r.id)
  }
  const full=await ledger()
  if(perfect)assert.equal(Object.keys(full.earned).length,24)
  for(const id of ['bell','comb','coal','key','star'])assert(full.earned[id],id)
  await page.reload();await page.evaluate(install);await step()
  await push('KeyK');await click('[data-tab="1"]')
  assert.equal(await page.locator('.relicGrid .filled').count(),12)
  if(shots)await snap('shelf')
  await click('[data-relic="10"]')
  await click('#backShelf');await click('[data-tab="2"]')
  assert.equal(await page.locator('.postGrid canvas').count(),3)
  if(shots)await snap('mail')
  await click('[data-post="1"]')
  const download=page.waitForEvent('download',{timeout:8000})
  await click('#savePost')
  assert.match((await download).suggestedFilename(),/华灯初上\.png$/)
  await click('#postBack');await click('#backNotes');await click('#restart');await push();await step()
  assert.deepEqual(await ledger(),full)
  console.log('Verified all 12 pickups, 3 conditional locations, 3 postcards, PNG download, reload, restart and story isolation.')
  assert.deepEqual(errors,[])
  console.log('PASS','ending reached, journal reopened after reload, all stages confirmed offline')
 }catch(e){
  console.log('Failure info',await state().catch(()=>({})))
  await page.screenshot({path:'.cache/r5-failed.jpg',quality:90}).catch(()=>{})
  throw e
 }finally{
  fs.writeFileSync('.cache/r5-results.json',JSON.stringify({results,errors},null,2))
  await browser.close()
  console.timeEnd('full route')
 }
})().catch(e=>{console.error(e);process.exitCode=1})

