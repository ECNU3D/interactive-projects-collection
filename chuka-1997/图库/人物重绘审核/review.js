(()=>{
'use strict';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],all=window.CAST_SHEETS;
const {arcs,arcOf,inArc,format,matches,episodeNumber}=window.sheetStory;
const labels=['待审核','已通过','需修改'],key='chuka:1997:character-sheets:review:v1',esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
Object.assign(shapes,{
 eye:'<path d="M1.5 12q10.5-16 21 0-10.5 16-21 0Z"/><circle cx="12" cy="12" r="3"/>',
 flag:'<path d="M5 21V4c4-3 9 3 15 0v10c-5 3-10-3-15 0"/>',
 art:'<path d="M4 15V5a2 2 0 0 1 2-2h13M4 15l6-6 4 4 2-2 5 5M4 15v4q0 2 2 2h13q2 0 2-2V5q0-2-2-2"/><circle cx="16" cy="7" r="1"/>'
});
$$('[data-i]').forEach(el=>el.outerHTML=icon(el.dataset.i,el.closest('a')?14:el.closest('#mark, .search,.line2')?16:18));
let notes={},local=true;
try{const j=JSON.parse(localStorage.getItem(key));if(j&&typeof j==='object')notes=j}catch{local=false}
const older=a=>a.revision&&notes[a.id]&&notes[a.id].revision!==a.revision;
const status=a=>older(a)?0:notes[a.id]?.state||0,note=a=>notes[a.id]?.note||'',get=id=>all.find(a=>a.id===id);
const cast=$('#cast'),query=$('#query'),side=$('aside'),reports=$('#reports'),zoom=$('#zoom'),pan=$('#pan'),big=$('#big');
let cur,filtered=all,filter=-1,mode='full',dirty=false;
let batchOnly=false,currentRef=null;
const updated=all.filter(a=>a.batch);
const pad=i=>String(i).padStart(2,'0');
const picker=$('#arc');
picker.innerHTML='<option value="">全 52 集 · 按首次出场</option><optgroup label="按剧情查看">'+
 arcs.map(g=>`<option value="arc-${g.start}">${g.range} 集　${g.name}</option>`).join('')+
 '</optgroup><optgroup label="按单集查看">'+Array.from({length:52},(_,i)=>`<option value="ep-${i+1}">第 ${i+1} 集　${arcOf(i+1).name}</option>`).join('')+'</optgroup>';
function scope(){
 const [type,n]=picker.value.split('-');
 if(type==='arc')return arcOf(+n);
 const episode=type==='ep'?+n:episodeNumber(query.value);
 if(arcOf(episode))return {start:episode,end:episode,range:String(episode),name:arcOf(episode).name};
 return null
}
const debutIn=(a,g)=>a.debut>=g.start&&a.debut<=g.end;
function inScope(){
 const items=batchOnly?updated:all,g=scope();
 if(!g)return items;
 const members=items.filter(a=>inArc(a,g));
 return members.filter(a=>debutIn(a,g)).concat(members.filter(a=>!debutIn(a,g)));
}
function sections(items,render,g=null){
 let last='';
 return items.map(a=>{
  const name=g?(debutIn(a,g)?'首次出场':'再次出场'):a.arc.name;
  const title=name===last?'':`<h3 class="storyHead"><span>${esc(name)}</span><small>第 ${(g||a.arc).range} 集</small></h3>`;
  last=name;
  return title+render(a);
 }).join('')
}
const avatar=a=>`<span class="thumb"><img src="${a.src}" alt="" style="object-position:${a.pos};transform-origin:${a.pos};transform:scale(${a.scale||1})"></span>`;
const marker=a=>`<span title="${labels[status(a)]}" class="state st${status(a)}">${['',icon('check',13),'!'][status(a)]}</span>`;
function save(){
 try{localStorage.setItem(key,JSON.stringify(notes));local=true}catch{local=false}
 saved();
}
function saved(){$('#saved').textContent=!local?'无法自动保存，请导出备份':dirty?'已保存到当前浏览器':cur&&older(cur)?'旧稿意见已保留，新稿待复核':'意见自动保存在当前浏览器'}
function progress(){
 const n=all.filter(status).length;
 $('#progressText').innerHTML='已审核<strong>'+n+' / '+all.length+'</strong>';
 $('.line i').style.width=n/all.length*100+'%';
 $('#pending').disabled=inScope().every(a=>a===cur||status(a));
}
function filters(){
 $('#batch').textContent=(batchOnly?'✓ 仅看本轮':'仅看本轮更新')+' · '+updated.length;
 $('#batch').setAttribute('aria-pressed',batchOnly);
 $('#filters').innerHTML=['全部',...labels].map((n,i)=>`<button data-filter="${i-1}" aria-pressed="${filter===i-1}">${n}</button>`).join('');
}
function renderList(scroll=true){
 $('#total').textContent=filtered.length===all.length?all.length:filtered.length+' / '+all.length;
 const last=cast.scrollTop;
 cast.innerHTML=sections(filtered,a=>`<button class="person" data-id="${a.id}" aria-current="${cur===a}" aria-label="${esc(a.name)}，第 ${a.debut} 集首次出场，${labels[status(a)]}">${avatar(a)}<span class="personText"><strong>${esc(a.name)}</strong><small>第 ${a.debut} 集首次出场${a.batch?'<i>'+a.batch+'</i>':''}</small></span>${marker(a)}</button>`,scope())||'<button class="plain" id="restore">无匹配项，查看全部</button>';
 cast.scrollTop=last;
 if(scroll&&cur){
  const row=$('.person[aria-current=true]');
  if(!row)return;
  const r=row.getBoundingClientRect(),c=cast.getBoundingClientRect();
  if(r.bottom>c.bottom||r.top<c.top+32)cast.scrollTop+=r.top-c.top-Math.max(34,(c.height-r.height)/2);
 }
}
function drawer(open){
 side.classList.toggle('open',open);$('.veil').hidden=!open;
 if(open)renderList()
}
function actives(){
 $$('[data-state]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.state===status(cur)));
}
function setMode(m){
 mode=m;$('#viewHD').classList.toggle('face',mode==='face');
 $$('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',mode===b.dataset.mode));
}
function picture(id,a,prop){
 const image=$('#'+id),info=$('#'+id+'size');
 info.textContent='';image.alt=a.name+(prop==='hd'?' · 写实设定':' · 动画原图');
 image.onload=()=>{info.textContent=(prop==='hd'?'PNG':'JPG')+'　'+image.naturalWidth+' × '+image.naturalHeight};
 image.onerror=()=>{info.textContent='未找到图片文件'};
 image.src=a[prop];
}
function reference(i){
 const refs=cur.references||[cur];
 currentRef=refs[i];
 $('#source').href=currentRef.imageSource;
 $('#orig').href=currentRef.src;
 picture('src',{name:cur.name,src:currentRef.src},'src');
 $('#references').innerHTML=refs.length<2?'':refs.map((r,j)=>`<button data-ref="${j}" title="${esc(r.label)}" aria-pressed="${i===j}">${j?'补图'+(refs.length>2?j:''):'主图'}</button>`).join('');
 $('#src').alt=cur.name+' · '+(currentRef.label||'动画原图');
}
$('#references').onclick=e=>{const b=e.target.closest('[data-ref]');if(b)reference(+b.dataset.ref)};
function select(a,scroll=true){
 cur=a;dirty=false;$('#empty').hidden=!!cur;$('#card').hidden=!cur;
 renderList(scroll);progress();
 if(!cur)return;
 const hash='#'+(picker.value?picker.value+'/':'')+cur.id;
 if(location.hash!==hash)history.replaceState(null,'',hash);
 const i=filtered.indexOf(a);
 $('#position').innerHTML=pad(i+1)+'<em> / '+pad(filtered.length)+'</em>';
 $('#prev').disabled=i===0;$('#next').disabled=i===filtered.length-1;
 $('#name').textContent=a.name;
 $('#alias').textContent=a.alias;
 $('#role').textContent=a.role;
 const active=scope(),g=active||a.arc;
 $('#segment').textContent=g.name+' · 第 '+g.range+' 集';
 $('#storyJump').title=active?'回到完整人物目录':'查看'+g.name+'的全部出场人物';
 $('#storyJump').setAttribute('aria-pressed',!!active);
 $('#debut').textContent='首次出场　第 '+a.debut+' 集';
 $('#times').textContent=a.appearances.length>1?'出场集数　第 '+format(a.appearances)+' 集':'';
 $('#appearanceNote').textContent=a.appearanceNote;
 $('#alias').hidden=!a.alias;
 $('#name').classList.toggle('long',a.name.length>5);
 $('#refLink').textContent='图源 '+a.id+' ↗';
 $('#refLink').href='../人物图库/index.html#'+a.id;
 $('#focus').textContent=a.focus;
 $('#note').value=note(a);
 $('#previous').hidden=!a.previous;
 if(a.previous)$('#previous').href=a.previous;
 $('#file').href=a.hd;
 $('#file').download=a.hd.split('/').at(-1);
 reference(0);picture('hd',a,'hd');
 actives();saved();setMode(mode);
 if(scroll){
  $('main').scrollTop=0;
  if(window.scrollY>0)window.scrollTo(0,0)
 }
}
function refresh(keep=true){
 filtered=inScope().filter(a=>matches(a,query.value)&&(filter===-1||filter===status(a)));
 filters();select(keep&&filtered.includes(cur)?cur:filtered[0],false);
 cast.scrollTop=0;renderList();
}
function reset(a=cur){
 query.value='';picker.value='';filter=-1;batchOnly=false;filtered=all;filters();select(a||all[0]);drawer(false)
}
function step(offset){
 const a=filtered[filtered.indexOf(cur)+offset];if(a)select(a)
}
function mark(s){
 if(!cur)return;
 notes[cur.id]={state:s,note:note(cur),revision:cur.revision};dirty=true;save();actives();progress();
 if(filter>=0&&filter!==s){
  const i=filtered.indexOf(cur);
  filtered=filtered.filter(a=>a!==cur);
  select(filtered[i]||filtered.at(-1));if(!cur&&matchMedia('(max-width:960px)').matches)drawer(true);
 }else renderList()
}
function pending(){
 const members=inScope(),start=members.indexOf(cur)+1;
 const a=members.slice(start).concat(members.slice(0,start)).find(a=>!status(a)&&a!==cur);
 if(a){
  if(!picker.value&&scope())picker.value='ep-'+scope().start;
  query.value='';filter=-1;filtered=members;filters();select(a);drawer(false)
 }
}
$('#note').addEventListener('input',e=>{
 notes[cur.id]={state:status(cur),note:e.target.value,revision:cur.revision};dirty=true;save()
});
query.oninput=()=>refresh(episodeNumber(query.value)===null);
picker.onchange=()=>{query.value='';filter=-1;batchOnly=false;refresh(false)};
$('#storyJump').onclick=()=>{
 if(scope()){reset();return}
 picker.value='arc-'+cur.arc.start;query.value='';filter=-1;batchOnly=false;refresh();
 if(matchMedia('(max-width:960px)').matches)drawer(true)
};
$('#batch').onclick=()=>{batchOnly=!batchOnly;query.value='';filter=-1;refresh(false)};
$('#filters').onclick=e=>{const b=e.target.closest('[data-filter]');if(b){filter=+b.dataset.filter;refresh()}};
cast.onclick=e=>{const b=e.target.closest('[data-id]');if(b){drawer(false);select(get(b.dataset.id))}else if(e.target.id==='restore')reset()};
$('#clear').onclick=()=>reset();$('#hide').onclick=$('.veil').onclick=()=>drawer(false);$('#menu').onclick=()=>drawer(true);
$('#prev').onclick=()=>step(-1);$('#next').onclick=()=>step(1);$('#pending').onclick=pending;
$$('[data-state]').forEach(b=>b.onclick=()=>mark(+b.dataset.state));
$$('[data-mode]').forEach(b=>b.onclick=()=>setMode(b.dataset.mode));
function report(){
 $('#counts').textContent=[0,1,2].map(s=>labels[s]+' '+all.filter(a=>status(a)===s).length).join('　·　');
 $('#rlist').innerHTML=sections(all,a=>`<button data-id="${a.id}">${avatar(a)}<div>${esc(a.name)}<small>第 ${format(a.appearances)} 集</small><small>${esc(note(a))}</small></div><em>${labels[status(a)]}</em>${marker(a)}</button>`);
 if(!reports.open)reports.showModal()
}
$('#summary').onclick=report;
$('#closeR').onclick=()=>reports.close();
$('#rlist').onclick=e=>{const b=e.target.closest('[data-id]');if(b){reports.close();reset(get(b.dataset.id))}};
function exportNotes(type){
 const entries=all.map(a=>({id:a.id,name:a.name,arc:a.arc.name,debut:a.debut,appearances:a.appearances,appearanceNote:a.appearanceNote,source:a.src,sheet:a.hd,state:status(a),status:labels[status(a)],note:note(a),revision:a.revision}));
 let text=JSON.stringify({version:key,time:new Date().toISOString(),entries},null,2);
 if(type==='csv'){
  const quote=x=>'"'+String(x).replace(/^(?=\s*[=+@\-])/,"'").replaceAll('"','""')+'"';
  text='\ufeff'+[['编号','人物','剧情段落','首次出场','出场集数','出场说明','审核状态','意见','原图','设定图'],...entries.map(a=>[a.id,a.name,a.arc,'第 '+a.debut+' 集','第 '+format(a.appearances)+' 集',a.appearanceNote,a.status,a.note,a.source,a.sheet])].map(row=>row.map(quote).join(',')).join('\r\n')
 }
 const a=document.createElement('a');
 a.download='中华小当家-人物设定审核.'+type;
 a.href=URL.createObjectURL(new Blob([text],{type:type==='csv'?'text/csv;charset=utf-8':'application/json;charset=utf-8'}));a.click();
 setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
$('#export').onclick=()=>exportNotes('json');$('#csv').onclick=()=>exportNotes('csv');$('#upload').onclick=()=>$('#load').click();
$('#load').onchange=async e=>{
 const file=e.target.files[0];if(!file)return;
 try{
  const j=JSON.parse((await file.text()).replace(/^\uFEFF/,'')),temp={};
  if(j.version!==key||!Array.isArray(j.entries)||![36,all.length].includes(j.entries.length))throw Error();
  for(const a of j.entries){
   if(!get(a.id)||(get(a.id).name!==a.name&&!(a.id==='19'&&a.name==='饺子兄弟'))||temp[a.id]||![0,1,2].includes(a.state)||typeof a.note!=='string')throw Error();
   temp[a.id]={state:a.state,note:a.note,revision:a.revision}
  }
  if(!confirm('将用文件中的 '+j.entries.length+' 条记录更新对应人物，其余意见保留。继续吗？'))return;
  notes={...notes,...temp};save();reset();report();
 }catch{alert('无法导入。请选择本页导出的 JSON 审核清单。')}finally{e.target.value=''}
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
 $('#zname').textContent=cur.name;
 big.onload=()=>{scaleTo(1);if(mode==='face'&&k==='hd'){
  const iw=Math.min(pan.clientWidth,pan.clientHeight*big.naturalWidth/big.naturalHeight);
  z=2.25;x=.30*iw*z;y=.07*iw*z;position()
 }};
 big.src=k==='src'?currentRef.src:cur.hd;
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
 const [target,id]=location.hash.slice(1).split('/');
 picker.value=target;
 if(!picker.value){reset(get(target)||all[0]);return}
 query.value='';filter=-1;batchOnly=false;
 filtered=inScope();filters();select(filtered.find(a=>a.id===id)||filtered[0]);drawer(false)
}
window.addEventListener('hashchange',openLink);
openLink();
})();
