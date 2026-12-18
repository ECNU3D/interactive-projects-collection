// 《逐灯》 · compound duple time. Each column is an eighth note,
// 0 holds the previous note and -1 leaves a breath in the flute line.
const bars=[
 // bass / broken chord       flute
 [38,[57,62,66,69], [74, 0,76,78, 0,81]],
 [35,[54,59,62,69], [83, 0, 0,81,78, 0]],
 [31,[55,59,62,69], [76, 0,74,71, 0,74]],
 [33,[52,57,62,66], [69, 0, 0,-1,69,71]],
 [42,[57,62,66,69], [74, 0, 0,78, 0,76]],
 [40,[55,59,62,67], [74,71, 0,67, 0,69]],
 [31,[55,59,64,69], [71, 0,74,76, 0, 0]],
 [33,[52,57,61,64], [69, 0, 0,-1,76,78]],
 [35,[54,59,62,69], [81, 0,83,86, 0, 0]],
 [31,[55,59,62,67], [83, 0,81,79, 0,74]],
 [42,[57,62,66,69], [78, 0,81,86, 0,81]],
 [40,[55,59,62,67], [83, 0, 0,79,76, 0]],
 [31,[55,59,64,69], [74, 0,76,79, 0,81]],
 [35,[54,59,62,66], [78, 0,74,71, 0, 0]],
 [33,[52,57,62,69], [69, 0,71,76, 0,78]],
 [38,[57,62,66,71], [74, 0, 0, 0,-1,69]]
]
const pentatonic=[74,76,78,81,83,86,88,90]
const hz=note=>440*2**((note-69)/12)
// Each waterway begins at a different phrase of the same round.
const scenes=[
 {transpose:0,tempo:96,first:0},
 {transpose:-2,tempo:92,first:8},
 {transpose:3,tempo:103,first:4}
]

export function createLanternScore(ctx){
 const bus=(dest,value=1)=>{
  const node=ctx.createGain()
  node.gain.value=value;node.connect(dest)
  return node
 }
 const music=bus(ctx.destination,0),effects=bus(ctx.destination,0)
 // A pair of quiet, staggered reflections puts the strings behind the dry
 // pickup sounds. Both taps sit before the music fader, including on mute.
 const room=bus(music)
 let band=bus(room)
 for(const side of [-1,1]){
  const echo=ctx.createDelay(),pan=ctx.createStereoPanner?.()
  echo.delayTime.value=side<0?.215:.409
  room.connect(echo)
  if(pan){pan.pan.value=side*.8;echo.connect(pan)}
  ;(pan||echo).connect(bus(music,side<0?.18:.11))
 }
 const wave=partials=>ctx.createPeriodicWave(new Float32Array(partials.length),Float32Array.from(partials))
 const timbres={
  harp:wave([0,1,.43,.19,.05,.07,.024]),
  bass:wave([0,1,.33,.17,.065]),
  flute:wave([0,1,.21,.045,.058]),
  string:wave([0,1,.49,.29,.18,.12,.11,.076,.04,.03]),
  bell:wave([0,1,.06,.27,0,.08])
 }
 // A filtered noise burst is shared by brushes, spray and drum attacks.
 const spray=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate),samples=spray.getChannelData(0)
 let seed=842,wind=0
 for(let i=0;i<samples.length;i++){
  seed=(seed*16807)%2147483647
  samples[i]=wind=.63*wind+.37*(seed/1073741824-1)
 }
 let stage='exit',step=0,when=0,progress=0,combo=0,boosting=false
 let musicLevel=0,effectsLevel=0,scene=scenes[0]
 function levels(m,e){
  musicLevel=m;effectsLevel=e
  const quiet=stage==='pause'||stage==='exit'
  music.gain.setTargetAtTime(quiet?0:m,ctx.currentTime,.025)
  effects.gain.setTargetAtTime(quiet?0:e,ctx.currentTime,.012)
 }
 function transition(next,theme){
  const choice=scenes[theme]||scene
  if(next===stage&&choice===scene)return
  scene=choice
  // The previous phrase falls away even if the player changes course and
  // therefore key several times in quick succession.
  band.gain.setTargetAtTime(0,ctx.currentTime,.056)
  band=bus(room)
  if(next==='lobby'||next==='finish'||next==='countdown'&&stage!=='pause')step=0
  if(next==='run')step=progress?step-step%6:0
  if(next==='lobby'||next==='countdown'){progress=combo=0;boosting=false}
  stage=next
  const intro=stage==='finish'?1.55:stage==='lobby'?.26:.025
  when=ctx.currentTime+intro
  levels(musicLevel,effectsLevel)
 }
 function mix(state){
  progress=state.progress;combo=state.combo;boosting=state.boosting
 }
 function play(type,key,t,volume,length,output=band){
  const amp=bus(output,0)
  let src
  if(type==='spray'){
   src=ctx.createBufferSource();src.buffer=spray
   src.playbackRate.value=key
  }else{
   src=ctx.createOscillator()
   if(type!=='drum')key+=scene.transpose
   if(timbres[type])src.setPeriodicWave(timbres[type])
   src.frequency.setValueAtTime(hz(key),t)
   if(type==='drum')src.frequency.exponentialRampToValueAtTime(hz(key-19),t+length*.48)
   if(type==='flute'){
    src.detune.setValueAtTime(-18,t)
    src.detune.linearRampToValueAtTime(0,t+.046)
    for(let u=.13;u<length;u+=.096)src.detune.linearRampToValueAtTime(7*Math.sin(u*32),t+u)
   }
  }
  const held=type==='flute'||type==='bass'||type==='string'
  const attack=type==='string'?.32:held?.047:type==='spray'?.018:.006
  amp.gain.setValueAtTime(0,t)
  amp.gain.linearRampToValueAtTime(volume,t+attack)
  if(held)amp.gain.linearRampToValueAtTime(volume*.68,t+length*.74)
  amp.gain.exponentialRampToValueAtTime(.0001,t+length)
  src.connect(amp)
  src.start(t);src.stop(t+length+.005)
 }
 function beat(index,t,unit){
  const run=stage==='run',bar=Math.floor(index/6)+scene.first,i=index%6
  const [bass,chord,melody]=bars[bar%bars.length]
  const closing=run&&progress>.73,answer=Math.floor(index/(6*bars.length))%2
  if(i===0){
   play('bass',bass,t,.113,unit*6.2)
   play('harp',bass+12,t,.102,unit*6)
   if(!run||closing)play('harp',chord[2]+12,t+.012,.065,unit*5)
   if(!run||progress>.17){
    play('string',chord[0]-.046,t,.054,unit*7.4)
    play('string',chord[1]+.038,t+.037,.044,unit*7.1)
   }
  }
  const string=chord[(bar%2?[0,1,3,2,1,3]:[0,2,1,3,2,1])[i]]
  if(run||i!==2&&i!==5)play('harp',string,t+(i%3===1?.012:0),i%3?.098:.133,unit*4.3)
  if(melody[i]>0){
   let n=1
   while(melody[i+n]===0)n++
   if(answer&&bar%4<2){
    play('harp',melody[i],t,.14,unit*5)
    if(i%3===0)play('flute',chord[3-i/3],t+.025,.093,unit*3.4)
   }else if(run||bar%4>=2)play('flute',melody[i],t+.008,.114,unit*(n+.35))
   else play('bell',melody[i],t,.071,unit*4.2)
  }
  if(!run)return
  if(i%3===0)play('drum',i?53:49,t,i?.114:.18,.36)
  if(i===3||progress>.24&&i%3===2)play('spray',i===3?.62:1.6,t,.048,.15)
  if(combo>=3&&i%3===1)play('bell',string+24,t,.056,.58)
  if(boosting||closing){
   play('harp',string+12,t+unit*.5,.068,.37)
   if(i===5)play('drum',57,t+unit*.5,.09,.14)
  }
 }
 // Schedule against the audio clock, independent of rendering frequency.
 // Skip missed notes instead of playing them all at once after a stall.
 function tick(){
  if(!musicLevel||!['lobby','run','finish'].includes(stage)||ctx.state!=='running')return
  const now=ctx.currentTime,unit=20/(stage==='run'?scene.tempo+12*progress:scene.tempo*.76)
  if(when<now){
   const missed=Math.ceil((now-when)/unit)
   step+=missed;when+=missed*unit
  }
  while(when<=now+.21){beat(step++,when,unit);when+=unit}
 }
 function cue(name,chain=0){
  if(!effectsLevel||stage==='exit'||stage==='pause')return
  const t=ctx.currentTime+.005
  const fx=(type,key,volume,len,delay=0)=>play(type,key,t+delay,volume,len,effects)
  const arpeggio=(keys,spacing,volume)=>keys.forEach((k,i)=>fx('bell',k,volume,.61,i*spacing))
  switch(name){
   case 'gold': {
    const pitch=pentatonic[Math.min(pentatonic.length-1,Math.max(0,chain-1))]
    fx('harp',pitch-12,.16,.43);fx('bell',pitch,.135,.56,.02)
    break
   }
   case 'blue':arpeggio([88,81,78],.047,.12);break
   case 'hit':fx('drum',57,.28,.42);fx('spray',.48,.24,.45);break
   case 'guard':arpeggio([66,74,81,86],.059,.12);break
   case 'boost':fx('spray',.76,.19,.69);arpeggio([62,69,74,78,81],.048,.097);break
   case 'tick':fx('harp',74,.19,.29);fx('drum',57,.12,.14);break
   case 'go':fx('drum',50,.21,.41);arpeggio([69,74,81],.071,.14);break
   case 'finish':
    fx('spray',.6,.14,.84);fx('bass',38,.19,1.74)
    arpeggio([62,66,69,74,78,81,86],.099,.124)
    fx('harp',74,.17,1.14,.58)
    break
  }
 }
 return {transition,levels,mix,tick,cue}
}
