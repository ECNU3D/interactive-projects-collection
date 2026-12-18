// Optional browser integration test. Use a fresh temporary Chrome context per device.
const {chromium}=require(require.resolve('playwright',{paths:[__dirname,require('node:path').resolve(__dirname,'../../../tiangong')]}));
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const assert=require('node:assert/strict');
const file=pathToFileURL(path.resolve(__dirname,'../../和平星大作战.html')).href;
const oldSave={shards:[true,false,true],wins:3,mute:true,puzzle:{best:[2,0,0],hints:[0,1,0],stage:1,runs:[[],[1],[]]}};
async function test(browser,touch){
 const context=await browser.newContext({hasTouch:touch,isMobile:touch,viewport:touch?{width:390,height:844}:{width:1280,height:768}});
 try{
 const page=await context.newPage();
 const errors=[];page.on('pageerror',e=>errors.push(e.stack));
 page.setDefaultTimeout(8000);
 const save=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('kabu-peace-v1')));
 const hit=s=>touch?page.tap(s):page.click(s);
 const visible=s=>page.waitForSelector(s);
 const shot=async name=>{
   if(!process.env.CAMPAIGN_SHOTS)return;
   await page.waitForTimeout(335);
   await page.screenshot({path:path.join(process.env.CAMPAIGN_SHOTS,(touch?'phone-':'')+name+'.jpg'),quality:92});
 };
 await page.addInitScript(data=>{
   if(!sessionStorage.getItem('migration')){
     sessionStorage.setItem('migration','yes');
     localStorage.setItem('kabu-peace-v1',JSON.stringify(data));
     localStorage.setItem('other-app','unchanged');
   }
 },oldSave);
 await page.goto(file+'#story');await visible('#storyStart');
 assert.equal(await page.textContent('#nStars'),'0 / 13');
 await shot('season');
 await hit('#nextChapter');await hit('#storyStart');
 assert.match(await page.textContent('.epKicker'),/01/);
 await hit('#storyStart');await visible('#mission[data-episode="1"]');
 await page.keyboard.press('Escape');await visible('#stResume');await page.waitForTimeout(300);
 assert(await page.isVisible('#stResume'));
 const clock=()=>page.evaluate(()=>Number(document.getElementById('mission').dataset.time));
 const now=await clock();await page.waitForTimeout(160);assert.equal(await clock(),now);
 await page.keyboard.press('Escape');await page.waitForSelector('#seriesPop',{state:'hidden'});
 const tap=async(x,y)=>{
   const r=await page.locator('#mission').boundingBox();
   return (touch?page.touchscreen.tap.bind(page.touchscreen):page.mouse.click.bind(page.mouse))(r.x+x*r.width/960,r.y+y*r.height/540);
 };
 await hit('#stRetry');
 const a={
   tap, at:t=>page.waitForFunction(t=>Number(document.getElementById('mission').dataset.time)>=t,t),
   time:clock,wait:ms=>page.waitForTimeout(ms)
 };
 await (await import('./season/finals.js')).default[1](a);
 await visible('#storyNext');await shot('star-earned');await hit('#storyNext');
 const record=await save();assert.equal(record.story.length,1);
 const {story,badges,films,unassisted,...legacy}=record;assert.deepEqual(legacy,oldSave);
 assert.deepEqual(films,[]);assert.deepEqual(unassisted,[1]);assert.deepEqual([...badges].sort(),['clock','cup','league']);
 await hit('#stAwards');await visible('#collection');assert.equal(await page.locator('.hasAward').count(),3);
 await hit('#filmTab');await hit('.roll[data-roll="5"]');await hit('#revealNo');
 assert.match(await page.textContent('#bookPage'),/03/);await hit('#hideBook');
 await page.reload();await visible('#storyStart');
 assert.match(await page.textContent('.epKicker'),/02/);
 await hit('#storyStart');await tap(480,317);await visible('#missionNote');
 const note=await page.locator('#missionNote').boundingBox();
 const board=await page.locator('#mission').boundingBox();
 assert(note.y>=board.y+board.height);
 await shot('football-feedback');
 await hit('#stHint');await shot('hint');await hit('#stResume');await hit('#stMenu');await hit('#toMap');
 await hit('#castBook');assert.equal(await page.locator('.stCast figure').count(),20);await hit('#stClose');
 await hit('#stMenu');await hit('#stReset');await hit('#resetCancel');
 assert.deepEqual(await save(),record);
 await hit('#stReset');await hit('#resetConfirm');await visible('#storyBtn');
 assert.equal(await page.textContent('#storyCount'),'0/52');
 const fresh=await save();assert.deepEqual(fresh.story,[]);assert.deepEqual(fresh.badges,[]);assert.deepEqual(fresh.films,[]);assert.deepEqual(fresh.unassisted,[]);assert.equal(fresh.mute,true);assert.equal(fresh.wins,0);
 assert.equal(await page.evaluate(()=>localStorage.getItem('other-app')),'unchanged');
 await page.reload();await visible('#quest');await hit('#puzzleBtn');await visible('#opticName');await hit('#opticBack');
 await page.keyboard.press('t');await visible('#storyStart');await hit('#seriesBack');
 await hit('#race');await hit('#primary');await visible('#scoreboard');
 assert.deepEqual(errors,[]);
 console.log('PASS',touch?'phone':'desktop','migration, episode lock, pause, first win, resume, feedback, reset, return to both side games');
 }finally{await context.close()}
}
(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']});
 try{await test(b,false);await test(b,true)}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
