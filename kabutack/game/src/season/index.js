import {chapters,stories,cast,stars,number,starCount,nudges} from './story.js';
import {drawFilm,episodeFilm} from './hiddenFilm.js';
import {medals} from '../medals.js';
import {backdrop,brushes,boardLayers} from './paint.js';
import {director,figure} from './director.js';
import early from './early.js';
import middle from './middle.js';
import late from './late.js';
import finals from './finals.js';

export const games={...early,...middle,...late,...finals};
const $=id=>document.getElementById(id);
const use=id=>`<svg aria-hidden="true"><use href="#${id}"/></svg>`;
const star=use('star');

const title=n=>`第 ${number(n)} 集`;
const icon=(path)=>`<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" fill="none"><path d="${path}"/></svg>`;
const back=icon('M20 12H4m7-7-7 7 7 7'),arrow=icon('M4 12h16m-7-7 7 7-7 7');
const lock=icon('M7 10V7a5 5 0 0 1 10 0v3M5 10h14v11H5zM12 15v1');
const menu=icon('M4 6h16M4 12h16M4 18h16');
const book=icon('M12 6Q6 3 2 5v14q5-2 10 0 5-2 10 0V5q-4-2-10 1v13');
const tick=icon('M4 13l5 5L20 6');
const bulb=icon('M9 17c0-4-4-4-4-9a7 7 0 0 1 14 0c0 5-4 5-4 9ZM10 21h4M12 17v-6');
const format=ms=>(Math.max(1,Math.round(ms/100))/10).toFixed(1)+' 秒';
const html=`
  <canvas id="seasonSky" aria-hidden="true"></canvas>
  <header class="seasonTop">
    <button id="seriesBack" class="stGlass"></button>
    <strong id="seriesLabel"></strong>
    <div class="stFlex"></div>
    <button id="stAwards" class="stGlass" aria-label="成就与隐藏胶片 C" title="成就与隐藏胶片 C">${use('cupIcon')}<span>收藏</span></button>
    <button id="starBook" class="stGlass">${star}<span id="nStars"></span></button>
    <button id="castBook" class="stGlass" aria-label="机器人图鉴">${book}<span>图鉴</span></button>
    <button id="stSound" class="stGlass stIcon" aria-label="声音"></button>
    <button id="stMenu" class="stGlass stIcon" aria-label="游戏菜单">${menu}</button>
  </header>
  <main id="seriesMap">
    <div id="feature"></div>
    <nav class="episodeNav">
      <div class="chapterLine">
        <button id="prevChapter" aria-label="上一章">${back}</button>
        <div id="chapterName"></div>
        <button id="nextChapter" aria-label="下一章">${arrow}</button>
        <button id="continueSeries"></button>
      </div>
      <div id="episodeGrid"></div>
    </nav>
  </main>
  <div id="seriesPlay" hidden>
    <div id="playField">
    <aside id="crew" hidden></aside>
    <div id="seriesBoard">
      <canvas id="mission" width="1440" height="810" tabindex="0"></canvas>
      <canvas id="missionFront" width="1440" height="810" hidden aria-hidden="true"></canvas>
      <div id="missionWin" role="status" hidden>★ 挑战成功！</div>
    </div>
    </div>
    <div id="seriesFoot">
      <div class="ruleSlot"><span id="missionRule"></span><span id="missionNote" role="status" hidden></span></div>
      <button id="stMorph" class="stGlass" disabled>${icon('M14 2L4 14h7l-1 8 10-12h-7l1-8Z')}<span id="morphLabel">变身</span><kbd>F</kbd></button>
      <button id="stRetry" class="stGlass" aria-label="重玩本集">${use('restart')}<span>重玩</span></button>
      <button id="stHint" class="stGold">${bulb}提示</button>
    </div>
  </div>
  <div id="seriesEnd" hidden></div>
  <div id="rigIssue" role="alert" hidden></div>
  <dialog id="closeUp" hidden aria-label="机体特写">
    <div class="burst"></div><div class="landing"></div>
    <div id="modelStage"></div>
    <div class="formTitle"><b id="formName"></b><strong id="formTitle"></strong></div>
    <span class="turnHint">↔　左右拖动旋转视角</span>
    <button id="skipForm" class="stGlass">跳过</button>
    <div class="energyTrack"><div id="formProgress"></div></div>
  </dialog>
  <dialog id="seriesPop" aria-labelledby="popTitle"></dialog>`;

export function createSeason({save,persist,sound,stage,pickFilm,openBook,onMute,onLeave,onResetGame}){
 const root=document.createElement('section');
 root.id='season';root.hidden=true;root.tabIndex=-1;root.innerHTML=html;document.body.append(root);
 const canvas=$('mission'),pop=$('seriesPop'),layers=boardLayers(canvas,$('missionFront'));
 const ctx=layers.ctx,g=brushes(ctx),sky=$('seasonSky');
 const live=director(stage,sound,()=>{
   if(!save.badges.includes('transform')){persist('transform');note('达成成就　超级登场')}
 });
 Object.assign(g,{overlay:layers.overlay,robot:live.robot,act:live.act,control:live.control,equip:live.equip});
 const done=()=>save.story.length;
 const next=()=>Math.min(stories.length,done()+1);
 let reel=-1,justEarned=[];
 let phase='',no=1,bg,board,t=0,winAt=-1,notice=0,lastSky='',dialog='',pointer=null,hints=0,newBest=false,saved=true;
 const bind=(id,fn)=>{$(id).onclick=fn};
 const focus=el=>el.focus({preventScroll:true});
 function base(n){
   no=n;
   const type=['street','sunset','night','space'][Math.floor((n-1)/13)];
   if(type!==lastSky){
     const layer=backdrop(type,true);sky.width=layer.width;sky.height=layer.height;
     sky.getContext('2d').drawImage(layer,0,0);lastSky=type;
   }
 }
 function audioIcon(){$('stSound').innerHTML=use(save.mute?'off':'vol')}
 function toggle(){onMute();audioIcon()}
 function closePop(){
   if(!pop.open)return;
   pop.close();dialog='';sound.pause(false);
   if(phase==='play')focus(canvas);
 }
 function view(mode){
   closePop();phase=mode;root.dataset.view=mode;pointer=null;
   live.reset(stories[no-1]);
   if(mode!=='play'){board=bg=null}
   $('seriesPlay').hidden=mode!=='play';$('seriesMap').hidden=mode!=='map';$('seriesEnd').hidden=mode!=='end';
   $('nStars').textContent=starCount(done())+' / 13';
   $('seriesLabel').textContent=mode==='play'?number(no)+'　'+games[no].name:'和平星大作战';
   $('seriesBack').innerHTML=(mode==='play'?use('stop'):back)+'<span>'+(mode==='map'?'商店街':mode==='play'?'暂停':'选集')+'</span>';
   $('seriesBack').setAttribute('aria-label',mode==='map'?'返回商店街':mode==='play'?'暂停挑战':'返回选集');
   audioIcon();
   root.classList.toggle('lastMission',no===52);
   focus(root);
 }
 function enter(){
   if(phase)return;
   root.hidden=false;document.body.classList.add('inSeason');$('screen').inert=true;
   sound.setMode('town');if(done()===52)ending();else select(next());
 }
 function leave(){
   if(!phase)return;
   closePop();live.leave();phase='';board=bg=pointer=null;
   root.hidden=true;document.body.classList.remove('inSeason');$('screen').inert=false;
   sound.setMode('town');onLeave();
 }
 function select(n){
   base(n);view('map');sound.setMode('town');
   const entry=stories[n-1],chapter=Math.floor((n-1)/13),game=games[n];
   const locked=n>next(),cleared=done()>=n;
   const lead=entry.lead;
   $('feature').innerHTML=`<div class="stPoster">
     <div class="stOrbit"></div>
     <div class="stRival">${figure(entry.partner)}</div>
     <div class="stLead">${figure(lead)}</div>
     <div class="stFlag">${star}${cast[lead]||cast[lead.slice(0,3)]}</div></div>
     <article class="stBrief">
       <div class="epKicker"><b>${title(n)}</b><span>${game.name}</span></div>
       <h2>${entry.title}</h2>
       <p>${entry.before}</p>
       <div class="briefRow"><button id="storyStart" class="stGold">${locked?lock+' 前往第 '+number(next())+' 集':(cleared?'再玩一次':'开始挑战')+arrow}</button>
         <div class="stBest">${cleared?tick+'已通关<br>最佳 '+format(save.story[n-1]):locked?'通关上一集解锁':''}</div>
       </div>
     </article>`;
   bind('storyStart',()=>locked?select(next()):play());
   $('chapterName').innerHTML=`<small>第 ${chapter+1} 章</small> ${chapters[chapter]}`;
   $('prevChapter').disabled=chapter===0;$('nextChapter').disabled=chapter===3;
   const more=$('continueSeries');
   more.innerHTML=`<span>${done()===52?'查看结局':no===next()?'主线进度':'继续主线'}</span> <b>${done()} / 52</b>${no===next()&&done()<52?'':arrow}`;
   more.disabled=no===next()&&done()<52;
   $('episodeGrid').innerHTML=stories.slice(chapter*13,chapter*13+13).map(s=>{
      const i=s.no,status=i<=done()?'clear':i===next()?'open':'future';
      return `<button class="epTile ${status}" data-episode="${i}" aria-current="${i===n?'step':'false'}" title="${title(i)} · ${s.title}" aria-label="${title(i)} ${s.title} ${i<=done()?'已通过':i===next()?'可挑战':'未解锁'}"><b>${number(i)}</b>${i<=done()?(stars[i]?star:tick):i===next()?arrow:lock}</button>`
   }).join('');
 }
 function play(){
   if(no>next())return;
   view('play');
   const game=games[no];
   t=hints=notice=0;winAt=-1;
   $('missionNote').hidden=$('missionWin').hidden=true;
   $('missionRule').textContent=game.rule;canvas.setAttribute('aria-label',game.name+'。'+game.rule);
   canvas.dataset.episode=no;canvas.dataset.time='0';
   bg=backdrop(game.scene);
   Object.assign(g,{win,note,sfx:s=>sound.play(s)});
   reel=episodeFilm.findIndex(f=>f.no===no);
   board=game.create(g);focus(canvas);
   sound.setMode(['stadium','snow','street','sky'].includes(game.scene)?'match':'puzzle');
   sound.play('go');render(0);
 }
 function note(text,good=true){
   if(winAt>=0)return;
   const node=$('missionNote');node.textContent=text;node.hidden=false;node.classList.toggle('wrong',!good);
   notice=t+1.55;
 }
 function win(){
   if(winAt>=0||phase!=='play')return;
   winAt=t;
   const ms=Math.max(100,Math.round(t*1000));
   newBest=!save.story[no-1]||save.story[no-1]>ms;
   if(newBest)save.story[no-1]=ms;
   if(!hints&&!save.unassisted.includes(no))save.unassisted.push(no);
   const previous=save.badges.length;
   saved=persist();
   justEarned=save.badges.slice(previous).map(id=>medals.find(m=>m[0]===id)[1]);
   $('nStars').textContent=starCount(done())+' / 13';
   $('missionNote').hidden=true;$('missionWin').hidden=false;
   sound.play(stars[no]?'puzzleWin':'win');
 }
 function popup(kind){
   pointer=null;dialog=kind;const s=stories[no-1];
   const go=(id,name,style='')=>`<button id="${id}" class="${style}">${name}</button>`;
   const resume=go('stResume','继续挑战','stGold');
   let caption='',heading='',body='',actions='';
   if(kind==='win'){
     const milestone=no%13===0&&no<52;
     caption=title(no)+'　·　'+s.title;
     heading=no===52?'友情达阵！':s.star?s.star+'座和平星！':'挑战成功！';
     body=`<div class="stResultBadge">${figure(s.lead)}${s.star||no===52?star:tick}</div>
       <p>${s.after}</p><div class="stScore">${newBest?'最佳纪录':'本次用时'}　${format(winAt*1000)}　·　提示 ${hints} 次</div>
       <div class="clearTotal">已通关 ${done()} / 52 集　·　和平星 ${starCount(done())} / 13</div>
       ${justEarned.length?'<div class="earnedInPlay">'+use('cupIcon')+' 达成成就　'+justEarned.join(' · ')+'</div>':''}
       ${saved?'':'<p>浏览器暂时无法保存，进度只在本次有效。</p>'}`;
     actions=go('storyNext',no===52?'查看结局':milestone?'第 '+(1+no/13)+' 章　'+chapters[no/13]+arrow:('下一集 '+arrow),'stGold')+`<div class="stLinks">${go('playAgain','再玩一次')}${go('toMap','返回选集')}</div>`;
   }else if(kind==='album'){
     caption='和平星图鉴　·　'+starCount(done())+' / 13';heading='十三颗和平星';
     body=`<div class="stGems">${Object.entries(stars).map(([i,name])=>`<button data-star="${i}" ${i>next()||phase==='play'?'disabled':''}>${i>done()?lock:star}<span>${name}座</span><small>第 ${number(i)} 集</small></button>`).join('')}</div>`;
     actions=go('stClose','返回','stGlass');
   }else if(kind==='cast'){
     caption='博士的研究室　·　20 台';heading='机器人图鉴';
     body=`<div class="castPrompt">点选机体，观看变形或招牌动作</div><div class="stCast">${Object.entries(cast).map(([id,name])=>`<figure><button data-preview="${id}">${figure(id)}${name}</button></figure>`).join('')}</div>`;
     actions=go('stClose','返回','stGlass');
   }else if(kind==='hint'||kind==='moreHint'){
     hints++;caption=title(no)+'　·　场外支援';heading=games[no].name;
     const nudge=kind==='hint'&&nudges[no];
     const helper=['WORK','SEA','EARTH','SKY'][Math.floor((no-1)/13)];
     body=`<p>${games[no].rule}</p><div class="advisor">${figure(helper)}<p class="stTip">${nudge||games[no].hint}</p></div>`;
     actions=resume+(nudge?go('moreHint','再给一点提示'):'');
   }else{
     caption='和平星大作战　·　已通关 '+done()+' / 52 集';heading=phase==='play'?'挑战暂停':'主线菜单';
     body=`<p>${phase==='play'?games[no].rule+' 离开后，本集从头挑战。':'通关后自动保存。点集数可以回看任务，挑战已解锁的比赛。'}</p>`;
     actions=(phase==='play'?resume+`<div class="stLinks">${go('playAgain','重玩本集')}${go('toMap','返回选集')}</div>`:go('stClose','继续','stGold'))+
     go('stLeave','返回商店街')+go('stReset',use('restart')+'重置整个游戏','resetGame');
   }
   pop.dataset.kind=kind;
   pop.innerHTML=`<div class="popCaption">${caption}</div><h2 id="popTitle">${heading}</h2>${body}<div class="popActions">${actions}</div>`;
   if(!pop.open)pop.showModal();
   if(kind!=='win')sound.pause(true);
   if(kind==='cast')for(const key of Object.keys(cast))stage.warm(key);
   focus(pop.querySelector('.popActions button'));pop.scrollTop=0;
 }
 function ending(){
   base(52);view('end');sound.setMode('town');
   $('seriesEnd').innerHTML=`<div class="endRow">${['B04','B05','B08S','B02S','B01S','B09S','B06','B10','B07','B03'].map(id=>figure(id)).join('')}</div>
     <article><b>52 / 52 集　 ·　 13 / 13 颗和平星</b><h2>只要友情还在</h2>
     <p>六万年后，当守护神再次醒来，愿他能看见一条清澈的河，还有河边一起踢球的朋友。</p>
     <div>${goEnd('stReplayAll','从第一集重温')+goEnd('stHome','回到商店街')}</div></article>`;
   function goEnd(id,label){return `<button class="${id==='stHome'?'stGold':'stGlass'}" id="${id}">${label}</button>`}
   bind('stHome',leave);bind('stReplayAll',()=>select(1));
 }
 function finishFilm(){
   if(!live.film)return;
   const {gallery,id}=live.film;
   live.finish();
   if(gallery){
     popup('cast');
     const target=pop.querySelector('[data-preview="'+id+'"]');
     focus(target);target.scrollIntoView({block:'nearest'});
   }else focus(canvas);
   render(0);
 }
 function render(dt){
   if(live.film){
     if(!document.hidden&&live.movie(dt))finishFilm();
     return;
   }
   if(dialog){
     const host=pop.querySelector('.stCast,.advisor,.stResultBadge');
     if(host)live.preview(host,dialog,dt);
     return;
   }
   if(phase!=='play'){
     live.preview(root.querySelector(phase==='end'?'.endRow':'.stPoster'),phase,dt);
     return;
   }
   if(!board)return;
   dt=Math.min(.1,dt);
   t+=dt;
   canvas.dataset.time=t.toFixed(3);
   if(t>notice&&winAt<0)$('missionNote').hidden=true;
   if(winAt>=0){
     live.play(dt,t-winAt);
     if(t-winAt>=.6)popup('win');
     return;
   }
   layers.begin();live.begin();
   ctx.drawImage(bg,0,0,960,540);
   ctx.save();board.draw(t,dt);ctx.restore();
   if(reel>=0&&!save.films.includes(reel+5))layers.overlay(()=>drawFilm(g,episodeFilm[reel],t));
   layers.end();
   live.play(dt,0);
 }


 function backOut(){
   if(phase==='play')popup('pause');
   else if(phase==='end')select(52);
   else leave();
 }
 pop.oncancel=e=>{e.preventDefault();if(dialog==='win')select(no);else closePop()};
 pop.onclick=e=>{
   const b=e.target.closest('button');if(!b)return;
   if(b.dataset.preview){
     if(stage.meta(b.dataset.preview)){closePop();live.start(b.dataset.preview)}
     return;
   }
   if(b.dataset.star&&phase!=='play'){select(Number(b.dataset.star));return}
   switch(b.id){
     case 'stResume':case 'stClose':closePop();break;
     case 'moreHint':popup('moreHint');break;
     case 'toMap':select(no);break;
     case 'playAgain':play();break;
     case 'storyNext':if(no===52)ending();else select(no+1);break;
     case 'stLeave':leave();break;
     case 'stReset':onResetGame();break;
   }
 };
 bind('stMorph',()=>{if(!dialog&&winAt<0&&pointer===null)live.start()});
 bind('skipForm',finishFilm);
 $('closeUp').oncancel=e=>{e.preventDefault();finishFilm()};
 bind('stAwards',openBook);bind('seriesBack',backOut);bind('stSound',toggle);
 bind('stMenu',()=>popup('pause'));bind('stRetry',play);bind('stHint',()=>popup('hint'));
 bind('starBook',()=>popup('album'));bind('castBook',()=>popup('cast'));
 bind('prevChapter',()=>select(13*Math.floor((no-1)/13)-12));
 bind('nextChapter',()=>select(13*Math.floor((no-1)/13)+14));
 bind('continueSeries',()=>done()===52?ending():select(next()));
 $('episodeGrid').onclick=e=>{const b=e.target.closest('button');if(b)select(+b.dataset.episode)};
 function key(e){
   if(pop.open)return;
   const k=e.code;
   if(live.film){
     if(k==='KeyM')toggle();
     if(['Space','Enter','Escape','KeyF'].includes(k)){e.preventDefault();finishFilm()}
     return;
   }
   if(k==='KeyM'){toggle();return}
   if(k==='Escape'){e.preventDefault();backOut();return}
   if((k==='Enter'||k==='Space')&&e.target.closest?.('button'))return;
   if(phase==='map'){
     if(k==='Enter'||k==='Space')$('storyStart').click();
     else if(k==='ArrowRight'&&no<52)select(no+1);
     else if(k==='ArrowLeft'&&no>1)select(no-1);
   }else if(phase==='play'&&winAt<0){
     if(k==='KeyF')$('stMorph').click();
     else if(k==='KeyR')play();
     else if(k==='KeyH')popup('hint');
     else board.key?.(k);
   }
   if(k==='Space'||k.startsWith('Arrow'))e.preventDefault();
 }
 function loc(e){
   const r=canvas.getBoundingClientRect();
   return [(e.clientX-r.left)*960/r.width,(e.clientY-r.top)*540/r.height];
 }
 canvas.onpointerdown=e=>{
   if(winAt>=0||dialog||live.film||pointer!==null||e.button!==0)return;
   const [x,y]=loc(e),f=episodeFilm[reel];
   if(f&&!save.films.includes(reel+5)&&Math.hypot(x-f.x,y-f.y)<42){
     note(pickFilm(reel+5));return;
   }
   pointer=e.pointerId;canvas.setPointerCapture(pointer);focus(canvas);
   board.tap?.(x,y);
 };
 canvas.onpointermove=e=>{
   if(winAt<0&&!dialog&&(pointer===null||pointer===e.pointerId))board?.move?.(...loc(e),pointer!==null);
 };
 canvas.onpointerup=canvas.onpointercancel=e=>{
   if(e.pointerId!==pointer)return;
   pointer=null;if(winAt<0&&!dialog)board?.up?.(...loc(e));
 };
 canvas.oncontextmenu=e=>e.preventDefault();
 function visibility(){
   if(document.hidden&&phase==='play'&&!dialog&&!live.film&&winAt<0)popup('pause');
   sound.pause(document.hidden||Boolean(dialog&&dialog!=='win'));
 }
 return {get active(){return !!phase},enter,leave,render,key,visibility,select};
}
