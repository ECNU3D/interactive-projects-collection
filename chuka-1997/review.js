(() => {
'use strict';
const $=s=>document.querySelector(s);
const box=$('#dialog'),viewer=$('#viewer'),search=$('#search input'),states=['待审核','已通过','需修改'];
const labels={episodes:'分集剧情',people:'人物图鉴',dishes:'料理图鉴',tools:'传说厨具'};
const icons={episodes:'film',people:'people',dishes:'dish',tools:'pot'};
const singular={episodes:'分集',people:'人物',dishes:'料理',tools:'厨具'};
const units={episodes:'集',people:'项',dishes:'条',tools:'件'};
const hints={episodes:'搜索集数、人物、料理…',people:'搜索人物、别名…',dishes:'搜索菜名、厨师…',tools:'搜索传说厨具…'};
const arcs=[[1,8,'菊下楼与阳泉酒家'],[9,14,'特级厨师考试'],[15,20,'游历修行'],[21,28,'广州再战'],[29,33,'永灵刀之争'],[34,45,'楼麟舰对决'],[46,52,'九华山与御前决战']];
const episodes=[...EP1,...EP2];
const pad=i=>String(i).padStart(2,'0');
const epno=i=>'第 '+pad(i)+' 集';
const arc=i=>arcs.find(a=>i>=a[0]&&i<=a[1]);
const safe=value=>String(value??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const on=b=>b?'active':'';
const button=(cmd,html,cls='',aria='')=>`<button data-cmd="${safe(cmd)}" class="${cls}" ${aria?'aria-label="'+safe(aria)+'" title="'+safe(aria)+'"':''}>${html}</button>`;
const round=(cmd,ico,label)=>button(cmd,icon(ico,19),'round',label);
const url=(href,text)=>/^https?:\/\//.test(href)?`<a target="_blank" rel="noopener noreferrer" href="${safe(href)}">${safe(text)} ${icon('link',13)}</a>`:'';
const img=(src,alt,pos='50% 39%')=>`<img src="${safe(src)}" alt="${safe(alt)}" style="object-position:${safe(pos)}">`;
const srcName=s=>({
  'www.youtube.com':'木棉花 · 国语版','mod.cht.com.tw':'中华电信 MOD','www.myvideo.net.tw':'MyVideo',
  'www.mau2.com':'分集配音表','bgm.tv':'Bangumi 角色资料',
  'thetvdb.com':'TheTVDB','www.nippon-animation.co.jp':'日本动画公司','zh.wikipedia.org':'条目对照',
  'syiu0415tw.wordpress.com':'各集菜名对照','kknews.cc':'料理图集','www.popdaily.com.tw':'PopDaily',
  'mt.sohu.com':'搜狐','www.sohu.com':'搜狐','www.bemhome.com':'料理盘点','www.pttweb.cc':'PTT 讨论'
}[new URL(s).hostname]||new URL(s).hostname.replace('www.',''));
const edition='chuka:1997:notes:v1';
let notes={},local=true;
try{const stored=JSON.parse(localStorage.getItem(edition));if(stored&&typeof stored==='object')notes=stored}catch{local=false}
const status=id=>notes[id]?.status||0;
const reviewed=arr=>arr.filter(a=>status(a.id)!==0).length;
const statusLabel=id=>`<span class="badge b${status(id)}">${states[status(id)]}</span>`;
function entry(kind,a,i){
  const id=kind+'-'+(i+1);
  if(kind==='episodes')return {...a,id,kind,name:a.title,desc:a.summary,refs:[a.n],image:STILLS[i].src,imageSource:STILLS[i].url};
  const refs=episodes.filter(e=>e[kind].includes(a.name)).map(e=>e.n);
  return {...a,kind,id,refs};
}
const sets=Object.fromEntries(Object.entries({episodes,people:CAST,dishes:PLATES,tools:RELICS}).map(([k,arr])=>[k,arr.map((a,i)=>entry(k,a,i))]));
const all=Object.values(sets).flat();
const lookup=Object.fromEntries(all.map(a=>[a.id,a]));
const of=(kind,name)=>sets[kind].find(a=>a.name===name);
const picCount=k=>sets[k].filter(a=>a.image).length;
const mainKeys=Object.keys(sets);
const extras=a=>[a.name,a.desc,a.alias,a.role,a.chef,a.detail,a.type].filter(Boolean).join(' ');
const normalize=s=>s.toLowerCase().replace(/[·！？，、\s]/g,'').replaceAll('刘昂星','刘昴星').replaceAll('烧麦','烧卖').replaceAll('昇龙','升龙').replaceAll('师父','师傅');
for(const a of all){
 let others='';
 if(a.kind==='episodes'){
  others=[...a.people,...a.dishes,...a.tools,arc(a.n)[2],...a.people.map(p=>of('people',p)?.alias),...a.dishes.map(d=>of('dishes',d)?.alias)].join(' ');
 }
 a.terms=normalize(extras(a)+' '+others);
}
let tab='episodes',mode='grid',group='全部',list=[],stack=[],queueMode=-1,queueTab='全部',lastActive;
const subtitles={
  people:'关联集数含回忆和剧情提及。<a href="图库/人物图库/index.html">按集核对原图与补充画面 →</a>',
  dishes:'按剧情顺序收录菜品、宴席与比赛题目。未核实成菜图的条目使用文字卡。',
  tools:'旧版结局已找到 3 件。其余 5 件单列为系列补遗，未计入 52 集的取得记录。'
};
function toolbar(){
 $('nav').innerHTML=mainKeys.map(k=>`<a href="#${k}" ${tab===k?'aria-current="page"':''}>${icon(icons[k])}${labels[k]}</a>`).join('');
 $('#review').innerHTML=icon('audit')+'审核清单'+`<span>${reviewed(all)}<i>/</i>${all.length}</span>`;
}
function cover(){
 if(tab!=='episodes')return '';
 const next=sets.episodes.find(a=>!status(a.id));
 return `<section class="hero">
  <div class="hero-in">
   <div class="cap"><span></span>1997 年版 <em></em> 电视动画全 52 集</div>
   <h1>中华小当家</h1>
   <p>从四川菊下楼到京城御膳房，重温小当家的料理之旅。</p>
   <div class="row actions">${button('open:'+(next?.id||'episodes-1'),icon('book',19)+(reviewed(sets.episodes)&&next?'继续审阅':'逐集审阅'),'primary')+button('sources',icon('info',17)+'版本与来源','ghost')}</div>
  </div>
  ${button('hero',icon('zoom',18),'hero-zoom','查看完整封面')}
 </section>`;
}
function loadPage(){
 const name=location.hash.slice(1);
 tab=mainKeys.includes(name)?name:'episodes';
 group='全部';search.value='';$('#status').value='-1';search.placeholder=hints[tab];
 search.setAttribute('aria-label',hints[tab].replace('…',''));
 toolbar();$('#cover').innerHTML=cover();
 $('h2').textContent=labels[tab];$('#library').className=tab;
 filterBar(); renderGrid(); window.scrollTo(0,0);
}
function filterBar(){
 const groups={episodes:arcs.map(a=>a[2]),people:['剧情人物','场景配角','同行五人','有补图'],dishes:['有成菜图','文字资料','宴席与题目'],tools:['本版已取得','系列补遗']};
 $('#filters').innerHTML=(tab==='episodes'?'':`<p>${subtitles[tab]}</p>`)+`<div class="chips">${['全部',...groups[tab]].map((g,i)=>{
 const range=tab==='episodes'&&i?arcs[i-1]:null;
 return button('group:'+g,g,'filter '+on(group===g),range?g+' · '+range[0]+'–'+range[1]+' 集':g)
 }).join('')}</div>`;
}
function groupOK(a){
 if(group==='全部')return true;
 if(tab==='episodes')return arc(a.n)[2]===group;
 if(tab==='people')return group==='有补图'?!!a.alt:a.group===group;
 if(group==='文字资料')return !a.image;
 if(group==='宴席与题目')return a.type!=='料理';
 if(tab==='tools')return !!a.acquired===(group==='本版已取得');
 return !!a.image;
}
function match(a){
 const q=normalize(search.value);
 if(!q)return true;
 const n=q.match(/^(?:第|ep)?0*(\d{1,2})(?:集|话)?$/);
 if(n)return a.refs.includes(Number(n[1]));
 return a.terms.includes(q);
}
function meta(a){
 if(a.kind==='people')return a.role;
 if(a.kind==='dishes')return a.chef;
 if(a.kind==='tools')return a.acquired?'本版已取得':'系列补遗';
 return arc(a.n)[2];
}
function chapterStamp(a){
 if(a.kind==='episodes')return epno(a.n);
 if(a.kind==='tools')return a.acquired?a.detail.split('。')[0]:'旧版结局时未取得';
 return a.refs.length?'关联 '+a.refs.length+' 集':'资料补遗';
}
function card(a){
 const isEp=a.kind==='episodes',has=!!a.image;
 const overlay=isEp?`<span class="ep-tag">第 ${pad(a.n)} 集</span>`:'';
 const flag=status(a.id)?statusLabel(a.id):'';
 const first=a.dishes?.slice(0,2).join(' · ');
 const foot=isEp?(first?icon('dish',16)+safe(first):icon('film',16)+'京城风云'):chapterStamp(a);
 const clip=isEp?'':`<div class="sub">${safe(meta(a))}</div>`;
 const plain = a.kind==='people'?(a.alias||a.role):a.desc;
 const detail=isEp?a.summary:(a.kind==='people'&&has?plain:a.desc);
 const pic=has?`<div class="frame" style="--scale:${a.scale||1};--anchor:${a.pos||'50% 40%'}">${img(a.image,a.name,a.pos)}${overlay}${flag}</div>`:'';
 return `<button class="card ${has?'':'text-card'}" data-cmd="open:${a.id}">
   ${pic}<div class="card-in">
    ${clip}<div class="card-title"><h3>${safe(a.name)}</h3>${has?'':flag}</div>
    <p>${safe(detail)}</p>
    <div class="foot">${isEp&&!has?epno(a.n):''}<span>${foot}</span>${icon('next',16)}</div>
   </div></button>`;
}
function renderGrid(){
 const filter=Number($('#status').value);
 list=sets[tab].filter(a=>groupOK(a)&&match(a)&&(filter<0||status(a.id)===filter));
 const total=sets[tab].length;
 $('#count').textContent=(total===list.length?'全 '+total:list.length+' / '+total)+' '+units[tab];
 $('#layout').innerHTML=button('mode:grid',icon('grid',17),on(mode==='grid'),'卡片视图')+button('mode:list',icon('list',18),on(mode==='list'),'列表视图');
 const grid=$('#grid');
 grid.className=mode;
 if(!list.length){
  grid.innerHTML=`<div class="empty">${icon('search',30)}<p>当前分类没有符合条件的条目</p>${button('clear','清除筛选','outline')}</div>`;
 }else if(tab==='episodes'||mode==='list'){
  grid.innerHTML=list.map(card).join('');
 }else{
  const withPic=list.filter(a=>a.image),without=list.filter(a=>!a.image);
  grid.innerHTML=withPic.map(card).join('')+(without.length?`<h3 class="subhead">${tab==='tools'?'系列补遗 · 旧版未取得':'文字资料'}<small>${without.length} 项</small></h3>`+without.map(card).join(''):'');
 }
}
let toastID;
function flash(message){
 const t=$('#toast');t.textContent=message;t.showPopover?.();
 clearTimeout(toastID);toastID=setTimeout(()=>t.hidePopover?.(),1600);
}
function save(id,value){
 notes[id]={...notes[id],...value};
 try{localStorage.setItem(edition,JSON.stringify(notes));local=true}
 catch{local=false;flash('当前无法自动保存，请导出清单备份。')}
}
function openPanel(key,replace=false){
 if(!box.open){stack=[];lastActive=document.activeElement}
 else if(stack.length)stack.at(-1).scroll=box.scrollTop;
 if(replace)stack.pop();
 stack.push({key,scroll:0});paintPanel();
}
function back(){
 if(stack.length>1){stack.pop();paintPanel()}else box.close();
}
function paintPanel(){
 const current=stack.at(-1),key=current.key,a=lookup[key];
 const head=`<div class="dialog-tools">${stack.length>1?button('back',icon('back',16)+'返回','back'):''}${round('exit','x','关闭')}</div>`;
 box.className=key==='sources'?'sources':key==='checklist'?'checklist':'detail';
 box.innerHTML=head+(key==='sources'?sourceModal():key==='checklist'?reviewModal():detail(a));
 if(!box.open)box.showModal();
 box.querySelector('[data-cmd="exit"]').focus({preventScroll:true});
 box.scrollTop=current.scroll;
}
function chip(a,t){
 return a?button('open:'+a.id,safe(t||a.name),'tag'):safe(t);
}
function section(name,content,cls=''){
 return content?`<section class="subsection ${cls}"><h4>${name}</h4><div class="tags">${content}</div></section>`:'';
}
function episodeLinks(a,k){
 return a[k].map(name=>chip(of(k,name),name)).join('');
}
function viewFig(a,alt=false){
 const media=alt?a.alt:a;
 if(!media?.image)return '';
 return `<figure>${button('zoom:'+a.id+(alt?':alt':''),img(media.image,a.name)+icon('zoom',18),'img-btn','查看完整图片')}
  <figcaption>${media.imageSource?url(media.imageSource,a.kind==='episodes'?'剧照出处':alt?'补充图出处':'图片出处'):''}</figcaption></figure>`;
}
function detail(a){
 const isEp=a.kind==='episodes';
 const seq=stack.length===1&&list.some(t=>t.id===a.id)?list:sets[a.kind];
 const at=seq.findIndex(t=>t.id===a.id);
 const prev=seq[at-1],next=seq[at+1];
 const sources=[...new Set((isEp?a.sources:[a.source,a.loreSource,a.namesSource]).filter(s=>typeof s==='string'&&s.startsWith('http')))];
 const src=sources.map((s,i)=>url(s,isEp&&i===0?'木棉花 · 第 '+a.n+' 集':srcName(s))).join('');
 const eyebrow=isEp?epno(a.n)+'　/　'+arc(a.n)[2]:singular[a.kind]+'　/　'+meta(a);
 const firstStill=a.alt?viewFig(a,true):'';
 let related='';
 if(isEp){
   related=section('主要人物',episodeLinks(a,'people'))+section('本集料理与题目',episodeLinks(a,'dishes')||'<small>本集以京城剧情为主，未列新菜。</small>','food-tags')+section('传说厨具线索',episodeLinks(a,'tools'));
 }else{
   related=section('关联分集',a.refs.map(n=>chip(sets.episodes[n-1],epno(n))).join('')||(a.kind==='tools'?'<small>1997 年版结局时尚未取得，未计入分集。</small>':''));
   if(a.kind==='people')related+=section('相关料理',sets.dishes.filter(d=>d.chef.split('、').includes(a.name)).map(d=>chip(d)).join(''));
   if(a.kind==='dishes')related+=section('人物',a.chef.split('、').map(p=>chip(of('people',p))).join(''));
 }
 return `<div class="sheet">
  <div class="eyebrow">${safe(eyebrow)}</div><h2 id="dialog-title">${safe(a.name)}</h2>
  <div class="reading ${a.image?'illustrated':''}">
    ${a.image?'<aside>'+viewFig(a)+firstStill+'</aside>':''}
    <div class="copy">${a.alias?'<small>别名或译名　'+safe(a.alias)+'</small>':''}
     <p>${safe(a.desc)}</p>${a.detail?'<p>'+safe(a.detail)+'</p>':''}
     ${a.notice?'<p>'+safe(a.notice)+'</p>':''}
     ${isEp||a.kind==='people'?'<a href="图库/人物图库/index.html#'+(isEp?'ep-'+a.n:pad(Number(a.id.split('-')[1])))+'">'+(isEp?'按本集查看人物原图':'查看全部参考画面')+' →</a>':''}
     ${isEp&&(a.dishes.length||a.tools.length)?'<a class="culinary-link" href="图库/料理厨具审核/index.html#ep-'+a.n+'">本集料理与厨具设定 →</a>':''}
     ${a.kind==='dishes'||(a.kind==='tools'&&a.acquired)?'<a class="culinary-link" href="图库/料理厨具审核/index.html#'+(a.kind==='dishes'?'D':'T')+pad(Number(a.id.split('-')[1]))+'">查看写实设定与动画对照 →</a>':''}
     ${related}
    </div>
  </div>
  ${isEp&&a.dishes.some(d=>of('dishes',d)?.image)?`<div class="foodline">${a.dishes.map(d=>of('dishes',d)).filter(d=>d?.image).map(d=>button('open:'+d.id,img(d.image,d.name)+safe(d.name))).join('')}</div>`:''}
  ${src?'<div class="links">'+src+'</div>':''}
  <div class="opinion" data-id="${a.id}">
    <div class="row between"><strong>${icon('edit',16)} 审核意见</strong><div class="quick">${states.map((s,j)=>button('status:'+j,(j===1?icon('check',15):'')+s,'s'+j+' '+on(status(a.id)===j))).join('')}</div></div>
    <textarea rows="2" aria-label="审核备注" placeholder="填写待核对的细节或修改建议，自动保存到本机…">${safe(notes[a.id]?.note)}</textarea>
  </div>
  <div class="row between step">
    ${prev?button('step:'+prev.id,icon('back',16)+(isEp?'上一集':'上一项'),'link'):'<span></span>'}
    <small>${at+1} / ${seq.length}</small>
    ${next?button('step:'+next.id,(isEp?'下一集':'下一项')+icon('next',16),'link'):button('exit','完成浏览','link')}
  </div></div>`;
}
function filteredQueue(){
 return all.filter(a=>(queueTab==='全部'||a.kind===queueTab)&&(queueMode===-1||status(a.id)===queueMode));
}
function rows(){
 const items=filteredQueue();
 return items.map(a=>button('open:'+a.id,
  (a.image?img(a.image,'',a.pos):'<span class="fallback">'+icon(icons[a.kind])+'</span>')+
  `<div><small>${a.n?epno(a.n):singular[a.kind]}</small><strong>${safe(a.name)}</strong>${notes[a.id]?.note?'<span>'+safe(notes[a.id].note)+'</span>':''}</div>${statusLabel(a.id)}${icon('next',15)}`
 )).join('')||'<p class="empty">当前筛选没有记录。</p>';
}
function reviewModal(){
 const places=queueTab==='全部'?all:sets[queueTab];
 return `<div class="sheet"><div class="eyebrow">已审核 ${reviewed(all)} / ${all.length} 项</div>
 <h2 id="dialog-title">审核清单</h2>
 <p class="explain">${local?'审核状态与备注保存在当前浏览器。':'当前浏览器无法保存，请务必导出。'}导出的 JSON 包含所有条目，不受筛选影响。</p>
 <div class="row between">
  <select id="category" aria-label="清单分类">${['全部',...mainKeys].map(k=>`<option value="${k}" ${queueTab===k?'selected':''}>${labels[k]||'全部分类'}</option>`).join('')}</select>
  ${button('export',icon('download',16)+'导出意见','primary')}
 </div>
 <div class="chips">${['全部',...states].map((s,i)=>button('queue:'+(i-1),s+' '+places.filter(a=>!i||status(a.id)===i-1).length,'filter '+on(queueMode===i-1))).join('')}</div>
 <div class="queue">${rows()}</div></div>`;
}
function sourceModal(){
 return `<div class="sheet"><div class="eyebrow">中華一番！　/　1997—1998</div><h2 id="dialog-title">版本与来源</h2>
 <div class="source-detail">
 ${img('assets/official.jpg','日本动画公司作品介绍图')}
 <div><p>本页收录 1997 年 4 月 27 日至 1998 年 9 月 13 日在日本播出的 52 集电视动画。原作小川悦司，导演案纳正美。人物名采用常见国语译法，例如刘昴星又称小当家、阿昴。</p>
 <p>剧情依据公开分集简介与发行资料交叉整理，含结局。以木棉花旧版第 52 集的结局为准。每集都附国语版单集地址或连播时间点，播放受平台及所在地区限制。</p></div></div>
 <p>分篇标题用于查阅。人物包括回忆中的关键角色，料理包括赛题、宴席及剧情称谓。传说厨具按件数记录，玉龙锅分为两件。未取得的五件只作设定对照。</p>
 <p>图像来自公开的旧版宣传页、分集剧照与料理盘点，供本地对照，未用 AI 补画。角色图已核对 ${picCount('people')} 项，料理配图已核对 ${picCount('dishes')} 条。其余条目保留文字和出处。图像权利归原权利人所有。</p>
 <div class="links">
 <a href="docs/sources.csv" download="中华小当家-图片与资料来源.csv">下载图片与资料来源表 ${icon('download',14)}</a>
 ${url('https://www.nippon-animation.co.jp/work/1773/','制作方 · 首播资料与标志')+url('https://www.youtube.com/watch?v=As1Z9B4PsYE','木棉花 · 第 52 集')+url('https://thetvdb.com/series/cooking-master-boy/allseasons/official','分集剧照')+url('https://thetvdb.com/series/cooking-master-boy/artwork/backgrounds','封面图片')+url('https://mod.cht.com.tw/modweb/product/311010.do?cs=2','国语分集简介')+url('https://kknews.cc/food/8abvo4.html','菜品图片索引')}
 </div></div>`;
}
function report(){
 const data={title:'中华小当家 · 1997年版',time:new Date().toISOString(),total:all.length,reviewed:reviewed(all),
   entries:all.map(a=>({id:a.id,type:singular[a.kind],name:a.name,episodes:a.refs,status:states[status(a.id)],note:notes[a.id]?.note||''}))};
 const link=document.createElement('a');
 link.download='中华小当家-1997-审核意见.json';
 link.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json;charset=utf-8'}));
 link.click();setTimeout(()=>URL.revokeObjectURL(link.href),5000);
}
function full(a,alt=false){
 const media=alt?a.alt:a;
 viewer.innerHTML=img(media.image,a.name)+'<div>'+safe(a.name)+round('unzoom','x','关闭图片')+'</div>';
 viewer.showModal();
}
document.addEventListener('click',e=>{
 const target=e.target.closest('[data-cmd]');if(!target)return;
 const [cmd,val,option]=target.dataset.cmd.split(':');
 switch(cmd){
 case 'open':openPanel(val);break;
 case 'step':openPanel(val,true);break;
 case 'sources':case 'checklist':openPanel(cmd);break;
 case 'queue':queueMode=+val;paintPanel();break;
 case 'export':report();break;
 case 'status':{
  const id=$('.opinion').dataset.id; save(id,{status:+val});
  box.querySelectorAll('.quick button').forEach((b,i)=>b.classList.toggle('active',i===+val));
  if(local)flash(states[+val]+' · 已保存');break;
 }
 case 'exit':box.close();break;
 case 'back':back();break;
 case 'zoom':full(lookup[val],!!option);break;
 case 'unzoom':viewer.close();break;
 case 'hero':full({name:'中华小当家 · 封面',image:'assets/banner.jpg'});break;
 case 'group':group=val;filterBar();renderGrid();break;
 case 'mode':mode=val;renderGrid();break;
 case 'clear':group='全部';search.value='';$('#status').value='-1';filterBar();renderGrid();break;
 case 'top':window.scrollTo({top:0,behavior:'smooth'});break;
 }
});
box.addEventListener('input',e=>{if(e.target.matches('textarea'))save($('.opinion').dataset.id,{note:e.target.value})});
box.addEventListener('change',e=>{if(e.target.id==='category'){queueTab=e.target.value;paintPanel()}});
for(const d of [box,viewer])d.addEventListener('click',e=>{
 if(e.target!==d)return;
 const r=d.getBoundingClientRect();
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close();
});
box.addEventListener('close',()=>{
 const cmd=lastActive?.dataset.cmd;
 stack=[];box.innerHTML='';toolbar();$('#cover').innerHTML=cover();renderGrid();
 if(cmd)Array.from(document.querySelectorAll('[data-cmd]')).find(b=>b.dataset.cmd===cmd)?.focus({preventScroll:true});
});
viewer.addEventListener('close',()=>viewer.innerHTML='');
document.addEventListener('keydown',e=>{
 if(viewer.open||!box.open||!box.classList.contains('detail')||e.target.matches('textarea,select,input')||e.ctrlKey||e.metaKey)return;
 if(e.key==='ArrowLeft')$('.step > button:first-child')?.click();
 if(e.key==='ArrowRight')$('.step > button[data-cmd^="step:"]:last-child')?.click();
});
search.addEventListener('input',renderGrid);
$('#status').addEventListener('change',renderGrid);
$('#search span').innerHTML=icon('search',17);
$('#top').innerHTML=icon('up',20);
window.addEventListener('scroll',()=>$('#top').hidden=window.scrollY<580,{passive:true});
window.addEventListener('hashchange',()=>{if(viewer.open)viewer.close();if(box.open)box.close();loadPage()});
loadPage();
})();

