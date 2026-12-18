const assert=require('node:assert/strict')
const path=require('node:path'),{pathToFileURL}=require('node:url')
const {buildSync}=require('esbuild'),{chromium}=require('playwright')
const {mkdirSync}=require('node:fs')
const entry=buildSync({
 absWorkingDir:__dirname,write:false,bundle:true,stdin:{resolveDir:__dirname,contents:`
 import {createNightShift} from './src/nightShift.js'
 const popup=document.querySelector('dialog'),panel=popup.querySelector('section')
 document.getElementById('load').hidden=true
 const shift=createNightShift({popup,panel,sound:{sfx(){}},openPanel(title,html){
  popup.querySelector('h2').textContent=title;panel.innerHTML=html
  if(!popup.open)popup.showModal()
 }})
 document.getElementById('close').onclick=()=>popup.close()
 window.shift=shift;shift.open()
 `}
}).outputFiles[0].text
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
  const p=await browser.newPage({hasTouch:true})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.route('**/game.js',r=>r.fulfill({body:entry,contentType:'application/javascript'}))
  await p.goto(pathToFileURL(path.resolve(__dirname,'index.html')).href)
  const shot=async key=>{
   if(!process.argv.includes('--shots'))return
   mkdirSync(path.join(__dirname,'../.cache'),{recursive:true})
   await p.screenshot({path:path.resolve(__dirname,'../.cache/shift-'+key+'.png')})
  }
  for(const [width,height] of [[1080,720],[320,568],[390,844],[844,390],[667,375]]){
   await p.setViewportSize({width,height})
   await shot(width)
   const box=await p.locator('dialog').evaluate(el=>({horizontal:el.scrollWidth-el.clientWidth,vertical:el.scrollHeight-el.clientHeight}))
   assert.equal(box.horizontal,0);assert.equal(box.vertical,0)
  }
  await p.setViewportSize({width:390,height:844})
  const label=()=>p.textContent('.nsBoard')
  const initial=await label()
  await p.tap('[data-how]');await p.tap('[data-back]')
  assert.equal(initial,await label())
  await p.tap('[data-turn="0"]')
  const once=await label()
  assert.notEqual(initial,once)
  assert(await p.locator('[data-turn="2"]').isDisabled())
  await p.locator('[data-turn="2"]').evaluate(b=>b.click())
  assert.equal(await label(),once)
  await p.reload();assert.equal(once,await label())
  await p.tap('[data-reset]');await p.tap('[data-back]');assert.equal(once,await label())
  await p.tap('[data-reset]');await p.tap('[data-retry]');assert.equal(initial,await label())
  for(let n=0;n<12;n++)await p.locator('.nsGuest:enabled,.nsRestock [data-turn="4"]:enabled').first().tap()
  await shot('end')
  const score=await p.innerText('.nsEnd strong')
  assert.equal(score,'口碑 101')
  await p.reload();assert.equal(await p.innerText('.nsEnd strong'),score)
  await p.tap('[data-retry]')
  for(const i of [0,0,5,4,0,4,3,2,0,2,0,0])await p.tap('[data-turn="'+i+'"]')
  assert.equal(await p.innerText('.nsEnd strong'),'口碑 137')
  assert.equal(await p.innerText('.nsEnd h3'),'一夜满堂')
  await shot('win')
  await p.tap('[data-new]');assert.equal(await p.locator('.nsGuest').count(),3)
  assert((await p.innerText('.nsBottom')).includes('137'))
  assert.deepEqual(errors,[])
  console.log('Night shift: phone, desktop, resume, replay, 12 turns, result and best score passed.')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
