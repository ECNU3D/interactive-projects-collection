import {course,titles,boats,rank,tiers,medals,order,ledger,voyage,pilot,replay,result} from './regattaRules.js'
import {regattaView} from './regattaView.js'

const symbols={
 exit:'M14 6L8 12L14 18M8 12H21',
 mute:'M2 9H6L12 4V20L6 15H2ZM16 9L22 15M22 9L16 15',
 sound:'M2 9H6L12 4V20L6 15H2ZM16 8Q20 12 16 16M19 5Q25 12 19 19',
 pause:'M7 5H9V19H7ZM15 5H17V19H15Z',
 left:'M15 4L7 12L15 20',right:'M9 4L17 12L9 20',
 wind:'M3 8H13C18 8 18 2 13 4M2 12H19C23 12 23 7 20 7M4 16H13C17 16 17 22 12 20',
 cup:'M6 3H18V8C18 18 6 18 6 8ZM6 6H2Q2 12 7 12M18 6H22Q22 12 17 12M12 15V20M7 21H17',
 boat:'M2 15L8 16L22 13L18 20H6ZM12 2V13L4 14Z M15 6L20 11L15 12Z'
}
export function icon(id){return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+symbols[id]+'"/></svg>'}
const fmt=x=>(x/60).toFixed(2)+' 秒'
const points=n=>n.toLocaleString('en-US')
const btn=(action,text,cn='')=>'<button type="button" data-race="'+action+'" class="'+cn+'">'+text+'</button>'
const seconds=t=>(t/60).toFixed(1)
const controls='<b>左右换道</b>　← → 或 A D　　<b>乘风</b>　空格'
const tips='<b>金灯</b>抢分　<i>蓝灯</i>蓄力　<em>红礁</em>避让'
const text=(el,str)=>{if(el.textContent!==str)el.textContent=str}
export function createRegatta({renderer,sound,release,resetClock}){
 const root=document.getElementById('regatta'),find=id=>root.querySelector('#'+id)
 const hud=document.getElementById('hud'),records=ledger()
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 let phase='',track=course(0),boat=0,duel=false,first=null,view,prior,clock=0,swipe
 let v,pace,rival,rivalName,remaining,carry,noticeUntil,newBest,runUI
 let playback=null,rate=1
 function change(next,html){
  phase=next;root.dataset.phase=next
  root.innerHTML=html
  root.scrollTop=0;swipe=null;prior=undefined
  if(['lobby','countdown','run','pause','finish','exit'].includes(next))sound.race(next,track.theme)
  const labels={left:'向左换道',right:'向右换道',pause:'暂停比赛',mute:'声音开关'}
  for(const b of root.querySelectorAll('button[data-race]')){
   const label=labels[b.dataset.race]
   if(label)b.setAttribute('aria-label',label)
  }
 }
 function mute(){return btn('mute',icon(sound.muted?'mute':'sound'),'rIcon')}
 function top(back,label){
  return '<div class="rTop">'+(back?btn(back,icon('exit')+label):'')+mute()+'</div>'
 }
 const pane=(title,content)=>'<div class="rVeil"><div class="rPaper"><h2>'+title+'</h2>'+content+'</div></div>'
 function open(){
  if(phase)return
  release();hud.hidden=true;document.getElementById('toast').hidden=true
  root.hidden=false;clock=0
  view=regattaView(renderer)
  lobby()
 }
 function leave(){
  change('exit','')
  phase='';root.hidden=true
  view.dispose();view=null;v=null;first=null;pace=playback=null;hud.hidden=false
  release();resetClock()
 }
 function lobby(){
  first=playback=null
  track=course(track.index)
  const best=records.list(track)[0]
  const routes=titles.map((title,i)=>btn('course'+i,title,i===track.index?'chosen':'')).join('')
  const ships=boats.map((ship,i)=>btn('boat'+i,'<span style="color:'+ship.color+'">'+icon('boat')+'</span>'+ship.name,i===boat?'chosen':'')).join('')
  change('lobby',top('exit','回到旅途')+
   '<div class="rPier"><div class="rTitle"><span>海原灯赛</span><small>竞渡</small></div>'+
   '<div class="rTips">'+tips+'</div>'+
   '<div class="rChoose">'+btn('solo','单人追影',duel?'':'chosen')+btn('duel','双人轮赛',duel?'chosen':'')+btn('board',icon('cup')+' 排行')+'</div>'+
   '<div class="rOptions"><div class="rLabel">选择航线 <small>'+track.grade+'　'+(track.index===3?track.name+'　':'')+track.length+' 米</small></div>'+
   '<div class="rSet">'+routes+'</div>'+
   '<div class="rLabel">选择纸舟 <small>'+(best?'最佳 '+points(best.score)+' 分':'尚无纪录')+'</small></div>'+
   '<div class="rSet rBoats">'+ships+'</div>'+
   '<p>'+boats[boat].detail+'</p></div>'+
   '<div class="rDo">'+btn('start',duel?'一号出发　→':'开始竞渡　→','rGo')+btn('rules','玩法')+'</div>'+
   '<div class="rFoot">'+(duel?'两人同舟同航线，轮流比赛，得分高者胜。':'<span class="rKey">'+controls+'</span><span class="rFinger">左右滑动或点箭头换道，点「乘风」加速。</span>')+'</div></div>')
  root.querySelectorAll('.rSet button,.rChoose button:not([data-race=board])').forEach(b=>b.setAttribute('aria-pressed',String(b.classList.contains('chosen'))))
 }
 function board(){
  if(playback)sound.race('lobby',track.theme)
  playback=null
  const rows=records.list(track)
  change('board',pane(track.name+' · 本机前五',
   (rows.length?'<table><thead><tr><th>排名</th><th>纸舟</th><th>连击</th><th>用时</th><th>得分</th><th>航迹</th></tr></thead><tbody>'+
    rows.map((r,i)=>'<tr><td>0'+(i+1)+'</td><td>'+boats[r.boat].name+'</td><td>'+r.best+'</td><td>'+fmt(r.ticks)+'</td><td>'+points(r.score)+'</td><td>'+btn('watch'+i,'回放')+'</td></tr>').join('')+
    '</tbody></table>':'<p>这条航线还没有成绩。第一次完赛后，你的纸舟会留在海面上，陪你跑下一场。</p>')+
    '<p>单人追影会回放本航线最高分的操作。单人和双人共用本机榜，同分时用时短者在前。回放不重复记分。</p>'+
    btn('lobby','返回码头','rGo')))
 }
 function rules(){
  change('rules',pane('逐灯指南','<p>纸舟自动前进。左右滑动、点箭头或按 A / D、方向键，每次换一条航道。按 Esc 或点暂停可以休息。</p>'+
   '<p><b>金灯 100 分，蓝灯 40 分。</b>每多连一盏，加分多 10，最多加 80。漏灯断连。先看下一排礁石，再决定追哪盏灯。</p>'+
   '<p><b>蓝灯补一格，最多四格。</b>按空格或点「乘风」用两格，提速 3 秒，每盏灯再加 80。撞礁时自动消耗护盾或一格能量，耗尽后再撞会减速并断连。</p>'+
   '<p>比基准用时 '+(track.length/track.pace).toFixed(1)+' 秒每早一秒抵达，多得 40 分。当前航线铜、银、金章分别需要 '+tiers.map(t=>points(t*track.count)).join('、')+' 分。</p>'+
   '<p>首次由领航舟陪跑，之后追逐本机最佳航迹。双人轮赛共用同一设备和纸舟，二号追逐一号。每日航线按北京时间零点更新。</p>'+
   btn('lobby','明白了','rGo')))
 }
 function cue(kind,value){
  const messages={boost:'乘风 · 每灯 +80',gold:'+'+value,blue:'+'+value+'　蓄力',hit:'撞礁 · 减速',guard:'护盾 · 保连',miss:'漏灯'}
  const n=runUI.note
  n.dataset.kind=kind
  n.textContent=messages[kind]
  n.hidden=false;noticeUntil=clock+.64
  view.flash(kind,v.x,clock)
  if(kind!=='miss')sound.raceCue(kind,v.combo)
 }
 function start(watch){
  if(!watch&&!first&&track.index===3)track=course(3)
  playback=watch?replay(track,watch,cue):null
  rate=1
  const best=records.list(track)[0]
  rival=first||(!playback&&!duel&&best)||pilot(track)
  rivalName=first?'一号':!playback&&!duel&&best?'最佳航迹':'领航舟'
  pace=replay(track,rival)
  v=playback?.v||voyage(track,boat,cue)
  carry=0;noticeUntil=0
  launch(playback?1:3)
 }
 function launch(count){
  remaining=count
  change('countdown',top('','')+
   '<div class="rMeters"><div><b id="rScore">0</b><span id="rCombo"></span></div><small id="rDelta"></small></div>'+
   '<div class="rLine"><div><span>'+(playback?'回放 · ':duel?(first?'二号':'一号')+' · ':'')+track.name+'</span><span id="rDist"></span></div><div class="rTravel"><i id="rProgress"></i><b id="rOther"></b></div></div>'+
   '<div id="rNote" hidden></div><div class="rStart" id="rStart"><b id="rCount">'+count+'</b><p>'+tips+'</p></div>'+
   '<div class="rSteer">'+btn('left',icon('left'),'rArrow')+
   btn('boost','<span>'+icon('wind')+'<strong id="rBoost">乘风</strong></span><span id="rFuel"><i></i><i></i><i></i><i></i></span>','rPower')+
   btn('right',icon('right'),'rArrow')+'</div><div id="rBuff"></div>')
  root.querySelector('.rTop').insertAdjacentHTML('beforeend','<button data-race="pause" class="rIcon" aria-label="暂停比赛">'+icon('pause')+'</button>')
  if(playback){
   root.querySelector('[data-race=boost]').disabled=true
   root.querySelector('[data-race=left]').outerHTML=btn('board','返回榜单','rReplay')
   root.querySelector('[data-race=right]').outerHTML=btn('rate',rate+'×','rReplay')
  }
  runUI=Object.fromEntries(['Score','Combo','Delta','Note','Dist','Progress','Other','Start','Count','Fuel','Boost','Buff'].map(k=>[k.toLowerCase(),find('r'+k)]))
  sound.raceCue('tick',0)
  update()
 }
 function update(){
  const ui=runUI
  text(ui.score,points(v.score))
  text(ui.combo,v.combo?'× '+v.combo+' 连':'')
  const diff=v.score-pace.v.score
  const gap=diff===0?'同分':(diff>0?'领先 ':'落后 ')+points(Math.abs(diff))
  text(ui.delta,playback?boats[v.boat].name+'　航迹回放':rivalName+' '+points(pace.v.score)+'　'+gap)
  if(playback)ui.other.hidden=true
  text(ui.dist,Math.round(v.distance)+' / '+track.length+' m')
  ui.progress.style.transform='scaleX('+v.distance/track.length+')'
  ui.other.style.left=100*pace.v.distance/track.length+'%'
  text(ui.boost,v.boost?'乘风 '+seconds(v.boost):v.energy<2?'需两格':'乘风')
  text(ui.buff,(v.guards?'护盾 × '+v.guards+'　':'')+seconds(v.ticks)+' s')
  ui.fuel.parentNode.classList.toggle('rReady',v.energy>=2&&!v.boost)
  Array.from(ui.fuel.children).forEach((pip,i)=>pip.classList.toggle('full',i<v.energy))
  if(clock>noticeUntil)ui.note.hidden=true
  sound.raceMix({progress:v.distance/track.length,combo:v.combo,boosting:v.boost>0})
 }
 function pause(){
  if(!['run','countdown'].includes(phase))return
  if(playback){
   change('pause',pane('暂停回放','<div class="rDo">'+btn('resume','继续回放','rGo')+btn('board','返回榜单')+'</div>'))
   return
  }
  change('pause',pane('暂停竞渡','<p>'+track.name+'　'+Math.round(v.distance)+' 米　'+points(v.score)+' 分</p>'+
   '<p>金灯抢分，蓝灯蓄力。双格乘风，单格挡礁。</p>'+
   '<div class="rDo">'+btn('resume','继续比赛','rGo')+btn('mute',sound.muted?'开声音':'静音')+'</div>'+
   '<div class="rDo">'+(duel?'':btn('start','重跑'))+btn('lobby','放弃本场')+btn('exit','回到旅途')+'</div>'))
 }
 function finish(){
  if(playback){
   change('finish',pane('回放结束','<div class="rTotal"><small>'+track.name+' · '+boats[v.boat].name+'</small><strong>'+points(v.score)+'</strong><span>最高 '+v.best+' 连　'+fmt(v.ticks)+'</span></div>'+btn('board','返回榜单','rGo')))
   return
  }
  const entry=result(v)
  newBest=records.add(track,entry)
  const grade=rank(v.score,track.count)
  const opponent=order(entry,rival)
  const outcome=duel&&!first?'一号完赛':opponent===0?'并列抵达':duel?(opponent<0?'二号获胜':'一号获胜'):opponent<0?'超越'+rivalName:'抵达终点'
  const compare=duel&&!first?'交给二号，沿同一条航线出发。':rivalName+' '+points(rival.score)+' 分 · '+fmt(rival.ticks)
  const hint=grade===3?'金章到手！':('距'+medals[grade+1]+'还差 '+points(tiers[grade]*track.count-v.score)+' 分。')
  const lead=duel&&!first?btn('next','二号出发　→','rGo'):btn('retry',duel?'再赛一轮':'再来一局','rGo')
  const advice=v.hits?'留一格能量，可以挡住下一处礁石。':v.energy>=2?'下次试试在最后一串灯前乘风。':'先追蓝灯，在密集的金灯前乘风。'
  change('finish',pane(outcome,'<div class="rTotal"><small>'+track.name+' · '+medals[grade]+(newBest?' · 本机新高':'')+'</small><strong>'+points(v.score)+'</strong><span>'+(duel?(first?'二号':'一号')+' · ':'')+boats[boat].name+'　'+fmt(v.ticks)+'</span></div>'+
   '<p class="rAgainst">'+compare+'</p><div class="rStats">'+
   [['金灯',v.gold],['蓝灯',v.blue],['最高连击',v.best],['乘风',v.bursts],['挡礁 / 撞礁',v.blocks+' / '+v.hits],['时间奖励','+'+v.bonus]].map(([k,d])=>'<span>'+k+'<b>'+d+'</b></span>').join('')+
   '</div><p>'+hint+advice+'</p>'+(!records.stored?'<p>浏览器未允许保存，成绩仅本次打开有效。</p>':'')+
   '<div class="rDo">'+lead+btn('lobby','回码头')+'</div>'+btn('exit','回到旅途','rHome')))
  sound.raceCue('finish',v.combo)
 }
 function command(key){
  if(phase==='run'&&!playback&&['left','right','boost'].includes(key)){
   v.input({left:-1,right:1,boost:0}[key]);update()
  }else if(key==='pause')pause()
  else if(key==='resume')launch(2)
  else if(key==='mute'){
   sound.toggleMute()
   const b=root.querySelector('[data-race=mute]')
   b.innerHTML=phase==='pause'?(sound.muted?'开声音':'静音'):icon(sound.muted?'mute':'sound')
  }else if(key==='exit')leave()
  else if(key==='start')start()
  else if(key==='next'){first=result(v);start()}
  else if(key==='retry'){first=null;start()}
  else if(key==='rules')rules()
  else if(key==='board')board()
  else if(key.startsWith('watch'))start(records.list(track)[+key.at(-1)])
  else if(key==='rate'){
   rate=rate===1?2:rate===2?.5:1
   root.querySelector('[data-race=rate]').textContent=rate+'×'
  }
  else if(key==='lobby')lobby()
  else if(key==='duel'||key==='solo'){duel=key==='duel';lobby()}
  else if(key.startsWith('course')){track=course(+key.at(-1));lobby()}
  else if(key.startsWith('boat')){boat=+key.at(-1);lobby()}
 }
 const steering=b=>b&&['left','right','boost'].includes(b.dataset.race)
 root.onclick=e=>{
  const b=e.target.closest('[data-race]')
  // Pointer actions already fired on contact. Keep keyboard and
  // accessibility activation (click detail 0).
  if(steering(b)&&e.detail)return
  if(b)command(b.dataset.race)
 }
 root.onpointerdown=e=>{
  if(phase!=='run'||playback||e.button!==0)return
  const b=e.target.closest('button')
  if(steering(b)){e.preventDefault();command(b.dataset.race);return}
  if(b)return
  swipe={x:e.clientX,id:e.pointerId}
  root.setPointerCapture(e.pointerId)
 }
 root.onpointermove=e=>{
  if(phase!=='run'||swipe?.id!==e.pointerId)return
  const d=e.clientX-swipe.x
  if(Math.abs(d)>Math.max(31,innerWidth*.085)){
   command(d<0?'left':'right');swipe.x=e.clientX
  }
 }
 root.onlostpointercapture=e=>{if(e.pointerId===swipe?.id)swipe=null}
 window.addEventListener('keydown',e=>{
  if(!phase||e.altKey||e.ctrlKey||e.metaKey)return
  // In particular, keep Space from triggering the story's train shutter.
  e.stopImmediatePropagation()
  if(e.code==='Tab'||e.code==='Enter'&&root.contains(e.target)&&e.target.closest('button'))return
  e.preventDefault()
  if(e.repeat)return
  if(e.code==='KeyO'){if(root.querySelector('[data-race=mute]'))command('mute');return}
  if(e.code==='Escape'||e.code==='KeyP'){
   if(phase==='pause')launch(2)
   else if(phase==='lobby')leave()
   else if(phase==='run'||phase==='countdown')pause()
   else lobby()
   return
  }
  if(phase==='run'){
   const key={KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right',Space:'boost',ShiftLeft:'boost'}[e.code]
   if(key)command(key)
  }else if(e.code==='Enter')root.querySelector('.rGo')?.click()
 },true)
 window.addEventListener('blur',pause)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
 function frame(ms,resized){
  if(document.hidden)return
  if(!resized&&prior!==undefined&&['pause','finish','board','rules'].includes(phase))return
  const dt=prior===undefined?0:Math.min(.25,Math.max(0,(ms-prior)/1000))
  prior=ms
  const preview=['lobby','rules','board'].includes(phase)
  if(preview||phase==='run'||phase==='countdown')clock+=dt
  if(phase==='countdown'){
   const prev=Math.ceil(remaining)
   remaining-=dt
   if(remaining<=0){
    phase=root.dataset.phase='run'
    sound.race('run');sound.raceCue('go',0)
    runUI.start.hidden=true
   }else if(prev!==Math.ceil(remaining)){
    text(runUI.count,String(Math.ceil(remaining)))
    sound.raceCue('tick',0)
   }
  }else if(phase==='run'){
   carry+=dt*60*rate
   while(carry>=1&&!v.done){
    if(playback)playback.step()
    else v.tick()
    pace.step();carry--
   }
   update()
   if(v.done)finish()
  }
  view.draw({track,v,other:playback?null:pace?.v,time:clock,dt,boat:playback?v.boat:boat,preview,reduced:reduced.matches})
 }
 return {get active(){return !!phase},open,frame}
}
