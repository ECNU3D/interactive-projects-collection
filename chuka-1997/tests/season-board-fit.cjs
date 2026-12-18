// Exercise the real campaign layout, including the score rail and long hints.
// No server, external assets or production saves are needed.
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require(require.resolve('playwright',{paths:[__dirname,path.resolve(__dirname,'../../tiangong')]}));
const url=process.env.SEASON_URL||pathToFileURL(path.resolve(__dirname,'../season/index.html')).href;
async function visit(browser,touch){
 const sizes=touch?[[320,568],[360,640],[390,844],[480,320],[568,320],[667,375],[844,390],[768,1024]]:[[800,600],[1024,768],[1366,768]];
 const p=await browser.newPage({hasTouch:touch,isMobile:touch,reducedMotion:'reduce'});
 const errors=[];
 p.on('pageerror',err=>errors.push(err.message));
 if(url.startsWith('file:'))await p.context().setOffline(true);
 await p.goto(url);
 await p.evaluate(async()=>{
  await document.fonts.ready;
  Object.assign(Journey.state.prefs,{mute:true,films:false,atmosphere:false});
  Math.random=Contest.random(1997);
  window.go=key=>{
   const b=document.querySelector('[data-op="'+key+'"]');
   if(!b)throw Error('Missing control '+key);
   b.click()
  };
  go('list:1')
 });
 for(const [width,height] of sizes){
  await p.setViewportSize({width,height});
  const problems=await p.evaluate(()=>{
   const issues=[],check=n=>{
    for(const sel of ['#app','#board','.play-menu','.brief']){
     const el=document.querySelector(sel);
     const dx=el.scrollWidth-el.clientWidth,dy=el.scrollHeight-el.clientHeight;
     if(dx>1||dy>1)issues.push([n,sel,dx,dy])
    }
    for(const el of document.querySelectorAll('#board [data-act],.play-menu .btn,.head .btn,.food')){
     const {width:w,height:h,x,y}=el.getBoundingClientRect();
     if(!w)continue; // The notebook folds into the header on short phones.
     if(!el.contains(document.elementFromPoint(x+w/2,y+h/2)))issues.push([n,'covered',el.outerHTML.slice(0,100)]);
     if(w<24||h<32)issues.push([n,'small',w,h])
    }
   };
   for(const {n,chapter} of Book.episodes.slice(1)){
    if(!document.querySelector('[data-op="list:'+n+'"]'))go('chap:'+chapter);
    go('list:'+n);go('quick:'+n);
    check(n);
    if(n===41)for(const i of [0,1])document.querySelector('[data-act="'+i+'"]').click();
    go('hint');check(n);
    go('pause');go('leave')
   }
   return issues
  });
  assert.deepEqual(problems,[],width+'x'+height+' '+JSON.stringify(problems.slice(0,5)))
 }
 await p.evaluate(()=>{go('chap:1');go('list:2');go('quick:2')});
 const tile=i=>p.locator('[data-act="'+i+'"]');
 if(touch){
  const session=await p.context().newCDPSession(p);
  const mark=()=>tile(0).innerText();
  const stroke=async dy=>{
   const rect=await tile(0).boundingBox();
   const x=rect.x+rect.width/2,y=rect.y+rect.height/2;
   const event=(type,touchPoints)=>session.send('Input.dispatchTouchEvent',{type,touchPoints});
   const count=async()=>Number((await mark()).match(/\d+/)?.[0]||0);
   const was=await count();
   await event('touchStart',[{x,y}]);
   await event('touchMove',[{x,y:y+dy}]);
   // Let the finger come to rest, so Chrome does not treat the next tap as
   // the gesture to cancel a kinetic scroll.
   await p.waitForTimeout(110);
   await event('touchEnd',[]);
   assert.equal(await count(),was-1);
   assert.equal(await p.locator('#score').innerText(),'100')
  };
  await p.setViewportSize({width:320,height:568});
  await stroke(6); // A natural shift of the thumb still counts as one tap.
  const rotated=await mark();
  await p.setViewportSize({width:568,height:320});
  assert.equal(await mark(),rotated);
  await p.locator('[data-op="retry"]').tap();
  await stroke(23); // A deliberate stroke must not produce an extra click.
  await p.locator('[data-op="pocket"]').tap();
  assert.equal(await p.locator('#board').evaluate(el=>el.inert),true);
  await p.locator('#modal [data-op="close"]').first().tap()
 }else{
  await p.keyboard.press('ArrowRight');
  assert(await tile(0).evaluate(el=>document.activeElement===el));
  await p.keyboard.press('ArrowRight');
  await p.keyboard.press('ArrowDown');
  assert(await tile(4).evaluate(el=>document.activeElement===el));
  const label=await tile(4).innerText();
  await p.keyboard.press('Enter');
  assert.notEqual(await tile(4).innerText(),label);
  await p.keyboard.press('Escape');
  await p.keyboard.press('ArrowLeft');
  assert(await p.locator('#modal').evaluate(el=>el.contains(document.activeElement)))
 }
 assert.deepEqual(errors,[]);
 console.log('PASS '+(touch?'touch and rotation':'keyboard and pause')+' / 51 boards × '+sizes.length+' viewports');
 await p.close()
}
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{await Promise.all([visit(browser,true),visit(browser,false)])}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
