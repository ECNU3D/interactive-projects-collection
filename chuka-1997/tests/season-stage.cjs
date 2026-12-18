// Live story, cutaways and cooking desk in fresh profiles, no user saves.
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
const {chromium}=require(require.resolve('playwright',{paths:[__dirname,path.resolve(__dirname,'../../tiangong')]}));
const url=process.env.SEASON_URL||pathToFileURL(path.resolve(__dirname,'../season/index.html')).href;
async function check(b){
 const p=await b.newPage({viewport:{width:1366,height:768}});
 if(url.startsWith('file:'))await p.context().setOffline(true);
 const errors=[];p.on('pageerror',x=>errors.push(x.message));
 p.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
 await p.addInitScript(()=>{window.__SEASON_TEST__=true});
 await p.goto(url);p.setDefaultTimeout(6000);await p.waitForSelector('.hero-actions');
 const go=(...ops)=>p.evaluate(ops=>{for(const o of ops){
  const b=document.querySelector('[data-op="'+o+'"]');if(!b)throw Error('missing '+o+' '+document.title);b.click()
 }},ops);
 const shot=()=>p.locator('.dish-scene img').getAttribute('src');
 const enter=async n=>go('chap:'+await p.evaluate(n=>Book.episodes[n-1].chapter,n),'list:'+n,'enter:'+n);
 const leave=()=>go('pause','leave');
 const visit=await p.evaluate(()=>{
  let count=0;const panel=document.createElement('div');
  for(const e of Book.episodes.slice(1)){
   const blocks={b:e.before,x:e.choices[0].lines,y:e.choices[1].lines,m:e.mid,a:e.after};
   for(const [b,lines] of Object.entries(blocks))lines.forEach(([who],i)=>{
    const {html}=StoryStage.theatre(e,b,lines,i,false);
    panel.innerHTML=html;
    const names=[...panel.querySelectorAll('.speaker')].map(x=>x.dataset.name);
    if(names.length&&(new Set(names).size!==2||panel.querySelector('.speaking')?.dataset.name!==who))
     throw Error('cast '+e.n+b+i+' '+who+' '+names);
    if(e.n===16&&/[FP]24/.test(html))throw Error('spoiler 16');
    if(e.n===45&&i!==e.after.length-1&&html.includes('T02'))throw Error('spoiler 45');
    if(/undefined/.test(html))throw Error('shot '+e.n+b+i);
    count++
   });
   if(e.n===16&&/[FP]24/.test(StoryStage.notes(e,true)))throw Error('notes 16');
   if(e.n===52&&!StoryStage.notes(e,true).includes('F70'))throw Error('soup');
   if(StoryStage.notes(e,false).includes('>成品<'))throw Error('early reveal '+e.n)
  }
  return count
 });
 assert.equal(visit,572);
 await go('cinema','watch:15');await p.waitForFunction(()=>document.querySelector('video')?.currentTime>.34);
 await go('slow','hold');
 const status=()=>p.evaluate(()=>{const v=document.querySelector('video');return [v.currentTime,v.paused,v.playbackRate]});
 const held=await status();assert.equal(held[1],true);assert.equal(held[2],.5);
 await p.waitForTimeout(300);assert.deepEqual(held,await status());
 await go('rewind');assert((await status())[0]<held[0]);
 await go('slow');assert.equal((await status())[2],1);await go('skipfilm','home');
 await go('settings','set:films','set:voice','set:music','close','list:1');
 await enter(8);
 assert(await p.locator('#air').isVisible());
 await go('settings','set:atmosphere','close');assert(!await p.locator('#air').isVisible());
 const sizes=[[1366,768],[960,650],[768,1024],[390,844],[320,568],[568,320],[667,375],[844,390]];
 async function bounds(kind){
  for(const [width,height] of sizes){
   await p.setViewportSize({width,height});
   const ok=await p.evaluate(kind=>{
    const box=s=>document.querySelector(s).getBoundingClientRect();
    const a=box(kind==='duet'?'.speaker':'.star-portrait'),b=box(kind==='duet'?'.speaker:last-child':'.dish-scene');
    const w=a.width>50&&b.width>50&&a.height>60&&b.height>40;
    const open=b.left>a.left+a.width*.56;
    const next=box('button[data-op="next"]');
    return w&&open&&next.bottom<=innerHeight+1?true:[a,b,next].map(r=>[r.x,r.y,r.width,r.height])
   },kind);
   assert.equal(ok,true,JSON.stringify({kind,width,height,ok}))
  }
 }
 await bounds('duet');
 await go('next','next','next','pick:0','next','next','next');
 assert.match(await shot(),/F09-flat/);await bounds('closeup');
 await go('zoom');assert.match(await p.locator('.enlarged img').getAttribute('src'),/F09-flat/);
 await go('close','next');await p.setViewportSize({width:375,height:812});
 assert.equal(await p.locator('.tray img').count(),4);
 await go('notes','sample:4');assert.match(await p.locator('.study img').getAttribute('src'),/P09/);
 assert(await p.locator('#board').evaluate(x=>x.inert));
 await go('close');assert.equal(await p.locator('#score').textContent(),'100');
 assert(!await p.locator('#board').evaluate(x=>x.inert));
 assert.equal(await p.evaluate(()=>testBoard()),100);await p.waitForSelector('.dialogue');assert.match(await shot(),/F09\.webp/);
 await go('skip','notes');assert.equal(await p.locator('.sample-list button').count(),7);
 await go('close','list:8');await enter(16);await go('skip','notes');
 assert(!/[FP]24/.test(await p.locator('.open-notes').innerHTML()));
 await go('close');await leave();await enter(51);await go('next');
 assert.deepEqual(await p.locator('.speaker').evaluateAll(xs=>xs.map(x=>x.dataset.name)),['扬士','赖贺']);
 await go('next');assert.equal(await p.locator('.speaking').getAttribute('data-name'),'赖贺');
 await go('skip');await p.evaluate(()=>testBoard());await p.waitForSelector('.dialogue');
 for(const id of ['F67','F66','F66','F68']){assert((await shot()).includes(id));await go('next')}
 assert.deepEqual(errors,[]);console.log('PASS',visit,'story shots · 8 viewports · film controls · kitchen notes · EP 8, 16, 51 reveals');await p.close()
}
(async()=>{const b=await chromium.launch({channel:'chrome'});try{await check(b)}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1})

