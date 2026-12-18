// Local capture of the entry point in the published build. No network, external assets or account.
const { chromium } = require('playwright')
const fs=require('node:fs'), path=require('node:path'), {spawn}=require('node:child_process'), {once}=require('node:events')
const {pathToFileURL}=require('node:url')
const base=path.resolve(__dirname,'../../.cache/launch'), source=path.resolve(process.argv[2] || path.join(base,'../toy-final-4c531886'))
fs.mkdirSync(base,{recursive:true})
async function record(browser,mobile){
 const name=mobile?'phone':'entry'
 const p=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1280,height:720},hasTouch:mobile,isMobile:mobile,deviceScaleFactor:mobile?2:1.5})
 p.on('pageerror',console.error)
 await p.route(/^https?:/,r=>r.abort())
 await p.addInitScript(()=>{
  localStorage.setItem('kohaku.quality.8','high')
  window.callbacks=[]
  window.requestAnimationFrame=cb=>callbacks.push(cb)
 })
 await p.goto(pathToFileURL(path.join(source,'index.html')).href)
 const frame=async (i)=>p.evaluate(ms=>{const fs=callbacks.splice(0); for(let f of fs)f(ms)},2000+i*1000/30)
 const length=mobile?171:144
 const ff=spawn('ffmpeg',['-nostdin','-hide_banner','-loglevel','error','-y','-f','image2pipe','-framerate','30','-vcodec','mjpeg','-i','-','-vf','scale=iw:ih:in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p','-c:v','libx264','-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709','-preset','fast','-crf','14','-threads','4',path.join(base,name+'.mp4')],{stdio:['pipe','inherit','inherit']})
 const done=once(ff,'close')
 for(let i=-12;i<length;i++){
   if(i===0)await p.evaluate(()=>{
     const b=document.querySelector('#raceBtn')
     const high=document.createElement('div')
     high.id='high'
     high.style.cssText='pointer-events:none;position:fixed;z-index:9999;border:3px solid #ffe798;box-shadow:0 0 12px #ffad35,inset 0 0 5px #ffad35;border-radius:40px;display:none;'
     document.body.append(high)
     document.querySelector('#wake').click()
   })
   if(i>=0)await p.evaluate(({i,mobile})=>{
     const act=mobile?44:50
     if(i===act)document.getElementById('raceBtn').click()
     const target=i<act?document.getElementById('raceBtn'):document.querySelector('[data-race="boat0"]')
     let d=document.getElementById('high')
     if(!target||i<6||i>=act&&i<act+10||mobile&&i>=act) {d.style.display='none';return}
     const r=target.getBoundingClientRect(),v=i<act?Math.max(0,1-(i-6)/20):Math.max(0,1-(i-act-10)/10)
     const k=4+v*v*22+1.2*Math.sin(i/4)
     Object.assign(d.style,{display:'block',left:(r.x-k)+'px',top:(r.y-k)+'px',width:(r.width+k*2)+'px',height:(r.height+k*2)+'px',borderRadius:i<act?'50px':'18px',opacity:1-v})
   },{i,mobile})
   if(mobile&&i===88)await p.evaluate(()=>document.querySelector('[data-race="start"]').click())
   await frame(i)
   if(i<0)continue
   const bytes=await p.screenshot({type:'jpeg',quality:96,timeout:15000})
   if(i%30===0)fs.writeFileSync(path.join(base,name+i+'.jpg'),bytes)
   if(!ff.stdin.write(bytes))await once(ff.stdin,'drain')
 }
 ff.stdin.end()
 if((await done)[0])throw Error('ffmpeg')
 await p.close()
}
;(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio']})
 try{await record(b,false);await record(b,true)}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
