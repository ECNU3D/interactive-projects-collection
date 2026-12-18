// Private offline MIDI audition. No network, SoundFont or recorded samples.
import {scores} from './notes.js'
export {arrangements,arrangementCredits} from './notes.js'

const RATE=24000, TAU=2*Math.PI, TABLE=2048, POLYPHONY=28
const db=n=>10**(n/20)
const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x))
// Relative level, attack, decay, sustain, release, ensemble amount, partials.
// Piano, electric piano, celesta, marimba, harp, guitar, bass, low strings,
// violins, reed, flute, brass, lead, choir and timpani.
const voices=[
  [1.06,.003,.93,.31,.36,.04,[1,.47,.22,.13,.068,.034,.022,.017,.009]],
  [.95,.006,.72,.42,.28,.09,[1,.26,.23,.04,.076,.018,.012]],
  [.69,.003,.53,.18,.39,.02,[1,.37,.025,.11,.012,.04]],
  [.70,.003,.25,.08,.21,0,[1,.041,.04,.33,.012,.009,.013,.055]],
  [.88,.003,.41,.23,.31,.035,[1,.54,.31,.09,.04,.033,.01]],
  [.76,.004,.37,.30,.15,.035,[1,.59,.22,.23,.042,.13,.067,.028,.025]],
  [1.44,.005,.20,.72,.10,.01,[1,.64,.39,.16,.17,.07,.038,.016]],
  [1.0,.024,.21,.83,.19,.15,[1,.62,.48,.34,.29,.21,.085,.084,.071,.04]],
  [.83,.043,.21,.84,.245,.32,[1,.5,.34,.36,.24,.21,.13,.087,.13,.043,.022]],
  [.96,.017,.16,.79,.13,.035,[1,.12,.4,.08,.16,.04,.06,.02]],
  [1.04,.026,.26,.86,.19,.045,[1,.26,.094,.056,.011,.012]],
  [.92,.026,.19,.74,.16,.08,[1,.52,.41,.20,.154,.11,.054,.035]],
  [.99,.014,.18,.77,.19,.095,[1,.33,.16,.08,.092,.045,.024]],
  [.68,.078,.42,.79,.39,.35,[1,.29,.13,.17,.12,.05,.028]],
  [1.38,.004,.31,.10,.34,.02,[1,.88,.25,.36,.06,.014]],
]
const drumLevel=[1.65,1.03,.45,.43,.36,.80,.49,.30]
const drumDuration=[.36,.26,.093,.76,.082,.27,.11,.59]
// Relative trims measured at three sections per score, before Score.musicBus.
const levels={
  B04:1,B01:5.2,B14:-1.1,B22:2.3,B26:-4.1,B27:2.2,B28:-.4,
  B30:3.9,B32:1.1,B41:-1.6,B42:2.4,B43:-.5,B48:-.1,B16:-3,
}

function tableFor(partials,hz){
  const out=new Float32Array(TABLE)
  let power=0
  for(let k=1;k<=partials.length;k++){
    // Spectral roll-off leaves room for upwards resampling.
    const a=partials[k-1]*clamp((7850-k*hz)/2850,0,1)
    if(!a)continue
    power+=a*a
    for(let i=0;i<TABLE;i++)out[i]+=a*Math.sin(i*TAU*k/TABLE+k*k*.61)
  }
  const scale=.53/Math.sqrt(power||1)
  for(let i=0;i<TABLE;i++)out[i]*=scale
  return out
}

function randomSource(seed){
  return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0; return seed/2147483648-1}
}

function melodicSample(c,kind,base){
  // Each root is an integer number of cycles per second. The one-second
  // loop includes a slowly detuned pair, with a non-repeating transient.
  const hz=55*2**((base-33)/12), profile=voices[kind]
  const table=tableFor(profile[6],hz), mix=profile[5]
  const result=c.createBuffer(1,Math.round(RATE*1.2),RATE)
  const channel=result.getChannelData(0), noise=randomSource(kind*431+base)
  const pluck=kind<=6 || kind===14, air=kind===9||kind===10||kind===13
  const thud=kind===14, speed=TABLE*hz/RATE
  const drift=kind===8||kind===13?2:1
  let last=0, transient=1
  const envelope=Math.exp(-1/(RATE*(pluck?.022:.037)))
  for(let i=0;i<channel.length;i++){
    const phase=i*speed, detune=i*drift*TABLE/RATE
    const unison=(table[Math.floor(phase+detune+310)&2047]
                  +table[Math.floor(phase-detune+640)&2047])*.6
    let v=(table[Math.floor(phase)&2047]+mix*unison)/(1+mix*.36)
    if(i<RATE*.2){
      const n=noise()
      if(pluck)v+=transient*((n-last)*(thud?.16:.026)+.18*table[Math.floor(phase*2.008)&2047])
      else if(air)v+=transient*n*.038
      else v+=transient*n*.012
      last=n
      transient*=envelope
    }
    channel[i]=v
  }
  return result
}

function percussion(c,kind){
  const length=drumDuration[kind]
  const result=c.createBuffer(1,Math.round(RATE*length),RATE)
  const samples=result.getChannelData(0), noise=randomSource(17021+kind)
  let low=0,prev=0
  for(let i=0;i<samples.length;i++){
    const t=i/RATE, n=noise()
    low+=.19*(n-low)
    const hiss=n-prev
    prev=n
    let v
    switch(kind){
      case 0:v=.83*Math.sin(TAU*(52*t+3.4*(1-Math.exp(-t*36))))*Math.exp(-13*t)
                 +.14*n*Math.exp(-180*t);break
      case 1:v=(n-low)*.64*Math.exp(-22*t)+.49*Math.sin(TAU*183*t)*Math.exp(-28*t);break
      case 2:v=.62*hiss*Math.exp(-48*t);break
      case 3:v=(.29*hiss+.21*(n-low)+.04*Math.sin(TAU*4307*t))*Math.exp(-6.8*t);break
      case 4:v=.44*hiss*Math.min(1,t*200)*Math.exp(-40*t);break
      case 5:v=(.75*Math.sin(TAU*(153*t+.68*(1-Math.exp(-t*67))))+.17*low)*Math.exp(-18*t);break
      case 6:v=(.52*Math.sin(TAU*843*t)+.46*n)*Math.exp(-64*t);break
      default:v=(.41*Math.sin(TAU*3112*t)+.17*Math.sin(TAU*5139*t))*Math.exp(-9*t)
    }
    samples[i]=v*Math.min(1,i/18,(samples.length-i)/100)
  }
  return result
}

function unpack(id){
  const [length,encoded]=scores[id], text=atob(encoded)
  let i=0,ms=0
  const integer=()=>{
    let q=0,shift=0,b
    do {b=text.charCodeAt(i++);q|=(b&127)<<shift;shift+=7} while(b&128)
    return q
  }
  const notes=[]
  while(i<text.length){
    ms+=integer()
    const duration=integer(), pitch=text.charCodeAt(i++), amp=text.charCodeAt(i++), mix=text.charCodeAt(i++)
    notes.push({at:ms/1000,len:duration/1000,pitch,amp:amp/100,kind:mix>>3,pan:mix&7})
  }
  return {length:length/1000,notes}
}

function sample(bank,c,kind,pitch){
  const kit=kind>=15
  const base=kit?0:clamp(33+12*Math.round((pitch-33)/12),33,105)
  const key=128*kind+base
  let buf=bank.get(key)
  if(!buf){
    buf=kit?percussion(c,kind-15):melodicSample(c,kind,base)
    bank.set(key,buf)
  }
  return [buf,base]
}

function strike(bank,part,n,t){
  const {c,voices:active}=part, {kind,pitch,len}=n
  const kit=kind>=15
  const [buf,base]=sample(bank,c,kind,pitch)
  const src=c.createBufferSource(), gain=c.createGain(), env=gain.gain
  src.buffer=buf
  src.connect(gain).connect(part.pans[n.pan])
  let end
  if(kit){
    const rate=kind===20 ? 2**((pitch-52)*.046) : kind===18 && pitch===46 ? 1.48 : 1
    src.playbackRate.value=rate
    end=t+buf.duration/rate
    env.value=n.amp*drumLevel[kind-15]
  }else{
    const [level,attack,decay,sustain,release]=voices[kind]
    src.loop=true
    src.loopStart=.2; src.loopEnd=1.2
    src.playbackRate.value=2**((pitch-base)/12)
    if(len>.30 && [7,8,9,10,12,13].includes(kind)){
      src.detune.setValueAtTime(0,t+.16)
      for(let q=.22,depth=4;q<Math.min(4.5,len);q+=.093,depth=-depth)
        src.detune.linearRampToValueAtTime(depth,t+q)
    }
    const peak=n.amp*level*clamp(1.14-(pitch-52)*.011,.47,1.32)
    const a=Math.min(attack,len*.52), hold=Math.max(a+.005,len)
    const d=Math.min(decay,hold-a), sustainLevel=peak*sustain**(d/decay)
    const tail=kind<7?Math.min(release,.15+hold*.76):Math.min(release,.10+hold*.53)
    end=t+hold+tail
    env.setValueAtTime(0,t)
    env.linearRampToValueAtTime(peak,t+a)
    env.exponentialRampToValueAtTime(sustainLevel,t+a+d)
    const natural=kind<6 || kind===14
    if(hold>a+d+.0001){
      env.exponentialRampToValueAtTime(natural?sustainLevel*Math.exp(-(hold-a-d)*1.13):sustainLevel,t+hold)
    }
    env.exponentialRampToValueAtTime(.000003,end)
  }
  // Cap sounding notes on the audio timeline, including pedal and release tails.
  // On overload prefer stealing a voice that has already entered its release.
  for(let j=active.length-1;j>=0;j--)if(active[j].end<=t)active.splice(j,1)
  if(active.length>=POLYPHONY){
    let index=0
    for(let j=1;j<active.length;j++)if(active[j].end<active[index].end)index=j
    const old=active.splice(index,1)[0]
    const g=old.gain.gain
    if(g.cancelAndHoldAtTime)g.cancelAndHoldAtTime(t)
    else g.cancelScheduledValues(t)
    g.setTargetAtTime(0,t,.004)
    old.src.stop(t+.018)
  }
  active.push({src,gain,end})
  src.start(t)
  src.stop(end+.004)
}

function ensemble(score,id,track){
  const c=score.ctx, bus=c.createGain(), tone=c.createBiquadFilter()
  tone.type='lowpass';tone.frequency.value=7350;tone.Q.value=-3
  tone.connect(bus).connect(score.musicBus)
  const pans=[]
  for(let k=0;k<7;k++){
    if(!c.createStereoPanner){pans.push(tone);continue}
    const pan=c.createStereoPanner()
    pan.pan.value=(k-3)*.19; pan.connect(tone)
    pans.push(pan)
  }
  // Only close, quiet reflections here. The score bus supplies the longer room.
  const early=c.createDelay(.1), reflection=c.createGain()
  early.delayTime.value=.038; reflection.gain.value=.085
  tone.connect(early).connect(reflection).connect(bus)
  const origin=c.currentTime+.046
  bus.gain.setValueAtTime(0,c.currentTime)
  bus.gain.linearRampToValueAtTime(.079*db(levels[id]||0),origin+.28)
  return {c,id,bus,pans,voices:[],origin,index:0,...track}
}

function dispose(part){
  if(!part)return
  clearTimeout(part.cleanup)
  part.bus.disconnect()
  for(const voice of part.voices) {
    try{voice.src.stop()}catch{ /* already ended */ }
    voice.gain.disconnect()
  }
  part.voices.length=0
}

export class Arranged {
  constructor(score){
    this.score=score
    this.id=null
    this.bank=new Map()
    this.part=null
    this.outgoing=null
  }

  play(id){
    const {ctx:c,musicBus}=this.score
    if(!c || !musicBus || c.state==='closed' || !Object.prototype.hasOwnProperty.call(scores,id))return false
    if(this.id===id && this.part?.c===c)return true
    this.stop()
    this.id=id
    this.part=ensemble(this.score,id,unpack(id))
    this.clock=setInterval(()=>this._tick(),55)
    this._tick()
    return true
  }

  _tick(){
    const part=this.part
    if(!part)return
    if(part.c.state==='closed'||part.c!==this.score.ctx){this.stop();return}
    if(this.score.paused||this.score.enabled===false||part.c.state!=='running')return
    const now=part.c.currentTime
    if(!part.started){
      part.origin=Math.max(part.origin,now+.024)
      part.started=true
    }
    this._queue(part,now,now+.215)
  }

  _queue(part,now,until){
    const {notes,length}=part
    // Skip stale events after a tab stall without skipping the next downbeat.
    if(now>=part.origin+length){
      part.origin+=Math.floor((now-part.origin)/length)*length
      part.index=0
    }
    while(true){
      const n=notes[part.index], at=part.origin+n.at
      if(at>=until)break
      if(at>=now-.014)strike(this.bank,part,n,Math.max(now+.002,at))
      if(++part.index===notes.length){part.index=0;part.origin+=length}
    }
  }

  stop(){
    clearInterval(this.clock)
    this.clock=null
    const old=this.part
    this.id=null
    this.part=null
    if(!old)return
    dispose(this.outgoing)
    this.outgoing=null
    if(old.c.state!=='running'){dispose(old);return}
    const t=old.c.currentTime, g=old.bus.gain
    if(g.cancelAndHoldAtTime)g.cancelAndHoldAtTime(t)
    else {const current=g.value;g.cancelScheduledValues(t);g.setValueAtTime(current,t)}
    g.linearRampToValueAtTime(0,t+.29)
    this.outgoing=old
    old.cleanup=setTimeout(()=>{
      dispose(old)
      if(this.outgoing===old)this.outgoing=null
    },380)
  }
}
