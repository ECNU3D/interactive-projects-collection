// Navigation and reward layout in disposable profiles, no user save files.
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
const {chromium}=require(require.resolve('playwright',{paths:[__dirname,path.resolve(__dirname,'../../tiangong')]}));
const url=process.env.SEASON_URL||pathToFileURL(path.resolve(__dirname,'../season/index.html')).href;
const sizes=[[1440,900],[1280,720],[960,650],[768,1024],[390,844],[360,640],[320,568],[568,320],[667,375],[844,390]];
async function check(browser){
 const page=await browser.newPage({viewport:{width:1440,height:900},hasTouch:true,reducedMotion:'reduce'});
 const errors=[],overflow=[];
 if(url.startsWith('file:'))await page.context().setOffline(true);
 page.on('pageerror',e=>errors.push(e.message));
 page.setDefaultTimeout(6000);
 await page.addInitScript(()=>{window.__SEASON_TEST__=true});
 await page.goto(url+'?episode=37');
 const button=id=>page.locator('[data-op="'+id+'"]').first();
 const go=async id=>button(id).click();
 async function inspect(view,selector){
  for(const [width,height] of sizes){
   await page.setViewportSize({width,height});
   await page.evaluate(()=>document.fonts.ready);
   await page.evaluate(()=>new Promise(requestAnimationFrame));
   const issues=await page.evaluate(selector=>{
    const app=document.querySelector('#app'),bad=[];
    if(app.scrollWidth>app.clientWidth+1)bad.push('page width');
    for(const item of document.querySelectorAll('.chapter-tabs .sel,.entries .sel')){
     const a=item.getBoundingClientRect(),b=item.parentElement.getBoundingClientRect();
     if(a.left<b.left-1||a.right>b.right+1||a.top<b.top-1||a.bottom>b.bottom+1)bad.push('hidden selection '+item.dataset.op)
    }
    for(const el of document.querySelectorAll(selector)){
     const r=el.getBoundingClientRect();
     if(r.width<1||r.left<-.5||r.right>innerWidth+1||r.top<-.5||r.bottom>innerHeight+1)bad.push([el.dataset.op||el.className,Math.round(r.right),Math.round(r.bottom)])
    }
    return bad
   },selector);
   if(issues.length)overflow.push({view,width,height,issues});
   if(process.argv.includes('--shots')&&[320,390,568,844,1440].includes(width)){
    const file=path.resolve(__dirname,'../.cache/season/views',view+'-'+width+'.jpg');
    await page.evaluate(()=>Promise.all([...document.images].map(i=>i.decode())));
    await page.screenshot({path:file,quality:88})
   }
  }
  await page.setViewportSize({width:1440,height:900})
 }
 assert.equal(await page.locator('.chapter-tabs .btn').count(),12);
 await page.evaluate(()=>{Object.assign(Journey.state.prefs,{mute:true,films:false,atmosphere:false})});
 await inspect('list','.start-btns .btn,.mini-tabs .btn,.preview p');
 await page.keyboard.press('ArrowUp');assert(await button('enter:36').count());
 await page.keyboard.press('ArrowRight');assert(await button('enter:40').count());
 await page.setViewportSize({width:320,height:568});
 await go('chap:9');await go('list:39');
 assert(await page.locator('.entries .sel').evaluate(item=>item.getBoundingClientRect().bottom<=item.parentElement.getBoundingClientRect().bottom+1));
 await go('chap:10');
 await page.setViewportSize({width:390,height:844});
 await page.locator('.journey-chapter').last().tap();assert(await button('enter:46').count());
 await go('synopsis:46');await page.keyboard.press('ArrowLeft');assert(await page.locator('dialog[open]').count());
 await go('close');await go('chap:12');await go('list:52');await go('enter:52');
 await inspect('line','.dialogue p,.dialog-actions .btn,.story-header .btn');
 while(await button('next').count())await go('next');
 await inspect('choice','.choice,.dialogue p');
 await page.keyboard.press('2');assert.equal(await page.evaluate(()=>Journey.player.resume.choice),2);
 await go('pause');await go('leave');
 await inspect('resume','.start-btns .btn,.preview p,.mini-tabs .btn');
 await go('quick:52');await page.evaluate(()=>testBoard());await go('skip');
 await inspect('finale','.recall img,.score,.result-actions .btn');
 await go('list:52');await go('chap:4');await go('quick:9');
 await page.evaluate(()=>testBoard());await go('skip');
 await inspect('result','.result-actions .btn,.recall img,.score');
 await go('library');
 await inspect('gallery','.pagination .btn,.lib-tabs .btn');
 await page.keyboard.press('ArrowRight');assert.equal(await page.locator('.pagination span').textContent(),'2 / 6');
 await page.setViewportSize({width:390,height:844});
 const client=await page.context().newCDPSession(page);
 const touch=(type,x)=>client.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{x,y:240}]:[]});
 await touch('touchStart',70);await touch('touchMove',180);await touch('touchMove',260);await touch('touchEnd');
 await page.waitForFunction(()=>document.querySelector('.pagination span')?.textContent==='1 / 6');
 assert.equal(await page.locator('dialog[open]').count(),0);
 await go('lib:cast');await inspect('cast','.pagination .btn,.lib-tabs .btn');
 await go('home');await go('awards');await inspect('awards','.head .btn,.mini-tabs .btn');
 await go('home');await go('cinema');await inspect('cinema','.head .btn');
 assert.deepEqual(errors,[]);assert.deepEqual(overflow,[]);
 console.log('PASS',sizes.length,'viewports · chapter keys · branch keys · gallery swipe · results · collections');
 await page.close()
}
(async()=>{const browser=await chromium.launch({channel:'chrome'});try{await check(browser)}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1})
