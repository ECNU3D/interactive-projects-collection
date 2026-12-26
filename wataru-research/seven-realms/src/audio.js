// 声音系统。
// 配乐：每个场景选一首本地试听曲。野外的曲子播一遍后停一段时间，只留环境声，
// 之后再起；村镇、战斗、室内、地下和首领战连续循环。曲目之间淡入淡出。
// 环境声：风（随海拔和滑翔速度变化）、雨、白天鸟鸣、夜里虫鸣、近处的火声。
// 音效：全部用 Web Audio 合成，分轻重攻击、格挡、弹反、脚步、跳跃落地、拾取和解谜提示音。
import {TOY} from './files.js'
import {track} from './toy-music.js'
const $=s=>document.getElementById(s)
const clamp=(n,l=0,h=1)=>Math.max(l,Math.min(h,n))
export function createSound(){
 let ac,master,sfxBus,reverb,wet,noise,enabled=true,amb=null
 try{enabled=localStorage.getItem('sky-mute')!=='1'}catch{}
 // ---------- 配乐 ----------
 const MUSIC=.3
 let base=null,want=null,cur=null,old=[],rest=0,duck=1,duckT=0,ctxMode='title',sparse=false
 function element(id){const a=TOY?track(id,()=>ac):new Audio('assets/'+id+'.mp3');a.volume=0;a.id_=id;a.level=0;return a}
 function start(id,loop){
  if(cur&&cur.id_===id){cur.loop=loop;return}
  if(cur){cur.v0=cur.volume;old.push(cur)}
  cur=element(id);cur.loop=loop
  cur.onended=()=>{if(sparse){rest=22+Math.random()*30}}
  if(enabled)cur.play().catch(()=>{})
 }
 function music(id){base=id;if(ctxMode==='title'||ctxMode==='arena'||!cur)start(id,true)}
 // ctx 由主循环每帧给出：模式、是否夜晚、附近是否有敌人在战斗、滑翔高度、天气和火势
 function choose(c){
  if(c.mode==='title'||c.mode==='arena')return [base,true]
  if(c.mode==='indoor')return ['47',true]
  if(c.mode==='depths')return [c.dungeon?'07':'26',true]
  if(c.combat)return ['48',true]
  if(c.glide&&c.alt>18)return ['45',false]
  if(c.town)return ['25',true]
  if(c.night)return ['12',false]
  return [base,false]
 }
 function updateMusic(dt,c){
  ctxMode=c.mode
  const [id,loop]=choose(c)
  sparse=!loop
  if(id&&(!cur||cur.id_!==id)){
   // 野外静默期间换到另一首稀疏曲目时，只换曲子不马上播，保留这段安静
   if(rest>0&&!loop){if(cur){cur.v0=cur.volume;old.push(cur)}cur=element(id);cur.loop=false;cur.onended=()=>{if(sparse)rest=22+Math.random()*30}}
   else{rest=0;start(id,loop)}
  }
  if(rest>0){rest-=dt;if(rest<=0&&cur&&enabled){cur.currentTime=0;cur.play().catch(()=>{})}}
  if(duckT>0){duckT-=dt;duck=Math.max(.25,duck-dt*3)}else duck=Math.min(1,duck+dt*.6)
  const target=enabled?MUSIC*duck*(c.mode==='field'&&!c.combat&&!c.town?.82:1):0
  if(cur){
   // 一首试听曲 45 秒，最后 4 秒淡出，听起来像一段完整的乐句
   let fadeOut=1
   if(!cur.loop&&cur.duration)fadeOut=clamp((cur.duration-cur.currentTime)/4)
   cur.level=Math.min(1,cur.level+dt/1.6)
   cur.volume=clamp(target*cur.level*fadeOut)
  }
  for(let i=old.length-1;i>=0;i--){const a=old[i];a.level-=dt/1.3;if(a.level<=0){a.pause();a.src='';old.splice(i,1)}else a.volume=clamp((a.v0||0)*a.level)}
 }
 function sync(){
  $('sound').classList.toggle('muted',!enabled);$('sound').title=enabled?'关闭声音':'开启声音'
  if(cur){if(enabled&&rest<=0&&!cur.ended)cur.play().catch(()=>{});else if(!enabled)cur.pause()}
  if(master)master.gain.value=enabled?1:0
 }
 // ---------- Web Audio 基础 ----------
 function init(){
  ac=new AudioContext()
  // 切到别的应用时停掉全部声音，回来再继续
  if(TOY)document.addEventListener('visibilitychange',()=>{if(document.hidden)ac.suspend();else if(enabled)ac.resume()})
  master=ac.createGain();const comp=ac.createDynamicsCompressor();comp.threshold.value=-14;comp.ratio.value=4
  master.connect(comp);comp.connect(ac.destination)
  sfxBus=ac.createGain();sfxBus.gain.value=.9;sfxBus.connect(master)
  // 用衰减噪声生成混响冲激，给钟声、提示音和打击声一点空间感
  reverb=ac.createConvolver();const len=ac.sampleRate*2.2,ir=ac.createBuffer(2,len,ac.sampleRate)
  for(let ch=0;ch<2;ch++){const d=ir.getChannelData(ch);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,3.2)}
  reverb.buffer=ir;wet=ac.createGain();wet.gain.value=.32;reverb.connect(wet);wet.connect(master)
  noise=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);const nd=noise.getChannelData(0);for(let i=0;i<nd.length;i++)nd[i]=Math.random()*2-1
  master.gain.value=enabled?1:0
  ambience()
 }
 function unlock(){
  if(!enabled)return
  try{if(!ac)init();if(ac.state!=='running')ac.resume();if((cur?.paused||TOY&&cur)&&rest<=0&&!cur.ended)cur.play().catch(()=>{})}catch{}
 }
 const now=()=>ac.currentTime
 function env(g,t,a,peak,d){g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(peak,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+d)}
 function out(node,send=0){node.connect(sfxBus);if(send){const s=ac.createGain();s.gain.value=send;node.connect(s);s.connect(reverb)}}
 function tone(f,t,{type='sine',a=.005,d=.3,peak=.1,to=null,send=0,detune=0}={}){
  const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);o.detune.value=detune
  if(to)o.frequency.exponentialRampToValueAtTime(to,t+a+d)
  env(g,t,a,peak,d);o.connect(g);out(g,send);o.start(t);o.stop(t+a+d+.05)
 }
 function hiss(t,{type='bandpass',f=1000,to=null,q=1,a=.005,d=.2,peak=.2,send=0}={}){
  const s=ac.createBufferSource();s.buffer=noise;s.loop=true;s.loopStart=Math.random()
  const fl=ac.createBiquadFilter();fl.type=type;fl.frequency.setValueAtTime(f,t);fl.Q.value=q
  if(to)fl.frequency.exponentialRampToValueAtTime(to,t+a+d)
  const g=ac.createGain();env(g,t,a,peak,d);s.connect(fl);fl.connect(g);out(g,send);s.start(t,Math.random()*1.5);s.stop(t+a+d+.05)
 }
 // 钟声：几个不成整数比的泛音，衰减不同，接混响
 function bell(f,t,peak=.07,d=1.6){for(const [m,k] of [[1,1],[2.76,.45],[5.4,.22],[8.9,.1]])tone(f*m,t,{a:.004,d:d/Math.sqrt(m),peak:peak*k,send:.6})}
 function pluck(f,t,peak=.08){tone(f,t,{type:'triangle',a:.004,d:.9,peak,send:.45});tone(f*2,t,{a:.004,d:.35,peak:peak*.3,send:.3})}
 const N=n=>440*Math.pow(2,(n-69)/12)
 function sfx(key,power=1){
  if(!enabled||!ac)return
  const t=now()
  switch(key){
   case 'swing':{const k=power;hiss(t,{f:700*k,to:2600*k,q:1.2,a:.02,d:.15,peak:.16});hiss(t,{type:'highpass',f:3000,a:.01,d:.08,peak:.04});break}
   case 'swingHeavy':hiss(t,{f:380,to:1900,q:.9,a:.04,d:.24,peak:.22});tone(160,t,{type:'triangle',d:.2,to:70,peak:.05});break
   case 'hit':
   case 'hitHeavy':{const h=key==='hitHeavy'||power>1.2
    tone(h?120:160,t,{a:.002,d:h?.32:.17,to:h?38:55,peak:h?.5:.34})
    hiss(t,{type:'highpass',f:h?1400:2200,a:.001,d:h?.12:.07,peak:h?.34:.26})
    hiss(t,{f:500,q:.8,a:.001,d:h?.2:.11,peak:h?.24:.15})
    tone(h?620:880,t,{type:'square',a:.001,d:.04,to:200,peak:.05})
    if(h)hiss(t+.03,{type:'lowpass',f:500,a:.01,d:.35,peak:.12,send:.3})
    break}
   case 'burnHit':hiss(t,{f:1800,q:.6,a:.003,d:.12,peak:.09});break
   case 'block':for(const f of [820,1233,1891])tone(f,t,{a:.001,d:.22,peak:.07,send:.25});hiss(t,{type:'highpass',f:2500,a:.001,d:.05,peak:.18});break
   case 'parry':for(const f of [1046,1568,2349,3136])tone(f,t,{a:.001,d:.6,peak:.06,send:.6});hiss(t,{type:'highpass',f:3000,a:.001,d:.09,peak:.25});tone(200,t,{d:.15,to:60,peak:.25});break
   case 'roll':hiss(t,{type:'lowpass',f:500,to:1500,a:.03,d:.22,peak:.16});break
   case 'jump':hiss(t,{f:500,to:1200,a:.02,d:.12,peak:.06});break
   case 'land':tone(90,t,{d:.12,to:45,peak:.22*power});hiss(t,{type:'lowpass',f:700,a:.002,d:.1,peak:.12*power});break
   case 'wing':hiss(t,{f:900,to:400,q:.6,a:.01,d:.25,peak:.11});break
   case 'plunge':tone(70,t,{d:.5,to:30,peak:.6});hiss(t,{type:'lowpass',f:900,a:.002,d:.5,peak:.35,send:.4});break
   case 'step':{const f=power===2?2600:power===3?1100:700;hiss(t,{type:power===2?'bandpass':'lowpass',f,q:1.4,a:.002,d:power===2?.04:.07,peak:power===2?.05:.04});break}
   case 'ok':pluck(N(76),t,.06);pluck(N(83),t+.07,.05);break
   case 'switch':tone(N(81),t,{d:.06,peak:.035});break
   case 'bad':pluck(N(62),t,.07);pluck(N(58),t+.16,.07);pluck(N(55),t+.32,.08);break
   case 'win':case 'solve':[67,71,74,79,83,86].forEach((n,i)=>bell(N(n),t+i*.09,.05,1.8));break
   case 'treasure':[60,64,67,72].forEach((n,i)=>pluck(N(n+7),t+i*.11,.07));[72,76,79,84].forEach(n=>bell(N(n),t+.55,.045,2.4));duckFor(3);break
   case 'discover':[64,69,71,76].forEach((n,i)=>bell(N(n),t+i*.16,.05,2.2));duckFor(2.5);break
   case 'memory':[57,64,69,71,72,76].forEach((n,i)=>pluck(N(n),t+i*.22,.05));duckFor(5);break
   case 'skill':tone(196,t,{type:'sawtooth',d:.5,to:784,peak:.05});[67,74,79].forEach(n=>bell(N(n),t+.08,.05,1.2));hiss(t,{f:800,to:4000,a:.05,d:.4,peak:.12,send:.3});break
   case 'boss':tone(55,t,{type:'sawtooth',a:.05,d:.7,peak:.12,to:41});tone(82,t,{type:'sawtooth',a:.05,d:.7,peak:.08,to:61,detune:12});hiss(t,{type:'lowpass',f:300,a:.05,d:.6,peak:.15});break
   case 'ignite':hiss(t,{type:'lowpass',f:400,to:2400,a:.05,d:.35,peak:.18});for(let i=0;i<5;i++)hiss(t+.05+Math.random()*.3,{type:'highpass',f:3000,a:.001,d:.02,peak:.08});break
   case 'fizz':hiss(t,{type:'highpass',f:4000,to:1500,a:.01,d:.6,peak:.12});break
   case 'telegraph':tone(N(86),t,{type:'triangle',d:.12,peak:.04});tone(N(93),t+.06,{type:'triangle',d:.12,peak:.035});break
   case 'kill':tone(240,t,{d:.4,to:60,peak:.2});[79,86].forEach((n,i)=>bell(N(n),t+.05+i*.07,.035,1));hiss(t,{type:'lowpass',f:1500,a:.002,d:.45,peak:.2,send:.3});break
   case 'zap':for(let i=0;i<8;i++)hiss(t+i*.03+Math.random()*.02,{type:'highpass',f:3500,a:.001,d:.025,peak:.09});break
   case 'thunder':hiss(t,{type:'lowpass',f:900,to:120,a:.01,d:2.6*power,peak:.45*power,send:.5});tone(48,t,{a:.05,d:1.8,to:30,peak:.3*power});break
   case 'alert':tone(N(79),t,{type:'square',d:.08,peak:.05});tone(N(84),t+.07,{type:'square',d:.12,peak:.05});break
   case 'throw':hiss(t,{f:600,to:1400,a:.02,d:.2,peak:.1});break
   case 'shieldBreak':tone(300,t,{type:'square',d:.25,to:90,peak:.15});hiss(t,{type:'highpass',f:2000,a:.001,d:.3,peak:.3});for(const f of [700,1100,1650])tone(f,t,{a:.001,d:.4,peak:.06,send:.4});break
   case 'cut':hiss(t,{type:'highpass',f:2600,to:5200,a:.005,d:.09,peak:.07});break
   case 'rustle':for(let i=0;i<4;i++)hiss(t+i*.06,{f:1800+Math.random()*1500,q:.7,a:.02,d:.18,peak:.05});break
   case 'smash':tone(110,t,{type:'triangle',d:.18,to:50,peak:.25});for(let i=0;i<5;i++)hiss(t+i*.025,{f:900+i*300,q:1.5,a:.002,d:.08,peak:.12});break
   case 'pot':for(const f of [1400,2100,2900])tone(f,t,{a:.001,d:.18,peak:.05});hiss(t,{type:'highpass',f:2500,a:.001,d:.2,peak:.2});break
   case 'splash':hiss(t,{type:'lowpass',f:1800,to:500,a:.005,d:.22,peak:.09});break
   case 'pickup':pluck(N(84),t,.05);pluck(N(91),t+.06,.04);break
   case 'creak':tone(160,t,{type:'sawtooth',a:.05,d:.9,to:90,peak:.04});hiss(t+.3,{f:700,q:2,a:.05,d:.6,peak:.05});break
   case 'thud':tone(70,t,{d:.5,to:35,peak:.45});hiss(t,{type:'lowpass',f:600,a:.002,d:.5,peak:.25,send:.3});for(let i=0;i<5;i++)hiss(t+.05+i*.05,{f:2000+Math.random()*1500,q:.7,a:.02,d:.2,peak:.04});break
   case 'spirit':[79,84,88,91,96].forEach((n,i)=>pluck(N(n),t+i*.07,.045));tone(N(91),t+.4,{type:'triangle',a:.01,d:.25,to:N(98),peak:.04});bell(N(84),t+.5,.04,1.6);duckFor(1.6);break
   case 'hop':tone(N(86),t,{type:'triangle',a:.005,d:.14,to:N(93),peak:.04});pluck(N(98),t+.08,.03);break
   default:pluck(540,t,.05)
  }
 }
 function duckFor(s){duckT=Math.max(duckT,s)}
 function chime(i){if(!ac||!enabled)return;bell([392,493.88,587.33,783.99][i%4],now(),.08,1.9)}
 // ---------- 环境声 ----------
 function loopNoise(type,f,q){
  const s=ac.createBufferSource();s.buffer=noise;s.loop=true
  const fl=ac.createBiquadFilter();fl.type=type;fl.frequency.value=f;fl.Q.value=q
  const g=ac.createGain();g.gain.value=0;s.connect(fl);fl.connect(g);g.connect(master);s.start()
  return {fl,g}
 }
 function ambience(){
  amb={wind:loopNoise('bandpass',420,.6),gust:loopNoise('bandpass',900,2.4),rain:loopNoise('highpass',1600,.5),fire:loopNoise('bandpass',1200,.4),bird:0,bug:0,pop:0}
 }
 function bird(t){
  const base=2400+Math.random()*1800,n=2+Math.floor(Math.random()*4)
  for(let i=0;i<n;i++){const s=t+i*(.09+Math.random()*.06);tone(base*(1+Math.random()*.2),s,{a:.008,d:.07,to:base*(.7+Math.random()*.7),peak:.018,send:.4})}
 }
 function cricket(t){for(let i=0;i<3;i++)tone(4300,t+i*.045,{a:.004,d:.03,peak:.012})}
 let ambT=0
 function update(dt,c){
  updateMusic(dt,c)
  if(!ac||!amb||!enabled)return
  ambT+=dt;const t=now(),out=c.mode==='field'||c.mode==='title'
  const set=(g,v,k=.9)=>g.gain.setTargetAtTime(v,t,k)
  const speed=c.speed||0,alt=c.alt||0
  set(amb.wind.g,out?.018+clamp(alt/60)*.05+clamp(speed/22)*.07+(c.wet||0)*.02:c.mode==='depths'?.012:0)
  amb.wind.fl.frequency.setTargetAtTime(320+speed*28+90*Math.sin(ambT*.23),t,.8)
  set(amb.gust.g,out?(.004+.012*Math.max(0,Math.sin(ambT*.17)*Math.sin(ambT*.41)))*(1+clamp(alt/40)):0,1.5)
  set(amb.rain.g,out?(c.wet||0)*.09:0,1.2)
  set(amb.fire.g,out?clamp(c.fire||0)*.12:0,.3)
  if(out&&(c.fire||0)>.05){amb.pop-=dt;if(amb.pop<0){amb.pop=Math.random()*.25;hiss(t,{type:'highpass',f:2500+Math.random()*2000,a:.001,d:.02,peak:.05*c.fire})}}
  if(out&&!c.night&&(c.wet||0)<.3&&!c.combat){amb.bird-=dt;if(amb.bird<0){amb.bird=1.5+Math.random()*5;bird(t)}}
  if(out&&c.night&&(c.wet||0)<.3){amb.bug-=dt;if(amb.bug<0){amb.bug=.35+Math.random()*.5;cricket(t)}}
 }
 function toggle(){enabled=!enabled;try{localStorage.setItem('sky-mute',enabled?'0':'1')}catch{}unlock();sync();sfx('ok')}
 sync()
 return {unlock,toggle,music,sfx,chime,update,duck:duckFor}
}
