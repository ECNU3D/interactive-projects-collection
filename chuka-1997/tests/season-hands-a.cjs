// Run from chuka-1997 with node tests/season-hands-a.cjs [--shots].
// Touch and mouse gestures go through Chrome, without MiniGame's testing API.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require(require.resolve('playwright',{paths:[__dirname,path.resolve(__dirname,'../../tiangong')]}));
const dir=path.resolve(__dirname,'../.cache/season/hands-a');
const entry=path.join(dir,'index.html'),shots=process.argv.includes('--shots');
fs.mkdirSync(dir,{recursive:true});
fs.writeFileSync(entry,`<!doctype html><html lang="zh-CN"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<base href="../../../season/"><link rel="stylesheet" href="engine.css"><link rel="stylesheet" href="hands-a.css">
<style>body{margin:0;padding:16px;background:#17322f;min-height:440px}</style>
<main></main><script>window.Arcs=[]</script><script src="book.js"></script>
<script src="engine.js"></script><script src="arc-a.js"></script>
<script>
const root=document.querySelector('main');
window.begin=n=>{
 window.game?.destroy();
 window.results={wins:[],misses:[],score:0};
 window.game=MiniGame({
  root,episode:Arcs.find(e=>e.n===n),
  win:score=>results.wins.push(score),update:score=>results.score=score,
  message:(s,t)=>{if(t==='bad')results.misses.push(s)}
 })
}
</script></html>`);
async function run(browser,width){
 const mobile=width<400;
 const p=await browser.newPage({viewport:{width:width+32,height:580},hasTouch:mobile,isMobile:mobile});
 const session=await p.context().newCDPSession(p),errors=[];
 p.setDefaultTimeout(3500);
 p.on('pageerror',e=>errors.push(e.message));
 await p.context().setOffline(true);
 await p.goto(pathToFileURL(entry).href);
 const act=k=>`[data-act="${k}"]`;
 const center=async(selector,u=.5,v=.5)=>{
  const b=await p.locator(selector).boundingBox();
  return [b.x+b.width*u,b.y+b.height*v]
 };
 const touch=(type,point)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:point?[{x:point[0],y:point[1]}]:[]});
 const down=async point=>{
  if(mobile)return touch('touchStart',point);
  await p.mouse.move(...point);await p.mouse.down()
 };
 const move=async point=>{
  if(!mobile)return p.mouse.move(...point);
  await touch('touchMove',point);
  // At each turn give Chrome a frame to deliver the previous touchmove.
  await p.evaluate(()=>new Promise(requestAnimationFrame))
 };
 const up=async()=>{
  if(!mobile)return p.mouse.up();
  // Finish at rest, so Chrome doesn't interpret the next tap as stopping a fling.
  await p.waitForTimeout(110);await touch('touchEnd')
 };
 const swipe=async(start,...stops)=>{
  await down(start);
  for(const stop of stops)await move(stop);
  await up()
 };
 const vertical=async(selector,dy)=>{
  const [x,y]=await center(selector);
  await swipe([x,y],[x,y+dy/2],[x,y+dy])
 };
 const tap=async key=>{
  if(!mobile)return p.locator(act(key)).click();
  await p.locator(act(key)).tap()
 };
 const shot=async label=>{
  if(shots)await p.locator('main').screenshot({path:path.join(dir,width+'-'+label+'.jpg'),quality:93})
 };
 let ep;
 async function start(n){
  ep=n;
  await p.evaluate(n=>begin(n),n);
  const size=await p.locator('main').evaluate(el=>[el.scrollWidth-el.clientWidth,el.scrollHeight]);
  assert(size[0]<=1&&size[1]<=350,`EP${n} at ${width}px, overflow/height ${size}`);
  await shot(n)
 }
 async function check(score=100){
  await p.waitForFunction(()=>results.wins.length||results.misses.length,undefined,{timeout:700});
  const result=await p.evaluate(()=>window.results);
  assert.deepEqual(result,{wins:[score],misses:[],score},`EP${ep} at ${width}px ${JSON.stringify(result)}`)
 }

 // One continuous pounding motion per mortar, including repeatedly lifting the pestle.
 await start(2);
 for(let i=0;i<6;i++){
  const n=Number((await p.locator(act(i)).innerText()).match(/\d+/)[0]);
  const [x,y]=await center(act(i),.5,.3);
  await down([x,y]);
  for(let j=0;j<n;j++){
   await move([x,y+12]);await move([x,y+29]);await move([x,y])
  }
  await up();
  assert.match(await p.locator(act(i)).innerText(),/松散/)
 }
 await tap('pan');await check();

 await start(3);
 // Choose the equivalent solution in which the first row is untouched.
 const oil=await p.locator('.ha-leaf').evaluateAll(nodes=>nodes.map(el=>el.classList.contains('ha-gilt')));
 for(let row=1;row<3;row++){
  if(oil[row*3]!==oil[0])await swipe(await center(`.ha-leaf[data-row="${row}"][data-col="0"]`),await center(`.ha-leaf[data-row="${row}"][data-col="2"]`))
 }
 for(let col=0;col<3;col++){
  if(!oil[col])await swipe(await center(`.ha-leaf[data-col="${col}"][data-row="0"]`),await center(`.ha-leaf[data-col="${col}"][data-row="2"]`))
 }
 await tap('blanch');await check();

 await start(4);
 for(let i=0;i<2;i++){
  const len=1+await p.locator('.ha-ruler button').count();
  for(let k=len===9?3:2;k<len;k+=len===9?3:2){
   await swipe(await center('.ha-cut',k/len,.15),await center('.ha-cut',k/len,.56),await center('.ha-cut',k/len,.91));
   assert(await p.locator(act(k)).evaluate(el=>el.classList.contains('on')))
  }
  await shot('4-cut-'+i);await tap('check')
 }
 await check();

 await start(5);
 const big='[data-cup="0"]',small='[data-cup="1"]';
 const pour=async()=>swipe(await center(big),await center(small));
 await vertical(big,-45);await pour();await vertical(small,45);
 await pour();await shot('5-filled');await vertical(big,-45);await pour();
 await check();

 await start(7);
 for(const key of ['b0','p1','b0','wait','p2','wait','wait','p0']){
  if(key==='wait')await tap(key);
  else await vertical(`[data-pan="${key[1]}"]`,key[0]==='b'?36:-36)
 }
 await check();

 await start(8);
 const [gauge,,...steam]=await p.locator('svg>text').allTextContents();
 const goal=Number(gauge.split('/')[1]);
 for(const [i,label] of steam.entries()){
  const [x,y]=await center('.ha-valve'),d=Number(label.match(/\d+/)[0])===6-goal?-1:1;
  await down([x,y]);await move([x+24*d,y]);await move([x+60*d,y]);
  if(i===1)await shot('8-steam');
  await up()
 }
 await check();

 await start(10);
 const strength=Number((await p.locator('.lead').innerText()).split('/')[1]);
 for(const bit of strength.toString(2).slice(1)){
  await vertical('.ha-knead',33);
  if(bit==='1')await swipe(await center('.ha-alkali img'),await center('.ha-knead'))
 }
 await check();

 await start(11);
 // Pause and cancel on an unfinished stretch. A new drag must still work.
 const startNoodle=()=>center('.ha-pull',.12,.23);
 await down(await startNoodle());await move(await center('.ha-pull',.34,.23));
 await p.evaluate(()=>game.pause(true));await up();await p.evaluate(()=>game.pause(false));
 for(let j=0;j<3;j++){
  const [x]=await center('.ha-pull rect'),from=await startNoodle();
  await down(from);await move([x+22,from[1]]);await move([x,from[1]]);
  if(j===1)await shot('11-pull');
  await up()
 }
 await check();

 await start(12);
 const dirs=(await p.evaluate(()=>game.hint())).match(/[↑↓←→]/g);
 let cell=+(await p.locator('.ha-trace .hot').getAttribute('data-act'));
 const head=await center(act(cell));
 await down(head);
 const deltas={'↑':-4,'↓':4,'←':-1,'→':1};
 await move(await center(act(cell+deltas[dirs[0]])));await move(head);
 assert.match(await p.locator('.mini-note').innerText(),/1 \/ 14/);
 for(let i=0;i<dirs.length;i++){
  cell+=deltas[dirs[i]];
  if(dirs[i]!==dirs[i+1])await move(await center(act(cell)));
  if(i===8)await shot('12-trail')
 }
 await up();await check(95);

 await start(15);
 const columns=(await p.evaluate(()=>game.hint())).match(/\d/g).map(Number);
 for(const [r,col] of columns.entries()){
  await swipe(await center('.ha-plums img'),await center(act(4*r+col-1)))
 }
 await check(95);

 await start(17);
 const needs=await p.locator('.ha-work text').allTextContents();
 const sizes=await p.locator('.ha-fill span').allTextContents();
 for(let i=0;i<3;i++){
  const amount=Number(needs[i].split('/')[1]);
  const order=i===1?[2,3].map(n=>sizes.findIndex(s=>s.endsWith('+'+n))):Array(amount).fill(0);
  for(const k of order){
   await swipe(await center(act(k)),await center('.ha-shell'))
  }
  if(i===1)await shot('17-fill');
  await vertical('.ha-shell',36)
 }
 await check();

 await start(18);
 const hints=new Set(),labels=await p.locator('.ha-topping span').allTextContents();
 for(let k=0;k<25&&!await p.evaluate(()=>results.wins.length);k++){
  const hint=await p.evaluate(()=>game.hint());
  hints.add(hint);
  const key=labels.findIndex(label=>hint.includes(label));
  assert(key>=0);
  await swipe(await center(act(key)),await center('.ha-pot'))
 }
 await check(100-hints.size*5);
 assert.deepEqual(errors,[]);
 console.log('PASS',width,mobile?'touch':'mouse','EP2/3/4/5/7/8/10/11/12/15/17/18');
 await p.close()
}
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{await Promise.all([298,615].map(width=>run(browser,width)))}
 finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
