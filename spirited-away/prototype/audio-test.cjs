const {chromium}=require('playwright'),path=require('path'),{pathToFileURL}=require('url'),assert=require('node:assert/strict')
process.chdir(path.resolve(__dirname,'..'))
require('node:fs').mkdirSync('.cache',{recursive:true})
;(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 try{
  const p=await b.newPage({viewport:{width:1360,height:770}})
  const errors=[]
  p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('network request')})
  p.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(-120))})
  await p.addInitScript(()=>{
   const A=window.Audio
   window.sounds=[]
   window.Audio=function(src){const a=new A(src);const name=Object.keys(window.__music).find(k=>window.__music[k]===src);window.sounds.push([name,a]);return a}
   window.requestAnimationFrame=fn=>window.nextFrame=fn
   window.sim=n=>{while(n--){window.ms=(window.ms||performance.now())+120;window.nextFrame(ms)}}
  })
  const url=pathToFileURL(path.resolve('output/千与千寻-3D漫游.html')).href
  await p.goto(url)
  const play=async n=>p.evaluate(n=>sim(n),n)
  const shot=async n=>{await p.waitForTimeout(185);await p.screenshot({path:'.cache/qa5'+n+'.jpg',quality:91})}
  const sounds=()=>p.evaluate(()=>window.sounds.map(([id,a])=>[id,a.currentTime,a.volume,a.paused]))
  const hit=async k=>{await p.keyboard.press(k);await play(1)}
  const waitAudio=async k=>p.waitForFunction(id=>window.sounds.some(([s,a])=>s===id&&!a.paused&&a.currentTime>.12),k,{polling:65,timeout:5500})
  const click=async sel=>p.locator(sel).evaluate(e=>e.click())
  await play(1);await shot('start')
  await hit('q');await waitAudio('t_stone');await waitAudio('bg_summer');await shot('mission')
  await p.keyboard.down('w');await play(4);await p.keyboard.up('w');await hit('e')
  await waitAudio('stone');await shot('speech')
  const list=await sounds()
  console.log('START',list)
  assert(list.find(r=>r[0]==='t_stone')[3])
  assert(list.find(r=>r[0]==='bg_summer')[2]<.18)
  await click('[data-say=stone]');await p.waitForTimeout(1250)
  assert((await sounds())[0][2]>.32)
  await click('[data-say=stone]');await waitAudio('stone')
  await hit('e');await waitAudio('t_tunnel')
  await hit('o');await shot('settings')
  await click('[data-say="warn"]');await waitAudio('warn')
  await click('#muteGame')
  assert((await sounds()).every(r=>r[3]))
  await click('#muteGame');await hit('Escape')
  await hit('j');await click('[data-chapter="4"]');await hit('e');await waitAudio('bg_rail')
  await shot('boat')
  await play(2);await hit('o');await click('#muteGame');await hit('o')
  await p.reload();await play(1);await hit('n')
  await p.waitForTimeout(300)
  assert((await sounds()).every(r=>r[3]))
  await hit('o');await click('#resetLevels');await hit('o')
  await hit('n');await waitAudio('t_boat')
  await p.setViewportSize({width:390,height:844});await p.waitForTimeout(125);await play(2);await shot('phone')
  await hit('o');await shot('phoneSound')
  const stats=await p.evaluate(async()=>{
   let k=Object.keys(__music),seconds=0,bad=[]
   for(let i=0;i<k.length;i+=6)await Promise.all(k.slice(i,i+6).map(key=>new Promise(resolve=>{
    const a=document.createElement('audio')
    a.onloadedmetadata=()=>{if(!Number.isFinite(a.duration)||a.duration<.32)bad.push(key);else seconds+=a.duration;resolve()}
    a.onerror=()=>{bad.push(key);resolve()}
    a.src=__music[key]
   })))
   return {tracks:k.length,seconds,bad}
  })
  console.log('RESULT',stats,errors)
  assert.equal(stats.tracks,116);assert.deepEqual(errors,[]);assert(!stats.bad.length)
 }catch(e){console.log(e);process.exitCode=1}finally{await b.close()}
})()
