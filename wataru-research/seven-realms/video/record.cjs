// 录制游戏实机画面。先运行 node tools/toy.mjs --test
//   node video/record.cjs scout [镜头...]   每个镜头取 4 帧拼成小样
//   node video/record.cjs                   按 .cache/video/plan.json 录全部镜头（画面和游戏音效）
const path=require('path'),fs=require('fs'),{spawn}=require('child_process'),{serve,sdk}=require('../qa/toy-host.cjs'),game=path.resolve(__dirname,'..')
const {chromium}=require(require.resolve('playwright',{paths:[path.resolve(game,'../../tiangong')]}))
// 默认录介绍视频；设置环境变量 FILM=mecha 录机甲特辑（video/mecha/shots.js，中间文件在 .cache/mecha）
const film=process.env.FILM||'',work=game+'/.cache/'+(film||'video')+'/'
const scout=process.argv[2]==='scout',only=process.argv.slice(scout?3:2),out=work+(scout?'scout':'takes');fs.mkdirSync(out,{recursive:true})
// 虚拟时钟：动画循环由脚本推进；音效改用离线音频上下文，按虚拟时间排好后一次渲染
const clock=`(()=>{const raf=requestAnimationFrame.bind(window),real=performance.now.bind(performance);let on=false,vt=0,at=0,q=[];
 performance.now=()=>on?vt:real();window.requestAnimationFrame=f=>on?q.push(f):raf(t=>on?q.push(f):f(t));
 window.settle=()=>new Promise(r=>raf(()=>raf(r)));window.wall=()=>on?at:real();window.virtual=()=>{vt=at=real();on=true};window.step=(ms,wall=ms)=>{vt+=ms;at+=wall;const c=q;q=[];for(const f of c)f(vt)}
 const Off=OfflineAudioContext;window.AudioContext=class extends Off{constructor(){super(2,44100*40,44100);window.fakeAudio=this;this.from=wall()}get currentTime(){return Math.max(0,(wall()-this.from)/1000)}get state(){return 'running'}resume(){return Promise.resolve()}suspend(){return Promise.resolve()}}
 window.wav=async sec=>{const a=await Off.prototype.startRendering.call(fakeAudio),n=Math.round(sec*44100),b=new Int16Array(n*2),[l,r]=[a.getChannelData(0),a.getChannelData(1)];for(let i=0;i<n;i++){b[i*2]=Math.max(-1,Math.min(1,l[i]))*32767;b[i*2+1]=Math.max(-1,Math.min(1,r[i]))*32767}let s='';const u=new Uint8Array(b.buffer);for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(s)}
})()`
const css='#veil{padding-bottom:92px!important;box-sizing:border-box}#panel{zoom:.86}#keys,#toast,#vignette,#panel .at-photo{display:none!important}.bare #hud,.bare #quick{visibility:hidden}'
;(async()=>{
 const host=await serve(game+'/.cache/toy/test'),b=await chromium.launch({channel:'chrome',args:['--use-angle=d3d11','--ignore-gpu-blocklist']})
 const list=scout?null:JSON.parse(fs.readFileSync(work+'plan.json','utf8')),shots=fs.readFileSync(__dirname+(film?'/'+film:'')+'/shots.js','utf8')
 let jobs=list||null
 async function open(def){
  const phone=def?.phone,ctx=await b.newContext(phone?{viewport:{width:844,height:390},hasTouch:true,isMobile:true,deviceScaleFactor:2.2}:{viewport:{width:1280,height:720},deviceScaleFactor:1.5}),p=await ctx.newPage();p.setDefaultTimeout(60000);p.on('pageerror',e=>console.log('页面错误',e.message))
  await p.addInitScript(clock);await p.route('**/toy-sdk.js',r=>r.fulfill({contentType:'text/javascript',body:sdk({app:false,login:true}).replace('测试玩家','我')}));await p.route('**/*.mp3',r=>r.abort())
  await p.goto(host.url);await p.waitForSelector('#title:visible');await p.addStyleTag({content:css});return {p,ctx}
 }
 if(!jobs){const {p,ctx}=await open();await p.evaluate(shots);jobs=(await p.evaluate(()=>Object.entries(SHOTS.list).map(([k,v])=>({shot:k,phone:v.phone})))).map(q=>({...q,sec:6}));await ctx.close()}
 if(only.length)jobs=jobs.filter(q=>only.includes(q.shot)||only.includes(q.id))
 async function take(job){
  const {p,ctx}=await open(job),t0=Date.now(),name=job.id||job.shot
  try{
   await p.evaluate(shots)
   await p.evaluate(async({shot,phone})=>{
    const s=SHOTS.list[shot];if(!s)throw Error('没有镜头 '+shot);const D=lab.snapshot.data;document.getElementById('start').click()
    const until=async f=>{for(let i=0;i<600;i++){if(f())return;if(lab.snapshot.view==='fly')document.getElementById('skip').click();if(i>3&&lab.snapshot.view==='talk')document.getElementById('advance').click();await new Promise(r=>setTimeout(r,100))}throw Error('等待超时 '+lab.snapshot.view)}
    await until(()=>['talk','game'].includes(lab.snapshot.view));const d=lab.snapshot.data;d.story=true;d.explorer=false
    if(s.arena){Object.assign(d,{solved:true,defeated:[0,1],checkpoint:false,unlocked:s.level});if(s.level>1)lab.prepare(s.level);else lab.load(1);await until(()=>lab.snapshot.level===s.level&&lab.snapshot.view==='game');Object.assign(d,{solved:true,defeated:[0,1],checkpoint:!s.reveal});if(!s.reveal){await lab.load(s.level);await until(()=>lab.snapshot.view==='panel');document.querySelector('#panel .actions button').click()}else{await lab.load(s.level);await until(()=>lab.snapshot.view==='game');lab.set(0,s.reveal===true?-616:s.reveal);lab.view(0,.3);if(s.reveal===true){lab.keyOn('w');for(let i=0;i<400&&lab.snapshot.view!=='panel';i++)lab.tick(1/60);lab.up('w');document.querySelector('#panel .actions button').click()}}}
    else{if(s.level>1)lab.prepare(s.level);else lab.load(1);await until(()=>lab.snapshot.level===s.level&&lab.snapshot.view==='game')}
    if(s.hour!=null)lab.snapshot.data.hour=s.hour
    if(s.hud===false)document.body.classList.add('bare')
    const post=lab.raw.post,draw=post.render;post.render=(a,c,l)=>{SHOTS.h.cam?.(c);draw(a,c,l)}
    SHOTS.h.pre=function*(n){for(let i=0;i<n*60;i++)lab.tick(1/60)}
    if(!s.arena)for(let i=0;i<20;i++)lab.tick(1/60)
    await new Promise(r=>setTimeout(r,300));virtual();document.dispatchEvent(new Event('pointerdown'))
    const g=s.run();window.next=()=>{if(!g.next().value)0;const w=1000/60,k=w*(SHOTS.h.rate||1);step(k,w);step(k,w)}
    document.getElementById('announce').hidden=true
   },job)
   if(job.from)await p.evaluate(n=>{for(let i=0;i<n;i++)window.next()},Math.round(job.from*30));const cdp=await ctx.newCDPSession(p),n=Math.round(job.sec*30),grab=async()=>Buffer.from((await cdp.send('Page.captureScreenshot',{format:'jpeg',quality:scout?70:93,optimizeForSpeed:true})).data,'base64')
   let enc=null,pick=[Math.round(n*.06),Math.round(n*.3),Math.round(n*.62),n-1]
   if(!scout)enc=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-framerate','30','-c:v','mjpeg','-i','-','-vf','scale=1920:-2:in_range=full:out_range=tv,format=yuv420p','-c:v','h264_nvenc','-preset','p5','-cq','17','-b:v','0',out+'/'+name+'.mp4'],{stdio:['pipe','inherit','inherit']})
   for(let f=0;f<n;f++){await p.evaluate(()=>{window.next();return window.settle()});if(scout){const k=pick.indexOf(f);if(k>=0)fs.writeFileSync(out+'/'+name+'-'+k+'.jpg',await grab())}else if(!enc.stdin.write(await grab()))await new Promise(r=>enc.stdin.once('drain',r))}
   if(enc){enc.stdin.end();await new Promise(r=>enc.on('close',r));const pcm=await p.evaluate(s=>window.fakeAudio?wav(s):'',job.sec+(job.from||0));if(pcm){fs.writeFileSync(out+'/'+name+'.pcm',Buffer.from(pcm,'base64'))}else console.log(name,'没有音效')}
   console.log('完成',name,job.sec.toFixed(1)+'s','用时',((Date.now()-t0)/1000).toFixed(0)+'s')
  }catch(e){console.log('失败',name,String(e).slice(0,420));await p.screenshot({path:out+'/'+name+'-fail.jpg',type:'jpeg'}).catch(()=>{});process.exitCode=1}
  await ctx.close()
 }
 let i=0;await Promise.all(Array.from({length:6},async()=>{while(i<jobs.length)await take(jobs[i++])}))
 await b.close();host.close()
})()
