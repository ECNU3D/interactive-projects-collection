'use strict';

const $ = q => document.querySelector(q);
const icon = name => '<svg aria-hidden="true"><use href="#i-' + name + '"/></svg>';
const photo = new Map(PHOTOS.map(p => [p.id, p]));
const modeText = mode => ['普通','超级','合体','飞行','车轮'].includes(mode) ? mode + '形态' : mode;
const hits = (id, p) => p.entries.find(([i]) => id === i);
const types = {剧照:'剧照',图鉴:'角色图鉴',玩具:'玩具实拍',商品:'商品展示',自制:'自制模型',图卡:'印刷图卡',周边:'授权周边'};
const directions = ['正面','背面','侧面','斜前','斜后','俯视','仰视','特写'];
const pick = s => s.trim().toLowerCase().replace(/[ .·_-]+/g,'').replace('丽','莉');
const modal = $('#popup');
const closeButton = '<button data-close class="icon-btn" aria-label="关闭">'+icon('cross')+'</button>';
const pinned = [];
let hero, mode, items, shown, pos, messageTimer;
const priority = ['k-20','k-61','k-25','r-25','l-19','k-21','k-62','r-13','l-18','k-22','k-63','k-66','k-23','k-64','r-12','r-26'];
function nav() {
  const term = pick($('#search').value);
  let prev = '', out = '';
  for (const c of ROBOTS) {
    if (![c.name,c.code,c.jp,c.group,c.id+''].some(t=>pick(t).includes(term))) continue;
    if (c.group !== prev) {
      prev = c.group;
      out += '<h2>'+prev+'</h2>';
    }
    out += '<a href="#'+c.code+'" '+(c===hero?'aria-current="page"':'')+'><img alt="" src="'+photo.get(c.hero[0]).path+'"><span>'+c.name+
      '</span><small>'+(c.id<=10?c.code.slice(1):'')+'</small></a>';
  }
  $('nav').innerHTML = out || '<p>没有匹配的角色</p>';
}
function showMenu(open){
  document.body.classList.toggle('menu-open',open);
  $('#scrim').hidden=!open;
  $('#menu').setAttribute('aria-expanded',String(open));
  if(open) $('nav [aria-current]')?.scrollIntoView({block:'nearest'});
}
function options(el,label,values) {
  el.innerHTML = '<option value="">'+label+'</option>'+values.map(v=>'<option value="'+v+'">'+(types[v]||v)+'</option>').join('');
}
const availableModels=ROBOTS.filter(robot=>REVIEW_CHARACTERS[robot.code]);
const reviewUrl=robot=>'review/'+REVIEW_CHARACTERS[robot.code].folder+'index.html';
const modelLink=$('.model-link');
function updateReview(){
  const ready=availableModels.includes(hero);
  document.body.dataset.character=hero.code;
  modelLink.href=ready?reviewUrl(hero):'#models';
  modelLink.title=ready?hero.name+'模型审核':'选择审核角色';
  modelLink.setAttribute('aria-label',modelLink.title);
}
modelLink.onclick=e=>{
  if(availableModels.includes(hero))return;
  e.preventDefault();
  popup('model-list','<div class="bar"><strong>模型审核</strong>'+closeButton+'</div>'+
    availableModels.map(r=>'<a href="'+reviewUrl(r)+'"><img src="'+photo.get(r.hero[0]).path+'" alt="">'+
      '<b>'+r.name+'</b><small>'+r.code+'</small>'+icon('arrow')+'</a>').join(''));
};
function refresh() {
  modal.close();
  hero = ROBOTS.find(c=>c.code===location.hash.slice(1)) || ROBOTS[0];
  updateReview();
  mode = '';
  items=PHOTOS.filter(p=>hits(hero.id,p));
  const order = p => hero.id===1 && priority.includes(p.id) ? priority.indexOf(p.id) : 25 +
    ({剧照:0,图鉴:1,玩具:2,商品:3,图卡:4,周边:5,自制:6}[p.kind]) * 10 + hero.modes.indexOf(hits(hero.id,p)[1]);
  items.sort((a,b)=>order(a)-order(b));
  nav();
  document.title=hero.name+' · 铁甲小宝影像档案';
  const id=hero.id<=10?'B-'+hero.code.slice(1):hero.code;
  const shots = items.filter(p=>p.kind==='剧照').length;
  $('#overview').innerHTML=
    '<div class="summary"><div class="series"><b>'+id+'</b>'+hero.group+'</div>'+
    '<h1>'+hero.name+'</h1><div class="jp" lang="ja">'+hero.jp+'</div>'+
    '<div class="stats"><b>'+items.length+'</b> 张图片<i></i><b>'+shots+'</b> 张剧照<i></i><b>'+
    new Set(items.map(p=>p.source)).size+'</b> 个来源</div></div>'+
    '<div class="lineup cols'+hero.hero.length+'">'+hero.hero.map(pid=>{
      const p=photo.get(pid), m=hits(hero.id,p)[1];
      return '<button data-view="'+pid+'" title="放大查看 · '+types[p.kind]+'"><img src="'+p.path+'" alt="'+hero.name+modeText(m)+
        '"><span>'+modeText(m)+icon('ext')+'</span></button>';
    }).join('')+'</div>';
  options($('#angle'),'全部角度',directions.filter(a=>items.some(p=>hits(hero.id,p)[2].includes(a))));
  options($('#kind'),'全部来源',Object.keys(types).filter(k=>items.some(p=>p.kind===k)));
  render();
  $('footer').innerHTML = '<span>铁甲小宝　/　'+hero.name+'</span><button data-top>回到顶部 ↑</button>';
  window.scrollTo(0,0);
  showMenu(false);
  if (matchMedia('(min-width: 821px)').matches) $('nav [aria-current]')?.scrollIntoView({block:'nearest'});
}
function matched(p) {
  const entry=hits(hero.id,p);
  return (!$('#angle').value || entry[2].includes($('#angle').value)) && (!$('#kind').value || $('#kind').value===p.kind);
}
const pinnedAt = p => pinned.findIndex(v=>v.p===p);
function toggleButton(p) {
  const active = pinnedAt(p)>-1;
  const title = active?'从对比台移除':'加入对比台';
  return '<button data-pin="'+p.id+'" class="icon-btn pin" aria-label="'+title+'" aria-pressed="'+active+'" title="'+title+'">'+icon(active?'check':'compare')+'</button>';
}
function render() {
  const filtered = items.filter(matched);
  const forMode = m => filtered.filter(p=>!m || hits(hero.id,p)[1]===m);
  shown = forMode(mode);
  $('#tabs').innerHTML=['',...(hero.modes.length>1?hero.modes:[])].map(m=>
    '<button data-mode="'+m+'" aria-pressed="'+(mode===m)+'">'+(m?modeText(m):'全部图片')+'<b>'+forMode(m).length+'</b></button>').join('');
  $('#grid').innerHTML=shown.map((p,i)=>{
    const [,m,angles,title]=hits(hero.id,p);
    const css=p.id.startsWith('k-')?'cool':p.kind==='剧照'?'still':'';
    return '<article><button class="card '+css+'" data-view="'+p.id+'"><div class="imgbox"><img loading="'+(i<8?'eager':'lazy')+
      '" src="'+p.path+'" alt="'+hero.name+modeText(m)+' · '+title+'"></div>'+
      '<strong>'+title+'</strong><small>'+modeText(m)+'<i></i>'+types[p.kind]+'</small></button>'+toggleButton(p)+'</article>';
  }).join('') || '<div class="empty">这个组合暂无图片<button class="primary" data-reset>清除筛选</button></div>';
  const gallery = $('#gallery');
  if (gallery.getBoundingClientRect().top < 0) gallery.scrollIntoView();
}
function alertText(text){
  clearTimeout(messageTimer);
  $('#notice').textContent=text;
  $('#notice').hidden=false;
  messageTimer=setTimeout(()=>$('#notice').hidden=true,2600);
}
function toggle(p,c=hero){
  const n=pinnedAt(p);
  if(n!==-1) pinned.splice(n,1);
  else if(pinned.length<2) pinned.push({p,c});
  else {
    if(modal.open) { comparePage(); return; }
    alertText('对比台已有两张图片，请先移除一张');
    return;
  }
  $('#total').textContent=pinned.length;
  document.querySelectorAll('[data-pin="'+p.id+'"]').forEach(b=>b.outerHTML=toggleButton(p));
}
function popup(type,body) {
  modal.className=type;
  modal.innerHTML=body;
  if(!modal.open) modal.showModal();
  modal.scrollTop=0;
  modal.querySelector('[data-close]').focus({preventScroll:true});
}
function source(p) {
  return '<a href="'+p.source+'" rel="noopener noreferrer" target="_blank">'+p.by+icon('ext')+'</a>';
}
function show(p,step=0) {
  if(!shown.includes(p)) { mode='';$('#kind').value='';$('#angle').value='';render(); }
  pos=(shown.indexOf(p)+step+shown.length)%shown.length;
  p=shown[pos];
  const [,m,angles,title]=hits(hero.id,p);
  const info=hero.name+' · '+modeText(m)+' / '+title;
  popup('viewer','<div class="bar"><strong>'+info+'</strong><span class="count">'+(pos+1)+' / '+shown.length+
    '</span><button class="icon-btn" data-zoom aria-pressed="false" aria-label="原始尺寸" title="原始尺寸">'+icon('zoom')+'</button>'+
    toggleButton(p)+closeButton+'</div><div class="frame"><div class="fit"><img data-zoom src="'+p.path+'" alt="'+info+'"></div>'+
    (shown.length>1?'<button class="icon-btn prev" data-step="-1" aria-label="上一张">'+icon('arrow')+
    '</button><button class="icon-btn next" data-step="1" aria-label="下一张">'+icon('arrow')+'</button>':'')+
    '</div><div class="meta"><span>'+types[p.kind]+'　'+angles.join(' / ')+'　'+p.w+' × '+p.h+
    '</span>'+source(p)+'<a href="'+p.path+'" target="_blank" rel="noopener">查看原图'+icon('ext')+'</a></div>');
}
function comparePage(){
  let body='';
  for(let j=0;j<2;j++){
    const pair=pinned[j];
    if(!pair){
      body+='<div class="empty"><p>点图片右上角的 '+icon('compare')+' 加入对比</p><button data-close class="primary">继续选图</button></div>';
      continue;
    }
    const {p,c}=pair;
    const [,m,,title]=hits(c.id,p);
    body+='<section><div class="bar"><strong>'+c.name+' · '+modeText(m)+'</strong>'+
      '<button data-remove="'+j+'">移除</button></div><div class="fit"><img src="'+p.path+'" alt="'+title+'"></div>'+
      '<div class="meta"><span>'+title+' · '+types[p.kind]+'</span>'+source(p)+'</div></section>';
  }
  popup('compare','<div class="bar"><strong>对比台</strong><span class="count">'+pinned.length+' / 2</span>'+
    (pinned.length?'<button data-clear>清空</button>':'')+closeButton+'</div><div class="pairs">'+body+'</div>');
}
function about(){
  popup('about','<div class="bar"><strong>档案说明</strong>'+closeButton+'</div><section>'+
    '<h3>'+hero.name+'</h3><p>'+hero.note+'</p><h3>照片范围</h3>'+
    '<p>共 '+PHOTOS.length+' 张原图，分为 '+ROBOTS.length+' 个条目。合照可在多个角色下查到，图库总数只计一次。角度按可见方向标注，照片含透视，不能直接量取尺寸。</p>'+
    '<p>剧照包含分集配图与修复前后对照。图鉴、印刷图卡、商品展示、玩具实拍和自制模型各自标注。图片归原作者或权利人所有，仅作查阅。</p>'+
    '<p>日版第 46 集的护士机器人和圣诞特别篇的量产型 A 机器人暂缺可确认的独立图片。特别篇部分名称按日文原名或描述标记。</p>'+
    '<h3>Blender 材质与灯光测试</h3><a href="blender/preview.png" target="_blank"><img alt="材质样块渲染预览" src="blender/preview.png"></a>'+
    '<p>校准棚包含两组通用样块、8 款材质和 9 个机位。</p><h3>模型与动画</h3><div class="links"><a href="review/all/index.html">模型总览'+icon('arrow')+'</a>'+
    availableModels.map(r=>'<a href="'+reviewUrl(r)+'">'+r.name+icon('arrow')+'</a>').join('')+'</div>'+
    '<div class="links"><a href="照片索引.csv" download>下载照片索引 ↓</a><a href="blender/studio.blend" download>Blender 校准棚 ↓</a></div></section>');
}
$('#search').addEventListener('input',nav);
$('#search').addEventListener('keydown',e=>{if(e.key==='Enter') $('nav a')?.click()});
$('#angle').addEventListener('change',render);
$('#kind').addEventListener('change',render);
$('#about').onclick=about;
$('#compare').onclick=comparePage;
$('#menu').onclick=()=>showMenu(!document.body.classList.contains('menu-open'));
$('#scrim').onclick=()=>showMenu(false);
$('nav').onclick=e=>{ if(e.target.closest('a')) { $('#search').value=''; showMenu(false); if(e.target.closest('a').hash===location.hash) refresh(); } };
document.addEventListener('click',e=>{
  const b=e.target.closest('button,[data-zoom]');
  if(!b)return;
  const d=b.dataset;
  if('mode' in d) {mode=d.mode;render();}
  if('reset' in d) {mode='';$('#kind').value='';$('#angle').value='';render();}
  if('top' in d) window.scrollTo(0,0);
  if('close' in d) modal.close();
  if('pin' in d) toggle(photo.get(d.pin));
  if('view' in d) show(photo.get(d.view));
  if('step' in d) show(shown[pos],Number(d.step));
  if('zoom' in d){
    const frame=$('.fit'), on=frame.classList.toggle('actual');
    $('button[data-zoom]').setAttribute('aria-pressed',on);
    frame.scrollTo((frame.scrollWidth-frame.clientWidth)/2,(frame.scrollHeight-frame.clientHeight)/2);
  }
  if('remove' in d){toggle(pinned[Number(d.remove)].p);comparePage();}
  if('clear' in d){while(pinned.length)toggle(pinned[0].p);comparePage();}
});
modal.addEventListener('click',e=>{if(e.target===modal)modal.close()});
window.addEventListener('keydown',e=>{
  if(!modal.open && e.key==='Escape') showMenu(false);
  if(!modal.open || modal.className!=='viewer')return;
  if(['ArrowLeft','ArrowRight'].includes(e.key)){
    e.preventDefault();
    show(shown[pos],e.key==='ArrowLeft'?-1:1);
  }
});
window.addEventListener('hashchange',refresh);
refresh();
