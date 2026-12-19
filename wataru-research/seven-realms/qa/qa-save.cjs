const {chromium}=require(require.resolve('playwright',{paths:[__dirname,require('path').resolve(__dirname,'../../../tiangong')]})),path=require('path'),{pathToFileURL}=require('url'),fs=require('fs');
const url=pathToFileURL(path.resolve(__dirname,'../验收/旷野测试/index.html')).href;
(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
 const p=await b.newPage({viewport:{width:1280,height:720}})
 p.on('pageerror',e=>console.log('ERROR',e.message,e.stack?.slice(0,270)));p.on('console',e=>{if(e.type()==='error'||e.type()==='warning')console.log(e.text().slice(0,265))})
 p.setDefaultTimeout(25000)
 const snap=n=>p.screenshot({path:path.resolve(__dirname,'../验收/测试截图/qa-'+n+'.jpg'),quality:92})
 try{
 await p.goto(url);await p.waitForSelector('#title:visible')

 const info=()=>p.evaluate(()=>lab.snapshot)
 const press=k=>p.keyboard.press(k)
 const act=()=>p.locator('#panel .gold').first().click()
 const step=n=>p.evaluate(t=>{for(let j=0;j<t&&lab.snapshot.view==='game';j++)lab.tick(1/30)},n)
 await p.waitForTimeout(800);await snap("menu");await p.click('#guide');await snap("guide");await act()
 await p.click('#start');await p.waitForSelector('#talk:visible');await press('e')
 await p.waitForSelector('#hud:visible');await step(142);await snap('hud')
 await press('h');await snap('hint');await press('e')
 await p.evaluate(()=>{lab.set(-15,9);lab.tick(.02);lab.draw()})
 await press('e');console.log('jewel',(await info()).data.jewels)
 await p.waitForSelector('#memory:visible');await snap('memory');await press('e');await press('e');await p.waitForSelector('#memory',{state:'hidden'})
 await press('m');await snap('map');await p.locator('button').filter({hasText:/回忆画卷/}).last().click();await p.waitForFunction('document.querySelector(".album img")?.naturalWidth>0');await p.waitForTimeout(350);await snap('album');await p.locator('button').filter({hasText:/51 话/}).last().click();await p.waitForFunction('document.querySelector(".storybook img")?.naturalWidth>0');await snap('storybook');await press('Escape');await act();await act()
 await press('Escape');await snap('pause');await act()
 await p.evaluate(()=>{let a=lab;for(let f of a.raw.foes.filter(f=>!f.side)){a.set(f.pos.x,f.pos.z+2.2);a.keyOn('j');for(let i=0;i<95;i++)a.tick(.04);a.up('j')}for(let n of [1,2]){let q=a.snapshot.points[n];a.set(q.x,q.z+1.4);a.tick(.03);a.keyOn('e')}
 a.set(0,-616);a.keyOn('w');for(let i=0;i<50;i++)a.tick(.04);a.up('w');a.draw()})
 await snap('bridge');console.log('bridge',await info())
 await p.keyboard.down('w');await p.waitForSelector('#panel .gold:visible');await p.keyboard.up('w');await snap('intro')
 await act()
 await p.waitForTimeout(1100);await snap('summon');await p.waitForTimeout(700);await snap('rise');await p.waitForSelector('#hud:visible');await p.evaluate(()=>{let a=lab;a.keyOn('space');a.tick(.02);a.up('space')})
 await step(2100);console.log("dead",await p.locator('h2').innerText());await act()
 await p.waitForFunction(()=>document.querySelector('#panel h2')?.innerText.includes('龙神丸')&&lab.snapshot.state==='arena')
 console.log('retry',await info());await p.reload();await p.waitForSelector('#title:visible');await p.click('#start')
 await p.waitForSelector('#panel .gold:visible');await act();await p.waitForSelector('#hud:visible')
 console.log('reload',await info());await snap('reload')
 await p.setViewportSize({width:390,height:844});await p.waitForTimeout(220);await snap('phone')
 await p.setViewportSize({width:844,height:390});await p.waitForTimeout(220);await snap('touch')
 }catch(e){console.log(String(e),await p.locator('body').innerText().then(v=>v.slice(-330)));await snap('error');process.exitCode=1}finally{await b.close()}})()

