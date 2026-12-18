import {arenaMusic} from './arenaMusic.js';

// Original eighth-note phrases for the shopping street and rooftop.
// Each bar is [bass root, chord voicing, melody]. 0 sustains, -1 is a rest.
const TOWN = [
  [41,[57,60,64,67], [69,72,74,0,72,69,67,0]],
  [40,[55,58,62,67], [64,0,67,69,67,0,-1,64]],
  [38,[53,57,60,64], [65,69,72,0,69,0,65,64]],
  [36,[55,57,60,64], [60,0,0,-1,60,62,64,65]],
  [34,[53,57,62,65], [65,0,62,65,69,0,72,0]],
  [33,[55,60,64,67], [71,72,0,69,67,0,64,0]],
  [31,[53,58,62,69], [65,0,67,69,70,0,69,65]],
  [36,[52,58,62,67], [67,0,0,0,-1,60,64,67]],
  [41,[57,60,64,67], [69,72,74,0,77,0,74,72]],
  [33,[55,61,64,69], [73,0,69,0,76,0,73,69]],
  [38,[53,57,60,64], [74,72,69,0,65,0,62,0]],
  [36,[55,58,60,64], [64,0,0,67,72,0,70,69]],
  [34,[53,57,62,65], [70,0,69,65,62,65,0,69]],
  [31,[53,58,62,69], [67,0,70,0,74,0,72,70]],
  [36,[52,58,62,67], [67,69,70,0,69,67,64,0]],
  [41,[53,57,60,67], [65,0,0,0,-1,-1,65,67]],
];

// "Afterglow" in D major. Six eighths per bar, two gently swaying beats.
const ROOFTOP = [
  [38,[54,57,61,64], [66,69,76,0,74,0]],
  [43,[54,59,62,69], [71,0,0,69,0,-1]],
  [42,[52,57,61,66], [66,69,73,0,71,0]],
  [35,[54,57,62,66], [73,74,0,71,0,66]],
  [40,[55,59,62,66], [67,71,76,0,0,74]],
  [33,[55,59,61,64], [73,0,71,69,0,0]],
  [38,[54,57,62,64], [66,0,64,62,0,0]],
  [42,[57,60,62,69], [-1,-1,66,69,72,0]],

  [43,[54,59,62,69], [71,0,74,78,0,76]],
  [42,[52,58,61,66], [73,0,70,66,0,0]],
  [35,[54,59,62,73], [71,73,74,0,78,0]],
  [33,[54,57,61,64], [76,0,0,-1,73,74]],
  [43,[54,59,62,69], [76,78,0,74,0,71]],
  [45,[56,61,64,71], [73,0,76,71,0,69]],
  [42,[52,57,61,66], [68,69,0,73,0,0]],
  [35,[54,57,62,66], [71,0,0,-1,-1,-1]],

  [43,[54,59,62,69], [66,69,76,0,74,0]],
  [45,[54,57,61,64], [73,0,0,71,0,69]],
  [42,[52,57,61,66], [66,69,73,0,76,0]],
  [35,[54,57,62,66], [74,0,0,71,0,69]],
  [40,[55,59,62,66], [67,69,71,0,66,0]],
  [33,[55,59,61,64], [64,0,67,69,0,73]],
  [42,[57,59,62,66], [74,0,0,0,-1,-1]],
  [33,[55,59,62,64], [-1,-1,-1,64,0,-1]],
];
const hz = midi => 440 * 2 ** ((midi-69)/12);
const clamp = n => Math.max(0,Math.min(1,n));
const rates = {step:.13,attack:.06,heavySwing:.06,hit:.075,heavyHit:.09,guard:.09,warn:.18,grab:.10,smash:.08,pickup:.04,
  mirror:.04,lamp:.09,hint:.12,puzzleWin:.52,needPass:1.5,tactic:.12,link:.18};
const jingles = {
  pickup:[72,79,84], collect:[69,74,78,81,86], score:[67,72,76,79,84],
  win:[65,69,72,77,0,76,77,81,84,89], lose:[69,67,65,0,64,60,57],
  switch:[64,69,76], vend:[76,72,67,79], expire:[76,72,69,64],
  grab:[60,67], release:[67,62], go:[69,74,81],
};

export function createSound(){
  let ctx, master, fx, bgm, music, noiseBuffer, timbres, timer;
  let mode='town', muted=false, paused=false, beat=0, next=0, scene=null;
  let musicVolume=.78, effectsVolume=.88, match=null, count=0;
  const last = new Map(), clips = new Map();
  const band=arenaMusic((...a)=>tone(music,...a),(...a)=>noise(music,...a));
  const suspended=()=>paused||document.hidden;

  function gain(out,value=1){
    const g=ctx.createGain();
    g.gain.value=value;
    g.connect(out);
    return g;
  }
  function ramp(node,target,duration=.06){
    const g=node.gain, t=ctx.currentTime;
    g.cancelScheduledValues(t);
    g.setValueAtTime(g.value,t);
    g.linearRampToValueAtTime(target,t+duration);
  }
  function wave(...harmonics){
    return ctx.createPeriodicWave(new Float32Array(harmonics.length+1),Float32Array.of(0,...harmonics));
  }
  function unlock(){
    if(!ctx){
      const Context=window.AudioContext||window.webkitAudioContext;
      if(!Context)return;
      try{ctx=new Context()}catch{return}
      const limiter=ctx.createDynamicsCompressor();
      limiter.threshold.value=-10;limiter.knee.value=6;limiter.ratio.value=5;
      limiter.attack.value=.004;limiter.release.value=.13;
      limiter.connect(ctx.destination);
      master=gain(limiter,muted?0:1);
      fx=gain(master,effectsVolume);
      bgm=gain(master,musicVolume);
      noiseBuffer=ctx.createBuffer(1,ctx.sampleRate*4,ctx.sampleRate);
      const samples=noiseBuffer.getChannelData(0);
      for(let i=0;i<samples.length;i++) samples[i]=Math.random()*2-1;
      timbres={
        bass:wave(1,.38,.16,.07,.045), keys:wave(1,.12,.13,.035,.04),
        flute:wave(1,.16,.09,.04,.018), brass:wave(1,.56,.31,.19,.08,.05,.04),
        string:wave(1,.39,.21,.08,.12,.047,.045), bell:wave(1,.17,.04,.12,.018,.07),
        felt:wave(1,.29,.071,.044,.018), nylon:wave(1,.16,.3,.12,.035,.06),
        horn:wave(1,.51,.25,.16,.045,.025,.016),
      };
      // Touch browsers may defer transient user activation until finger-up.
      document.addEventListener('touchend',resume,{capture:true,passive:true});
      document.addEventListener('visibilitychange',refresh);
      startMusic();
      refresh();
    }else resume();
  }
  function resume(){
    if(ctx&&!suspended()&&ctx.state!=='running')ctx.resume().catch(()=>{});
  }
  function refresh(){
    if(!ctx)return;
    if(suspended()){
      clearInterval(timer);timer=null;
      ctx.suspend().catch(()=>{});
    }else{
      resume();
      if(!timer)timer=setInterval(schedule,45);
    }
    if(scene?.media)for(const track of scene.media){
      if(suspended())track.pause();
      else track.play().catch(()=>{});
    }
  }

  function envelope(source,out,t,duration,level,attack,pan,hold){
    const amp=ctx.createGain(), g=amp.gain;
    g.setValueAtTime(0,t);
    g.linearRampToValueAtTime(level,t+attack);
    if(hold)g.linearRampToValueAtTime(level*.76,t+duration*hold);
    g.exponentialRampToValueAtTime(.00006,t+duration);
    g.linearRampToValueAtTime(0,t+duration+.008);
    source.connect(amp);
    if(pan&&ctx.createStereoPanner){
      const p=ctx.createStereoPanner();p.pan.value=pan;
      amp.connect(p);p.connect(out);
    }else amp.connect(out);
  }
  function tone(out,t,type,frequency,volume,len,pan=0,end=frequency,attack=.005,hold=0){
    const o=ctx.createOscillator();
    if(timbres[type])o.setPeriodicWave(timbres[type]);
    else o.type=type;
    o.frequency.setValueAtTime(frequency,t);
    if(end!==frequency)o.frequency.exponentialRampToValueAtTime(end,t+len*.82);
    envelope(o,out,t,len,volume,attack,pan,hold);
    o.start(t);o.stop(t+len+.012);
  }
  function noise(out,t,filter,cutoff,q,volume,len,pan=0,attack=.002,end=cutoff){
    const src=ctx.createBufferSource(), eq=ctx.createBiquadFilter();
    src.buffer=noiseBuffer;
    eq.type=filter;eq.Q.value=q;
    eq.frequency.setValueAtTime(cutoff,t);
    if(end!==cutoff)eq.frequency.exponentialRampToValueAtTime(end,t+len);
    src.connect(eq);
    envelope(eq,out,t,len,volume,attack,pan);
    src.start(t,Math.random()*(4-len));src.stop(t+len+.012);
  }
  function startMusic(){
    const t=ctx.currentTime;
    if(music){
      const old=music;
      ramp(old,0,.04);
      setTimeout(()=>old.disconnect(),110);
    }
    music=gain(bgm,0);
    const delay=ctx.createDelay(.46), filter=ctx.createBiquadFilter();
    delay.delayTime.value=mode==='match'? .212 : mode==='puzzle' ? 20/66 : 45/107;
    filter.type='lowpass';filter.frequency.value=2350;
    music.connect(delay);delay.connect(filter);filter.connect(gain(bgm,.09));
    ramp(music,scene?0:1,.21);
    beat=0;next=t+.052;
    if(mode!=='match')schedule();
  }
  // Leave room for the guitar memory pattern and the scoring signal.
  function duck(duration,level){
    if(scene)return;
    ramp(music,level,.035);
    const t=ctx.currentTime+duration;
    music.gain.setValueAtTime(level,t);
    music.gain.linearRampToValueAtTime(1,t+.29);
  }
  function schedule(){
    if(!ctx||suspended())return;
    const now=ctx.currentTime;
    if(scene)syncClip(now);
    if(count||match?.winner>=0)return;
    const arena=mode==='match', puzzle=mode==='puzzle';
    const silent=scene||muted||!musicVolume;
    if(next<now-.1)next=now+.035;
    while(next<now+.215){
      if(arena){
        next+=band.play(next,beat,match,silent);
      }else{
        const tick=puzzle?20/66:30/107;
        if(!silent){
          if(puzzle)rooftopNote(next,Math.floor(beat/6)%ROOFTOP.length,beat%6,tick);
          else townNote(next+(beat%2?tick*.115:0),Math.floor(beat/8),beat%8,tick);
        }
        next+=tick;
      }
      beat++;
    }
  }
  function rooftopNote(t,bar,n,tick){
    const [root,chord,melody]=ROOFTOP[bar], m=melody[n];
    const middle=bar>=8&&bar<16, returning=bar>=16;
    if(!n){
      tone(music,t,'felt',hz(root),.078,6.1*tick,0,hz(root),.04,.34);
      // A slow string swell behind the plucked figure.
      for(const i of [1,2]){
        const f=hz(chord[i]);
        tone(music,t,'flute',f,.013,7.3*tick,i===1?-.47:.48,f*1.002,.34,.61);
      }
      if(bar%4===0)noise(music,t,'lowpass',500,.57,.022,3.8,.33,1.54,1240);
    }
    const i=(bar%2?[0,2,3,1,-1,2]:[0,1,2,3,2,-1])[n];
    if(i>=0){
      const f=hz(chord[i]);
      tone(music,t+.009,'nylon',f,n%3===0?.037:.024,3.5*tick,-.31,f,.009);
    }
    if(m>0){
      let steps=1;
      while(melody[n+steps]===0)steps++;
      const f=hz(m);
      tone(music,t,'felt',f,.050,tick*(steps+2.1),.13,f,.009,.09);
      if(middle||returning&&steps>1){
        tone(music,t+.01,'flute',f*.997,.016,tick*(steps+.52),.29,f,.08,.53);
      }
      if((returning||n===0)&&steps>1)tone(music,t+.016,'sine',f*2,.009,.66,-.16);
    }
    if(middle&&(n===0||n===3)){
      noise(music,t,'bandpass',2900,.41,.012,.39,.28,.045,930);
    }
  }
  function townNote(t,measure,n,tick){
    const bar=measure%TOWN.length;
    const [root,chord,melody]=TOWN[bar], m=melody[n];
    const nextRoot=TOWN[(bar+1)%TOWN.length][0];
    const acoustic=Math.floor(measure/TOWN.length)%2===1;
    const note=(type,midi,vol,len,pan=0,lag=0,attack=.005,hold=0)=>{
      const f=hz(midi);
      tone(music,t+lag,type,f,vol,len,pan,f,attack,hold);
    };
    if(m>0){
      let ticks=1;
      while(melody[n+ticks]===0)ticks++;
      const len=tick*(ticks-.1);
      if(acoustic){
        note('nylon',m,.071,len+.31,-.13,0,.007,.19);
        if(ticks>1)note('flute',m,.038,len+.13,.26,.045,.09,.63);
      }else{
        note('flute',m,.051,len,.09,0,.021,.72);
        note('bell',m+12,.014,.34,-.12,.004);
      }
      if(bar>=8)note('keys',m-12,.039,len+.14,-.15,.01);
    }
    if(n%4===0||n===7){
      const bass=n===0?root:n===4?root+7:nextRoot+(nextRoot>root?-1:1);
      note('bass',bass,n===7?.056:.10,n===7?.27:.69,0,0,.009,.17);
    }
    if(n===0||n===3||n===6){
      chord.forEach((m,i)=>note(acoustic?'felt':'keys',m,n===0?.032:.024,n===0?.85:.49,-.37+i*.09,.012*i));
    }
    if(n%2===1)note('string',chord[(n+bar)%4]+12,.018,.31,.38);
    if(n===0)ambience(t,bar);
    // The return is a lighter guitar chorus with hand percussion.
    if(n===0||n===4){
      tone(music,t,'sine',122,acoustic?.052:.086,.20,0,48,.003);
      noise(music,t,'lowpass',800,.7,.047,.078);
    }
    if(n===2||n===6){
      tone(music,t,'triangle',acoustic?548:320,.031,acoustic?.083:.12,.14,169);
      noise(music,t,'bandpass',acoustic?1750:3000,.62,.033,.19,.22);
    }
    if(!acoustic||n%2)noise(music,t,'highpass',6400,.6,.013*(n%2?1:.52),n===7?.16:.075,-.24);
  }
  function ambience(t,bar){
    noise(music,t,'lowpass',630,.35,.048,3.45,bar%2 ? .44 : -.42,1.02,1580);
    if(bar%4!==1)return;
    const pan=bar%8===1?-.6:.64;
    const chirp=(offset,start,end,length)=>{
      tone(music,t+offset,'sine',start,.012,length,pan,end,.025,.55);
    };
    chirp(.42,1950,2620,.15);chirp(.62,2470,1800,.18);
    if(bar%8===1)chirp(.93,2050,2450,.10);
  }

  // The initial contact is very short. Let the low end settle in pitch before
  // it fades, then ring out two inharmonic modes of the metal shell.
  function impact(t,heavy){
    const pitch=.96+Math.random()*.08;
    const body=ctx.createOscillator(), f=body.frequency;
    body.setPeriodicWave(timbres.bass);
    f.setValueAtTime((heavy?212:296)*pitch,t);
    f.exponentialRampToValueAtTime((heavy?83:115)*pitch,t+.034);
    f.exponentialRampToValueAtTime(heavy?47:64,t+.18);
    const length=heavy ? .34 : .23;
    envelope(body,fx,t,length,heavy ? .35 : .275,.002,0,.15);
    body.start(t);body.stop(t+length+.012);
    noise(fx,t,'bandpass',3380*pitch,.61,heavy ? .245 : .2,.086,0,.001,870);
    noise(fx,t+.007,'bandpass',heavy?840:1250,.78,heavy ? .25 : .17,heavy ? .27 : .17,0,.004,355);
    const shell=(heavy?413:668)*pitch;
    tone(fx,t+.002,'bell',shell,heavy ? .128 : .09,heavy ? .29 : .19,0,shell*.92,.001);
    tone(fx,t,'sine',shell*2.71,.064,.138,0,shell*2.6,.001);
    if(heavy){
      // A secondary clank lands just as the heavier blow releases.
      noise(fx,t+.079,'bandpass',2150,.84,.168,.14,0,.002,610);
      tone(fx,t+.081,'triangle',316*pitch,.093,.19,0,134,.002);
    }
  }

  function play(type){
    if(type==='count')count++;
    if(type==='go'){
      count=0;
      if(ctx&&mode==='match'){
        beat=0;next=ctx.currentTime+.03;schedule();
      }
    }
    if(!ctx||suspended()||muted)return;
    const t=ctx.currentTime+.006, minInterval=rates[type]??.028;
    if(t-(last.get(type)??-Infinity)<minInterval)return;
    last.set(type,t);
    const sweep=(a,b,vol,len,lag=0,shape='sine',attack=.003)=>tone(fx,t+lag,shape,a,vol,len,0,b,attack);
    const air=(a,b,vol,len,lag=0,attack=.009)=>noise(fx,t+lag,'bandpass',a,.81,vol,len,0,attack,b);
    const ring=(f,vol,len,lag=0)=>tone(fx,t+lag,'bell',f,vol,len);
    const thump=(f,vol,len,lag=0)=>sweep(f,53,vol,len,lag,'bass');
    if(match&&(type==='win'||type==='lose')){
      // Keep the fanfare on the music fader, separate from the crowd.
      const victory=match.versus||type==='win';
      ramp(music,1,.025);
      if(musicVolume)band.end(t,victory);
      if(effectsVolume&&victory){
        air(690,2450,.083,1.9,0,.33);
        air(1170,3120,.043,1.75,.21,.43);
      }
      return;
    }
    if(!effectsVolume)return;
    if(/^song[0-4]$/.test(type)){
      duck(.7,.19);
      const f=hz([60,62,64,65,67][Number(type[4])]);
      tone(fx,t,'nylon',f,.158,.72,0,f,.006,.18);
      tone(fx,t+.005,'sine',f*2.003,.051,.32);
      air(2960,900,.042,.06);
      return;
    }
    if(type==='score'||type==='puzzleWin'||type==='win')duck(.79,.4);
    const away=match?.star.owner>=2&&!match.versus;
    const chime=away&&type==='score'?[77,74,69,65,62]:jingles[type];
    if(chime){
      const long=type==='win'||type==='lose';
      const spacing=long ? .136 : type==='score' ? .095 : .065;
      const strength=type==='pickup' ? .076 : long ? .123 : .102;
      chime.forEach((note,i)=>{
        if(!note)return;
        const f=hz(note), lag=i*spacing;
        ring(f,strength,.44,lag);
        tone(fx,t+lag+.008,'keys',f/2,strength*.69,.54,(i%2 ? .13 : -.13));
        if(long||type==='score')tone(fx,t+lag,'brass',f/2,.069,.42,0,f/2,.018,.35);
      });
      if(type==='win'||type==='score'){
        air(750,4900,.092,.75,0,.11);
        thump(148,.16,.26);
      }
      if(type==='vend'){air(4700,950,.09,.31);thump(223,.11,.12,.14);}
      return;
    }
    switch(type){
      case 'count': {
        const f=hz([62,65,69][Math.min(count-1,2)]);
        tone(fx,t,'horn',f,.107,.26,0,f,.012,.45);
        ring(f*2,.063,.25);
        thump(151,.143,.19);
        break;
      }
      case 'link':
        // Follow the pickup arpeggio with a second answering voice.
        ring(hz(79),.067,.28,.19);
        ring(hz(84),.074,.37,.26);
        sweep(490,1047,.044,.23,.058,'flute');
        break;
      case 'needPass':
        sweep(590,489,.073,.126,0,'keys');
        sweep(494,392,.069,.20,.13,'keys');
        break;
      case 'tactic':
        air(2480,740,.073,.068);
        sweep(526,782,.078,.092,0,'keys');
        ring(784,.057,.146,.054);
        break;
      case 'replay':
        // A short tape rewind resolves into the D–A opening interval.
        air(3200,530,.096,.35,0,.057);
        sweep(897,183,.068,.241,0,'keys',.036);
        thump(139,.131,.23,.192);
        ring(hz(74),.064,.46,.205);
        ring(hz(81),.055,.54,.272);
        break;
      case 'timeout':
        for(const lag of [0,.218]){
          sweep(1540,1420,.056,lag?.39:.164,lag,'flute',.014);
          air(3550,1540,.063,.24,lag);
        }
        break;
      case 'overtime':
        duck(.52,.42);
        for(const [i,m] of [62,69,74].entries()){
          const f=hz(m);
          tone(fx,t+i*.104,'horn',f,.095,.52,.13*(i-1),f,.012,.42);
        }
        thump(159,.19,.32,.203);
        air(590,3240,.069,.74,.12,.116);
        break;
      case 'mirror': {
        const pitch=.985+.03*Math.random();
        // A spring turns, then the detent seats and the glass rings.
        air(900,4200,.103,.082,0,.015);
        sweep(220*pitch,630*pitch,.05,.072,0,'triangle');
        air(4400,1300,.148,.056,.057,.001);
        sweep(703*pitch,304*pitch,.093,.064,.057,'keys',.001);
        ring(hz(81)*pitch,.050,.29,.072);
        sweep(2134*pitch,2114*pitch,.023,.16,.072);
        break;
      }
      case 'lamp':
        ring(hz(74),.09,.54);
        ring(hz(81),.075,.60,.084);
        sweep(hz(86),hz(86),.036,.79,.104,'sine',.026);
        break;
      case 'hint':
        for(const [i,m] of [71,78,76].entries()){
          tone(fx,t+i*.106,'felt',hz(m),.073,.43,.18*(i-1));
        }
        break;
      case 'puzzleWin':
        for(const [i,m] of [62,66,69,74,76,81,86].entries()){
          const at=t+[0,.086,.17,.27,.37,.48,.68][i], f=hz(m);
          tone(fx,at,'bell',f,.085,.83,(i%2?-.16:.16));
          tone(fx,at+.01,'felt',f/2,.069,1.14,0,f/2,.019,.11);
        }
        for(const m of [50,57,66,71,74]){
          tone(fx,t+.665,'flute',hz(m),.043,1.59,0,hz(m),.087,.3);
        }
        air(700,5300,.071,1.24,.096,.43);
        break;
      case 'click':
        sweep(970,538,.074,.065,0,'keys');
        air(3200,1800,.033,.037);
        break;
      case 'jump':
        sweep(275,790,.102,.27,0,'flute',.01);
        air(500,2100,.061,.18);
        break;
      case 'pad':
        sweep(185,1000,.13,.34,0,'brass',.018);
        sweep(370,2000,.049,.34,.026);
        ring(880,.068,.36,.13);
        break;
      case 'step': {
        const p=.91+Math.random()*.18;
        thump(162*p,.067,.111);
        air(1730*p,420,.043,.082);
        ring(630*p,.018,.074,.024);
        break;
      }
      case 'dash':
        air(315,4700,.167,.32,0,.045);
        sweep(137,440,.105,.22,0,'brass',.027);
        break;
      case 'attack':
        air(3600,430,.19,.195,0,.035);
        sweep(485,95,.075,.16,.013,'string',.018);
        break;
      case 'heavySwing':
        air(4100,540,.174,.205,0,.021);
        air(1050,230,.215,.25,.009,.042);
        sweep(220,495,.07,.113,0,'brass',.009);
        sweep(263,61,.097,.21,.032,'bass',.018);
        break;
      case 'throw':
        air(810,4250,.14,.24,0,.033);
        sweep(760,184,.082,.23,0,'flute');
        break;
      case 'drop':
        thump(245,.136,.20);
        thump(260,.084,.14,.138);
        ring(751,.051,.24);
        break;
      case 'knock':
        thump(244,.23,.25);
        air(1850,470,.21,.19);
        sweep(930,482,.077,.133,0,'bell');
        sweep(476,285,.066,.162,.038,'triangle');
        break;
      case 'hit':
      case 'heavyHit':
        impact(t,type==='heavyHit');
        break;
      case 'guard':
        // A shield catches the strike with a rising deflection and a bright ping.
        air(4200,1250,.19,.12,0,.001);
        sweep(310,159,.176,.139,0,'bass',.001);
        sweep(996,1125,.137,.29,0,'bell',.001);
        sweep(2360,2418,.063,.18,0,'sine',.001);
        sweep(1550,1710,.065,.29,.047,'bell',.002);
        break;
      case 'smash':
        thump(246,.215,.36);
        air(2600,540,.238,.44,.015);
        for(const [i,f] of [747,517,1220,991].entries())ring(f,.059,.19,.046*i);
        break;
      case 'warn':
        sweep(736,713,.093,.16,0,'keys');
        sweep(736,713,.078,.155,.151,'keys');
        break;
    }
  }

  // Decode the two stems on demand. They share the AudioContext clock, so the
  // transformation stays in sync across pauses and on phones that ignore
  // HTMLMediaElement.volume. The loose-file dev page may disallow file:// fetch.
  async function decodeClip(context,url){
    let bytes;
    if(url.startsWith('data:')){
      const raw=atob(url.slice(url.indexOf(',')+1)), data=new Uint8Array(raw.length);
      for(let i=0;i<data.length;i++)data[i]=raw.charCodeAt(i);
      bytes=data.buffer;
    }else bytes=await (await fetch(url)).arrayBuffer();
    return context.decodeAudioData(bytes);
  }
  function transform(id,seconds=10){
    if(!ctx||!['B01','B02'].includes(id))return;
    const length=Math.max(.2,Math.min(10,Number(seconds)||10));
    // For short cut-ins use the original closing stinger at concert pitch.
    const offset=length>=9.99?0:Math.max(0,(id==='B02'?9.55:9.86)-length);
    if(scene)endTransform();
    ramp(music,0,.081);
    const current=scene={length,offset,start:ctx.currentTime};
    const urls=['bgm','foley'].map(stem=>{
      const path='assets/sound/'+id+'-'+stem+'.m4a';
      return globalThis.peaceFiles?.[path]||path;
    });
    const fallback=()=>{
      if(scene!==current)return;
      scene.media=urls.map(url=>new Audio(url));
      syncClip(ctx.currentTime);
      if(scene&&!suspended())for(const track of scene.media)track.play().catch(()=>{});
    };
    if(location.protocol==='file:'&&!urls[0].startsWith('data:'))return fallback();
    if(!clips.has(id))clips.set(id,Promise.all(urls.map(url=>decodeClip(ctx,url))));
    clips.get(id).then(buffers=>{
      if(scene!==current)return;
      const start=ctx.currentTime, elapsed=start-current.start, left=length-elapsed;
      if(left<.05)return;
      scene.sources=buffers.map((buffer,i)=>{
        const source=ctx.createBufferSource(), amp=gain(i?fx:bgm,0);
        source.buffer=buffer;source.connect(amp);
        const volume=i?.36:.52;
        amp.gain.setValueAtTime(0,start);
        amp.gain.linearRampToValueAtTime(volume,start+Math.min(left*.2,.055));
        amp.gain.setValueAtTime(volume,start+left-Math.min(left*.35,.16));
        amp.gain.linearRampToValueAtTime(0,start+left);
        source.start(start,offset+elapsed,left);
        return {source,amp};
      });
    },fallback);
  }
  function syncClip(now){
    const {media,start,length,offset}=scene;
    const elapsed=now-start;
    if(elapsed>=length){endTransform();return;}
    if(!media)return;
    const level=Math.min(clamp((elapsed+.008)/.06),clamp((length-elapsed)/.16));
    media.forEach((audio,i)=>{
      const amount=i?effectsVolume:musicVolume;
      audio.muted=muted||!amount;
      audio.volume=level*amount*(i?.36:.52);
      const expected=offset+elapsed;
      if(!audio.seeking&&Math.abs(audio.currentTime-expected)>.145)audio.currentTime=expected;
    });
  }
  function endTransform(){
    if(!scene)return;
    if(scene.media)for(const audio of scene.media)audio.pause();
    if(scene.sources)for(const {source,amp} of scene.sources){
      ramp(amp,0,.023);
      source.stop(ctx.currentTime+.025);
    }
    scene=null;
    ramp(music,1,.27);
  }
  function setMode(nextMode){
    if(nextMode===mode||!['town','match','puzzle'].includes(nextMode))return;
    mode=nextMode;match=null;count=0;
    if(ctx)startMusic();
  }
  function setMatch(state){
    if(match===state)return;
    if(ctx&&match)startMusic();
    match=state;
    count=0;
  }
  function setVolumes(musicLevel,effectsLevel){
    if(Number.isFinite(musicLevel))musicVolume=clamp(musicLevel);
    if(Number.isFinite(effectsLevel))effectsVolume=clamp(effectsLevel);
    if(!ctx)return;
    ramp(bgm,musicVolume);
    ramp(fx,effectsVolume);
    if(scene?.media)syncClip(ctx.currentTime);
  }
  function mute(value){
    muted=!!value;
    if(!ctx)return;
    ramp(master,muted?0:1,.05);
    if(scene?.media)syncClip(ctx.currentTime);
  }
  function pause(value){
    paused=!!value;
    refresh();
  }
  function dispose(){
    endTransform();
    clearInterval(timer);timer=null;
    document.removeEventListener('touchend',resume,true);
    document.removeEventListener('visibilitychange',refresh);
    clips.clear();last.clear();
    if(ctx)ctx.close().catch(()=>{});
    ctx=null;music=null;
  }
  return {unlock,setMode,setVolumes,setMatch,mute,play,transform,endTransform,pause,dispose};
}

