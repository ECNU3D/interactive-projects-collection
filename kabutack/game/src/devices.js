export function preferences(data){
  const volume=(n,f)=>Number.isFinite(n)?Math.max(0,Math.min(n,1)):f;
  return {music:volume(data?.music,.78),effects:volume(data?.effects,.88),
    quality:['high','low'].includes(data?.quality)?data.quality:'auto',
    view:data?.view==='wide'?'wide':'follow',shake:data?.shake==='off'?'off':'system',
    sky:data?.sky==='sunset'?'sunset':'day',seal:data?.seal==='off'?'off':'on'};
}

// Re-evaluate a rolling frame budget only during active play. In particular,
// time spent in the background, menus or loading a scene must not bias it.
export function displayQuality(renderer,screen,prefs){
  let factor=1,elapsed=0,frames=0,fast=0;
  const mobile=matchMedia('(pointer: coarse)');
  function apply(){
    const low=prefs.quality==='low',high=prefs.quality==='high';
    const d=low?.72:high?1:factor;
    const max=low?1050000:high?3300000:mobile.matches?1520000:2300000;
    const w=Math.max(innerWidth,1),h=Math.max(innerHeight,1);
    const ratio=Math.min(devicePixelRatio,high?2:1.75,Math.sqrt(max/(w*h)))*d;
    renderer.shadowMap.enabled=!low&&(high||factor>.72);
    renderer.setPixelRatio(ratio);renderer.setSize(w,h,false);
    screen.dataset.quality=prefs.quality;
  }
  function sample(dt){
    if(prefs.quality!=='auto'||dt<=0||dt>.29)return;
    frames++;elapsed+=dt;
    if(elapsed<2.5)return;
    const fps=frames/elapsed,prev=factor;
    elapsed=frames=0;
    fast=fps>54?fast+1:0;
    if(fps<32)factor=Math.max(.62,factor-.14);
    else if(fast>=3){factor=Math.min(1,factor+.1);fast=0}
    if(factor!==prev)apply();
  }
  return {apply,sample};
}

const mapping1=['Space','ShiftLeft','KeyJ','KeyE','KeyQ','KeyF','KeyR',null,null,'Escape'];
const mapping2=['Enter','ShiftRight','KeyK','KeyL','KeyI','KeyO','KeyU',null,null,'Escape'];
// Keep stick movement continuous but only fire one command per button press.
// In a touch/keyboard + one pad match the second player gets the pad.
export function controllers(onKey){
  const previous=new Map();
  const axes=[{x:0,z:0},{x:0,z:0}];
  function poll(versus,blocked){
    axes[0].x=axes[0].z=axes[1].x=axes[1].z=0;
    let pads;
    try{pads=Array.from(navigator.getGamepads?.()||[]).filter(p=>p?.connected&&p.mapping==='standard')}
    catch{return}
    const active=new Set();
    for(let slot=0;slot<Math.min(pads.length,versus?2:1);slot++){
      const p=pads[slot],second=versus&&(pads.length===1||slot===1);
      active.add(p.index);
      const pushed=i=>p.buttons[i]?.pressed||false;
      const old=previous.get(p.index)||[];
      const map=second?mapping2:mapping1;
      const next=map.map((_,i)=>pushed(i));
      previous.set(p.index,next);
      if(blocked)continue;
      const axis=axes[second?1:0];
      const [x,z]=p.axes;
      if(Math.hypot(x,z)>.22){axis.x=x;axis.z=z}
      if(pushed(12)||pushed(13))axis.z=+pushed(13)-pushed(12);
      if(pushed(14)||pushed(15))axis.x=+pushed(15)-pushed(14);
      map.forEach((code,i)=>{if(code&&next[i]&&!old[i])onKey(code)});
    }
    for(const index of previous.keys())if(!active.has(index))previous.delete(index);
  }
  return {poll,axes};
}

// Each stick owns exactly one pointer. A finger on another button or on the
// opposite team's stick must never interrupt it. Only the upper station on
// a portrait tabletop is rotated, so both people push forward to run in.
export function bindStick(pad,axis,rotated=()=>false){
  let active=null;
  const reset=()=>{
    axis.x=axis.z=0;active=null;
    pad.firstElementChild.style.transform='';
  };
  pad.onpointerdown=e=>{
    if(active!==null||e.button!==0)return;
    active=e.pointerId;pad.setPointerCapture(e.pointerId);pad.onpointermove(e);
  };
  pad.onpointermove=e=>{
    if(active!==e.pointerId)return;
    const r=pad.getBoundingClientRect(),x=e.clientX-r.x-r.width/2,z=e.clientY-r.y-r.height/2;
    const size=r.width*.36,d=Math.hypot(x,z),v=Math.max(size,d);
    axis.x=d<size*.13?0:x/v;axis.z=d<size*.13?0:z/v;
    const scale=rotated()?-size:size;
    pad.firstElementChild.style.transform='translate('+axis.x*scale+'px,'+axis.z*scale+'px)';
  };
  pad.onpointerup=pad.onpointercancel=pad.onlostpointercapture=e=>{if(active===e.pointerId)reset()};
  return reset;
}
export function twinPads(host,redAxis,blueAxis){
  const labels=['出拳','冲刺','跳跃','传星','换人','变身','均衡'];
  const bindings=[['KeyJ','ShiftLeft','Space','KeyE','KeyQ','KeyF','KeyR'],
    ['KeyK','ShiftRight','Enter','KeyL','KeyI','KeyO','KeyU']];
  host.innerHTML=bindings.map((keys,i)=>`<section class="station">
    <div class="duoStick"><div></div></div>
    <div class="duoButtons">${keys.map((k,j)=>`<button data-duo="${k}">${labels[j]}</button>`).join('')}</div>
    <strong class="duoName"></strong>
  </section>`).join('');
  const sticks=host.querySelectorAll('.duoStick');
  const resetRed=bindStick(sticks[0],redAxis);
  const resetBlue=bindStick(sticks[1],blueAxis,()=>innerHeight>innerWidth);
  const stations=Array.from(host.children).map(el=>({
    label:el.querySelector('strong'),buttons:el.querySelectorAll('button')
  }));
  const update=(node,value)=>{if(node.textContent!==value)node.textContent=value};
  function paint(m,names,tactics){
    for(const [i,{label,buttons}] of stations.entries()){
      const id=i?m.rival:m.controlled,p=m.players[id];
      const owns=(m.star.owner>>1)===i;
      const status=p.super?Math.ceil(p.superTime)+'s':Math.floor(p.energy)+'%';
      update(label,(i?'蓝 ':'红 ')+m.score[i]+'　'+names[id]+' '+status);
      update(buttons[1],p.dashCd>.01?p.dashCd.toFixed(1)+'s':'冲刺');
      update(buttons[3],m.star.owner===(id^1)?'要星':'传星');
      buttons[3].classList.toggle('canPass',owns);
      update(buttons[6],tactics[i?m.rivalTactic:m.tactic][0]);
      buttons[5].classList.toggle('charged',!p.super&&p.energy===100);
    }
  }
  return {paint,clear(){resetRed();resetBlue()}};
}
