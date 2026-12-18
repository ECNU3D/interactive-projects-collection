(()=>{
const {all,arcs}=window.CULINARY,query=document.querySelector('#q');
const categories={all:a=>true,tools:a=>!!a.got,dishes:a=>!a.got,infer:a=>!a.direct};
const arc=a=>arcs.find(g=>g.start===a.arc);
function render(){
 const t=query.value.toLowerCase().replace(/\s/g,''),matched=t.match(/^(?:第|ep)?(\d{1,2})(?:集|话)$/)||t.match(/^(?:第|ep)(\d{1,2})$/);
 const kind=location.hash.slice(1),k=Object.hasOwn(categories,kind)?kind:'all';
 const list=all.filter(a=>categories[k](a)&&(matched?a.eps.includes(+matched[1]):[a.name,a.id,a.alias,a.chef,a.kind,arc(a).name,arc(a).keywords].join(' ').toLowerCase().includes(t)));
 document.querySelectorAll('nav a').forEach(a=>a.setAttribute('aria-current',a.hash==='#'+k));
 const start='index.html#'+(k==='all'?'':k+'/');
 document.querySelector('#start').href=start+(list[0]?.id||'');
 document.querySelector('#count').textContent=list.length+' 组';
 document.querySelector('#wall').innerHTML=list.map((a,i)=>{
 const g=arc(a),h=list[i-1]?.arc===a.arc?'':`<h2 class="gHead"><small>第 ${g.range} 集</small>${g.name}</h2>`;
 const label=a.direct?'动画原图':a.refs[0].label+' · 整图推演';
 return h+`<a class="panel gcard" href="${start+a.id}">
 <div class="cardHeading"><div><b>${a.name}</b><small>${a.chef}</small></div><small>第 ${a.range} 集</small></div>
 <div class="pair"><img src="${a.hd}" loading="lazy" alt="${a.name}写实设定"><img src="${a.refs[0].src}" loading="lazy" alt="${label}"></div>
 <div class="sub"><span>${a.got?'外形 · 纹饰 · 整体':a.type==='食材与题目'?'食材 · 处理 · 净料':'原料 · 制作中 · '+(a.type==='宴席'?'上席':'成品')}</span><em>${label} ↗</em></div>
 </a>`
 }).join('')||'<p>没有匹配的条目，请换个关键词。</p>'
}
query.oninput=render;window.addEventListener('hashchange',()=>{query.value='';render()});render()
})();
