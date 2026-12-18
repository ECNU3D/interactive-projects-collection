import * as T from 'three';
import {clamp,damp,PI} from './art.js';
import {sky} from './sky.js';
import {street,walkable,shards,booths,polePoints} from './street.js';
import {arena} from './arena.js';
import {createActor} from './actors.js';
import {createMatch} from './match.js';
import {readLeague,options,settle,modes,tactics,clockLabel} from './league.js';
import {lobby,report,settings,versusKeys} from './competition.js';
import {highlights} from './highlights.js';
import {controllers,preferences,displayQuality,bindStick,twinPads} from './devices.js';
import {createSound} from './sound.js';
import {createWalk} from './explore.js';
import {effects,stage,championSeal} from './effects.js';
import {radar} from './map.js';
import {contactEffects} from './impact.js';
import {impactClock} from './combat.js';
import {award,collectionSave,readCollection} from './medals.js';
import {allFilm,createCollection} from './collection.js';
import {secretStreet} from './secretStreet.js';
import {createStage} from './season/stage.js';
import {createSeason} from './season/index.js';
import {createPuzzle} from './puzzle.js';

const $=id=>document.getElementById(id);
const label=(id,str)=>{if($(id).textContent!==String(str))$(id).textContent=str};
const touch=()=>matchMedia('(pointer:coarse), (max-width:620px)').matches;
const names=['卡布达','金龟次郎','蟑螂恶霸','蝎子莱莱'],ids=['B01','B02','B08','B04'];
function freshSave(mute=false){
  return {shards:[false,false,false],wins:0,mute,story:[],...collectionSave(),
    puzzle:{best:[0,0,0],hints:[0,0,0],stage:0,runs:[[],[],[]]}};
}
const save=freshSave();
try{
  const data=JSON.parse(localStorage.getItem('kabu-peace-v1'));
  if(data?.shards?.length===3&&Array.isArray(data.shards)){
    save.shards=data.shards.map(Boolean);save.wins=Number(data.wins)||0;save.mute=!!data.mute;
    if(Array.isArray(data.story))for(const best of data.story.slice(0,52)){
      if(!Number.isSafeInteger(best)||best<=0)break;
      save.story.push(best);
    }
    readCollection(save,data);
    if(data.league)save.league=readLeague(data.league);
    if(data.preferences)save.preferences=preferences(data.preferences);
    const progress=data.puzzle;
    if(progress){
      for(let i=0;i<3;i++){
        const best=progress.best?.[i],run=progress.runs?.[i];
        if(Number.isSafeInteger(best)&&best>0)save.puzzle.best[i]=best;
        if(Array.isArray(run))save.puzzle.runs[i]=run.filter(Number.isInteger);
        if(Number.isSafeInteger(progress.hints?.[i])&&progress.hints[i]>0)save.puzzle.hints[i]=progress.hints[i];
      }
      if([0,1,2].includes(progress.stage))save.puzzle.stage=progress.stage;
    }
  }
}catch{}
function persist(event){
  const unlocked=award(save,event);
  if(unlocked.length&&event!=='import'){
    $('showAwards').classList.add('fresh');$('stAwards')?.classList.add('fresh');
    if(event==='result')recap.unlocked=unlocked;
    else if(!season?.active&&event!=='film')collection.notify('达成成就　'+unlocked.join(' · '));
  }
  try{localStorage.setItem('kabu-peace-v1',JSON.stringify(save));return true}
  catch{return false}
}
const sound=createSound();
const prefs=save.preferences??preferences();
let book=save.league??readLeague(),format=book.stage?'cup':'solo',clips,recap,replaying=false;
let settingFrom='',quality,stadium,resetStick,duo,displaySeal;
const blueStick={x:0,z:0};
const pads=controllers(key);
function volume(){
  sound.setVolumes(prefs.music,prefs.effects);
  sound.mute(save.mute);$('speaker').setAttribute('href',save.mute?'#off':'#vol');
}
volume();
const screen=$('screen'),scene=new T.Scene(),camera=new T.PerspectiveCamera(48,1,.052,280);
const drawMap=radar($('map'));
const stop=impactClock();
const impacts=contactEffects(scene);
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let kick=0,direction=0;
let renderer,actors,moveSky,streetView,fx,drawStage,puzzle,season,streetSearch;
const collection=createCollection({save,sound,clearInput,onExit(){clearInput();then=performance.now()},
  onSelect(no){startStory();season?.select(no)}
});
if(award(save).length)persist('import');
function pickFilm(id){
  if(save.films.includes(id))return;
  save.films.push(id);
  persist('film');sound.play('lamp');
  const msg='胶片 '+save.films.length+'/13　'+allFilm[id].name;
  if(!season?.active)collection.notify(msg,true);
  return msg;
}
function recordOnce(code){
  if(!save.badges.includes(code))persist(code);
}
function startStory(){
  if(m||anim||modal||puzzle?.active||season?.active||collection.active)return;
  clearInput();resetImpacts();toastUntil=0;
  moveSky(camera,cam.x,cam.z,time,false);
  season??=createSeason({save,persist,sound,stage:createStage(renderer,scene),pickFilm,openBook:collection.open,onMute:toggleMute,onResetGame:askResetGame,
    onLeave(){
      resize();showPuzzleCount();resetCam=true;close();
      if(location.hash==='#story')location.hash='';
    }
  });
  season.enter();then=performance.now();
}
function showPuzzleCount(){
  label('storyCount',save.story.length+'/52');
  const n=save.puzzle.best.filter(Boolean).length;
  label('puzzleCount',n===3?'★ 3/3':n+'/3');
}
function toggleMute(){
  save.mute=!save.mute;volume();persist();if(!save.mute)sound.play('click');
}
function startPuzzle(){
  if(m||anim||modal||puzzle?.active||season?.active||collection.active)return;
  clearInput();stop.reset();toastUntil=0;resetImpacts();
  moveSky(camera,cam.x,cam.z,time,false);
  puzzle??=createPuzzle({renderer,actors,world:scene,sound,save,persist,reduced,onMute:toggleMute,onResetGame:askResetGame,
    onLeave(){
      showPuzzleCount();resetCam=true;close();
      if(location.hash==='#puzzle')location.hash='';
    }
  });
  puzzle.enter();
  then=performance.now();
}
let m=null,anim=null,modal='',time=0,then=0,toastUntil=0,countdown=0,hold=0,scoreText='',pointLabel='',lock=0,stepTimer=0;
let w=createWalk(emit,save);
const game=()=>m||w,hero=()=>game().players[game().controlled],total=()=>w.obtained.filter(Boolean).length;
const cam={matchZoom:1,yaw:0,lift:0,x:0,z:30,y:0,wide:0},stick={x:0,z:0};
const held=new Set(),pressed=new Set();
const point=new T.Vector3();
let viewBlockers=[];
let knockAt=-1,modalFrame=false,drag=null,lastPortrait=-1,shake=0,resetCam=true;
function toast(str,seconds=2.3){
  if(touch())str=str.replace('按 Q 换','点头像换').replace('按 Q 切换','点头像切换').replace('按 F 变身','点超级变身');
  label('toast',str);toastUntil=time+seconds;
}
function flash(col='#fff6c7'){
  if(reduced.matches||prefs.shake==='off')return;
  $('fx').style.background=col;
  $('fx').animate([{opacity:.82},{opacity:0}],{duration:330,easing:'ease-out'});
}
function contact(kind,source,target,local){
  const dx=target.x-source.x,dz=target.z-source.z;
  const len=Math.max(.01,Math.hypot(dx,dz));
  const yaw=Math.atan2(dx,dz);
  const edge=target.w?Math.min(len*.55,(kind==='smash'?.32:.5)*target.w/Math.max(Math.abs(dx/len),Math.abs(dz/len),.01)):.43;
  const x=target.x-dx/len*edge,z=target.z-dz/len*edge;
  const y=(target.y||0)+(target.super?1.26:.91);
  const hard=kind==='heavy'||kind==='ram'||kind==='smash';
  const blocked=kind==='guard'||kind==='deflect';
  impacts.play(kind,x,y,z,yaw);
  if(kind!=='deflect')fx.burst(x,y,z,blocked?0x55eaff:hard?0xff8726:0xffd139,hard?21:9);
  if(!local||kind==='deflect')return;
  stop.hit(kind);
  if(!reduced.matches&&prefs.shake!=='off'){
    kick=Math.max(kick,hard?1:blocked?.49:.68);
    direction=yaw;
    shake=Math.max(shake,(m?.21:.092)*kick);
  }
}
function resetImpacts(){
  stop.reset();impacts.clear();kick=shake=0;
}
function emit(type,i,extra){
  const p=game().players[i];
  if(type==='hit'||type==='guard'||type==='deflect'){
    const source=m.players[extra],local=m.controlled===i||m.controlled===extra||
      (m.versus&&(m.rival===i||m.rival===extra));
    const kind=type==='hit'?(source.super?(source.dash?'ram':'heavy'):(source.dash?'dash':'punch')):type;
    if(type!=='deflect'||local)sound.play(type!=='hit'?'guard':source.super?'heavyHit':'hit');
    contact(kind,source,p,local);
    return;
  }
  if(!['help','enter','letter','puzzle'].includes(type))sound.play(type==='attack'&&p.super?'heavySwing':type);
  if(type==='switch'&&!m)recordOnce('swap');
  if(type==='super'&&i===game().controlled)recordOnce('transform');
  if(type==='throw'&&i===m?.controlled)recordOnce('pass');
  switch(type){
    case 'enter': open('rules');break;
    case 'letter': open('letter');break;
    case 'puzzle': startPuzzle();break;
    case 'help': toast(extra);break;
    case 'warn': if(i===m.controlled||m.versus&&i===m.rival)toast((m.versus?names[i]+'被锁定':'机械爪锁定')+'！冲出红圈或跳起',1.32);break;
    case 'grab': if(i===m.controlled)toast('被抓住了！按 Q 切换队友',1.5);
      else if(m.versus&&i===m.rival)toast('蓝队被抓住了！按 I 换人',1.5);break;
    case 'link':
      fx.burst(p.x,p.y+1.4,p.z,0xffce24,15);
      if(m.mode==='relay')toast((i<2?'红队':'蓝队')+'接力成功，可以得分！',1.17);
      break;
    case 'needPass':
      if(i<2||m.versus)toast((i<2?'红队':'蓝队')+'先传接一次才能得分',1.4);
      break;
    case 'overtime':toast('金星加时 · 下一分决胜！',2);break;
    case 'timeout':hold=1.28;scoreText='时间到！';pointLabel='全场结束';toastUntil=0;break;
    case 'switch': toast('切换至 '+names[i],1.2);fx.burst(p.x,p.y+.58,p.z,i?0x60ff9a:0xff6544,13);break;
    case 'score':
      clips.capture(m,i);
      hold=1.28;scoreText=(extra?'蓝队':'红队')+'得分！';pointLabel=names[i]+'得分';
      toastUntil=0;fx.burst(p.x,p.y+.74,p.z,extra?0x178cff:0xffcd19,79);
      break;
    case 'pickup':fx.burst(p.x,p.y+.87,p.z,0xffde15,15);break;
    case 'super':fx.burst(p.x,p.y+.12,p.z,0xffea46,34);if(i===game().controlled&&!m?.versus)flash();break;
    case 'expire':if(i===game().controlled)toast('超级形态结束，能量恢复中',1.64);break;
    case 'pad':fx.burst(p.x,p.y+.09,p.z,0x22e4e1,16);break;
    case 'collect':{
      const s=extra||shards[i];
      fx.burst(s.x,s.y,s.z,0xffd416,32);
      const msg=i===1?'破箱成功！获得碎片':'获得和平星碎片';
      toast(total()===3?'集齐啦！获得「商店街寻星王」':msg+'　'+total()+' / 3',2.9);
      if(total()===3)sound.play('win');
      persist();break;
    }
    case 'knock':
      knockAt=time;
      contact('knock',p,extra,true);
      toast(touch()?'木箱太硬，点下方按钮换人破箱':'木箱太硬，按 E 换人破箱或按 F 变身');
      break;
    case 'smash':contact('smash',p,extra,true);fx.burst(extra.x,extra.h/2,extra.z,0xbf713a,35);break;
    case 'vend':toast('两位伙伴的变身能量已补满');fx.burst(p.x,.48,p.z,0x30ffc0);break;
    case 'reset':persist();break;
  }
}
function clearInput(){
  held.clear();pressed.clear();drag=null;resetStick?.();duo?.clear();
}
function close(){
  modal='';modalFrame=false;$('veil').hidden=true;$('hud').inert=false;screen.inert=false;
  clearInput();sound.pause(false);
  screen.focus({preventScroll:true});then=performance.now();
}
function town(){
  if(anim){sound.endTransform();anim=null}
  if(m)w.controlled=m.controlled;
  m=clips=recap=null;hold=countdown=toastUntil=0;fx.clear();resetImpacts();resetCam=true;
  if(location.hash==='#match')location.hash='';
  sound.setMode('town');close();
}
function compete(){
  const id=game().controlled;
  if(anim){sound.endTransform();anim=null}
  clips=highlights();recap=null;
  save.league=book;persist();
  m=createMatch(emit,options(book,format));
  // Both seats start symmetrically, even after a rematch or a solo swap.
  if(!m.versus)m.controlled=id;
  countdown=2.4;hold=toastUntil=0;
  resetCam=true;fx.clear();resetImpacts();sound.setMode('match');sound.setMatch(m);close();sound.play('count');
}
function respawn(){
  w.home();cam.yaw=cam.lift=0;town();
}
const resetDialog=$('resetDialog');
function askResetGame(){
  label('resetShards',total()+' / 3');
  label('resetWins',save.wins);
  label('resetPuzzles',save.puzzle.best.filter(Boolean).length+' / 3');
  label('resetStory',save.story.length+' / 52');
  resetDialog.showModal();
}
function resetGame(){
  if(!resetDialog.open)return;
  resetDialog.close();
  season?.leave();puzzle?.leave();
  town();
  delete save.league;book=readLeague();format='solo';
  Object.assign(save,freshSave(save.mute));collection.reset();
  w=createWalk(emit,save);
  cam.yaw=cam.lift=lock=stepTimer=time=0;
  knockAt=-1;
  showPuzzleCount();
  toast(persist()?'已从头开始，欢迎回到星光商店街！':'已从头开始，但浏览器未能保存更改。',3);
}
function result(){
  const win=m.winner===0;
  if(win&&!m.versus)save.wins++;
  recap=settle(book,m,format==='cup');recap.cups=book.cups;
  const saved=persist('result');
  open('end');sound.play(win||m.versus?'win':'lose');
  if(!saved)$('details').insertAdjacentHTML('beforeend','<p>浏览器无法保存战绩，本次记录仅在关闭页面前有效。</p>');
}
function playGoal(index){
  const goal=clips.play(index);
  replaying=true;close();resetImpacts();fx.clear();sound.play('replay');
  label('replayTitle',names[goal.scorer]+' 得分　'+goal.score.join(' – '));
  $('replayBar').hidden=false;$('hud').hidden=true;
  $('returnResult').focus({preventScroll:true});
}
function endReplay(){
  if(!replaying)return;
  replaying=false;$('replayBar').hidden=true;$('hud').hidden=false;
  resetCam=true;fx.clear();open('end');
}
function toLobby(){
  town();open('rules');
}
function adjust(){
  settingFrom=modal;open('settings');
}
function backFromSettings(){
  if(settingFrom==='pause')open('pause');else close();
}
function nextPlan(blue=false){
  if(!m||hold||anim||replaying||modal||blue&&!m.versus)return;
  const field=blue?'rivalTactic':'tactic',list=Object.keys(tactics);
  m[field]=list[(list.indexOf(m[field])+1)%list.length];
  const [title,note]=tactics[m[field]];
  if(!m.versus)book.tactic=m.tactic;
  sound.play('tactic');toast(m.versus?(blue?'蓝队 · ':'红队 · ')+title:note,1.6);
}
function open(kind){
  if(anim&&kind!=='pause')return;
  modal=kind;modalFrame=false;clearInput();$('veil').hidden=false;
  $('hud').inert=screen.inert=true;
  $('dialog').dataset.panel=kind;
  $('details').onclick=$('details').oninput=null;
  sound.pause(!['end','settings','rules'].includes(kind));
  const lines=['沿大街往拱门走，找路面上的金星。','十字路口向东，靠近木箱点提示换人破箱，或变身后出拳。','十字路口向西，踩上弹跳垫接住空中的碎片。'];
  const badge=(save.wins?'★ 已获得商店街和平星':'赢下广场争夺赛可获得商店街和平星。')+
    (save.puzzle.best.every(Boolean)?'<br>★ 已获得天台和平星':'<br>解开三道光路谜题可获得天台和平星。');
  const letter=lines.map((s,i)=>'<p><b>'+(w.obtained[i]?'✓ 已找到':(i+1)+' 号碎片')+'</b>　'+s+'</p>').join('');
  const instructions=m?m.versus?versusKeys+'<p>红队回下方，蓝队回上方。双方变身即时生效，手柄按键见下方。</p>':
    '<p><em>'+modes[m.mode][0]+'</em>　'+modes[m.mode][2]+' 按 E 传星或要星，R 切换战术。</p><p>超级护甲每 4 秒挡一次普通攻击，超级攻击能穿透护甲。</p>':
    '<p>靠近邮筒、售货机后按 <b>E</b> 互动。点碎片栏查看线索，点「2V2 争夺赛」进入赛场。</p>';
  const keys=touch()?'<p>拖动摇杆移动，点头像换人，右下角可跳跃、冲刺、出拳和变身。</p>':'<p><b>WASD</b> 移动　<b>空格</b> 跳跃　<b>Shift</b> 冲刺<br><b>Q</b> 换人　<b>F</b> 变身　<b>J</b> 或左键出拳</p>';
  const padHelp='<details class="padHelp"><summary>标准手柄操作</summary>左摇杆或方向键移动，A 跳跃、B 冲刺、X 出拳、Y 传星或互动、LB 换人、RB 变身、LT 战术、菜单键暂停。</details>';
  const cup=format==='cup',win=m?.winner===0;
  const actions={
    rules:['2V2','和平星争夺赛','',['开始比赛',compete],['返回商店街',town]],
    settings:['和平星大作战','画面与声音','',['完成',backFromSettings]],
    letter:[total()===3?'商店街寻星王':'星光商店街　·　寻星来信','和平星碎片　'+total()+' / 3',letter+'<p><b>'+badge+'</b></p>',
      ['继续探索',close],['去争夺赛',()=>open('rules')],total()===3?['再找一次',()=>{w.reset();respawn()}]:null],
    pause:['和平星大作战　·　累计胜场 '+save.wins,'游戏暂停',anim?'<p>变身演出已暂停，继续后可点右下角跳过。</p>':(m?.versus?'':keys)+instructions+padHelp,
      ['继续游戏',close],anim?null:[m?'重新比赛':'回到街口',m?compete:respawn],anim?null:[m?'返回商店街':'查看碎片线索',m?town:()=>open('letter')]],
    end:['赛后战报',win?'红队获胜':'蓝队获胜','',
      [cup?(win?(recap?.champion?'再战星光杯':'进入下一轮'):'重试本轮'):'再来一局',compete],['更换赛制',toLobby],['返回商店街',town]]
  }[kind];
  if(touch())actions[2]=actions[2].replace('按 <b>Q</b>','点左上角头像').replace('按 <b>E</b> 传星','点「传星」').replace('按 E 传星或要星，R 切换战术','点右侧传星或要星，点战术键切换').replace('按 <b>E</b> 互动','点「互动」');
  $('resetGame').hidden=kind!=='pause';
  label('tag',actions[0]);label('heading',actions[1]);$('details').innerHTML=actions[2];
  ['primary','secondary','third'].forEach((key,i)=>{
    const action=actions[i+3];label(key,action?.[0]||'');$(key).onclick=action?.[1]||null;
  });
  $('tune').hidden=kind!=='pause'||!!anim;
  $('expand').hidden=kind!=='settings'||!document.fullscreenEnabled;
  if(kind==='rules')lobby(book,format,()=>sound.play('click'),value=>format=value);
  if(kind==='end')report(m,cup,recap,clips.goals,playGoal);
  if(kind==='settings')settings(prefs,save.mute,k=>{
    save.preferences=prefs;
    if(k==='music'||k==='effects')volume();
    else if(k==='quality')resize();
    else resetCam=true;
    persist();
  },toggleMute,book.cups);
  $('dialog').scrollTop=0;$('primary').focus({preventScroll:true});
}
function pause(){
  if(replaying){endReplay();return}
  if(modal==='settings'){backFromSettings();return}
  if(modal){if(modal==='end'||modal==='rules')town();else close()}
  else open('pause');
}
function transform(){
  if(countdown||hold||lock)return;
  const p=hero();
  if(p.super||p.energy<100){toast(p.super?'已是超级形态':'能量恢复中',1.2);return}
  if(m&&m.claw.target===p.id&&m.claw.phase==='carry'){toast('落地后再变身',1);return}
  anim={elapsed:0,duration:m?1.4:10,id:p.id};pressed.clear();
  sound.transform(ids[p.id],anim.duration);toastUntil=0;
}
function finish(){
  if(!anim)return;
  anim=null;sound.endTransform();pressed.clear();lock=.18;
  game().step(1/600,{x:0,z:0,transform:true});
}
function key(code){
  if(replaying){if(['Escape','Enter','Space'].includes(code))endReplay();return}
  if(modal){
    if(code==='Escape')pause();
    else if(code==='Enter'&&!$('veil').contains(document.activeElement))$('primary').click();
    return;
  }
  if(code==='Escape'){pause();return}
  if(code==='KeyM'){$('sound').click();return}
  if(anim){if(['Space','KeyF','Enter'].includes(code))finish();return}
  if(code==='KeyB'&&!m){open('rules');return}
  if(code==='KeyR'||code==='KeyU'){nextPlan(code==='KeyU');return}
  if(countdown>0||hold>0)return;
  if(m?.versus&&(code==='KeyF'||code==='KeyO'||code==='KeyI')){pressed.add(code);return}
  if(stop.frozen&&(code==='KeyF'||code==='KeyQ')){pressed.add(code);return}
  if(code==='KeyT'){startStory();return}
  if(code==='KeyP'){startPuzzle();return}
  if(code==='KeyF'){transform();return}
  if(code==='KeyQ'){
    if(m){m.controlled^=1;emit('switch',m.controlled)}else w.swap();
    return;
  }
  pressed.add(code);
}
function bind(){
  const fullscreenLabel=()=>label('expand',document.fullscreenElement?'退出全屏':'进入全屏');
  fullscreenLabel();document.addEventListener('fullscreenchange',fullscreenLabel);
  $('expand').onclick=async()=>{
    try{
      if(document.fullscreenElement)await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    }catch{label('expand','当前浏览器未允许全屏')}
  };
  $('vsKeys').innerHTML=versusKeys;
  $('tactic').onclick=()=>nextPlan();
  $('rivalTactic').onclick=()=>nextPlan(true);
  $('settings').onclick=$('tune').onclick=adjust;
  $('returnResult').onclick=endReplay;
  const unlock=()=>sound.unlock();
  document.addEventListener('pointerdown',unlock,true);
  addEventListener('keydown',e=>{
    if(collection.active||resetDialog.open||e.ctrlKey||e.metaKey||e.altKey||e.repeat)return;
    unlock();
    if(e.code==='KeyC'&&!modal&&!m&&!anim&&!puzzle?.active&&!document.querySelector('#seriesPop[open],#closeUp[open]')){
      collection.open();return;
    }
    if(season?.active){season.key(e);return}
    if(puzzle?.active){
      if((e.code==='Enter'||e.code==='Space')&&e.target.closest?.('#optics button:focus-visible'))return;
      if(e.code==='Space'||e.code.startsWith('Arrow')||e.code==='Enter')e.preventDefault();
      puzzle.key(e.code);return;
    }
    if(modal&&$('veil').contains(document.activeElement)&&e.code!=='Escape')return;
    if(!modal&&!replaying&&e.target.closest?.('button:focus-visible')&&(e.code==='Space'||e.code==='Enter'))return;
    if(e.code==='Space'||e.code.startsWith('Arrow'))e.preventDefault();
    held.add(e.code);key(e.code);
  });
  addEventListener('keyup',e=>held.delete(e.code));
  addEventListener('blur',()=>{clearInput();if(replaying)endReplay();else if(!modal&&(anim||m))open('pause')});
  document.addEventListener('visibilitychange',()=>{
    if(collection.active)return;
    if(season?.active){season.visibility();then=performance.now();return}
    if(puzzle?.active){sound.pause(document.hidden);then=performance.now();return}
    if(document.hidden&&replaying)endReplay();
    if(document.hidden&&!modal)open('pause');
    if(modal)sound.pause(document.hidden||!['end','settings','rules'].includes(modal));
  });
  $('resetGame').onclick=askResetGame;
  $('resetCancel').onclick=()=>resetDialog.close();
  $('resetConfirm').onclick=resetGame;
  $('pause').onclick=pause;
  $('sound').onclick=toggleMute;
  $('storyBtn').onclick=startStory;
  $('puzzleBtn').onclick=startPuzzle;showPuzzleCount();
  addEventListener('hashchange',()=>{
    if(m||modal||anim||collection.active)return;
    if(location.hash==='#puzzle'){season?.leave();startPuzzle()}
    else if(location.hash==='#story'){puzzle?.leave();startStory()}
    else if(location.hash==='#match'){season?.leave();puzzle?.leave();open('rules')}
    else if(!location.hash){season?.leave();puzzle?.leave()}
  });
  $('race').onclick=()=>open('rules');$('quest').onclick=()=>open('letter');
  $('super').onclick=()=>key('KeyF');$('skip').onclick=finish;
  $('swapHero').onclick=()=>key('KeyQ');$('hint').onclick=()=>key('KeyE');
  resetStick=bindStick($('stick'),stick);
  duo=twinPads($('twinPads'),stick,blueStick);
  document.querySelectorAll('[data-key],[data-duo]').forEach(b=>{
    const code=b.dataset.key||b.dataset.duo;
    b.onpointerdown=e=>{
      if(e.button===0){e.preventDefault();key(code)}
    };
    b.onclick=e=>{if(e.detail===0)key(code)};
  });
  screen.oncontextmenu=e=>e.preventDefault();
  screen.onpointerdown=e=>{
    if(anim||modal||drag||replaying)return;
    drag={x:e.clientX,y:e.clientY,d:0,id:e.pointerId,button:e.button};screen.setPointerCapture(e.pointerId);
  };
  screen.onpointermove=e=>{
    if(drag?.id!==e.pointerId)return;
    const x=e.clientX-drag.x,y=e.clientY-drag.y;
    drag.d+=Math.abs(x)+Math.abs(y);drag.x=e.clientX;drag.y=e.clientY;
    if(!m){
      cam.yaw-=x*.0065;
      cam.lift=clamp(cam.lift+y*.012,-.63,3.65);
    }
  };
  screen.onpointerup=e=>{
    if(drag?.id!==e.pointerId)return;
    if(drag.d<8&&!drag.button)key('KeyJ');drag=null;
  };
  screen.onpointercancel=screen.onlostpointercapture=e=>{if(e.pointerId===drag?.id)drag=null};

}
function input(blue=false){
  const down=(a,b)=>Number(blue?held.has(b):held.has(a)||(!m?.versus&&held.has(b)));
  const axis=pads.axes[+blue];
  const x=down('KeyD','ArrowRight')-down('KeyA','ArrowLeft')+(blue?blueStick.x:stick.x)+axis.x;
  const z=down('KeyS','ArrowDown')-down('KeyW','ArrowUp')+(blue?blueStick.z:stick.z)+axis.z;
  const d=Math.max(1,Math.hypot(x,z)),a=m?0:cam.yaw;
  const tap=(a,b)=>pressed.has(blue?b:a);
  return {x:(x*Math.cos(a)+z*Math.sin(a))/d,z:(z*Math.cos(a)-x*Math.sin(a))/d,
    jump:tap('Space','Enter'),dash:tap('ShiftLeft','ShiftRight')||(!m?.versus&&pressed.has('ShiftRight')),
    pass:tap('KeyE','KeyL'),attack:tap('KeyJ','KeyK'),transform:!!m?.versus&&tap('KeyF','KeyO')};
}
function follow(dt){
  const p=hero(),a=camera.aspect;
  const lerp=(x,y,k)=>resetCam?y:damp(x,y,k,dt);
  if(m?.versus){
    // A shared camera keeps both bases in frame. The nearest touchline is
    // the tightest horizontal constraint under perspective projection.
    const split=touch()&&a>=1;
    const panel=split?Math.min(166,innerWidth*.235)+12:0;
    const clearWidth=split?Math.max(.69,a-panel*2/innerHeight):a;
    const dist=Math.max(split?41:37.5,5+31/clearWidth,touch()&&a<1?28/Math.max(.44,1-310/innerHeight):0);
    camera.fov=51;cam.x=0;cam.z=-13;
    camera.position.set(0,dist*.926,-13+dist*.378);
    camera.lookAt(0,0,-11.65);
  }else if(m){
    const owner=m.star.owner===m.controlled;
    const followZ=owner?-2:m.star.z;
    const focusX=p.x+clamp(((owner?0:m.star.x)-p.x)*.27,-a*6,a*6);
    const focusZ=countdown>0?-10.98:p.z+clamp((followZ-p.z)*.32,-5.2,4.6);
    cam.x=lerp(cam.x,focusX,6.7);cam.z=lerp(cam.z,clamp(focusZ,-19.5,-6.35),7.4);
    cam.matchZoom=lerp(cam.matchZoom,countdown?1.38:prefs.view==='wide'?1.34:1,6);
    const zoom=clamp(1/a,1,1.47)*cam.matchZoom;
    camera.fov=51;
    camera.position.set(cam.x,12.5*zoom,cam.z+10.7*zoom);
    camera.lookAt(cam.x,.37,cam.z-.9);
  }else{
    cam.x=lerp(cam.x,p.x,17);cam.z=lerp(cam.z,p.z,17);cam.y=lerp(cam.y,p.y,9);
    cam.wide=lerp(cam.wide,Math.max(p.speed,p.super?.45:0),3.6);
    const ax=Math.sin(cam.yaw),az=Math.cos(cam.yaw);
    const mobile=clamp((1.2-a)*1.53);
    const ideal=4.32+cam.wide*1.7+mobile*1.57;
    let length=ideal;
    for(let h=.42;h<ideal;h+=.14){
      const x=cam.x+ax*h,z=cam.z+az*h;
      if(!walkable(x,z)&&!(Math.abs(x)<6&&z<.51)){length=h;break}
      if(h>1.3&&viewBlockers.some(([u,v])=>Math.hypot(u-x,v-z)<.57)){length=h-.35;break}
    }
    // Lift the view over a wall when backing into a corner.
    const height=1.69+cam.lift+cam.wide*1.62+(ideal-length)*.85+mobile*.39;
    cam.dist=resetCam?length:Math.min(length,damp(cam.dist,length,6.3,dt));
    camera.fov=48+mobile*6.5;
    camera.position.set(cam.x+ax*cam.dist,cam.y*.69+height,cam.z+az*cam.dist);
    camera.lookAt(cam.x,cam.y*.69+1.32+cam.wide*.27+cam.lift*.17+mobile*.22,cam.z);
  }
  if(kick>0){
    camera.fov-=2.45*kick;
    camera.position.x+=shake*(Math.sin(direction)*.64+Math.sin(time*117)*.62);
    camera.position.y+=shake*(Math.cos(direction)*.42+Math.cos(time*82)*.46);
  }
  camera.updateProjectionMatrix();camera.updateMatrixWorld();resetCam=false;
  moveSky(camera,cam.x,cam.z,time,!m&&prefs.sky==='sunset');
}
function marker(node,p,y,edge){
  point.set(p.x,y,p.z).project(camera);
  const dx=point.x,dy=-point.y;
  const out=Math.abs(dx)>.91||Math.abs(dy)>.8||point.z>1;
  if(edge&&!out){node.hidden=true;return}
  node.hidden=false;
  const mul=point.z>1?-1:1;
  node.style.left=clamp(.5+dx*.5*mul,.067,.933)*100+'%';
  node.style.top=clamp(.5+dy*.5*mul,.17,.84)*100+'%';
  if(edge)label(node.id,Math.abs(dx)>Math.abs(dy)?dx*mul>0?'★ →':'← ★':dy*mul>0?'★ ↓':'↑ ★');
}
let nextMap=0;
function ui(){
  document.body.classList.toggle('battle',!!m);
  document.body.classList.toggle('versus',!!m?.versus);
  const twins=m?.versus&&touch();
  $('twinPads').hidden=!twins;
  document.body.classList.toggle('twins',!!twins);
  if(twins)duo.paint(m,names,tactics);
  $('vsKeys').hidden=$('player2').hidden=$('rivalHud').hidden=!m?.versus;
  $('skip').hidden=!anim;$('hud').hidden=!!anim;
  if(anim)return;
  const p=hero(),ready=p.energy>=100,energy=p.super?p.superTime/20:p.energy/100;
  if(p.id!==lastPortrait){
    const portrait='assets/'+ids[p.id]+'.png';
    $('portrait').src=globalThis.peaceFiles?.[portrait] || portrait;lastPortrait=p.id;label('name',names[p.id]);
  }
  label('power',p.super?'移速 +50%':ready?book.cups&&!m?'冠军 ×'+book.cups:'能量已满':Math.floor(p.energy)+'%');
  $('fill').style.transform='scaleX('+clamp(energy)+')';
  $('fill').style.background=p.super?'linear-gradient(#fff07a,#ffa629)':'';
  label('found',total());label('location',m?modes[m.mode][0]:total()===3?'商店街寻星王':'星光商店街');
  $('super').classList.toggle('cool',!ready&&!p.super);
  $('super').classList.toggle('charged',p.super);
  $('armor').hidden=!m||!p.super;
  if(m&&p.super){
    $('armor').classList.toggle('waiting',p.armorCd>0);
    label('armorText',p.guard>0?'挡住了！':p.armorCd?'护甲恢复 '+(Math.ceil(p.armorCd*10)/10).toFixed(1)+'s':'护甲就绪');
  }
  label('superText',p.super?'超级 '+Math.ceil(p.superTime)+'s':ready?'超级变身':'充能 '+Math.floor(p.energy)+'%');
  label('use',m?m.star.owner===(m.controlled^1)?'要星':'传星':'互动');label('run',p.dashCd>.01?p.dashCd.toFixed(1)+'s':'冲刺');
  $('use').parentElement.classList.toggle('canPass',!!m&&m.star.owner>=0&&m.star.owner<2);
  $('toast').hidden=toastUntil<=time;
  const hint=m?'':w.context();
  $('hint').hidden=!hint;label('action',hint);
  $('markers').hidden=!m||!!hold;
  if(m){
    sound.setMatch(m);
    label('red',m.score[0]);label('blue',m.score[1]);
    const owner=m.star.owner;
    const timed=m.mode==='rush',needs=m.mode==='relay'&&!m.relayReady;
    label('timer',timed?(m.overtime?'加时':clockLabel(Math.ceil(m.remaining))):'抢 3');
    $('timer').classList.toggle('urgent',timed&&m.remaining<=15);
    label('tacticName',tactics[m.tactic][0]);
    if(m.versus){
      const b=m.players[m.rival];
      label('rivalName','2P　'+names[m.rival]);label('bluePlan',tactics[m.rivalTactic][0]);
      label('rivalPower',b.super?'超级 '+Math.ceil(b.superTime)+'s':'能量 '+Math.floor(b.energy)+'%');
    }
    const hint=countdown?modes[m.mode][0]+' · '+modes[m.mode][1]:
      owner<0?m.star.flight>0?'传星中！':'抢到和平星！':
      needs&&m.versus?(owner<2?'红队':'蓝队')+'先传接一次':
      needs&&owner<2?(owner===p.id?'传给队友':'向队友要星')+'再得分':
      m.versus?(owner<2?'红队回红圈 ↓':'蓝队回蓝圈 ↑'):
      owner===p.id?'带回下方红圈 ↓':owner<2?'掩护队友或要星':'拦住'+names[owner]+'！';
    label('rule',hold?pointLabel:hint);
  }
  $('callout').hidden=!countdown&&!hold;
  if(!$('callout').hidden)label('callout',hold?scoreText:countdown<.46?'开抢！':Math.ceil((countdown-.46)/.65));
  if(!m?.versus&&(nextMap<=time||modal||nextMap>time+.1)){
    drawMap(hold&&m.winner<0?clips.goals.at(-1).frames.at(-1):m,w,cam.yaw,time);nextMap=time+.05;
  }
}
function resize(){
  resetStick?.();duo?.clear();
  modalFrame=false;
  if(season?.active)return;
  if(puzzle?.active)puzzle.size();
  quality.apply();camera.aspect=innerWidth/Math.max(1,innerHeight);
  camera.updateProjectionMatrix();resetCam=true;
}
function step(dt,real){
  lock=Math.max(0,lock-dt);
  kick=Math.max(0,kick-dt*4.8);
  shake=Math.max(0,shake-dt*1.45);
  if(anim||countdown||hold)time+=dt;
  if(anim){
    anim.elapsed+=real;
    if(anim.elapsed>=anim.duration)finish();
    return;
  }
  if(countdown){
    const beat=()=>Math.ceil((countdown-.46)/.65);
    const old=beat();countdown=Math.max(0,countdown-dt);
    if(beat()!==old)sound.play(beat()===0?'go':'count');
    return;
  }
  if(hold){
    hold=Math.max(0,hold-dt);
    if(!hold&&m.winner>=0)result();
    return;
  }
  if(pressed.delete('KeyQ'))key('KeyQ');
  if(!m?.versus&&pressed.delete('KeyF')){transform();if(anim)return}
  if(m?.versus&&pressed.has('KeyI')){m.rival^=1;emit('switch',m.rival)}
  const cmd=input(),blue=m?.versus?input(true):undefined;
  pressed.clear();
  // Stop on the substep that actually connects, even on a slow display.
  // A frozen frame never drains pressed keys or advances the actor rigs.
  const n=Math.ceil(dt*60),slice=dt/n,move={x:cmd.x,z:cmd.z};
  let elapsed=0;
  for(let i=0;i<n&&!modal&&!stop.frozen&&!hold&&!puzzle?.active;i++){
    time+=slice;
    game().step(slice,i?move:cmd,blue&&i?{x:blue.x,z:blue.z}:blue);
    if(m&&!hold)clips.capture(m);
    elapsed+=slice;
  }
  stepTimer-=elapsed;
  if(hero().speed>.33&&!hero().air&&stepTimer<=0){sound.play('step');stepTimer=hero().super?.205:.29}
  return elapsed;
}
function replayCamera({frame,scorer,progress}){
  const p=frame.players[scorer],side=scorer<2?1:-1;
  const x=p.x*.66+frame.star.x*.34,z=p.z*.66+frame.star.z*.34;
  const swing=reduced.matches?.48:.84-.66*progress;
  const distance=(reduced.matches?11:13-4*progress)*clamp(.95/camera.aspect,1,1.7);
  camera.fov=46;
  camera.position.set(x+side*distance*Math.sin(swing),distance*.58,z+side*distance*Math.cos(swing));
  camera.lookAt(x,p.y*.4+1.15,z);
  camera.updateProjectionMatrix();camera.updateMatrixWorld();
  moveSky(camera,x,z,frame.time);
  $('replayFill').style.transform='scaleX('+progress+')';
}
function frame(now){
  const real=Math.max(0,(now-then)/1000);then=now;
  pads.poll(!!m?.versus,!!(collection.active||resetDialog.open||season?.active||puzzle?.active));
  if(collection.active||modal&&modalFrame){requestAnimationFrame(frame);return}
  let dt=modal?0:Math.min(.104,stop.consume(real));
  if(season?.active){
    season.render(dt);$('loading').hidden=true;
    requestAnimationFrame(frame);return;
  }
  if(!puzzle?.active&&!modal&&!anim)quality.sample(real);
  const replay=replaying?clips.advance(dt):null;
  if(replay?.done){endReplay();requestAnimationFrame(frame);return}
  if(!puzzle?.active&&!replay&&dt>0)dt=step(dt,real)??dt;
  if(puzzle?.active){
    puzzle.render(dt);$('loading').hidden=true;
    requestAnimationFrame(frame);return;
  }
  modalFrame=!!modal;
  if(!replay)ui();
  if(anim){
    drawStage(renderer,actors[anim.id],anim,camera.aspect,dt);
  }else{
    streetView.town.visible=!m;streetView.crate.visible=!w.broken;
    const recoil=time-knockAt;
    streetView.crate.rotation.z=recoil<.34?.09*Math.sin(recoil*54)*(1-recoil/.34):0;
    const pointFrame=hold&&m?.winner<0?clips.goals.at(-1)?.frames.at(-1):null;
    const state=replay?.frame??pointFrame??m,t=replay?state.time:time;
    actors.forEach((actor,i)=>{
      const p=state?state.players[i]:w.controlled===i?w.players[i]:null;
      actor.root.visible=!!p;
      if(!p)return;
      actor.root.position.set(p.x,p.y,p.z);actor.root.rotation.y=p.yaw;
      actor.mesh.material.color.set(p.guard>.34?0x73ecff:(p.hit||0)>.56?0xff7568:0xffffff);
      actor.update(modal||pointFrame?0:replay?dt*.78:dt,{...p,time:t});
    });
    streetSearch(dt,time,w,!m&&!modal);
    if(!m){
      const earned=book.cups>0&&prefs.seal==='on';
      if(earned)displaySeal??=championSeal(streetView.town);
      displaySeal?.(earned?hero():null,time,reduced.matches);
    }
    scene.fog.density=m?.versus&&!replay?Math.min(.008,.008*camera.aspect):.017;
    stadium.update(state,t,reduced.matches);
    fx.update(dt,t,state,w,cam.yaw);
    if(replay)replayCamera(replay);else if(!pointFrame||resetCam)follow(dt);
    impacts.update(dt,camera);
    if(m&&!replay&&!hold){
      marker($('player'),hero(),hero().y+(hero().super?2.42:1.92)+(m.star.owner===m.controlled?1.12:0),false);
      if(m.versus){
        const b=m.players[m.rival];
        marker($('player2'),b,b.y+(b.super?2.42:1.92)+(m.star.owner===b.id?1.12:0),false);
      }
      marker($('target'),m.star,m.star.y,true);
    }
    renderer.render(scene,camera);
  }
  $('loading').hidden=true;
  requestAnimationFrame(frame);
}
async function boot(){
  renderer=new T.WebGLRenderer({canvas:screen,antialias:true,alpha:true,powerPreference:'high-performance'});
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
  quality=displayQuality(renderer,screen,prefs);
  resize();
  const pending=Promise.all(ids.map(createActor));
  moveSky=sky(scene,renderer);streetView=street(scene);viewBlockers=[...booths,...polePoints];stadium=arena(scene);
  streetSearch=secretStreet(streetView.town,save,pickFilm);
  fx=effects(scene,streetView.town);drawStage=stage(scene);
  actors=await pending;
  actors.forEach(a=>scene.add(a.root));
  bind();addEventListener('resize',resize);
  if(location.hash==='#puzzle')startPuzzle();
  if(location.hash==='#story')startStory();
  if(location.hash==='#match')open('rules');
  then=performance.now();frame(then);
}
boot().catch(e=>{console.error(e);label('status','加载失败，请用新版 Chrome 或 Edge 打开。'+e.message)});
