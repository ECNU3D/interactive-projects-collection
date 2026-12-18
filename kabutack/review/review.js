(() => {
'use strict';
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const icon = id => '<svg aria-hidden="true"><use href="#'+id+'"/></svg>';
const press = (node, value) => node.setAttribute('aria-pressed',String(value));
const labels = reviewLabels;
const pairIds=['normal','super'];
const ids = Object.keys(labels);
const reviewIds = {...labels, change:reviewMotion};
const angles = {hero:'主视角',front:'正面',quarter:'斜前',right:'右侧',back:'背面',rear:'斜后',left:'左侧'};
const matches = reviewCharacter.matches;
const photos = new Map(PHOTOS.map(p=>[p.id,p]));
const lens = (id,angle) => angle==='hero' ? (id==='super'?'heroR':'heroL') : angle;
const state = {mode:'change',angle:'hero',compare:false,stills:false,linked:true,zoom:1,custom:false,active:'normal',fallback:false};
const engines = {}, pending = {}, stats = {}, poses = {}, scales={normal:1,super:1,extra:1,change:1};
const original=$('#original'), photoKind=$('#photoKind'), stage=$('#stage');
const film=$('#film'), seek=$('#seek'), play=$('#togglePlay'), backwards=$('#backwards');
const isMotion=()=>state.mode==='change';
const currentIds=()=>state.mode==='both'?pairIds:[state.mode];
const visible = id => currentIds().includes(id);
const motion={time:0,duration:0,rate:1,direction:1,playing:false,rig:false,video:false,step:-1};
// Direct media URLs also work when the review page is opened over file://.
const bgm=new Audio('bgm.m4a'), foley=new Audio('foley.m4a');
bgm.volume=.80;
foley.volume=.58;
// Keep the tune in key during slow motion. Mechanical transients may drop in pitch.
if('preservesPitch' in bgm)bgm.preservesPitch=true;
if('preservesPitch' in foley)foley.preservesPitch=false;
const tracks=[
  {audio:foley,button:$('#sound'),on:'#soundWaves',off:'#soundOff',enabled:true},
  {audio:bgm,button:$('#music'),on:'#musicNotes',off:'#musicOff',enabled:true}
];
function updateAudioButton(track){
  const {audio,button,enabled}=track;
  const forward=motion.direction>0;
  const audible=enabled&&forward;
  button.disabled=!forward;
  press(button,audible);
  button.querySelector('use').setAttribute('href',audible?track.on:track.off);
  button.title=forward?(enabled?'关闭':'开启')+button.getAttribute('aria-label'):'倒放时静音';
  // Mute in place so toggling a track cannot shift the beat by a decoder startup delay.
  audio.muted=!audible;
}
function syncTrack(track){
  updateAudioButton(track);
  const {audio}=track;
  if(!motion.playing||motion.direction<0||motion.video){audio.pause();return}
  if(audio.playbackRate!==motion.rate)audio.playbackRate=motion.rate;
  if(!audio.paused)return;
  audio.currentTime=motion.time;
  audio.play().catch(err=>{
    if(err.name==='AbortError'||!motion.playing)return;
    track.enabled=false;
    updateAudioButton(track);
  });
}
for(const track of tracks){
  track.audio.preload='auto';
  track.button.onclick=()=>{track.enabled=!track.enabled;syncTrack(track)};
}
const chapters=window.CHAPTERS||[[0,labels.normal]];
const fps=window.CHANGE_FPS||30;
const prevFrame=$('#prevFrame'), nextFrame=$('#nextFrame');
let frame=0,previous=0;
let syncing=false, beforeCompare='both';
const photoSelections=new Map();
const photoSelectionKey=()=>primary()+'-'+state.angle;
const primary = () => state.mode==='both'?state.active:state.mode;
const panel = (id,s) => $('#'+id+' '+s);
const opening = (id,yes) => {
  if(yes){pause();$('#'+id).showModal()}
  else $('#'+id).close();
};
const touch = matchMedia('(pointer:coarse)').matches;

// One shared playback clock keeps the geometry, chapter selection and scrubber in sync.
const formatTime = t=>t.toFixed(2).padStart(5,'0');
const chapterLabel=i=>String(i+1).padStart(2,'0')+'　'+chapters[i][1];
const stepChoice=$('#stepChoice');
$('#steps').style.setProperty('--count',chapters.length);
const steps=chapters.map(([t,label],i)=>{
  const button=document.createElement('button');
  button.dataset.step=i;
  button.disabled=true;
  button.title=label+' · '+formatTime(t)+' 秒';
  const number=document.createElement('span');
  number.textContent=String(i+1).padStart(2,'0');
  button.append(number,label);
  button.onclick=()=>jump(t);
  $('#steps').append(button);
  stepChoice.add(new Option(chapterLabel(i),i));
  return button;
});
stepChoice.disabled=true;
stepChoice.onchange=()=>jump(chapters[stepChoice.selectedIndex][0]);
function jump(time){
  pause();
  if(motion.video)film.currentTime=time;
  else position(time);
}
function configureTimeline(duration){
  motion.duration=duration;
  seek.max=String(duration);
  $('#length').textContent=formatTime(duration);
  $('#markers').replaceChildren();
  for(const [t] of chapters){
    if(t<=0||t>=duration)continue;
    const mark=document.createElement('b');
    mark.style.left=(100*t/duration)+'%';
    $('#markers').append(mark);
  }
  for(const button of steps)button.disabled=false;
  stepChoice.disabled=false;
  if(!motion.video){
    for(const node of [play,backwards,seek,$('#rig')])node.disabled=false;
  }
  if(location.hash==='#final') jump(motion.video?Math.max(0,duration-1/fps):duration);
  else position(0);
}
function position(t){
  const time=motion.time=Math.min(motion.duration,Math.max(0,t));
  if(!motion.video)engines.change.setTime(time);
  seek.value=String(time);
  seek.parentElement.style.setProperty('--at',100*time/motion.duration+'%');
  $('#elapsed').textContent=formatTime(time);
  prevFrame.disabled=time<=0;
  nextFrame.disabled=time>=motion.duration;
  let index=0;
  while(index+1<chapters.length&&chapters[index+1][0]<=time+.0001)index++;
  if(index!==motion.step){
    motion.step=index;
    stepChoice.selectedIndex=index;
    for(const [i,b] of steps.entries()){
      if(i===index)b.setAttribute('aria-current','step');
      else b.removeAttribute('aria-current');
    }
  }
  seek.setAttribute('aria-valuetext',chapters[index][1]+'，'+formatTime(time)+' 秒');
  if(!motion.playing)playLabel();
}
const finished=()=>motion.direction>0?motion.time>=motion.duration:motion.time<=0;
function playLabel(){
  const reverse=motion.direction<0;
  const label=motion.playing?'暂停':finished()?'重新播放':reverse?'继续倒放':motion.time>0?'继续播放':reviewPlay;
  $('#togglePlay span').textContent=label;
  $('#togglePlay use').setAttribute('href',motion.playing?'#pause':'#play');
  play.title=label+'（空格）';
  play.setAttribute('aria-label',label);
  press(backwards,reverse);
  $('#backwards span').textContent=reverse?'正放':'倒放';
  backwards.title=reverse?'切换为正向播放':'切换为反向播放';
  backwards.setAttribute('aria-label',reverse?'正向播放':'反向播放');
}
function tick(now){
  if(!motion.playing)return;
  const elapsed=Math.max(0,now-previous)*.001;
  previous=now;
  // Both media clocks run together even when one stem is muted.
  // Reverse playback and unavailable media use the frame clock.
  let next=motion.time+elapsed*motion.rate*motion.direction;
  let clockSet=false;
  for(const {audio} of tracks){
    if(audio.paused||audio.error||audio.seeking||audio.readyState<HTMLMediaElement.HAVE_CURRENT_DATA)continue;
    // Rejoin after a late load without continually seeking the secondary track.
    if(Math.abs(audio.currentTime-next)>.12)audio.currentTime=Math.min(next,motion.duration);
    else if(!clockSet){next=audio.currentTime;clockSet=true}
  }
  position(next);
  if(finished())pause();
  else frame=requestAnimationFrame(tick);
}
function pause(){
  for(const {audio} of tracks)audio.pause();
  if(motion.video)film.pause();
  if(!motion.playing)return;
  cancelAnimationFrame(frame);
  motion.playing=false;
  playLabel();
}
function start(){
  if(!isMotion()||motion.video||!motion.duration)return;
  if(finished())position(motion.direction>0?0:motion.duration);
  motion.playing=true;
  tracks.forEach(syncTrack);
  previous=performance.now();
  playLabel();
  cancelAnimationFrame(frame);
  frame=requestAnimationFrame(tick);
}
play.onclick=()=>motion.playing?pause():start();
backwards.onclick=()=>{motion.direction*=-1;start()};
function stepFrame(delta){
  const exact=motion.time*fps;
  const quantized=delta>0?Math.floor(exact+.00001):Math.ceil(exact-.00001);
  jump((quantized+delta)/fps);
}
prevFrame.onclick=()=>stepFrame(-1);
nextFrame.onclick=()=>stepFrame(1);
seek.title='拖动定位，左右方向键逐帧查看';
seek.onpointerdown=pause;
seek.oninput=()=>jump(seek.valueAsNumber);
$('#speed').onchange=e=>{motion.rate=Number(e.target.value);tracks.forEach(syncTrack)};
$('#rig').onclick=()=>{
  motion.rig=!motion.rig;
  engines.change.showRig(motion.rig);
  press($('#rig'),motion.rig);
  $('#rig').title=motion.rig?'隐藏骨架':'显示骨架';
  $('#rig span').textContent=$('#rig').title;
};
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
const characters=$('#characters');
characters.addEventListener('toggle',()=>{
  if(!characters.open)return;
  pause();
  const list=characters.querySelector('.character-menu');
  const active=list.querySelector('[aria-current]');
  list.scrollTop=Math.max(0,active.offsetTop-list.clientHeight/2);
});
characters.querySelector('[aria-current]').onclick=e=>{e.preventDefault();characters.open=false};
document.addEventListener('pointerdown',e=>{
  if(!characters.contains(e.target))characters.open=false;
});
characters.addEventListener('focusout',e=>{
  if(e.relatedTarget&&!characters.contains(e.relatedTarget))characters.open=false;
});

for(const [angle,label] of Object.entries(angles)){
  const btn=document.createElement('button');
  btn.dataset.angle=angle;
  btn.innerHTML=(angle==='hero'?icon('cube'):'')+label;
  btn.onclick=()=>changeAngle(angle);
  $('#angles').append(btn);
}
function markAngle(){
  for(const b of $$('[data-angle]')){
    b.hidden=state.compare&&b.dataset.angle==='hero';
    press(b,!state.custom&&state.angle===b.dataset.angle);
  }
}
function scaleLabel(){
  $('#percent').textContent=Math.round(state.zoom*100)+'%';
  for(const b of $$('[data-scale]')) b.disabled=Number(b.dataset.scale)>0?state.zoom>=3:state.zoom<=.6;
}
function setScale(value,all=false){
  state.zoom=Math.max(.6,Math.min(3,value));
  syncing=true;
  for(const id of currentIds()){
    if(!all&&!state.linked&&state.mode==='both'&&primary()!==id)continue;
    scales[id]=state.zoom;
    engines[id]?.setZoom(state.zoom);
    if(id!=='change')panel(id,'.still').style.scale=String(state.zoom);
  }
  syncing=false;
  if(state.compare)original.style.scale=String(state.zoom);
  scaleLabel();
}
function clearPans(){
  for(const img of $$('.still,#original'))img.style.translate='0px 0px';
}
// Match the elevated Blender turntable for the four arena posts. Flat
// elevations would hide an entire pair of posts behind the other pair.
function frameView(engine,id){
  if(reviewRobot.code!=='ARENA'||id==='change'){
    engine.setView(lens(id,state.angle));
    return;
  }
  const hero=state.angle==='hero';
  const azimuth={front:0,quarter:34,right:90,back:180,rear:-143,left:-90};
  const az=(hero?29:azimuth[state.angle]+24)*Math.PI/180;
  const tilt=(hero?26:28)*Math.PI/180;
  const r=6*Math.cos(tilt);
  engine.setPose({eye:[r*Math.sin(az),6*Math.sin(tilt),r*Math.cos(az)],target:[0,0,0],zoom:scales[id]});
}
function changeAngle(angle){
  state.custom=false;
  state.angle=state.compare&&angle==='hero'?'front':angle;
  clearPans();
  for(const id of currentIds()){
    delete poses[id];
    if(engines[id])frameView(engines[id],id);
    if(state.stills){
      const path='stills/'+id+'-'+state.angle+'.png';
      panel(id,'.still').src=path;
      panel(id,'.meta a').href=path;
    }
  }
  if(state.compare)selectPhoto();
  markAngle();
}
function showPhoto(){
  const photo=photos.get(photoKind.value);
  const [,form,views,caption]=photo.entries.find(([id])=>id===reviewRobot.id);
  // Preserve the recorded camera direction for substitute angles and paired shots.
  $('#photo h2').textContent=views.length>1?views.join('与'):
    views.includes(angles[state.angle])?'参考原图':views[0]+'参考';
  original.src=$('#raw').href=reviewRoot+'../'+photo.path;
  original.alt=reviewRobot.name+' · '+form+(['普通','超级','车轮','飞行','合体'].includes(form)?'形态':'')+' · '+caption+' · '+photo.by;
  original.title=original.alt;
  original.style.translate='0px 0px';
  original.style.scale=String(state.zoom);
}
function selectPhoto(){
  const choices=matches[primary()][state.angle];
  photoKind.replaceChildren();
  for(const key of choices){
    const photo=photos.get(key);
    const [, ,views,caption]=photo.entries.find(([id])=>id===reviewRobot.id);
    const source=key.startsWith('k-')?'玩具 A':key.startsWith('r-')?'玩具 B':photo.kind;
    const detail=reviewRobot.code==='B01'?views[0]:caption;
    photoKind.add(new Option(source+' · '+detail,key));
    photoKind.lastChild.title=photo.by;
  }
  photoKind.selectedIndex=photoSelections.get(photoSelectionKey())??0;
  photoKind.disabled=choices.length===1;
  showPhoto();
}
photoKind.onchange=()=>{
  photoSelections.set(photoSelectionKey(),photoKind.selectedIndex);
  showPhoto();
};
function layout(reset=true){
  const dual=state.mode==='both';
  const animated=isMotion(), video=animated&&motion.video;
  if(!animated&&!dual)state.active=state.mode;
  if(dual&&!pairIds.includes(state.active))state.active='normal';
  document.body.classList.toggle('rendered',state.stills);
  document.body.classList.toggle('motion',animated);
  document.body.classList.toggle('video',video);
  $('#transport').hidden=!animated||video;
  $('#change').hidden=!animated;
  $('#change .viewport').hidden=video;
  $('#change .loading').hidden=video||!!stats.change;
  $('#film').hidden=!video;
  $('#music').hidden=$('#sound').hidden=$('#rig').hidden=!animated||video;
  $('#match').hidden=$('#render').hidden=animated;
  $('#angles').hidden=$('.controls').hidden=video;
  stage.classList.toggle('split',dual||state.compare);
  stage.classList.toggle('comparing',state.compare);
  for(const b of $$('[data-mode]'))press(b,b.dataset.mode===state.mode);
  press($('#render'),state.stills);
  press($('#match'),state.compare);
  press($('#lock'),state.linked);
  $('#lock').hidden=!dual||state.stills;
  $('#photo').hidden=!state.compare;
  $('#render').disabled=state.fallback;
  $('#render').title=state.fallback?'当前浏览器无法使用实时 3D，已切换为渲染图':state.stills?'返回实时 3D':'查看 Blender 渲染图';
  $('#render span').textContent=state.stills?'实时 3D':'渲染图';
  $('#render svg use').setAttribute('href',state.stills?'#cube':'#camera');
  if(state.fallback)$('#render span').textContent='渲染图';
  $('#render').setAttribute('aria-label',$('#render').title);
  $('#tip').textContent=state.stills?
    (state.fallback?'已切换到静态渲染图　·　':'')+'选择角度查看渲染图　·　拖动平移':
    touch?'单指旋转　·　双指缩放或平移':'拖动旋转　·　滚轮缩放　·　右键平移';
  if(video)$('#tip').textContent='实时 3D 不可用，已切换到本地渲染视频';
  for(const id of ids){
    $('#'+id).hidden=!visible(id);
    panel(id,'.viewport').hidden=state.stills;
    panel(id,'.still').hidden=!state.stills;
    panel(id,'.loading').hidden=state.stills||!!stats[id];
    const meta=panel(id,'.meta');
    if(state.stills){
      meta.innerHTML=icon('camera')+'Blender  <a target="_blank" rel="noopener">原尺寸 '+icon('external')+'</a>';
    }else{
      meta.innerHTML=stats[id]?icon('cube')+'实时 3D　·　'+(stats[id].triangles/10000).toFixed(1)+' 万三角面':'';
    }
  }
  if(!state.stills&&!video){
    for(const id of currentIds()){
      if(engines[id])engines[id].resize();
      else if(!pending[id])pending[id]=loadPreview(id);
    }
  }
  if(reset){changeAngle(state.angle);setScale(1,true)}
  else{markAngle();scaleLabel()}
}
for(const b of $$('[data-mode]')) b.onclick=()=>{
  if(state.mode===b.dataset.mode)return;
  pause();
  if(isMotion()&&motion.previousStills)state.stills=true;
  state.mode=b.dataset.mode;
  if(isMotion()){
    state.compare=false;
    motion.previousStills=state.stills;
    state.stills=false;
  }else if(state.mode==='both')state.compare=false;
  else if(state.compare)beforeCompare=state.mode;
  layout();
};
$('#match').onclick=()=>{
  state.compare=!state.compare;
  if(state.compare){beforeCompare=state.mode;state.mode=primary()}
  else state.mode=beforeCompare;
  layout();
};
$('#render').onclick=()=>{state.stills=!state.stills;layout()};
$('#lock').onclick=()=>{
  state.linked=!state.linked;
  press($('#lock'),state.linked);
  $('#lock').title=state.linked?'取消联动':'联动旋转和缩放';
  if(state.linked){
    const pose=poses[primary()];
    if(pose&&state.custom)for(const id of pairIds)engines[id]?.setPose(pose);
    else changeAngle(state.angle);
    setScale(state.zoom,true);
  }
};
for(const b of $$('[data-scale]')) b.onclick=()=>setScale(state.zoom+Number(b.dataset.scale),state.stills);
$('#percent').onclick=()=>{setScale(1,true);clearPans()};
$('#home').onclick=()=>{changeAngle('hero');setScale(1,true)};
$('#screen').hidden=!document.fullscreenEnabled;
$('#screen').onclick=async()=>{
  if(document.fullscreenElement)await document.exitFullscreen();
  else await document.documentElement.requestFullscreen();
};
document.addEventListener('fullscreenchange',()=>{
  const label=document.fullscreenElement?'退出全屏':'全屏';
  $('#screen').title=label;
  $('#screen').setAttribute('aria-label',label);
});
for(const img of $$('.still,#original')){
  let drag=null;
  img.onpointerdown=e=>{
    if(e.button!==0)return;
    const [x,y]=img.style.translate.split(' ').map(parseFloat);
    drag={x:e.clientX-(x||0),y:e.clientY-(y||0)};
    img.setPointerCapture(e.pointerId);
    img.style.cursor='grabbing';
  };
  img.onpointermove=e=>{
    if(!drag)return;
    img.style.translate=(e.clientX-drag.x)+'px '+(e.clientY-drag.y)+'px';
  };
  img.onlostpointercapture=()=>{drag=null;img.style.cursor='grab'};
  img.onwheel=e=>{
    e.preventDefault();
    setScale(state.zoom*Math.exp(-e.deltaY*.0012),true);
  };
  img.ondblclick=()=>$('#percent').click();
}
function bindViewer(id,host){
  const other=id==='normal'?'super':'normal';
  let wheel=false;
  host.addEventListener('wheel',()=>{wheel=true},{capture:true,passive:true});
  host.addEventListener('pointerdown',()=>{
    wheel=false;
    state.active=id;
    state.zoom=scales[id];
    scaleLabel();
  },true);
  host.addEventListener('previewpose',event=>{
    if(syncing||state.stills||wheel)return;
    state.active=id;
    poses[id]=event.detail;
    state.custom=true;
    markAngle();
    if(state.linked&&state.mode==='both'){
      syncing=true;
      engines[other]?.setPose(event.detail);
      poses[other]=event.detail;
      syncing=false;
    }
  });
  host.addEventListener('previewzoom',event=>{
    if(syncing||state.stills)return;
    state.active=id;
    state.zoom=scales[id]=event.detail;
    if(state.linked&&state.mode==='both'){
      syncing=true;
      engines[other]?.setZoom(state.zoom);
      scales[other]=state.zoom;
      syncing=false;
    }
    if(state.compare)original.style.scale=String(state.zoom);
    scaleLabel();
  });
}
async function loadGlb(id){
  // Compressed copies allow double-click launch without file:// fetch access.
  if('DecompressionStream' in window&&window.KABU[id]){
    const bytes=Uint8Array.from(atob(window.KABU[id]),ch=>ch.charCodeAt(0));
    const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
    const data=await new Response(stream).arrayBuffer();
    delete window.KABU[id];
    return data;
  }
  const response=await fetch('models/'+id+'.glb');
  if(!response.ok)throw new Error('无法读取模型文件');
  return response.arrayBuffer();
}
async function loadPreview(id){
  try{
    const data=await loadGlb(id);
    if(id!=='change'&&state.fallback)return;
    const host=panel(id,'.viewport');
    bindViewer(id,host);
    const engine=engines[id]=window.createPreview(host);
    stats[id]=await engine.load(data);
    frameView(engine,id);
    if(id==='change'){
      const duration=stats[id].duration;
      if(!Number.isFinite(duration)||duration<=0)throw new Error('模型缺少动画');
      configureTimeline(duration);
    }
    engine.setZoom(scales[id]);
    host.querySelector('canvas').addEventListener('webglcontextlost',error=>fallback(id,error));
    if(visible(id)&&!state.stills)layout(false);
  }catch(error){fallback(id,error)}
}
function fallback(id,error){
  if(id==='change'){
    if(motion.video)return;
    console.warn('实时动画不可用，切换到本地渲染视频',error);
    pause();
    motion.video=true;
    engines.change?.dispose();
    delete engines.change;
    film.onloadedmetadata=()=>configureTimeline(film.duration);
    film.ontimeupdate=()=>{if(motion.duration)position(film.currentTime)};
    film.onerror=()=>{
      $('#change .loading').hidden=false;
      $('#change .loading').textContent='视频暂时无法播放，可切换到独立视图查看';
    };
    film.src='motion.mp4';
    film.load();
  }else{
    if(state.fallback)return;
    console.warn('实时预览不可用，显示离线渲染图',error);
    state.fallback=true;
    if(isMotion())motion.previousStills=true;
    else state.stills=true;
    for(const name of ids){
      engines[name]?.dispose();
      delete engines[name];
    }
  }
  layout();
}
const opinionKey='kabutack.'+reviewRobot.code+'.review.v1';
let opinions={};
try{opinions=JSON.parse(localStorage.getItem(opinionKey))||{}}catch{}
for(const [id,title] of Object.entries(reviewIds)){
  const saved=opinions[id]||{};
  const html='<div class="field"><label for="notes-'+id+'">'+title+'</label>'+
    (id==='change'?'<button id="stamp" type="button" hidden></button>':'')+
    '<select aria-label="'+title+'审核结果" id="status-'+id+'"><option>待审核</option><option>需要修改</option><option>通过</option></select></div>'+
    '<textarea id="notes-'+id+'" placeholder="'+(id==='change'?'记录时间、动作细节和修改意见…':'记录观察角度、部位和修改意见…')+'"></textarea>';
  $('#forms').insertAdjacentHTML('beforeend',html);
  $('#notes-'+id).value=saved.notes||'';
  $('#status-'+id).value=saved.status||'待审核';
}
function collect(){
  let changed=false;
  for(const id of Object.keys(reviewIds)){
    const status=$('#status-'+id).value;
    const notes=$('#notes-'+id).value;
    opinions[id]={status,notes};
    changed||=!!notes||status!=='待审核';
  }
  $('#feedback i').hidden=!changed;
}
function storeOpinion(){
  collect();
  try{localStorage.setItem(opinionKey,JSON.stringify(opinions))}
  catch{$('#saveState').textContent='浏览器未能本地保存，请在关闭页面前导出审核意见。'}
}
collect();
$('#forms').oninput=storeOpinion;
$('#feedback').onclick=()=>{
  opening('drawer',true);
  $('#stamp').hidden=!isMotion()||!motion.duration;
  $('#stamp').textContent='插入 '+formatTime(motion.time)+' 秒';
};
$('#stamp').onclick=()=>{
  const note=$('#notes-change');
  const view=motion.video?'视频':state.custom?'自由视角':angles[state.angle];
  note.value+=(note.value.trim()?'\n':'')+'['+formatTime(motion.time)+' 秒 · '+chapters[motion.step][1]+' · '+view+'] ';
  note.focus();
  note.selectionStart=note.selectionEnd=note.value.length;
  storeOpinion();
};
$('#files').onclick=()=>opening('links',true);
for(const b of $$('[data-close]'))b.onclick=()=>opening(b.closest('dialog').id,false);
for(const d of $$('dialog'))d.onclick=e=>{
  const r=d.getBoundingClientRect();
  if(e.target===d&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))d.close();
};
$('#save').onclick=()=>{
  storeOpinion();
  const contents=[reviewRobot.name+' · '+reviewSet+'模型审核',new Date().toLocaleString('zh-CN')];
  for(const [id,title] of Object.entries(reviewIds))contents.push('',title+' · '+opinions[id].status,opinions[id].notes.trim()||'暂无意见');
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob(['\ufeff',contents.join('\r\n')],{type:'text/plain;charset=utf-8'}));
  a.download=reviewRobot.name+reviewSet+'审核意见.txt';
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),2000);
};
document.addEventListener('keydown',e=>{
  if(characters.open){
    if(e.key==='Escape'){
      characters.open=false;
      characters.querySelector('summary').focus();
    }
    return;
  }
  if($('dialog[open]')||e.ctrlKey||e.altKey||e.metaKey||e.target.closest('select,textarea,video'))return;
  if(isMotion()&&motion.video)return;
  if(isMotion()&&e.code==='Space'&&!e.target.closest('button,a,summary')){
    e.preventDefault();
    if(!e.repeat)play.click();
    return;
  }
  if(e.target===seek){
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
      stepFrame(e.key==='ArrowRight'?1:-1);
      e.preventDefault();
      return;
    }
    const jumps={ArrowUp:.25,ArrowDown:-.25,Home:-motion.duration,End:motion.duration};
    if(Object.hasOwn(jumps,e.key)){
      jump(motion.time+jumps[e.key]);
      e.preventDefault();
    }
    return;
  }
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
    const options=Object.keys(angles).filter(a=>!state.compare||a!=='hero');
    changeAngle(options[(options.indexOf(state.angle)+(e.key==='ArrowRight'?1:-1)+options.length)%options.length]);
    e.preventDefault();
  }
  if(e.key==='0')$('#home').click();
});
// A static deep link skips loading the rig until the motion tab is opened.
const initial=location.hash.slice(1);
if([...ids,'both'].includes(initial))state.mode=initial;
layout();
})();
