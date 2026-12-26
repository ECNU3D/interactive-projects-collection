// Plays the Toy package with fingers behind a pretend Bilibili host.
// node qa/toy.mjs [story ...]
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {presets,bill} from '../src/gear.js'
import * as C from '../src/campaign.js'
import {approach,push} from '../src/ascent.js'
import {pieces} from '../src/toy.js'
import {serve,sdk} from './toy-host.mjs'
const host=await serve(),browser=await chromium.launch({channel:'chrome',args:['--use-angle=d3d11','--ignore-gpu-blocklist']})
const start=(side='S',extra={})=>{const c=C.begin({side,...presets.std},77);Object.assign(c,extra);if(c.camp)c.pack=C.suggest(c);return c}
const calm=c=>{while((c.day+1<c.sky.ropes||C.verdict(C.at(c,c.day+1,C.SUMMIT),true)||C.verdict(C.at(c,c.day,C.alt(c))))&&c.day<27)c.day++;return c}
async function phone({size=[844,390],state={},local={},errors=true,opt={},sdkText}={}){
 const x=await browser.newContext({viewport:{width:size[0],height:size[1]},hasTouch:true,isMobile:true,deviceScaleFactor:2,...opt}),p=await x.newPage(),bad=[];p.setDefaultTimeout(12000)
 p.on('pageerror',e=>bad.push(e.message));p.on('console',m=>m.type()==='error'&&!/favicon/.test(m.location().url)&&bad.push(m.text()))
 await x.route('**/toy-sdk.js',r=>state===null?r.abort():r.fulfill({contentType:'text/javascript',body:sdkText||sdk(state)}))
 await x.addInitScript(v=>{if(!sessionStorage.getItem('seeded')){sessionStorage.setItem('seeded','1');for(const [k,t] of Object.entries(v))localStorage.setItem(k,t)}},Object.fromEntries(Object.entries(local).map(([k,v])=>[k,typeof v==='string'?v:JSON.stringify(v)])))
 const cdp=await x.newCDPSession(p),down=new Map(),send=type=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:[...down].map(([id,[x,y]])=>({id,x,y}))})
 return Object.assign(p,{x,bad,cdp,
  press:(id,x,y)=>{down.set(id,[x,y]);return send('touchStart')},drag:async(id,x,y)=>{const [a,b]=down.get(id);for(let k=1;k<=4;k++){down.set(id,[a+(x-a)*k/4,b+(y-b)*k/4]);await send('touchMove')}},
  lift:async id=>{down.delete(id);await cdp.send('Input.dispatchTouchEvent',{type:down.size?'touchMove':'touchEnd',touchPoints:[...down].map(([id,[x,y]])=>({id,x,y}))})},
  go:x=>p.locator('[data-go="'+x+'"]:visible').first().tap(),act:x=>p.locator('[data-action="'+x+'"]:visible').first().tap(),cb:(i=0)=>p.locator('#panel [data-cb="'+i+'"]').tap(),
  title:(t,timeout)=>p.locator('#panel h2',{hasText:t}).waitFor({timeout}),pose:()=>p.evaluate(()=>window.everest?.()),calls:n=>p.evaluate(n=>window.calls.filter(c=>c[0]===n),n),
  async resume(){await p.goto(host.url);await p.go('resume');await p.locator('#cover').waitFor({state:'hidden',timeout:40000})},
  async done(){if(errors)assert.deepEqual(bad,[]);await x.close()}
 })
}
const far=(a,b)=>Math.hypot(a.x-b.x,a.d-b.d)
const stories={
 async walk(){
  const p=await phone({local:{'everest-v10':{c:start('S',{day:3}),s:null}}});await p.resume()
  const home=await p.locator('#stick').boundingBox(),a=await p.pose()
  await p.press(1,230,260);const at=await p.locator('#stick').boundingBox();assert.ok(Math.abs(at.x+at.width/2-230)<2&&Math.abs(at.y+at.height/2-260)<2,'the stick comes to the thumb')
  await p.drag(1,230,215);await p.waitForTimeout(900);const b=await p.pose();assert.ok(far(a,b)>.7,'walked '+far(a,b))
  // The other thumb turns the head while the first keeps walking.
  await p.press(2,600,200);await p.drag(2,680,200);const c=await p.pose();assert.ok(Math.abs(c.yaw-b.yaw)>.3,'turned '+(c.yaw-b.yaw));await p.waitForTimeout(300);assert.ok(far(c,await p.pose())>.15,'still walking')
  await p.lift(2);await p.lift(1);await p.waitForTimeout(200);const d=await p.pose();await p.waitForTimeout(300);assert.ok(far(d,await p.pose())<.01,'stopped');assert.deepEqual(await p.locator('#stick').boundingBox(),home)
  // Two quick taps on the picture must not throw the view back.
  for(let k=0;k<2;k++){await p.press(3,620,150);await p.lift(3)}await p.waitForTimeout(200);assert.ok(Math.abs((await p.pose()).yaw-d.yaw)<.02)
  await p.act('rush');assert.ok(await p.locator('#rush.active').count());await p.act('rush');assert.equal(await p.locator('#rush.active').count(),0)
  await p.done()
 },
 async climb(){
  const c=start('N',{day:10,acc:6500});c.pack=C.suggest(c);const s=approach(c,1);Object.assign(s,{i:1,d:12,hap:[],passed:{}})
  const p=await phone({local:{'everest-v10':{c,s}}});await p.resume()
  const speed=async()=>{const a=await p.pose();await p.waitForTimeout(1500);return (await p.pose()).d-a.d}
  await p.act('auto');await p.waitForTimeout(500);const slow=await speed();await p.act('rush');await p.waitForTimeout(200);const fast=await speed();assert.ok(slow>.3&&fast>slow*1.1,'speeds '+slow+' '+fast)
  await p.press(1,200,260);await p.drag(1,228,262);await p.waitForTimeout(200);assert.equal(await p.locator('#bottom .active').count(),1,'steering keeps the automatic walk')
  await p.drag(1,200,300);await p.waitForTimeout(250);assert.equal(await p.locator('#bottom .active').count(),0,'pulling back stops it');await p.lift(1)
  await p.act('bag');await p.locator('[data-use="2"]').tap();await p.cb()
  // The phone rings: the game pauses itself and says so when the player is back.
  await p.act('auto');await p.evaluate(()=>{Object.defineProperty(document,'hidden',{get:()=>window.away,configurable:true});window.away=true;document.dispatchEvent(new Event('visibilitychange'))});await p.title('暂停');await p.evaluate(()=>{window.away=false;document.dispatchEvent(new Event('visibilitychange'))});await p.cb();assert.equal(await p.locator('#bottom .active').count(),0)
  // Turned around in the middle of a leg.
  await p.setViewportSize({width:390,height:844});await p.waitForTimeout(400);const r=await p.evaluate(()=>{const v=document.getElementById('view');return v.width/v.height});assert.ok(Math.abs(r-390/844)<.02,'picture '+r)
  await p.act('pause');await p.cb(4);assert.ok((await p.calls('setContainerMode')).some(x=>x[1].orientation==='landscape'));await p.done()
 },
 async games(){
  const p=await phone({local:{'everest-v10':{c:start('S',{day:3}),s:null}}});await p.resume();await p.go('affairs');await p.go('visit:throw')
  for(let i=0;i<6;i++){await p.locator('#prompt').waitFor();const b=await p.locator('#prompt').boundingBox();await p.press(1,b.x+b.width/2,b.y+b.height/2);await p.waitForTimeout(500);await p.lift(1);await p.waitForTimeout(300)}
  await p.getByText('六颗石子打倒了').waitFor();await p.go('affairs');await p.go('drill:ice')
  for(let i=0;i<8;i++){await p.waitForFunction(()=>{const e=document.querySelector('.aimring');return e&&+e.style.getPropertyValue('--r')<1.08});await p.press(1,500,200);await p.lift(1);await p.waitForTimeout(270)}
  await p.waitForFunction(()=>JSON.parse(localStorage.getItem('everest-v10')).c.slot===1);assert.ok(await p.evaluate(()=>JSON.parse(localStorage.getItem('everest-v10')).c.ice)>22);await p.done()
 },
 async first(){
  // From the first page: the App is asked to lie down once, the bar moves, voices are fetched, the cloud gets one copy.
  const voices=[],p=await phone({size:[390,844],state:{safe:{top:90,right:0,bottom:34,left:0}}});p.on('request',r=>/voice/.test(r.url())&&voices.push(r.url()))
  await p.goto(host.url);await p.go('prepare');await p.go('begin');await p.locator('.load').waitFor();await p.title('抵达南坡大本营',40000);assert.deepEqual((await p.calls('setContainerMode')).map(x=>x[1]),[{orientation:'landscape',immersive:true}])
  const top=await p.locator('#read,#place').last().boundingBox();assert.ok(top.y>=90,'below the capsule');await p.cb();await p.waitForTimeout(900);assert.ok(voices.length>0,'spoken welcome')
  assert.equal((await p.calls('getCloudStorage')).length,1);assert.equal((await p.calls('setCloudStorage')).length,1);await p.done()
 },
 async cloud(){
  const run={c:start('S',{day:6}),s:null},cloud=pieces(run,Date.now()),p=await phone({state:{cloud}})
  await p.goto(host.url);await p.locator('#resume').waitFor();await p.go('resume');await p.locator('#place').waitFor({timeout:40000});await p.locator('#cover').waitFor({state:'hidden'});assert.equal((await p.evaluate(()=>JSON.parse(localStorage.getItem('everest-v10')))).c.day,6);await p.done()
  // Both places hold an expedition: ask.
  const q=await phone({state:{cloud},local:{'everest-v10':{c:start('N',{day:2}),s:null},'everest-at':'5'}});await q.goto(host.url);await q.waitForFunction(()=>window.calls?.some(c=>c[0]==='getCloudStorage'));await q.waitForTimeout(300);await q.go('resume');await q.title('有两份进度');await q.cb(1);await q.locator('#place b',{hasText:'北坡'}).waitFor({timeout:40000});await q.done()
 },
 async summit(){
  const c=calm(start('S',{camp:5,day:16,acc:7300,stam:85})),s=push(c,{hour:23,flow:2,bottles:4,going:[...c.crew],turn:14});Object.assign(s,{i:7,d:82,hap:[],passed:{},clock:s.clock+560})
  const p=await phone({local:{'everest-v10':{c,s}},state:{ranks:[{rank:1,score:950000,nickname:'山友<b>',avatar:''}]}});await p.resume();await p.act('auto');await p.title('登顶',45000);await p.cb(1);await p.getByText('照片已经保存到相册').waitFor()
  const [,shot]=(await p.calls('saveImageToAlbum'))[0];assert.ok(shot.base64Data.startsWith('data:image/jpeg')&&shot.base64Data.length>40000&&shot.base64Data.length<2e6,'photo '+shot.base64Data.length)
  await p.waitForTimeout(450);await p.cb();await p.act('pause').catch(()=>{});await p.evaluate(()=>0);await p.cb(0)
  const v=await p.evaluate(()=>JSON.parse(localStorage.getItem('everest-v10')));assert.equal(v.s.dir,-1)
  await p.act('pause');await p.cb(3);await p.evaluate(v=>{v.s.i=5;v.s.d=5;v.s.hap=[];localStorage.setItem('everest-v10',JSON.stringify(v))},v);await p.go('resume');await p.locator('#cover').waitFor({state:'hidden'});await p.act('auto');await p.title('登顶并安全返回',25000);await p.getByText('成绩已经提交到在线挑战榜').waitFor()
  const sent=await p.calls('submitScore');assert.equal(sent.length,1);assert.equal(sent[0][1].board,1);assert.ok(Number.isInteger(sent[0][1].score)&&sent[0][1].score<=1000000-bill({side:'S',...presets.std}))
  await p.cb(3);assert.deepEqual((await p.calls('share'))[0][1],{path:'index.html'});await p.cb(1);await p.title('挑战榜');await p.getByText('山友<b>').waitFor();await p.done()
 },
 async refused(){
  // Not signed in, everything refused: the game goes on.
  const p=await phone({state:{deny:['getCloudStorage','setCloudStorage','getRankList','setContainerMode'],strict:true}});await p.goto(host.url);await p.go('board');await p.title('挑战榜');await p.cb();await p.go('prepare');await p.go('begin');await p.title('抵达',40000);await p.cb();await p.waitForTimeout(800);assert.ok((await p.calls('setCloudStorage')).length<=1,'no hammering');await p.done()
 },
 async offline(){
  // No SDK, a phone browser, and a network that drops while loading.
  let cut=true;const p=await phone({state:null,errors:false,local:{'everest-v10':{c:start('S',{day:3}),s:null}}});await p.x.route('**/a/field-*.bin',r=>cut?r.abort():r.continue());await p.goto(host.url);await p.go('resume');await p.title('场景载入失败',30000);cut=false;await p.cb();await p.locator('#cover').waitFor({state:'hidden',timeout:40000})
  assert.ok(await p.pose());assert.ok(p.bad.every(t=>/Failed to load|下载失败|ERR_/.test(t)),p.bad.join('\n'))
  // The system takes the graphics memory.
  await p.evaluate(()=>document.getElementById('view').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext());await p.title('画面被系统中断');await p.cb();await p.locator('#resume').waitFor();await p.done()
 },
 async framed(){
  // The site shows a Toy inside a frame of another origin; storage may be closed.
  const p=await phone({errors:false});await p.x.addInitScript(()=>{if(top!==window)Object.defineProperty(window,'localStorage',{get(){throw new DOMException('denied','SecurityError')}})})
  await p.setContent('<body style="margin:0"><iframe allow="fullscreen" style="border:0;width:100vw;height:100vh" src="'+host.url+'"></iframe>');const f=p.frameLocator('iframe');await f.locator('[data-go=prepare]').tap();await f.locator('[data-go=begin]').tap();await f.locator('#panel h2',{hasText:'抵达'}).waitFor({timeout:40000});await f.locator('[data-cb="0"]').tap();await f.locator('[data-action=pause]').tap();await f.getByText('不允许保存数据').waitFor();const hard=p.bad.filter(t=>!/sessionStorage/.test(t));assert.deepEqual(hard,[]);await p.done()
 },
 async computer(){
  const p=await phone({size:[1280,720],state:{app:false},local:{'everest-v10':{c:start('S',{day:3}),s:null}},opt:{hasTouch:false,isMobile:false,deviceScaleFactor:1}});await p.goto(host.url);await p.locator('#resume').click();await p.locator('#cover').waitFor({state:'hidden',timeout:40000});assert.ok(await p.evaluate(()=>!document.documentElement.classList.contains('touch')&&performance.getEntriesByType('resource').some(r=>/tent-sky-[0-9a-f]+\.webp/.test(r.name))),'large pictures');const a=await p.pose();await p.keyboard.down('KeyW');await p.waitForTimeout(700);await p.keyboard.up('KeyW');assert.ok(far(a,await p.pose())>.4);await p.done()
 }
}
const names=process.argv.length>2?process.argv.slice(2):Object.keys(stories),queue=[...names];let failed=0
await Promise.all(Array.from({length:4},async()=>{for(let n;n=queue.shift();){const t=Date.now();try{await stories[n]();console.log('ok   '+n+' '+((Date.now()-t)/1000).toFixed(1)+' s')}catch(e){failed++;for(const x of browser.contexts())for(const q of x.pages())await q.screenshot({path:'.cache/fail-'+n+'.jpg',type:'jpeg'}).catch(()=>{});console.log('FAIL '+n+' '+e.message.split('\n').slice(0,6).join(' | '))}}}))
assert.deepEqual(host.lost,[],'missing files');host.close();await browser.close();process.exitCode=failed?1:0
