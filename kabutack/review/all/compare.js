(() => {
'use strict';
const $=id=>document.getElementById(id);
const cues={
  B06:[234,[.52,'压低眼帘'],[2.07,'卷腿'],[3.29,'轮轴'],[5.12,'背甲翻开'],[7.4,'双盾上举'],[9.94,'收势']],
  B07:[248,[1.44,'双蝌蚪'],[3.8,'蛙首后移'],[5.12,'脚底涡扇'],[6.69,'潜水盔'],[9.0,'双掌'],[9.94,'收势']],
  B09:[263,[.42,'鲨口'],[3.3,'错时翻腿'],[4.45,'银臂'],[5.56,'胸甲展开'],[7.68,'交臂'],[9.94,'收势']],
  DK:[320,[1.47,'机械爪'],[4.41,'单脚侧翻'],[6.28,'背臂转出'],[7.52,'飞入'],[8.13,'落舱'],[9.94,'收势']],
  TJ:[199,[.03,'蓝色鲨首'],[2.58,'双鳍分离'],[4.64,'转身举拳'],[6.68,'左臂承接'],[7.86,'双鳍归位'],[9.94,'收势']]
};
const old=$('previous'), film=$('current'), seek=$('seek'), speed=$('speed');
const videos=[old,film], play=$('play'), keys=Object.keys(cues);
const format=s=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
let frame=0, pending=0, running=false, loop;
function show(f){
  frame=Math.max(0,Math.min(299,Math.floor(f)));
  seek.value=String(frame);
  $('time').textContent=String(frame+1).padStart(3,'0')+' / 300';
  for(const b of $('moments').children)b.setAttribute('aria-pressed',Number(b.dataset.frame)===frame);
}
function pause(){
  ++pending;running=false;
  videos.forEach(v=>v.pause());
  play.textContent='播放';
  cancelAnimationFrame(loop);
}
function move(n){
  pause();
  show(n);
  videos.forEach(v=>v.currentTime=(frame+.5)/30);
}
function tick(){
  if(!running)return;
  show(film.currentTime*30+.0001);
  if(!old.seeking && Math.abs(old.currentTime-film.currentTime)>.055)old.currentTime=film.currentTime;
  loop=requestAnimationFrame(tick);
}
async function toggle(){
  if(running){pause();return}
  if(frame===299)move(0);
  const id=++pending;
  running=true;
  play.textContent='暂停';
  try{
    await Promise.all(videos.map(v=>v.play()));
    if(pending===id)tick();
  }catch(e){if(id===pending)pause()}
}
film.onended=()=>move(299);
film.onclick=old.onclick=play.onclick=toggle;
seek.oninput=()=>move(seek.valueAsNumber);
$('next').onclick=()=>move(frame+1);
$('prev').onclick=()=>move(frame-1);
speed.onchange=()=>videos.forEach(v=>v.playbackRate=parseFloat(speed.value));
$('sound').onclick=()=>{
  film.muted=!film.muted;
  $('sound').textContent=film.muted?'开声音':'静音';
};
function choose(){
  const code=keys.find(k=>location.hash==='#'+k)||keys[0];
  const actor=AUDIT[code];
  const [time,...steps]=cues[code];
  const base='../'+actor.folder;
  const bv=code==='TJ'?'BV1A24y1s7DJ':'BV1FZdWYmErp';
  pause();
  for(const b of $('roster').children)b.setAttribute('aria-pressed',b.dataset.id===code);
  $('home').href='index.html#'+code;
  $('review').href='audit.html#'+code;
  $('model').href=base+'index.html';
  $('photos').href='../../index.html#'+code;
  $('blend').href='../../blender/'+actor.blend+'.blend';
  $('name').textContent=actor.name;
  $('reference').href='https://www.bilibili.com/video/'+bv+'/?t='+time;
  $('reference').textContent='B 站原剧片段 '+format(time)+' ↗';
  $('changes').textContent=actor.detail;
  $('limits').textContent=actor.limit;
  $('moments').replaceChildren(...steps.map(([t,action])=>{
    const b=document.createElement('button');
    b.dataset.frame=Math.round(t*30);
    b.innerHTML='<span>'+t.toFixed(2)+'s</span>'+action;
    b.onclick=()=>move(Number(b.dataset.frame));
    return b;
  }));
  old.src='prior/'+code.toLowerCase()+'.mp4';
  film.src=base+'motion.mp4';
  for(const v of videos){
    v.defaultPlaybackRate=parseFloat(speed.value);
    v.playbackRate=parseFloat(speed.value);
    v.load();
  }
  show(0);
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)toggle();
}
for(const code of keys){
  const b=document.createElement('button');
  b.innerHTML='<small>'+code+'</small>'+AUDIT[code].name;
  b.dataset.id=code;
  b.onclick=()=>{if(location.hash==='#'+code)move(0);else location.hash=code};
  $('roster').append(b);
}
window.addEventListener('hashchange',choose);
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
document.addEventListener('keydown',event=>{
  if(event.target===speed||event.altKey||event.ctrlKey||event.metaKey)return;
  if(event.code==='Space'){event.preventDefault();if(!event.repeat)toggle()}
  if(['ArrowLeft','ArrowRight'].includes(event.key)){
    event.preventDefault();move(frame+(event.key==='ArrowRight'?1:-1));
  }
});
choose();
})();
