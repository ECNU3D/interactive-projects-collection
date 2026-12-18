// Offline score, seed, import and browser regression tests. Use a fresh browser profile.
'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
const {chromium}=require(require.resolve('playwright',{paths:[__dirname,path.resolve(__dirname,'../../tiangong')]}));
const url=process.env.SEASON_URL||pathToFileURL(path.resolve(__dirname,'../season/index.html')).href;
global.window=global;
require('../season/contest.js');
const C=Contest;
const day='2026-12-16',turn=(tool,base=100)=>({tool,base,ms:1200,hits:[2,2,2]});
function rules(){
 const c={limit:20},points=(tool,ms,base=100)=>C.points(c,{...turn(tool,base),ms});
 assert.equal(points(0,20000).total,124);
 assert.equal(points(0,20001).total,123);
 assert.equal(points(0,20001,95).total,108);
 assert.equal(points(1,40000).total,120);
 assert.equal(points(1,40001).total,113);
 assert.equal(points(2,40001,80).total,98);
 assert.equal(points(2,1,99).total,114);
 const duo=C.create('duo',0,1,day);
 duo.turns=[turn(0),turn(0,80),turn(1,89),turn(1),turn(2,60),turn(2)];
 assert.deepEqual(C.tally(duo).wins,[2,1]);assert.equal(C.tally(duo).outcome,1);
 assert.equal(C.read({active:{...duo,turns:[turn(0),turn(1),turn(1)]}}).active,null);
 assert.equal(C.read({active:{...duo,mode:'letter',turns:[],pool:'solo',targets:[1,2,-1]}}).active,null);
 assert.deepEqual(C.schedule(C.create('daily',2,5,day)),C.schedule(C.create('daily',0,0,day)));
 const games=new Set();
 for(const mode of ['daily','solo']){
  for(let i=0;i<750;i++){
   const d=new Date(Date.UTC(2026,0,i+1)).toISOString().slice(0,10);
   const m=C.create(mode,i%4,Math.floor(C.random(i)()*4294967296),d);
   m.turns=[turn(0,78),turn(2,95),turn(1)];
   const courses=C.schedule(m),code=C.encode(m),reply=C.decode(code.toLowerCase(),day);
   assert.equal(new Set(courses.map(c=>c.n)).size,3);
   assert(courses.every(c=>c.limit>0));
   courses.forEach(c=>games.add(c.n));
   assert.deepEqual(C.schedule(reply),courses.map((c,i)=>({...c,target:C.points(c,m.turns[i]).total})));
   assert.equal(C.decode(code.slice(0,-1)+(code.endsWith('Z')?'X':'Z'),day),undefined);
   assert.deepEqual(C.read({active:reply}).active,reply)
  }
 }
 console.log('PASS rules, persistence and 1,500 challenge codes over',games.size,'boards')
}
const sizes=[[320,568],[360,640],[390,844],[430,932],[568,320],[667,375],[844,390],[768,1024],[800,600],[1366,768]];
async function play(browser){
 const p=await browser.newPage({isMobile:true,hasTouch:true,reducedMotion:'reduce',viewport:{width:390,height:844}});
 p.setDefaultTimeout(6500);
 const errors=[];
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
 if(url.startsWith('file:'))await p.context().setOffline(true);
 await p.addInitScript(()=>window.__SEASON_TEST__=true);
 await p.goto(url);await p.waitForSelector('.home');
 const op=id=>p.locator('[data-op="'+id+'"]').first(),go=async(...keys)=>{for(const key of keys)await op(key).tap()};
 const cup=(...keys)=>go(...keys.map(k=>'cup:'+k));
 const solve=async()=>{await p.evaluate(()=>testBoard());await p.waitForSelector('.cup-hot')};
 const match=()=>p.evaluate(()=>Journey.player.contest.active);
 const best=()=>p.evaluate(()=>Journey.player.contest);
 const check=async(stage,selector)=>{
  for(const [width,height] of sizes){
   await p.setViewportSize({width,height});
   const bad=await p.evaluate(async selector=>{
    await document.fonts.ready;
    const bad=[];
    for(const el of document.querySelectorAll(selector)){
     const {x,y,width:w,height:h}=el.getBoundingClientRect();
     if(!w)continue;
     if(x< -1||x+w>innerWidth+1||y< -1||y+h>innerHeight+1||!el.contains(document.elementFromPoint(x+w/2,y+h/2))){
      bad.push([el.className,el.innerText,x,y,w,h])
     }
    }
    return bad
   },selector);
   assert.deepEqual(bad,[],stage+' '+width+'x'+height+' '+JSON.stringify(bad))
  }
  await p.setViewportSize({width:390,height:844})
 };
 await p.evaluate(()=>{
  Journey.state.prefs.mute=true;
  Journey.checkpoint({n:4,step:'game',i:0,choice:0,used:false,score:0});
  Math.random=Contest.random(1997)
 });
 await check('home','.home button');
 await cup('lobby');await check('roster','.cup-bar button,.cup-hall button');
 await cup('letter');await check('letter','.cup-hall button,#cup-code-in');await cup('start');
 assert.equal(await p.locator('#cup-code-in').getAttribute('aria-invalid'),'true');
 await cup('daily');await check('daily','.cup-hall button');
 await cup('solo','rival0','start');await check('prep','.cup-gear,.cup-go');
 const ticket=await match();
 await cup('gear2','cook');await check('board','.play-menu button,.cup-time,#board button');
 await go('hint','cup:pause');const carried=(await match()).cooking;
 assert.equal(carried.base,95);assert(carried.ms>0);
 await p.waitForTimeout(300);
 assert.equal((await match()).cooking.ms,carried.ms);
 await cup('lobby');await p.reload();await cup('lobby','resume');
 assert(await op('cup:gear0').isDisabled());
 await cup('cook');await go('hint');assert.equal(await p.locator('#score').innerText(),'95');
 await solve();await check('fire','.cup-hot button,.cup-gauge');
 await p.waitForFunction(()=>Math.abs(parseFloat(document.querySelector('.cup-needle').style.left)-48)<3);
 await p.keyboard.press('Space');
 assert.equal((await match()).fire.hits[0],4);
 await cup('pause');const pos=await p.locator('.cup-needle').getAttribute('style');
 await p.waitForTimeout(200);assert.equal(await p.locator('.cup-needle').getAttribute('style'),pos);
 await p.reload();await cup('lobby','resume');
 assert(await op('cup:steady').isDisabled());assert.equal((await match()).fire.hits[0],4);
 await cup('strike','strike');await check('score','.cup-winner button,.cup-scorecard');
 for(let i=0;i<2;i++){
  await cup('next');assert(await op('cup:gear2').isDisabled());await cup('cook');await solve();await cup('steady')
 }
 await check('final','.cup-winner button');
 const stats=await best();assert.equal(stats.played,1);assert.equal(stats.wins[0],1);
 assert(!stats.active);
 await cup('code0');
 const code=await p.locator('.cup-code').inputValue();
 assert.equal(C.decode(code,day).seed,ticket.seed);
 await go('close','cup:lobby','cup:letter');await p.fill('#cup-code-in',code);await cup('start');
 assert.deepEqual((await match()).targets,C.decode(code,day).targets);
 await cup('cook','pause','concede','zero');
 assert.equal((await match()).turns[0].base,0);
 await cup('lobby','retire','clear','duo','start');
 for(let i=0;i<6;i++){
  const m=await match(),s=C.side(m);
  assert.match(await op('cup:cook').innerText(),s===0?/红方/:/蓝方/);
  await cup('cook');
  const board=await p.locator('#board').innerText();
  if(i%2===0)global.lastBoard=board;else assert.equal(board,global.lastBoard);
  await solve();await cup('steady');
  if(i%2===0)assert.equal(await p.locator('.cup-scorecard').count(),0);
  if(i!==5)await cup('next')
 }
 const duo=(await best()).records[0];assert.equal(duo.outcome,0);
 assert.deepEqual(duo.sum,[358,358]);
 await cup('lobby','daily','start');
 for(let i=0;i<3;i++){
  await cup('cook');await solve();await cup('steady');
  if(i!==2)await cup('next')
 }
 assert.equal((await best()).daily.score,358);
 await cup('again');assert.equal((await match()).mode,'daily');
 const r=await p.evaluate(()=>{
  const backup=JSON.parse(Journey.export()),old=Journey.player;
  Journey.state.slot=1;const empty=Journey.player.contest.played;
  Journey.replace(backup);
  const fresh=Journey.player;
  const legacy=JSON.parse(Journey.export());delete legacy.player.contest;
  Journey.replace(legacy);
  return [empty,old.contest,fresh.contest,fresh.resume.n,Object.keys(old.episodes).length,Journey.player.contest]
 });
 assert.deepEqual(r,[0,r[1],r[1],4,0,C.blank()]);
 assert.deepEqual(errors,[]);
 console.log('PASS offline solo, hot-seat, daily, friend, profile isolation, pause, cold reload,',sizes.length,'viewports')
}
(async()=>{
 rules();const b=await chromium.launch({channel:'chrome'});
 try{await play(b)}finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1});