// Real WebGL frames from the offline test build. Each take runs at 72 simulation steps per second.
// lab.set is used to stage shots, never to animate a move. All motion is performed by the game.
const path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url')
const {spawn}=require('node:child_process'),{once}=require('node:events')
const {chromium}=require(require.resolve('playwright',{paths:[__dirname,path.resolve(__dirname,'../../../tiangong')]}))
const root=path.resolve(__dirname,'../验收')
const url=pathToFileURL(path.join(root,'旷野测试/index.html')).href
const target=path.join(root,'实机截图与视频','七境漫游实机.mp4'),scout=process.argv.includes('--scout')
const fps=24,W=1280,H=720
async function run(){
 const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--disable-background-timer-throttling']})
 let encoder
 try{
  const p=await b.newPage({viewport:{width:W,height:H},deviceScaleFactor:1})
  p.on('pageerror',e=>console.error(e))
  await p.context().setOffline(true)
  await p.goto(url);await p.click('#start');await p.waitForSelector('#talk:visible')
  await p.clock.install({time:new Date('2026-01-01T00:00:00Z')})
  await p.clock.pauseAt(new Date('2026-01-01T00:00:01Z'))
  await p.evaluate(({W,H,scout})=>{
    const a=window.lab, tap=k=>{a.keyOn(k);a.up(k)}
    tap('e')
    const {field:F,player:v,renderer,scene,camera,foes,puzzle}=a.raw
    const tick=()=>a.tick(1/72)
    const steps=n=>{for(let k=0;k<n;k++)tick()}
    const check=(ok,why)=>{if(!ok)throw Error(why+' '+a.snapshot.view+' '+a.snapshot.task)}
    const face=t=>Math.atan2(v.pos.x-t.x,v.pos.z-t.z)
    const gap=t=>Math.hypot(v.pos.x-t.x,v.pos.z-t.z)
    const canvas=renderer.domElement
    check(canvas.width===W&&canvas.height===H,'bad viewport '+canvas.width+'x'+canvas.height)
    const thumb=document.createElement('canvas');thumb.width=480;thumb.height=270
    const save=()=>{
      renderer.render(scene,camera)
      if(!scout)return canvas.toDataURL('image/jpeg',.964).split(',')[1]
      thumb.getContext('2d').drawImage(canvas,0,0,480,270)
      return thumb.toDataURL('image/jpeg',.85).split(',')[1]
    }
    const place=(p,dx=0,dz=0)=>{a.set(p.x+dx,p.z+dz);steps(2)}
    let yaw=0
    const shots=[
      {n:126,init(){
        const q=F.vents.find(x=>Math.hypot(x.x,x.z)<24)
        place(q);yaw=face(F.posts[3]);a.view(yaw,.22);steps(10)
      },move(f){
        if(f===14)tap('r')
        if(f===60)a.keyOn('w')
        a.view(yaw-.17*Math.sin(f/126*Math.PI),.16+.095*Math.sin(Math.PI*f/126))
        steps(3)
        if(f===125){a.up('w');check(v.glide,'glide')}
      }},
      {n:222,init(){
        place(F.trial.target.pos);tap('e');tap('enter')
        check(F.trial.active,'trial start');yaw=face(F.trial.target.pos)
      },move(){
        for(let k=0;k<3;k++){
          if(F.trial.active){
            const t=F.trial.target.pos,d=face(t)-yaw
            if(gap(t)>2)yaw+=Math.atan2(Math.sin(d),Math.cos(d))*.095
            a.view(yaw,.099)
          }
          tick()
          if(!F.trial.active&&a.snapshot.view==='panel'){check(F.rec.windBest,'trial incomplete');tap('enter')}
        }
      }},
      {n:54,init(){
        check(F.rec.windBest,'trial end')
        const guard=foes[0]
        place(guard.pos,-2.0,-3.7);yaw=face(guard.pos);a.view(yaw,.19);a.keyOn("w");steps(9);a.up("w")
      },move(f){
        a.view(yaw+.95+.39*f/54,.18)
        if(f===4)a.keyOn('j')
        steps(3)
        if(f===53){a.up('j');check(!foes[0].hp,'village battle')}
      }},
      {n:124,init(){
        // Advance to the arena with normal puzzle interactions and attacks between shots.
        for(let i of [1,2]){place(puzzle.points[i],0,1.6);tap('e');steps(12)}
        place(foes[1].pos,0,2.5);a.keyOn('j');steps(218);a.up('j')
        check(a.snapshot.state==='bridge','north gate locked')
        a.set(0,-616);a.view(0,.32);a.keyOn('w')
        for(let i=0;i<260&&a.snapshot.state==='bridge';i++)tick()
        a.up('w');tap('enter');check(a.snapshot.view==='reveal','cinematic')
        steps(75)
      },move(f){
        if(a.snapshot.view==='game'){
          const b=a.raw.boss
          if(gap(b.pos)>5){a.keyOn('w');a.up('j')}
          else{a.up('w');if(v.en>=100&&!v.remaining)tap('q');else a.keyOn('j')}
        }
        steps(3)
      }}
    ]
    window.take=(i,start,count)=>{
      const take=shots[i],out=[]
      if(!start)take.init()
      for(let f=start;f<start+count;f++){
        take.move(f)
        if(!scout||f===5||f===take.n-1||f%40===24)out.push(save())
      }
      return out
    }
    window.spec=shots.map(t=>t.n)
  },{W,H,scout})
  if(!scout){
    encoder=spawn('ffmpeg',['-loglevel','error','-y','-f','image2pipe','-framerate',String(fps),'-c:v','mjpeg','-i','pipe:0','-vf','scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p','-c:v','libx264','-preset','medium','-crf','19','-threads','4','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-movflags','+faststart','-an',target],{stdio:['pipe','inherit','inherit'],windowsHide:true})
  }
  const sizes=await p.evaluate(()=>window.spec),begin=Date.now()
  for(let i=0;i<sizes.length;i++){
    for(let f=0;f<sizes[i];f+=8){
      const batch=await p.evaluate(args=>window.take(...args),[i,f,Math.min(8,sizes[i]-f)])
      for(const data of batch){
        if(scout)console.log('IMG'+data+'END')
        else if(!encoder.stdin.write(Buffer.from(data,'base64')))await once(encoder.stdin,'drain')
      }
      if(!scout&&f%40===0)console.log('shot',i,'frame',f,'elapsed',((Date.now()-begin)/1000).toFixed(1))
    }
    console.log('take',i,await p.evaluate(()=>[lab.snapshot.p,lab.raw.field.rec.windBest,lab.snapshot.view,lab.raw.boss.hp]))
  }
  if(encoder){encoder.stdin.end();const [status]=await once(encoder,'close');if(status)throw Error('encoder '+status);encoder=null;console.log(target,fs.statSync(target).size)}
 }finally{if(encoder)encoder.stdin.end();await b.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})


