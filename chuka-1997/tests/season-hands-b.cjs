// Offline interaction test: node tests/season-hands-b.cjs [--shots]
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require(require.resolve('playwright',{paths:[__dirname,path.resolve(__dirname,'../../tiangong')]}));
const temp=path.resolve(__dirname,'../.cache/season/hands-b'),file=path.join(temp,'board.html');
fs.mkdirSync(temp,{recursive:true});
fs.writeFileSync(file,`<!doctype html><html lang="zh"><meta charset="utf-8">
<base href="../../../season/"><link rel="stylesheet" href="engine.css"><link rel="stylesheet" href="hands-b.css">
<body style="margin:40px;background:#122628"><main></main>
<script>window.Arcs=[]</script><script src="book.js"></script><script src="engine.js"></script><script src="arc-b.js"></script></html>`);

function begin([n,width,fixedSoup=false]){
 const episode=Arcs.find(e=>e.n===n),root=document.querySelector('main');
 root.style.width=width+'px';
 let plan;
 window.result={score:0,pulses:0,win:0};
 window.ctrl=MiniGame({root,episode:{n,game(c){
  if(fixedSoup)c.shuffle=xs=>xs.slice();
  episode.game(c);plan=c.solve()
 }},testing:true,update:v=>result.score=v,win:v=>result.win=v,
 pulse:id=>{if(!Book.assets[id])throw Error('Unknown asset '+id);result.pulses++}});
 return plan
}

(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  const page=await browser.newPage({viewport:{width:720,height:480},hasTouch:true});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('requestfailed',r=>errors.push(r.url()));
  await page.goto(pathToFileURL(file).href);
  const center=async sel=>{
   const box=await page.locator(sel).boundingBox();
   return {x:box.x+box.width/2,y:box.y+box.height/2}
  };
  const cdp=await page.context().newCDPSession(page);
  const touch=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
  let mobile=false;
  const drag=async(sel,dest,preview)=>{
   const p=await center(sel),q=typeof dest==='string'?await center(dest):{x:p.x+dest[0],y:p.y+dest[1]};
   if(mobile){
    await touch('touchStart',p);
    await touch('touchMove',{x:(p.x+q.x)/2,y:(p.y+q.y)/2});
    await touch('touchMove',q)
   }else{
    await page.mouse.move(p.x,p.y);await page.mouse.down();
    await page.mouse.move(q.x,q.y,{steps:3})
   }
   if(preview)await preview();
   if(mobile)await touch('touchEnd');else await page.mouse.up()
  };
  const btn=k=>'[data-act="'+k+'"]',scale=k=>'[data-scale="'+k+'"]',knot=k=>'[data-knot="'+k+'"]';
  for(const w of [298,615])for(const n of [22,23,24,25,28,29,30,31,32,34,35]){
   mobile=w===298;
   await page.evaluate(begin,[n,w]);
   assert.equal(await page.evaluate(()=>ctrl.solve()),100,'tap solver EP'+n);
   const plan=await page.evaluate(begin,[n,w]);
   const size=await page.locator('main').evaluate(el=>[el.scrollWidth,el.scrollHeight]);
   assert(size[0]<=w+1&&size[1]<=350,'EP'+n+' '+w+' board '+size);
   if(process.argv.includes('--shots')&&w===298)await page.screenshot({path:path.join(temp,n+'.jpg'),clip:{x:32,y:32,width:w+16,height:size[1]+16}});
   if(n===22)for(const k of plan)await drag(btn(k),[0,-94]);
   if(n===23)for(const k of plan)await drag(btn(k),'.hb-basket');
   if(n===24){
    for(let i=0;i<8;i+=2)await drag(btn(plan[i]),btn(plan[i+1]));
    await drag(btn('s0'),btn('s1'));await drag(btn('s1'),btn('s0'));
    await page.locator(btn('ok')).click()
   }
   if(n===25){
    let source;
    for(const key of plan){
     if(key[0]==='r')source=key;
     else await drag(btn(source),btn(key))
    }
   }
   if(n===28)for(const a of plan)await drag('.hb-raft',[(+a-1)*34,-52]);
   if(n===29){
    let piece;
    for(const a of plan){
     if(a[0]==='p'){piece=a;await page.locator(btn(a)).click()}
     else if(a==='rot')await page.locator(btn(a)).click();
     else await drag(btn(piece),btn(a),async()=>{
      await page.locator('.hb-fit').nth(3).waitFor({timeout:1000});
      assert.equal(await page.locator('.hb-fit').count(),4)
     })
    }
   }
   if(n===30)for(const a of plan.map(Number)){
    const k=a<4?a*4:a-4;
    await drag(scale(k),scale(k+(a<4?3:12)))
   }
   if(n===31)for(let i=0;i<plan.length;i+=2)await drag(btn(plan[i]),btn(plan[i+1]));
   if(n===32){
    for(const a of plan.slice(0,-1)){
     const before=await page.locator('.hb-pan').evaluate(el=>+el.style.getPropertyValue('--toast'));
     await drag('.hb-valve',btn(a),async()=>{
      await page.locator(btn(a)+'.hb-slot').waitFor({timeout:1000});
      assert(await page.locator('.hb-pan').evaluate(el=>+el.style.getPropertyValue('--toast'))>before)
     })
    }
    assert.equal(await page.locator('.hb-ready').count(),1);
    await page.locator(btn('lift')).click()
   }
   if(n===34)for(const a of plan)await drag(knot(a[0]),[a[1]==='+'?29:-29,0]);
   if(n===35)for(const key of plan){
    if(key==='skim')await page.locator(btn(key)).click();
    else await drag(btn(key),[13,7])
   }
   const result=await page.evaluate(()=>window.result);
   assert.deepEqual(errors,[]);
   assert.equal(result.win,100,'EP'+n+' '+JSON.stringify(result));assert(result.pulses>0);
   console.log('EP'+n,w+'px',size.join('x'),result.win)
  }
  // Sweep through three adjacent patches in one gesture. Pause mid-stroke first.
  await page.evaluate(begin,[35,298,true]);
  const [a,b]=[0,2].map(btn);
  await drag(a,b,async()=>{
   assert.equal(await page.locator('.hb-skimmed').count(),3);
   await page.evaluate(()=>ctrl.pause(true))
  });
  await page.evaluate(()=>ctrl.pause(false));
  assert.equal(await page.locator(':disabled').count(),0);
  assert.equal(await page.locator('.hb-skimmed').count(),0);
  await drag(a,b);
  assert.equal(await page.locator(':disabled').count(),3);
  const oil=page.locator('[aria-label="金色油珠"]').first();
  await drag(btn(await oil.getAttribute('data-act')),[13,8]);
  assert.equal(await page.evaluate(()=>result.score),96);
  // A bad drop must incur exactly the same loss as the equivalent two taps.
  const [raw]=await page.evaluate(begin,[25,298]);
  await drag(btn(raw),btn('j3'));
  assert.equal(await page.evaluate(()=>result.score),96);
  const [stroke]=await page.evaluate(begin,[28,298]);
  await drag('.hb-raft',[stroke==='1'?34:0,-52]);
  assert.equal(await page.evaluate(()=>result.score),96);
  await page.evaluate(begin,[29,298]);
  await drag(btn('p1'),btn('b1'));
  await drag(btn('p0'),btn('b1'));
  assert.equal(await page.evaluate(()=>result.score),96);
  assert.equal(await page.locator('.hb-steak').count(),4);
  await page.evaluate(begin,[31,298]);
  await drag(btn(0),btn(7));
  assert.equal(await page.evaluate(()=>result.score),98);
  await page.evaluate(begin,[32,298]);
  await drag('.hb-valve',btn(2),async()=>page.evaluate(()=>ctrl.pause(true)));
  await page.evaluate(()=>ctrl.pause(false));
  assert.equal(await page.locator('.hb-pan').evaluate(el=>+el.style.getPropertyValue('--toast')),0);
  for(let i=0;i<3;i++)await drag('.hb-valve',btn(2));
  assert.equal(await page.evaluate(()=>result.score),95);
  assert.equal(await page.locator('.hb-pan').evaluate(el=>+el.style.getPropertyValue('--toast')),0);
  // Keyboard activation must continue to work after switching input modes.
  const pin=await page.evaluate(begin,[22,298]);
  await page.locator(btn(pin[0])).focus();
  await page.keyboard.press('Enter');
  await page.locator(btn('undo')).focus();
  await page.keyboard.press('Space');
  assert.equal(await page.evaluate(()=>result.score),98);
  assert.equal(await page.evaluate(()=>ctrl.solve()),98);
  assert.deepEqual(errors,[]);
  console.log('PASS: touch, mouse, keyboard, click solvers, cancellation, skimming and penalties')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});



