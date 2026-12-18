// Record the actual offline build, including its Web Audio mix, in a separate Chrome profile.
const path=require('node:path'),fs=require('node:fs'),{execFileSync}=require('node:child_process')
const {chromium}=require(require.resolve('playwright',{paths:[process.cwd(),path.resolve(__dirname,'../../tiangong')]}))
const root=path.resolve(__dirname,'..'),out=path.resolve(root,'../.cache/siege')
const entry=process.argv[2]||path.resolve(root,'dist/星之封印·星灵觉醒.html')
const file=path.join(out,'扇形手牌.mp4')
const tmp=fs.mkdtempSync(path.join(out,'lesson-'))
;(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'})
 try{
  const p=await browser.newPage({viewport:{width:1440,height:810},deviceScaleFactor:1,offline:true})
  p.setDefaultTimeout(5500)
  await p.addInitScript(()=>{
   const connect=AudioNode.prototype.connect
   AudioNode.prototype.connect=function(dest,...a){
    if(dest===this.context.destination&&!window.tape){
     const track=this.context.createMediaStreamDestination()
     connect.call(this,track)
     const tape=window.tape=new MediaRecorder(track.stream,{mimeType:'audio/webm;codecs=opus'})
     window.music=new Promise(resolve=>{
      tape.ondataavailable=async e=>{
       const reader=new FileReader()
       reader.onload=()=>resolve(reader.result.split(',')[1])
       reader.readAsDataURL(e.data)
      }
     })
     window.zero=Date.now()/1000
     tape.start()
    }
    return connect.call(this,dest,...a)
   }
  })
  await p.goto(require('node:url').pathToFileURL(entry).href)
  await p.evaluate(()=>document.fonts.ready)
  const wait=t=>p.waitForTimeout(t),cdp=await p.context().newCDPSession(p)
  const frames=[]
  cdp.on('Page.screencastFrame',e=>{
   cdp.send('Page.screencastFrameAck',{sessionId:e.sessionId}).catch(()=>{})
   const id=frames.length
   frames.push(e.metadata.timestamp)
   fs.writeFileSync(path.join(tmp,id+'.jpg'),Buffer.from(e.data,'base64'))
  })
  const center=async a=>{
   const r=await p.locator('[data-a="'+a+'"]').first().boundingBox()
   return [r.x+r.width/2,r.y+r.height/2]
  }
  await wait(850)
  await p.mouse.move(...await center('start'))
  await cdp.send('Page.startScreencast',{format:'jpeg',quality:93,maxHeight:720,maxWidth:1280,everyNthFrame:1})
  await wait(680);await p.mouse.click(...await center('start'))
  const r=await p.locator('#battle').boundingBox()
  async function glide(x,y,ms){
   const from=pos,t0=Date.now()
   let t=0
   while(t<1){
    t=Math.min(1,(Date.now()-t0)/ms)
    const a=.5-.5*Math.cos(t*Math.PI)
    await p.mouse.move(from[0]+(x-from[0])*a,from[1]+(y-from[1])*a)
    await wait(17)
   }
   pos=[x,y]
  }
  let pos=[0,0]
  async function cast(a,x,y,hold){
   pos=await center(a)
   await p.mouse.move(...pos);await wait(230)
   await p.mouse.down();await wait(hold)
   await glide(r.x+r.width*x,r.y+r.height*y,850)
   await wait(680);await p.mouse.up();await wait(1480)
  }
  await wait(1640)
  pos=await center('hand-3')
  await p.mouse.move(...pos);await wait(210)
  await p.mouse.down();await wait(850)
  for(let i=2;i>=0;i--){
   await glide(...await center('hand-'+i),440);await wait(i===0?1200:720)
  }
  await glide(r.x+r.width*.47,r.y+r.height*.32,830);await wait(540)
  await p.mouse.up();await wait(1250)
  await cast('hand-1',.57,.32,1480)
  await cast('aid',.45,.71,1200)
  await p.mouse.click(r.width*.42,r.y+r.height*.71)
  await wait(1720)
  await p.mouse.click(...await center('ult'))
  await p.waitForSelector('[data-a=replay]');await wait(1280)
  await cdp.send('Page.stopScreencast')
  const [audio,start]=await p.evaluate(async()=>{window.tape.stop();return [await window.music,window.zero]})
  fs.writeFileSync(path.join(tmp,'mix.webm'),Buffer.from(audio,'base64'))
  const timeline=frames.map((t,i)=>'file '+i+'.jpg\noption framerate 60\nduration '+Math.max(.001,(frames[i+1]??t+.08)-t).toFixed(5)).join('\n')
  fs.writeFileSync(path.join(tmp,'frames.txt'),timeline+'\n')
  const delay=Math.max(0,Math.round((start-frames[0])*1000))
  console.log(frames.length,'frames',frames.at(-1)-frames[0],'seconds, audio starts',delay)
  execFileSync('ffmpeg',['-v','error','-y','-f','concat','-safe','0','-i','frames.txt','-i','mix.webm',
   '-vf','fps=30','-af','adelay='+delay+':all=1,afade=t=out:st='+Math.max(0,frames.at(-1)-frames[0]-.6)+':d=0.6',
   '-c:v','libx264','-threads','4','-crf','18','-pix_fmt','yuv420p','-preset','fast','-c:a','aac','-b:a','160k','-movflags','+faststart',file],
   {cwd:tmp,windowsHide:true})
  console.log(file)
  for(let i=0;i<frames.length;i++)fs.unlinkSync(path.join(tmp,i+'.jpg'))
  for(let f of ['frames.txt','mix.webm'])fs.unlinkSync(path.join(tmp,f))
  fs.rmdirSync(tmp)
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
