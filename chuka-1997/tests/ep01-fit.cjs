// node tests/ep01-fit.cjs — exercise the shipped, offline page in a clean profile.
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require(require.resolve('playwright',{paths:[__dirname,path.resolve(__dirname,'../../tiangong')]}));
const url=pathToFileURL(path.resolve(__dirname,'../ep01/index.html')).href;
const sizes=[[320,480],[320,568],[360,640],[390,844],[430,932],[568,320],[667,375],[844,390],[768,1024],[820,640],[1280,720]];

async function play(browser){
 const p=await browser.newPage({viewport:{width:320,height:568},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.context().setOffline(true);
 p.setDefaultTimeout(7000);
 const state=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('chuka.ep01.game.v1')).state);
 const tap=key=>p.locator('[data-do="'+key+'"]').tap();
 const wait=i=>p.locator('.cook[data-step="'+i+'"]').waitFor();
 async function fit(scene){
  for(const [width,height] of sizes){
   await p.setViewportSize({width,height});
   const issues=await p.evaluate(async()=>{
    await document.fonts.ready;
    await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
    const rects=[...document.querySelectorAll('#place,#brand,.tools,.storyControls,.featured,.speech,.mission,.board,.marketBar,#resultHint,.recipeSteps,.stepHeading,#bowl,.cookControls,.resultText,.resultPic')].filter(el=>el.getClientRects().length);
    const bad=[],name=el=>el.id||el.className;
    for(const [i,el] of rects.entries()){
     const a=el.getBoundingClientRect();
     if(a.x<-.5||a.y<-.5||a.right>innerWidth+.5||a.bottom>innerHeight+.5)bad.push('outside '+name(el));
     for(const other of rects.slice(i+1)){
      const b=other.getBoundingClientRect();
      if(Math.min(a.right,b.right)-Math.max(a.x,b.x)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.y,b.y)>1)bad.push(name(el)+' overlaps '+name(other));
     }
    }
    for(const el of document.querySelectorAll('#game button:enabled')){
     const r=el.getBoundingClientRect();
     if(!r.width||!r.height)continue;
     if(!el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))bad.push('cannot tap '+el.dataset.do);
    }
    return bad
   });
   if(issues.length)errors.push([scene,width,height,issues]);
  }
  await p.setViewportSize({width:360,height:640});
 }
 await p.goto(url);
 await tap('start');
 for(let i=0;i<3;i++)await tap('next');
 await fit('choice');
 await tap('a01');await tap('next');await tap('next');
 await fit('dish');
 await tap('skip');await tap('skipNow');
 await fit('market');
 const {board}=await state();
 for(const food of ['pea','prawn','egg','rice']){
  for(const [i,id] of board.entries())if(id===food)await p.keyboard.press(String(i+1));
 }
 await fit('ready');
 await tap('toStove');await tap('next');await wait(0);await fit('eggs');
 // Real pointer press in the red, held through lock expiry, consumes only one trial.
 const r=await p.locator('#hit').boundingBox();
 await p.mouse.move(r.x+r.width/2,r.y+r.height/2);
 const timeHit=good=>p.waitForFunction(good=>{
  const x=parseFloat(document.querySelector('#needle').style.left);
  const z=document.querySelector('#zone').style;
  const d=Math.abs((x-parseFloat(z.left))/parseFloat(z.width)-.5);
  if(good?d<.08:d>.8){document.querySelector('#hit').click();return true}
 },good);
 await p.waitForFunction(()=>parseFloat(document.querySelector('#needle').style.left)<9);
 await p.mouse.down();await p.waitForTimeout(450);await p.mouse.up();
 assert.equal((await state()).trials,1);assert.equal((await state()).miss,0);
 await p.reload();await tap('resume');
 assert.equal((await state()).trials,1);
 await timeHit(false);await p.waitForTimeout(380);
 assert.equal((await state()).trials,2);assert.equal((await state()).miss,0);
 await timeHit(false);await p.waitForTimeout(380);
 assert.equal((await state()).miss,1);
 await timeHit(true);await p.waitForTimeout(570);await timeHit(true);
 await wait(1);await fit('mix');
 await p.keyboard.down('Space');await p.waitForTimeout(340);await p.keyboard.up('Space');
 const stir=(await state()).stir;
 assert(stir>0&&stir<1);
 await p.reload();await tap('resume');await wait(1);
 assert.equal((await state()).stir,stir);
 await p.keyboard.down('Space');await wait(2);await p.keyboard.up('Space');
 await fit('pan');
 const bowl=p.locator('#bowl');
 await bowl.dragTo(p.locator('.recipeSteps'));
 assert.equal((await state()).step,2);
 await bowl.dragTo(p.locator('#bench'));
 await wait(3);await fit('toss');
 for(let i=0;i<3;i++){await timeHit(true);await p.waitForTimeout(895)}
 await wait(4);await fit('serve');
 assert.equal((await state()).perfect,5);
 await tap('hit');await fit('dish-right');
 await tap('skip');await tap('skipNow');await fit('results');
 assert.equal(await p.locator('.grade strong').textContent(),'98');
 assert.deepEqual(errors,[]);
 console.log('PASS ep01 fit',sizes.length,'sizes, keyboard, trials, pointer timing, cancel, resume and score');
}
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 try{await play(b)}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
