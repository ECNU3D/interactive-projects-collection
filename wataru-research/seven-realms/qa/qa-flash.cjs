// 受击闪白检查：站在敌人身边砍中它，比较发白前后画面里接近纯白的面积。先运行 node tools/toy.mjs --test
const path=require('path'),fs=require('fs'),{serve,sdk}=require('./toy-host.cjs'),game=path.resolve(__dirname,'..')
const {chromium}=require(require.resolve('playwright',{paths:[path.resolve(game,'../../tiangong')]}))
const tag=process.argv[2]||'now',out=game+'/.cache/shots';fs.mkdirSync(out,{recursive:true})
;(async()=>{
 const host=await serve(game+'/.cache/toy/test'),b=await chromium.launch({channel:'chrome',args:['--use-angle=d3d11','--ignore-gpu-blocklist']})
 await Promise.all([['desktop',{viewport:{width:1280,height:720}}],['phone',{viewport:{width:844,height:390},isMobile:true,hasTouch:true,deviceScaleFactor:2}]].map(async([name,opt])=>{
  const ctx=await b.newContext(opt),p=await ctx.newPage();p.setDefaultTimeout(60000);p.on('pageerror',e=>{console.log('页面错误',e.message);process.exitCode=1})
  await p.route('**/toy-sdk.js',r=>r.fulfill({contentType:'text/javascript',body:sdk({app:false,login:true})}));await p.route('**/*.mp3',r=>r.abort())
  await p.goto(host.url);await p.waitForSelector('#title:visible')
  const r=await p.evaluate(async()=>{
   const until=async f=>{for(let i=0;i<500;i++){if(f())return;const v=lab.snapshot.view;if(v==='fly')document.getElementById('skip').click();if(v==='talk')document.getElementById('advance').click();await new Promise(r=>setTimeout(r,100))}throw Error('等待超时')}
   document.getElementById('start').click();await until(()=>lab.snapshot.view==='game')
   const P=lab.raw.player,post=lab.raw.post,draw=post.render;let args;post.render=(...a)=>{args=a;draw(...a)};lab.snapshot.data.hour=10
   const cv=document.createElement('canvas');cv.width=320;cv.height=180;const g=cv.getContext('2d',{willReadFrequently:true}),res={}
   const shot=()=>{draw(...args);g.drawImage(document.getElementById('scene'),0,0,320,180);const d=g.getImageData(0,0,320,180).data;let w=0;for(let i=0;i<d.length;i+=4)if(d[i]>236&&d[i+1]>236&&d[i+2]>225)w++;return {white:+(w/576).toFixed(1),url:cv.toDataURL('image/jpeg',.85)}}
   for(const kind of ['chief','grunt']){
    const f=lab.raw.foes.find(f=>f.kind===kind&&(f.band||kind==='chief'));f.hp=f.cap=9999
    lab.set(f.pos.x+3,f.pos.z);const y=Math.atan2(P.pos.x-f.pos.x,P.pos.z-f.pos.z);lab.view(y+.4,.12);for(let i=0;i<40;i++){f.stun=1;f.action=null;lab.tick(1/60)}
    lab.view(y+.4,.12);P.face=P.head=y+Math.PI;await new Promise(r=>setTimeout(r,500));const calm=shot();lab.keyOn('j');lab.up('j');let peak={white:-1},hit=0
    for(let i=0;i<45;i++){f.stun=1;f.action=null;lab.tick(1/60);if(f.flash>0){hit++;await new Promise(r=>requestAnimationFrame(r));const s=shot();if(s.white>peak.white)peak=s}}
    res[kind]={calm,peak,hit}
   }return res})
  for(const [k,v] of Object.entries(r)){for(const s of ['calm','peak'])fs.writeFileSync(`${out}/flash-${tag}-${name}-${k}-${s}.jpg`,Buffer.from((v[s].url||'').split(',')[1]||'','base64'))
   console.log(tag,name,k,'平时白色',v.calm.white+'%','受击最高',v.peak.white+'%','发白帧数',v.hit);if(!v.hit||(k==='chief'&&v.peak.white-v.calm.white>8)){console.log('  不合格');process.exitCode=1}}
  await ctx.close()
 }));await b.close();host.close()
})()
