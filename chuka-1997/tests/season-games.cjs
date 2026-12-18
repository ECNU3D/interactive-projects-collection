// Run in chuka-1997 with node tests/season-games.cjs [--shots] [--repeat=2].
// This harness mounts the actual game modules in isolated, offline Chrome pages.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {chromium}=require(require.resolve('playwright',{paths:[__dirname,path.resolve(__dirname,'../../tiangong')]}));
const root=path.resolve(__dirname,'..'),temp=path.join(root,'.cache/season');
const output=path.join(temp,'games.html');
const shots=process.argv.includes('--shots');
const repeats=Math.max(1,Number(process.argv.find(x=>x.startsWith('--repeat='))?.split('=')[1]||1));
fs.mkdirSync(temp,{recursive:true});
function QA(){
 const root=document.querySelector('main');
 const episodes=window.Arcs.slice().sort((a,b)=>a.n-b.n);
 let controller,last;
 const marks=()=>[...root.querySelectorAll('[data-act]')];
 const capture=()=>{
  if(!last)return;
  last.width=Math.max(last.width,root.scrollWidth-root.clientWidth);
  last.height=Math.max(last.height,root.scrollHeight);
  last.buttons=Math.max(last.buttons,marks().length);
 };
 function begin(n){
  controller?.destroy();
  const episode=episodes.find(e=>e.n===n);
  last={n,task:episode.task,score:0,history:[],tips:[],wins:[],height:0,width:0,buttons:0,actions:0};
  controller=window.MiniGame({
   root,episode,testing:true,
   message:(text,type)=>{last.tips.push([text,type])},
   update:score=>{last.score=score;last.history.push(score)},
   win:score=>last.wins.push(score)
  });
  capture();
  if(last.score!==100||!last.buttons||!root.textContent.trim())throw Error('empty round '+n);
  if(root.innerHTML.includes('undefined')||root.innerHTML.includes('NaN'))throw Error('invalid content '+n);
  return last
 }
 root.addEventListener('click',e=>{
  if(!last||root.inert)return;
  last.actions++;
  const node=e.target.closest('[data-act]');
  const {x,y,width,height}=node.getBoundingClientRect();
  const top=document.elementFromPoint(x+width/2,y+height/2);
  if(!top||!node.contains(top))throw Error('EP'+last.n+' covered action '+node.dataset.act);
 },true);
 root.addEventListener('click',()=>queueMicrotask(capture));
 window.qa={
  list:episodes.map(e=>e.n),begin,
  async lifecycle(){
   const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
   let score=0,won=0,count=0,scheduled=false;
   const episode={n:0,game(c){
    c.render(c.btn('ok','出锅')+c.btn('again','失误'));
    c.hint('测试提示');
    c.on(a=>a==='ok'?c.win(2):c.miss('测试失误',7));
    c.every(()=>count++,15);
    c.later(()=>scheduled=true,50);
   }};
   const mount=()=>window.MiniGame({root,episode,update:n=>score=n,win:n=>won=n});
   const a=mount();
   if(a.solve)throw Error('solver exposed');
   a.pause(true);a.hint();await wait(90);
   if(score!==100||count||scheduled)throw Error('timers run while paused');
   a.pause(false);await wait(90);
   if(!count||!scheduled)throw Error('timers did not resume');
   a.hint();marks()[1].click();
   if(score!==88)throw Error('incorrect hint or miss deduction');
   marks()[0].click();
   if(score!==86||won!==86)throw Error('incorrect additional penalty');
   const b=mount();
   for(let i=0;i<12;i++)b.hint();
   if(score!==95)throw Error('repeated identical hint charged twice');
   for(let i=0;i<6;i++)marks()[1].click();
   marks()[1].click();marks()[0].click();
   if(score!==60||won!==60)throw Error('score floor failed');
   count=0;scheduled=false;
   const stale=mount(),live=mount();
   stale.destroy();stale.hint();
   if(score!==100||marks().length!==2)throw Error('stale instance affected replay');
   live.destroy();await wait(90);
   if(count||scheduled||root.childNodes.length)throw Error('timers run after destroy');
  },
  async ready(){
   const imgs=[...root.querySelectorAll('img')];
   await Promise.all(imgs.map(i=>i.decode()));capture();
  },
  async play(useHint){
   controller.pause(true);
   const frozen=root.innerHTML;
   marks().find(b=>!b.disabled)?.click();
   if(frozen!==root.innerHTML||last.score!==100)throw Error('pause did not freeze input');
   controller.pause(false);
   if(useHint){
    const tip=controller.hint();
    if(last.score!==95||!tip||/undefined|NaN/.test(tip))throw Error('invalid hint: '+tip);
   }
   await controller.solve();
   capture();
   const expected=useHint?95:100;
   if(last.wins.length!==1||last.wins[0]!==expected||last.score!==expected)throw Error('score '+last.score+' '+JSON.stringify(last.tips));
   const count=last.history.length;
   controller.hint();marks()[0]?.click();
   if(last.history.length!==count||last.wins.length!==1)throw Error('duplicate completion');
   controller.destroy();
   if(root.childNodes.length)throw Error('destroy failed');
   return last
  },
  info:()=>last
 }
}
fs.writeFileSync(output,`<!doctype html><html lang="zh-CN">
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<base href="../../season/"><link rel="stylesheet" href="engine.css">
<link rel="stylesheet" href="hands-a.css"><link rel="stylesheet" href="hands-b.css"><link rel="stylesheet" href="hands-c.css">
<style>body{margin:0;padding:18px;background:radial-gradient(ellipse at top,#203531,#101b1a);min-height:380px}</style>
<main></main><script>window.Arcs=[]</script><script src="book.js"></script>
<script src="engine.js"></script><script src="arc-a.js"></script><script src="arc-b.js"></script>
<script src="arc-c.js"></script><script>(${QA.toString()})();</script></html>`);
async function run(browser,width){
 const p=await browser.newPage({viewport:{width:width+36,height:660},deviceScaleFactor:1,isMobile:width<400,hasTouch:width<400});
 await p.context().setOffline(true);
 const errors=[],rounds=[];
 p.on('pageerror',e=>errors.push(e.message));
 p.on('requestfailed',r=>{if(r.failure()?.errorText!=='net::ERR_ABORTED')errors.push(r.url())});
 await p.goto(pathToFileURL(output).href);
 const list=await p.evaluate(()=>window.qa.list);
 assert.deepEqual(list,Array.from({length:51},(_,i)=>i+2));
 await p.evaluate(()=>window.qa.lifecycle());
 for(let pass=0;pass<repeats;pass++){
  for(const n of list){
   try{
    await p.evaluate(n=>window.qa.begin(n),n);
    if(!pass){
     await p.evaluate(()=>window.qa.ready());
     if(shots)await p.locator('main').screenshot({path:path.join(temp,'game-'+width+'-'+n+'.jpg'),quality:85})
    }
    const r=await p.evaluate(async hint=>{
     let timeout;
     try{return await Promise.race([window.qa.play(hint),new Promise((_,reject)=>timeout=setTimeout(()=>reject(Error('timeout')),22000))])}
     finally{clearTimeout(timeout)}
    },(pass+(width<400?1:0))%2===1);
    rounds.push(r);
    if(r.width>1)errors.push('overflow '+n+' +'+r.width+' px');
   }catch(e){
    errors.push('EP'+n+' '+e.message.slice(0,280));console.error(width,n,e.message.slice(0,280));
   }
  }
 }
 const regular=rounds.filter(r=>r.height>350);
 console.log(width,'px',rounds.length,'games',rounds.reduce((s,r)=>s+r.actions,0),'actions. Taller than 350px:',regular.map(r=>r.n+'='+r.height).join(' '));
 fs.writeFileSync(path.join(temp,'report-'+width+'.json'),JSON.stringify({rounds,errors},null,2));
 await p.close();
 return errors
}
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 try{
  const out=await Promise.all([298,615].map(width=>run(b,width)));
  assert.deepEqual(out,[[],[]]);
  console.log('PASS. All 51 mini-games won at desktop and mobile widths, with maximum and hint-adjusted scores.')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

