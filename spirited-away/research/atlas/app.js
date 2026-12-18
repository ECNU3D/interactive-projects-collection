const $=s=>document.querySelector(s);
const $$=s=>[...document.querySelectorAll(s)];
const dialog=$('#zoom');
const ids={world:['forest','gate','ford','pier','market','bridge','bath','flowers','canal','rail','stop','cottage','sky'],house:['bridge','stair','boiler','lift','office','quarters','tubs','feast','pipe']};
const section={world:'世界路线',house:'油屋剖面',light:'昼夜与水位'};
const captions=['','搬家车里','林间石像','白昼的饮食街','柜台前的父母','桥上夕光','父亲变成猪','灯笼下的柜台','夜街岔口','神客下船','白龙护住千寻','油屋外观','红桥上的青蛙','锅炉爷爷','煤灰精灵','神客入浴','书桌后的汤婆婆','办公室里的对话','职员群像','门边的工作服','日间红桥','花丛里的卡片','花园里的白龙','饭团','池边清理','递来的浴牌','职员的反应','泥水中的浴牌桶','清洗后的称赞','职员外廊','后厨备餐','宴席','海面上的白龙','大厅递金','外墙管道','坊宝宝','水中记忆','落回锅炉房','药柜前的千寻','狼藉的宴席','木桶与管线','水中的轨道','车厢里','列车与晚霞','茶桌','夜里相逢','空中归途','屋檐上的职员','白天过桥','街口告别','回到林间'];
const fmt=n=>('00'+n).slice(-3);
const picture=n=>`stills/chihiro${fmt(n)}.jpg`;
const anchor=id=>{const [title,href]=source(id);return `<a href="${href}" rel="noopener" target="_blank">${title} ↗</a>`};
const thumbnail=(n,cls)=>`<button class="${cls}" data-img="${n}" aria-label="放大剧照 ${fmt(n)} ${captions[n]}"><img src="${picture(n)}" alt="${captions[n]}"><span>${fmt(n)}　↗</span></button>`;
const pointButton=(k,sel)=>`<button data-place="${k}" aria-pressed="${k===sel}">${points[k][0]}</button>`;
const scrollToView=()=>{if($('main').getBoundingClientRect().top<0)$('main').scrollIntoView()};
const legend=[
 [['','剧情行程']], [['','折返'],['stop','归路受阻']], [['','过桥方向']], [['dash','水面转乘'],['','乘车与步行']], [['blue dash','飞返'],['','步行']],
 [['','下行'],['dash','省略转场']], [['blue dash','药浴供给与需求']], [['','沿外墙上攀'],['purple dash','意外坠落']]
];
let page='world',phase=0,place='market',shot=3,modal='',queue=[];
function updateURL(){
 const hash='#'+page+'/'+phase+(page==='light'?'':'/'+place);
 if(location.hash!==hash)history.replaceState(null,'',hash);
}
function matchSpot(scroll){
 const spot=$('#map [data-spot="'+place+'"]');
 if (!spot||!scroll)return;
 const box=$('#map'),bounds=spot.getBoundingClientRect(),view=box.getBoundingClientRect();
 if(bounds.left<view.left||bounds.right>view.right||scroll==='center')
 box.scrollLeft+=bounds.left-view.left+(.5*bounds.width)-(.5*view.width);
}
function putMap(scroll){
 $('#map').innerHTML=drawings[page](phase,place);
 $('#key').innerHTML=legend[phase+(page==='world'?0:5)].map(([c,t])=>`<span><i class="${c}"></i>${t}</span>`).join('')+'<span class="scale">位置示意 · 非等比例</span><span class="swipe">左右滑动查看</span>';

 matchSpot(scroll);
}
function putInfo(){
 const [,title,detail,note,stills,sources,time]=points[place];
 $('#info').innerHTML=`<div class="photo"><div class="context"><span>相关剧照</span><span>${captions[shot]}</span></div>${thumbnail(shot,'mainPic')}
 <div class="thumbs">${stills.map(n=>`<button data-frame="${n}" aria-pressed="${shot===n}" title="${captions[n]}">${fmt(n)}</button>`).join('')}</div></div>
 <div><h2>${title}</h2><div class="time">${time}</div><p>${detail}</p><p class="note">${note}</p>
 <div class="refs">${sources.map(anchor).join('')}</div></div>`;
}
function renderDiagram(scroll){
 let [,def,note,steps]=phases[page][phase];
 if(!ids[page].includes(place))place=def;
 let gallery=points[place][4];
 const key=page==='world'?[{}, {market:8,bridge:5},{bridge:12},{},{market:49,forest:50,bridge:48}][phase]:[{bridge:12},{},{office:35,boiler:37}][phase];
 shot=key[place]||gallery[0];
 putMap(scroll);
 putInfo();
 const supply=page==='house'&&phase===1;
 $('#route').innerHTML=`<div class="routeLabel">${supply?'功能联系':'行程顺序'}</div><div><div class="run">
 ${supply?pointButton('boiler',place)+'<i>⇄</i>'+pointButton('tubs',place)+'<i>／</i>'+pointButton('feast',place):steps.map(k=>pointButton(k,place)).join('<i>→</i>')}</div><p>${note}</p></div>`;
 const world=page==='world';
 $('#index').innerHTML=`<h2>${world?'沿途地点':'区域与通道'}</h2><div id="catalog">${ids[page].map(k=>pointButton(k,place)).join('')}<button class="cross" data-page="${world?'house':'world'}">${world?'进入油屋剖面 ↗':'查看街区与水路 ↗'}</button></div><p>${world?'点击图中地名查看剧照和资料。地图合并了不同时间的地点，渡船只在首夜标出。':'横带只表示大致高度。营业区与职员宿舍归在同一范围，不能由此确定房间相邻或层数。'}</p>`;
}
function light(){
 const [,heading,n,titleA,a,m,titleB,b,summary,ref]=contrasts[phase];
 const panel=(no,tt,txt)=>`<article class="half">${thumbnail(no,'pic')}<h3>${tt}</h3><p>${txt}</p></article>`;
 $('#compare').innerHTML=`<h2>${heading}</h2><div class="sideBySide">${panel(n,titleA,a)}${panel(m,titleB,b)}</div><div class="finding">${summary}　${anchor(ref)}</div>`;
 $('#index').innerHTML=`<h2>通行条件对照</h2><div class="tableWrap"><table><thead><tr><th>时段</th><th>入口河床</th><th>街市与红桥</th><th>油屋水道与铁轨</th><th>关联路线</th></tr></thead><tbody>${[
 ['初到','一家人步行穿过','空街，黄昏在桥上遇见白龙','未交代',0],
 ['首夜','有水，原来的步行路受阻','街市亮灯，仍能过桥','未交代',1],
 ['雨后夜里','未确认','未确认','车灯倒映在水中 · 镜 744',3],
 ['次日与晚霞','未确认','未确认','乘木桶靠近水中轨道，再上车',3],
 ['归来','再次步行经过','白天过桥，街口告别','未交代',4]
 ].map(([t,a,b,c,s])=>`<tr><td>${t}</td><td>${a}</td><td>${b}</td><td>${c}</td><td><a href="#world/${s}">看路线 ↗</a></td></tr>`).join('')}</tbody></table></div><p>表中记录各段出现的线索。「未交代」和「未确认」均不表示道路关闭。　${anchor('L116')}</p>`;
}
function render(scroll=true){
 $$('nav button').forEach(btn=>{if(btn.dataset.page===page)btn.setAttribute('aria-current','page');else btn.removeAttribute('aria-current')});
 const compare=page==='light';
 $('#stages').innerHTML=(compare?contrasts:phases[page]).map(([name],i)=>`<button data-phase="${i}" aria-pressed="${phase===i}"><i>0${i+1}</i>${name}</button>`).join('');
 $('#compare').hidden=!compare;$('#atlas').hidden=compare;$('#route').hidden=compare;
 if(compare)light();else renderDiagram(scroll);
 updateURL();
}
function jump(p,n,k){
 page=Object.hasOwn(section,p)?p:'world';
 const rows=page==='light'?contrasts:phases[page];
 phase=Number.isInteger(+n)&&+n>=0&&+n<rows.length?+n:0;
 if(page!=='light'){
  place=ids[page].includes(k)?k:rows[phase][1];
  if(place==='pier'&&phase!==1&&phase!==2)phase=1;
 }
 render('center');
}
function snapshot(){
 const svg=$('#map svg').cloneNode(true);
 svg.setAttribute('viewBox','0 -64 1080 753');svg.setAttribute('width','1080');svg.setAttribute('height','753');
 const [, ,note]=phases[page][phase];
 svg.querySelectorAll('[data-spot]').forEach(el=>{for(const attr of ['tabindex','role','style','data-spot'])el.removeAttribute(attr)});
 const insert=(html,pos='beforeend')=>svg.insertAdjacentHTML(pos,html);
 insert('<rect y="-64" width="1080" height="64" fill="#fffbed"/><rect y="600" width="1080" height="89" fill="#fffbed"/>');
 const key=$$('#key span:not(.swipe)').map(el=>el.textContent).join('  ／  ');
 insert(`<g fill="#233e39"><text x="25" y="-23" font-size="23" font-weight="bold">千与千寻 · ${section[page]}　／　${phases[page][phase][0]}</text><text x="1052" y="-25" font-size="15" text-anchor="end">${key}</text>
 <text x="25" y="636" font-size="17">${note}</text><text x="25" y="666" fill="#6f5039" font-size="15">焦点　${points[place][1]}　／　${points[place][6]}　　依据见《空间关系考据》</text></g>`);
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg)],{type:'image/svg+xml;charset=utf-8'}));
 a.download=section[page]+'-'+phases[page][phase][0]+'.svg';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),15000);
}
function zoom(type,n){
 modal=type;
 const img=type==='image',can=$('.canvas');
 if(img){
  $('.dialogbar strong').textContent=fmt(n)+'　'+captions[n];
  can.innerHTML=`<img src="${picture(n)}" alt="${captions[n]}">`;
  queue=page==='light'?[contrasts[phase][2],contrasts[phase][5]]:points[place][4];
  dialog.dataset.n=n;
  $('.caption').innerHTML=`<a href="${picture(n)}" target="_blank" rel="noopener">查看原图 ↗</a>${queue.length>1?'<div><button data-step="-1">← 上一张</button><button data-step="1">下一张 →</button></div>':''}`;
 }else{
  $('.dialogbar strong').textContent=section[page]+' · '+phases[page][phase][0];
  can.innerHTML=$('#map').innerHTML.replaceAll('id="','id="large-').replaceAll('href="#','href="#large-').replaceAll('url(#','url(#large-');
  can.querySelectorAll('[data-spot]').forEach(el=>el.setAttribute('tabindex','0'));
  $('.caption').innerHTML='<span>点击地名查看对应资料。位置与形状仅为示意。</span>';
 }
 if(!dialog.open)dialog.showModal();
 if(!img){
   let node=can.querySelector('[data-spot="'+place+'"]');
   if(node)can.scrollLeft=node.getBoundingClientRect().x-can.getBoundingClientRect().x-can.clientWidth*.38;
 }
}
function step(delta){
 const n=(queue.indexOf(+dialog.dataset.n)+delta+queue.length)%queue.length;
 zoom('image',queue[n]);
}
function choose(id){
 if(dialog.open)dialog.close();
 if(id==='pier'&&phase!==1&&phase!==2)phase=1;
 place=id;renderDiagram(true);updateURL();
}
document.addEventListener('click',e=>{
 const t=e.target.closest('button,[data-spot]');
 if(!t)return;
 const d=t.dataset;
 if(d.page){jump(d.page,0);scrollToView()}
 else if(d.phase!=null){jump(page,+d.phase);if(e.detail===0)$('[data-phase="'+phase+'"]').focus()}
 else if(d.spot||d.place){choose(d.spot||d.place);if(d.place)scrollToView()}
 else if(d.frame){shot=+d.frame;putInfo();if(e.detail===0)$('[data-frame="'+shot+'"]').focus()}
 else if(d.img)zoom('image',+d.img);
 else if(d.step)step(+d.step);
 else if(d.close!=null)dialog.close();
 else if(t.id==='save')snapshot();
 else if(t.id==='expand')zoom('map');
});
document.addEventListener('keydown',e=>{
 if(dialog.open&&modal==='image'&&['ArrowLeft','ArrowRight'].includes(e.key))step(e.key==='ArrowLeft'?-1:1);
 if(e.target.dataset.spot&&['Enter',' '].includes(e.key)){
   e.preventDefault();choose(e.target.dataset.spot);$('#map [data-spot="'+place+'"]').focus();
 }
});
dialog.addEventListener('close',()=>{if(!dialog.open)$('.canvas').replaceChildren()});
const restore=()=>jump(...location.hash.slice(1).split('/'));
window.addEventListener('hashchange',()=>{restore();scrollToView()});
restore();
