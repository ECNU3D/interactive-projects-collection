// Offline end-to-end regression. No preload, save editing or direct game calls.
const path=require('node:path'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict');
const {chromium}=require(require.resolve('playwright',{paths:[__dirname,path.resolve(__dirname,'../../../tiangong')]}));
const url=pathToFileURL(path.resolve(__dirname,'../../和平星大作战.html')).href;
const walks=[['s',1264,'d',960],['w',1632,'a',1008],['w',2928,'a',3168],['w',3216,'d',3216],['w',4816,'d',1008]];
(async()=>{
 const {episodeFilm}=await import('../src/season/hiddenFilm.js');
 const {starCount}=await import('../src/season/story.js');
 const routes=Object.assign({},...await Promise.all(['early','middle','late','finals'].map(async id=>(await import('./season/'+id+'.js')).default)));
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']});
 const touch=process.argv.includes('phone');
 const p=await browser.newPage({viewport:touch?{width:390,height:844}:{width:1100,height:724},hasTouch:touch,isMobile:touch});
 const errors=[];
 p.on('pageerror',e=>errors.push(e.stack));
 p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('Unexpected network request: '+r.url())});
 p.setDefaultTimeout(11000);
 const read=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('kabu-peace-v1')||'{}'));
 const ready=()=>p.waitForFunction(()=>document.getElementById('loading').hidden);
 const click=s=>touch?p.tap(s):p.click(s);
 const clock=()=>p.evaluate(()=>Number(document.getElementById('mission').dataset.time));
 const done=()=>p.evaluate(()=>!document.getElementById('missionWin').hidden||!!document.querySelector('#seriesPop[open][data-kind=win]'));
 async function advance(ms){while(ms>0){const dt=Math.min(96,ms);await p.clock.fastForward(dt);ms-=dt}}
 async function walk(k,ms){await p.keyboard.down(k);await advance(ms);await p.keyboard.up(k);await advance(192)}
 let current=0;
 try{
   await p.clock.install({time:new Date('2026-12-14T05:00:00Z')});
   await p.goto(url);await ready();
   await p.clock.pauseAt(new Date('2026-12-14T05:01:00Z'));await advance(192);
   for(const [i,[k,ms,l,ls]] of walks.entries()){
     if(i){
       await p.keyboard.press('Escape');await advance(96);
       await p.click('#secondary',{force:true});await advance(96);
     }
     await walk(k,ms);
     assert.equal((await read()).films?.length||0,i);
     await walk(l,ls);
     assert.deepEqual((await read()).films,Array.from({length:i+1},(_,j)=>j));
   }
   assert((await read()).badges.includes('town'));
   await p.clock.resume();await p.reload();await ready();
   await click('#storyBtn');
   for(let n=1;n<=52;n++){
     current=n;
     assert.equal(await p.getAttribute('.epTile[aria-current=step]','data-episode'),String(n));
     await click('#storyStart');
     const r=await p.locator('#mission').boundingBox();
     const a={
       time:clock,done,wait:ms=>p.waitForTimeout(ms),
       async at(t){await p.waitForFunction(sec=>+document.getElementById('mission').dataset.time>=sec||!document.getElementById('missionWin').hidden,t)},
       async tap(x,y){
         const x0=r.x+r.width*x/960,y0=r.y+r.height*y/540;
         if(touch)await p.touchscreen.tap(x0,y0);
         else await p.mouse.click(x0,y0);
       }
     };
     const reel=episodeFilm.findIndex(f=>f.no===n);
     if(reel!==-1){
       const {x,y}=episodeFilm[reel];await a.tap(x,y);
       assert((await read()).films.includes(5+reel));
     }
     await routes[n](a);
     await p.waitForSelector('#storyNext');
     assert.equal((await read()).story.length,n);
     assert.equal(await p.textContent('#nStars'),starCount(n)+' / 13');
     if(n%13===0)console.log('PASS episode',n,'stars',starCount(n),'reels',(await read()).films.length);
     await click('#storyNext');
   }
   await p.waitForSelector('#seriesEnd');await click('#stAwards');await click('#filmTab');
   assert.equal(await p.locator('.roll.lit').count(),13);
   await click('.wholeCast');assert.equal(await p.locator('.groupShot img').count(),20);
   await click('#hideBook');await click('#stHome');
   await p.reload();await ready();
   const state=await read();
   assert.deepEqual([state.films.length,state.story.length,state.unassisted.length],[13,52,52]);
   for(const badge of ['town','lens','cast','snow','mind','zodiac'])assert(state.badges.includes(badge));
   await click('#storyBtn');await p.waitForSelector('#seriesEnd');assert.equal(await p.locator('.endRow [data-rig]').count(),10);
   assert.deepEqual(errors,[]);console.log('PASS all 52 episodes and 13 reels in one save, ending and gallery survived reload');
 }catch(e){console.error('Episode',current,await clock().catch(()=>null),errors);throw e}
 finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
