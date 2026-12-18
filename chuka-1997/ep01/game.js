(() => {
'use strict';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const game=$('#game'),stage=$('#stage'),dialog=$('#dialog'),S=window.Sound,lines=window.EPISODE_LINES;
const art=name=>'art/'+name+'.png';
const foods='../图库/游戏素材/',food={rice:'原料/I001',egg:'原料/I002',prawn:'原料/I003',pea:'原料/I006',gold:'成品/D01',sea:'成品/D02',wok:'制作中/D01'};
const src=id=>food[id]?foods+food[id]+'.png':art(id);
const IMG=(name,alt='',cls='')=>`<img class="${cls}" src="${src(name)}" alt="${alt}" draggable="false">`;
const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
const icons={
 volume:'<path d="M3 9h4l5-4v14l-5-4H3zM16 8q4 4 0 8M19 5q7 7 0 14"/>',
 silent:'<path d="M3 9h4l5-4v14l-5-4H3zM16 9l6 6m0-6-6 6"/>',
 screen:'<path d="M3 9V4h6m6 0h6v5m0 6v5h-6m-6 0H3v-5"/>',
 shrink:'<path d="M3 9h6V3m6 0v6h6m0 6h-6v6m-6 0v-6H3"/>',
 pause:'<path stroke-width="3.5" d="M8.5 5v14m7-14v14"/>',
 music:'<path d="M9 17V5l11-2v12M9 9l11-2"/><ellipse cx="6" cy="17.7" rx="3.2" ry="2.6"/><ellipse cx="17" cy="15.7" rx="3.2" ry="2.6"/>',
 scroll:'<path d="M5 3h14a2 2 0 0 1 2 2v3h-4m0-3v13a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3v-1h10v1a3 3 0 0 0 3 3M5 17V5a2 2 0 0 1 2-2m2 5h4m-4 4h4"/>',
 play:'<path fill="currentColor" d="M7 4 19 12 7 20Z"/>',
 next:'<path d="M9 5l7 7-7 7"/>',go:'<path d="M5 12h15m-6-6 6 6-6 6"/>',
 jump:'<path d="m4 6 8 6-8 6zm9 0 8 6-8 6z" fill="currentColor"/>',
 x:'<path d="m6 6 12 12M18 6 6 18"/>',check:'<path d="m4 12 5 5L20 6"/>',
 auto:'<path d="M18 4a10 10 0 1 0 3.3 12M17 8h4V3"/><path d="M10 8.3v7.4l5.5-3.7z" fill="currentColor"/>',
 home:'<path d="m2 10 10-8 10 8m-17-2v13h5v-7h4v7h5V8"/>',
 eye:'<path d="M2 12c5-9 15-9 20 0-5 9-15 9-20 0Z"/><circle cx="12" cy="12" r="3.2"/>',
 retry:'<path d="M4 5v6h6M4 11a8.4 8.4 0 1 1 1 6"/>',
 stars:'<path d="m12 2 1.6 5.8a4 4 0 0 0 2.7 2.7l5.7 1.5-5.7 1.5a4 4 0 0 0-2.7 2.7L12 22l-1.6-5.8a4 4 0 0 0-2.7-2.7L2 12l5.7-1.5a4 4 0 0 0 2.7-2.7Z" fill="currentColor"/>',
 pin:'<path d="M4 10a8 8 0 1 1 16 0c0 5-8 12-8 12s-8-7-8-12Z"/><circle cx="12" cy="10" r="2.4"/>',
 key:'<rect x="1" y="5" width="22" height="14" rx="2"/><path d="M5 10h1m3 0h1m4 0h1m4 0h.2M8 15h8"/>',
 ear:'<path d="M3 15v-3a9 9 0 0 1 18 0v3M3 13h3q1 0 1 2v4q0 1-1 1H4q-2 0-2-2v-3q0-2 1-2zm18 0h-3q-1 0-1 2v4q0 1 1 1h2q2 0 2-2v-3q0-2-1-2z"/>'
};
const icon=k=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${icons[k]}</svg>`;
const ornament=`<svg class="ornament" viewBox="0 0 60 18" fill="none" stroke="currentColor" stroke-width="1.3" aria-hidden="true"><path d="M0 9h20l6-6 6 6-6 6-6-6m10 0h30M35 4h16l5 5-5 5H35"/><path d="m41 9 5-3 5 3-5 3Z" fill="currentColor"/></svg>`;
const primary=(act,label,attrs='')=>`<button data-do="${act}" class="primary" ${attrs}><span>${ornament}<b>${label}</b>${ornament}</span></button>`;
const link=(act,label,ic,more='')=>`<button class="link" data-do="${act}" ${more}>${icon(ic)}${label}</button>`;
const row=(k,label)=>`<button role="switch" aria-checked="${S.prefs[k]}" class="toggle" data-do="toggle" data-key="${k}">${label}<i></i></button>`;
const faces={mao:['小当家','刘昴星'],ling:['阿玲','小当家的姐姐'],shao:['绍安','阿贝的旧徒弟'],li:['李提督','御膳房总管']};
const dishes={sea:['海鲜炒饭','绍安','鲜虾、鲜贝、蟹钳和青蔬围住米饭，浇上鲜香的海味芡汁。'],gold:['黄金炒饭','小当家','趁蛋液还没凝固时下饭。翻动锅底，让每一粒米都裹上金色的蛋衣。']};
const goal={rice:'白米饭',egg:'鸡蛋',prawn:'大虾',pea:'青豌豆'};
const campaign=S.profile!=null, query=new URLSearchParams(location.search);
const storageKey='chuka.ep01.game.v1'+(campaign?'.profile.'+S.profile:'');
if(campaign)Object.assign(S.prefs,{
 master:true,music:query.get('music')!=='0',voice:query.get('voice')!=='0',effects:query.get('fx')!=='0'
});
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const random=a=>{for(let i=a.length-1;i>0;i--){const k=Math.floor(Math.random()*(i+1));[a[i],a[k]]=[a[k],a[i]]}return a};
const initial=()=>({mode:'story',line:'s01',history:[],picked:'',memoryMiss:0,miss:0,perfect:0,combo:0,trials:0,matches:[],board:[],peek:false,step:0,hits:0,stir:0,completed:false});
let state=initial(),save,record=0,view='',modal='',nextTimer,tipTimer,epoch=0,opened=[],locked=false,frame=0,pointer=.5,streakMiss=0,held=false,drag,previewing=false;
try{
 const stored=JSON.parse(localStorage.getItem(storageKey));
 if(stored?.state&&lines[stored.state.line]){save=stored.state;record=stored.record||0}
}catch{}
function persist(){
 if(view==='title')return;
 save=JSON.parse(JSON.stringify(state));
 try{localStorage.setItem(storageKey,JSON.stringify({state:save,record}))}catch{}
}
function tip(t){
 clearTimeout(tipTimer);$('#tip').textContent=t;$('#tip').hidden=false;tipTimer=setTimeout(()=>$('#tip').hidden=true,2400)
}
function updateHud(){
 const t=S.prefs.master?'静音':'开启声音';
 $('#mute').innerHTML=icon(S.prefs.master?'volume':'silent');
 $('#mute').setAttribute('aria-label',t);$('#mute').title=t;
 $('#screen').innerHTML=icon(document.fullscreenElement?'shrink':'screen');
 $('#screen').title=document.fullscreenElement?'退出全屏':'全屏';$('#screen').setAttribute('aria-label',$('#screen').title)
}
$$('[data-icon]').forEach(el=>el.outerHTML=icon(el.dataset.icon));
document.addEventListener('fullscreenchange',updateHud);
if(!document.fullscreenEnabled)$('#screen').hidden=true;
updateHud();
$('#sparks').innerHTML=Array.from({length:34},(_,i)=>`<i style="left:${Math.random()*100}%;--s:${i%3+1}px;--t:${4+Math.random()*9}s;animation-delay:-${Math.random()*14}s"></i>`).join('');
function scene(v,title='',music=v,setting='菊下楼'){
 epoch++;cancelAnimationFrame(frame);clearTimeout(nextTimer);S.stop();S.scene(music);
 held=false;drag=null;pointerId=null;angle=null;opened=[];previewing=false;locked=false;streakMiss=0;view=v;
 if(v!=='title')state.mode=v;
 game.dataset.scene=v;
 $('#brand').hidden=v!=='title';$('#pause').hidden=v==='title';
 $('#place').hidden=v==='title';
 $('#place').innerHTML=`<i class="seal">壹</i><div><small>四川 · ${setting}</small><strong>${title}</strong></div>`;
 stage.replaceChildren();
}
function after(ms,f){
 const id=epoch;const run=()=>{if(id!==epoch)return;if(dialog.open||document.hidden)setTimeout(run,120);else f()};setTimeout(run,ms)
}
function title(){
 if(campaign){
  epoch++;cancelAnimationFrame(frame);clearTimeout(nextTimer);S.stop();
  return window.parent.postMessage({source:'chuka-first',type:'exit'},'*')
 }
 scene('title','','story');
 const resume=save&&!save.completed;
 stage.innerHTML=`<section class="coverText">
  <div class="chapter"><span>第一集</span><i></i>天才料理少年，阿昴</div>
  <h1>${IMG('title','黄金炒饭')}</h1>
  <p class="lead">一碗白饭，两个鸡蛋。<br>用母亲教你的味道，守住菊下楼。</p>
  <div class="startMenu">${primary(resume?'resume':'start',resume?'继续游戏':'开始游戏')}
   <div>${resume?link('restart','重新开始','retry'):''}${link('help','玩法说明','scroll')}</div>
  </div>
 </section>
 <div class="cornerNote">${icon('ear')}<span>中文配音</span><b></b><span>建议佩戴耳机</span></div>`
}
function start(resume,quick=false){
 S.begin();S.play('tap');state=resume&&save?{...initial(),...JSON.parse(JSON.stringify(save))}:initial();
 if(campaign&&!resume&&!quick&&query.get('mode')==='branch')return story('s04');
 if(quick||state.mode==='market')return market();
 if(state.mode==='kitchen')return cook();
 if(state.mode==='ending')return ending();
 story(state.line,false)
}
const proceed={
 s04:'choice',s07:'choice',a01:'s05',a02:'s05',a03:'s08',s11:'market',s12:'kitchen',s23:'ending'
};
const num=n=>'s'+String(n).padStart(2,'0');
function nextLine(id){return proceed[id]||num(Number(id.slice(1))+1)}
function narration(id){
 const n=+id.slice(1);
 if(id[0]==='a')return ['mao','shao'];
 if(n===1||n>=7&&n<=12||n===20||n===23)return ['ling','mao'];
 if(n===2)return ['ling','shao'];
 if(n===5||n===6||n===17||n===19||n===21||n===22)return ['ling','li'];
 return ['mao',n===15||n===18?'li':'shao']
}
function advance(){
 if(view!=='story')return;
 const next=nextLine(state.line);
 if(next==='choice')return;
 if(next==='market')market();else if(next==='kitchen')cook();else if(next==='ending')ending();else story(next)
}
function playLine(){
 clearTimeout(nextTimer);
 const when=epoch;
 S.say(state.line,ok=>{
  if(S.prefs.auto&&nextLine(state.line)!=='choice'&&view==='story'&&epoch===when){
   nextTimer=setTimeout(()=>{if(when===epoch)after(0,advance)},ok?820:Math.max(2800,lines[state.line][1].length*170))
  }
 })
}
function story(id,log=true){
 const n=id[0]==='a'?4:+id.slice(1),late=n>=15,kitchen=n===12;
 const music=n>=18?'reveal':late?'tasting':kitchen?'kitchen':n>=8?'memory':n>=4?'rival':'story';
 scene('story',late?'提督试味':kitchen?'灶前备料':'菊下楼之争',music,kitchen?'后厨':'菊下楼');
 state.line=id;if(log||!state.history.length)state.history.push(id);
 if(id==='a01'||id==='a02')state.picked=id;
 const [speaker,text]=lines[id],[name,role]=faces[speaker];
 const dish=id==='s06'||id==='a03'?'sea':late&&n<=19?'gold':null;
 const pair=dish?[speaker]:n===23?['mao']:narration(id),choosing=nextLine(id)==='choice';
 const people=pair.map((p,i)=>{
  const pos=pair.length===1?(dish?(p==='mao'?'left':'right'):'center'):(i?'right':'left');
  const mirror=pos==='left'&&p==='mao';
  return `<div class="actor ${pos} ${p} ${p===speaker?'says':'other'}">${IMG(p,faces[p][0],mirror?'mirror':'')}</div>`
 }).join('');
 const cta={s11:'去找食材',s12:'开始料理',s23:'查看成绩'}[id]||'继续';
 stage.innerHTML=`
  <div class="actors ${pair.length===1?'solo':''}">${people}</div>
  ${dish?`<button class="featured ${speaker==='mao'?'right':'left'}" data-do="inspect" data-food="${dish}">${IMG(dish,dishes[dish][0])}<b>${icon('eye')} ${dishes[dish][0]}</b></button>`:''}
  <div class="storyControls">${link('history','回顾','scroll')}${link('auto','自动','auto',`aria-pressed="${S.prefs.auto}"`)}${link('skip','跳过','jump')}</div>
  <article class="speech ${choosing?'question':''}">
   <div class="name"><h2>${name}</h2><span>${role}</span><button class="replay" aria-label="重听对白" title="重听对白" data-do="repeat">${icon('volume')}</button></div>
   <p aria-live="polite">${text}</p>
   ${id==='s07'?`<div class="choices"><button data-do="a03">再看一眼海鲜炒饭 ${icon('next')}</button><button data-do="remember">想想娘的拿手菜 ${icon('next')}</button></div>`:choosing?`<div class="choices"><button data-do="a01">${replyNote(1)}替母亲讨个说法 ${icon('next')}</button><button data-do="a02">${replyNote(2)}系上围裙，用料理应战 ${icon('next')}</button></div>`:`<button class="next" data-do="next">${cta} ${icon('next')}</button>`}
  </article>`;
 persist();playLine()
}
function replyNote(bit){
 const seen=campaign?Number(query.get('choices')):0;
 return seen?(seen&bit?'已看 · ':'未看 · '):''
}
function inspect(dish){
 const [name,who,details]=dishes[dish];
 popup(name,`<div class="recipe">${IMG(dish,name)}<strong>${who} · 第一集</strong><p>${details}</p></div>`,'dish')
}
function goSkip(){const late=+state.line.slice(1)>=15&&state.line[0]==='s';if(late)ending();else if(state.line==='s12')cook();else market()}
// 主料凑齐就收摊。先翻齐一对配料，可以在灶上多试一次火。
const trialsLeft=()=>['prawn','pea'].filter(k=>state.matches.includes(k)).length-state.trials;
const deductions=made=>({peek:state.peek?2:0,basket:Math.max(0,state.memoryMiss-2),accuracy:made-state.perfect,heat:2*state.miss});
const scoreFor=made=>Math.max(60,100-Object.values(deductions(made)).reduce((a,b)=>a+b,0));
function updateScore(made=0){
 const status=$('#place small');
 status.className='liveScore';
 status.textContent=scoreFor(made)+' 分　试火 × '+trialsLeft()
}
function market(){
 scene('market','寻找食材','market','后厨');
 if(!state.board.length)state.board=random([...Object.keys(goal),...Object.keys(goal)]);
 stage.innerHTML=`<section class="collect">
 <div class="mission"><h2>翻篮寻味</h2><p>两两配对，米饭和鸡蛋齐了就开火。</p></div>
 <div class="tray"><div class="board">${state.board.map((k,i)=>`<button class="basket" data-do="flip" data-pos="${i}" aria-keyshortcuts="${i+1}" aria-label="竹篮 ${i+1}">
 <div class="under">${IMG(k)}<span>${goal[k]}</span></div>${IMG('lid','','lid')}<kbd aria-hidden="true">${i+1}</kbd><i>${icon('check')}</i></button>`).join('')}</div></div>
 <div class="marketBar"><div class="wanted">${['rice','egg'].map(k=>`<div data-need="${k}">${IMG(k)}<span>${goal[k]} × ${k==='rice'?1:2}</span>${icon('check')}</div>`).join('')}</div>
 <button class="ghost" data-do="peek" id="peek">${icon('eye')} 看一眼 −2</button></div>
 <div id="resultHint" aria-live="polite">大虾或青豌豆配成对，每对抵一次灶台失误。</div>
 </section>`;
 updateBoard();persist()
}
function updateBoard(){
 updateScore();
 const got=state.matches,done=['egg','rice'].every(k=>got.includes(k));
 $$('.basket').forEach((b,i)=>{
  const k=state.board[i],matched=got.includes(k),up=previewing||matched||opened.includes(i);
  b.classList.toggle('up',up);b.classList.toggle('matched',matched);
  b.classList.toggle('spare',matched&&!['egg','rice'].includes(k));
  b.disabled=matched||done||locked;
  b.setAttribute('aria-label',`竹篮 ${i+1}${up?' · '+goal[k]:''}${matched?' · 已配对':''}`)
 });
 $$('[data-need]').forEach(el=>el.classList.toggle('got',got.includes(el.dataset.need)));
 $('#peek').disabled=state.peek||locked;
 if(state.peek)$('#peek').textContent='已查看';
 if(done){
  $('#peek').outerHTML=primary('toStove','去灶台');
  $('#resultHint').textContent=trialsLeft()?'主料配齐！可抵消 '+trialsLeft()+' 次灶台失误。':'食材齐了，去灶台做黄金炒饭！';S.play('collect')
 }
}
function flip(i){
 if(locked||opened.includes(i)||state.matches.includes(state.board[i]))return;
 S.play('flip');opened.push(i);
 if(opened.length<2)return updateBoard();
 const [a,b]=opened.map(x=>state.board[x]);
 if(a===b){
  const useful=a==='rice'||a==='egg';
  state.matches.push(a);opened=[];S.play(useful?'collect':'good');
  $('#resultHint').textContent=useful?'收到了'+(a==='egg'?'两枚鸡蛋！':'一碗白米饭！'):goal[a]+'配对成功！试火 +1，可抵一次灶台失误。';
  updateBoard();persist();return
 }
 locked=true;state.memoryMiss++;updateBoard();persist();
 $('#resultHint').textContent='没配上，记住位置再试。';
 after(850,()=>{
  S.play('miss');if(state.memoryMiss===1)S.say('t01');
  $('#resultHint').textContent=state.memoryMiss===1?lines.t01[1]:state.memoryMiss===2?'再翻错一对会扣 1 分。':'翻错一对 −1 分，再试一次！';
  locked=false;opened=[];updateBoard()
 })
}
function peek(){
 if(state.peek||locked)return;
 state.peek=true;locked=true;previewing=true;S.play('flip');updateBoard();persist();
 after(2000,()=>{previewing=false;locked=false;updateBoard()})
}


// 灶台中每一步有独立的操作、反馈和恢复点。
const steps=['磕蛋','搅打','下饭','颠勺','装盘'];
const cues=[
 ['磕开鸡蛋','金色区磕蛋，命中亮黄中心才算精准。'],
 ['打匀蛋液','在碗里划圈搅打，或按住「搅打」直到打匀。'],
 ['趁热下饭','把白米饭拖进锅里，或点击「倒入米饭」。'],
 ['翻炒裹金','指针进入金色区时颠勺，让米粒均匀裹上蛋液。'],
 ['粒粒裹金','米粒已经炒散，趁热装盘。']
];
const counts=[2,0,0,3,0];
const actions=['磕蛋','按住搅打','倒入米饭','颠勺','盛盘上菜'];
let target=.5,width=.26,angle=null,pointerId=null;
function cook(){
 scene('kitchen','黄金炒饭','kitchen','后厨');
 const s=state.step;pointer=0;
 const objects=[
  `<div class="eggs">${IMG('egg','鸡蛋',state.hits?'cracked':'') }${IMG('egg','鸡蛋')}</div>`,
  `${IMG('eggbowl','两枚鸡蛋','mixBowl')}<div id="mixFilm"></div><div class="sticks"></div>`,
  `${IMG('eggwok','热锅里的蛋液','pan')}<button id="bowl" data-do="pour" aria-label="将白米饭倒入锅内">${IMG('rice','白米饭')}${icon('go')}</button>`,
  IMG('wok','正在裹上蛋液的米饭','pan'),
  IMG('finalwok','粒粒金黄的炒饭','pan')
 ];
 const voiceId=['','','s13','s14',''][s];
 stage.innerHTML=`<section class="cook" data-step="${s}">
 <div class="recipeSteps">${steps.map((k,i)=>`<span class="${i<s?'past':i===s?'now':''}"><i>${i<s?icon('check'):i+1}</i><b>${k}</b></span>`).join('')}</div>
 <div class="cookMain"><div class="stepHeading"><h2>${cues[s][0]} <small id="count"></small></h2>
 <div id="precision" role="img"><span>精准</span>${'<i></i>'.repeat(5)}</div></div>
 <div class="workSpace"><div id="bench">${objects[s]}<div class="heat"></div><div class="steam" aria-hidden="true"><i></i><i></i><i></i></div><div id="burst"></div><b id="feedback" role="status"></b></div></div></div>
 <div class="cookControls">
 <p id="cookTip">${cues[s][1]}</p>
 ${counts[s]?`<div class="gauge"><div id="zone"><i></i></div><i id="needle"></i></div>`:s===1?'<div class="gauge"><div id="fill"></div></div>':''}
 ${primary('hit',actions[s],'id="hit"')}
 </div></section>`;
 if(voiceId){
  if(state.history.at(-1)!==voiceId)state.history.push(voiceId);
  coach(voiceId)
 }
 if(s===2)S.play('sizzle');
 if(s===4)S.play('collect');
 if(counts[s])setTarget();
 updateCook();updatePrecision();persist();
 let prev=performance.now();
 function tick(now){
  const dt=Math.min(.07,(now-prev)/1000);prev=now;
  if(view!=='kitchen')return;
  if(!dialog.open&&!document.hidden&&!locked){
   if(counts[s]){
    const speed=(s===0?1.02:1.17+state.hits*.12)*(1-Math.min(.33,streakMiss*.075));
    // Integrate time instead of absolute wall-clock so pausing cannot move the indicator.
    tick.time=(tick.time||0)+dt*speed;
    pointer=.5-.487*Math.cos(tick.time*2.45);
    $('#needle').style.left=100*pointer+'%'
   }
   if(s===1&&held)stir(dt*.39);
  }
  frame=requestAnimationFrame(tick)
 }
 if(s===0||s===1||s===3)frame=requestAnimationFrame(tick)
}
function updatePrecision(){
 const made=counts.slice(0,state.step).reduce((a,b)=>a+b,state.hits);
 updateScore(made);
 $('#precision').setAttribute('aria-label',`精准操作 ${state.perfect} 次，共 5 次`);
 $$('#precision i').forEach((mark,i)=>mark.classList.toggle('lit',i<state.perfect))
}
function updateCook(){
 const s=state.step;
 if(counts[s])$('#count').textContent=state.hits+' / '+counts[s];
 if(s===1){
  $('#count').textContent=Math.round(state.stir*100)+'%';
  $('#fill').style.width=100*state.stir+'%';
  $('#mixFilm').style.opacity=state.stir;
  $('.sticks').style.transform=`rotate(${state.stir*1440}deg)`;
 }
}
function setTarget(){
 const s=state.step;
 target=(s===0?[.49,.65]:[.43,.64,.35])[state.hits]??.5;
 width=(s===0?.34:.30-state.hits*.023)+Math.min(.25,streakMiss*.065);
 const zone=$('#zone');zone.style.left=(target-width/2)*100+'%';zone.style.width=width*100+'%';
}
function feedback(text,fail=false){
 const el=$('#feedback');el.textContent=text;el.className=fail?'off':'';
 const frames=reduced.matches?[{opacity:1},{opacity:1,offset:.85},{opacity:0}]:[{transform:'translateY(15px) scale(.87)',opacity:0},{offset:.2,opacity:1,transform:'translateY(0)'},{offset:.8,opacity:1},{opacity:0,transform:'translateY(-25px)'}];
 el.animate(frames,{duration:950,fill:'forwards'})
}
function toss(){
 const root=$('#burst');root.innerHTML='';
 if(reduced.matches)return;
 const box=root.getBoundingClientRect(),w=box.width;
 for(let i=0;i<44;i++){
  const el=document.createElement('i');root.append(el);
  const x=(Math.random()-.5)*w*.46,dx=(Math.random()-.5)*w*.27,vy=w*(.32+Math.random()*.35);
  el.style.width=(4+Math.random()*7)+'px';el.style.background=i%3?'#ffc349':'#ffefa9';
  const k=Array.from({length:22},(_,n)=>{
   const t=n/21;return {transform:`translate(${x+t*dx}px,${-4*vy*t*(1-t)}px) rotate(${i*15+t*360}deg)`,opacity:t>.94?0:1}
  });
  el.animate(k,{duration:515+Math.random()*180,fill:'forwards'})
 }
 $('.pan').animate([{transform:'translateY(0)'},{transform:'translate(4%,3%) rotate(5deg)',offset:.14},{transform:'translate(-3%,-8%) rotate(-9deg)',offset:.31},{transform:'translateY(1%) rotate(2deg)',offset:.88},{transform:'translateY(0)'}],{duration:670})
}
function stir(d){
 if(locked||view!=='kitchen'||state.step!==1||!d)return;
 const prev=state.stir;state.stir=Math.min(1,state.stir+d);
 if(Math.floor(state.stir*6)>Math.floor(prev*6))S.play('pour');
 updateCook();
 if(state.stir>=1){
  held=false;locked=true;S.play('good');feedback('蛋液打匀了！');after(720,nextStep)
 }
}
function nextStep(){
 state.step++;state.stir=0;state.hits=0;cook()
}
function hit(){
 if(locked||dialog.open||view!=='kitchen')return;
 const s=state.step;
 if(s===1){stir(.15);return}
 if(s===2){
  locked=true;S.stop();S.play('pour');
  const b=$('#bowl');b.classList.add('poured');
  feedback('白饭下锅！');after(800,nextStep);return
 }
 if(s===4){locked=true;S.play('win');state.step=0;story('s15');return}
 const diff=Math.abs(pointer-target);
 if(diff>width/2){
  locked=true;streakMiss++;state.combo=0;S.play('miss');
  const protectedHit=trialsLeft()>0;
  if(protectedHit)state.trials++;
  else state.miss++;
  updatePrecision();
  if(streakMiss===2)coach('t02');
  feedback(protectedHit?'试火抵消！':diff<.3?'差一点 −2':'再试一次 −2',true);
  if(!reduced.matches)$('.gauge').animate([{translate:'0'},{translate:'-6px'},{translate:'7px'},{translate:'0'}],{duration:210});
  setTarget();persist();after(300,()=>locked=false);return
 }
 locked=true;streakMiss=0;
 const perfect=diff<width*.23;
 state.combo=perfect?state.combo+1:0;
 if(perfect)state.perfect++;
 S.play(s===0?'crack':'toss');
 if(s===0)$$('.eggs img')[state.hits].classList.add('cracked');
 else toss();
 state.hits++;updateCook();updatePrecision();
 feedback(perfect?(state.combo>1?'精准连击 × '+state.combo:'恰到好处！'):s===0?'磕开了 −1':'翻匀了 −1');
 if(state.hits===counts[s])after(s===0?630:845,nextStep);
 else{persist();after(s===0?460:790,()=>{locked=false;setTarget();if(s===3)S.play('sizzle')})}
}
function coach(id){
 const line=lines[id][1],hint=$('#cookTip');
 const reset=()=>{if(hint.textContent===line)hint.textContent=cues[state.step][1]};
 hint.textContent=line;
 S.say(id,()=>after(120,reset));
 // 途中静音会取消语音结束回调，仍需恢复当前步骤的操作说明。
 after(5500,reset);
}
// 计时按落指判定，避免在高延迟触屏上把抬指时间算成玩家反应时间。
const consumed=new WeakSet();
function endStir(){
 held=false;angle=null;
 if(view==='kitchen'&&state.step===1&&!locked)persist()
}
function releaseInput(){
 if(drag)$('#bowl')?.style.removeProperty('translate');
 drag=null;pointerId=null;endStir()
}
function finishDrag(e){
 if(e.pointerId!==pointerId)return;
 pointerId=null;endStir();if(!drag)return;
 const b=$('#bowl'),pan=$('.pan'),{dx,dy}=drag;drag=null;
 if(!b||!pan)return;
 b.style.removeProperty('translate');
 if(e.type==='pointercancel'||Math.hypot(dx,dy)<10)return;
 consumed.add(b);
 const rect=pan.getBoundingClientRect();
 if(Math.hypot((e.clientX-rect.left)/rect.width-.5,(e.clientY-rect.top)/rect.height-.55)<.45)hit();
 else feedback('拖到锅中间',true)
}
stage.addEventListener('pointerdown',e=>{
 if(view!=='kitchen'||dialog.open||e.button!==0)return;
 const b=e.target.closest('button');
 if(!e.isPrimary||pointerId!==null)return;
 if(b)consumed.delete(b);
 if(counts[state.step]&&b?.id==='hit'){
  consumed.add(b);
  if(!locked)run('hit',b);
  return
 }
 if(locked)return;
 const target=b||e.target.closest('#bench');
 if(state.step===1&&target){angle=null;if(b){held=true;S.play('tap')}}
 else if(b?.id==='bowl')drag={x:e.clientX,y:e.clientY,dx:0,dy:0};
 else return;
 pointerId=e.pointerId;
 target.setPointerCapture(e.pointerId)
});
document.addEventListener('pointermove',e=>{
 if(e.pointerId!==pointerId||view!=='kitchen'||locked||dialog.open)return;
 if(drag){
  drag.dx=e.clientX-drag.x;drag.dy=e.clientY-drag.y;
  $('#bowl').style.translate=drag.dx+'px '+drag.dy+'px'
 }else if(state.step===1&&e.buttons&&!held){
  const r=$('#bench').getBoundingClientRect(),x=e.clientX-r.left-r.width*.5,y=e.clientY-r.top-r.height*.5;
  const a=Math.atan2(y,x);if(Math.hypot(x,y)>r.width*.5||Math.hypot(x,y)<8){angle=null;return}
  if(angle!==null){const d=Math.abs(a-angle);stir(Math.min(d,Math.PI*2-d)/(Math.PI*5))}
  angle=a
 }
});
['pointerup','pointercancel'].forEach(t=>document.addEventListener(t,finishDrag));
window.addEventListener('blur',releaseInput);
document.addEventListener('visibilitychange',()=>{if(document.hidden)releaseInput()});
function ending(){
 scene('ending','第一集完','ending');
 const score=scoreFor(5);
 record=Math.max(record,score);state.completed=true;persist();S.play('win');
 if(campaign)window.parent.postMessage({source:'chuka-first',type:'finish',score,choice:state.picked,peek:state.peek,
  deductions:deductions(5)},'*');
 stage.innerHTML=`<section class="results">
 <button class="resultPic" data-do="inspect" data-food="gold" aria-label="查看黄金炒饭">${IMG('gold','黄金炒饭')}<i>金</i></button>
 <div class="resultText">
 <div class="chapter">${ornament} 第一集 · 完 ${ornament}</div>
 <h2>黄金炒饭</h2>
 <p>“米粒分明，松软又有弹性。”　—— 李提督</p>
 <div class="grade"><strong>${score}</strong><span>分</span><b>${score>=90?'出神入化':score>=80?'火候上佳':'初试身手'}</b></div>
 <div class="report">精准 ${state.perfect} / 5　·　试火 ${state.trials} 次　·　最佳 ${record} 分</div>
 <div class="teaser"><span>下集预告</span>厨艺对决！传说中的麻婆豆腐</div>
 <div class="finishActions">${primary('again','再炒一盘') }${link('home',campaign?'返回选集':'回到首页','home')}</div>
 </div></section>`
}


// 点击试听才会连接 Apple Music。本机文件始终留在当前浏览器。
const originals=[
 {what:'片头曲 · 第 1–18 集',name:'空',artist:'大黒摩季',link:'https://music.apple.com/us/song/1490814573',embed:'https://embed.music.apple.com/us/album/greatest-hits-1991-2016-all-singles/1490814299?i=1490814573'},
 {what:'片头曲 · 第 19–36 集',name:'息もできない',artist:'ZARD',link:'https://music.apple.com/us/song/1792823204',embed:'https://embed.music.apple.com/us/album/zard-best-request-35th-anniversary/1792822919?i=1792823204'}
];
function popup(heading,html,mode){
 modal=mode;$('#dialogTitle').textContent=heading;$('#pane').innerHTML=html;
 $('#pane').scrollTop=0;releaseInput();
 if(!dialog.open){S.pause(true);dialog.showModal()}
}
function close(){
 if(!dialog.open)return;
 dialog.close();modal='';S.pause(false);
}
function setting(){
 const playing=escape(S.label);
 popup('音乐与配音',`<section class="options">
 <div class="channels">${row('voice','角色配音') }${row('music','背景音乐') }${row('effects','操作音效')}</div>
 <h3>${S.local?'自选配乐':'动画原声 · 本地播放'}</h3>
 <div class="current"><span>${S.cue}　/　${playing}</span>${S.local?link('resetMusic','恢复默认','retry'):''}</div>
 <label class="bgmLevel">配乐音量<input type="range" min="0" max="100" step="1" value="${S.prefs.level}" id="bgmLevel"><output for="bgmLevel">${S.prefs.level}%</output></label>
 <small>已内置 6 首动画配乐，随剧情和小游戏切换。对白期间自动降低音量。</small>
 <div class="audioFiles"><label>${icon('music')} 选择本地原声<input id="musicFile" type="file" accept="audio/*,.ogg,.flac,.m4a" multiple></label>
 <span>可另选本机曲目。按曲名或原声碟曲号匹配场景，本次游玩有效。</span></div>
 ${S.tracks.length?`<div class="playlist">${S.tracks.map((tr,i)=>`<button data-do="track" data-index="${i}" aria-pressed="${S.local&&S.index===i}">${icon(S.local&&S.index===i?'volume':'play')}${escape(tr.title)}</button>`).join('')}</div>`:''}
 <details class="extras"><summary>片头曲原唱 · 在线试听</summary>
 ${originals.map((t,i)=>`<div class="song"><div><a href="${t.link}" target="_blank" rel="noreferrer">${t.name} ↗</a>　${t.artist}<small>${t.what}</small></div><button class="ghost" data-do="listen" data-index="${i}">${icon('play')} 试听</button></div>`).join('')}
 <small>Apple Music 播放器需联网，点播放开始试听。试听时暂停游戏配乐。</small></details>
 </section>`,'sound')
}
function history(){
 popup('对白回顾',`<section class="log">${state.history.map(k=>`<button data-do="logVoice" data-value="${k}"><b>${faces[lines[k][0]][0]}</b><span>${lines[k][1]}</span>${icon('volume')}</button>`).join('')||'还没有对白'}</section>`,'history');
 $('#pane').scrollTop=$('#pane').scrollHeight
}
function pause(){
 popup('暂歇片刻',`<div class="vertical">${primary('close','继续游戏') }${link('help','玩法说明','scroll') }${link('sound','音乐与配音','music') }${link('retry','重玩本段','retry') }${link('home',campaign?'返回选集':'返回首页','home')}</div>`,'pause')
}
function confirmAction(title,text,act,label){
 popup(title,`<div class="confirm"><p>${text}</p><div>${primary(act,label)}<button class="ghost" data-do="close">取消</button></div></div>`,'confirm')
}
function help(){
 popup('玩法说明',`<ol class="how">
 <li><b>赴约菊下楼</b><p>扮演小当家，回应绍安的挑战。点击对白或按空格继续，也可以开启自动播放。</p></li>
 <li><b>翻篮找食材</b><p>点篮子或按数字 1–8 翻出相同食材，配齐米饭和鸡蛋后结束。先配对大虾或青豌豆，每对可抵一次灶台失误。「看一眼」扣 2 分，翻错超过两对后每对扣 1 分。</p></li>
 <li><b>把握火候</b><p>金色区内磕蛋两次，划圈打匀，拖碗下饭，再颠勺三次。金色区外扣 2 分，优先消耗试火次数。命中亮黄中心点亮一颗星，落在两侧橙色区可过关，扣 1 分。</p></li>
 </ol><div class="helpNote">${icon('key')} 空格键操作　·　Esc 暂停　·　进度自动保存</div>${primary('close','知道了')}`,'help')
}
function retry(){
 close();
 if(view==='market'){state.board=[];state.matches=[];state.memoryMiss=0;state.peek=false;state.trials=0;market()}
 else if(view==='kitchen'||view==='ending'){
  Object.assign(state,{miss:0,perfect:0,hits:0,step:0,stir:0,trials:0,combo:0,completed:false});
  state.history=state.history.filter(id=>id[0]!=='s'||+id.slice(1)<=12);cook()
 }else if(state.line[0]==='s'&&+state.line.slice(1)>=15){
  state.history=state.history.filter(id=>id[0]!=='s'||+id.slice(1)<15);story('s15')
 }else if(state.line==='s12')story('s12',false);
 else start(false)
}
function flipMaster(){
 const was=S.prefs.master;
 S.set('master',!was);updateHud();
 if(was&&view==='story'&&S.prefs.auto)playLine();
 if(!was&&view==='story')playLine()
}
function run(a,b){
 S.begin();
 if(!['hit','flip','next','closePreview','start','resume','repeat','mute','toggle','toStove','logVoice','pour'].includes(a))S.play('tap');
 switch(a){
  case 'mute':return flipMaster();
  case 'screen':return (document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>tip('当前窗口不支持全屏'));
  case 'start':close();return start(false);
  case 'resume':return start(true);
  case 'restart':return confirmAction('重新开始','将从第一句对白开始，替换本集进度。','start','重新开始');
  case 'home':close();return title();
  case 'close':return close();
  case 'pause':return pause();
  case 'retry':return confirmAction('重玩本段','将从当前剧情或小游戏的开头重新开始。','again','重新开始');
  case 'again':return retry();
  case 'help':return help();
  case 'history':return history();
  case 'inspect':return inspect(b.dataset.food);
  case 'sound':return setting();
  case 'toggle':{
   const k=b.dataset.key;
   S.set(k,!S.prefs[k]);updateHud();
   b.setAttribute('aria-checked',S.prefs[k]);
   if(k==='effects'&&S.prefs.effects)S.play('good');
   if(k==='voice'&&view==='story')game.dataset.resumeLine='yes';return
  }
  case 'listen':close();S.preview(originals[+b.dataset.index]);return;
  case 'closePreview':S.closePreview();S.begin();updateHud();return;
  case 'resetMusic':S.resetMusic();updateHud();return setting();
  case 'track':S.set('music',true);S.select(+b.dataset.index);updateHud();return setting();
  case 'auto':
   S.set('auto',!S.prefs.auto);b.setAttribute('aria-pressed',S.prefs.auto);
   if(S.prefs.auto&&!S.speaking)playLine();if(!S.prefs.auto)clearTimeout(nextTimer);return;
  case 'repeat':
   S.set('voice',true);updateHud();return playLine();
  case 'logVoice':
   S.set('voice',true);updateHud();game.dataset.resumeLine='yes';S.pause(false);S.say(b.dataset.value);return;
  case 'skip':return confirmAction('跳过这段对白？','可以在剧情菜单里回顾已听过的对白。','skipNow','跳过对白');
  case 'skipNow':close();return goSkip();
  case 'next':S.play('tap');return advance();
  case 'a01':case 'a02':case 'a03':return story(a);
  case 'remember':return story('s08');
  case 'flip':return flip(+b.dataset.pos);
  case 'peek':return peek();
  case 'toStove':return story('s12');
  case 'hit':case 'pour':return hit();
 }
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-do]');
 if(e.detail&&b&&consumed.has(b))return;
 if(b&&!b.disabled)return run(b.dataset.do,b);
 if(dialog.open){
  if(e.target===dialog)close();
  return
 }
 if(view==='story'&&e.target.closest('#stage'))advance()
});
dialog.addEventListener('cancel',e=>{e.preventDefault();close()});
dialog.addEventListener('close',()=>{
 if(game.dataset.resumeLine){
  delete game.dataset.resumeLine;S.stop();if(view==='story')playLine()
 }
});
dialog.oninput=e=>{
 if(e.target.id==='bgmLevel'){
  S.volume(e.target.valueAsNumber);
  $('.bgmLevel output').textContent=S.prefs.level+'%'
 }
};
dialog.onchange=e=>{
 if(e.target.id==='musicFile'&&e.target.files.length){
  if(S.add(e.target.files)){updateHud();setting()}else tip('请选择浏览器能播放的音频')
 }
};
window.addEventListener('musicerror',e=>{if(modal==='sound')setting();tip(e.detail.custom?'导入音频无法播放，已恢复内置配乐':'此曲无法读取，暂用备用配乐')});
document.addEventListener('keydown',e=>{
 if(dialog.open||e.altKey||e.ctrlKey||e.metaKey)return;
 if(e.key==='Escape'){if(!$('#player').hidden)run('closePreview');else if(view!=='title')pause();return}
 if(view==='market'&&/^[1-8]$/.test(e.key)){
  e.preventDefault();
  if(!e.repeat)$('#stage [data-pos="'+(Number(e.key)-1)+'"]')?.click();
  return
 }
 if(e.code!=='Space'&&e.key!=='Enter')return;
 if(e.target.closest('button')&&e.key==='Enter'&&e.target.id!=='hit')return;
 if(view==='market'&&e.target.closest('button'))return;
 if(e.target.closest('input,select'))return;
 e.preventDefault();if(e.repeat)return;
 if(view==='title')run(save&&!save.completed?'resume':'start');
 else if(view==='story')advance();
 else if(view==='kitchen'){if(state.step===1)held=true;hit()}
});
document.addEventListener('keyup',e=>{if((e.code==='Space'||e.key==='Enter')&&pointerId===null&&held)endStir()});
const preload=names=>names.forEach(k=>{const im=new Image();im.src=src(k)});
if(campaign){
 const mode=query.get('mode');
 start(mode==='resume'&&!save?.completed,mode==='quick')
}else title();
window.addEventListener('load',()=>{
 preload(['hall','ling','mao','li','shao','sea']);
 setTimeout(()=>preload(['kitchen','lid','egg','rice','prawn','pea']),1600);
 setTimeout(()=>preload(['eggbowl','eggwok','wok','finalwok','gold']),3400)
});
})();

