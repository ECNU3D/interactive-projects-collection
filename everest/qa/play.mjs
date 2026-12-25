// Plays the built game in Chrome. Four independent stories run side by side:
// prep and camp life, a leg between camps, a summit push, a failed push, plus touch.
// node qa/play.mjs [--shots dir]
import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {presets,bill} from '../src/gear.js'
import * as C from '../src/campaign.js'
import {approach,push,bottlesFor} from '../src/ascent.js'
const dir=process.argv[2]==='--shots'&&process.argv[3];if(dir)fs.mkdirSync(dir,{recursive:true})
const url=pathToFileURL(process.cwd()+'/dist/index.html').href
const browser=await chromium.launch({channel:'chrome',args:['--use-angle=d3d11','--ignore-gpu-blocklist']}),errors=[]
const start=(side='S',extra={},seed=77,plan='std')=>{const c=C.begin({side,...presets[plan]},seed);Object.assign(c,extra);if(c.camp)c.pack=C.suggest(c);return c}
const calm=c=>{while((c.day+1<c.sky.ropes||C.verdict(C.at(c,c.day+1,C.SUMMIT),true)||C.verdict(C.at(c,c.day,C.alt(c))))&&c.day<27)c.day++;return c}
async function page(opt={}){
 const p=await browser.newPage({viewport:{width:1280,height:720},...opt});p.setDefaultTimeout(15000)
 p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await p.goto(url)
 return Object.assign(p,{
  go:x=>p.locator('[data-go="'+x+'"]:visible').first().click(),act:x=>p.locator('[data-action="'+x+'"]:visible').first().click(),
  cb:(i=0)=>p.locator('#panel [data-cb="'+i+'"]').click(),title:t=>p.locator('#panel h2',{hasText:t}).waitFor(),snap:n=>dir&&p.screenshot({path:dir+'/'+n+'.jpg',type:'jpeg',quality:88}),
  state:()=>p.evaluate(()=>JSON.parse(localStorage.getItem('everest-v10'))),
  // Leave through the pause menu first: the game saves itself when a page is closed.
  async put(v){if(await p.locator('#hud').isVisible()){await p.keyboard.press('Escape');await p.title('暂停');await p.cb(3)}
   await p.evaluate(v=>localStorage.setItem('everest-v10',JSON.stringify(v)),v);if(!await p.locator('#resume').isVisible())await p.reload();await p.go('resume');await p.locator('#cover').waitFor({state:'hidden'})},
  // The sheet with the camp's affairs; closed while walking about.
  async desk(){await p.waitForTimeout(80);if(!await p.locator('#side').isVisible())await p.go('affairs')},
  // Overnight reports and events appear at random; take the first answer.
  async settle(){await p.waitForFunction(()=>!document.querySelector('#fade').classList.contains('on'));await p.waitForTimeout(150);while(await p.locator('#panel [data-cb="0"]').isVisible()){await p.cb();await p.waitForTimeout(150)}}
 })
}
// Hold auto-walk and answer dialogues until one with this title shows.
async function until(p,title,answer=()=>0){
 for(const t0=Date.now();Date.now()-t0<45000;){
  if(await p.locator('#cover').isVisible()){
   const h=await p.locator('#panel h2').innerText();if(h.includes(title))return
   if(await p.locator('#catcher').count()){for(let k=0;k<3&&await p.locator('#catcher').count()&&await p.locator('#cover').isVisible();k++)await p.cb()}
   else await p.cb(answer(h))
  }
  // At the top the view comes first.
  else if(await p.locator('#summit').isVisible()){await p.waitForTimeout(3200);await p.snap('view');await p.go('onward')}
  else if(!(await p.locator('#bottom .active').count()))await p.act('auto')
  await p.waitForTimeout(60)
 }
 throw new Error('no dialogue '+title+', saw '+await p.locator('#panel h2').innerText())
}
const stories={
 async prep(){
  const p=await page();await p.go('prepare');await p.go('route:N');await p.go('preset:lean')
  await p.go('tab:stock');const sum=()=>p.locator('.money b').innerText(),before=await sum();await p.go('stock:o2:1');assert.notEqual(await sum(),before)
  await p.go('wear:suit:2').catch(()=>{});await p.go('tab:crew');await p.go('hire:mingma');await p.go('hire:nima');assert.equal(await p.locator('.crew .on').count(),3)
  await p.go('preset:full');for(let i=0;i<3;i++){await p.go('tab:stock');await p.go('stock:o2:1')}
  assert.ok(await p.locator('aside .go').isDisabled(),'over budget must block departure')
  await p.go('preset:std');await p.go('begin');await p.title('抵达北坡大本营');await p.cb()
  let v=await p.state();assert.equal(v.c.spent,bill({side:'N',...presets.std}));const food=v.c.base.food
  await p.desk();await p.go('dine');await p.keyboard.press('Digit2');await p.locator('.bars').waitFor();const eat=async()=>{for(const t0=Date.now();Date.now()-t0<40000&&await p.locator('[data-eat=bite]').count();){const b=await p.locator('.bars b').nth(2).innerText();if(b==='平稳')await p.keyboard.press('Space');await p.waitForTimeout(160)}}
  await eat();await p.locator('[data-eat=leave]').waitFor();await p.snap('meal');v=await p.state();assert.ok(v.c.done.meal);assert.equal(v.c.slot,0);assert.ok(v.c.base.food<food);await p.keyboard.press('KeyE');await p.desk()
  await p.go('sheet:stock');await p.go('buy:tea');assert.equal((await p.state()).c.order.length,1)
  await p.go('sheet:team');await p.go('talk:pasang');await p.cb(1);await p.cb();await p.desk()
  await p.go('sheet:do');await p.go('sleep');await p.waitForTimeout(600);await p.settle();v=await p.state();assert.ok(v.c.base.tea>4&&v.c.day===1)
  await p.go('view');await p.waitForTimeout(300);await p.keyboard.press('Escape');await p.title('暂停');await p.cb(3);await p.locator('#hero').waitFor();assert.ok(await p.locator('#resume').isVisible())
 },
 async drills(){
  const p=await page();await p.put({c:start('N',{day:3}),s:null});await p.desk();await p.go('drill:ice');let v
  for(let i=0;i<8;i++){await p.waitForFunction(()=>{const e=document.querySelector('.aimring');return e&&+e.style.getPropertyValue('--r')<1.06});await p.keyboard.press('Space');await p.waitForTimeout(270)}
  await p.waitForFunction(()=>JSON.parse(localStorage.getItem('everest-v10')).c.slot===1,null,{timeout:12000}).catch(()=>{});await p.settle();v=await p.state();assert.ok(v.c.ice>28,'ice skill '+v.c.ice);assert.equal(v.c.slot,1)
  await p.desk();await p.go('drill:cards');for(const t0=Date.now();Date.now()-t0<40000&&await p.locator('#stage').isVisible();){const c=p.locator('.hand .can');if(await c.count())await c.first().click({timeout:800}).catch(()=>{});await p.waitForTimeout(200)}
  await p.waitForTimeout(600);await p.settle();v=await p.state();assert.equal(v.c.slot,2);assert.ok(v.c.morale>72)
  await p.snap('evening')
 },
 // Walking about in base camp: distance, people, places, the small games.
 async roam(){
  const p=await page();await p.put({c:start('S',{day:3}),s:null});const pose=()=>p.evaluate(()=>window.everest?.())
  const a=await pose();await p.keyboard.down('KeyW');await p.waitForTimeout(1500);await p.keyboard.up('KeyW');const b=await pose();assert.ok(Math.hypot(b.x-a.x,b.d-a.d)>1.2,'walked '+JSON.stringify([a,b]))
  let met='';for(let k=0;k<26&&!met;k++){met=await p.locator('#prompt:visible').innerText().catch(()=>'');if(!met){await p.keyboard.down(k%5===4?'KeyD':'KeyW');await p.waitForTimeout(330);await p.keyboard.up(k%5===4?'KeyD':'KeyW');await p.waitForTimeout(140)}}
  assert.ok(met,'nobody and nothing within reach');await p.snap('roam-prompt')
  await p.desk();await p.go('visit:throw');for(let i=0;i<6;i++){await p.keyboard.down('Space');await p.waitForTimeout(560);await p.keyboard.up('Space');await p.waitForTimeout(500)}await p.getByText('六颗石子打倒了').waitFor();const v=await p.state();assert.ok(v.c.done.throw)
  await p.desk();await p.go('drill:goat');await p.locator('[data-side="2"]').click();await p.locator('.board .can').first().click();await p.locator('.board .can:not([class*=s])').first().click();await p.waitForTimeout(900);await p.locator('.board .s0,.board .s1,.board .s2').first().waitFor();await p.locator('#quit').click()
 },
 async breath(){
  const p=await page();await p.put({c:start('S',{day:3,cough:1}),s:null});await p.desk();await p.go('drill:breath');let on=false
  for(const t0=Date.now();Date.now()-t0<110000&&await p.locator('#stage').isVisible();){const w=await p.locator('.lung b').innerText().catch(()=>''),want=w==='吸气';if(want!==on){on=want;await p.keyboard[on?'down':'up']('Space')}await p.waitForTimeout(50)}
  if(on)await p.keyboard.up('Space');await p.getByText('血氧从').waitFor();const v=await p.state();assert.ok(v.c.done.breath&&v.c.cough===0,JSON.stringify([v.c.done,v.c.cough]))
 },
 async rotation(){
  const p=await page();await p.put({c:start('S',{day:5,bal:20}),s:null});await p.desk()
  const before=(await p.state()).c;await p.go('rotate:1');await p.waitForTimeout(600);await p.settle();const v=(await p.state()).c;assert.ok(v.day>=before.day+4&&v.acc>before.acc+200);assert.ok(v.haulKg>5)
  const c=start('S',{camp:3,day:14,acc:7000});await p.put({c,s:null});await p.desk();await p.go('retreat');await p.cb();await p.waitForTimeout(600);await p.settle();assert.equal((await p.state()).c.camp,0)
 },
 async leg(){
  const p=await page(),c=start('S',{day:14,acc:7000});c.pack=C.suggest(c);for(const k in c.pack)c.base[k]-=c.pack[k]
  const s=approach(c,2);Object.assign(s,{i:1,d:29,max:5900});await p.put({c,s});await until(p,'通过横梯');let v=await p.state();await p.cb()
  await p.snap('leg-bridge');v=await p.state();v.s.i=1;v.s.d=78;v.s.passed={'1/1/35':true,'1/1/47':true};await p.put(v);await until(p,'到达一号营地');await p.cb();v=await p.state();assert.equal(v.c.camp,2);assert.ok(v.c.slot===1&&!v.s)
  await p.snap('camp-one');await p.desk();await p.go('next');await p.locator('#sheet .go').waitFor()
 },
 async summit(){
  const p=await page(),c=calm(start('S',{camp:5,day:16,acc:7300,stam:85,slot:1,ice:50}));await p.put({c,s:null});await p.go('next');await p.go('plan:hour:21');await p.go('plan:flow:4');await p.go('plan:flow:2');await p.go('summit')
  await p.locator('#flow .on').waitFor();await p.keyboard.press('KeyE');await p.locator('#flow .on',{hasText:'4'}).waitFor();await p.keyboard.press('KeyQ')
  let v=await p.state();v.s.i=7;v.s.d=39;v.s.clock+=560;v.s.oxygen=60;v.s.bag[0]=2;v.s.hap=[{i:7,dir:1,d:46,id:'mitt'}];await p.put(v);await until(p,'希拉里台阶前排队');await p.snap('queue');await p.cb();await until(p,'手套被风吹走');await p.cb()
  v=await p.state();v.s.d=82;await p.put(v);await until(p,'登顶');await p.snap('top');await p.cb()
  v=await p.state();assert.ok(v.s.peak&&v.s.dir===-1);v.s.i=5;v.s.d=6;v.s.hap=[];await p.put(v);await until(p,'登顶并安全返回');await p.snap('result')
  assert.match(await p.locator('#panel').innerText(),/第 1 名/);await p.cb(1);await p.title('挑战榜');assert.equal(await p.locator('.rank.mine').count(),1);assert.equal(await p.state(),null)
 },
 async failure(){
  const p=await page(),c=calm(start('N',{camp:5,day:16,acc:7000,stam:70},31,'lean')),s=push(c,{hour:23,flow:2,bottles:bottlesFor(c,c.crew),going:[...c.crew],turn:13})
  Object.assign(s,{i:7,d:10,warm:1.2,hap:[]});s.bag[5]=1;await p.put({c,s});await p.act('auto');await p.getByText('队友给你用了急救药品').waitFor()
  let v=await p.state();v.s.warm=.6;v.s.bag[5]=0;await p.put(v);await p.act('auto');await p.title('冲顶失败');const spent=await p.locator('#panel .line b').first().innerText();assert.equal(spent,'$'+(bill({side:'N',...presets.lean})+15000).toLocaleString('en-US'));await p.cb(0);await p.locator('.work').waitFor()
  // Late on the mountain: the agreed turnaround, then a safe retreat without a summit.
  const c2=calm(start('S',{camp:5,day:16,acc:7100,stam:80})),s2=push(c2,{hour:1,flow:2,bottles:4,going:['mingma','pasang'],turn:11});Object.assign(s2,{i:5,d:20,clock:s2.turn-1,hap:[]})
  await p.put({c:c2,s:s2});await until(p,'约定的折返时间');await p.cb();v=await p.state();v.s.d=3;await p.put(v);await until(p,'回到南坳四号营地');await p.cb();assert.equal((await p.state()).c.camp,5)
 },
 async touch(){
  const p=await page({viewport:{width:844,height:390},hasTouch:true,isMobile:true}),c=start('N',{day:13,acc:7000,camp:2});const s=approach(c,3);Object.assign(s,{d:17});await p.put({c,s})
  const box=await p.locator('#stick').boundingBox(),x=box.x+49,y=box.y+49,cdp=await p.context().newCDPSession(p),t=(type,yy)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y:yy}]})
  await t('touchStart',y);await t('touchMove',y-40);await p.title('更换保护扣');await t('touchEnd');await p.snap('touch-clip');for(let k=0;k<3&&await p.locator('#catcher').count()&&await p.locator('#cover').isVisible();k++)await p.locator('#panel [data-cb="0"]').tap()
  await p.act('bag');await p.locator('[data-use="1"]').tap();await p.cb();await p.act('turn');await p.cb();await p.locator('#camp').waitFor();assert.equal((await p.state()).c.camp,2)
 }
}
const only=process.argv.slice(2).filter(k=>stories[k]),names=only.length?only:Object.keys(stories);let failed=0
await Promise.all(names.map(async n=>{const t=Date.now();try{await stories[n]();console.log('ok  ',n,((Date.now()-t)/1000).toFixed(1)+'s')}catch(e){failed++;console.log('FAIL',n,e.message.slice(0,700),e.stack.split('\n').find(l=>l.includes('play.mjs')))}}))
await browser.close();if(errors.length)console.log([...new Set(errors)].join('\n').slice(0,3000));process.exit(failed||errors.length?1:0)
