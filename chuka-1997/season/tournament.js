// The arena borrows episode cooking boards, art and audio, but owns its timers
// and score sheet. Leaving the page disposes all running animation callbacks.
'use strict';
window.Tournament=function({show,dialog,btn,ic,controls,round,portrait,playBoard,home}){
const C=Contest,J=Journey,A=Orchestra,{rivals,gear,modes}=C;
const state=()=>J.player.contest;
const $=s=>document.querySelector(s);
const save=()=>J.save();
const today=()=>{
 const d=new Date();
 return [d.getFullYear(),d.getMonth()+1,d.getDate()].map(x=>String(x).padStart(2,'0')).join('-')
};
const op=(key,text,cls='')=>btn('cup:'+key,text,cls);
const go=(key,text)=>op(key,text+ic('arrow'),'main cup-go');
const act=(key,text,cls,selected,disabled=false)=>`<button class="btn ${cls}" data-op="cup:${key}" aria-pressed="${selected}" ${disabled?'disabled':''}>${text}</button>`;
const img=(id,cls='')=>`<img draggable="false" class="${cls}" src="${Book.assets[id].src}" alt="">`;
const ep=c=>Book.episodes[c.n-1],title=c=>Book.recipes[ep(c).dish].name;
const food=c=>img(ep(c).dish,'cup-dish');
const num=i=>'一二三'[i];
const local=m=>m.mode==='duo';
const name=(m,s)=>local(m)?['红方','蓝方'][s]:s?m.mode==='letter'?'好友':rivals[m.rival].name:'小当家';
const who=(m,s)=>local(m)?['小当家','阿飞'][s]:s?rivals[m.rival].name:'小当家';
const avatar=(m,s)=>portrait(Book.cast[who(m,s)],'cup-face');
const pickSeed=()=>Math.floor(Math.random()*4294967296);
const clockText=ms=>Math.ceil(ms/100)/10+' 秒';
let m,mode='solo',rival=0,stage='',tool=0,timer=null;
const course=()=>C.schedule(m)[C.roundIndex(m)];
const todayMatch=()=>C.create('daily',0,0,today());
const banner=(back='home')=>`<header class="cup-bar"><div>${round(back,back==='home'?'home':'back',back==='home'?'主画面':'返回赛场')}<b>${stage==='lobby'?'中华小当家':modes[m.mode]}</b></div><div>${op('scores',ic('medal')+'战绩','text')}${op('rules',ic('book')+'赛制','text')}${controls()}</div></header>`;
function screen(id,content,music='vow',background='films/03.jpg'){
 stage=id;
 const nav=id==='heat'?fightHead():banner(id==='lobby'?'home':'cup:lobby');
 show('arena',background,`<div class="arena cup-${id}">${nav}<section class="cup-center">${content}</section></div>`,music);
 document.title='斗味大会 · 中华小当家'
}
function rules(){
 dialog('斗味大会 · 赛制',`<section class="cup-rules">
  <h3>三局定胜负</h3><p>每局高分赢一胜，平分各不得胜。三局后先比胜局，再比总分，仍相同就平局。名厨的分数赛前公布。</p>
  <h3>每局最高 130 分</h3><p>料理从 100 分起，操作失误、超步和新提示都会扣分。限时内完成加 8 分，超时每秒少 1 分，扣完为止。每人有三件厨具，每件整场只能用一次。</p>
  <p>收火可以直接取 6 分，或跟着光标点三次。命中金心加 4 分，橙区加 2 分。收火时停表，空格也能操作。</p>
  <h3>每日与双人</h3><p>每日一战按本机日期出题，三个存档各取最高分。同机双方交替先手、同题同序，第二位完成后才揭分。比赛不改变剧情存档。</p>
  <h3>好友战书</h3><p>单人完赛后可以复制战书码。朋友在「好友战书」输入这串码，即可用同样的题目逐局对战。战书只含赛程和分数，适合离线友谊赛。</p>
  ${btn('close','知道了','main wide')}</section>`)
}
function ranking(){
 return J.state.players.map((p,i)=>({i,score:p.contest.daily?.date===today()?p.contest.daily.score:null})).sort((a,b)=>(b.score??-1)-(a.score??-1))
}
function scores(){
 const s=state();
 const row=(a,b,cls='')=>`<div class="spread ${cls}"><span>${a}</span><b>${b}</b></div>`;
 dialog('我的战绩',`<section class="cup-record"><h3>名厨擂台</h3>${rivals.map((r,i)=>row(r.name,s.wins[i]+' 胜　最高 '+(s.best[i]||'—'))).join('')}
 <h3>今日同题榜 · 本机</h3>${ranking().map(x=>row('存档 '+(x.i+1)+(x.i===J.state.slot?' · 我':''),x.score??'未参赛')).join('')}
 <h3>最近比赛 · 共 ${s.played} 场</h3>${s.records.map((x,i)=>row(x.date.slice(5).replace('-','/')+'　'+(local(x)?'同机':x.mode==='daily'?'每日':name(x,1))+'　'+(!x.outcome?'平局':local(x)?x.outcome>0?'红胜':'蓝胜':x.outcome>0?'胜':'负')+(x.code?op('code'+i,'战书','cup-entry text'):''),x.sum.join(' ∶ '),x.outcome>0?'cup-gold':'')).join('')||'<p>打完三局，在这里回顾战绩。</p>'}</section>`)
}
function share(code){
 dialog('向好友下战书',`<p>把这串码交给朋友。打开同版本「斗味大会 → 好友战书」，就能逐局挑战你的分数。</p>
 <input class="cup-code" aria-label="战书码" readonly>
 <p class="muted" role="status">只包含赛程和三局分数，可离线使用。</p>${op('copy','复制战书码','main wide')}`);
 $('.cup-code').value=code
}
async function copy(){
 const input=$('.cup-code'),note=$('#modal [role=status]');
 input.select();input.setSelectionRange(0,input.value.length);
 try{await navigator.clipboard.writeText(input.value);note.textContent='已复制，可以交给朋友了。'}
 catch{note.textContent=document.execCommand?.('copy')?'已复制，可以交给朋友了。':'已选中战书码，请长按或按 Ctrl+C 复制。'}
}
function challenge(){
 const input=$('#cup-code-in'),match=C.decode(input.value,today());
 if(match)return start(match);
 input.focus();input.setAttribute('aria-invalid','true');
 const hint=$('.cup-letter p');hint.className='cup-invalid';hint.textContent='战书码有误，请核对开头的 DW1 和末尾两位校验码。'
}
function lineup(match,focus=-1){
 return `<div class="cup-lineup">${C.schedule(match).map((c,i)=>`<div class="${focus===i?'active':''}">
 ${food(c)}<div><small>第${num(i)}局 · ${c.limit} 秒</small><b>${title(c)}</b>${c.target?`<span>对手 ${c.target} 分</span>`:''}</div></div>`).join('')}</div>`
}
function lobby(){
 const s=state(),resume=s.active;
 if(resume){mode=resume.mode;rival=resume.rival}
 const card=(r,i)=>act('rival'+i,`${portrait(Book.cast[r.name])}<span class="cup-tier">${r.rank}</span>
   <span class="cup-rival-name">${r.name}<small>${r.style}</small></span>${s.wins[i]?'<i class="cup-cleared">胜</i>':''}`,'cup-rival',rival===i);
 const tabs=Object.entries(modes).map(([k,label])=>act(k,label,'cup-mode',mode===k)).join('');
 let info,action,body;
 if(mode==='solo'){
  info=`<b>${rivals[rival].name}</b>　「${rivals[rival].cue}」`;
  action='迎战'+rivals[rival].name;
  body=`<div class="cup-roster">${rivals.map(card).join('')}</div>`
 }else if(mode==='daily'){
  const t=todayMatch(),best=ranking().find(x=>x.i===J.state.slot).score;
  body=`<h2>${today().slice(5).replace('-',' 月 ')} 日 · 迎战${rivals[t.rival].name}</h2>`+lineup(t);
  info='每日零点换题　·　'+(best==null?'今日尚未参赛':'今日最佳 '+best+' 分');
  action='挑战今日菜题'
 }else if(mode==='letter'){
  body=`<section class="cup-letter panel"><h2>接下战书</h2>
   <p role="status">输入朋友的战书码，挑战同样的三道菜。</p>
   <input id="cup-code-in" aria-label="好友战书码" placeholder="DW1-XXXXXXXX-XXXXXX-XX" maxlength="40" autocomplete="off" autocapitalize="characters" spellcheck="false"></section>`;
  info='单人完赛后可在战绩里复制自己的战书码。';
  action='应战'
 }else{
  body=`<div class="cup-pair">${avatar({mode},0)}<span>对决</span>${avatar({mode},1)}</div>`;
  info='一台设备轮流操作，同题比拼，红方先手。';
  action='开始双人赛'
 }
 if(resume){
  info=`${modes[resume.mode]}　·　第${num(C.roundIndex(resume))}局${local(resume)?'　'+name(resume,C.side(resume))+'上场':'　对阵'+name(resume,1)}`;
  body=lineup(resume,C.roundIndex(resume));
  action='继续比赛'
 }
 screen('lobby',`<section class="cup-hall"><h1 class="cup-title">斗味大会</h1>
 <p class="cup-motto">三局定胜负　◆　每件厨具限用一次</p>
 ${resume?'':`<nav class="cup-tabs">${tabs}</nav>`}
 <div class="cup-showcase">${body}</div><div class="cup-quote">${info}</div>
 <div class="cup-actions">${resume?op('retire','放弃本场','text'):''}${go(resume?'resume':'start',action)}</div></section>`);
 $('#cup-code-in')?.addEventListener('keydown',ev=>{
  if(ev.key==='Enter'&&!ev.isComposing){ev.preventDefault();challenge()}
 })
}
function start(match){
 m=match;state().active=m;save();prepare()
}
function prepare(){
 if(m.fire)return heat();
 const i=C.roundIndex(m),s=C.side(m),c=course();
 tool=m.cooking?.tool??[0,1,2].find(x=>!C.spent(m,x));
 const gearChoices=gear.map((g,k)=>{
  const used=C.spent(m,k);
  const locked=m.cooking&&tool!==k;
  return act('gear'+k,img(g.id)+'<span><b>'+g.name+'</b><small>'+(used?'本场已用':locked?'本局已锁定':g.desc)+'</small></span>'+ic('check'),'cup-gear',tool===k,used||locked)
 }).join('');
 const future=C.schedule(m).map((item,k)=>`<div class="${k===i?'active':''}"><span>${num(k)}</span>${title(item)} <small>${k<i?'已赛':item.target!=null?item.target+' 分':item.limit+' 秒'}</small></div>`).join('');
 const turn=local(m)?name(m,s)+'掌勺':name(m,1)+'　'+c.target+' 分';
 screen('prep',`<section class="cup-strategy">
 <div class="cup-route">${future}</div>
 <div class="cup-brief">
  <section class="cup-subject"><div class="cup-round">第${num(i)}局　／　${turn}</div>
   ${food(c)}<div><h1>${title(c)}</h1><p>${ep(c).rule}</p></div></section>
  <section class="cup-tactics panel">
   <div class="spread"><h2>选用厨具</h2><small>每件限用一次</small></div>
   <div class="cup-gears">${gearChoices}</div>
   <div class="cup-limit" aria-live="polite"></div>
   ${go('cook',m.cooking?'重新摆盘，继续计时':local(m)?name(m,s)+'开灶':'开灶挑战')}
  </section></div></section>`,'vow','../ep01/art/kitchen.png');
 choose(tool)
}
function choose(k){
 if(C.spent(m,k)||m.cooking&&m.cooking.tool!==k)return;
 tool=k;
 document.querySelectorAll('.cup-gear').forEach((b,i)=>b.setAttribute('aria-pressed',i===k));
 if(m.cooking){
  $('.cup-limit').textContent='已用 '+clockText(m.cooking.ms)+'　·　料理剩余 '+m.cooking.base+' 分';
  return
 }
 const c=course(),best=C.points(c,{tool,ms:0,base:100,hits:[4,4,4]});
 const note=c.target>best.total?'无法反超':c.target===best.total?'最多追平':'';
 $('.cup-limit').innerHTML=ic('time')+`${best.limit} 秒内 +8 分　·　最高 ${best.total} 分`+(note?'<b>'+note+'</b>':'')
}
function fightHead(){
 const i=C.roundIndex(m),who=local(m)?name(m,C.side(m))+'上场':'对手 '+course().target+' 分';
 return `<header class="head story-header"><div class="row">${round('cup:pause','pause','暂停比赛')}<div class="story-id"><small>${modes[m.mode]} · 第${num(i)}局</small><strong>${who}</strong></div></div><div class="row">${stage==='heat'?'':btn('pocket','手记','pocket-notes')}${controls()}</div></header>`
}
// Clock time is accumulated only while the board is visible and no dialog is open.
function elapsed(){
 return timer?timer.value+(timer.since===null?0:performance.now()-timer.since):0
}
function pause(flag){
 if(!timer||flag===(timer.since===null))return;
 if(flag){
  timer.value=elapsed();timer.since=null;cancelAnimationFrame(timer.frame);
  if(stage==='cook'&&m?.cooking)recordTime()
 }else{
  timer.since=performance.now();timer.frame=requestAnimationFrame(tick)
 }
}
function tick(){
 if(!timer||timer.since===null)return;
 timer.draw(elapsed());timer.frame=requestAnimationFrame(tick)
}
function resetClock(){if(timer)cancelAnimationFrame(timer.frame);timer=null}
function begin(draw,value=0){
 resetClock();timer={value,since:null,frame:0,draw};
 draw(value);pause(document.hidden||$('#modal').open)
}
function recordTime(){
 if(timer)m.cooking.ms=Math.min(86400000,Math.round(elapsed()));
 save()
}
function cook(){
 const c=course(),limit=c.limit*(tool===1?2:1);
 stage='cook';
 m.cooking??={tool,base:100,hints:[],ms:0};
 save();
 playBoard(ep(c),{
  carry:m.cooking,deduct(base){m.cooking.base=base;recordTime()},
  header:fightHead(),tip:gear[tool].name+' · '+gear[tool].desc,
  tool:'<span class="cup-equipped">'+gear[tool].name+'</span>',
  timer:'<span class="cup-time">'+ic('time')+'<b></b></span>',
  random:C.random(c.seed),heat,
  finish(base){
   m.fire={tool,base,ms:Math.min(86400000,Math.round(elapsed())),hits:[]};
   m.cooking=null;resetClock();save()
  }
 });
 document.title='第'+num(C.roundIndex(m))+'局 · '+title(c)+' · 斗味大会';
 const clock=$('.cup-time b');let seconds,lastScore;
 const prediction=document.createElement('span');
 prediction.className='cup-predict';
 $('.cup-board .play-menu').firstElementChild.after(prediction);
 begin(ms=>{
  const t=(Math.round(ms)-limit*1000)/1000;
  const remaining=t>0?-Math.ceil(t):Math.ceil(-t);
  const base=m.cooking.base;
  if(remaining===seconds&&base===lastScore)return;
  seconds=remaining;
  lastScore=base;
  const pts=C.points(c,{tool,ms:Math.round(ms),base,hits:[]});
  prediction.textContent='速度 +'+pts.speed+'　厨具 +'+pts.extra+'　收火前 '+pts.total+' 分';
  clock.textContent=t<=0?remaining+' 秒':'+'+Math.max(0,8+remaining)+' 分';
  clock.parentNode.classList.toggle('urgent',remaining<=5)
 },m.cooking.ms)
}
const centers=[.48,.68,.34];
function sparks(){
 const hits=m.fire.hits,center=centers[hits.length];
 const c=course(),pts=C.points(c,m.fire),gap=c.target-pts.total,max=(3-hits.length)*4;
 $('.cup-hot .cup-round').textContent=local(m)?name(m,C.side(m))+' · 当前 '+pts.total+' 分':
  gap<0?'已领先 '+(-gap)+' 分':gap>max?'本局最高 '+(pts.total+max)+' 分':gap===max?'再得 '+gap+' 分追平':'再得 '+(Math.floor(gap/2)*2+2)+' 分可胜';
 $('.cup-gauge').style.setProperty('--mark',center*100+'%');
 $('.cup-hits').innerHTML=centers.map((_,i)=>`<span class="${i<hits.length?'done':i===hits.length?'now':''}">${i<hits.length?'+'+hits[i]:'第'+num(i)+'火'}</span>`).join('');
 const pin=$('.cup-needle'),period=[1450,1250,1100][hits.length];
 begin(ms=>{
  const x=1-Math.abs(ms% (2*period)/period-1);
  pin.style.left=x*100+'%'
 })
}
function heat(){
 const c=course(),t=m.fire;
 tool=t.tool;
 const pts=C.points(c,t);
 screen('heat',`<section class="cup-hot">
 <div class="cup-serve">${food(c)}<div><h1>${title(c)}</h1>
 <p>料理 ${t.base}　·　速度 +${pts.speed}　·　厨具 +${pts.extra}</p>
 <div class="cup-round" aria-live="polite"></div></div></div>
 <div class="panel cup-furnace"><h2>最后三道火</h2>
 <p>指针进入金心时点收火　·　金心 +4，橙区 +2</p>
 <div class="cup-gauge"><div class="cup-zone"></div><i class="cup-needle"></i></div>
 <div class="cup-hits" role="status"></div>
 <div class="cup-actions">${op('steady','稳火 +6','gold')}${op('strike','收火 <small>空格</small>','main cup-go')}</div></div>
 </section>`,'danger','../ep01/art/kitchen.png');
 if(t.hits.length)$('[data-op="cup:steady"]').disabled=true;
 sparks()
}
function strike(steady){
 if(!timer||timer.since===null||!m.fire)return;
 const t=m.fire;
 if(steady){
  if(t.hits.length)return;
  t.hits=[2,2,2]
 }else{
  // Judge what was painted, even on lower refresh-rate displays.
  const distance=Math.abs(parseFloat($('.cup-needle').style.left)/100-centers[t.hits.length]);
  const bonus=distance<=.078?4:distance<=.18?2:0;
  t.hits.push(bonus);A.sound(bonus===4?'ring':bonus?'sizzle':'miss');
  $('[data-op="cup:steady"]').disabled=true;
  if(StoryStage.moving())$('.cup-dish').animate([{transform:'translateY(0)'},{transform:'translateY(-9px)'},{transform:'translateY(0)'}],{duration:300})
 }
 if(t.hits.length<3){save();sparks();return}
 complete(t)
}
function complete(t){
 resetClock();m.fire=null;m.cooking=null;m.turns.push(t);
 const i=C.roundIndex(m);
 if(i===3)C.settle(state());
 save();
 if(local(m)&&m.turns.length%2){
  const s=C.side(m);
  screen('pass',`<section class="cup-passover">${avatar(m,s)}<h1>请交给${name(m,s)}</h1>
   <p>第${num(i)}局 · 同一道菜，双方完成后揭分</p>${go('next','我已准备好')}</section>`);return
 }
 reveal(i===3)
}
function critique({a,winner}){
 if(!a.base)return '下回试试手记里的线索。';
 if(a.tool===0&&a.base!==100)return '满分才能发挥永灵刀的威力。';
 if(a.tool===1&&!a.extra)return '转龙壶的加分要在双倍时限内拿下。';
 if(a.base<90&&a.tool!==2)return '魔圣铜器能挽回最多 12 分。';
 if(a.fire<6)return '手感不稳时，稳火能保住 6 分。';
 if(a.speed<8)return '下次快一点，能多拿 '+(8-a.speed)+' 分。';
 if(a.fire===12)return '三次正中金心，火候分毫不差。';
 if(a.tool===2&&a.extra)return '铜器挽回了 '+a.extra+' 分，选得好。';
 return winner>0?'这盘菜赢在了细节。':'三次收火全中金心，还能多拿 '+(12-a.fire)+' 分。'
}
function breakdown(t,last){
 if(t.base==null)return '<p>'+(m.mode==='letter'?'好友成绩':'本局擂台分')+'</p><p class="cup-critique">'+critique(last)+'</p>';
 if(!t.base)return '<p>本局弃权</p>';
 const parts=[['料理',t.base],['速度 · '+clockText(t.ms),'+'+t.speed],[gear[t.tool].name,'+'+t.extra],['收火 · '+t.hits.join(' / '),'+'+t.fire]];
 return `<dl>${parts.map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+v+'</dd></div>').join('')}</dl>`
}
function reveal(final){
 const {rows,wins,sum,outcome}=C.tally(m),last=rows.at(-1);
 const verdict=final?outcome:last.winner;
 const result=verdict===0?'平局':local(m)?name(m,verdict>0?0:1)+'胜':verdict>0?'胜出':'惜败';
 const line=final&&outcome>0&&m.mode==='solo'&&state().wins[m.rival]===1?'　·　首胜':'';
 const cards=[last.a,last.b].map((t,s)=>`<article class="cup-scorecard ${last.winner===(s?-1:1)?'ahead':''}">
  <div>${avatar(m,s)}<div><b>${name(m,s)}</b><strong>${t.total}</strong></div></div>${breakdown(t,last)}</article>`).join('');
 const table=rows.map(({course,a,b,winner})=>`<div class="cup-line">
  <b class="${winner>0?'cup-gold':''}">${a.total}</b><span>${title(course)}</span><b class="${winner<0?'cup-gold':''}">${b.total}</b></div>`).join('');
 screen('result',`<section class="cup-winner">
 <div class="cup-round">第${num(rows.length-1)}局 · ${title(last.course)}${line}</div>
 <h1>${final?'全场':'本局'}${result}</h1>
 <div class="cup-podium">${cards}${food(last.course)}</div>
 <div class="cup-table">${table}
 <div class="cup-line cup-sum"><b>${sum[0]}</b><span>总分　·　胜局 ${wins[0]} ∶ ${wins[1]}</span><b>${sum[1]}</b></div></div>
 <div class="cup-actions">${op('lobby','返回赛场','gold')}${final?go('again','同题再战'):go('next','下一局')}</div>
 ${final&&!local(m)?op('code0',ic('trophy')+'生成好友战书','cup-share text'):''}</section>`,verdict<0&&!local(m)?'memory':'hope');
 A.sound(verdict>0||local(m)&&verdict?'win':'china')
}
function pauseMatch(){
 if(stage==='cook'&&m.fire)return;
 const t=m.fire;
 dialog('比赛暂停',`<p>第${num(C.roundIndex(m))}局　·　${title(course())}</p><p>${gear[tool].name}　${gear[tool].desc}</p>
 <p class="muted">${t?'收火进度已保存。':'计时已暂停。离开后本局从头操作，保留已用时间、厨具和扣分。'}</p>
 <div class="stack">${btn('close','继续比赛','main')}${op('concede','本局弃权')}${op('lobby','返回赛场')}</div>`)
}
function run(k){
 if(!['strike','steady'].includes(k))A.sound('tap');
 if(k.startsWith('code'))return share(state().records[+k.slice(4)].code);
 if(k.startsWith('rival')){
  rival=+k.at(-1);
  document.querySelectorAll('.cup-rival').forEach((el,i)=>el.setAttribute('aria-pressed',i===rival));
  $('.cup-quote').innerHTML='<b>'+rivals[rival].name+'</b>　「'+rivals[rival].cue+'」';
  $('.cup-hall .cup-go').innerHTML='迎战'+rivals[rival].name+ic('arrow');
  return
 }
 if(k.startsWith('gear'))return choose(+k.at(-1));
 switch(k){
 case 'lobby':return lobby();
 case 'rules':return rules();
 case 'scores':return scores();
 case 'solo':case 'daily':case 'duo':case 'letter':mode=k;lobby();$('[data-op="cup:'+k+'"]').focus({preventScroll:true});return;
 case 'copy':return copy();
 case 'start':return mode==='letter'?challenge():start(C.create(mode,rival,pickSeed(),today()));
 case 'resume':m=state().active;return prepare();
 case 'again':return start({...m,turns:[],fire:null});
 case 'pause':return pauseMatch();
 case 'next':return prepare();
 case 'cook':return cook();
 case 'steady':case 'strike':return strike(k==='steady');
 case 'concede':return dialog('本局弃权？',`<p>本局计 0 分，所选厨具也会用掉。</p><div class="cup-actions">${btn('close','继续比赛')}${op('zero','确认弃权','main')}</div>`);
 case 'zero':return complete({tool,base:0,ms:0,hits:[0,0,0]});
 case 'retire':return dialog('放弃本场比赛？',`<p>本场已完成的局数会清空。此前战绩和剧情进度保留。</p><div class="cup-actions">${btn('close','取消')}${op('clear','放弃本场','main')}</div>`);
 case 'clear':state().active=null;save();return lobby()
 }
}
function key(ev){
 if(ev.key==='Escape'){
  if(['heat','cook'].includes(stage))pauseMatch();
  else if(stage==='lobby')home();
  else lobby();
  return true
 }
 if(stage==='heat'&&ev.key===' '&&(!ev.target.closest('button')||ev.target.closest('[data-op="cup:strike"]'))){strike(false);return true}
 if(stage==='prep'&&/^[123]$/.test(ev.key)){choose(+ev.key-1);return true}
 return false
}
return {run,key,pause,resetClock}
};
