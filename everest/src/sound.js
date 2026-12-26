import {seg,onSpan,gust} from './expedition.js'
import {weather} from './weather.js'

const scores={
 camp:[68,[38,43,47,45],[69,76,74,71,69,66,64,62]],
 ice:[54,[35,31,38,33],[71,78,76,69,66,74,73,64]],
 night:[74,[35,35,31,33],[59,66,62,61,64,62,57,54]],
 storm:[84,[35,31,28,30],[59,62,61,54,52,54,57,58]],
 summit:[61,[38,45,47,43],[74,81,78,76,74,73,71,69]],
 home:[62,[43,38,40,38],[66,64,62,57,59,62,64,66]]
}
const hz=n=>440*2**((n-69)/12)
export function Soundscape(ctx){
 const now=()=>ctx.currentTime
 function bus(to,v){const g=ctx.createGain();g.gain.value=v;g.connect(to);return g}
 const limiter=ctx.createDynamicsCompressor()
 limiter.threshold.value=-13;limiter.ratio.value=5;limiter.connect(ctx.destination)
 const master=bus(limiter,0),fx=bus(master,.83),music=bus(master,.54)
 const echo=ctx.createDelay(2),feedback=bus(echo,.31)
 echo.delayTime.value=.46;echo.connect(feedback);echo.connect(bus(music,.29))
 const hall=ctx.createConvolver(),ir=ctx.createBuffer(2,Math.floor(ctx.sampleRate*2.7),ctx.sampleRate)
 for(let ch=0;ch<2;ch++){
 const a=ir.getChannelData(ch)
 for(let i=0;i<a.length;i++)a[i]=(2*Math.random()-1)*(1-i/a.length)**4
 }
 hall.buffer=ir;hall.connect(bus(music,.47))
 const strings=bus(music,.9),keys=bus(music,1)
 strings.connect(hall);keys.connect(hall);keys.connect(echo)
 const noise=ctx.createBuffer(1,ctx.sampleRate*6,ctx.sampleRate)
 const data=noise.getChannelData(0)
 for(let i=0;i<data.length;i++)data[i]=2*Math.random()-1
 function target(param,v,fade=.12){param.setTargetAtTime(v,now(),fade)}
 function air(freq,q,type='bandpass'){
 const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter()
 source.buffer=noise;filter.type=type;filter.frequency.value=freq;filter.Q.value=q
 source.connect(filter);return {source,filter}
 }
 function layer(freq,q,pan){
 const {source,filter}=air(freq,q),p=ctx.createStereoPanner(),g=bus(fx,0)
 p.pan.value=pan;filter.connect(p).connect(g);source.loop=true;source.start(0,Math.random()*5)
 return (f,v)=>{target(filter.frequency,f,.32);target(g.gain,v,.31)}
 }
 const low=layer(130,.72,-.4),whistle=layer(440,5,.42),draft=layer(1800,.6,0)
 function event(node,to,time,attack,length,volume,pan){
 const g=bus(to,0),st=ctx.createStereoPanner()
 st.pan.value=pan;node.connect(st).connect(g)
 g.gain.setValueAtTime(0,time);g.gain.linearRampToValueAtTime(volume,time+attack)
 g.gain.exponentialRampToValueAtTime(.00001,time+length)
 }
 function hiss(freq,q,vol,dur,at=now(),pan=0,attack=.007){
 const {source,filter}=air(freq,q)
 event(filter,fx,at,attack,dur,vol,pan);source.start(at,Math.random()*4);source.stop(at+dur)
 }
 function pitch(dest,f,vol,dur,time=now(),pan=0,rise=.002,end=f,type='sine'){
 const o=ctx.createOscillator();o.type=type;o.frequency.setValueAtTime(f,time)
 if(f!==end)o.frequency.exponentialRampToValueAtTime(end,time+dur*.76)
 event(o,dest,time,rise,dur,vol,pan);o.start(time);o.stop(time+dur)
 }
 // Breathing hard in thin air, on the solo climb: a sharp breath in through the mouth, a
 // longer one out, with some voice in it when the strength is gone.
 function draw(freq,to,q,vol,at,rise,dur){
 const {source,filter}=air(freq,q),g=bus(fx,0);filter.connect(g);filter.frequency.setValueAtTime(freq,at);filter.frequency.linearRampToValueAtTime(to,at+dur)
 g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(vol,at+rise);g.gain.linearRampToValueAtTime(vol*.55,at+rise+(dur-rise)*.55);g.gain.linearRampToValueAtTime(0,at+dur)
 source.start(at,Math.random()*4);source.stop(at+dur)
 }
 function pant(e,long){
 const t=now(),v=.045+.46*e**1.7,i=long*(.40-.03*e),o=long*(.50+.02*e),u=t+i*1.03
 draw(1050+300*e,1700+500*e,1.4,v*.62,t,i*.6,i);draw(2700,3300,1.2,v*.26,t,i*.6,i)
 draw(760+160*e,430,1.2,v*1.25,u,o*.12,o);draw(1350+150*e,980,2.6,v*.7,u,o*.10,o*.9);draw(2500,1900,1.4,v*.16,u,o*.08,o*.6)
 if(e>.6){const k=(e-.6)/.4;pitch(fx,162,.050*k,o*.8,u,0,.05,98,'sawtooth');pitch(fx,331,.018*k,o*.6,u,0,.05,205,'triangle')}
 }
 // The heart in one's own ears: two dull knocks, with enough in the middle for small speakers.
 function knock(k,long){
 const t=now()
 for(const [u,v,f] of [[0,1,62],[Math.min(.30,long*.36),.68,74]]){pitch(fx,f,.55*k*v,.20,t+u,0,.012,f*.62);pitch(fx,f*2.3,.17*k*v,.11,t+u,0,.008,f*1.3,'triangle');hiss(190,.8,.13*k*v,.09,t+u,0,.008)}
 }
 let breaths=-1,beats=-1
 let beat=0,next=0,theme='',lastStep=-1,breath=0,crack=0
 function bar(name,t){
 const [tempo,bass,melody]=scores[name],b=60/tempo,k=beat%8,section=Math.floor(beat/8)
 const root=bass[section%4],tense=name==='storm'||name==='night'
 if(k===0){
 for(const [interval,pan,v] of [[0,0,.065],[12,-.4,.043],[19,.42,.028],[24,.23,.014]]){
 const f=hz(root+interval)
 pitch(strings,f,v,10*b,t,pan,2*b,f*1.003,'triangle')
 pitch(strings,f*.997,v*.58,10*b,t,-pan,2.5*b)
 }
 }
 if(tense&&k%2===0)pitch(strings,87,.078,.81,t,0,.025,39)
 if(k===0||k===3||k===5&&section%3!==2||k===7&&section%2){
 const note=melody[(section*3+[0,0,0,1,0,2,0,3][k])%8]+(section%8===5?12:0)
 const f=hz(note),pan=.37*Math.sin(beat*1.34)
 for(const [h,v] of [[1,.059],[2.002,.016],[3.01,.008],[4.14,.003]])
 pitch(keys,f*h,v*(k?.67:1),4.7/Math.sqrt(h),t,pan,.022)
 }
 beat++;next=t+b
 }
 function cue(id){
 const t=now()
 if(id==='summit'||id==='finish'){
 ;[62,69,74,78,81].forEach((n,i)=>pitch(keys,hz(n),.07,5,t+i*.34,.16*i-.32,.08));return
 }
 if(id==='slip'||id==='ice'){
 hiss(186,.65,.7,1.84,t,0,.051)
 for(let j=0;j<5;j++)hiss(640+400*j,2,.27,.21,t+j*.049,.56-j*.19)
 pitch(fx,180,.08,.69,t,0,.012,44);return
 }
 // Small sounds of the camp: noise bursts and short tones.
 if(id==='cough'){for(let j=0;j<3;j++){const u=t+j*.34+.05*(j%2);hiss(620,1.1,.62,.20,u,.05,.012);hiss(1500,1.4,.22,.13,u+.02,.05,.01);pitch(fx,155,.07,.16,u,0,.01,92,'sawtooth')}return}
 if(id==='eat'){for(let j=0;j<3;j++)hiss(1900+300*j,2.2,.05,.07,t+j*.21+.04*Math.random(),.04,.012);return}
 if(id==='gulp'){hiss(1250,2.5,.07,.42,t,0,.14);pitch(fx,210,.05,.13,t+.5,0,.02,120);return}
 if(id==='bowl'){for(const [f,v] of [[1830,.035],[2890,.02],[4350,.012]])pitch(fx,f,v,.42,t,.1);hiss(300,1,.12,.1,t);return}
 if(id==='stone'){for(const f of [1450,2380])pitch(fx,f*(.95+.1*Math.random()),.05,.045,t,.05);hiss(2600,1.6,.22,.035,t,.05,.002);return}
 if(id==='tin'){for(const [f,v,d] of [[760,.05,.18],[1730,.045,.3],[2810,.03,.36],[4120,.018,.24]])for(const u of [0,.13,.24])pitch(fx,f*(1+.04*Math.random()),v*(1-u*2.6),d,t+u,-.1);hiss(2300,.9,.3,.08,t,-.1);return}
 if(id==='throw'){hiss(720,.8,.12,.24,t,.1,.09);return}
 if(id==='bell'){for(const [f,v,d] of [[523,.05,4.6],[1052,.035,3.6],[1571,.022,2.6],[2790,.010,1.6]])pitch(keys,f,v,d,t,-.1,.004);return}
 if(id==='probe'){hiss(1500,.8,.22,.16,t,.15,.02);hiss(3100,1.4,.08,.2,t+.05,.15,.05);return}
 if(id==='thud'){pitch(fx,92,.16,.5,t,.1,.006,38);hiss(420,.7,.4,.5,t,.1,.01);for(let j=0;j<4;j++)hiss(1800+500*j,2,.09,.1,t+.08+j*.06,.2-.1*j);return}
 if(id==='pulse'){pitch(fx,940,.012,.06,t,.1);return}
 if(id==='oxygen'||id==='bag'){hiss(2400,.73,.23,.99,t);return}
 hiss(3600,1,.24,.1,t)
 for(const f of [960,1673,3100])pitch(fx,f,.029,.26,t+.036,.24)
 }
 function step(stage,span,sign){
 const t=now(),pan=.28*sign
 pitch(fx,119,.063,.2,t,pan,.01,46)
 hiss(225,.7,.41,.34,t,pan)
 if(span){
 for(const f of [392,621,1193])pitch(fx,f*(1+.023*sign),.041,.49,t,pan)
 hiss(3200,1,.2,.13,t,pan);return
 }
 const gravel=stage==='camp'||stage==='ladder'
 hiss(gravel?790:1260,.76,.19,.44,t,pan,.041)
 for(let i=0;i<6;i++)hiss((gravel?1400:2400)+Math.random()*2000,2,.12,.067,t+Math.random()*.15,pan)

 }
 function frame(s,moving){
 const t=now(),stage=seg(s)[6],w=weather(s,stage,gust(s))
 if(ctx.state!=='running')return
 const name=s.dir<0?'home':stage==='camp'?'camp':stage==='night'?'night':stage==='wind'||stage==='ladder'?'storm':s.i>=7?'summit':'ice'
 if(theme!==name){theme=name;next=t+.03;beat=0}
 while(next<t+.23)bar(name,Math.max(t,next))
 const n=Math.sin(t*.81)+.48*Math.sin(t*2.21)
 low(120+56*w+18*n,.12+.39*w)
 whistle(408+184*w+35*n,.032+.16*w)
 draft(1020+w*660+110*n,.021+.052*w)
 const index=stage==='bridge'&&onSpan(s)?Math.floor((s.d-seg(s)[5]/2+6)/.3):Math.floor((s.walked??s.d)/.52)
 if(moving&&lastStep!==index)step(stage,onSpan(s),index%2?1:-1)
 lastStep=index
 if(s.heart){const n=Math.floor(s.heart.at);if(n!==beats){beats=n;if(s.heart.force>.03)knock(s.heart.force,60/s.heart.rate)}}
 if(s.breath){const n=Math.floor(s.breath.at);if(n!==breaths){breaths=n;pant(s.breath.effort,3.6-2.35*s.breath.effort)}breath=t+1}
 else if(t>=breath){
 const rate=(moving?2.92:4.46)*(.69+.31*s.stamina/100)
 hiss(935,1.21,.056,rate*.49,t,0,rate*.13)
 hiss(660,.84,.09,rate*.54,t+rate*.43,0,rate*.12)
 breath=t+rate
 }
 if(t>crack){if(['bridge','glacier','wall'].includes(stage))cue('ice');crack=t+11+Math.random()*18}
 }
 return {frame,cue,plant:(a,stage)=>{hiss(2800,1,.18,.13,now(),a*.45);pitch(fx,stage==='camp'?596:743,.018,.17,now(),a*.45,.003,452)},mix:(f,m)=>{target(fx.gain,f);target(music.gain,m)},active:v=>target(master.gain,v*1.65,.065)}
}

