// Native mouse and touch drags in isolated Chrome. Run node tests/season-hands-c.cjs [--shots].
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require(require.resolve('playwright',{paths:[__dirname,path.resolve(__dirname,'../../tiangong')]}));
const temp=path.resolve(__dirname,'../.cache/season/hands-c'),file=path.join(temp,'board.html');
fs.mkdirSync(temp,{recursive:true});
fs.writeFileSync(file,`<!doctype html><html lang="zh-CN"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><base href="../../../season/">
<link rel="stylesheet" href="engine.css"><link rel="stylesheet" href="hands-c.css">
<body style="margin:26px;background:#112626"><main></main><script>window.Arcs=[]</script>
<script src="book.js"></script><script src="engine.js"></script><script src="arc-c.js"></script></html>`);

function mount(n){
 const episode=Arcs.find(e=>e.n===n),root=document.querySelector('main');
 window.result={n,score:0,win:[],pulses:[],height:0,overflow:0};
 window.capture=()=>{
  result.height=Math.max(result.height,root.scrollHeight);
  result.overflow=Math.max(result.overflow,root.scrollWidth-root.clientWidth)
 };
 let plan;
 window.ctrl=MiniGame({root,episode:{n,game(c){
  episode.game(c);
  if(n!==48)plan=c.solve()
 }},testing:true,update:v=>result.score=v,win:v=>result.win.push(v),
 pulse:(id,msg)=>{if(!Book.assets[id]||!msg)throw Error('Invalid pulse '+id);result.pulses.push(id)}});
 capture();return plan
}

async function test(browser,width){
 const touch=width===298;
 const page=await browser.newPage({viewport:{width:width+52,height:540},hasTouch:touch,isMobile:touch});
 const cdp=touch?await page.context().newCDPSession(page):null;
 const errors=[];
 page.setDefaultTimeout(3000);
 page.on('pageerror',e=>errors.push(e.message));
 await page.context().setOffline(true);
 await page.goto(pathToFileURL(file).href);
 const center=async selector=>{
  const b=await page.locator(selector).boundingBox();
  return [b.x+b.width/2,b.y+b.height/2]
 };
 let tip;
 const finger=(type,[x,y]=[])=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:x==null?[]:[{x,y}]});
 async function start(at){
  tip=await center(at);
  if(touch)return finger('touchStart',tip);
  await page.mouse.move(...tip);await page.mouse.down()
 }
 async function move(to){
  const end=typeof to==='string'?await center(to):[tip[0]+to[0],tip[1]+to[1]];
  if(touch)for(let k=1;k<=6;k++)await finger('touchMove',end.map((x,i)=>tip[i]+(x-tip[i])*k/6));
  else await page.mouse.move(...end,{steps:8});
  tip=end
 }
 const stop=()=>touch?finger('touchEnd'):page.mouse.up();
 async function drag(from,to,preview){
  await start(from);await move(to);
  // Settle the emulated finger so Chrome doesn't consume the next tap as a fling stop.
  if(touch)await page.waitForTimeout(125);
  if(preview)assert.equal(await page.locator(preview).count(),1,'Missing '+preview);
  await stop();await page.evaluate(()=>capture())
 }
 const shot=async n=>{
  if(process.argv.includes('--shots'))await page.locator('main').screenshot({path:path.join(temp,width+'-'+n+'.jpg'),quality:92})
 };
 const act=k=>'[data-act="'+k+'"]';
 async function tap(k){
  if(touch)await page.locator(act(k)).tap()
  else await page.locator(act(k)).click()
 }
 for(const n of [37,42,43,48,49,51,52]){
  const plan=await page.evaluate(mount,n);
  await shot(n);
  if(n===37){
   for(let j=0;j<8;j++){
    const code=await page.locator('.hc-hub .hc-bun').innerText();
    await drag('.hc-hub','[data-basket="'+'黑青朱白'.indexOf(code)+'"]','.hc-basket.hc-over')
   }
  }else if(n===42){
   await start('.hc-bean.on');
   for(const k of plan){
    await move(act(k));
    await page.waitForSelector(act(k)+'.on')
   }
   await stop()
  }else if(n===43){
   for(const k of plan.slice(0,-1)){
    const dir=+k<3?'hc-across':'hc-down';
    await drag('[data-thread="'+k+'"]:has([data-segment="0"])',dir==='hc-across'?[64,0]:[0,64]);
    assert.ok(await page.locator(act(k)).isDisabled())
   }
   await tap('lift')
  }else if(n===48){
   for(let j=0;j<4;j++){
    const line=await page.locator('.mini-note').first().innerText();
    const [,goal,wind]=line.match(/(\d+) 号窗.*?([+-]\d+)/);
    await drag('[data-star]','.hc-sky>div:has(.hc-window):nth-of-type('+(goal-wind)+') .hc-window','.hc-ready');
    await page.waitForFunction(j=>window.result.win.length||document.querySelector('.mini-note').textContent.includes('已送 '+(j+1)),j)
   }
  }else if(n===49){
   for(const k of plan.slice(0,-1))await drag('.hc-pot',k==='heat'?[0,-52]:'.hc-water',k==='heat'?null:'.hc-water.hc-over');
   await tap('cook')
  }else if(n===51){
   for(let i=0;i<6;i++)await drag(act(i),act('to'+Math.floor(i/2)),'.hc-stove[data-preview]');
   await tap('fire')
  }else if(n===52){
   await start(act('f0'));await move(act('f2'));await page.waitForSelector('.hc-plume0');
   await page.evaluate(()=>{ctrl.pause(true);ctrl.pause(false)});await stop();
   assert.equal(await page.locator('.hc-carry,.hc-over,.hc-full,.hc-plume0').count(),0);
   assert.equal(await page.locator('[data-act="f0"] .hc-feather').count(),3);
   const mid=plan.indexOf('serve');
   for(let i=0;i<mid;i+=2)await drag(act(plan[i]),act(plan[i+1]),'.hc-tray.hc-over');
   await shot('52-bird');await tap('serve');await shot('52-soup');
   for(const k of plan.slice(mid+1,-1))await drag(act(k),'.hc-soup','.hc-soup.hc-over');
   assert.equal(await page.locator('.hc-glow').count(),9);
   await tap('soup')
  }
  await page.waitForFunction(()=>window.result.win.length);
  const info=await page.evaluate(()=>{capture();return result});
  console.log(width,n,JSON.stringify(info));
  assert.deepEqual(info.win,[100]);assert.equal(info.score,100);assert.ok(info.pulses.length);
  assert.equal(info.overflow,0);assert.ok(info.height<=350);
  assert.deepEqual(errors,[])
 }
 // A blocked drag must incur exactly the original penalty. Enter still works after the drag.
 const blocked=await page.evaluate(mount,43);
 await drag(act(blocked[1]),+blocked[1]<3?[48,0]:[0,48]);
 assert.equal(await page.evaluate(()=>result.score),96);
 await page.locator(act(blocked[0])).press('Enter');
 assert.ok(await page.locator(act(blocked[0])).isDisabled());
 await page.evaluate(mount,52);
 await drag(act('f0'),act('f2'),'.hc-tray.hc-over');
 await drag(act('f0'),act('f2'),'.hc-tray.hc-full');
 assert.equal(await page.evaluate(()=>result.score),96);
 assert.equal(await page.locator('[data-act="f2"] .hc-feather').count(),1);
 assert.deepEqual(errors,[]);
 await page.close()
}
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{await Promise.all([298,615].map(width=>test(browser,width)))}
 finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
