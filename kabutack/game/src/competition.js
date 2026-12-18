import {modes,levels,tactics,stages,options,clockLabel,bestLabel} from './league.js';

const $=id=>document.getElementById(id);
const use=id=>`<svg aria-hidden="true"><use href="#${id}"/></svg>`;
const symbol=path=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.3" aria-hidden="true"><path d="${path}"/></svg>`;
const icons={
  classic:use('star'),
  rush:symbol('M10 2h4m-2 0v3m6 2 2-2M12 9v4l3 1m5-1a8 8 0 1 1-16 0 8 8 0 1 1 16 0'),
  relay:symbol('M3 8h17l-5-5m6 13H4l5 5'),
  solo:symbol('M8 7a4 4 0 1 0 8 0 4 4 0 1 0-8 0M4 21v-2a8 6 0 0 1 16 0v2Z'),
  cup:use('cupIcon'),
  versus:symbol('M6 7a3 3 0 1 0 6 0 3 3 0 1 0-6 0M2 20v-2a7 5 0 0 1 14 0v2ZM16 4a3 3 0 0 1 0 6m2 3q4 1 4 6')
};
const formats={solo:'自由赛',cup:'星光杯',versus:'同屏对战'};
const list=(key,values,selected,formatter)=>Object.entries(values).map(([value,row])=>
  `<button data-${key}="${value}" aria-pressed="${selected===value}">${formatter?formatter(value,row):row}</button>`).join('');
function banner(heading,tag){
  const art=id=>{
    const path='assets/season/'+id+'.webp';
    return `<img alt="" draggable="false" src="${globalThis.peaceFiles?.[path]||path}">`;
  };
  return `<div class="vsArt" aria-hidden="true"><div>${art('B02')}${art('B01')}</div><div>${art('B04')}${art('B08')}</div></div>
    <div class="vsHeading"><small>${tag}</small><strong>${heading}</strong></div>`;
}
export const versusKeys=`<div class="keyGrid">
  <span>移动</span><span>跳跃</span><span>冲刺</span><span>出拳</span><span>传星</span><span>换人</span><span>变身</span><span>战术</span>
  <b>WASD</b><b>空格</b><b>左 ⇧</b><b>J</b><b>E</b><b>Q</b><b>F</b><b>R</b>
  <i>方向键</i><i>回车</i><i>右 ⇧</i><i>K</i><i>L</i><i>I</i><i>O</i><i>U</i>
</div>`;
export function lobby(book,format,play,change){
  const el=$('details');
  el.innerHTML=banner('和平星争夺赛','2 V 2　·　星光竞技场')+`
  <div class="lobbyBody">
    <nav class="leagueTabs">${list('format',formats,format,(k,v)=>icons[k]+v)}</nav>
    <div id="roundChoices"></div>
    <p id="modeHelp" class="leagueHelp"></p>
    <div id="soloControls">
      <div class="leagueRow" id="rivalLevel">难度<div class="choiceBar">${list('level',levels,book.level)}</div></div>
      <div class="leagueRow">战术<div class="choiceBar">${list('tactic',tactics,book.tactic,(_,v)=>v[0])}</div></div>
      <div id="tacticNote"></div>
    </div>
    <div id="vsControls" hidden>${versusKeys}<div class="vsNote">红队回下方，蓝队回上方。<span>可用同一键盘，接入一只手柄时由蓝队使用。</span><strong>竖屏面对面，横屏各控一侧。点战术名切换打法。</strong></div></div>
    <div id="leagueRecord"></div>
  </div>`;
  const mark=(k,value)=>el.querySelectorAll('[data-'+k+']').forEach(b=>b.setAttribute('aria-pressed',b.dataset[k]===value));
  function refresh(rebuild){
    const {mode,level,cup,versus}=options(book,format);
    mark('format',format);
    if(rebuild){
      $('roundChoices').innerHTML=cup?
        stages.map((s,i)=>`<div class="cupStage ${i===book.stage?'active':''}">${i<book.stage?'✓ ':''}${s.name}<b>${modes[s.mode][0]}</b><small>${levels[s.level]}</small></div>`).join(''):
        list('mode',modes,mode,(id,[title,sub])=>`${icons[id]}<b>${title}</b><small>${sub}</small>`);
    }
    mark('mode',mode);mark('level',level);mark('tactic',book.tactic);
    $('modeHelp').textContent=versus?modes[mode][2].replace('下方红圈','本方圈'):modes[mode][2];
    $('soloControls').hidden=versus;$('vsControls').hidden=!versus;
    $('rivalLevel').hidden=cup;
    $('tacticNote').textContent=tactics[book.tactic][1]+' 赛中可切换。';
    const r=book.records[mode+'-'+level];
    $('leagueRecord').innerHTML=icons.cup+(cup?
      (book.cups?'冠军 ×'+book.cups+'　·　已解锁冠军星环':'首冠解锁街区星环　·　每轮胜利存档，落败可重试'):
      versus?'同屏对战不计入个人战绩':r?
      `${levels[level]} · ${r.played} 场 ${r.wins} 胜　${r.best?'最佳 '+bestLabel(mode,r.best):'挑战首胜'}`:
      '碰到星就能拾取，出拳或冲刺可打落对手的星。');
    $('primary').textContent=cup?'挑战'+stages[book.stage].name:versus?'双人开赛':'开始比赛';
  }
  refresh(true);
  el.onclick=e=>{
    const b=e.target.closest('button');
    if(!b)return;
    if(b.dataset.format){
      if(b.dataset.format===format)return;
      format=b.dataset.format;
      change(format);
      refresh(true);
    }else{
      for(const key of ['mode','level','tactic'])if(b.dataset[key])book[key]=b.dataset[key];
      refresh(false);
    }
    play();
  };
}
function tip(m){
  const [us,them]=m.stats;
  if(m.versus)return '红队回下方得分，蓝队回上方得分。';
  if(m.mode==='relay'&&us.passes<=them.passes)return '试试「接应」。队友向红圈跑动时传星，接稳后就能得分。';
  if(them.steals>us.steals)return '对手逼近时提前传星，等对方冲刺落空再要回来。';
  if(us.possession<them.possession)return '切到「紧逼」，和队友夹击。等持星人的保护圈消失再出拳。';
  if(!us.passes)return '带星时速度会降低。队友离红圈更近时，传星可以抄近路。';
  if(m.winner===1)return '把变身留给关键分，护甲就绪时可以挡住一次普通冲撞。';
  return '配合默契！可以去星光杯挑战连续三种赛制。';
}
export function report(m,cup,r,goals,play){
  const [red,blue]=m.stats,win=m.winner===0;
  const title=m.versus?(win?'红队获胜':'蓝队获胜'):r.champion?'捧起星光杯！':win?'红队获胜！':'蓝队获胜';
  const side=m.versus?'同屏对战':cup?'星光杯 · '+stages[r.stage].name:levels[m.level]+'难度';
  const duration=clockLabel(Math.ceil(m.time));
  const rows=[['possession','持星时间'],['passes','传接成功'],['steals','抢断'],['hits','命中']].map(([key,title])=>{
    const a=red[key],b=blue[key],pct=(a+b?100*a/(a+b):50).toFixed(2);
    const val=n=>key==='possession'?n.toFixed(1)+'s':n;
    return `<div class="boxStat"><b>${val(a)}</b><span><small>${title}</small><i style="${a+b?'--pct:'+pct+'%':'background:#d5e3ec'}"></i></span><b>${val(b)}</b></div>`;
  }).join('');
  const line=m.versus?'':cup?
    win?r.champion?r.cups===1?'冠军奖励　·　商店街已解锁冠军星环':'三轮通关　·　已获冠军 '+r.cups+' 次':'下一场　'+stages[r.stage+1].name+' · '+modes[stages[r.stage+1].mode][0]:'进度已保留，可以重试本轮':
    [r.improved?'刷新最佳 '+bestLabel(m.mode,r.best):r.best?'最佳 '+bestLabel(m.mode,r.best):'',r.streak?r.streak+' 连胜':'',r.wins+' 胜 / '+r.played+' 场'].filter(Boolean).join('　·　');
  const el=$('details');
  el.innerHTML=banner(title,side+'　·　'+modes[m.mode][0])+`
    <div class="reportBody">
    <div class="finalScore"><span>红队</span><strong>${m.score[0]}</strong><small>${m.overtime?'加时 ':''}${duration}</small><strong>${m.score[1]}</strong><span>蓝队</span></div>
    ${line?`<div class="bestLine">${icons.cup}${line}</div>`:''}
    ${rows}
    <div class="goalStrip"><span>得分回放</span>${goals.map(({scorer,score,time},i)=>
      `<button data-goal="${i}" class="${scorer<2?'redPoint':'bluePoint'}" title="${clockLabel(time)} 回放">▶ ${score[0]}–${score[1]}</button>`).join('')}</div>
    <p class="leagueHelp">${r.unlocked?.length?'达成成就　'+r.unlocked.join(' · '):tip(m)}</p></div>`;
  el.onclick=e=>{
    const b=e.target.closest('button[data-goal]');
    if(b)play(+b.dataset.goal);
  };
}
export function settings(prefs,mute,onChange,onMute,cups){
  const el=$('details');
  const slider=(id,title)=>`<label class="mixer">${title}<input type="range" id="${id}" min="0" max="100" value="${Math.round(prefs[id]*100)}"><output>${Math.round(prefs[id]*100)}%</output></label>`;
  el.innerHTML=`<div class="leagueRow">画质<div class="choiceBar">${list('quality',{auto:'自动',low:'流畅',high:'高清'},prefs.quality)}</div></div>
  <div class="leagueRow">街景<div class="choiceBar">${list('sky',{day:'晴空',sunset:'晚霞'},prefs.sky)}</div></div>
  ${cups?`<div class="leagueRow">星环<div class="choiceBar">${list('seal',{on:'开启',off:'关闭'},prefs.seal)}</div></div>`:''}
  <div class="leagueRow">镜头<div class="choiceBar">${list('view',{follow:'跟随',wide:'广角'},prefs.view)}</div></div>
  <div class="leagueRow">震屏<div class="choiceBar">${list('shake',{system:'跟随系统',off:'关闭'},prefs.shake)}</div></div>
  <div class="audioLine">声音<button id="mixMute">${mute?'已静音 · 开启':'已开启 · 静音'}</button></div>
  ${slider('music','音乐')}${slider('effects','音效')}
  <p class="mixNote">广角镜头能看到更多比赛场地。自动画质会根据运行速度调节清晰度。</p>`;
  el.onclick=e=>{
    const btn=e.target.closest('button');
    if(!btn)return;
    if(btn.id==='mixMute'){
      mute=!mute;onMute();btn.textContent=mute?'已静音 · 开启':'已开启 · 静音';return;
    }
    for(const k of ['quality','view','shake','sky','seal'])if(btn.dataset[k]){
      prefs[k]=btn.dataset[k];
      btn.parentElement.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',btn===b));
      onChange(k);
    }
  };
  el.oninput=e=>{
    const slider=e.target;
    prefs[slider.id]=slider.valueAsNumber/100;
    slider.nextElementSibling.value=slider.value+'%';
    onChange(slider.id);
  };
}
