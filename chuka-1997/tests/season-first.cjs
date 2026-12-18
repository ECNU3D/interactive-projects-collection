// node tests/season-first.cjs, optionally with SEASON_URL and SEASON_WIDTH.
// Uses real controls with no injected solver and no save edits, in a new browser context.
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require(require.resolve('playwright',{paths:[__dirname,path.resolve(__dirname,'../../tiangong')]}));
const url=process.env.SEASON_URL||pathToFileURL(path.resolve(__dirname,'../season/index.html')).href;
const width=Number(process.env.SEASON_WIDTH)||1440;

async function play(browser){
 const page=await browser.newPage({viewport:{width,height:width<600?844:900},isMobile:width<600,hasTouch:width<600});
 if(url.startsWith('file:'))await page.context().setOffline(true);
 page.setDefaultTimeout(15000);
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 const view=kind=>page.waitForSelector('body[data-view="'+kind+'"]');
 const press=button=>width<600?button.tap():button.click();
 const op=k=>press(page.locator('button[data-op="'+k+'"]'));
 const snapshot=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('chuka.52.campaign.v1')));
 const player=async n=>(await snapshot()).players[n];
 async function throughFilm(kind){
  await page.waitForSelector('body[data-view="film"],body[data-view="'+kind+'"]');
  if(await page.locator('video').count())await op('skipfilm');
  await view(kind)
 }
 async function slot(n){
  await view('home');await op('profiles');await op('slot:'+n);
  await view('home');assert.equal((await snapshot()).slot,n)
 }
 let frame;
 const doFirst=k=>press(frame.locator('button[data-do="'+k+'"]'));
 const childState=n=>frame.evaluate(n=>JSON.parse(localStorage.getItem('chuka.ep01.game.v1.profile.'+n)).state,n);
 const step=n=>frame.waitForSelector('.cook[data-step="'+n+'"]');
 async function embedded(n,mode){
  await throughFilm('first');
  frame=await (await page.waitForSelector('iframe#first')).contentFrame();
  await frame.waitForSelector('#game:not([data-scene="title"])');
  const params=new URL(frame.url()).searchParams;
  assert.equal(params.get('campaign'),'1');
  assert.equal(params.get('profile'),String(n));assert.equal(params.get('mode'),mode);
  assert.equal((await player(n)).resume.step,'first')
 }
 async function exitFirst(){
  await doFirst('pause');await doFirst('home');await view('list');
  assert.equal(await page.locator('#first').count(),0);
  await page.waitForSelector('button[data-op="resume"]')
 }
 async function timeHit(){
  // Watch the actual moving gauge and press only when the needle is centered.
  await frame.waitForFunction(()=>{
   const needle=document.querySelector('#needle'),zone=document.querySelector('#zone');
   if(!needle||!zone)return false;
   const x=(parseFloat(needle.style.left)-parseFloat(zone.style.left))/parseFloat(zone.style.width);
   if(!(x>.36&&x<.64))return false;
   document.querySelector('#hit').click();return true
  })
 }
 await page.goto(url);await view('home');
 await op('list:1');await view('list');await op('enter:1');
 await embedded(0,'story');
 assert.equal((await childState(0)).line,'s01');
 for(let i=0;i<3;i++)await doFirst('next');
 await doFirst('a01');for(let i=0;i<3;i++)await doFirst('next');
 await doFirst('remember');for(let i=0;i<4;i++)await doFirst('next');
 await doFirst('peek');
 await frame.waitForSelector('.basket.up:nth-child(8)');
 const visible=await frame.locator('.basket.up').evaluateAll(bs=>bs.map(b=>b.getAttribute('aria-label')));
 await frame.waitForSelector('.basket.up',{state:'hidden'});
 async function pair(name,id){
  const indexes=visible.flatMap((label,i)=>label.includes(name)?[i]:[]);
  assert.equal(indexes.length,2);
  for(const i of indexes)await press(frame.locator('[data-pos="'+i+'"]'));
  await frame.waitForSelector('[data-need="'+id+'"].got')
 }
 await pair('白米饭','rice');
 const saved=await childState(0);
 assert.equal(saved.picked,'a01');assert.equal(saved.peek,true);
 await exitFirst();await op('home');await slot(1);
 assert.deepEqual((await player(1)).episodes,{});
 await op('list:1');await op('quick:1');await embedded(1,'quick');
 await frame.waitForSelector('.board');
 const fresh=await childState(1);
 assert.deepEqual(fresh.matches,[]);assert.equal(fresh.peek,false);assert.equal(fresh.picked,'');
 await exitFirst();await op('home');await slot(0);
 await op('list:1');await op('resume');await embedded(0,'resume');
 assert.deepEqual(await childState(0),saved);
 await frame.waitForSelector('[data-need="rice"].got');
 await pair('鸡蛋','egg');
 console.log('PASS',width,'season selection, first episode, independent checkpoint, second profile quick mode and resume');

 await doFirst('toStove');await doFirst('next');await step(0);
 await timeHit();await frame.waitForTimeout(630);await timeHit();await step(1);
 for(let i=0;i<7;i++)await doFirst('hit');
 await step(2);await doFirst('hit');await step(3);
 for(let i=0;i<3;i++){await timeHit();await frame.waitForTimeout(930)}
 await step(4);await doFirst('hit');
 for(let i=15;i<=23;i++)await doFirst('next');
 await view('result');
 assert.equal(await page.locator('#first').count(),0);
 assert.equal(await page.locator('.result .score b').innerText(),'98');
 assert.match(await page.locator('.result .drops').innerText(),/灶火初燃/);
 const complete=await player(0);
 assert.deepEqual(complete.episodes[1],{best:98,runs:1,choices:1,noHint:false,improved:false});
 assert(complete.earned.first);assert.equal(complete.resume,null);
 assert.deepEqual((await player(1)).episodes,{});
 console.log('PASS',width,'episode 1 result, peek penalty, choice, achievement and stored score');

 await op('enter:2');await throughFilm('talk');
 for(let i=0;i<3;i++)await op('next');
 await op('pick:1');await op('next');
 const spoken=await page.locator('.dialogue p').innerText();
 const atChoice=await player(0);
 assert.equal(atChoice.resume.n,2);assert.equal(atChoice.resume.choice,2);
 await op('pause');await op('leave');
 if(await page.locator('body[data-view="list"]').count())await op('home');
 await slot(1);await op('resume');await embedded(1,'resume');
 assert.deepEqual(await childState(1),fresh);assert.equal((await childState(0)).completed,true);
 await exitFirst();await op('home');await slot(0);
 await page.reload();await view('home');await op('resume');await view('talk');
 assert.equal(await page.locator('.dialogue p').innerText(),spoken);
 assert.deepEqual((await player(0)).resume,atChoice.resume);
 console.log('PASS',width,'episode 2 dialogue, pause, profile switch, page reload and line-accurate resume');

 for(let i=0;i<3;i++)await op('next');
 await view('game');
 for(let i=0;i<6;i++){
  const tile=page.locator('#board [data-act="'+i+'"]');
  const count=Number((await tile.innerText()).match(/再捣\s*(\d+)\s*下/)[1]);
  for(let j=0;j<count;j++)await press(tile)
 }
 await press(page.locator('#board [data-act="pan"]'));
 await throughFilm('talk');
 for(let i=0;i<3;i++)await op('next');
 await view('result');
 const final=await player(0);
 assert.deepEqual(final.episodes[1],complete.episodes[1]);
 assert.equal(final.episodes[2].best,100);assert.equal(final.episodes[2].choices,2);
 assert(final.earned.pure);assert.equal(final.resume,null);
 assert.deepEqual((await player(1)).episodes,{});assert.equal((await player(1)).resume.n,1);
 assert.deepEqual(errors,[]);
 console.log('PASS',width,'episode 2 full challenge and score, episode 1 records retained, no script errors')
}
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{await play(browser)}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
