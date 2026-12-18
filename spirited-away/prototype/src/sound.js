import {lines} from './script.js'
import {createLanternScore} from './score.js'

const songs={
 summer:'那个夏天',path:'通道',boy:'白龙少年',river:'那一天的河川',
 abyss:'无底洞',rail:'第六站',waltz:'千寻的圆舞曲'
}
const score={
 summer:'stone tunnel stall warn',
 path:'pigs flood coal furnace work lift ask contract down',
 boy:'breath sneak stairs bathDoor token water thorn pull',
 river:'garden rice invite lamp tea weave tie sky',
 abyss:'banquet paper baby drop heal ticket backHall release depart',
 rail:'boat board train',
 waltz:'fly remember pens trial cheer bye return car end'
}
const scene={passage:'summer',bank:'summer',market:'path',bridge:'boy',hall:'boy',office:'path',boiler:'path',boat:'rail',seat:'rail',side:'rail',marsh:'river',flight:'waltz',pen:'waltz'}
const tune=id=>Object.keys(score).find(k=>score[k].split(' ').includes(id))
const source=id=>window.__music?.[id]||(window.__assetRoot||'')+'audio/'+id+'.mp3'
const key='kohaku.audio.5'
const names={voice:'人物对白',task:'任务旁白',music:'背景音乐',effects:'互动音效'}
const defaults={voice:92,task:78,music:47,effects:57,muted:false}
const displayName={stone:'千寻',warn:'白龙',lift:'小玲',ask:'汤婆婆',work2:'锅炉爷爷',tea2:'钱婆婆'}
// These lines reveal an answer or describe the result of an action.
const afterSolution=new Set(['ask2','contract','contract2','heal','heal2','release'])
const safe=v=>Math.max(0,Math.min(1,v))
const clock=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')

export function createSound({$,openPanel,popup,panel}){
 const settings={...defaults}
 try{
  const user=JSON.parse(localStorage.getItem(key))
  for(const k in settings)if(typeof user?.[k]===typeof settings[k])settings[k]=user[k]
 }catch{}
 let unlocked=false,active='',selected='',pinned='',player=null,old=null,seq=0,taskId='',channel='',voiced=null
 let context,storyFX,lanterns,raceStage='',raceTheme=0
 const cap=$('caption'),badge=$('audioBtn')
 const gain=type=>settings.muted?0:safe(settings[type]/100)
 const persist=()=>{try{localStorage.setItem(key,JSON.stringify(settings))}catch{}}
 const currentSong=()=>pinned||selected
 function trackProgress(){
  const seek=$('trackSeek')
  if(!seek||!popup.open)return
  const duration=player?.duration,ready=Number.isFinite(duration)&&duration>0
  seek.disabled=!ready
  seek.max=ready?duration:1
  seek.value=ready?player.currentTime:0
  const time=ready?clock(player.currentTime)+' / '+clock(duration):'0:00 / --:--'
  if($('trackTime').textContent!==time)$('trackTime').textContent=time
 }
 const indicator=()=>{
  badge.classList.toggle('muted',settings.muted)
  badge.title=(settings.muted?'声音已关闭':'声音 · '+(songs[currentSong()]||'设置'))+'　O'
  badge.setAttribute('aria-label',badge.title)
  const m=$('muteGame')
  if(!m)return
  m.textContent=settings.muted?'开启声音':'全部静音'
  $('trackMode').textContent=(pinned?'单曲循环':'跟随场景')+(player?.paused?' · 暂停':'')
  $('trackNow').textContent=songs[currentSong()]||''
  panel.querySelectorAll('[data-song]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.song===pinned)))
  trackProgress()
 }
 function audioContext(){
  if(document.hidden)return
  try{
   if(!context){
    context=new (window.AudioContext||window.webkitAudioContext)()
    storyFX=context.createGain()
    storyFX.gain.value=raceStage?0:gain('effects')
    storyFX.connect(context.destination)
   }
   if(context.state!=='running')context.resume().catch(()=>{})
   return context
  }catch{}
 }
 // On devices with read-only media volume, route embedded and same-origin
 // tracks through the same unlocked Web Audio mixer as the race.
 const routed=new WeakMap()
 function volume(audio,value){
  let path=routed.get(audio)
  if(!path){
   try{audio.volume=value}catch{}
   if(Math.abs(audio.volume-value)<.001||!context||(!window.__music&&location.protocol==='file:'))return
   try{
    const src=context.createMediaElementSource(audio),level=context.createGain()
    src.connect(level).connect(context.destination)
    routed.set(audio,path={src,level})
   }catch{return}
  }
  path.level.gain.value=value
 }
 const level=audio=>routed.get(audio)?.level.gain.value??audio.volume
 function discard(audio){
  if(!audio)return
  audio.pause()
  const path=routed.get(audio)
  if(path){path.src.disconnect();path.level.disconnect();routed.delete(audio)}
 }
 function safePlay(a,failed){
  a?.play().catch(e=>{
   if(e.name==='NotAllowedError'&&(a===player||a===voiced)){
    $('wake').hidden=false
    indicator()
   }else if(e.name!=='AbortError')failed?.(e)
  })
 }
 function storeVolume(){
  persist()
  if(settings.muted)$('wake').hidden=true
  if(unlocked&&!settings.muted&&context?.state!=='running')audioContext()
  if(voiced)volume(voiced,gain(channel))
  if(!gain(channel))stop()
  if(!gain('music')){player?.pause();old?.pause()}
  else if(unlocked&&!raceStage&&!document.hidden&&player?.paused)safePlay(player)
  syncRaceAudio()
  indicator()
 }
 function toggleMute(){settings.muted=!settings.muted;storeVolume();return settings.muted}
 // Separate audio elements avoid decoding the entire score at once. A
 // shared transition timer also ducks both sides of an unfinished fade.
 function startMusic(){
  if(!unlocked||!currentSong()||document.hidden||raceStage)return
  if(active!==currentSong()){
   discard(old);old=player;active=currentSong()
   player=new Audio(source('bg_'+active));player.loop=true;volume(player,0)
   player.onplaying=indicator
  }
  if(gain('music')&&player.paused)safePlay(player,indicator)
  indicator()
 }
 function schedule(song){if(song&&song!==selected){selected=song;startMusic()}}
 let ticks=0
 setInterval(()=>{
  if(document.hidden)return
  if(raceStage)lanterns?.tick()
  if(++ticks%5===0)trackProgress()
  const target=raceStage?0:gain('music')*((voiced&&!voiced.paused) ? .246 : .96)
  if(old){
   const prev=level(old)
   volume(old,Math.max(0,prev-.021))
   if(!level(old)||level(old)>=prev){discard(old);old=null}
  }
  if(player&&!player.paused){
   const prev=level(player),d=target-prev
   if(Math.abs(d)>.001)volume(player,safe(prev+d*(d>0?.098:.27)))
   if(raceStage&&(level(player)<.004||level(player)>=prev))player.pause()
  }
 },50)
 function stop(){
  seq++
  if(voiced){voiced.onended=voiced.onerror=null;discard(voiced);voiced=null}
  cap.hidden=true
  panel.querySelectorAll('.speaking').forEach(el=>el.classList.remove('speaking'))
  channel=''
 }
 function speak(keys,mode,host=null){
  stop()
  const run=seq
  const next=i=>{
   if(seq!==run)return
   const k=keys[i],line=lines[k]
   const inCard=mode==='voice'&&host
   if(!line||raceStage||document.hidden||!unlocked||!gain(mode)||inCard&&!host.isConnected){stop();return}
   if(host)host.querySelectorAll('[data-say]').forEach(b=>b.classList.toggle('speaking',b.dataset.say===k))
   if(!host&&!popup.open){
    cap.hidden=false;cap.textContent=(mode==='task'?'':line[0]+'　')+line[1]
   }
   discard(voiced)
   const a=new Audio(source(k))
   channel=mode;voiced=a
   volume(a,gain(mode))
   a.onended=()=>{if(seq!==run)return;if(i+1<keys.length)setTimeout(()=>next(i+1),205);else stop()}
   const failed=()=>{
    if(seq!==run)return
    stop()
    if(host?.isConnected&&$('audioError'))$('audioError').textContent='当前音频不可用，仍可阅读字幕。'
   }
   a.onerror=failed
   safePlay(a,failed)
  }
  next(0)
 }
 function unlock(){
  if(!settings.muted&&context?.state!=='running')audioContext()
  if(unlocked&&$('wake').hidden)return
  const first=!unlocked
  unlocked=true
  $('wake').hidden=true
  if(raceStage){syncRaceAudio();return}
  startMusic()
  if(first&&taskId&&!popup.open)speak(['t_'+taskId],'task')
  else if(voiced&&gain(channel))safePlay(voiced)
 }
 // A touch pointerdown may precede user activation. Retry on release or a
 // later gesture after a browser interruption or an autoplay rejection.
 for(const evt of ['pointerdown','pointerup','keydown'])window.addEventListener(evt,unlock,true)
 function syncRaceAudio(){
  if(raceStage&&!lanterns&&unlocked&&!settings.muted&&audioContext())lanterns=createLanternScore(context)
  if(storyFX)storyFX.gain.value=raceStage?0:gain('effects')
  if(lanterns){
   lanterns.levels(gain('music'),gain('effects'))
   lanterns.transition(raceStage||'exit',raceTheme)
   lanterns.tick()
  }
 }
 function race(stage,theme=raceTheme){
  if(stage===raceStage&&theme===raceTheme)return
  raceTheme=theme
  if(!raceStage&&stage!=='exit')stop()
  raceStage=stage==='exit'?'':stage
  syncRaceAudio()
  if(!raceStage)startMusic()
 }
 function sfx(name='bell',ratio=1){
  if(!unlocked||!gain('effects')||raceStage||!audioContext())return
  try{
   const t=context.currentTime
   const chord=name==='ok'?[587.33,739.99,880]:name==='miss'?[246.94,196]:[659.25,987.77]
   chord.forEach((f,i)=>{
    const a=context.createOscillator(),g=context.createGain(),when=t+i*.086
    a.type=name==='miss'?'triangle':'sine'
    a.frequency.value=f*(Number.isFinite(ratio)?Math.max(.25,Math.min(3,ratio)):1)
    a.connect(g);g.connect(storyFX)
    g.gain.setValueAtTime(.0001,when);g.gain.exponentialRampToValueAtTime(.115,when+.012);g.gain.exponentialRampToValueAtTime(.0001,when+.83)
    a.start(when);a.stop(when+.86)
   })
  }catch{}
 }
 function task(id,mode){
  taskId=id
  schedule(tune(id)||scene[mode])
  if(unlocked){
   const extra=['sneak','lamp','return','pens'].includes(id)?[id]:[]
   if(extra.length&&gain('voice'))speak([id],'voice')
   else speak(['t_'+id],'task')
  }
 }
 function dialogue(id,host){
  const keys=[id,id+'2'].filter(k=>lines[k])
  if(!keys.length)return
  const before=keys.filter(k=>!afterSolution.has(k)),after=keys.filter(k=>afterSolution.has(k))
  const text=host.querySelector('p')
  const details=document.createElement('details')
  details.className='account'
  details.innerHTML='<summary>回看这段经过</summary>'
  if(before.length){text.replaceWith(details);details.appendChild(text)}
  else text.classList.add('question')
  const area=document.createElement('div');area.className='dialogue'
  const show=k=>{
   const b=document.createElement('button'),[who,words]=lines[k]
   b.dataset.say=k;b.type='button';b.title='重听这句'
   b.innerHTML='<b>'+who+'</b><span>'+words+'</span><i aria-hidden="true">▶</i>'
   b.onclick=()=>{if(b.classList.contains('speaking'))stop();else speak([k],'voice',area)}
   area.insertBefore(b,area.querySelector('.voiceEnable'))
  }
  before.forEach(show)
  if(before.length)details.before(area)
  if(settings.muted||!settings.voice){
   const button=document.createElement('button')
   button.className='voiceEnable';button.textContent='开启对白声音'
   button.onclick=()=>{
    settings.muted=false;settings.voice=settings.voice||defaults.voice
    storeVolume();button.remove()
    speak([...area.querySelectorAll('[data-say]')].map(el=>el.dataset.say),'voice',area)
   }
   area.append(button)
  }
  if(before.length)speak(before,'voice',area)
  if(after.length)return ()=>{
   if(!before.length)text.replaceWith(area)
   after.forEach(show)
   speak(after,'voice',area)
   popup.scrollTop=0
  }
 }
 const repeat=()=>{if(taskId)speak(['t_'+taskId],'task')}
 function settingsPage(){
  stop()
  openPanel('声音与配乐','<div class="musicBar"><div><small id="trackMode"></small><h3 id="trackNow"></h3></div><button id="muteGame"></button>'+
    '<div class="playhead"><input type="range" id="trackSeek" step=".1" min="0" max="1" value="0" aria-label="播放进度"><span id="trackTime"></span></div></div>'+
    '<div class="playlist" role="group" aria-label="选曲"><button data-song="">随剧情</button>'+
      Object.entries(songs).map(([id,title])=>'<button data-song="'+id+'">'+title+'</button>').join('')+'</div>'+
    '<div class="audioMix"><div class="faders">'+Object.entries(names).map(([k,n])=>'<label>'+n+'<input data-volume="'+k+'" type="range" min="0" max="100" value="'+settings[k]+'"><output>'+settings[k]+'</output></label>').join('')+'</div>'+
    '<h4>角色试听</h4><div class="cast">'+Object.entries(displayName).map(([k,n])=>'<button data-say="'+k+'">▷　'+n+'</button>').join('')+'</div></div>'+
    '<div class="soundBtns">'+(taskId?'<button id="playTask">重听本次任务</button>':'')+'<button id="playStop">停止朗读</button><button id="resetLevels">恢复音量</button></div>'+
    '<p class="small" id="audioError">点歌后单曲循环，选「随剧情」恢复换曲。灯赛配乐《逐灯》随进度变化。对白与提示为合成音。</p>')
  popup.classList.add('audioPage')
  indicator()
  $('muteGame').onclick=toggleMute
  $('trackSeek').oninput=e=>{if(player&&Number.isFinite(player.duration))player.currentTime=Number(e.target.value)}
  panel.querySelectorAll('[data-song]').forEach(b=>b.onclick=()=>{
   pinned=b.dataset.song
   startMusic()
  })
  panel.querySelectorAll('[data-volume]').forEach(sl=>{
   const k=sl.dataset.volume
   sl.oninput=()=>{settings[k]=Number(sl.value);sl.nextElementSibling.value=sl.value;settings.muted=false;storeVolume()}
   sl.onchange=()=>{if(k==='effects')sfx('bell');if(k==='voice')speak(['stone'],'voice',panel);if(k==='task')repeat()}
  })
  if($('playTask'))$('playTask').onclick=repeat
  $('playStop').onclick=stop
  $('resetLevels').onclick=()=>{Object.assign(settings,defaults);storeVolume();settingsPage()}
  panel.querySelectorAll('[data-say]').forEach(b=>b.onclick=()=>{
   if(b.classList.contains('speaking')){stop();return}
   settings.muted=false;settings.voice=settings.voice||92;storeVolume()
   const slider=panel.querySelector('[data-volume="voice"]')
   slider.value=settings.voice;slider.nextElementSibling.value=settings.voice
   speak([b.dataset.say],'voice',panel)
  })
 }
 // A close event can arrive one task late, after the next voice began.
 // Only stop playback belonging to the dialog that actually disappeared.
 let tied=false
 const sync=()=>{tied=popup.open}
 const observer=new MutationObserver(()=>{
  if(!popup.open&&tied)stop()
  sync()
 })
 observer.observe(popup,{attributes:true,attributeFilter:['open']})
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden){player?.pause();old?.pause();voiced?.pause();context?.suspend().catch(()=>{})}
  else if(unlocked){
   if(!settings.muted)audioContext()
   if(raceStage)syncRaceAudio()
   else{startMusic();if(voiced&&gain(channel))safePlay(voiced)}
  }
 })
 function panelChanged(){stop();tied=false}
 const panelDone=()=>{if(!popup.open&&tied)stop();sync()}
 badge.onclick=settingsPage;indicator()
 if(settings.muted)$('wake').hidden=true
 $('wake').onclick=unlock
 return {task(id,mode){tied=false;task(id,mode)},dialogue,stop,sfx,settingsPage,repeat,panelDone,panelChanged,
  race,raceMix(state){lanterns?.mix(state)},raceCue(name,combo){if(!document.hidden)lanterns?.cue(name,combo)},
  toggleMute,get muted(){return settings.muted},
  finalLine(){speak(['end'],'voice',panel)},
  tour(mode){taskId='';stop();schedule(scene[mode])}}
}
