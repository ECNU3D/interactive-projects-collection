// Four eight-bar phrases in D minor. A zero ties the preceding eighth note.
// Different modes start on different phrases so a short race still has its own tune.
const score = [
  // Horn call
  [38,[53,57,60], [69,0,69,72,74,0,-1,69]],
  [34,[53,58,62], [70,0,-1,69,65,0,62,0]],
  [41,[53,57,60], [65,69,0,72,77,0,76,72]],
  [36,[55,60,64], [76,0,72,0,67,0,64,67]],
  [38,[53,57,60], [69,0,69,72,74,0,77,0]],
  [34,[53,58,62], [77,0,74,0,70,0,74,70]],
  [31,[55,58,62], [67,0,70,72,74,0,72,70]],
  [33,[52,55,61], [69,0,0,0,-1,64,67,73]],
  // Rising answer
  [38,[53,57,60], [74,0,-1,69,74,76,77,0]],
  [36,[55,60,64], [76,0,72,67,72,0,76,0]],
  [34,[53,57,62], [77,0,74,0,70,0,65,69]],
  [33,[55,60,64], [72,0,69,67,64,0,67,0]],
  [31,[53,58,62], [70,0,67,70,74,0,70,67]],
  [34,[53,58,62], [65,0,70,72,74,0,77,0]],
  [36,[55,60,64], [79,0,76,72,76,0,72,67]],
  [33,[52,55,61], [69,0,0,0,73,0,76,73]],
  // Half-time exchange between guitar and keys
  [31,[53,58,62], [67,0,70,69,0,-1,65,67]],
  [41,[53,57,62], [69,0,0,-1,62,65,69,72]],
  [40,[55,60,64], [67,0,72,76,0,-1,74,72]],
  [38,[53,57,60], [69,0,0,-1,65,69,72,74]],
  [34,[53,57,62], [70,0,74,77,0,74,69,0]],
  [36,[55,60,64], [67,0,72,76,0,72,67,0]],
  [31,[53,58,62], [65,67,70,74,0,72,0,70]],
  [33,[52,55,61], [69,0,67,64,61,0,64,69]],
  // Refrain
  [38,[53,57,60], [74,0,74,69,77,0,0,76]],
  [34,[53,58,62], [74,0,-1,69,70,74,77,0]],
  [41,[53,57,60], [76,0,72,69,72,0,77,0]],
  [36,[55,60,64], [79,0,0,76,72,0,67,0]],
  [31,[53,58,62], [70,0,70,69,67,0,74,0]],
  [38,[53,57,60], [77,0,76,74,69,0,72,0]],
  [34,[53,57,62], [70,0,74,70,65,0,69,70]],
  [33,[52,55,61], [73,0,0,0,-1,69,73,76]],
];
const hz = midi => 440 * 2 ** ((midi-69)/12);
const groove = [0,12,-1,7,0,-1,12,7];
const bridge = [0,-1,7,12,-1,0,7,-1];
const sprint = [0,12,0,7,0,0,12,7];

// The transport never restarts at match point. Tempo changes only on a beat,
// and the band keeps the same harmony when possession changes mid-phrase.
export function arenaMusic(tone,noise){
  let tick;
  function play(t,beat,match,silent){
    const rush=match?.mode==='rush', relay=match?.mode==='relay';
    const scoreA=match?.score[0]??0, scoreB=match?.score[1]??0;
    const point=rush ? match.remaining<=15 : Math.max(scoreA,scoreB)>=2;
    const final=rush ? match.remaining<=5||match.overtime : scoreA>=2&&scoreB>=2;
    const bar=(Math.floor(beat/8)+(rush?8:relay?16:0))%score.length;
    const n=beat%8;
    if(!(n%2))tick=30/((rush?151:relay?132:141)+(final?18:point?10:0));
    if(silent)return tick;
    const [root,chord,melody]=score[bar];
    const held=match?.star.owner??-1;
    const half=bar>=16&&bar<24&&!point;
    const fill=bar%4===3&&n>=6;
    const strong=n===0||n===4;
    const lead=melody[n];
    if(lead>0){
      let ties=1;
      while(melody[n+ties]===0)ties++;
      const length=tick*(ties-.12), f=hz(lead);
      const pan=half?(bar%2?.26:-.26):.08;
      if(half){
        tone(t,bar%2?'keys':'nylon',f,.077,length+.32,pan,f,.007,.22);
        tone(t+.01,'flute',f*.998,.038,length+.1,-pan,f,.029,.62);
      }else{
        // The solo horn bends into longer notes. Reeds double the refrain below.
        tone(t,'horn',f*(ties>1?.993:1),strong?.082:.066,length,pan,f,.018,.67);
        tone(t+.006,'felt',f*2,.013,.19,-.19);
        if(bar>=24||point)tone(t+.013,'string',f*.502,.031,length+.06,-.22,f*.5,.037,.65);
      }
    }

    const offset=(point?sprint:half?bridge:groove)[n];
    if(offset>=0){
      const bass=hz(n===7?score[(bar+1)%score.length][0]+7:root+offset);
      tone(t,'bass',bass,strong?.122:.087,tick*(strong?1.4:.99),0,bass,.006,.37);
    }
    if(n===0||n===3||n===6){
      chord.forEach((note,i)=>{
        const f=hz(note);
        tone(t+.008*i,half?'felt':'keys',f,n===0?.036:.029,tick*(half?2.9:1.6),
          -.34+i*.33,f,.009,.19);
      });
    }else if(held!==-1||relay||point){
      // The counter-rhythm moves across the stereo field with the carrier.
      // A completed relay adds a high answer on the next offbeat.
      const home=held<2, ready=relay&&match.relayReady;
      const f=hz(chord[(home?n+bar:8-n+bar)%3]+(home?12:0));
      tone(t,home?'nylon':'string',f,.030,tick*1.38,home?-.4:.4);
      if(ready&&n%2)tone(t+tick*.5,'bell',f*2,.014,tick*1.15,home?.36:-.36);
    }

    if(n===0||(!half&&n===4)||n===3||(n===7&&point&&!fill)){
      tone(t,'sine',148,n===0?.157:.128,.24,0,48,.003);
      noise(t,'lowpass',930,.66,.052,.081);
    }
    if(half?n===4:n===2||n===6){
      tone(t+.005,'triangle',213,.063,.141,.12,167);
      noise(t+.006,'bandpass',2010,.62,.083,.208,.18);
      if(point)noise(t+.025,'bandpass',1390,.53,.057,.128,-.23);
    }
    if(fill){
      // Two descending toms followed by a pickup before each four-bar resolution.
      tone(t,'sine',n===6?212:168,.10,.25,n===6?-.28:.28,n===6?133:94,.004,.16);
      noise(t+tick*.5,'bandpass',1530,.65,.069,.128,.1);
    }else{
      noise(t,'highpass',5900,.51,n%2?.021:.011,n===7?.19:.086,-.26);
      if(final&&n%2)noise(t+tick*.5,'highpass',5100,.55,.015,.063,-.22);
    }
    if(bar%8===0&&n===0)noise(t,'highpass',3560,.57,.038,1.27,-.21,.017,2280);
    return tick;
  }

  function end(t,win){
    // The closing D minor–F major turn resolves to the shopping street's key.
    const melody=win?[69,72,74,77,0,76,77,81]:[69,67,65,0,64,0,62];
    const step=win?.148:.215;
    const last=t+step*(melody.length-1);
    melody.forEach((m,i)=>{
      if(!m)return;
      const f=hz(m), at=t+i*step;
      const len=at===last?1.67:melody[i+1]===0?step*1.9:step;
      tone(at,win?'horn':'felt',f,.104,len,.09,f,.015,.47);
      tone(at+.008,'keys',f/2,.073,len+.31,-.12);
      if(win)tone(at,'bell',f*2,.027,.46,.15);
    });
    for(const [i,m] of (win?[41,53,60,65,69]:[38,53,57,62,65]).entries()){
      const f=hz(m);
      tone(last+i*.017,i?'string':'bass',f,i?.041:.115,1.92,(i-2)*.16,f,.037,.38);
    }
    if(win){
      tone(last,'sine',153,.16,.27,0,43);
      noise(last,'highpass',2820,.68,.071,1.42,-.18);
    }
  }
  return {play,end};
}
