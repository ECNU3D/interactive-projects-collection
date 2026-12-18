// Exercise the real music controls and render the synthesized score without
// needing a GPU, an audio device, a built game or a writable save.
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const path=require('node:path')
const {chromium}=require('playwright')
const {buildSync}=require('esbuild')

const harness=buildSync({
 absWorkingDir:__dirname,write:false,bundle:true,
 stdin:{resolveDir:__dirname,contents:`
  import {createSound} from './src/sound.js'
  import {createLanternScore} from './src/score.js'
  window.createLanternScore=createLanternScore
  const $=id=>document.getElementById(id),popup=document.querySelector('dialog'),panel=popup.querySelector('section')
  $('load').hidden=true;$('hud').hidden=false
  window.songs=[]
  window.AudioContext=class extends window.AudioContext{constructor(){super();window.mixer=this}}
  const Audio=window.Audio
  window.Audio=function(src){const a=new Audio(src);songs.push(a);return a}
  window.sound=createSound({$,popup,panel,openPanel(title,html){
   panel.innerHTML=html;popup.querySelector('h2').textContent=title;popup.showModal()
  }})
  sound.tour('passage')
 `}
}).outputFiles[0].text

async function verify(page){
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.route('**/game.js',route=>route.fulfill({body:harness,contentType:'application/javascript'}))
 await page.goto(pathToFileURL(path.join(__dirname,'index.html')).href)
 const playing=id=>page.waitForFunction(id=>songs.some(a=>a.src.endsWith('/bg_'+id+'.mp3')&&!a.paused&&a.currentTime>.05),id,{timeout:5000})
 await page.tap('#audioBtn')
 await playing('summer')
 assert.equal(await page.locator('[data-song]').count(),8)
 await page.tap('[data-song=rail]')
 await playing('rail')
 await page.waitForFunction(()=>!document.querySelector('#trackSeek').disabled)
 await page.evaluate(()=>{
  const seek=document.querySelector('#trackSeek')
  seek.value=36;seek.dispatchEvent(new Event('input'))
  sound.tour('market')
 })
 assert.equal(await page.textContent('#trackNow'),'第六站')
 assert(await page.evaluate(()=>songs.at(-1).currentTime>=35.9))
 await page.evaluate(()=>sound.race('lobby'))
 await page.waitForFunction(()=>songs.every(a=>a.paused),null,{timeout:5000})
 for(const hidden of [true,false]){
  await page.evaluate(hidden=>{
   if(hidden)Object.defineProperty(document,'hidden',{value:true,configurable:true})
   else delete document.hidden
   document.dispatchEvent(new Event('visibilitychange'))
  },hidden)
  await page.waitForFunction(state=>mixer.state===state,hidden?'suspended':'running',{timeout:5000})
  assert(await page.evaluate(()=>songs.every(a=>a.paused)))
 }
 const mute=await page.evaluate(()=>{
  sound.race('countdown');sound.raceCue('tick');sound.race('run')
  sound.raceMix({progress:.5,boosting:true,combo:5})
  sound.toggleMute()
  const muted=sound.muted
  sound.toggleMute()
  return [muted,sound.muted,songs.every(a=>a.paused)]
 })
 assert.deepEqual(mute,[true,false,true])
 await page.evaluate(()=>sound.race('exit'))
 await playing('rail')
 assert(await page.evaluate(()=>songs.at(-1).currentTime>=35.9))
 await page.tap('[data-song=""]')
 await playing('path')
 assert.equal(await page.textContent('#trackNow'),'通道')
 for(const [width,height] of [[320,568],[667,375],[844,390],[1366,768]]){
  await page.setViewportSize({width,height})
  assert(await page.evaluate(()=>{
   const d=document.querySelector('dialog')
   return d.clientWidth>=d.scrollWidth&&d.getBoundingClientRect().width<=innerWidth
  }))
 }
 assert.deepEqual(errors,[])
}

async function render([music,effects,theme,listen]){
 const rate=24000,seconds=27
 const ctx=new OfflineAudioContext(2,rate*seconds,rate)
 // Advance the composer's scheduling clock by hand while Chromium records
 // all the notes. Rendering then takes place at full speed in one pass.
 let now=0
 const clock=new Proxy(ctx,{get(target,k){
  if(k==='currentTime')return now
  if(k==='state')return 'running'
  const value=target[k]
  return typeof value==='function'?value.bind(target):value
 }})
 const score=window.createLanternScore(clock)
 score.levels(music,effects);score.transition('lobby',theme)
 const events=['go','blue','hit','guard','boost','gold']
 for(let i=0;i<seconds*20;i++){
  now=i/20
  if(i===40){score.transition('countdown');score.cue('tick')}
  if(i===60)score.transition('run')
  if(i>=60&&i<460){
   score.mix({progress:(i-60)/400,combo:i%10,boosting:i%71<32})
   if(i%20===0)score.cue(events[((i-60)/20)%events.length],5)
  }
  if(i===460){score.transition('finish');score.cue('finish')}
  if(i===510)score.transition('pause')
  score.tick()
 }
 const buffer=await ctx.startRendering()
 const left=buffer.getChannelData(0),right=buffer.getChannelData(1)
 let peak=0,square=0,width=0,tail=0
 for(let i=0;i<left.length;i++){
  peak=Math.max(peak,Math.abs(left[i]),Math.abs(right[i]))
  square+=left[i]**2
  width+=Math.abs(left[i]-right[i])
  if(i>26*rate)tail=Math.max(tail,Math.abs(left[i]))
 }
 if(listen){
  const pcm=new Int16Array(left.length*2)
  for(let i=0;i<left.length;i++){
   pcm[i*2]=left[i]*32767
   pcm[i*2+1]=right[i]*32767
  }
  const bytes=new Uint8Array(pcm.buffer)
  let audio=''
  for(let i=0;i<bytes.length;i+=16384)audio+=String.fromCharCode(...bytes.subarray(i,i+16384))
  return btoa(audio)
 }
 return {peak,rms:Math.sqrt(square/left.length),width:width/left.length,tail}
}

;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
  const page=await browser.newPage({hasTouch:true,viewport:{width:390,height:844}})
  await verify(page)
  const variations=new Set()
  for(const levels of [[1,1,0],[1,1,1],[1,1,2],[1,0],[0,1],[0,0]]){
   const {peak,rms,width,tail}=await page.evaluate(render,levels)
   console.log({levels,peak,rms,width,tail})
   assert(peak<1&&tail<.0001)
   assert(levels.some(Boolean)?rms>.005:peak===0)
   assert(levels[0]?width>.0001:width===0)
   if(levels.length===3)variations.add(rms.toFixed(5))
  }
  assert.equal(variations.size,3)
  if(process.argv.includes('--listen')){
   const fs=require('node:fs'),dest=path.resolve(__dirname,'../.cache')
   fs.mkdirSync(dest,{recursive:true})
   for(const theme of [0,1,2]){
    const data=await page.evaluate(render,[1,.28,theme,true])
    fs.writeFileSync(path.join(dest,'lantern-'+theme+'.pcm'),Buffer.from(data,'base64'))
   }
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
