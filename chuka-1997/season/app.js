(() => {
'use strict';
const $=s=>document.querySelector(s),app=$('#app'),modal=$('#modal'),bg=$('#backdrop');
const {chapters,episodes,assets,cast,recipes,tools,specials}=Book;
Object.assign(episodes[0],{task:'黄金炒饭',dish:'D01',rule:'到集市收集食材，掌握火候，做出粒粒金黄的蛋炒饭。'});
for(const ep of Arcs)Object.assign(episodes[ep.n-1],ep);
const J=Journey,A=Orchestra,{prefs}=J.state,P=()=>J.player,S=()=>J.stats(P()),rec=n=>P().episodes[n];
const pad=n=>String(n).padStart(2,'0'),ep=n=>episodes[n-1],chapterOf=n=>chapters[ep(n).chapter-1];
const list=(xs,f)=>xs.map(f).join(''),art=i=>'films/'+pad(i)+'.jpg',dish=id=>assets[id]?.src;
const label=k=>k?assets[k]?.label:'御前夜行';
const targets={
 all:()=>true,todo:n=>!rec(n),stars:n=>J.stars(rec(n)?.best)<3,
 perfect:n=>rec(n)?.best!==100,branch:n=>rec(n)?.choices!==3
};
const firstTarget=key=>episodes.find(x=>targets[key](x.n))?.n;
const dormant=()=>firstTarget('todo')||firstTarget('stars')||firstTarget('branch')||firstTarget('perfect')||1;
const symbols={
 trophy:'M6 4h12v5c0 4-2.5 7-6 7S6 13 6 9ZM6 6H2q0 7 6 7m10-7h4q0 7-6 7m-4 3v5m-5 0h10',
 time:'M21 13a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 8v5l3 2M9 2h6',
 duel:'M2 5h20M4 10h16M6 14h12M10 2v5m4-5v5M3 21h18M6 14l-2 7m14-7 2 7M9 21v-4h6v4',
 arrow:'M4 12h16M13 5l7 7-7 7',back:'M19 12H5m7-7-7 7 7 7',close:'M6 6l12 12M6 18 18 6',
 play:'M7 4v16l13-8Z',step:'M4 5v14l10-7zM18 5v14',pause:'M8 5v14m8-14v14',
 sound:'M3 9h4l5-5v16l-5-5H3zM15 8q4 4 0 8m3-11q7 7 0 14',
 mute:'M3 9h4l5-5v16l-5-5H3zM16 9l6 6m-6 0 6-6',
 save:'M15.7 8a3.7 3.7 0 1 1-7.4 0 3.7 3.7 0 0 1 7.4 0M4 20q.5-6 8-6t8 6Z',
 settings:'M6 5h15M3 12h18M3 19h18M8 3v4m8 3v4M9 17v4',
 home:'M2 11 12 3l10 8M5 9v12h14V9M10 21v-7h4v7',
 map:'M2 6l7-3 6 3 7-3v15l-7 3-6-3-7 3zM9 3v15M15 6v15',
 book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14M5 9l4 1m-4 3 4 1m6-4 4-1m-4 5 4-1',
 medal:'M18 9a6 6 0 1 1-12 0 6 6 0 0 1 12 0M8 14l-2 7 6-3 6 3-2-7M12 6v6M9 9h6',
 movie:'M2 7h20v14H2zm0 0V4l19-2 1 5M6 4l3 3m2-4 3 4m2-4 3 4m-9 4v6l5-3z',
 again:'M4 4v6h6M4.4 10a8 8 0 1 1 .4 5',help:'M9 17h6M10 21h4M8 14C1 5 11-1 17 5q4 4-1 9',
 star:'M12 2l3 6.4 7 .9-5 5 1.2 7-6.2-3.4-6.2 3.4 1.2-7-5-5 7-.9Z',
 lock:'M5 10h14v11H5zM8 10V7a4 4 0 1 1 8 0v3M12 14v3', check:'M4 13l5 5L21 6',
 eye:'M2 12Q12-2 22 12 12 26 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0'
};
const ic=name=>`<svg class="ic i-${name}" viewBox="0 0 24 24" aria-hidden="true"><path d="${symbols[name]}"/></svg>`;
const btn=(op,content,cls='',name='')=>`<button class="btn ${cls}" data-op="${op}" ${name?'aria-label="'+name+'" title="'+name+'"':''}>${content}</button>`;
const round=(op,icon,title)=>btn(op,ic(icon),'round',title);
const pic=(src,alt='',cls='')=>`<img draggable="false" class="${cls}" src="${src}" alt="${alt}">`;
const tier=score=>`<span class="stars" aria-label="${J.stars(score)} 星">${[1,2,3].map(i=>'<i class="'+(J.stars(score)>=i?'lit':'')+'">'+ic('star')+'</i>').join('')}</span>`;
const branchCount=choice=>choice===3?2:choice?1:0;
const mask=choice=>'回应 '+branchCount(choice)+'/2';
const scenePicture=StoryStage.scenePicture;
const mark=t=>`<div class="eyebrow">${t}</div>`;
const bar=(n,total)=>`<div class="meter"><b style="width:${n/total*100}%"></b></div>`;
const rank=count=>count===156?'特级厨师':count>=111?'一级厨师':count>=64?'掌勺大厨':count>=29?'游历厨师':count>=9?'见习厨师':'学徒';
const portrait=(p,cls='')=>`<div class="portrait ${cls}">${pic(p.src,p.name)}</div>`;
let view='',e,r,board=null,autoTimer,moveTimer,toastTimer,filmDone,logVoice=null,chosen=1,filter='all',lib='recipes',page=0,awardsFilter='all',archiveItem=null;
const later=fn=>{clearTimeout(moveTimer);moveTimer=setTimeout(fn,StoryStage.moving()?760:230)};
function toast(text){const el=$('#toast');el.textContent=text;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),2600)}
function bgSet(src){bg.style.backgroundImage=`url("${src}")`}
function suspend(){
 const flag=modal.open||document.hidden;
 A.pause(flag);board?.pause(flag);arena.pause(flag);StoryStage.pause(flag);
 const v=$('video');
 if(flag){clearTimeout(autoTimer);v?.pause()}
 else{if(v&&!v.dataset.held)v.play().catch(()=>{});auto()}
}
function close(){logVoice?.pause();logVoice=null;if(modal.open){modal.close();modal.replaceChildren();suspend()}}
function dialog(title,body,cls=''){
 modal.className=cls;
 modal.innerHTML=`<div class="mod-head"><h2>${title}</h2>${round('close','close','关闭')}</div><section class="mod-body">${body}</section>`;
 if(!modal.open)modal.showModal();
 modal.scrollTop=0;modal.querySelector('.mod-body').scrollTop=0;suspend()
}
function clean(){
 logVoice?.pause();logVoice=null;
 filmDone=null;
 const v=$('video');if(v){v.onended=v.onerror=v.ontimeupdate=null;v.pause()}
 if(modal.open){modal.close();modal.replaceChildren()}
 A.stop();board?.destroy();board=null;arena.resetClock();
 clearTimeout(autoTimer);clearTimeout(moveTimer);
}
function show(kind,src,html,music='inn'){
 clean();view=kind;document.body.dataset.view=kind;
 app.innerHTML=html;app.scrollTop=0;bgSet(src);StoryStage.set(e,kind);window.JourneyViews?.mount(kind);suspend();A.tune(music);
 document.title=(e&&['talk','game','first','result'].includes(kind)?'第 '+e.n+' 集 · '+e.title:'中华小当家 · 全五十二集')
}
const soundKey=()=>round('mute',prefs.mute?'mute':'sound',prefs.mute?'取消静音':'静音');
const controls=()=>`<div class="row controls">${soundKey()}${round('settings','settings','设置')}</div>`;
const head=(title,right='',back='home')=>`<header class="head"><div class="row">${round(back,back==='home'?'home':'back',back==='home'?'回到主画面':'返回')}<h2>${title}</h2></div><div class="row">${right}${controls()}</div></header>`;
function home(){
 const s=S(),resume=P().resume,n=resume?.n||dormant(),start=resume?'继续旅程':s.count===52?'再度出发':s.count?'继续旅程':'开始旅程';
 show('home','cover.png',`<div class="home">
 <div class="topbar"><div class="save">${btn('profiles',ic('save')+'存档 '+(J.state.slot+1)+'<i>·</i>'+rank(s.stars),'simple')}</div>${controls()}</div>
 <div class="front">
 <div class="hero"><div class="crest"><i></i>中华<i></i></div><h1>小当家</h1><span class="seal">一番</span></div>
 <div class="subtitle">全 五 十 二 集 <b>◆</b> 互 动 剧 场</div>
 <div class="hero-actions">
 ${btn(resume?'resume':'enter:'+n,ic('play')+start+ic('arrow'),'main big')}
 ${btn('cup:lobby',ic('trophy')+(P().contest.active?'继续斗味':'斗味大会')+ic('arrow'),'big cup-cta')}
 <div class="current">第 ${pad(n)} 集 <b>·</b> ${ep(n).title}</div>
 </div></div>
 <nav class="home-nav">${[['list:'+n,'map','章节选集',s.count+' / 52'],['library','book','料理图鉴',s.dishes.length+' / 70'],['awards','medal','成就殿堂',s.unlocked.length+' / '+s.awards.length],['cinema','movie','影画回廊',P().watched.length+' / 23']].map(([key,icon,name,count])=>btn(key,ic(icon)+'<span>'+name+'</span><small>'+count+'</small>','nav-link')).join('')}</nav></div>`);
 if(J.volatile)toast('当前浏览器无法持久保存，请在存档中导出进度。')
}
function listPage(n=chosen){
 chosen=n;
 const s=S(),ch=chapterOf(n),x=ep(n),t=rec(n),resume=J.find(n),picture=scenePicture(x);
 const accepts=targets[filter];
 const rows=episodes.filter(x=>x.chapter===ch.id&&accepts(x.n));
 const more=firstTarget(filter);
 show('list',art(ch.id),`<div class="page">
 ${head('章节选集',`<span class="count">${s.count} / 52 集　${ic('star')} ${s.stars} / 156</span>`)}
 <div class="tabs chapter-tabs">${list(chapters,c=>btn('chap:'+c.id,`<small>${pad(c.id)}</small>${c.name}${episodes.slice(c.a-1,c.b).every(x=>rec(x.n))?ic('check'):''}`,c===ch?'sel':''))}</div>
 <section class="select-wrap">
 <div class="select-list">
 <div class="tabs mini-tabs">${list([['all','全部'],['todo','未通关'],['stars','未三星'],['perfect','未满分'],['branch','缺回应']],([k,t])=>btn('filter:'+k,t,filter===k?'sel':''))}</div>
 <div class="entries">${list(rows,y=>btn('list:'+y.n,`<b>${pad(y.n)}</b><div><strong>${y.title}</strong><small>${J.find(y.n)?'进行中　':''}${y.task}　${mask(rec(y.n)?.choices)}</small></div><span class="grade-pair">${tier(rec(y.n)?.best)}${rec(y.n)?'<small>'+rec(y.n).best+' 分</small>':''}</span>`,y===x?'sel':''))||'<p class="empty">本章已达成目标</p>'}</div></div>
 ${!rows.length?`<div class="panel cleared"><h2>${more?'本章已完成':'全季已达成'}</h2>${more?btn('list:'+more,'前往第 '+pad(more)+' 集 '+ic('arrow'),'main'):btn('filter:all','返回全部集数','gold')}</div>`:`
 <article class="preview panel">
 <div class="preview-image" style="background-image:url('${picture.still?picture.src:art(ch.id)}')">${picture.still?'':pic(picture.src,picture.title)}<div>${mark('第 '+pad(n)+' 集　／　'+ch.name)}<h2>${x.task}</h2></div></div>
 <section><h3>${x.title}</h3><p>${x.rule}</p>
 <div class="spread"><span>${t?'最佳 '+t.best+' 分　·　通关 '+t.runs+' 次':'尚未通关'}</span>${btn('synopsis:'+n,'剧情梗概 '+ic('eye'),'text')}</div>
 <div class="row start-btns">${resume?btn('resume','继续','main'):''}${btn('enter:'+n,resume?'从头开始':t?'重温剧情':'进入剧情',resume?'':'main') }${btn('quick:'+n,ic('play')+'直接挑战','gold')}</div></section>
 ${!resume&&t&&t.choices!==3?btn('branch:'+n,'从选择处开始 · '+(t.choices?'补另一条回应':'收集剧情回应')+ic('arrow'),'text branch-link'):''}
 </article>`}</section></div>`);
 reveal('.chapter-tabs .sel');reveal('.mini-tabs .sel');reveal('.entries .sel')
}
function reveal(selector){const el=$(selector);if(!el)return;const p=el.parentElement;if(p.scrollWidth>p.clientWidth)p.scrollLeft=el.offsetLeft-p.offsetLeft-(p.clientWidth-el.offsetWidth)/2;if(p.scrollHeight>p.clientHeight)p.scrollTop=el.offsetTop-p.offsetTop-(p.clientHeight-el.offsetHeight)/2}
function synopsis(n){
 const x=ep(n);
 dialog('第 '+pad(n)+' 集',`<h3>${x.title}</h3><p>${x.summary}</p><div class="muted">登场　${x.people.join('、')}</div><p>通关后解锁　${x.items.filter(id=>recipes[id]||tools[id]?.acquired===n).map(label).join('、')||'御前决战的线索'}</p>${btn('enter:'+n,'进入剧情 '+ic('arrow'),'main wide')}`)
}
function track(n,game=false){
 if(game)return n>=24&&n!==28&&n!==46?(n%2?'danger':'vow'):(n%2?'road':'vow');
 if([2,11,15,17,20,27,32,44,49].includes(n))return 'memory';
 if([24,25,26,29,33,34,39,40,43,45,47,50,51].includes(n))return 'danger';
 return n%3===0?'road':'inn'
}
function filmMeta(id){
 if(id===13)return ['终章','人间烟火','hope'];
 if(id>=14){const y=ep(specials[id-14]);return ['第 '+pad(y.n)+' 集　·　料理特写',label(y.dish),'hope']}
 return ['第 '+pad(id)+' 章',chapters[id-1].name,track(chapters[id-1].a)]
}
// Each cue belongs to film time, so a pause or slow replay stays in sync.
const cues={
 2:[[.5,'sizzle'],[2.4,'toss'],[4.3,'china']],3:[[1.1,'sizzle'],[4.6,'sizzle']],
 4:[[.8,'stretch'],[3.7,'pour']],6:[[1.1,'stretch'],[4.8,'hiss']],
 8:[[.6,'crack'],[3,'ring']],9:[[.75,'drip']],10:[[1.5,'crack'],[4.2,'sizzle']],
 11:[[.5,'hiss'],[3.6,'ring']],
 14:[[.5,'sizzle'],[1.5,'pour'],[3.5,'sizzle']],
 15:[[1.2,'hiss'],[4.6,'hiss'],[9.2,'ring']],16:[[3,'crack'],[3.6,'pour']],
 17:[[2,'drip'],[3.5,'ring']],18:[[.5,'hiss'],[3,'hiss']],19:[[1.2,'hiss']],
 20:[[1.5,'stretch'],[3.2,'hiss']],21:[[1.2,'stretch'],[3.8,'drip'],[4.8,'sizzle']],
 22:[[1.6,'pour'],[4,'hiss']],23:[[1,'ring']]
};
function film(id,done){
 const [m,t,b]=filmMeta(id);
 show('film',art(id),`<video muted playsinline autoplay poster="${art(id)}" src="films/${pad(id)}.mp4"></video><div class="caption">${mark(m)}<h1>${t}</h1></div><div class="film-bar">${soundKey()}${btn('skipfilm','跳过 '+ic('step'),'black')}</div>
 <section class="film-edit">${btn('slow','半速','black speed') }${round('rewind','again','从头播放') }${round('hold','pause','暂停短片')}</section><div class="timeline"></div>`,b);
 const v=$('video'),bar=$('.timeline'),events=cues[id]||[];
 let previous=-1;
 v.ontimeupdate=()=>{
  const now=v.currentTime;
  bar.style.setProperty('--played',Math.min(1,now/(v.duration||6)));
  if(!v.paused)for(const [time,key] of events)if(previous<time&&time<=now)A.sound(key);
  previous=now
 };
 const leave=()=>{if(filmDone===leave){
  if(v.ended&&!P().watched.includes(id)){P().watched.push(id);J.save()}
  filmDone=null;done()
 }};
 filmDone=leave;
 v.onended=leave;v.onerror=leave;
 if(!P().seen.includes(id)){P().seen.push(id);J.save()}
 v.play().catch(()=>{if(filmDone===leave&&!document.hidden&&!v.dataset.held)leave()})
}
function filmControl(op){
 const v=$('video');if(view!=='film'||!v)return;
 if(op==='slow'){
  const slow=v.playbackRate===1,b=$('[data-op="slow"]');
  v.playbackRate=slow?.5:1;b.textContent=slow?'恢复原速':'半速';b.setAttribute('aria-pressed',String(slow));return
 }
 if(op==='rewind')v.currentTime=0;
 if(op==='hold'&&!v.dataset.held){
  v.dataset.held='1';v.pause();
  $('[data-op="hold"]').outerHTML=round('hold','play','继续短片')
 }else{
  delete v.dataset.held;v.play().catch(()=>{});
  $('[data-op="hold"]').outerHTML=round('hold','pause','暂停短片')
 }
}
function saveRun(){J.checkpoint(r)}
function start(n,mode='story'){
 e=ep(n);chosen=n;filter='all';
 const carry=J.find(n);
 r=mode==='resume'&&carry?{...carry}:{n,step:n===1?'first':mode==='quick'?'game':mode==='branch'?'choose':'b',i:0,choice:0,score:0,used:false};
 const begin=()=>{if(e.n===1)first(mode);else proceed()};
 if(mode==='story'&&prefs.films&&!P().seen.includes(e.chapter))film(e.chapter,begin);
 else begin()
}
function first(mode){
 saveRun();
 const q=new URLSearchParams({campaign:1,profile:J.state.slot,mode,choices:rec(1)?.choices||0,...Object.fromEntries(['voice','music','fx'].map(k=>[k,Number(!prefs.mute&&prefs[k])]))});
 show('first',art(1),`<iframe id="first" title="第一集　天才料理少年，阿昴" allow="autoplay *; fullscreen *" src="../ep01/index.html?${q}"></iframe>`,'')
}
window.addEventListener('message',event=>{
 if(view!=='first'||event.source!==$('#first')?.contentWindow||event.data?.source!=='chuka-first')return;
 const {type,choice,score,peek}=event.data;
 if(type==='exit')return listPage(1);
 if(type==='finish'&&Number.isInteger(score)&&score>=60&&score<=100){
  r.score=score;r.choice=choice==='a01'?1:choice==='a02'?2:0;r.used=!!peek;r.deductions=event.data.deductions;finish()
 }
});
const rows=block=>({b:e.before,x:e.choices[0].lines,y:e.choices[1].lines,m:e.mid,a:e.after})[block]||[];
function line(i,block){return {speaker:rows(block)[i][0],text:rows(block)[i][1],src:'voice/'+pad(e.n)+block+i+'.mp3'}}
function stage(id){r.step=id;r.i=0;proceed()}
function proceed(){
 if(r.step==='end')return finish();
 if(r.step==='game')return game();
 r.i=Math.min(r.i,Math.max(0,rows(r.step).length-1));saveRun();talk()
}
const storyHead=()=>`<header class="head story-header"><div class="row">${round('pause','pause','暂停')}<div class="story-id"><small>第 ${pad(e.n)} 集　·　${chapterOf(e.n).name}</small><strong>${e.title}</strong></div></div><div class="row">${r.step==='game'?btn('pocket','手记','pocket-notes'):''}${controls()}</div></header>`;
function talk(){
 const choice=r.step==='choose',branch=choice?'b':r.step,i=choice?e.before.length-1:r.i;
 const l=line(i,branch),culinary=r.step==='a';
 const current=culinary?(StoryStage.field(e.n)?'后续':'品评'):r.step==='m'?(StoryStage.field(e.n)?'准备':'入厨'):choice?'抉择':branch==='b'?'剧情':'回应';
 const seen=rec(e.n)?.choices||0;
 const shot=StoryStage.theatre(e,branch,rows(branch),i,choice);
 const previous=[...app.querySelectorAll('.speaker')].map(el=>[el.dataset.name,el.classList.contains('speaking')]);
 const angle=app.querySelector('.dish-scene img')?.getAttribute('src');
 const opt=choice?`<div class="choice-panel">${mark('选择回应')}${list(e.choices,(x,k)=>btn('pick:'+k,'<b>'+(seen&(k+1)?'已看':seen?'未看':'◇')+'</b>'+x.label+ic('arrow'),'choice'))}</div>`:'';
 const jump=culinary?'跳至结算':'进入挑战';
 const foot=choice?'':btn('next',(r.step==='m'&&r.i===e.mid.length-1?'开始挑战':culinary&&r.i===e.after.length-1?'查看战绩':'下一句')+ic('arrow'),'next main');
 show('talk',StoryStage.background(e),`<div class="story">${storyHead()}<section class="theatre ${shot.cls} ep-${e.n}">${shot.html}${opt}
 </section><section class="dialogue panel">
 <div class="spread"><div class="row"><h2>${l.speaker}</h2>${round('repeat','sound','重听台词')}</div><small>${current}　${choice?'':(i+1)+' / '+rows(branch).length}</small></div>
 <p data-op="${choice?'':'next'}">${l.text}</p>
 <div class="spread dialog-actions"><div class="row">${btn('log',ic('book')+'回顾','text') }${btn('auto',ic(prefs.auto?'pause':'play')+(prefs.auto?'自动中':'自动'),'text '+(prefs.auto?'active':''))}${btn('skip',ic('step')+jump,'text')}</div>${foot}</div>
 </section></div>`,culinary?'hope':track(e.n));
 if(StoryStage.moving()){
  app.querySelectorAll('.speaker').forEach((el,i)=>{
   const same=el.dataset.name===previous[i]?.[0];
   if(same&&previous[i][1]===el.classList.contains('speaking'))return;
   const frames=same?[{transform:previous[i][1]?'none':'scale(.9)',filter:previous[i][1]?'none':'saturate(.58) brightness(.76)'}]:
    [{opacity:.55,transform:'translateX('+(i?22:-22)+'px)'}];
   el.animate([...frames,{}],{duration:340,easing:'ease-out'})
  });
 }
 const prop=app.querySelector('.dish-scene img');
 if(prop&&angle===prop.getAttribute('src'))prop.closest('button').classList.add('held');
 if(prop&&culinary&&!i)A.sound(StoryStage.field(e.n)?'ring':'china');
 if(!choice)voice()
}
function voice(){
 clearTimeout(autoTimer);
 const c=r.step==='choose',b=c?'b':r.step,i=c?e.before.length-1:r.i;
 if(!A.say(line(i,b).src,auto))auto()
}
function auto(){
 clearTimeout(autoTimer);
 if(view!=='talk'||r.step==='choose'||!prefs.auto||A.speaking||modal.open||document.hidden)return;
 const time=prefs.voice&&!prefs.mute?920:Math.max(2100,line(r.i,r.step).text.length*170);
 autoTimer=setTimeout(next,time)
}
function next(){
 if(view!=='talk'||r.step==='choose')return;
 if(r.i+1<rows(r.step).length){r.i++;return proceed()}
 stage(({b:'choose',x:'m',y:'m',m:'game',a:'end'})[r.step])
}
function log(){
 const blocks=['b',...r.choice?[r.choice===1?'x':'y']:[],'m','a'],idx=r.step==='choose'?0:blocks.indexOf(r.step);
 const lines=blocks.slice(0,idx+1).flatMap(b=>rows(b).slice(0,r.step===b?r.i+1:undefined).map((_,i)=>line(i,b)));
 dialog('对白回顾',`<div class="log">${list(lines,l=>'<p>'+btn('listen:'+l.src,ic('sound')+l.speaker,'text')+l.text+'</p>')}</div>`)
}
function game(){
 r.step='game';r.i=0;r.score=0;r.used=false;delete r.deductions;saveRun();
 playBoard(e)
}
// Both modes use the actual episode board. Competition never writes a story checkpoint.
function playBoard(episode,match){
 e=episode;
 const picture=scenePicture(e),intro=StoryStage.field(e.n)||e.n===16?picture.title:'备料 · '+picture.title;
 show('game',StoryStage.background(e,true),`<div class="game-shell${match?' cup-board':''}">${match?match.header:storyHead()}<section class="workspace">
 <aside class="brief panel"><button class="food" data-op="notes" title="打开手记" aria-label="打开手记，查看细节">${StoryStage.tray(e)}</button><div class="brief-text"><div class="eyebrow prep-status">${intro}</div><h2>${e.task}</h2><p>${e.rule}</p></div></aside>
 <article class="play-panel panel"><div class="spread play-menu"><div class="row"><strong id="score">100</strong>分 ${match?match.tool:'<span id="stars">'+tier(100)+'</span>'}</div><div class="row">${btn('hint',ic('help')+'提示 −5','text') }${match?match.timer:btn('retry',ic('again')+'重试','text')}</div></div>
 <section id="board"></section><div class="tip" id="message" role="status">${match?match.tip:'保持 95 分可获三星'}</div></article>
 </section></div>`,track(e.n,true));
 const hob=StoryStage.hob(e);
 board=MiniGame({root:$('#board'),episode:e,testing:window.__SEASON_TEST__===true,random:match?.random,carry:match?.carry,
  sound:key=>A.sound(key==='tap'?StoryStage.foley(e):key),
  pulse:hob.pulse,action:hob.action,
  update:(s,loss)=>{
   if(match&&loss)match.deduct(s);
   $('#score').textContent=s;if(!match)$('#stars').innerHTML=tier(s);
   if(loss)$('#score').animate([{color:'#ff9577',transform:'scale(1.2)'},{color:'inherit',transform:'scale(1)'}],{duration:500})
  },
  hintPrice:cost=>{$('[data-op="hint"]').innerHTML=ic('help')+(cost?'提示 −'+cost:'免费提示')},
  message:(s,type)=>{const m=$('#message');m.textContent=s;m.className='tip '+type},
  win:(score,deductions)=>{
   if(match){
    $('.game-shell').inert=true;hob.win();A.sound('good');match.finish(score);
    $('#message').className='tip good';$('#message').textContent='料理完成　·　准备收火';
    later(match.heat);return
   }
   r.score=score;r.deductions=deductions;r.step='a';r.i=0;saveRun();
   $('.game-shell').inert=true;hob.win();
   $('#message').className='tip good';$('#message').textContent='挑战成功　·　'+score+' 分';A.sound('win');
   later(()=>{if(e.film&&prefs.films)film(e.film,proceed);else proceed()})
  }
 });
 suspend()
}
function finish(){
 const result=J.finish(e.n,r.score,r.choice,r.used);
 const display=()=>results(result);
 if(e.n===52&&prefs.films)film(13,display);else display()
}
function lossSummary(){
 const names={peek:'看一眼',basket:'翻篮失误',accuracy:'未命中中心',heat:'火候失误',hint:'新提示',miss:'操作扣分',extra:'超出目标步数'};
 const lines=Object.entries(names).filter(([key])=>Number.isInteger(r.deductions?.[key])&&r.deductions[key]>0)
  .map(([key,name])=>name+' −'+r.deductions[key]);
 if(!lines.length)return '';
 if(r.score===60)lines.push('最低 60 分');
 return '<div class="loss-summary">'+lines.join('　')+'</div>'
}
function seasonSummary(s){
 const remaining=firstTarget('todo'),perfect=firstTarget('perfect'),branch=firstTarget('branch');
 const focus=remaining?'还有 '+(52-s.count)+' 集未通关':s.stars<156?'再得 '+(156-s.stars)+' 颗星成为特级厨师':perfect?'还差 '+(52-s.perfect)+' 集满分，挑战厨神之路':branch?'再收集 '+(52-s.both)+' 集的回应，解锁众味皆尝':'全部满分，所有回应均已收集';
 return `<section class="season-summary">
 <div class="summary-title">${remaining?'旅程回顾':'全季通关'}<span>${rank(s.stars)}</span></div>
 <div class="season-figures">${list([['总星数',s.stars,156],['满分集数',s.perfect,52],['双回应',s.both,52],['成就',s.unlocked.length,s.awards.length]],([name,n,max])=>`<div><b>${n}<small> / ${max}</small></b>${name}</div>`)}</div>
 <p>${focus}</p><div class="row summary-links">${perfect?btn('target:perfect','冲满分 '+ic('arrow'),'gold'):''}${branch?btn('target:branch','全季补回应 '+ic('arrow'),'gold'):''}</div>
 </section>`
}
function results({score,awards,dishes,gear,r:record,up}){
 const n=e.n,s=S(),nextN=n<52?n+1:dormant(),credits=n===52,picture=scenePicture(e,'reward');
 const summary=credits||awards.some(a=>a.id==='season');
 const follow=summary&&!firstTarget('todo')?btn('awards','查看成就'+ic('arrow'),'main'):btn('enter:'+nextN,(credits?'补完第 '+pad(nextN)+' 集':'下一集　'+pad(nextN))+ic('arrow'),'main');
 show('result',art(credits?13:e.chapter),`<section class="result-wrap"><article class="panel result ${summary?'finale':''}">
 ${mark('第 '+pad(n)+' 集　／　'+(credits?'御前决战告捷':'挑战完成'))}<h1>${e.task}</h1>
 <div class="reward">${n===1?pic(picture.src,picture.title):`<button class="recall" data-op="notes">${pic(picture.src,picture.title,picture.still?'round-art':'')}<span>${ic('book')} 手记</span></button>`}<div><div class="score"><b>${score}</b> 分</div>${tier(score)}<p>${up?'刷新纪录 · ':''}最高 ${record.best} 分</p></div></div>
 ${lossSummary()}
 <div class="recap">通关 ${record.runs} 次　·　${mask(record.choices)}　·　全季 ${s.count} / 52 集</div>
 ${summary?seasonSummary(s):''}
 <div class="drops">
 ${awards.length?`<div>新成就　${awards.map(x=>x.name).join('、')}</div>`:''}
 ${dishes.length||gear.length?`<div>新收录　${[...dishes,...gear].map(x=>x.name).join('、')}</div>`:''}
 ${!awards.length&&!dishes.length&&!gear.length?record.choices!==3?'再战只挑战小游戏，补回应可从对白选项开始。':score<100?'再试一次，向满分挑战。':'本集的两条剧情分支都已完成。':''}</div>
 <div class="row result-actions">${btn('quick:'+n,ic('again')+'再战','gold') }${record.choices===3?'':btn('branch:'+n,summary?'补本集回应':'补回应','gold')}${follow}</div>
 <div class="row links">${btn('list:'+n,'选集','text') }${btn('enter:'+n,'重温剧情','text') }${btn('library','图鉴','text') }${summary&&s.count===52?'':btn('awards','成就','text') }${btn('home','主页','text')}</div>
 </article></section>`,credits?'memory':'hope');A.sound('win')
}
if(window.__SEASON_TEST__===true)window.testBoard=()=>board.solve();

function library(){
 const s=S(),tabs=[['recipes','料理',s.dishes.length,70],['pantry','食材',s.pantry.length,134],['tools','厨具',s.gear.length,3],['cast','人物',Object.values(cast).filter(x=>x.episodes.some(s.cleared)).length,72]];
 const kitchen=lib==='recipes',people=lib==='cast',gear=lib==='tools';
 const xs=kitchen?Object.values(recipes):people?Object.values(cast).sort((x,y)=>x.episodes[0]-y.episodes[0]||x.id-y.id):gear?Object.values(tools):Object.keys(assets).filter(id=>assets[id].kind==='ingredient').map(id=>({id,name:label(id),episodes:Object.values(recipes).filter(x=>x.ingredients.includes(id)).flatMap(x=>x.episodes).sort((a,b)=>a-b)}));
 const pages=Math.ceil(xs.length/12);page=Math.max(0,Math.min(pages-1,page));
 show('library',art(6),`<div class="page book-page">${head('料理图鉴',btn('list:'+P().last,'选集','text'))}
 <div class="tabs lib-tabs">${list(tabs,([k,t,n,m])=>btn('lib:'+k,t+' <small>'+n+' / '+m+'</small>',lib===k?'sel':''))}</div>
 <div class="gallery ${gear?'gallery-tools':''}">${list(xs.slice(page*12,page*12+12),x=>{
  const open=gear?s.cleared(x.acquired):x.episodes.some(s.cleared),n=gear?x.acquired:x.episodes[0];
  const art=people?portrait(x):pic(x.id==='D24'&&!rec(17)?scenePicture(ep(16)).src:dish(x.id),x.name);
  return btn(open?'detail:'+(people?x.name:x.id):'unlock:'+n,`<div class="specimen">${art}${open?'':ic('lock')}</div><strong>${x.name}</strong><small>${open?(people?x.role:'第 '+pad(n)+' 集'):'通关第 '+pad(n)+' 集解锁'}</small>`,'card '+(open?'open':'locked'))
 })}</div>
 <div class="pagination">${pages>1?btn('page:'+((page+pages-1)%pages),ic('back'),'round','上一页')+'<span>'+(page+1)+' / '+pages+'</span>'+round('page:'+((page+1)%pages),'arrow','下一页'):''}</div></div>`)
}
function detail(id){
 const p=cast[id],t=tools[id],r=recipes[id],x=p||t||r;
 if(p)return dialog(p.name,`${pic(p.src,p.name,'sheet')}<p>${p.role}</p>登场　${p.episodes.join('、')} 集`,'large');
 if(id==='D24'&&!rec(17))return dialog(x.name,`${pic(art(16),'空心锅巴球','sheet')}<p>用铁球烤出了金黄的空心锅巴。里面的秘密，等到连总督试菜时再揭晓。</p>${btn('list:17','前往第 17 集','main wide')}`,'large');
 if(!r){
  const related=Object.values(recipes).filter(d=>d.ingredients.includes(id)&&d.episodes.some(n=>rec(n)));
  return dialog(label(id),`${pic(dish(id),label(id),'single')}<p>${t?t.arc+'　·　第 '+t.acquired+' 集入手':'已收录的相关料理'}</p><div class="row links">${t?t.episodes.map(n=>btn('list:'+n,'第 '+n+' 集','text')).join(''):related.map(d=>btn('detail:'+d.id,d.name,'text')).join('')}</div>`)
 }
 dialog(x.name,`<div class="ingredients">${list(r.ingredients,k=>btn('detail:'+k,pic(dish(k),label(k))+label(k),'ingredient'))}</div>
 <div class="stages">${list([r.process,...r.variants,r.result],k=>`<div>${pic(dish(k),label(k))}<b>${k===r.result?'成品':k===r.process?'制作中':'升起前'}</b></div>`)}</div>
 <p>${r.stages.process.replace(/。$/,'')}。${r.stages.result.replace(/。$/,'')}。</p><div class="row links">${list(r.episodes,n=>btn('list:'+n,'第 '+n+' 集','gold'))}</div>`,'large')
}
function awards(){
 const s=S(),rows=s.awards.filter(a=>awardsFilter==='all'||(awardsFilter==='open'?a.got:!a.got));
 show('awards',art(8),`<div class="page honors">${head('成就殿堂',btn('list:'+dormant(),'前往修行 '+ic('arrow'),'gold'))}
 <section class="award-intro"><div><h1>${rank(s.stars)}</h1><p>${s.count} / 52 集　·　${s.unlocked.length} / ${s.awards.length} 项成就</p></div>
 <div><strong>${ic('star')} ${s.stars} / 156</strong>　满分 ${s.perfect} 集　双分支 ${s.both} 集${bar(s.stars,156)}</div></section>
 <div class="tabs mini-tabs">${list([['all','全部'],['open','已获得'],['locked','未获得']],([k,t])=>btn('aw:'+k,t,awardsFilter===k?'sel':''))}<span>80 分获两星　95 分获三星</span></div>
 <div class="awards-grid">${list(rows,a=>btn('award:'+a.id,`<div class="badge"><i>${a.symbol}</i></div><div class="flex"><div class="spread"><strong>${a.name}</strong><small>${a.got?ic('check'):a.count+' / '+a.total}</small></div><p>${a.desc}</p>${bar(a.count,a.total)}</div>`,'honor '+(a.got?'earned':'')))||'<p class="empty">暂无对应成就</p>'}</div></div>`)
}
function award(id){
 const s=S(),a=s.awards.find(y=>y.id===id);
 const find=fn=>episodes.find(x=>fn(x))?.n;
 let n=dormant();
 if(a.chapter)n=find(x=>x.chapter===a.chapter&&!rec(x.n))||chapters[a.chapter-1].a;
 else if(id==='finale')n=52;
 else if(id==='treasure')n=Object.values(tools).find(x=>!rec(x.acquired))?.acquired||33;
 else if(id==='table')n=specials.find(x=>!rec(x))||2;
 else if(['both','many','pair'].includes(id))n=find(x=>[1,2].includes(rec(x.n)?.choices))||find(x=>rec(x.n)?.choices!==3)||2;
 else if(['better','again'].includes(id))n=find(x=>rec(x.n)?.best<100)||find(x=>rec(x.n))||2;
 else if(['pure','best'].includes(id))n=find(x=>rec(x.n)?.best!==100)||2;
 else if(id==='memory')n=find(x=>!rec(x.n)?.noHint)||2;
 dialog(a.name,`<p>${a.desc}</p>${bar(a.count,a.total)}<p>${a.got?'已获得　'+(P().earned[id]||''):a.count+' / '+a.total}</p>${btn('list:'+n,'前往第 '+pad(n)+' 集　'+ep(n).task,'wide main')}`)
}
function cinema(){
 show('cinema',art(5),`<div class="page films">${head('影画回廊','<small>看完 '+P().watched.length+' / 23</small>')}
 ${list([[1,12,'十二章 · 山河行旅'],[14,23,'十味 · 料理特写'],[13,13,'尾声']],([l,h,title])=>`<h3>${title}</h3><div class="film-grid">${list(Array.from({length:h-l+1},(_,i)=>i+l),id=>{const [m,t]=filmMeta(id);return btn('watch:'+id,`${pic(art(id),t)}<div><small>${m} ${P().watched.includes(id)?'· 已看完':P().seen.includes(id)?'· 未看完':''}</small><strong>${t}</strong></div>${ic('play')}`,'clip')})}</div>`)}
 </div>`,'road');
 app.scrollTop=movieScroll
}
let movieScroll=0;
function settings(){
 const switches=[['voice','角色配音'],['music','动画原声音乐'],['fx','操作音效'],['films','章节过场和料理特写'],['atmosphere','场景动效'],['auto','自动播放对白']];
 const screen=document.fullscreenEnabled?btn('fullscreen','全屏显示<b>'+(document.fullscreenElement?'退出':'进入')+'</b>'):'';
 dialog('游戏设置',`<div class="options">${screen}${list(switches,([k,t])=>btn('set:'+k,t+'<b>'+(prefs[k]?'开启':'关闭')+'</b>',prefs[k]?'on':''))}</div>
 <p class="muted">空格推进对白，Esc 暂停。每章首次进入时播放短片，可随时跳过或到影画回廊重看。第一集使用独立的剧情控制。</p>
 ${btn('about','制作信息','text')}`)
}
function profiles(){
 dialog('本地存档',`<div class="profiles">${list(J.state.players,(p,i)=>{const s=J.stats(p);
 return btn('slot:'+i,`<strong>存档 ${i+1}　${rank(s.stars)}</strong><small>${s.count} 集　${s.stars} 星</small>${i===J.state.slot?ic('check'):''}`,i===J.state.slot?'sel':'')})}</div>
 <div class="row links">${btn('export','导出当前存档','gold') }${btn('import','导入备份','gold')}</div>
 <input type="file" id="file" accept="application/json,.json" hidden>
 <p class="muted">进度保存在当前浏览器。更换设备或打开方式前请先导出。备份包括全季成绩、剧情和斗味大会进度，第一集中途的操作进度仅保存在本机。</p>`)
}
async function readFile(f){
 if(!f)return;
 try{if(f.size>102400)throw Error();const raw=JSON.parse(await f.text());if(raw.version!=='chuka52-v1'||!raw.player?.episodes)throw Error();archiveItem=raw;
 dialog('导入全季备份',`<p>导入会替换存档 ${J.state.slot+1} 当前的全季进度。其他存档不受影响。</p><div class="row">${btn('profiles','取消') }${btn('confirm','确认导入','main')}</div>`)
 }catch{toast('无法识别这份存档')}
}
function pause(){
 dialog('旅程暂停',`${mark('第 '+pad(e.n)+' 集　·　'+e.title)}<p>${view==='game'?'退出后从本关开头重新挑战。':'本句剧情已保存。'}</p>
 <div class="stack">${btn('close','继续','main') }${btn('enter:'+e.n,'本集从头开始') }${btn('leave','返回选集') }${btn('home','主画面')}</div>`)
}
function run(token){
 const [act,k]=token.split(':'),n=Number(k);
 if(!act)return;
 A.activate();
 if(act==='cup')return arena.run(k);
 if(!['next','auto','repeat','mute','hint'].includes(act))A.sound('tap');
 switch(act){
 case 'home':return home();
 case 'leave':return listPage(e.n);
 case 'list':if(view!=='list'||modal.open)filter='all';return listPage(n);
 case 'filter':
 case 'target':{
  const ch=ep(chosen).chapter;filter=k;
  const local=episodes.find(x=>x.chapter===ch&&targets[k](x.n));
  return listPage(act==='target'?firstTarget(k)||chosen:targets[k](chosen)?chosen:local?.n||firstTarget(k)||chosen)
 }
 case 'chap':return listPage(episodes.find(x=>x.chapter===n&&targets[filter](x.n))?.n||chapters[n-1].a);
 case 'synopsis':return synopsis(n);
 case 'enter':return start(n);
 case 'quick':return start(n,'quick');
 case 'resume':return start(view==='list'?chosen:P().resume.n,'resume');
 case 'branch':return start(n,'branch');
 case 'pause':if(view==='game'&&r.step!=='game')return;return pause();
 case 'close':return close();
 case 'next':return next();
 case 'zoom':{
  const shot=$('.dish-scene img');
  return dialog(shot.alt,`<div class="enlarged">${shot.outerHTML}</div>${btn('close','返回剧情','main wide')}`,'large')
 }
 case 'pocket':case 'notes':return dialog(e.task,StoryStage.notes(e,view==='result')+btn('close','返回'+(view==='result'?'战绩':'挑战'),'main wide'),'large');
 case 'sample':return StoryStage.sample(n);
 case 'pick':r.choice=n+1;return stage(n?'y':'x');
 case 'log':return log();
 case 'listen':{
  if(prefs.mute||!prefs.voice){modal.querySelector('.log').dataset.note='请先在设置中打开角色配音并取消静音';return}
  logVoice?.pause();
  modal.querySelectorAll('.log .active').forEach(x=>x.classList.remove('active'));
  const b=modal.querySelector('[data-op="'+token+'"]');b.classList.add('active');
  logVoice=new Audio(k);logVoice.onended=()=>b.classList.remove('active');logVoice.play().catch(()=>b.classList.remove('active'));return
 }
 case 'repeat':return voice();
 case 'auto':prefs.auto=!prefs.auto;J.save();document.querySelector('[data-op="auto"]').outerHTML=btn('auto',ic(prefs.auto?'pause':'play')+(prefs.auto?'自动中':'自动'),'text '+(prefs.auto?'active':''));return auto();
 case 'skip':return stage(r.step==='a'?'end':'game');
 case 'hint':if(board.hint()&&!$('.cup-board')){r.used=true;saveRun()}return;
 case 'retry':return game();
 case 'hold':case 'rewind':case 'slow':return filmControl(act);
 case 'skipfilm':return filmDone?.();
 case 'cinema':movieScroll=0;return cinema();
 case 'watch':movieScroll=app.scrollTop;return film(n,cinema);
 case 'library':page=0;lib='recipes';return library();
 case 'lib':page=0;lib=k;return library();
 case 'page':page=n;return library();
 case 'detail':return detail(k);
 case 'unlock':return dialog('尚未收录',`<p>通关第 ${pad(n)} 集《${ep(n).title}》即可收录。</p>${btn('list:'+n,'前往第 '+n+' 集','main wide')}`);
 case 'awards':awardsFilter='all';return awards();
 case 'aw':awardsFilter=k;return awards();
 case 'award':return award(k);
 case 'settings':return settings();
 case 'fullscreen':{
  close();
  const request=document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen();
  return request.catch(()=>toast('浏览器未能切换全屏，请使用浏览器的全屏功能。'))
 }
 case 'set':prefs[k]=!prefs[k];if(prefs[k]&&['voice','music','fx'].includes(k))prefs.mute=false;J.save();A.configure(prefs);if($('[data-op="mute"]'))$('[data-op="mute"]').outerHTML=soundKey();if($('[data-op="auto"]'))$('[data-op="auto"]').outerHTML=btn('auto',ic(prefs.auto?'pause':'play')+(prefs.auto?'自动中':'自动'),'text '+(prefs.auto?'active':''));return settings();
 case 'mute':prefs.mute=!prefs.mute;J.save();A.configure(prefs);$('[data-op="mute"]').outerHTML=soundKey();return auto();
 case 'profiles':return profiles();
 case 'slot':J.state.slot=n;J.save();return home();
 case 'export':{
  const a=document.createElement('a');a.download='中华小当家-存档'+(J.state.slot+1)+'.json';a.href=URL.createObjectURL(new Blob([J.export()],{type:'application/json'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);return
 }
 case 'import':return $('#file').click();
 case 'confirm':try{J.replace(archiveItem);archiveItem=null;home();toast('备份已载入')}catch(err){toast(err.message)}return;
 case 'about':return dialog('制作信息',`<p>根据 1997 年《中华一番！》动画的五十二集故事整理。可玩对白与分支为本作改写，角色使用写实设定图。章节和料理短片由即梦生成，配音由本地 Qwen3-TTS 合成。</p><p>配乐选自原声专辑 ZACL-1047。此版本用于本地体验，原作与音乐权利归相应权利人所有。</p>${btn('settings','返回设置')}`)
 }
}
const arena=Tournament({show,dialog,btn,ic,controls,round,portrait,playBoard,home});
document.addEventListener('click',ev=>{
 const b=ev.target.closest('[data-op]');if(b&&!b.disabled)run(b.dataset.op);
 else if(ev.target===modal){const r=modal.getBoundingClientRect();if(ev.clientX<r.left||ev.clientX>r.right||ev.clientY<r.top||ev.clientY>r.bottom)close()}
});
modal.addEventListener('cancel',ev=>{ev.preventDefault();close()});
modal.addEventListener('change',ev=>{if(ev.target.id==='file')readFile(ev.target.files?.[0])});
document.addEventListener('keydown',ev=>{
 if(ev.repeat||modal.open||ev.altKey||ev.ctrlKey||ev.metaKey)return;
 if((view==='arena'||$('.cup-board'))&&arena.key(ev)){ev.preventDefault();return}
 if(ev.key==='Escape'){ev.preventDefault();if(view==='film')filmDone?.();else if(view==='game'||view==='talk')pause();else if(view!=='home'&&view!=='first')home()}
 if((ev.key===' '||ev.key==='Enter')&&!ev.target.closest('button,input')){
  ev.preventDefault();if(view==='talk')run('next');else if(view==='film')filmDone?.();else if(view==='home')$('.hero-actions .main').click()
 }
});
document.addEventListener('visibilitychange',suspend);
window.addEventListener('pagehide',()=>{A.pause(true);arena.pause(true)});
window.addEventListener('pageshow',suspend);
A.configure(prefs);
// A shared episode link opens the selection page without replacing a save.
const requested=Number(new URLSearchParams(location.search).get('episode'));
if(Number.isInteger(requested)&&requested>=1&&requested<=episodes.length)listPage(requested);
else if(new URLSearchParams(location.search).has('arena'))arena.run('lobby');
else home()
})();
