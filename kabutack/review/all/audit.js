(() => {
'use strict';
const $ = id => document.getElementById(id);
const list = Object.entries(AUDIT);
const sum = key => list.reduce((n, [, item]) => n + item[key], 0);
for (const [value, label] of [[list.length,'个条目'],[sum('primary'),'张档案图'],[sum('views'),'张视图'],[sum('frames'),'帧成片'],[sum('poses'),'个骨架姿态']]) {
  const block = document.createElement('div');
  const b = document.createElement('b');
  b.textContent = value.toLocaleString('zh-CN');
  block.append(b, label);
  $('stats').append(block);
}
const jump = $('jump');
for (const [id, r] of list) {
  const base = '../'+r.folder;
  const art = document.createElement('article');
  art.id = id;
  art.innerHTML =
    '<div><a href="'+base+'stills/pair.png"><img loading="lazy" src="'+base+'stills/pair.png" alt="'+r.name+'双姿态合照"></a>'+
    '<div class="extras"><a href="../../index.html#'+id+'">参考图</a><a href="../../blender/'+r.blend+'.blend">Blender 工程</a></div></div>'+
    '<div><h2><em>'+id+'</em>'+r.name+'</h2>'+
    '<div class="meta"><span>'+r.primary+' 张档案图</span><span>'+r.views+' 张视图</span><span>'+r.bones+' 根骨骼</span><span>'+r.poses+' 个姿态</span></div>'+
    '<p>'+r.detail+'</p><p class="limit"><strong>与参考图的差异</strong>'+r.limit+'</p>'+
    '<div class="links"><a href="'+base+'index.html">3D 审核</a><button type="button">逐帧看</button>'+
    '<a href="frames/'+id.toLowerCase()+'.jpg">'+r.frames+' 帧连图</a><a href="'+base+'motion.mp4">原片</a></div></div>';
  art.querySelector('button').onclick = () => openPlayer(id,r);
  $('records').append(art);
  jump.add(new Option(id+'　'+r.name,id));
}
function locate() {
  const id = location.hash.slice(1);
  const valid = Object.hasOwn(AUDIT,id);
  jump.value = valid ? id : '';
  $('back').href = 'index.html'+(valid ? '#'+id : '');
  if(valid) $(id).scrollIntoView();
  else if(id==='top') window.scrollTo(0,0);
}
jump.onchange = () => {location.hash = jump.value || 'top'; locate()};
window.addEventListener('hashchange', locate);
locate();

const panel = $('player'), movie = $('shot'), seek = $('seek');
let frame = 1;
function update(n) {
  frame = Math.max(1,Math.min(Number(seek.max),n));
  seek.value = frame;
  $('position').textContent = '第 '+frame+' / '+seek.max+' 帧';
  $('prev').disabled = frame===1;
  $('next').disabled = frame===Number(seek.max);
}
function to(n) {
  movie.pause();
  update(n);
  // Seek inside the selected frame, away from container timestamp rounding.
  movie.currentTime = (frame-.5)/30;
}
function openPlayer(id,item) {
  $('title').textContent = id+'　'+item.name;
  seek.max = item.frames;
  update(1);
  $('play').textContent = '播放';
  movie.src = '../'+item.folder+'motion.mp4';
  movie.preload = 'auto';
  movie.load();
  panel.showModal();
}
function sync() {
  if (!movie.seeking) update(Math.floor(movie.currentTime*30+1e-5)+1);
}
movie.ontimeupdate = movie.onseeked = sync;
movie.onpause = () => {sync(); $('play').textContent = '播放'};
movie.onclick = $('play').onclick = () => {
  if (movie.paused) {
    if(frame===Number(seek.max)) movie.currentTime = 0;
    movie.play().catch(()=>{$('play').textContent = '播放'});
  } else movie.pause();
};
movie.onplay = function tick() {
  if(!movie.paused) $('play').textContent = '暂停';
  sync();
  if(!movie.paused) requestAnimationFrame(tick);
};
panel.onclose = () => {movie.pause();movie.removeAttribute('src');movie.load()};
seek.oninput = () => to(seek.valueAsNumber);
$('prev').onclick = () => to(frame-1);
$('next').onclick = () => to(frame+1);
panel.addEventListener('keydown', e => {
  if (!['ArrowLeft','ArrowRight'].includes(e.key)) return;
  e.preventDefault();
  to(frame+(e.key==='ArrowRight'?1:-1)*(e.shiftKey?15:1));
},true);
})();
