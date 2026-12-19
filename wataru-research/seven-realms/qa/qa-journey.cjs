// Real WebGL frames from the offline test build. Each take runs at 72 simulation steps per second.
// Only cuts and aerial cameras are staged. Controls, doors and combat run in-game.
const path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url')
const {spawn}=require('node:child_process'),{once}=require('node:events')
const {chromium}=require(require.resolve('playwright',{paths:[__dirname,path.resolve(__dirname,'../../../tiangong')]}))
const root=path.resolve(__dirname,'../验收')
const url=pathToFileURL(path.join(root,'旷野测试/index.html')).href
const target=path.join(root,'实机截图与视频','山海探境实机.mp4'),scout=process.argv.includes('--scout')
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
    const {field:F,player:v,renderer,camera}=a.raw
    const tick=()=>a.tick(1/72)
    const steps=n=>{for(let k=0;k<n;k++)tick()}
    const check=(ok,why)=>{if(!ok)throw Error(why+' '+a.snapshot.view+' '+a.snapshot.task)}
    const gap=t=>Math.hypot(v.pos.x-t.x,v.pos.z-t.z)
    const canvas=renderer.domElement
    check(canvas.width===W&&canvas.height===H,'bad viewport '+canvas.width+'x'+canvas.height)
    const render=()=>renderer.render(a.raw.scene,camera)
    const place=(p,dx=0,dz=0)=>{a.set(p.x+dx,p.z+dz);steps(2)}
    const door=F.entrances.find(o=>o.hiddenSuite&&o.town===1)||F.entrances.find(o=>o.hiddenSuite)
    const walk=()=>a.keyOn('w'),stop=()=>a.up('w')
    const stage=(x,z,yaw,pitch=.28)=>{a.set(x,z);a.view(yaw,pitch);steps(5)}
    const enter=d=>{place(d);a.interact();check(a.raw.room?.entry.id===d.id,'enter '+d.name)}
    const {sin,cos,PI}=Math
    const aerial=(level,i,n,sign=1)=>{
      let q,rot
      return {n,async init(){
        if(a.snapshot.level!==level){await a.load(level);if(a.snapshot.view==='talk')tap('e')}
        q=a.raw.field.posts[i];rot=a.raw.world.townPlans[i].rot
        place(q,-3.6,6);steps(8)
      },move(f){
        const t=f/(n-1),r=rot+sign*(t*.74-.36),span=51-t*13
        a.view(r,.51);steps(3)
        camera.position.set(q.x+sin(r)*span,q.y+56-30*t,q.z+cos(r)*span)
        camera.lookAt(q.x-8*sin(rot),q.y+4,q.z-8*cos(rot))
        camera.fov=53;camera.updateProjectionMatrix();camera.updateMatrixWorld()
      }}
    }
    const cave=F.entrances.find(o=>o.kind==='cave'),dungeon=F.entrances.find(o=>o.kind==='dungeon')
    let lock,chest,plate
    const shots=[
      aerial(1,4,76),
      aerial(1,1,64,-1),
      {n:38,init(){
        stage(door.x+7*sin(door.a),door.z+7*cos(door.a),door.a,.2);walk()
      },move(f){
        steps(3);if(gap(door)<.7)stop()
      }},
      {n:112,init(){
        stop();enter(door)
        const room=a.raw.room
        lock=room.objects.find(o=>o.type==='switch')
        chest=room.objects.find(o=>o.label==='打开密室宝箱')
        a.view(0,.34);walk();steps(28)
      },move(f){
        if(f===42){
          stop()
          check(gap(lock)<2.9,'lock '+JSON.stringify([v.pos,lock.x,lock.z]))
          a.interact()
          document.querySelectorAll('#panel .actions button')[(1+door.town)%3].click()
          check(a.raw.room.log.unlock,'lock answer')
        }
        if(f===65)walk()
        if(f>65&&gap(chest)<1.88)stop()
        if(f===96){a.interact();check(a.raw.room.log.secret,'treasure')}
        steps(3)
        if(f<42&&gap(lock)<2.1)stop()
      }},
      {n:50,init(){
        stop();a.exit();enter(cave);a.view(0,.21);walk()
      },move(f){steps(3)}},
      {n:84,init(){
        stop();stage(7.2,-22,-PI/2,.18);walk()
      },move(f){
        if(f===7){stop();a.keyOn('j')}
        if(f===33){a.up('j');check(F.rec.depths[cave.id].broken,'wall');walk()}
        steps(3)
        if(f===83)stop()
      }},
      {n:52,init(){
        a.exit();enter(dungeon)
        const switches=a.raw.room.map.markers.filter(o=>o.type==='switch')
        place(switches[1],0,1.8);a.interact();steps(40)
        plate=switches[2];stage(plate.x,plate.z+5.7,0,.3);walk()
      },move(f){
        if(gap(plate)<2)stop()
        if(f===24){a.interact();check(F.rec.depths[dungeon.id].solved,'switch')}
        if(f>24)a.view((f-24)*.028,.3)
        steps(3)
      }},
      {n:104,init(){
        stop();stage(0,-77,0,.21);walk()
      },move(f){
        if(v.pos.z<-81.85)stop()
        if(f===22){stop();a.keyOn('j')}
        if(f>22)a.view(.9*(f-22)/82,.21)
        steps(3)
        if(f===103){a.up('j');check(F.rec.depths[dungeon.id].guardGone,'golem')}
      }},
      {n:68,async init(){
        a.exit();await a.load(2);if(a.snapshot.view==='talk')tap('e')
        const q=this.bank(60);place(q);steps(8)
      },bank(u){
        const v=142+57*sin(u*.014+2)+23*cos(u*.033+2)+9*cos(u*.051)
        const phi=2*PI*(2*.131+.8)
        return {x:u*cos(phi)+v*sin(phi),z:v*cos(phi)-u*sin(phi)}
      },move(f){
        steps(3)
        const p=this.bank(34+f*.78),q=this.bank(53+f*.78)
        const y=.3
        camera.position.set(p.x,y+3.4+f*.105,p.z)
        camera.lookAt(q.x,y+1.1,q.z);camera.updateMatrixWorld()
      }},
      aerial(2,3,60),
      aerial(7,5,74,-1)
    ]
    window.strip=document.createElement('canvas');strip.width=1080;strip.height=203*shots.length
    window.take=async (i,start,count)=>{
      const take=shots[i],out=[]
      if(!start)await take.init()
      for(let f=start;f<start+count;f++){
        take.move(f)
        if(scout){
          const j=[1,take.n>>1,take.n-1].indexOf(f)
          if(j!==-1){render();strip.getContext('2d').drawImage(canvas,j*360,i*203,360,203)}
        }else{render();out.push(canvas.toDataURL('image/jpeg',.964).split(',')[1])}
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
        if(!encoder.stdin.write(Buffer.from(data,'base64')))await once(encoder.stdin,'drain')
      }
      if(!scout&&f%40===0)console.log('shot',i,'frame',f,'elapsed',((Date.now()-begin)/1000).toFixed(1))
    }
    console.log('take',i,await p.evaluate(()=>[lab.snapshot.p,lab.snapshot.view,lab.raw.room?.entry.name]))
    if(scout)fs.writeFileSync(path.join(process.env.TEMP,'town-film-strip.jpg'),Buffer.from(await p.evaluate(()=>strip.toDataURL('image/jpeg',.91).split(',')[1]),'base64'))
  }
  if(encoder){encoder.stdin.end();const [status]=await once(encoder,'close');if(status)throw Error('encoder '+status);encoder=null;console.log(target,fs.statSync(target).size)}
 }finally{if(encoder)encoder.stdin.end();await b.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})



