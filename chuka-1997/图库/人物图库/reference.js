(()=>{
'use strict';
const $=s=>document.querySelector(s),pad=n=>String(n).padStart(2,'0');
const safe=v=>String(v??'').replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const href=(s,label)=>`<a href="${safe(s)}" target="_blank" rel="noopener noreferrer">${safe(label)} ↗</a>`;
const ep=[...EP1,...EP2];
const list=CAST.map((a,i)=>({...a,id:pad(i+1),eps:ep.filter(e=>e.people.includes(a.name)).map(e=>e.n),pics:[a,a.alt,...a.extra||[]].filter(Boolean)}));
const local=p=>'../../'+safe(p.image);
const waiting='第 15 集配音表另列「リャン」。中文名和对应画面尚未确认，暂不配图。';
const peer=a=>a.group!=='同行五人';
const tabs={'主角团外':peer,'新收录':a=>a.change==='新收录','剧情人物':a=>a.group==='剧情人物','场景配角':a=>a.group==='场景配角','全部':()=>true};
const presets=Object.keys(tabs),dialog=$('#dialog');
let cat=presets[0],num=0,shown=[],cur=null,slide=0;
const normalize=s=>s.toLowerCase().replace(/\s+/g,'').replaceAll('昂星','昴星').replaceAll('師','师').replaceAll('賴','赖').replaceAll('揚','扬').replaceAll('賀','贺').replaceAll('顏','颜').replaceAll('麗','丽').replaceAll('蠍','蝎');
function ranges(arr){
 const parts=[];
 for(const n of arr){const last=parts.at(-1);if(last&&last[1]+1===n)last[1]=n;else parts.push([n,n])}
 return parts.map(([s,e])=>s===e?pad(s):pad(s)+'–'+pad(e)).join('、')
}
const title=a=>[a.id,a.name,a.alias,a.role,a.desc,a.credit,a.notice].join(' ');
const items=list.filter(peer).length,pics=list.reduce((count,a)=>count+a.pics.length,0);
$('#stats').innerHTML=`<span><b>${list.length}</b>人物条目</span><span><b>${items}</b>主角团外</span><span><b>${pics}</b>参考图文件</span>`;
$('#epGrid').innerHTML=ep.map(e=>`<button data-ep="${e.n}" title="${safe(e.title)}" aria-label="第 ${e.n} 集 · ${safe(e.title)}">${pad(e.n)}</button>`).join('');
$('#filters').innerHTML=presets.map(g=>`<button data-tab="${g}">${g}</button>`).join('');
function card(a){
 const flag=a.change==='补充角度'?'补图':a.change;
 const more=a.pics.length>1?`<em>${a.pics.length} 图</em>`:'';
 const r=[43,44].includes(+a.id)?a.alias.split('／')[0]+' · 御前决战':a.role;
 return `<button class="card" data-person="${a.id}" aria-label="${safe(a.name)} · 查看原图">
 <span class="shot"><img loading="lazy" src="${local(a)}" alt="${safe(a.name)}"><i>${a.id}</i>${more}</span>
 <span class="caption"><span class="line"><span class="name">${safe(a.name)}</span><span class="badge">${safe(flag)}</span></span>
 <span class="role">${safe(r)}</span><span class="episodes">第 ${ranges(a.eps)} 集</span></span></button>`
}
function render(){
 const q=normalize($('#query').value),order=$('#sort').value,e=ep[num-1];
 const match=q.match(/^(?:第|ep)0*(\d+)(?:集)?$/);
 shown=list.filter(a=>(!num||a.eps.includes(num))&&tabs[cat](a)&&(match?a.eps.includes(+match[1]):normalize(title(a)).includes(q)));
 const first=a=>order==='ep'?a.eps[0]:order==='id'?+a.id:(a.priority||500)+(a.priority?0:a.group==='场景配角'?200:0);
 shown.sort((a,b)=>first(a)-first(b)||a.eps[0]-b.eps[0]||+a.id- +b.id);
 for(const b of document.querySelectorAll('[data-ep]'))b.setAttribute('aria-pressed',Number(b.dataset.ep)===num);
 for(const b of document.querySelectorAll('[data-tab]'))b.setAttribute('aria-pressed',b.dataset.tab===cat);
 $('#current').innerHTML=e?`<div class="line"><h2>第 ${pad(num)} 集　${safe(e.title)}</h2><div class="page"><button id="minus" ${num===1?'disabled':''}>上一集</button><button id="plus" ${num===52?'disabled':''}>下一集</button></div></div>
 ${href(e.sources[0],'国语版')+href(e.sources.at(-1),'分集配音表')}<p>含回忆与重要提及，配图可来自其他集数。</p>${num===15?'<p class="alert">'+waiting+'</p>':''}`:'';
 $('#count').textContent=(num?'第 '+pad(num)+' 集':'全 52 集')+'　·　'+shown.length+' 项';
 $('#cards').innerHTML=shown.length?shown.map(card).join(''):`<div class="empty">当前范围没有符合条件的人物。<button id="clear" class="try">查看本范围全部人物</button></div>`;
}
function pick(n){
 num=n;$('#query').value='';cat=presets[0];render();replaceHash(n?'ep-'+n:'')
}
function replaceHash(value){
 const dest=location.href.split('#')[0]+(value?'#'+value:'');
 if(location.href!==dest)history.replaceState(null,'',dest)
}
function showPic(k){
 slide=k;
 const p=cur.pics[k],img=local(p);
 $('#picture').innerHTML=`<a class="frame" target="_blank" rel="noopener" href="${img}"><img src="${img}" alt="${safe(cur.name)} · ${safe(p.label)}"></a>
 ${cur.pics.length===1?'':'<div class="thumbs">'+cur.pics.map((v,i)=>`<button data-idx="${i}" title="${safe(v.label)}" aria-pressed="${i===k}"><img src="${local(v)}" alt="${safe(v.label)}"></button>`).join('')+'</div>'}
 <figcaption class="line"><span>${safe(p.label)}</span><span><a target="_blank" rel="noopener" href="${img}">打开原图 ↗</a>　${href(p.imageSource,'出处')}</span></figcaption>`
}
function show(a){
 if(!a)return;
 cur=a;
 if(!shown.includes(a)){cat='全部';num=0;$('#query').value='';render()}
 const idx=shown.indexOf(a),sheet=CAST_SHEETS.find(h=>h.id===a.id);
 const names=[a.alias,a.credit!==a.name&&!a.alias?.includes(a.credit)?a.credit:''].filter(Boolean);
 $('#number').textContent='人物原图　/　'+a.id+'　·　'+a.group;
 $('#panel').innerHTML=`<figure id="picture"></figure><div class="copy"><div class="kicker">${safe(a.role)}</div>
 <h2 id="name">${safe(a.name)}</h2><small>${safe(names.join('　·　'))}</small>
 <p>${safe(a.desc)}</p>${a.notice?'<p class="notice">'+safe(a.notice)+'</p>':''}
 <small>关联集数 · 含回忆与提及</small>
 <div class="meta">${a.eps.map(n=>`<a href="#ep-${n}" data-jump="${n}" title="${safe(ep[n-1].title)}">${pad(n)}</a>`).join('')}</div>
 <div>${href(a.source,'角色资料')+'　'+(a.loreSource?href(a.loreSource,'补充资料'):'')}</div>
 ${sheet?`<p><a href="../人物重绘审核/index.html#${a.id}">查看已有写实稿对照 →</a></p>`:''}</div>`;
 showPic(0);
 $('#prev').disabled=idx<=0;$('#next').disabled=idx>=shown.length-1;
 $('#position').textContent=(idx+1)+' / '+shown.length;
 if(!dialog.open)dialog.showModal();
 dialog.scrollTop=0;replaceHash(a.id)
}
function close(){dialog.close();replaceHash(num?'ep-'+num:'')}
function route(){
 const h=location.hash.slice(1),m=h.match(/^ep-(\d+)$/);
 if(dialog.open)dialog.close();
 if(m&&ep[+m[1]-1])pick(+m[1]);
 else if(list[Number(h)-1])show(list[Number(h)-1]);
 else pick(0)
}
$('#epGrid').onclick=e=>{if(e.target.dataset.ep)pick(+e.target.dataset.ep)};
$('#filters').onclick=e=>{if(e.target.dataset.tab){cat=e.target.dataset.tab;render()}};
$('#cards').onclick=e=>{
 const b=e.target.closest('[data-person]');
 if(b)show(list[+b.dataset.person-1]);
 if(e.target.id==='clear'){cat='全部';$('#query').value='';render()}
};
$('#current').onclick=e=>{if(e.target.id==='minus'||e.target.id==='plus')pick(num+(e.target.id==='minus'?-1:1))};
$('#query').oninput=render;$('#sort').onchange=render;
$('#reset').onclick=()=>pick(0);
$('#prev').onclick=()=>show(shown[shown.indexOf(cur)-1]);
$('#next').onclick=()=>show(shown[shown.indexOf(cur)+1]);
$('#close').onclick=close;
dialog.oncancel=e=>{e.preventDefault();close()};
dialog.onclick=e=>{
 const b=e.target.closest('[data-idx]'),link=e.target.closest('[data-jump]');
 if(b)showPic(+b.dataset.idx);
 if(link){e.preventDefault();close();pick(+link.dataset.jump);$('#current').scrollIntoView({block:'nearest'})}
 if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()}
};
document.onkeydown=e=>{
 if(dialog.open&&(e.key==='ArrowLeft'||e.key==='ArrowRight')){
  e.preventDefault();
  const d=e.key==='ArrowLeft'?-1:1;
  if(e.shiftKey&&cur.pics.length>1)showPic((slide+d+cur.pics.length)%cur.pics.length);
  else show(shown[shown.indexOf(cur)+d]);
 }
};
window.addEventListener('hashchange',route);
render();route();
})();
