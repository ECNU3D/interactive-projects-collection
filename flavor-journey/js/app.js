(() => {
'use strict';
const $ = s => document.querySelector(s);
const page = $('#page'), panel = $('#panel'), zoom = $('#zoom');
const {chapters,cast,intro,ending} = window.JOURNEY;
const nav = {story:['scroll','剧情总览'], gallery:['image','美术图鉴'], play:['game','关卡试玩'], original:['book','原作资料']};
const num = '一二三四五六', states = ['待审核','已通过','需修改'];
const key = 'flavor-journey:review:v1';
const art = [], records = [], groups = ['主视觉','角色','场景','食材','厨具','成菜'];
const statusOf = id => state.reviews[id]?.status || 0;
let state = {reviews:{},wins:[]}, storageOK = true;
try {
  const data = JSON.parse(localStorage.getItem(key));
  if(data?.reviews && Array.isArray(data?.wins)){
    state.reviews=data.reviews;
    state.wins=[...new Set(data.wins.filter(i=>Number.isInteger(i)&&chapters[i]))];
  }
} catch {storageOK = false}
function save(){
  try {localStorage.setItem(key, JSON.stringify(state)); storageOK=true}
  catch { storageOK=false; toast('此浏览器无法保存，请导出审核意见留存。') }
}
let toastTimer;
function toast(msg){
  clearTimeout(toastTimer);
  const hint=$('#toast');
  hint.textContent=msg;
  hint.showPopover?.();
  hint.classList.add('show');
  toastTimer=setTimeout(()=>{hint.classList.remove('show'); hint.hidePopover?.()},1800);
}
const esc = t => String(t??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const viewed = () => records.filter(r=>statusOf(r.id)).length;
const win = i => state.wins.includes(i);
const view = id => 'assets/view/'+id+'.webp';
const chapterNo = i => '第'+num[i]+'章';
const pic = (src,title='',cls='') => `<img class="${cls}" src="${src}" alt="${esc(title)}">`;
const btn = (cmd,title,cls='',aria='') => `<button data-cmd="${cmd}" class="${cls}" ${aria?'aria-label="'+esc(aria)+'" title="'+esc(aria)+'"':''}>${title}</button>`;
const ic = (cmd,ico,name,cls='') => btn(cmd,icon(ico,21),'round '+cls,name);
const allItems = i => art.filter(a=>a.chapter===i && a.item);
const label = id => `<span class="status s${statusOf(id)}" data-flag="${id}">${states[statusOf(id)]}</span>`;
const find = id => records.find(r=>r.id===id);
function addArt(id,title,group,desc,extra={}){
  const item = group>=3;
  const src = item?'assets/items/'+id+'.webp':view(id);
  const full = item?src:'assets/art/'+id+'.png';
  art.push({id,title,group:groups[group],desc,item,src,full,...extra});
}
addArt('hero','少年掌勺',0,'启程主视觉。陆小满腕间一翻，整条江的灯火都跃进锅里。');
addArt('title','寻味山河 · 题字',0,'主标题手写字，象牙白笔锋搭配朱色收笔，透明底。');
addArt('map','六城行旅图',0,'叶青笔下的寻味路线。为故事绘制的示意长卷，地形与距离经过艺术处理。');
addArt('ending','添双筷子',0,ending);
cast.forEach(([name,role,desc,quote],i)=>addArt('cast-'+(i+1),name,1,desc,{role,quote}));
chapters.forEach((c,i)=>addArt('scene-'+(i+1),c.city+' · '+c.place,2,c.lead,{chapter:i}));
chapters.forEach((c,i)=>{
  [...c.food,c.tool,c.dish].forEach((name,j)=>{
    const id=j<2?'food-'+(2*i+j+1):(j===2?'tool-':'dish-')+(i+1);
    addArt(id,name,j<2?3:j+2,c.tips[j],{chapter:i});
  });
});
art.sort((a,b)=>groups.indexOf(a.group)-groups.indexOf(b.group));
records.push(...chapters.map((c,i)=>({id:'chapter-'+i,title:chapterNo(i)+' · '+c.name,group:'剧情',src:view('scene-'+(i+1))})),
  ...art,...chapters.map((c,i)=>({id:'game-'+i,title:c.game,group:'关卡',src:'assets/items/dish-'+(i+1)+'.webp'})));
let tab='',mode='grid',filter='全部',reviewFilter=-1,reviewGroup='全部',gameCleanup,route=[],returnEl;
const active = yes => yes?'active':'';
function updateCount(){
  $('.reviews').innerHTML = icon('list')+'审核清单'+`<span>${viewed()}<i>/</i>${records.length}</span>`;
}
function navigation(){
  $('nav').innerHTML=Object.entries(nav).map(([id,[ico,title]])=>`<a href="#${id}" ${tab===id?'aria-current="page"':''}>${icon(ico,20)}${title}</a>`).join('');
  updateCount();
}
function render(reset=false){
  const hash=location.hash.slice(1);
  tab=Object.hasOwn(nav,hash)?hash:'story';
  navigation();
  page.innerHTML=({story:storyPage,gallery:galleryPage,play:playPage,original:refPage})[tab]();
  if(reset) window.scrollTo(0,0);
}
function heading(title, right=''){
  return `<div class="heading"><h2>${title}</h2><span class="flourish">${flourish}</span>${right}</div>`;
}
function storyPage(){
  return `<section class="hero">
    <div class="wrap hero-in">
      <div class="hero-copy">
        <div class="kicker"><i></i>中华美食冒险企划<i></i></div>
        <h1><img src="${view('title')}" alt="寻味山河" fetchpriority="high"></h1>
        <p>跟随少年厨师陆小满，从成都一路东行至杭州。<br>收集食材与厨具，揭开十年前无名宴的秘密。</p>
        <div class="hero-btns">${btn('outline',icon('book',21)+'阅读剧情','primary')}
          ${btn('game:'+Math.max(0,chapters.findIndex((_,i)=>!win(i))),icon('play',17)+(state.wins.length&&state.wins.length<6?'继续试玩':'试玩关卡'),'glass')}
        </div>
      </div>
      ${ic('zoom:hero','expand','查看高清主视觉','enlarge')}
    </div>
  </section>
  <section class="wrap chapters">
    ${heading('剧情章节',`<div class="segmented">${btn('mode:grid',icon('grid',16)+'章节列表',active(mode==='grid'))}${btn('mode:map',icon('map',17)+'行旅地图',active(mode==='map'))}</div>`)}
    ${mode==='map'?mapView():`<div class="chapter-grid">${chapters.map(chapterCard).join('')}</div>`}
  </section>
  <section class="wrap cast">${heading('登场人物',`<a class="text-link" href="#gallery">全部原画 ${icon('right',17)}</a>`)}
    <div class="cast-grid">${art.filter(a=>a.group==='角色').map(artCard).join('')}</div></section>`;
}
function chapterCard(c,i) {
  return `<button class="chapter-card" data-cmd="chapter:${i}">
    <div class="landscape">${pic(view('scene-'+(i+1)),c.place)}<span class="ribbon">${chapterNo(i)}</span>
    <span class="city">${icon('pin',17)}${c.city}</span>${win(i)?'<span class="cleared">'+icon('check',15)+'已通关</span>':''}</div>
    <div class="ch-body"><h3>${c.name}</h3><p>${c.lead}</p>
    <div class="card-foot"><span>${icon('bowl',17)}${c.dish}</span><span>${icon('game',17)}${c.game}</span>${icon('right',19)}</div></div>
  </button>`;
}
function mapView() {
  return `<div class="map-view">${pic(view('map'),'从成都至杭州的行旅图')}
    <svg aria-hidden="true" viewBox="0 0 1000 500" preserveAspectRatio="none"><path d="M110 345Q112 208 240 145C358 119 273 367 430 325S465 113 610 130S694 224 780 215Q900 194 910 350"/></svg>
    ${chapters.map((c,i)=>`<button data-cmd="chapter:${i}" style="left:${c.pin[0]}%;top:${c.pin[1]}%" class="map-pin ${win(i)?'done':''}"><b>${win(i)?'✓':num[i]}</b>${c.city}</button>`).join('')}</div>
    <div class="map-guide">${chapters.map((c,i)=>btn('chapter:'+i,chapterNo(i)+' · '+c.name)).join('')}</div>`;
}
function artCard(a){
  return `<button class="art-card ${a.item?'item':''} ${a.id.split('-')[0]}-card" data-cmd="art:${a.id}">
    <div class="art-pic ${a.id==='title'?'dark':''}">${pic(a.src,a.title)}
    ${a.item&&win(a.chapter)?'<span class="cleared">'+icon('check',14)+'已收集</span>':''}</div>
    <div><strong>${a.title}</strong>${a.role?'<small>'+a.role+'</small>':label(a.id)}</div></button>`;
}
function galleryPage(){
  const tabs = ['全部',...groups,'已收集'];
  return `<section class="wrap subpage">
   ${heading('美术图鉴',`<span class="counter">原画与图标 <b>${art.length}</b> 件</span>`)}
   <div class="tabs">${tabs.map(t=>btn('filter:'+t,t+(t==='已收集'?' '+state.wins.length*4+'/24':''),active(t===filter))).join('')}</div>
   ${filter==='已收集'&&!state.wins.length?`<div class="empty">收集册还是空的。通过任意一关，就能获得该章的 4 件藏品。<br><a href="#play" class="primary">${icon('game')}去闯关</a></div>`:''}
   ${groups.map((g,i)=>{
     const items=art.filter(a=>a.group===g && (filter==='全部'||g===filter||filter==='已收集'&&a.item&&win(a.chapter)));
     if(!items.length) return '';
     return `<section class="collection"><h3>${g}<small>${items.length}</small></h3>
       <div class="${['key-grid','cast-grid','scene-grid'][i]||'item-grid'}">${items.map(artCard).join('')}</div></section>`;
   }).join('')}
  </section>`;
}
function playPage(){
  return `<section class="wrap subpage">
    ${heading('关卡试玩',btn('collected',icon('star',17)+'我的收集&ensp;'+(4*state.wins.length)+'/24','outline'))}
    <p class="caption">审核版可任选关卡。首次过关收录两种食材、一件厨具和一道成菜，六关全通后开启尾声。</p>
    <div class="play-grid">${chapters.map((c,i)=>`<article class="play-card">
     <div class="plate">${pic('assets/items/dish-'+(i+1)+'.webp',c.dish)}</div>
     <div><small>${chapterNo(i)} · ${c.city} · ${c.type}</small><h3>${c.game}</h3><p>${c.cue}</p>
     <div class="row">${btn('game:'+i,icon('play',14)+(win(i)?'再玩一次':'开始挑战'),'primary compact')+btn('chapter:'+i,'剧情与奖励','link')}</div></div>
     ${win(i)?'<span class="cleared">'+icon('check',14)+'已通关</span>':''}</article>`).join('')}</div>
    ${state.wins.length===6?btn('ending','查看尾声 · 添双筷子 '+icon('right'),'primary centered'):''}
    </section>`;
}
function refPage(){
  const {title,intro,arcs,sources}=window.REFERENCE;
  return `<section class="wrap subpage ref">
  ${heading('原作资料')}<article class="paper">
  <h3>${title}</h3><p>${intro}</p>
  <p class="notice">本页仅供对照原作。游戏企划采用《寻味山河》的原创人物与六章故事。</p>
  <div class="row">${btn('refs','展开全部','outline')}<a class="link" href="#sources" data-cmd="sources">查看参考来源 ↓</a></div>
  ${arcs.map((a,i)=>`<details ${!i?'open':''}><summary><b>${a.range}</b>${a.title}${icon('next',16)}</summary><p>${a.body}</p><strong>${icon('bowl',17)} ${a.dish}</strong></details>`).join('')}
  <h3 id="sources">参考来源</h3><div class="sources">${sources.map(a=>`<a target="_blank" rel="noopener noreferrer" href="${a.url}">${a.title} ↗</a>`).join('')}</div>
  </article></section>`;
}

function teardownGame(){ if(gameCleanup) {gameCleanup(); gameCleanup=null} }
function show(cmd,replace=false){
  teardownGame();
  if(!panel.open){route=[];returnEl=document.activeElement}
  else if(route.length) route.at(-1).scroll = panel.scrollTop;
  if(replace)route.pop();
  route.push({cmd,scroll:0});
  buildPanel();
}
function back(){
  if(route.length<=1){panel.close();return}
  teardownGame(); route.pop(); buildPanel();
}
function buildPanel(){
  const {cmd,scroll}=route.at(-1);
  const [type,val]=cmd.split(':'), i=Number(val);
  const html=({outline:()=>outline(),chapter:()=>chapter(i),art:()=>artView(find(val)),review:()=>reviewList(),game:()=>gameView(i),won:()=>reward(i),ending:()=>finale(),info:()=>credits()})[type]();
  panel.className='panel '+type;
  panel.innerHTML=`<div class="dialog-bar">${route.length>1?btn('back',icon('back',16)+'返回','link'):''}${ic('close','x','关闭','exit')}</div>`+html;
  if(!panel.open)panel.showModal();
  panel.querySelector('.exit').focus({preventScroll:true});
  panel.scrollTop=scroll;
  if(type==='game') gameCleanup=startCookingGame($('#game-host'),i,()=>{
    if(!win(i)) {state.wins.push(i);save();render()}
    show('won:'+i,true);
  });
}
function title(a,b){
  return `<div class="suptitle">${a}</div><h2 id="dialog-title">${b}</h2>`;
}
function outline(){
  return `<div class="inside">${title('寻味山河 · 剧情大纲','一桌无名宴')}<p>${intro}</p>
    <div class="strip">${pic(view('map'),'寻味路线')}</div>
    <div class="timeline">${chapters.map((c,i)=>btn('chapter:'+i,`<small>${chapterNo(i)} · ${c.city}</small><strong>${c.name} ${icon('next',16)}</strong><span>${c.lead}</span>`)).join('')}</div>
    <div class="row">${btn('chapter:0','从第一章读起 '+icon('right'),'primary')+btn('ending','查看尾声','link')}</div></div>`;
}
function reviewBox(id){
  return `<section class="opinion" data-note-id="${id}">
    <div class="row"><strong>${icon('list',17)} 审核意见</strong>
    <div class="quick">${states.map((s,j)=>btn('status:'+j,(j?icon(j===1?'check':'edit',14):'')+s,'s'+j+' '+active(statusOf(id)===j))).join('')}</div></div>
    <textarea maxlength="1400" aria-label="审核备注" placeholder="添加修改建议或备注，自动保存在本机…" rows="2">${esc(state.reviews[id]?.note)}</textarea>
  </section>`;
}
function nextPrev(prev,next){
  return `<div class="row ends">${prev?btn(prev[0],icon('prev',15)+prev[1],'link'):'<span></span>'}${next?btn(next[0],next[1]+icon('next',15),'link'):''}</div>`;
}
function finds(i){
  return `<div class="finds">${allItems(i).map(a=>btn('art:'+a.id,pic(a.src,a.title)+'<span>'+a.title+'</span>')).join('')}</div>`;
}
function chapter(i){
  const c=chapters[i];
  const [speaker,,,words]=cast[c.quote];
  return `<div class="strip chapter-scene">${pic(view('scene-'+(i+1)),c.place)}
    ${ic('art:scene-'+(i+1),'expand','审核场景原画','enlarge')}</div>
    <div class="inside">${title(chapterNo(i)+' · '+c.city+' / '+c.place,c.name)}
    <p>${c.opening}</p><p>${c.turn}</p>
    <blockquote>${pic(view('cast-'+(c.quote+1)),speaker)}<div><small>${speaker}</small>「${words}」</div></blockquote>
    <details open class="chapter-end"><summary>${i===5?'大结局':'本章结局'}${icon('next',15)}</summary><p>${c.end}</p></details>
    <div class="row ends prize"><strong>${win(i)?'已收集':'过关奖励'}</strong>${btn('game:'+i,icon('game',17)+'试玩 · '+c.game,'primary compact')}</div>
    ${finds(i)+reviewBox('chapter-'+i)}
    ${nextPrev(i?['swap:chapter-'+(i-1),'上一章']:['swap:outline','剧情大纲'],i===5?['swap:ending','尾声']:['swap:chapter-'+(i+1),'下一章 · '+chapters[i+1].city])}</div>`;
}
function srcLinks(a){
  const raw={food:'food',tool:'tools',dish:'dishes'}[a.id.split('-')[0]];
  return `<a class="link" href="${a.full}" download>${icon('down',16)}保存原图</a>${raw?`<a class="link" href="assets/art/raw-${raw}.png" download>整张图集</a>`:''}`;
}
function artView(a){
  const i=art.indexOf(a), c=chapters[a.chapter];
  return `<div class="art-display ${a.item?'item':''} ${a.id==='title'?'dark':''}">
    ${btn('zoom:'+a.id,pic(a.full,a.title)+icon('expand',21),'art-zoom','放大查看')}
    </div><div class="inside">
    ${title(a.group+' · '+(a.role||c?.city||'寻味山河'),a.title)}
    <p>${a.desc}</p>${a.quote?`<blockquote>「${a.quote}」</blockquote>`:''}
    <div class="row art-tools">${btn('zoom:'+a.id,icon('zoom',15)+'高清查看','link')+srcLinks(a)}
    ${c?btn('chapter:'+a.chapter,chapterNo(a.chapter)+'剧情','link'):''}
    ${a.item?btn('game:'+a.chapter,icon('game',16)+(win(a.chapter)?'已收集 · 重玩':'闯关收集'),'link'):''}</div>
    ${reviewBox(a.id)}
    ${nextPrev(i?['swap:'+art[i-1].id,'上一张']:null,i<art.length-1?['swap:'+art[i+1].id,'下一张']:null)}
    </div>`;
}
function gameView(i){
  return `<div class="inside">${title(chapterNo(i)+' · '+chapters[i].city+' · '+chapters[i].type,chapters[i].game)}
    <div id="game-host"></div>${reviewBox('game-'+i)}</div>`;
}
function reward(i){
  let next=chapters.findIndex((_,j)=>j>i&&!win(j));
  if(next<0)next=chapters.findIndex((_,j)=>!win(j));
  return `<div class="inside">
    ${title('收集进度 · '+state.wins.length*4+' / 24',chapters[i].dish+'，上桌！')}
    <p>${chapters[i].end}</p>
    ${finds(i)}
    <div class="row">${next<0?btn('ending','开启尾声 '+icon('right'),'primary'):btn('chapter:'+next,'前往'+chapters[next].city+' '+icon('right'),'primary')}
    ${btn('collected','我的收集','link')+btn('game:'+i,'再玩一次','link')}</div>
    ${reviewBox('game-'+i)}</div>`;
}
function finale(){
  return `<div class="strip">${pic(view('ending'),'四人团聚')}</div><div class="inside">
    ${title('寻味山河 · 尾声','添双筷子')}<p>${ending}</p>
    <div class="row">${btn('art:ending','审阅尾声原画','outline')+btn('collected','我的收集','link')}</div></div>`;
}
function filtered(){
  return records.filter(r=>(reviewFilter===-1||statusOf(r.id)===reviewFilter)&&(reviewGroup==='全部'||reviewGroup===r.group));
}
function reviewRows(){
  const list=filtered();
  return list.map(r=>btn('entry:'+r.id,`${pic(r.src,'',r.id==='title'?'dark':'')}<div><small>${r.group}</small><strong>${r.title}</strong>${state.reviews[r.id]?.note?'<span>'+esc(state.reviews[r.id].note)+'</span>':''}</div>${label(r.id)}${icon('next',17)}`)).join('')||'<p class="empty">当前筛选下暂无条目。</p>';
}
function reviewList(){
  return `<div class="inside">${title('寻味山河 · 审核进度 '+viewed()+' / '+records.length,'审核清单')}
   <p class="hint">${storageOK?'审核状态和备注保存在当前浏览器。':'本机保存不可用，请在关闭页面前导出。'}点击条目可查看内容、标记状态和填写意见。</p>
   <div class="row ends"><select id="type-filter" aria-label="按内容筛选">${['全部','剧情',...groups,'关卡'].map(k=>`<option value="${k}" ${reviewGroup===k?'selected':''}>${k==='全部'?'全部类型':k}</option>`).join('')}</select>
   ${btn('export',icon('down',16)+'导出审核意见','primary compact')}</div>
   <div class="tabs">${['全部',...states].map((s,j)=>btn('review-filter:'+(j-1),s+' '+records.filter(r=>j===0||statusOf(r.id)===j-1).length,active(j-1===reviewFilter))).join('')}</div>
   <div class="review-rows">${reviewRows()}</div></div>`;
}
function credits(){
  return `<div class="inside">${title('寻味山河','美术来源与制作说明')}
   <p>这是原创游戏的剧情、美术与玩法审核稿。场景和菜品取材于沿途风物，故事、人物与地理布局均为虚构。原作资料单独整理，供查阅剧情脉络。</p>
   <p>使用内置 Image Gen 生成 4 张主视觉与题图、4 张人物肖像、6 张场景和 3 张道具图集。图集中分出 24 件物品，图鉴可查看原尺寸文件。</p>
   <div class="sources">
   <a href="docs/art-prompts.md" target="_blank">主视觉、角色与取材来源 ↗</a>
   <a href="docs/scene-prompts.md" target="_blank">六城场景提示词 ↗</a>
   <a href="docs/collection-prompts.md" target="_blank">收集物图集与分图说明 ↗</a>
   <a href="assets/fonts/MaShanZheng-OFL.txt" target="_blank">马善政毛笔楷书 · OFL 许可 ↗</a></div></div>`;
}
function exportFile(){
  const date=new Date().toLocaleDateString('sv-SE');
  const report={project:'寻味山河',date,total:records.length,reviewed:viewed(),entries:records.map(({id,title,group})=>({id,group,title,status:states[statusOf(id)],note:state.reviews[id]?.note||''}))};
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json;charset=utf-8'}));
  a.download='寻味山河-审核意见-'+date+'.json';a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),5000);
}
function fullImage(id){
  const a=find(id);
  zoom.className='';
  zoom.innerHTML=`<div>${btn('zoom-size',pic(a.full,a.title,a.id==='title'?'dark':''),'zoom-pic','切换原始尺寸')}</div>
  <aside><span>${a.title}</span>${btn('zoom-size',icon('zoom')+'原始尺寸','link resize')+srcLinks(a)+ic('unzoom','x','关闭原画')}</aside>`;
  zoom.showModal();
  const img=zoom.querySelector('img');
  img.addEventListener('load',()=>{zoom.querySelector('aside span').textContent+=' · '+img.naturalWidth+' × '+img.naturalHeight});

}
function reviewEdit(id,props){
  state.reviews[id]={...state.reviews[id],...props};
  save(); updateCount();
}
function commandFor(id){
  if(id==='outline')return id;
  return /^(game|chapter)-/.test(id)?id.replace('-',':'):'art:'+id;
}
document.addEventListener('click',e=>{
  const element=e.target.closest('[data-cmd]');
  if(!element)return;
  e.preventDefault();
  const cmd=element.dataset.cmd,[action,val]=cmd.split(':');
  switch(action){
    case 'mode': mode=val;render();break;
    case 'filter': filter=val;render();break;
    case 'collected': filter='已收集'; if(panel.open)panel.close();if(tab==='gallery')render(true);else location.hash='gallery';break;
    case 'sources': $('#sources').scrollIntoView({behavior:'smooth'});break;
    case 'refs':{
      const expand=element.textContent==='展开全部';
      page.querySelectorAll('details').forEach(d=>d.open=expand);
      element.textContent=expand?'收起全部':'展开全部';break;
    }
    case 'back':back();break;
    case 'close':panel.close();break;
    case 'zoom':fullImage(val);break;
    case 'zoom-size':zoom.classList.toggle('native');zoom.querySelector('.resize').innerHTML=icon('zoom')+(zoom.classList.contains('native')?'适应窗口':'原始尺寸');break;
    case 'unzoom':zoom.close();break;
    case 'review-filter':reviewFilter=+val;buildPanel();break;
    case 'entry':show(commandFor(val));break;
    case 'swap': show(val==='ending'&&route.at(-1).cmd.startsWith('chapter')?'ending':commandFor(val),true);break;
    case 'status':{
      const box=element.closest('.opinion');
      reviewEdit(box.dataset.noteId,{status:+val});
      box.querySelectorAll('button').forEach((b,i)=>b.classList.toggle('active',+val===i));
      document.querySelectorAll('[data-flag="'+box.dataset.noteId+'"]').forEach(n=>n.outerHTML=label(box.dataset.noteId));
      if(storageOK) toast(states[+val]+' · 已保存');
      break;
    }
    case 'export':exportFile();break;
    default:show(cmd);
  }
});
panel.addEventListener('input',e=>{
  if(e.target.matches('textarea')) reviewEdit(e.target.closest('.opinion').dataset.noteId,{note:e.target.value});
});
panel.addEventListener('change',e=>{
  if(e.target.id==='type-filter'){reviewGroup=e.target.value; $('.review-rows').innerHTML=reviewRows()}
});
panel.addEventListener('close',()=>{teardownGame();route=[];panel.innerHTML='';returnEl?.focus({preventScroll:true})});
zoom.addEventListener('close',()=>zoom.innerHTML='');
panel.addEventListener('click',e=>{
  if (e.target!==panel)return;
  const r=panel.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)panel.close();
});
window.addEventListener('hashchange',()=>{
  if(zoom.open)zoom.close();
  if(panel.open)panel.close();
  render(true);
});
render();
})();


