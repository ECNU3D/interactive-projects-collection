(() => {
'use strict';

const $=selector=>document.querySelector(selector);
const icon=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>';
const stories={
  B01:'侧翻倒置，胸腰展开。原先的双腿转作手臂，头盔从胸甲上方升起。',
  B02:'合拳后腿甲伸展，双肩升起。顶盖向外翻开，胸徽扣紧，红眼亮起。',
  B03:'双喷口点火，机身前翻，两翼展开。滑翔途中与卡布达背部对接，一同飞行。',
  B04:'眼帘闭合，头盔升起。双钳随肩甲展开，左右腿依次伸展，落地后交替出拳。',
  B05:'起跳后在空中倒转，钳爪合成战靴。腰徽翻面，双肩展开，着地后张掌亮相。',
  B06:'眼帘压低，双盾扣入轮轴。旋转收腿后，背甲掀起，双腿伸展，落地再合盾上举。',
  B07:'两只蝌蚪探出腹舱。呱呱蛙腾空翻转，双腿横向打开，脚蹼翻作护腕，落地后双掌划水。',
  B08:'背甲展开，胸甲与头盔依次就位。双臂上举，两腿交替伸展，最后张掌亮相。',
  B09:'双腿先后翻转，深色臂甲外翻，银色前臂推出。鲨首贴着后颈翻到背上，头盔升起，落地举拳。',
  B10:'田德莉娜转头挥手，粉色背甲向两侧展开。转身致意后，双手叉腰站定。',
  REF:'举臂宣布比赛开始，胸前记分牌交替跳动。背翼打开，蓝白裁判服换成红白配色。',
  SUP:'两只眼睛探出，左右张望。天线升起，支轮收回，主轮加速旋转后缓缓停稳。',
  AP717:'转头，抬臂，敬礼。礼毕后向侧方伸手引导，点头示意，再收回手臂。',
  DK:'护目镜抬起，双爪伸出再收起。巨人以单侧履带支撑翻身，双臂从背后展开，卡布达飞入舱内。',
  TJ:'鲨首弹起，双鳍向两边分开。巨人转身举拳，左臂接住鲨首，两片鳍回旋后在右拳扣合。',
  ARENA:'红蓝、黑银两组场地蜻蜓依次升起。四台机体展开双翼，转向场内，合围成比赛场地。',
  WORK:'工程机器人转头巡查，双手举起铲子，翻看铲面后放低手柄，重新调整握姿。',
  EARTH:'地龙抬起双臂，背架向外滑出。双翼展开，臂甲对接，合体后的地龙昂首站稳。',
  SKY:'双臂抬起，金色双翼向外展开。升空后俯身滑翔，转向，再收翼落地。',
  SEA:'银白色头冠下，触腕随身体转动。沿着每一段关节，可以看到摆动逐节传向末端。'
};
const batch='B06 B07 B09 B03 B10 REF DK TJ SUP AP717 ARENA WORK EARTH SKY SEA'.split(' ');
const cast=ROBOTS.map(robot=>{
  const c=REVIEW_CHARACTERS[robot.code];
  const detail=c.poses?c.title:robot.code==='REF'?'蓝白 · 红白':
    Object.values(c.labels||{normal:'普通',super:'超级'}).map(k=>k.replace('形态','')).join(' · ');
  return {...robot,base:'../'+c.folder,mode:c.change||'变形演示',detail,batch:batch.includes(robot.code),action:c.poses||robot.code==='REF'};
});
const byCode=new Map(cast.map(r=>[r.code,r]));
const groups={
  new:batch.map(code=>byCode.get(code)),all:cast,
  change:cast.filter(r=>!r.action),action:cast.filter(r=>r.action)
};
const filters=[...document.querySelectorAll('[data-filter]')];
const grid=$('#grid'),query=$('#query'),film=$('#preview'),seek=$('#seek');
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const initial=byCode.get(location.hash.slice(1))||groups.new[0];
let selected,filter=initial.batch?'new':'all',queue=[],continuous=!reduced;
let wantsPlayback=!reduced,visible=true,seeking=false,frame;

const compact=s=>s.toLowerCase().replace(/[ .·_-]/g,'').replace('丽','莉');
const two=n=>String(n).padStart(2,'0');
const format=t=>Math.floor(t/60)+':'+two(Math.floor(t%60));
const file=r=>r.base+'index.html';
function makeCard(r){
  const card=document.createElement('article');
  const a=document.createElement('a');
  a.href=file(r);
  a.title='审核'+r.name+'的三维模型';
  a.innerHTML='<div class="poster"><img alt="" loading="lazy" decoding="async" src="'+r.base+'stills/normal-hero.png">'+
    '<span>'+r.code+'</span></div><h3>'+r.name+'</h3><small>'+r.detail+'</small>';
  const play=document.createElement('button');
  play.type='button';
  play.className='listen';
  play.title='预览'+r.name;
  play.setAttribute('aria-label',play.title);
  play.innerHTML=icon('play');
  play.onclick=()=>{
    choose(r,true);
    window.scrollTo({top:0,behavior:reduced?'auto':'smooth'});
    $('#toggle').focus({preventScroll:true});
  };
  card.append(a,play);
  return card;
}
const cards=new Map(cast.map(r=>[r.code,makeCard(r)]));
function locate(){
  const i=queue.indexOf(selected);
  $('#position').textContent=(i<0?'—':two(i+1))+' / '+two(queue.length);
  $('#prev').disabled=$('#forward').disabled=!queue.length||(queue.length===1&&i===0);
}
function matches(r){
  const term=compact(query.value);
  return [r.name,r.jp,r.code,r.group].some(k=>compact(k).includes(term));
}
function render(){
  for(const b of filters)b.setAttribute('aria-pressed',b.dataset.filter===filter);
  queue=groups[filter].filter(matches);
  const outside=!queue.length&&cast.some(matches);
  $('#empty p').textContent=outside?'当前分类没有匹配的角色':'没有找到匹配的角色';
  $('#clear').textContent=outside?'在全部角色中查找':'显示所有角色';
  grid.replaceChildren(...queue.map(r=>cards.get(r.code)));
  $('#empty').hidden=!!queue.length;
  locate();
}
for(const b of filters){
  b.querySelector('span').textContent=groups[b.dataset.filter].length;
  b.onclick=()=>{
    filter=b.dataset.filter;
    render();
    if(queue.length&&!queue.includes(selected))choose(queue[0],wantsPlayback);
  };
}
query.oninput=render;
query.onkeydown=e=>{
  if(e.key==='Enter'&&!e.isComposing&&queue.length)cards.get(queue[0].code).querySelector('button').click();
};
$('#clear').onclick=()=>{
  filter='all';
  if(!cast.some(matches))query.value='';
  render();query.focus();
};

function symbol(button,key,title){
  button.querySelector('use').setAttribute('href','#'+key);
  button.title=title;button.setAttribute('aria-label',title);
}
function progress(){
  const t=film.currentTime||0;
  if(!seeking)seek.value=String(t);
  const elapsed=Number(seek.value);
  $('#elapsed').textContent=format(elapsed);
  seek.style.setProperty('--at',100*elapsed/Number(seek.max)+'%');
  seek.setAttribute('aria-valuetext',format(elapsed)+' / '+format(Number(seek.max)));
}
function clock(){
  progress();
  if(!film.paused)frame=requestAnimationFrame(clock);
}
function playback(){
  cancelAnimationFrame(frame);
  symbol($('#toggle'),film.paused?'play':'pause',film.paused?'播放':'暂停');
  clock();
}
function sound(){
  const status=film.muted?'开启声音':'关闭声音';
  symbol($('#sound'),film.muted?'mute':'audio',status);
  $('#sound span').textContent=status;
  $('#sound').setAttribute('aria-pressed',String(!film.muted));
}
// One video element serves the entire lineup. No other movie is fetched
// until it is selected or the previous one has actually ended.
function sync(){
  if(!wantsPlayback||document.hidden||!visible||seeking){
    film.pause();return;
  }
  if(!film.paused||film.error)return;
  const source=film.src;
  film.play().catch(error=>{
    if(error.name==='AbortError'||film.src!==source)return;
    wantsPlayback=false;playback();
  });
}
function choose(r,start){
  if(selected)cards.get(selected.code).removeAttribute('aria-current');
  selected=r;
  cards.get(r.code).setAttribute('aria-current','true');
  $('#name').textContent=r.name;
  $('#number').textContent=r.code;
  $('#series').textContent=r.group;
  $('#kind').textContent=r.mode;
  $('#story').textContent=stories[r.code];
  $('#review').href=file(r);
  $('#archive').href='../../index.html#'+r.code;
  $('#audit').href='audit.html#'+r.code;
  $('#changes').href='compare.html'+(['B06','B07','B09','DK','TJ'].includes(r.code)?'#'+r.code:'');
  film.setAttribute('aria-label',r.name+' · '+r.mode);
  $('#failure').hidden=true;
  film.poster=r.base+'stills/normal-hero.png';
  film.src=r.base+'motion.mp4';
  seek.value='0';seek.max='10';
  wantsPlayback=start;
  progress();locate();sync();
}
function step(direction){
  if(!queue.length)return;
  const i=queue.indexOf(selected);
  const next=i<0?(direction>0?0:queue.length-1):(i+queue.length+direction)%queue.length;
  choose(queue[next],true);
}
$('#prev').onclick=()=>step(-1);
$('#forward').onclick=()=>step(1);
$('#continuous').setAttribute('aria-pressed',continuous);
$('#continuous').onclick=()=>{
  continuous=!continuous;
  $('#continuous').setAttribute('aria-pressed',continuous);
  if(continuous&&film.ended)step(1);
};
$('#sound').onclick=()=>{
  film.muted=!film.muted;
  if(!film.muted&&film.paused){wantsPlayback=true;sync()}
};
$('#toggle').onclick=()=>{
  wantsPlayback=film.paused;
  if(wantsPlayback&&film.error)film.load();
  sync();
};
film.onclick=()=>{if(!film.controls)$('#toggle').click()};
film.onvolumechange=sound;
film.onloadedmetadata=()=>{if(Number.isFinite(film.duration))seek.max=film.duration;progress()};
film.oncanplay=()=>{$('#failure').hidden=true};
film.onplay=film.onpause=playback;
film.ontimeupdate=progress;
film.onended=()=>{
  if(continuous&&queue.length)step(1);
  else {wantsPlayback=false;playback()}
};
film.onerror=()=>{
  $('#failure').hidden=false;
  wantsPlayback=false;
  playback();
};
seek.onpointerdown=e=>{seeking=true;seek.setPointerCapture(e.pointerId);film.pause()};
seek.oninput=()=>{if(film.readyState)film.currentTime=seek.valueAsNumber;progress()};
seek.onlostpointercapture=()=>{seeking=false;sync()};
const expand=$('#fullscreen');
expand.hidden=!document.fullscreenEnabled&&!film.webkitEnterFullscreen;
expand.onclick=async()=>{
  if(film.requestFullscreen&&document.fullscreenEnabled){
    film.controls=true;
    try{await film.requestFullscreen()}catch{film.controls=false}
  }else if(film.webkitEnterFullscreen)film.webkitEnterFullscreen();
};
document.addEventListener('fullscreenchange',()=>{film.controls=document.fullscreenElement===film});
document.addEventListener('visibilitychange',sync);
if('IntersectionObserver' in window)new IntersectionObserver(([entry])=>{
  visible=entry.isIntersecting;sync();
}).observe($('.feature'));
document.addEventListener('keydown',e=>{
  if(e.target!==document.body||!visible||e.altKey||e.metaKey||e.ctrlKey)return;
  if(e.code==='Space'){e.preventDefault();if(!e.repeat)$('#toggle').click()}
  if(e.key==='ArrowRight')step(1);
  if(e.key==='ArrowLeft')step(-1);
});
sound();render();choose(initial,wantsPlayback);
})();
