// Drives the same visible controls a keyboard player uses. No internal game state or clock overrides.
const path=require('node:path'),assert=require('node:assert/strict')
const {chromium}=require(require.resolve('playwright',{paths:[process.cwd(),path.resolve(__dirname,'../../tiangong')]}))
const root=path.resolve(__dirname,'..'),out=path.resolve(root,'../.cache/siege')
const entry=process.argv[2]||path.resolve(root,'dist/星之封印·星灵觉醒.html')
;(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'})
 try{
 let p=await browser.newPage({viewport:{width:1366,height:768},offline:true}),errors=[]
 p.on('pageerror',e=>{console.error(e);errors.push(e)})
 await p.goto(require('url').pathToFileURL(entry).href)
 const btn=a=>p.locator('button[data-a="'+a+'"]').first(),click=a=>btn(a).click({timeout:4200}),key=k=>p.keyboard.press(k),shot=id=>p.screenshot({path:path.join(out,id+'.jpg'),quality:92})
 const wait=n=>p.waitForTimeout(n)
 await click('start');await click('skipLesson');await click('school-0');await click('begin')
 for(let round of [0,1,2,4,5,6]){
  if(round===4){await wait(500);await shot('garden');await click('wish-2')}
  if(round){
   await click('shop')
   if(round===1){await click('store-2');await click('remove-3');await click('store-0')}
   if(await btn('repair').isEnabled())await click('repair')
   await click('store-1')
   const upgrade=p.locator('button[data-a^="upgrade-"]:enabled')
   let n=0
   for(let i of [11,37,1,2,15,38,3,13])if(await btn('upgrade-'+i).count()&&await btn('upgrade-'+i).isEnabled()){await click('upgrade-'+i);if(++n>=2)break}
   await click('close')
  }
  if(round===1||round===6){await wait(480);await shot('route'+round)}
  await click('fight-0')
  if(round<2)await click('speed')
  let casts=0,manual=0,prev=''
  for(let k=0;k<560;k++){
   const s=await p.evaluate(()=>{
    const el=document.querySelector('.hand')
    if(!el)return null
    const buttons=[...el.querySelectorAll('.card[data-id]')]
    let hand=buttons.map((e,i)=>({id:Number(e.dataset.id),ok:!e.classList.contains('dim'),combo:e.classList.contains('combo'),slot:i+1}))
    return {hand,ready:!!document.querySelector('.ultimate.ready'),aid:!document.querySelector('.summon.dim'),hint:document.querySelector('#hint').textContent,time:document.querySelector('#time').textContent,enemy:document.querySelector('#enemyval').textContent}
   })
   if(!s)break
   let warn=s.hint.includes('守住下'),target=warn&&k%4===0?'s':'w'
   if(round<4&&k===8||round>3&&k===22)await key('q')
   if(s.aid){await key('e');await key(round>1||warn||manual++%2?'s':'w')}
   if(s.ready){await key('Space');if(round===2){await wait(105);await shot('ultimate')}}
   let choices=s.hand.filter(o=>o.ok)
   let pick=choices.find(o=>o.combo)
   if(!pick)pick=choices.find(o=>s.hand.some(x=>[o.id,x.id].sort((a,b)=>a-b).join(',').match(/^(1,37|2,11|2,15|11,13|13,15|3,37|3,11|3,38)$/)))
   if(!pick)pick=choices.find(o=>[11,37,38,15,2].includes(o.id))||choices[0]
   if(pick){await key(String(pick.slot));await key(target);casts++}
   if(round===6&&k===12)await shot('bossfight')
   if(!round&&k===10)await shot('push')
   if(s.time!==prev&&Number(s.time.split(':')[1])%10===0){prev=s.time;console.log('night',round+1,s.time,'enemy',s.enemy,'casts',casts)}
   await wait(210)
  }
  await wait(490);await shot('result'+round)
  console.log((await p.locator('#screen').innerText()).slice(0,150))
  if(await p.locator('.end').count())break
  if(!round){
   await click('deck');await click('read-11');await click('close')
   await p.reload();await click('resume')
   await click('reroll')
   let found=p.locator('.caught')
   if(await found.count())await found.click()
   else await p.locator('.pick').first().click()

  }else await click('skip')
 }
 assert.deepEqual(errors,[])
 assert((await p.locator('.end').innerText()).includes('希望，诞生了'))
 await click('home');await p.reload()
 console.log(await p.locator('.record').textContent())
 await click('start');await click('mode-2');await click('school-1');await click('begin')
 await click('fight-0');await wait(520);await shot('endless')
 console.log('Campaign victory and endless restart OK')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

