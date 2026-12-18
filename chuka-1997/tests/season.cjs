// Runs the full campaign flow in a fresh browser. No production save or server dependency.
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
const {chromium}=require(require.resolve('playwright',{paths:[__dirname,path.resolve(__dirname,'../../tiangong')]}));
const url=process.env.SEASON_URL||pathToFileURL(path.resolve(__dirname,'../season/index.html')).href;
async function run(b,width,height,route){
 const page=await b.newPage({viewport:{width,height},reducedMotion:'reduce'}),errors=[];
 page.on('pageerror',x=>errors.push(x.message));
 page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())});
 await page.addInitScript(()=>{window.__SEASON_TEST__=true});
 await page.goto(url);
 // The portable "开始游戏.html" navigates to the game with a meta refresh.
 await page.waitForSelector('body[data-view="home"] .hero-actions');
 const result=await page.evaluate(async route=>{
  const $=s=>document.querySelector(s),wait=t=>new Promise(r=>setTimeout(r,t));
  function check(cond,msg){if(!cond)throw Error(msg+' '+document.title+' / '+document.body.dataset.view)}
  function go(key){const b=$('[data-op="'+key+'"]');check(b,key);b.click()}
  function valid(){
   check(!$('#app').innerText.includes('undefined'),'missing text');
   const bad=[...document.querySelectorAll('button:not([disabled])')].filter(b=>!b.closest('.tabs,.entries')&&b.clientWidth>0&&b.getBoundingClientRect().right>innerWidth+2);
   check(!bad.length,'overflow: '+bad.map(x=>x.innerText))
  }
  go('settings');for(const k of ['films','voice','music','fx'])go('set:'+k);go('close');
  // First episode has a separate full iframe playthrough in season-first.cjs.
  Journey.finish(1,100,1,false);Journey.finish(1,100,2,false);
  const logs=[];
  for(let n=2;n<=52;n++){
   if(n===2){go('list:1');go('list:2');go('enter:2')}
   else go('enter:'+n);
   const e=Book.episodes[n-1];
   check(document.body.dataset.view==='talk','bad episode');
   for(const [who,text]of e.before){check($('.dialogue p').textContent===text,who);go('next')}
   valid();go('pick:'+route);
   for(const [,text]of [...e.choices[route].lines,...e.mid]){
    check($('.dialogue p').textContent===text,text);go('next')
   }
   valid();go('pause');go('close');
   if(route===1){go('hint');check($('#score').textContent==='95','hint');go('retry')}
   check($('#board').clientWidth+1>=$('#board').scrollWidth,'board overflow');
   const points=await testBoard();check(points===100,'points');
   for(let i=0;i<130&&document.body.dataset.view==='game';i++)await wait(10);
   for(const [,text]of e.after){check($('.dialogue p').textContent===text,text);go('next')}
   valid();check($('.result'),'no result');
   const r=Journey.player.episodes[n];
   check(r.best===100&&r.choices===route+1&&r.runs===1,'bad record');
   logs.push(n)
  }
  const p=Journey.player,s=Journey.stats(p);
  check(s.stars===156&&s.count===52&&s.perfect===52,'bad total');
  check(s.dishes.length===70&&s.gear.length===3&&s.pantry.length===134,'bad collectibles');
  go('awards');valid();go('award:master');go('close');
  go('home');go('library');valid();go('detail:D09');check($('.stages').children.length===3,'variant');go('close');
  go('lib:cast');valid();go('lib:tools');valid();go('lib:pantry');valid();
  go('home');go('profiles');go('slot:1');check(!Journey.player.episodes[2],'isolation');
  go('profiles');go('slot:0');check(Journey.player.episodes[2].best===100,'lost save');
  const exported=Journey.export();Journey.state.slot=2;Journey.replace(JSON.parse(exported));
  check(Journey.stats(Journey.player).count===52,'import');
  // Exercise the remainder of the award conditions independent of the board UI.
  for(let i=2;i<=52;i++)Journey.finish(i,75,route?1:2,true);
  check(Journey.player.episodes[2].best===100,'best downgraded');
  Journey.state.slot=1;Journey.finish(2,66,1,true);Journey.finish(2,99,2,false);
  check(Journey.stats(Journey.player).unlocked.some(x=>x.id==='better'),'improvement');
  Journey.state.slot=2;Journey.save();
  const all=Journey.stats(Journey.player);
  check(all.unlocked.length===27&&all.both===52,'awards '+all.unlocked.length);
  return [logs.length,s.stars,s.dishes.length,s.pantry.length,all.unlocked.length]
 },route);
 await page.reload();assert.equal(await page.evaluate(()=>Journey.stats(Journey.player).count),52);
 assert.deepEqual(errors,[]);console.log(width,result);await page.close()
}
(async()=>{const b=await chromium.launch({channel:'chrome'});try{await Promise.all([run(b,1366,768,0),run(b,375,812,1)])}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
