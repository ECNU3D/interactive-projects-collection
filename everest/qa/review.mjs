import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome'})
const errors=[]
try{
 const p=await browser.newPage({viewport:{width:1366,height:768}})
 p.on('pageerror',e=>errors.push(e.message))
 const open=file=>p.goto(pathToFileURL(process.cwd()+'/preview/'+file+'.html').href)
 await open('footage')
 const wait=()=>p.waitForFunction(()=>{
   const pair=[...document.querySelectorAll('video')]
   const labels=[...document.querySelectorAll('output')]
   return pair.every((v,i)=>v.readyState>=2&&!v.seeking&&Math.abs(v.currentTime-parseFloat(labels[i].textContent.split('　')[1]))<.014)
 },null,{timeout:6000})
 for(const [i,b] of (await p.locator('nav button').all()).entries()){
   await b.click();await wait()
   await p.keyboard.press('ArrowRight');await wait()
   assert.equal(await p.locator('input').inputValue(),'1')
   if(i===1)await p.screenshot({path:'.cache/review8.jpg'})
   await p.locator('input').press('End');await wait()
   assert.equal(await p.locator('#next').isDisabled(),true)
   console.log(await b.innerText(),await p.innerText('strong'))
 }
 await p.setViewportSize({width:390,height:844})
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 await open('compare')
 for(const b of await p.locator('button[aria-pressed],#model button,#light button').all()){
   await b.click()
   await p.evaluate(()=>Promise.all([...document.images].map(im=>im.decode())))
 }
 const choices=await p.locator('select option').count()
 assert.equal(choices,18)
 for(let i=1;i<choices;i++){
   await p.selectOption('select',{index:i})
   await p.evaluate(()=>Promise.all([...document.images].map(im=>im.decode())))
 }
 console.log('all 17 comparison pairs decoded')
 assert.deepEqual(errors,[])
}finally{await browser.close()}
