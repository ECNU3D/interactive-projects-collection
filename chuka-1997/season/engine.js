// Episode mini-games share timing, input, scoring and scene disposal.
// Only an explicit test instance gets a button-driven solver.
(() => {
'use strict';
const active=new WeakMap();
const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const int=(n,fallback=0)=>Number.isFinite(+n)?Math.max(0,Math.floor(+n)):fallback;
const html=xs=>xs.flat(Infinity).filter(x=>x!=null&&x!==false).join('');
const nop=()=>{};
function asset(id){
 const a=window.Book.assets[id];
 if(!a?.src)throw new Error('找不到食材或料理素材 '+id);
 return a
}
function createGame({root,episode,win=nop,update=nop,message=nop,sound=nop,hintPrice=nop,pulse=nop,action=nop,testing=false,random=Math.random,carry}){
 if(!root||typeof episode?.game!=='function')throw new Error('小游戏载入失败');
 active.get(root)?.destroy();
 const events=new AbortController(),timers=new Set();
 let paused=false,closed=false,won=false,points=carry?.base??100,help='',click=nop;
 const readHints=new Set(carry?.hints),deductions={hint:0,miss:0,extra:0};
 root.classList.add('mini-game');
 root.dataset.round=String(episode.n);
 root.inert=false;
 root.replaceChildren();

 // Keep tracking on window if an intermediate action replaces the original tile.
 // A tap still targets the original control. Only a completed drag eats its click.
 const gestures=[],capture={capture:true,signal:events.signal};
 let drag=null,suppress=0,viaGesture=false;
 function position(event){
  const {el,box,ox,oy}=drag,x=event.clientX,y=event.clientY,dx=x-ox,dy=y-oy;
  const distance=Math.hypot(dx,dy);
  // A thumb shifts slightly as it lands. Keep that within a tap, but leave
  // enough travel for the shortest purposeful cooking stroke (15 px).
  if(distance>=(event.pointerType==='touch'?8:4))drag.moved=true;
  return drag.last={el,x,y,dx,dy,u:(x-box.left)/Math.max(1,box.width),v:(y-box.top)/Math.max(1,box.height),
   distance,moved:drag.moved,target:document.elementFromPoint(x,y),event}
 }
 function cancelDrag(){
  if(!drag)return;
  const old=drag;drag=null;
  old.handlers.cancel?.(old.last)
 }
 function pointerDown(event){
  if(!ready()||drag||!event.isPrimary||event.button!==0)return;
  suppress=0;
  for(const {selector,handlers} of gestures){
   const el=event.target.closest(selector);
   if(!el||!root.contains(el)||el.closest(':disabled,[aria-disabled="true"]'))continue;
   drag={handlers,el,id:event.pointerId,box:el.getBoundingClientRect(),ox:event.clientX,oy:event.clientY,moved:false};
   const info=position(event);
   if(handlers.start?.(info)===false){drag=null;continue}
   break
  }
 }
 function pointerMove(event){
  if(!drag||drag.id!==event.pointerId||!ready())return;
  const info=position(event);
  if(info.moved){
   if(event.cancelable)event.preventDefault();
   if(!root.hasPointerCapture?.(event.pointerId))try{root.setPointerCapture?.(event.pointerId)}catch{}
  }
  drag.handlers.move?.(info)
 }
 function pointerEnd(event){
  if(!drag||drag.id!==event.pointerId)return;
  const {handlers}=drag,info=position(event);
  drag=null;
  if(info.moved)suppress=performance.now()+450;
  handlers.end?.(info)
 }
 function gesture(selector,handlers){
  if(!gestures.length){
   root.addEventListener('pointerdown',pointerDown,capture);
   window.addEventListener('pointermove',pointerMove,capture);
   window.addEventListener('pointerup',pointerEnd,capture);
   window.addEventListener('pointercancel',ev=>{if(ev.pointerId===drag?.id)cancelDrag()},capture);
   window.addEventListener('blur',cancelDrag,{signal:events.signal});
   root.addEventListener('contextmenu',ev=>{if(drag)ev.preventDefault()},{signal:events.signal});
   window.addEventListener('click',ev=>{
    if(ev.detail&&performance.now()<suppress&&root.contains(ev.target)){
     ev.preventDefault();ev.stopImmediatePropagation();suppress=0
    }
   },capture)
  }
  gestures.push({selector,handlers})
 }

 function start(timer){
  timer.start=performance.now();
  timer.id=setTimeout(()=>{
   if(closed||paused||won)return;
   if(!timer.repeat)timers.delete(timer);
   timer.fn();
   if(timer.repeat&&timers.has(timer)&&!closed&&!won){
    timer.remaining=timer.delay;
    if(!paused)start(timer)
   }
  },timer.remaining)
 }
 function schedule(fn,ms,repeat){
  if(closed||won)return;
  const delay=Math.max(repeat?10:0,int(ms));
  const timer={fn,repeat,delay,remaining:delay,id:null};
  timers.add(timer);
  if(!paused)start(timer);
  return ()=>{clearTimeout(timer.id);timers.delete(timer)}
 }
 function pause(flag){
  if(closed||won||paused===!!flag)return;
  paused=!!flag;
  if(paused)cancelDrag();
  root.inert=paused;
  root.classList.toggle('mini-paused',paused);
  for(const timer of timers){
   if(!paused){start(timer);continue}
   clearTimeout(timer.id);
   timer.remaining=Math.max(0,timer.remaining-(performance.now()-timer.start))
  }
 }
 function stop(){
  cancelDrag();
  events.abort();
  timers.forEach(t=>clearTimeout(t.id));timers.clear()
 }
 function destroy(){
  if(closed)return;
  closed=true;stop();
  if(active.get(root)===controller){
   active.delete(root);root.replaceChildren();
   root.inert=false;root.classList.remove('mini-game','mini-paused');
   delete root.dataset.round
  }
 }
 const ready=()=>!(paused||closed||won);
 let cues=0;
 const cue=key=>{if(ready()){cues++;sound(key)}};
 function msg(text,type=''){
  if(!ready())return;
  if(type==='good')cue('good');
  if(type==='bad')cue('miss');
  message(String(text),type)
 }
 function take(cost,key){
  const loss=Math.min(points-60,int(cost));
  points-=loss;deductions[key]+=loss;
  update(points,loss,key);
  return loss
 }
 function finish(penalty=0){
  if(!ready())return;
  won=true;stop();root.inert=true;
  take(penalty,'extra');win(points,{...deductions})
 }
 const hintText=()=>typeof help==='function'?help():help;
 function refreshHint(){
  if(!won&&!closed&&readHints.size)hintPrice(readHints.has(hintText())?0:Math.min(5,points-60))
 }
 function hint(){
  if(!ready())return;
  const text=hintText();
  if(!text)return;
  const repeated=readHints.has(text);
  readHints.add(text);
  if(carry&&!repeated)carry.hints.push(text);
  const loss=repeated?0:take(5,'hint');
  hintPrice(0);msg((repeated?'重看 · ':loss?'提示 −'+loss+'　':'提示　')+text);return text
 }
 // A board may contain a circle of controls, a grid, or rows of different
 // widths. Use the current layout and skip unavailable actions after a move.
 const choices=()=>[...root.querySelectorAll('[data-act]:enabled:not([aria-disabled="true"])')];
 function navigate(ev){
  const dir={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[ev.key];
  if(!dir||!ready()||drag||ev.defaultPrevented||ev.ctrlKey||ev.metaKey||ev.altKey||ev.shiftKey||ev.isComposing)return;
  const from=ev.target.closest?.('[data-act]');
  if(!root.contains(from)&&!(ev.target===document.body&&root.closest('.game-shell')))return;
  const buttons=choices().filter(el=>el.getClientRects().length);
  if(!buttons.length)return;
  ev.preventDefault();
  if(!from){buttons[0].focus();return}
  const box=from.getBoundingClientRect(),[x,y]=dir;
  let best=Infinity,next=null;
  for(const el of buttons){
   const b=el.getBoundingClientRect();
   const dx=b.x-box.x+(b.width-box.width)/2,dy=b.y-box.y+(b.height-box.height)/2;
   const ahead=x*dx+y*dy,aside=Math.abs(x*dy-y*dx);
   if(ahead<2)continue;
   const cost=ahead+aside*2;
   if(cost<best){best=cost;next=el}
  }
  next?.focus()
 }
 function dispatch(e){
  const b=e.target.closest?.('[data-act]');
  if(!ready()||!b||!root.contains(b)||b.disabled||b.getAttribute('aria-disabled')==='true')return;
  const move=b.dataset.act;
  const keyboard=!viaGesture&&e.detail===0&&b===document.activeElement;
  const before=cues,last=points;
  click(move,b,e);
  if(ready()&&last===points)action(move,b);
  refreshHint();
  if(before===cues)cue('tap');
  // Restore focus for keyboard activation when a board was re-rendered.
  if(keyboard&&ready()&&(!b.isConnected||b.disabled)){
   const enabled=choices();
   (enabled.find(x=>x.dataset.act===move)||enabled[0])?.focus()
  }
 }
 const c={
  root,signal:events.signal,testing,gesture,
  act(key){
   if(!ready())return false;
   const b=[...root.querySelectorAll('[data-act]')].find(x=>x.dataset.act===String(key));
   if(!b||b.disabled||b.getAttribute('aria-disabled')==='true')return false;
   viaGesture=true;
   try{b.click()}finally{viaGesture=false}
   return true
  },
  pulse(id,caption){if(ready())pulse(id,caption)},
  render(s){if(!closed&&!won)root.innerHTML=s},
  on(fn){click=fn},
  btn:(action,label,style='',disabled=false)=>`<button type="button" data-act="${escape(action)}" class="${escape(style)}"${disabled?' disabled':''}>${label}</button>`,
  img:id=>`<img draggable="false" class="mini-img" src="${escape(asset(id).src)}" alt="${escape(asset(id).label)}">`,
  name:id=>asset(id).label,url:id=>asset(id).src,
  grid:(cols,s)=>`<div class="mini-grid" style="--columns:${Math.max(1,int(cols))}">${html([s])}</div>`,
  row:(...s)=>`<div class="mini-row">${html(s)}</div>`,
  note:s=>`<div class="mini-note">${s}</div>`,
  bar:(v,max)=>`<div class="mini-meter"><i style="width:${Math.max(0,Math.min(100,(Number(v)||0)*100/(Number(max)||1)))}%"></i></div>`,
  msg,miss(text='再试一次',cost=4){if(ready()){
   const loss=take(cost,'miss');
   msg((loss?'−'+loss+' 分　':'')+text,'bad')
  }},
  hint(s){help=s},win:finish,sound:cue,
  rand:n=>Math.floor(random()*int(n)),
  shuffle(xs){const a=[...xs];for(let i=a.length-1;i>0;i--){const j=c.rand(i+1);[a[i],a[j]]=[a[j],a[i]]}return a},
  later:(fn,ms)=>schedule(fn,ms,false),every:(fn,ms)=>schedule(fn,ms,true)
 };
 if(testing){
  c.wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  c.testClick=async key=>{
   const b=[...root.querySelectorAll('[data-act]')].find(x=>x.dataset.act===String(key));
   if(!ready()||!b||b.disabled)throw new Error('第'+episode.n+'集按钮不可用 '+key+'，现有 '+[...root.querySelectorAll('[data-act]:not(:disabled)')].map(x=>x.dataset.act).join('、'));
   b.click()
  }
 }
 const controller={hint,pause,destroy};
 if(testing)controller.solve=async()=>{
  if(typeof c.solve!=='function')throw new Error('缺失解法 '+episode.n);
  const steps=await c.solve();
  if(Array.isArray(steps))for(const action of steps)await c.testClick(action);
  if(!won)throw new Error('未能完成第 '+episode.n+' 集');
  return points
 };
 active.set(root,controller);
 root.addEventListener('click',dispatch,{signal:events.signal});
 document.addEventListener('keydown',navigate,{signal:events.signal});
 try{update(points);episode.game(c);if(carry)refreshHint()}
 catch(err){destroy();throw err}
 return controller
}
window.MiniGame=createGame;
})();

