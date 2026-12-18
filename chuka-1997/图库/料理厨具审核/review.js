(()=>{
'use strict';
const {arcs,episodes,all}=window.CULINARY, $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));
const {assets,recipes}=window.CHUKA_ASSETS;
const assetUrl=id=>'../游戏素材/'+assets[id].src;
const offline=location.protocol==='file:';
let material=null,displayed=null;
function pieceIds(a){
 if(a.got)return [a.id];
 const r=recipes[a.id];return [...r.ingredients,r.process,...r.variants,r.result]
}
const key='chuka:1997:culinary:v1',labels=['待审核','已通过','需修改'];
const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const pad=n=>String(n).padStart(2,'0'),get=id=>all.find(a=>a.id===id),arcOf=n=>arcs.find(g=>g.start<=n&&n<=g.end);
shapes.flag='<path d="M5 21V4c4-3 9 3 15 0v10c-5 3-10-3-15 0"/>';
$$('[data-i]').forEach(el=>el.outerHTML=icon(el.dataset.i,el.closest('a')?14:el.closest('#mark, .search,.line2')?16:18));
const cast=$('#cast'),side=$('#side'),query=$('#query'),picker=$('#arc'),reports=$('#reports'),zoom=$('#zoom'),pan=$('#pan'),big=$('#big');
let notes={},local=true,dirty=false,cur=null,filtered=[],kind='',filter=-1,mode=0,currentRef=null,alternate=false;
try{const j=JSON.parse(localStorage.getItem(key));if(j&&typeof j==='object')notes=j}catch{local=false}
const state=a=>a.previous&&notes[a.id]?.sheet!==a.hd?0:notes[a.id]?.state||0,note=a=>notes[a.id]?.note||'';
const kinds={'':'全部',dishes:'料理',tools:'厨具',infer:'推演'};
const category=(a,k)=>!k||(k==='infer'?!a.direct:a.kind===kinds[k]);
const epFrom=t=>{const m=t.trim().replace(/\s/g,'').match(/^(?:(?:第|ep)(\d{1,2})[集话]?|(\d{1,2})[集话])$/i);return m?+(m[1]||m[2]):null};
const matches=a=>{
 const t=query.value.trim().toLowerCase().replace(/\s/g,'');
 if(!t)return true;
 const n=epFrom(t);
 if(n!==null)return a.eps.includes(n);
 if(/^#?[dt]?\d{1,2}$/.test(t))return a.id.toLowerCase()===t.replace('#','')||+a.num===Number(t.replace('#',''));
 const g=arcOf(a.eps[0]);
 return [a.name,a.alias,a.type,a.chef,a.kind,g.name,g.keywords,...pieceIds(a).map(id=>id+' '+assets[id].label)].join(' ').toLowerCase().includes(t);
};
picker.innerHTML='<option value="">全 52 集 · 剧情顺序</option><optgroup label="按剧情查看">'+
 arcs.map(g=>`<option value="arc-${g.start}">${g.range} 集　${g.name}</option>`).join('')+
 '</optgroup><optgroup label="按单集查看">'+episodes.map(e=>`<option value="ep-${e.n}">第 ${e.n} 集　${e.title}</option>`).join('')+'</optgroup>';
function scope(){
 const [k,n]=picker.value.split('-');
 if(k==='arc')return arcOf(+n);
 const ep=k==='ep'?+n:epFrom(query.value);
 return arcOf(ep)?{start:ep,end:ep,name:arcOf(ep).name,range:String(ep)}:null;
}
function members(){
 const g=scope();
 return all.filter(a=>category(a,kind)&&matches(a)&&(!g||a.eps.some(n=>n>=g.start&&n<=g.end)));
}
function filters(){
 $('#types').innerHTML=Object.entries(kinds).map(([k,v])=>`<button data-kind="${k}" title="${k==='infer'?'查看暂无成品原图的整图推演':v}" aria-pressed="${k===kind}">${v}</button>`).join('');
 $('#filters').innerHTML=['不限状态',...labels].map((v,i)=>`<button data-filter="${i-1}" aria-pressed="${filter===i-1}">${v}</button>`).join('');
}
function saved(){
 $('#saved').textContent=!local?'无法自动保存，请导出备份':dirty?'已保存到当前浏览器':'意见自动保存在当前浏览器'
}
function save(){
 try{localStorage.setItem(key,JSON.stringify(notes));local=true}catch{local=false}
 dirty=true;saved()
}
function progress(){
 const count=all.filter(state).length;
 $('#progressText').innerHTML='已审核<strong>'+count+' / '+all.length+'</strong>';
 $('.line i').style.width=count/all.length*100+'%';
 $('#pending').disabled=members().every(a=>a===cur||state(a))
}
function sections(list,element,selection){
 let last='';
 return list.map(a=>{
 const g=selection||arcOf(a.eps[0]);
 const head=g.start===last?'':`<h3 class="storyHead"><span>${g.name}</span><small>第 ${g.range} 集</small></h3>`;
 last=g.start;
 return head+element(a);
 }).join('')
}
const thumb=a=>a.direct?`<span class="thumb"><img loading="lazy" src="${a.refs[0].src}" alt=""></span>`:`<span class="thumb missing">${icon('dish',22)}</span>`;
const mark=a=>`<span class="state st${state(a)}" title="${labels[state(a)]}">${['',icon('check',13),'!'][state(a)]}</span>`;
function renderList(scroll=true){
 const y=cast.scrollTop;
 $('#total').textContent=filtered.length===all.length?all.length:filtered.length+' / '+all.length;
 cast.innerHTML=sections(filtered,a=>`<button class="person" data-id="${a.id}" aria-current="${a===cur}" aria-label="${a.name}，第 ${a.range} 集，${labels[state(a)]}">
 ${thumb(a)}<span class="personText"><strong>${a.name}</strong><small>第 ${a.eps[0]} 集<i>${a.got?'传说厨具':!a.direct?'整图推演':a.type==='料理'?'':a.type}</i></small></span>${mark(a)}</button>`,scope())||'<button class="plain" id="restore">没有匹配项，查看全部</button>';
 cast.scrollTop=y;
 if(scroll&&cur){
 const b=cast.querySelector('[aria-current=true]'),r=b.getBoundingClientRect(),c=cast.getBoundingClientRect();
 if(r.top<c.top+32||r.bottom>c.bottom)cast.scrollTop+=r.top-c.top-Math.max(34,(c.height-r.height)/2)
 }
}
function drawer(show){side.classList.toggle('open',show);$('.veil').hidden=!show;if(show)renderList()}
function picture(id,url,label){
 const img=$('#'+id),size=$('#'+id+'size');
 size.textContent='';img.alt=label;
 img.onload=()=>{size.textContent=url.split('.').at(-1).toUpperCase()+'　'+img.naturalWidth+' × '+img.naturalHeight};
 img.onerror=()=>{size.textContent='图片未找到'};
 img.src=url
}
function reference(i){
 currentRef=cur.refs[i];
 $('#source').href=currentRef.source;
 $('#orig').href=currentRef.src;
 $('#refTitle').textContent=cur.direct?'动画原图':currentRef.label;
 picture('src',currentRef.src,cur.direct?cur.name+' · '+currentRef.label:currentRef.label);
 $('#references').innerHTML=cur.refs.length<2?'':cur.refs.map((r,j)=>`<button data-ref="${j}" aria-pressed="${i===j}">${r.label}</button>`).join('')
}
function setSheet(){
 const item=displayed&&assets[displayed];
 const url=item?assetUrl(item.id):alternate?cur.alt:cur.hd;
 $('#viewHD').classList.toggle('isolated',!!item);
 $('#viewHD').setAttribute('aria-label','放大'+(item?item.label:cur.name+'设定图'));
 $('#saveLabel').textContent=(offline?'打开':'保存')+(item?' PNG':'设定图');
 if(offline){
  $('#file').target='_blank';$('#file').rel='noopener';
  $('#file').title='在新标签打开原文件，可右键另存为';
  $('#file svg').outerHTML=icon('link',14)
 }
 $('#sheetTitle').textContent=item?item.label.split(' · ').at(-1):cur.got?'厨具设定':'料理设定';
 $('#sheetTitle').title=item?item.id+'　'+item.src:'';
 $('#file').href=url;$('#file').download=item?item.id+'_'+item.label.replace(' · ','_')+'.png':url.split('/').at(-1);
 $('#alternate').hidden=!cur.alt||mode===1||mode===2;
 $('#alternate').textContent=alternate?'切换到昂首':'查看初揭笼';
 $('#prior').hidden=!cur.previous;
 if(cur.previous)$('#prior').href=cur.previous;
 if($('#hd').getAttribute('src')!==url)picture('hd',url,item?item.label:cur.name+' · 写实设定');
 const hash='#'+[kind,picker.value,cur.id,item&&item.id!==cur.id?item.id:item?'png':''].filter(Boolean).join('/');
 if(location.hash!==hash)history.replaceState(null,'',hash);
}
// 仅厨具的外形、纹饰使用设定稿局部。料理与厨具整体直接读取完整透明 PNG。
const cuts={T01:[35,38],T02:[33,48],T03:[33,48]};
function rect(){
 if(!cur.got||displayed||!mode)return [0,0,1,1];
 const [split,y]=(cuts[cur.id]||[40,50]).map(n=>n/100);
 const left=split+.022,right=split-.025;
 return [[0,0,1,1],[0,0,left,y+.022],[0,y-.022,left,1-y+.022],[right,0,1-right,1]][mode]
}
function setMode(i){
 mode=i;
 const r=recipes[cur.id];
 if(r&&!r.ingredients.includes(material))material=r.ingredients[0];
 displayed=cur.got?(i===3?cur.id:null):[null,material,r.process,alternate&&r.variants.length?r.variants[0]:r.result][i];
 setSheet();
 const [x,y,w,h]=rect(),frame=$('#frame'),img=$('#hd');
 frame.style.width=Math.min(100,w/h*100)+'%';frame.style.height=Math.min(100,h/w*100)+'%';
 Object.assign(img.style,{width:100/w+'%',height:100/h+'%',left:-100*x/w+'%',top:-100*y/h+'%'});
 $$('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.mode===i));
 $$('#pieces [data-asset]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.asset===displayed));
}
function usePiece(id){
 const item=assets[id];
 if(!item||!pieceIds(cur).includes(id))return;
 if(item.kind==='ingredient')material=id;
 if(item.kind==='result')alternate=!!cur.alt&&id!==recipes[cur.id].result;
 mode=item.kind==='ingredient'?1:item.kind==='process'?2:3;
 stages()
}
function pieces(){
 const ids=pieceIds(cur);
 $('#pieceCount').textContent=ids.length+' 张透明 PNG';
 $('#forDish').href='../游戏素材/index.html#'+cur.id;
 $('#pieces').innerHTML=ids.map(id=>{
  const a=assets[id];
  const label=a.kind==='ingredient'||a.kind==='utensil'?a.label:a.label.split(' · ').at(-1);
  return `<button data-asset="${id}" data-type="${a.kind}" title="${esc(a.label)}　${id}"><img src="${assetUrl(id)}" alt=""><span>${esc(label)}</span></button>`
 }).join('');
}
function stages(){
 const terms=cur.got?['外形','纹饰','整体']:['原料','制作中',cur.type==='食材与题目'?'净料':cur.type==='宴席'?'上席':'成品'];
 $('.modes').innerHTML=['设定图',...terms].map((s,i)=>`<button class="plain" data-mode="${i}">${s}</button>`).join('');
 $('#stageTitle').textContent=cur.got?'器物细节':'阶段说明';
 $('#basis').textContent=cur.direct?(cur.got?'局部推演':'过程推演'):'整图推演';
 $('#basis').className=cur.direct?'':'warning';
 $('#breakdown').innerHTML=cur.stages.map((s,i)=>`<button data-mode="${i+1}"><strong>${terms[i]}</strong><span>${esc(alternate&&i===2?'揭笼时龙头仍贴近笼底，米皮长身弯成弧形':s)}</span></button>`).join('');
 setMode(mode)
}
function actives(){$$('[data-state]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.state===state(cur)))}
function select(a,scroll=true){
 cur=a;dirty=false;
 $('#empty').hidden=!!cur;$('#card').hidden=!cur;
 renderList();progress();
 const g=scope();
 if(!cur){
  $('#why').textContent=g?.start===50?'第 50 集为御前对决铺垫，宴席从第 51 集开始。':'可更换剧情、类别或审核状态。';
  return
 }
 const i=filtered.indexOf(a);
 $('#prev').disabled=i===0;$('#next').disabled=i===filtered.length-1;
 $('#position').innerHTML=pad(i+1)+'<em> / '+pad(filtered.length)+'</em>';
 $('#name').textContent=a.name;
 $('#name').classList.toggle('long',a.name.length>5);
 $('#alias').textContent=a.chef;$('#role').textContent=a.type;
 $('#cook').textContent=a.chef;
 const arc=g||arcOf(a.eps[0]),ep=a.eps.find(n=>n>=arc.start&&n<=arc.end)||a.eps[0];
 $('#segment').textContent=g?'返回全部 · '+arc.name:arc.name;
 $('#storyJump').title=g?'回到完整目录':'查看同段剧情的料理和厨具';
 $('#storyJump').setAttribute('aria-pressed',!!g);
 $('#debut').textContent='关联第 '+a.range+' 集';
 $('#times').textContent=a.context;
 $('#appearanceNote').textContent=a.direct?'':'整图推演';
 $('#sheetTitle').textContent=a.got?'厨具设定':'料理设定';
 $('.sheet .caption b svg').outerHTML=icon(a.got?'pot':'dish',18);
 $('#focus').textContent='剧情';
 $('#context').textContent=a.desc;
 const ingredientNote=recipes[a.id]?.ingredientNote||'';
 $('#explain').textContent=(!a.direct?(['D41','D56'].includes(a.id)?'参考图只呈现食材或处理场面。':'当集剧照仅供核对剧情。'):'')+(a.id==='D11'?'':a.note)+ingredientNote;
 $('#watch').href=episodes[ep-1].url;$('#watch').title=episodes[ep-1].title;
 $('#watch').innerHTML='第 '+ep+' 集'+icon('link',14);
 $('#more').hidden=!a.more;$('#more').href=a.more||'';
 $('#prompts').href='../高清'+a.kind+'图库/生成提示词.md';
 $('#note').value=note(a);
 alternate=false;material=null;
 reference(0);pieces();stages();actives();saved();
 if(scroll){$('main').scrollTop=0;if(window.scrollY)window.scrollTo(0,0)}
}
function refresh(keep=true){
 filtered=members().filter(a=>filter<0||state(a)===filter);
 filters();cast.scrollTop=0;select(keep&&filtered.includes(cur)?cur:filtered[0],false)
}
function reset(a){
 kind='';picker.value='';query.value='';filter=-1;filtered=all;filters();select(a||all[0]);drawer(false)
}
function step(offset){
 const a=filtered[filtered.indexOf(cur)+offset];if(a)select(a)
}
function pending(){
 const list=members(),i=list.indexOf(cur)+1;
 const a=[...list.slice(i),...list.slice(0,i)].find(a=>a!==cur&&!state(a));
 if(a){filter=-1;filtered=list;filters();select(a);drawer(false)}
}
function record(s){
 notes[cur.id]={state:s,note:$('#note').value,sheet:cur.hd};save();actives();progress();
 if(filter>=0&&filter!==s){
 const i=filtered.indexOf(cur);filtered=filtered.filter(a=>a!==cur);select(filtered[i]||filtered.at(-1));
 if(!cur&&innerWidth<=960)drawer(true)
 }else renderList(false)
}
$('#note').oninput=e=>{notes[cur.id]={state:state(cur),note:e.target.value,sheet:cur.hd};save()};
$('#references').onclick=e=>{const b=e.target.closest('[data-ref]');if(b)reference(+b.dataset.ref)};
$('#alternate').onclick=()=>{alternate=!alternate;stages()};
$('#pieces').onclick=e=>{const b=e.target.closest('[data-asset]');if(b)usePiece(b.dataset.asset)};
$('#card').addEventListener('click',e=>{const b=e.target.closest('[data-mode]');if(b)setMode(+b.dataset.mode)});
query.oninput=()=>refresh(false);
picker.onchange=()=>{query.value='';filter=-1;refresh(false)};
$('#types').onclick=e=>{const b=e.target.closest('[data-kind]');if(b){kind=b.dataset.kind;query.value='';picker.value='';filter=-1;refresh(false)}};
$('#filters').onclick=e=>{const b=e.target.closest('[data-filter]');if(b){filter=+b.dataset.filter;refresh()}};
$('#storyJump').onclick=()=>{
 if(scope()){reset(cur);return}
 picker.value='arc-'+cur.arc;kind='';query.value='';filter=-1;refresh();
 if(innerWidth<=960)drawer(true)
};
cast.onclick=e=>{const b=e.target.closest('[data-id]');if(b){drawer(false);select(get(b.dataset.id))}else if(e.target.id==='restore')reset()};
$('#clear').onclick=()=>reset();$('#hide').onclick=$('.veil').onclick=()=>drawer(false);$('#menu').onclick=()=>drawer(true);
$('#prev').onclick=()=>step(-1);$('#next').onclick=()=>step(1);$('#pending').onclick=pending;
$$('[data-state]').forEach(b=>b.onclick=()=>record(+b.dataset.state));

function report(){
 $('#counts').textContent=labels.map((l,i)=>l+' '+all.filter(a=>state(a)===i).length).join('　·　');
 $('#rlist').innerHTML=sections(all,a=>`<button data-id="${a.id}">${thumb(a)}<div>${a.name}<small>${a.id}　·　第 ${a.range} 集</small><small>${esc(note(a))}</small></div><em>${labels[state(a)]}</em>${mark(a)}</button>`);
 if(!reports.open)reports.showModal()
}
$('#summary').onclick=report;$('#closeR').onclick=()=>reports.close();
$('#rlist').onclick=e=>{const b=e.target.closest('[data-id]');if(b){reports.close();reset(get(b.dataset.id))}};
function exportNotes(csv){
 const entries=all.map(a=>({id:a.id,name:a.name,kind:a.kind,episodes:a.eps,arc:arcOf(a.eps[0]).name,reference:a.direct?'动画图对照':'整图推演',sheet:a.hd,assets:pieceIds(a),stages:a.stages,source:a.refs.map(r=>r.src),status:labels[state(a)],state:state(a),note:note(a)}));
 const quote=v=>'"'+String(v).replace(/^(?=\s*[=+@\-])/,"'").replaceAll('"','""')+'"';
 const body=csv?'\ufeff'+[['编号','名称','分类','剧情','集数','对照依据','审核状态','意见','设定图'],...entries.map((a,i)=>[a.id,a.name,a.kind,a.arc,'第 '+all[i].range+' 集',a.reference,a.status,a.note,a.sheet])].map(r=>r.map(quote).join(',')).join('\r\n'):JSON.stringify({version:key,time:new Date().toISOString(),entries},null,2);
 const link=document.createElement('a');link.download='中华小当家-料理厨具审核.'+(csv?'csv':'json');
 link.href=URL.createObjectURL(new Blob([body],{type:csv?'text/csv;charset=utf-8':'application/json;charset=utf-8'}));link.click();
 setTimeout(()=>URL.revokeObjectURL(link.href),5000)
}
$('#export').onclick=()=>exportNotes(false);$('#csv').onclick=()=>exportNotes(true);$('#upload').onclick=()=>$('#load').click();
$('#load').onchange=async e=>{
 const file=e.target.files[0];if(!file)return;
 try{
  const data=JSON.parse((await file.text()).replace(/^\uFEFF/,'')),copy={};
  if(data.version!==key||!Array.isArray(data.entries)||data.entries.length!==all.length)throw Error();
  for(const a of data.entries){
   if(!get(a.id)||get(a.id).name!==a.name||copy[a.id]||![0,1,2].includes(a.state)||typeof a.note!=='string')throw Error();
   copy[a.id]={state:a.state,note:a.note,sheet:a.sheet}
  }
  if(!confirm('将以文件中的 '+all.length+' 条记录替换本页的料理和厨具审核意见。继续吗？'))return;
  notes=copy;save();reset(cur);report()
 }catch{alert('请选择本页导出的料理与厨具审核 JSON 文件。')}finally{e.target.value=''}
};
let z=1,x=0,y=0,distance=0,pointers=new Map();
const clamp=(a,min,max)=>Math.min(max,Math.max(min,a));
function position(){
 const w=pan.clientWidth,h=pan.clientHeight;
 const fit=Math.min(w/(big.naturalWidth||1),h/(big.naturalHeight||1));
 const maxX=Math.max(0,(fit*big.naturalWidth*z-w)/2),maxY=Math.max(0,(fit*big.naturalHeight*z-h)/2);
 x=clamp(x,-maxX,maxX);y=clamp(y,-maxY,maxY);
 big.style.transform='translate('+x+'px,'+y+'px) scale('+z+')';
 $('#percent').textContent=Math.round(z*100)+'%';
 pan.style.cursor=z>1?'grab':'zoom-in';
}
function scaleTo(to,cx=0,cy=0){
 const old=z;z=clamp(to,1,7);
 x=cx-(cx-x)*z/old;y=cy-(cy-y)*z/old;
 position()
}
function showBig(k){
 if(!zoom.open)zoom.showModal();
 $('#zname').textContent=k==='hd'&&displayed?assets[displayed].label:cur.name;
 $('[data-view="hd"]').textContent=displayed?'独立素材':'设定图';
 big.onload=()=>{scaleTo(1);if(mode&&k==='hd'&&!displayed){
  const [l,t,w,h]=rect(),iw=Math.min(pan.clientWidth,pan.clientHeight*big.naturalWidth/big.naturalHeight),ih=iw*big.naturalHeight/big.naturalWidth;
  z=Math.max(1,Math.min(pan.clientWidth/(w*iw),pan.clientHeight/(h*ih)));
  x=(.5-l-w*.5)*iw*z;y=(.5-t-h*.5)*ih*z;position()
 }};
 big.src=k==='src'?currentRef.src:$('#hd').src;
 $$('[data-view]').forEach(b=>b.setAttribute('aria-pressed',k===b.dataset.view));
}
$('#viewHD').onclick=()=>showBig('hd');$('#viewSrc').onclick=()=>showBig('src');
$('#closeZ').onclick=()=>zoom.close();$('#fit').onclick=()=>scaleTo(1);
$$('[data-view]').forEach(b=>b.onclick=()=>showBig(b.dataset.view));
$$('[data-z]').forEach(b=>b.onclick=()=>scaleTo(+b.dataset.z?z*Math.pow(1.28,+b.dataset.z):1));
pan.addEventListener('wheel',e=>{
 e.preventDefault();const r=pan.getBoundingClientRect();scaleTo(z*Math.exp(-e.deltaY*.002),e.clientX-r.x-r.width/2,e.clientY-r.y-r.height/2)
},{passive:false});
const gap=()=>{const [a,b]=[...pointers.values()];return Math.hypot(a.x-b.x,a.y-b.y)};
pan.onpointerdown=e=>{
 pan.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
 if(pointers.size===2)distance=gap()
};
pan.onpointermove=e=>{
 if(!pointers.has(e.pointerId))return;
 const prev=pointers.get(e.pointerId);
 pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
 if(pointers.size===2){const d=gap();if(distance>0)scaleTo(z*d/distance);distance=d}
 else if(pointers.size===1){x+=e.clientX-prev.x;y+=e.clientY-prev.y;position()}
};
pan.onpointerup=pan.onpointercancel=e=>{pointers.delete(e.pointerId)};
pan.ondblclick=e=>{const r=pan.getBoundingClientRect();scaleTo(z>1?1:2.5,e.clientX-r.x-r.width/2,e.clientY-r.y-r.height/2)};
zoom.onclose=()=>{pointers.clear();distance=0;big.removeAttribute('src')};
for(const d of [zoom,reports])d.onclick=e=>{
 if(e.target!==d)return;
 const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()
};
window.addEventListener('keydown',e=>{
 if(reports.open)return;
 if(zoom.open){
  if(e.key==='+'||e.key==='=')scaleTo(z*1.28);if(e.key==='-')scaleTo(z/1.28);
  if(e.key==='ArrowLeft')showBig('src');if(e.key==='ArrowRight')showBig('hd');return
 }
 if(e.key==='Escape'){drawer(false);return}
 if(e.target.matches('input,textarea,select')||e.ctrlKey||e.altKey||e.metaKey)return;
 if(e.key==='ArrowLeft')step(-1);if(e.key==='ArrowRight')step(1)
});
window.addEventListener('resize',()=>{if(zoom.open)position();if(innerWidth>960&&side.classList.contains('open'))drawer(false)});

function openLink(){
 const parts=location.hash.slice(1).split('/');
 kind=parts.find(p=>Object.hasOwn(kinds,p))||'';
 picker.value=parts.find(p=>/^(ep|arc)-\d+$/.test(p))||'';
 query.value='';filter=-1;
 filtered=members();filters();
 mode=0;
 select(filtered.find(a=>parts.includes(a.id))||filtered[0]);
 if(cur&&parts.includes(cur.id)&&parts.at(-1)!==cur.id)usePiece(parts.at(-1)==='png'?cur.id:parts.at(-1));
 drawer(false)
}
window.addEventListener('hashchange',openLink);
openLink()
})();
