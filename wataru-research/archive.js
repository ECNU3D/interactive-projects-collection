'use strict';
const db=window.archive;
const titles={all:'全部',characters:'人物',mecha:'魔神',episodes:'分集',world:'世界',images:'图片',music:'音乐',sources:'出处'};
const notes={
  all:'中文名含暂译，剧情含结局。点击条目查看出处与关联。',
  characters:'别名兼收地区译法，集号为关联桥段。',
  episodes:'中文短题为自拟。按日本播出顺序排列，含剧透。',
  mecha:'官网图鉴 57 条，另有 7 条补充。含变体与未实现构想。',
  images:'按网址去重。点击「看原图」在来源网站打开，纪念特典跨版本。',
  music:'中文曲名为检索译名。试听受地区限制，详情内可换平台。',
  world:'地点、关键物品与创界山路线。设计设想单独标注。',
  sources:'精选资料入口。各条详情中另附具体出处。'
};
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const pad=n=>String(n).padStart(2,'0');
const label=x=>x.group||x.area;
const clean=s=>String(s).normalize('NFKC').replaceAll('神龙号','龙神号').toLowerCase().replace(/\s+/g,'');
const link=(u,text,cls='')=>'<a rel="noreferrer noopener" target="_blank" href="'+esc(u)+'" class="'+cls+'">'+esc(text)+' ↗</a>';
const byId=new Map();
const kinds=Object.keys(titles).slice(1);
for(const kind of kinds)db[kind].forEach((x,i)=>{
  x.kind=kind;x.seq=i+1;
  byId.set(x.id,x);
});
const unique=a=>[...new Set(a.filter(Boolean))];
const chips=(arr,compact=false)=>unique(arr).map(id=>byId.get(id)).filter(Boolean).map(x=>'<button data-go="'+x.id+'">'+esc(x.number?(compact?'第 '+pad(x.number)+' 集':pad(x.number)+' · '+x.name):x.name)+'</button>').join('');
const categories=kind=>unique(db[kind].map(label));
const fields={
  nameStatus:'中文名',status:'资料性质',area:'范围',aliases:'别名',romanization:'罗马字',cv:'日语声优',
  cvCredit:'配音说明',birthday:'生日',height:'身高',weight:'体重',bloodType:'血型',pilot:'驾驶或操控',pilotJp:'原文',guardian:'圣神',
  element:'属性',magatamaColor:'勾玉',debut:'初登场集',skills:'能力与招式',airDate:'日本首播',location:'主要场景',
  focus:'线索',opponents:'冲突方原名',artist:'数字署名',album:'数字专辑',track:'数字曲序',duration:'时长',cd:'原声唱片',single:'单曲',cdTitle:'实体目录名',cue:'选曲参考'
};
const episodeNum=id=>'ep-'+pad(id);
const zoneOf=x=>{
  let ids=[x.area,...(x.episodes||[]).map(n=>db.episodes[n-1].area)];
  if(x.kind==='images')for(const id of x.relatedIds)ids.push(...byId.get(id).zones);
  return unique(ids);
};
for(const x of byId.values()){
  x.zones=zoneOf(x);
  const related=[...(x.mechaIds||[]),...(x.pilotIds||[]),...(x.guardianIds||[]),...(x.relatedIds||[])];
  if(x.number)related.push(...db.characters.filter(c=>c.episodes.includes(x.number)).map(c=>c.id));
  x.search=clean([x.name,x.jp,x.summary,x.group,x.nameStatus,x.mecha,x.status,x.idea,x.episodeNote,x.id,
    ...Object.keys(fields).map(k=>x[k]), ...x.zones,
    ...related.map(id=>byId.get(id)?.name),
    ...(x.episodes||[]).map(n=>'第'+n+'集'),x.number?'第'+x.number+'集':''
  ].filter(Boolean).join(' / '));
}
const all=[];
for(let i=0;i<Math.max(...kinds.map(k=>db[k].length));i++){
  for(const k of kinds)if(db[k][i])all.push(db[k][i]);
}
const zones=unique(db.episodes.map(x=>x.area));
function options(arr,initial){return '<option value="">'+initial+'</option>'+arr.map(t=>'<option>'+esc(t)+'</option>').join('')}
let current='all',pageSize=24,depth=[],latest=[],limit=pageSize;
function choose(k,clear=false){
  current=k;
  if(clear)$('search').value='';
  $('tabs').innerHTML=Object.entries(titles).map(([key,t])=>'<button data-tab="'+key+'" aria-pressed="'+(key===k)+'">'+t+(key==='all'?'':'<span class="count">'+db[key].length+'</span>')+'</button>').join('');
  $('area').innerHTML=options(zones,'全部界层');
  $('sub').innerHTML=options(k==='all'?kinds.map(t=>titles[t]):categories(k),'全部分类');
  $('sub').hidden=k==='episodes';
  $('area').hidden=['music','sources'].includes(k);
  refresh();
}
function refresh(append=false){
  if(!append)limit=pageSize;
  const sel=$('sub').value,zone=$('area').value;
  const words=$('search').value.trim().split(/\s+/).filter(Boolean).map(clean);
  const hits=(current==='all'?all:db[current]).filter(x=>{
    if(sel && sel!==(current==='all'?titles[x.kind]:label(x)))return false;
    if(zone&&!x.zones.includes(zone))return false;
    return words.every(w=>{
      const m=w.match(/^(?:ep-?|第)?0?(\d{1,2})(?:集|话)?$/i);
      if(m&&+m[1]>0&&+m[1]<=51){
        const n=+m[1];
        return x.number===n||x.episodes?.includes(n)||x.relatedIds?.includes(episodeNum(n));
      }
      return x.search.includes(w);
    })
  });
  if(words.length){
    const rank=x=>x.number&&words[0].match(/^(?:ep-?|第)?0?(\d{1,2})(?:集|话)?$/i)?-1:clean(x.name)===words[0]||clean(x.jp)===words[0]||x.aliases?.some(a=>clean(a)===words[0])?0:
      clean(x.name+x.jp).includes(words[0])?1:x.number?2:3;
    hits.sort((a,b)=>rank(a)-rank(b));
  }
  latest=hits;
  $('message').innerHTML='<strong>找到 '+hits.length+' 条</strong><span>'+notes[current]+'</span>'+(current==='music'?'<button class="hint" data-go="ref-15">更多播放平台 ↗</button>':'');
  $('results').innerHTML=hits.slice(0,limit).map(card).join('')||'<div class="empty">没有匹配项。<button data-tab="all" data-clear="1">清除筛选</button></div>';
  $('more').hidden=hits.length<=limit;
  $('more').textContent='再看 '+Math.min(pageSize,hits.length-limit)+' 条  ↓';
}
function card(x){
  const {kind:k}=x;
  const side=x.number?'分集 / '+pad(x.number):k==='music'?x.duration:titles[k]+' / '+pad(x.seq);
  const info={characters:x.mecha||x.cv||x.area,mecha:x.pilot||x.status,images:x.area||site(x.sources[0]),
    world:x.area,music:x.artist,episodes:x.focus,sources:x.sources.length+' 个入口'}[k];
  let action='<b>详情 →</b>';
  if(x.image)action=link(x.image,'看原图');
  if(k==='music')action=link(preferred(x),'试听页');
  if(k==='sources')action=link(x.sources[0],'看来源');
  const title=k==='music'?x.jp:x.name;
  const sub=k==='music'?x.name+' · '+(x.area||x.cd?.split('  /')[0]||x.single?.split('  /')[0]||''):x.jp;
  const desc=k==='music'?(x.area?x.summary:x.cue?'选曲参考 · '+x.cue:x.album):x.summary;
  return '<section class="card '+k+'"><div class="tagrow"><span class="tag">'+esc(label(x))+'</span><span class="entry-code">'+esc(side)+'</span></div><h3><button data-go="'+x.id+'">'+esc(title)+'</button></h3><div class="jp">'+esc(sub)+'</div><p>'+esc(desc)+'</p><div class="entryfoot"><span>'+esc(info)+'</span>'+action+'</div></section>';
}
function preferred(x){
  if(x.id.startsWith('ost'))return x.sources.find(u=>u.includes('ototoy.jp'))||x.listen;
  if(x.id.startsWith('theme'))return x.sources.find(u=>u.includes('amazon.co.jp'))||x.listen;
  return x.sources[0];
}
function site(u){
  const a=new URL(u),host=a.hostname.replace(/^www\./,'');
  if(host==='mashin-eiyuuden-wataru.net'){
    const part=a.pathname.split('/').filter(Boolean);
    const p={story:'分集',mashin:'魔神',character:'人物',staffcast:'制作阵容',world:'世界观'}[part[1]];
    if(p)return '官网 · '+p+(part[2]?' '+part[2].replace('.php','').replace('item','物品'):'');
    return '系列官网';
  }
  if(host==='iqiyi.com')return '爱奇艺 · 中文剧集页';
  if(host==='b-ch.com')return '万代频道'+(a.pathname.match(/\/\d{3}$/)?' · '+Number(a.pathname.slice(-3))+' 集':'');
  if(host==='tamashiiweb.com')return '魂ウェブ · '+a.pathname.split('/')[2];
  return {'sunrise-world.net':'SUNRISE WORLD','sunrise-inc.co.jp':'SUNRISE','ototoy.jp':'OTOTOY','music.apple.com':'Apple Music','music.amazon.co.jp':'Amazon Music','lnk.to':'发行平台合辑','kinokuniya.co.jp':'纪伊国屋书店','neowing.co.jp':'Neowing','w.atwiki.jp':'atwiki · 社区','srw.wingzero.tw':'RoboInfo · 资料站','ja.wikipedia.org':'日文维基','zh.wikipedia.org':'中文维基','bkso.baidu.com':'百度百科','baike.baidu.com':'百度百科','bilibili.com':'哔哩哔哩 · 观众整理','anime.hamaken.site':'播出年表','youtube.com':'YouTube','music.youtube.com':'YouTube Music','open.spotify.com':'Spotify','mau2.com':'声优数据库','jetro.go.jp':'JETRO 调查','ndlsearch.ndl.go.jp':'国会图书馆'}[host]||host;
}
const modal=$('detail');
function group(name,html){return html?'<h3>'+name+'</h3><div class="pills">'+html+'</div>':''}
function go(id,stack=true){
  const x=byId.get(id);
  if(stack)depth.push(id);
  $('back').hidden=depth.length<2;
  $('position').textContent=x?titles[x.kind]+'  /  '+x.id.toUpperCase():'使用说明';
  if(id==='guide'||window.guides[id]){
    $('position').textContent='研究笔记 / '+(id==='guide'?'目录':id);
    const list=Object.keys(window.guides).map(n=>'<button data-go="'+esc(n)+'">'+esc(n)+'</button>').join('');
    $('detailBody').innerHTML='<div class="pills essays">'+list+'</div><div class="paper">'+(window.guides[id]||'<h2>从哪里读起</h2><p>如果只想看三集，先看第 8、32、51 集。小渡先帮一位陌生老人，再面对忘记他的朋友，最后必须决定是否放下剑。三次选择串起了整季对善心的追问。</p><p>「世界与主线」按观看顺序展开，包含每一集的剧照入口。「人物考据」整理身份关系和国语译配。「魔神考据」区分动画、模型和未实现构想。「音乐与唱片」对照曲目和专辑。「游戏前期参考」把可观察的剧情与原创设计问题分开。</p>'+group('从片段读起',chips(['ep-08','ep-32','ep-51'])))+'</div>';
  }else if(!x){
    $('detailBody').innerHTML='<h2>如何查阅</h2><p>本册以 1997 年日本电视动画《超魔神英雄伝ワタル》为范围，包含结局。中文短标题为自拟，音乐译名便于检索。界层和集数是关联线索，未逐帧统计所有出场。</p><h3>三种找法</h3><p>选择「全部」可跨分类搜索。输入 42 或第42集能找到分集、角色、机体与物品。用空格组合关键词，如「麻雀 圣树」。按 / 聚焦搜索，按 Esc 关闭详情。</p><p>点开条目查看相关资料与来源。原图和音乐在外部网站打开，可能有地区、账号或订阅限制。资料包只保存链接。若音乐跳转到首页，请使用其他平台，按原名或曲序查找。</p>'+group('快速查阅',chips(['ref-01','ref-15','ref-16','ref-17','ref-38']))+'<p class="muted">官网图鉴和专题优先。第三方资料补充译名、配音和机体出场。原创设计设想及选曲建议不属于官方设定。相关图像与音频的使用权限需另行确认。</p>';
  }else{
    const k=x.kind;
    const fieldsHtml=Object.entries(fields).filter(([f])=>x[f] && x[f].length!==0).map(([f,t])=>'<dt>'+t+'</dt><dd>'+esc(Array.isArray(x[f])?x[f].join('、'):x[f])+'</dd>').join('');
    let out='<div class="tagrow '+k+'"><span class="tag">'+esc(label(x))+'</span></div><h2>'+esc(x.number?'第 '+pad(x.number)+' 集 · ':'')+esc(k==='music'?x.jp:x.name)+'</h2><div class="jp">'+esc(k==='music'?x.name:x.jp)+'</div>';
    if(x.summary)out+='<p>'+esc(x.summary)+'</p>';
    let actions=[];
    if(x.image)actions.push(link(x.image,'查看原图','primary'));
    if(x.number)actions.push(link(x.sources.find(u=>u.includes('b-ch.com')),'万代单集页','primary'),link(db.sources[7].sources[0],'爱奇艺选集','primary'));
    if(x.modelGallery)actions.push(link(x.modelGallery,'模型图集 · '+x.modelPhotoCount+' 张','primary'));
    if(k==='music'){
      actions.push(link(preferred(x),x.id.startsWith('ost')?'OTOTOY 曲目':('Amazon Music · 第 '+x.track+' 轨'),'primary'),link(x.listen,'Apple Music 单曲','primary'));
      if(x.id==='theme-01')actions.push(link(x.sources.find(u=>u.includes('youtube.com')),'YouTube','primary'));
    }
    if(k==='sources'||k==='images')actions.push(link(x.sources[0],'查看来源页','primary'));
    if(actions.length)out+='<div class="endlinks">'+actions.join('')+'</div>';
    if(fieldsHtml)out+='<dl>'+fieldsHtml+'</dl>';
    if(x.idea)out+='<p class="aside"><b>设计设想　</b>'+esc(x.idea)+'</p>';
    if(x.imageNote||x.episodeNote)out+='<p class="muted">'+esc([x.episodeNote,x.imageNote].filter(Boolean).join(' '))+'</p>';
    if(k==='music')out+='<p class="muted">数字轨号按链接所列专辑记录。平台有地区差异，若跳转至首页，请换用下方的专辑入口。选曲参考按标题整理，未核对原片使用时点。</p>';
    if(x.id==='world-01')out+=group('按旅程查阅',chips([2,3,5,6,7,8,9,4,10].map(i=>'world-'+pad(i))));
    if(k==='mecha')out+=group('驾驶与圣神',chips([...(x.pilotIds||[]),...(x.guardianIds||[])]));
    if(k==='characters'||k==='episodes'){
      const assoc=db.mecha.filter(a=>a.pilotIds?.includes(id)||a.guardianIds?.includes(id));
      out+=group('关联魔神与其他对象',chips([...(x.mechaIds||[]),...assoc.map(a=>a.id)]));
    }
    if(k==='episodes'){
      for(const kind of ['characters','world']){
        const matches=db[kind].filter(a=>a.episodes.includes(x.number));
        out+=group(kind==='world'?'场景与物品':'相关人物',chips(matches.map(a=>a.id)));
      }
      out+=group('当期主题曲',chips(x.number<=32?['theme-01','theme-02']:['theme-03','theme-04']));
      out+=group('相邻剧情',chips([episodeNum(x.number-1),episodeNum(x.number+1)]));
    }
    if(k==='music')out+=group('专辑与其他平台',chips([x.id.startsWith('ost')?'ref-15':x.id.startsWith('theme')?'ref-17':'ref-16']));
    if(k==='sources'){
      const tracks=db.music.filter(a=>a.sources.some(u=>x.sources.includes(u))&&((x.id==='ref-15'&&a.id.startsWith('ost'))||(x.id==='ref-16'&&a.id.startsWith('song'))||(x.id==='ref-17'&&a.id.startsWith('theme'))||(['角色单曲','音乐与唱片'].includes(x.group)&&!['ref-15','ref-16','ref-17'].includes(x.id))));
      if(tracks.length)out+=group('关联曲目',chips(tracks.map(a=>a.id)));
    }
    if(x.episodes?.length)out+=group('相关集数',chips(x.episodes.map(episodeNum),true));
    if(x.relatedIds?.length)out+=group('对应资料',chips(x.relatedIds));
    if(k==='episodes'||k==='world'){
      const visuals=db.images.filter(a=>a.relatedIds.includes(id)&&a.image!==x.image);
      out+=group('相关情节与环境图',chips(visuals.map(a=>a.id)));
    }
    if((k==='characters'||k==='mecha')){
      const tracks=db.music.filter(t=>t.name.includes(x.name)||t.summary.includes(x.name)||t.artist.includes(x.jp));
      out+=group('音乐线索',chips(tracks.map(t=>t.id)));
      const others=db.images.filter(p=>p.relatedIds.includes(x.id)&&p.image!==x.image);
      out+=group('其他图源',others.map(p=>link(p.image,p.group+' · '+p.name)).join(''));
    }
    out+=group('参考来源',x.sources.map((u,i)=>link(u,pad(i+1)+' '+site(u))).join(''));
    $('detailBody').innerHTML=out;
  }
  if(!modal.open)modal.showModal();
  modal.scrollTop=0;
  $('close').focus({preventScroll:true});
}
document.addEventListener('click',ev=>{
  const el=ev.target.closest('button');
  if(!el)return;
  if(el.dataset.go)go(el.dataset.go);
  if(el.dataset.tab)choose(el.dataset.tab,!!el.dataset.clear);
});
$('search').addEventListener('input',()=>refresh());
for(const id of ['area','sub'])$(id).addEventListener('change',()=>refresh());
$('reset').onclick=()=>choose('all',true);
$('more').onclick=()=>{limit+=pageSize;refresh(true)};
$('help').onclick=()=>go('help');
$('guide').onclick=()=>go('guide');
$('back').onclick=()=>{depth.pop();go(depth.at(-1),false)};
$('close').onclick=()=>modal.close();
modal.addEventListener('close',()=>{depth=[]});
modal.addEventListener('click',e=>{
  if(e.target===modal){const r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close()}
});
document.addEventListener('keydown',e=>{
  if(e.key==='/'&&!modal.open&&e.target!==$('search')){e.preventDefault();$('search').focus()}
  if(e.key==='Enter'&&e.target===$('search')&&latest.length&&!e.isComposing)go(latest[0].id);
});
choose('all');
if(byId.has(location.hash.slice(1)))go(location.hash.slice(1));
