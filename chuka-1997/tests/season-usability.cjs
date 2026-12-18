// Interaction regressions found on the season playthrough, in disposable profiles.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url');
const {chromium}=require(require.resolve('playwright',{paths:[__dirname,path.resolve(__dirname,'../../tiangong')]}));
const url=process.env.SEASON_URL||pathToFileURL(path.resolve(__dirname,'../season/index.html')).href;
const shots=path.resolve(__dirname,'../.cache/season/results');
fs.mkdirSync(shots,{recursive:true});
async function inspect(browser){
 const p=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
 if(url.startsWith('file:'))await p.context().setOffline(true);
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(()=>{window.__SEASON_TEST__=true});
 p.setDefaultTimeout(6500);await p.goto(url);
 const key=id=>p.locator('button[data-op="'+id+'"]').first();
 const go=async id=>key(id).tap();
 const done=async()=>{await p.evaluate(()=>testBoard());await key('skip').waitFor();await go('skip');await p.waitForSelector('.result')};
 const photo=async name=>{
  await p.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(i=>i.decode()))});
  await p.screenshot({path:path.join(shots,name+'.jpg'),quality:88})
 };
 const checkVisible=async loc=>{
  const r=await loc.boundingBox(),{height,width}=p.viewportSize();
  assert(r&&r.x>=0&&r.y>=0&&r.x+r.width<=width+1&&r.y+r.height<=height+1,JSON.stringify([loc.toString(),r,p.viewportSize()]))
 };
 await go('cinema');await go('watch:6');await go('skipfilm');
 assert.match(await key('watch:6').innerText(),/未看完/);
 await go('watch:6');await p.waitForSelector('.films',{timeout:13000});assert.match(await key('watch:6').innerText(),/已看完/);
 await go('home');await p.reload();await go('cinema');assert.match(await key('watch:6').innerText(),/已看完/);await go('home');
 console.log('PASS only finished films count after reload');
 await go('settings');for(const k of ['voice','music','fx','films'])await go('set:'+k);await go('close');await go('list:1');
 await go('quick:1');const frame=await (await p.waitForSelector('#first')).contentFrame();
 await frame.locator('#peek').tap();
 const labels=await frame.locator('.basket').evaluateAll(xs=>xs.map(x=>x.getAttribute('aria-label')));
 assert.equal(await frame.locator('.basket:disabled').count(),8);
 await frame.waitForSelector('.basket.up',{state:'hidden'});
 const result=await frame.evaluate(labels=>{
  const cards=[...document.querySelectorAll('.basket')];
  for(const key of ['鸡蛋','白米饭'])labels.forEach((s,i)=>{if(s.includes(key))cards[i].click()});
  return !!document.querySelector('[data-do=toStove]')
 },labels);
 assert(result,'second pair ignored');
 await frame.locator('[data-do="pause"]').tap();await frame.locator('[data-do="home"]').tap();
 console.log('PASS rapid 4-click basket sequence');
 await go('list:2');await go('quick:2');assert(await p.locator('[data-act="pan"]').isDisabled());
 await go('pause');await go('leave');await go('chap:5');await go('list:17');await go('enter:17');
 await go('next');const checkpoint=await p.locator('.dialogue p').innerText();
 await go('pause');await go('leave');await go('chap:12');await go('list:52');await go('enter:52');
 await photo('wide-story');
 for(const size of [[320,568],[360,640],[390,844],[568,320],[667,375],[844,390],[1024,768]]){
  await p.setViewportSize({width:size[0],height:size[1]});
  await checkVisible(key('next'));await checkVisible(key('mute'));await checkVisible(p.locator('.dialogue p'))
 }
 await p.setViewportSize({width:844,height:390});
 while(await key('next').count())await go('next');
 await photo('wide-choice');await checkVisible(key('pick:1'));
 await p.setViewportSize({width:320,height:568});await photo('small-choice');await checkVisible(key('pick:0'));
 await go('pick:0');await go('skip');
 await go('pause');await go('leave');await p.reload();await go('list:52');await go('chap:5');await go('list:17');await go('resume');
 assert.equal(await p.locator('.dialogue p').innerText(),checkpoint);
 console.log('PASS portrait / landscape controls, independent in-progress episodes, reload');
 while(await key('next').count())await go('next');
 await go('pick:0');await go('skip');await p.locator('button[data-act="set"]').tap();
 await go('hint');await go('hint');assert.equal(await p.locator('#score').innerText(),'91');
 await done();assert.match(await p.locator('.loss-summary').innerText(),/新提示 −5.*操作扣分 −4/);await photo('score');
 await go('branch:17');await key('pick:1').waitFor();assert.match(await key('pick:0').innerText(),/已看/);assert.match(await key('pick:1').innerText(),/未看/);
 await go('pick:1');await go('skip');await done();assert.match(await p.locator('.recap').innerText(),/回应 2\/2/);
 await go('list:17');await go('filter:perfect');
 assert.equal(await key('list:17').count(),0);
 await go('filter:all');await go('list:16');await go('quick:16');assert.match(await p.locator('.brief img').getAttribute('src'),/16.jpg/);
 await go('pause');await go('leave');await go('chap:10');await go('list:45');await go('quick:45');
 assert.match(await p.locator('.brief img').getAttribute('src'),/09.jpg/);
 await go('pause');await go('leave');await go('chap:12');await go('list:52');await go('resume');
 await p.setViewportSize({width:390,height:844});await done();await photo('standing');
 assert.match(await p.locator('.season-summary').innerText(),/满分集数/);
 await go('target:branch');assert(await p.locator('button.sel[data-op="filter:branch"]').count());
 assert.deepEqual(errors,[]);console.log('PASS hint pricing, score explanation, alternate reply, filters, art, finale');await p.close()
}
(async()=>{const b=await chromium.launch({channel:'chrome'});try{await inspect(b)}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
