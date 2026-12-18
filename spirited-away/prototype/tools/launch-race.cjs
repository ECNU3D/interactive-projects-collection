// Local film capture: run the shipped mode at 30 frames/s, sampling its 60 Hz
// simulation. Only the in-memory copy used for filming exposes player state.
const fs=require('node:fs'),path=require('node:path'),esbuild=require('esbuild')
const {spawn}=require('node:child_process'),{once}=require('node:events')
const {pathToFileURL}=require('node:url')
const {chromium}=require('playwright')
const app=path.resolve(__dirname,'..'),out=path.resolve(app,'../.cache/launch/race')
const read=f=>fs.readFileSync(path.join(app,f),'utf8')
const requested=process.argv.slice(2)
fs.mkdirSync(out,{recursive:true})
function shoot(T,raceModule){
 const r=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true,powerPreference:'high-performance'})
 r.setPixelRatio(devicePixelRatio);r.setSize(innerWidth,innerHeight)
 document.getElementById('view').appendChild(r.domElement)
 const nil=()=>{},draw=r.render.bind(r)
 const game=raceModule({renderer:r,sound:{race:nil,raceCue:nil,raceMix:nil},release:nil,resetClock:nil})
 const root=document.getElementById('regatta')
 const act=k=>{const button=root.querySelector('[data-race="'+k+'"]');if(!button)throw Error('no '+k+' in '+root.dataset.phase);button.click()}
 let now=0,style='fast'
 function drive(){
  const {v,phase,track,playback}=game.film
  if(phase!=='run'||playback)return
  const row=track.rows[v.row]
  if(!row)return
  const lead=style==='first'?7:10
  if(row.at-v.distance<lead&&row.lane!==v.lane)act(row.lane<v.lane?'left':'right')
  if(!v.boost&&v.energy>=2){
   if(style==='first'&&v.row>=1&&(!v.bursts||v.row>=13)||style==='second'&&v.row>=3||style==='fast'&&v.row>=1||style==='ghost'&&v.row>=5||style==='basic'&&!v.bursts&&v.ticks>=444)act('boost')
  }
 }
 function step(n=1,display=true){
  for(let j=0;j<n;j++){
   drive();r.render=display&&j===n-1?draw:nil
   game.frame((++now)*1000/30)
  }
 }
 game.open();step()
 function info(){
  const {v,phase}=game.film
  return {phase,seconds:v?.ticks/60,meters:v?.distance,score:v?.score,combo:v?.combo,hits:v?.hits,gold:v?.gold,blue:v?.blue,
          power:v?.boost,energy:v?.energy,caption:root.querySelector('#rNote:not([hidden])')?.textContent,summary:root.querySelector('.rPaper')?.innerText,pace:root.querySelector('#rDelta')?.innerText,rate:root.querySelector('[data-race="rate"]')?.innerText}
 }
 window.film={
  prep(keys,n=1,profile=style){style=profile;keys.forEach(act);step(n);return info()},
  still(){return r.domElement.toDataURL('image/jpeg',.98).split(',')[1]},
  sample({key,clean}){if(key)key.forEach(act);step();return [info(),clean?this.still():null]},
  info
 }
}
async function main(){
 const hook='return {get active(){return !!phase},open,frame}'
 const src=read('src/regatta.js')
 if(!src.includes(hook))throw Error('Update film sensor for regatta.js')
 const js=esbuild.buildSync({stdin:{contents:src.replace(hook,hook.replace('get active','get film(){return {phase,v,track,playback}},get active'))+
   "\nimport * as T from '../lib/three.module.js';("+shoot.toString()+")(T,createRegatta)",resolveDir:path.join(app,'src')},bundle:true,write:false,format:'iife',charset:'utf8'}).outputFiles[0].text
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--mute-audio','--disable-background-timer-throttling']})
 try{
  const page=await browser.newPage({viewport:{width:1280,height:720},deviceScaleFactor:1.5})
  page.on('pageerror',e=>console.error(e))
  page.on('console',m=>{if(m.type()==='error')console.error(m.text())})
  const scene=path.join(out,'regatta.html')
  fs.writeFileSync(scene,'<!doctype html><meta charset="utf-8"><style>'+read('style.css')+read('regatta.css')+'</style><main id="view"></main><div id="hud" hidden></div><div id="regatta" hidden></div><div id="toast" hidden></div>')
  await page.goto(pathToFileURL(scene).href)
  await page.addScriptTag({content:js})
  const prep=async(...args)=>console.log('setup',await page.evaluate(args=>film.prep(...args),args))
  async function take(name,sec,keys={},clean=false,holds=[]){
   let prev,prevInfo,images=0
   const data=[],start=Date.now(),count=Math.round(sec*30)
   const selected=!requested.length||requested.includes(name)
   let encoder,done
   if(selected){
    encoder=spawn('ffmpeg',['-loglevel','error','-y','-f','image2pipe','-framerate','30','-vcodec','mjpeg','-i','pipe:0','-an','-vf','scale=1920:1080:in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p','-c:v','libx264','-threads','5','-crf','14','-preset','fast','-color_primaries','bt709','-colorspace','bt709','-color_trc','bt709','-movflags','+faststart',path.join(out,name+'.mp4')],{stdio:['pipe','inherit','inherit']})
    done=once(encoder,'close')
   }
   if(!selected&&!Object.keys(keys).length&&clean===false&&holds.length===0){await prep([],count);return}
   for(let i=0;i<count;i++){
    const hold=holds.some(([a,b])=>a<=i&&i<b)
    if(!hold||!prev){
     const [info,jpg]=await page.evaluate(x=>film.sample(x),{key:keys[i],clean:selected&&clean})
     prevInfo=info
     if(selected){
      prev=clean?Buffer.from(jpg,'base64'):await page.screenshot({type:'jpeg',quality:97,timeout:15000})
      if(i%60===0||i===count-1)fs.writeFileSync(path.join(out,name+'-'+i+'.jpg'),prev)
     }else prev=true
    }
    if(selected){
     data.push({t:i/30,...prevInfo})
     if(!encoder.stdin.write(prev))await once(encoder.stdin,'drain')
     if(++images%90===0)console.log(name,i,(Date.now()-start)/1000)
    }
   }
   if(selected){
    encoder.stdin.end()
    if((await done)[0])throw Error('FFmpeg failed')
    fs.writeFileSync(path.join(out,name+'.json'),JSON.stringify(data,null,1))
    console.log('saved',name,(Date.now()-start)/1000,'s',data.at(-1))
   }
  }
  await prep(['boat1','start'],90+30*8)
  await take('01-sprint',10)
  await take('00-clean',6,{},true)
  await prep(['pause','lobby','boat0'],1)
  await take('02-dock',7,{42:['course1','boat1'],94:['course2','boat2'],138:['course3'],171:['duel','course1','boat1']})
  await prep(['solo','course2','boat2','start'],90+30*7)
  await take('03-dawn',7)
  await prep(['pause','lobby','course1','boat1','duel','start'],90+30*55,'first')
  await take('04-pass',4,{76:['next']},false,[[1,76]])
  await prep([],30*5,'second')
  await take('05-duel',8)
  await prep([],30*21,'second')
  await take('05-finish',4)
  await prep([],30*5,'second')
  await take('06-result',3,{},false,[[1,90]])
  await prep(['lobby','board'])
  await take('07-board',3,{},false,[[1,90]])
  await prep(['watch0'],30+30*4)
  await take('08-replay',7,{50:['rate'],148:['rate']})
  await take('11-slow',4)
  await prep(['pause','board','lobby','solo','start'],90+30*6,'ghost')
  await take('09-ghost',5)
  await prep(['pause','lobby','course0','boat0','start'],122,'basic')
  await take('10-basic',12)
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
