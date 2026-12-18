// node tests/ep01-bridge.cjs opens local files in a fresh Chromium context.
// EP01_URL can also point to an HTTP deployment of /ep01/index.html.
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require(require.resolve('playwright',{paths:[__dirname,path.resolve(__dirname,'../../tiangong')]}));
const url=process.env.EP01_URL||pathToFileURL(path.resolve(__dirname,'../ep01/index.html')).href;

async function check(browser){
 const page=await browser.newPage({viewport:{width:1320,height:820}});
 page.setDefaultTimeout(12000);
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 // Use a plain text asset as a local, script-free host without writing a temporary page.
 await page.goto(new URL('lines.js',url).href);
 await page.setContent('<!doctype html><style>iframe{position:fixed;inset:0;border:0;width:100vw;height:100vh}</style>');
 await page.evaluate(()=>{
  window.messages=[];
  addEventListener('message',e=>{
   if(e.source===document.querySelector('iframe')?.contentWindow&&e.data?.source==='chuka-first')messages.push(e.data)
  })
 });
 let child,profile;
 const key=n=>'chuka.ep01.game.v1.profile.'+n;
 const read=k=>child.evaluate(k=>JSON.parse(localStorage.getItem(k)),k);
 const state=async(n=profile)=>(await read(key(n)))?.state;
 async function open(n,mode,prefs={}){
  profile=n;
  const target=new URL(url);
  if(n!==null)target.search=new URLSearchParams({campaign:1,profile:n,mode,...prefs});
  await page.evaluate(src=>{
   document.querySelector('iframe')?.remove();
   messages.length=0;
   const frame=document.createElement('iframe');
   frame.allow='autoplay *; fullscreen *';frame.src=src;document.body.append(frame);
  },target.href);
  child=await (await page.waitForSelector('iframe')).contentFrame();
  await child.waitForSelector(n===null?'.coverText':'#game:not([data-scene="title"])');
 }
 const button=a=>child.locator('[data-do="'+a+'"]');
 const hit=a=>button(a).click();
 async function message(expected){
  await page.waitForFunction(()=>messages.length>0);
  assert.deepEqual(await page.evaluate(()=>messages),[{source:'chuka-first',...expected}]);
 }
 async function exit(pause=true){
  if(pause)await hit('pause');
  assert.equal((await button('home').innerText()).trim(),'返回选集');
  await hit('home');await message({type:'exit'})
 }
 async function checkSound(m,v,f){
  assert.deepEqual(await child.evaluate(()=>['music','voice','effects'].map(k=>Sound.prefs[k])),[m,v,f]);
 }
 async function step(i){await child.waitForSelector('.cook[data-step="'+i+'"]')}
 async function timeHit(){
  await child.waitForFunction(()=>{
   const needle=document.querySelector('#needle'),zone=document.querySelector('#zone');
   if(!needle||!zone)return false;
   const progress=(parseFloat(needle.style.left)-parseFloat(zone.style.left))/parseFloat(zone.style.width);
   if(!(progress>.38&&progress<.62))return false;
   document.querySelector('#hit').click();return true
  })
 }
 async function finish(choice,peek,restore=false){
  await child.waitForSelector('.board');
  if(peek){
   await hit('peek');await child.waitForSelector('.basket.up');
   await child.waitForSelector('.basket.up',{state:'hidden'})
  }
  const {board}=await state();
  for(const food of ['rice','egg']){
   for(const [i,id] of board.entries())if(id===food)await child.locator('[data-pos="'+i+'"]').click();
   await child.waitForSelector('[data-need="'+food+'"].got');
   if(restore&&food==='rice'){
    await exit();await open(profile,'resume');
    assert.deepEqual((await state()).board,board);
    await child.waitForSelector('[data-need="rice"].got')
   }
  }
  await hit('toStove');await hit('next');await step(0);
  await timeHit();await child.waitForTimeout(620);await timeHit();await step(1);
  for(let i=0;i<7;i++)await hit('hit');
  await step(2);
  if(restore){
   await exit();await open(profile,'resume');await step(2);
   assert.equal((await state()).perfect,2)
  }
  await hit('hit');await step(3);
  for(let i=0;i<3;i++){await timeHit();await child.waitForTimeout(900)}
  await step(4);await hit('hit');
  if(choice)for(let i=15;i<=23;i++)await hit('next');
  else {await hit('skip');await hit('skipNow')}
  const score=peek?98:100;
  await message({type:'finish',score,choice,peek,deductions:{peek:peek?2:0,basket:0,accuracy:0,heat:0}});
  const saved=await read(key(profile));
  assert.equal(saved.state.completed,true);
  assert.equal(saved.state.perfect,5);
  assert.equal(saved.record,score);
  console.log('PASS profile',profile,choice||'quick',{score,peek})
 }

 await open(null);
 await hit('start');await hit('next');await hit('mute');
 const independent=await read('chuka.ep01.game.v1');
 const audio=await read('chuka.ep01.audio.1');
 assert.equal(independent.state.line,'s02');assert.equal(audio.master,false);
 await open(0,'story',{music:0,voice:0,fx:0});
 await checkSound(false,false,false);assert.equal((await state()).line,'s01');
 for(let i=1;i<=3;i++)await hit('next');
 await hit('a01');await exit();
 await open(1,'resume',{music:0});await checkSound(false,true,true);
 assert.equal((await state()).line,'s01');
 await hit('next');await exit();
 await open(2,'quick');await checkSound(true,true,true);
 assert.equal((await state(0)).line,'a01');assert.equal((await state(1)).line,'s02');
 await finish('',false);
 // Keep the host open after completion so the result-screen exit is also exercised.
 await page.evaluate(()=>{messages.length=0});await exit(false);
 await open(0,'resume',{voice:0});await checkSound(true,false,true);
 assert.equal((await state()).line,'a01');
 for(let i=0;i<3;i++)await hit('next');
 await hit('remember');
 for(let i=0;i<4;i++)await hit('next');
 await finish('a01',true,true);
 await page.setViewportSize({width:390,height:844});
 await open(1,'story',{fx:0});await checkSound(true,true,false);
 assert.equal((await state()).line,'s01');
 for(let i=1;i<=3;i++)await hit('next');
 await hit('a02');await hit('skip');await hit('skipNow');
 await finish('a02',false);
 await open(2,'resume');assert.equal((await state()).line,'s01');
 assert.equal((await state(0)).completed,true);assert.equal((await state(1)).completed,true);
 assert.deepEqual(await read('chuka.ep01.game.v1'),independent);
 assert.deepEqual(await read('chuka.ep01.audio.1'),audio);
 assert.deepEqual(errors,[]);
 console.log('PASS independent saves, audio flags, both exits, story, resume, quick and mobile')
}
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{await check(browser)}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
