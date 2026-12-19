const {chromium}=require(require.resolve('playwright',{paths:[__dirname,require('path').resolve(__dirname,'../../../tiangong')]})),path=require('path'),{pathToFileURL}=require('url'),fs=require('fs');
const url=pathToFileURL(path.resolve(__dirname,'../验收/发行版解压/创界山七境/index.html')).href;
(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
 const p=await b.newPage({viewport:{width:1280,height:720}})
 p.on('pageerror',e=>console.log('ERROR',e.message,e.stack?.slice(0,270)));p.on('console',e=>{if(e.type()==='error'||e.type()==='warning')console.log(e.text().slice(0,265))})
 p.setDefaultTimeout(30000)
 const snap=n=>p.screenshot({path:path.resolve(__dirname,'../验收/测试截图/qa-'+n+'.jpg'),quality:92})
 try{
 const requests=[],errors=[];
 p.on('pageerror',e=>errors.push(e.message));p.on('requestfailed',r=>{if(r.failure()?.errorText!=='net::ERR_ABORTED')errors.push(r.url())})
 p.on('request',r=>{if(!r.url().match(/^(file:|data:|blob:)/))requests.push(r.url())});await p.context().setOffline(true)
 await p.goto(url);await p.waitForSelector('#title:visible')

 await p.waitForTimeout(940)
 const shot=name=>p.screenshot({path:path.resolve(__dirname,'../验收/实机截图与视频/'+name+'.jpg'),quality:95})
 if(!await p.evaluate(()=>!window.lab))throw Error('test hook in release')
 console.log('Production hook check passed')
 await shot('标题');await p.click('#start');await p.waitForSelector('#talk:visible');await shot('剧情')
 await p.keyboard.press('e');await p.waitForSelector('#hud:visible')
 await p.waitForTimeout(4100);await shot('第一界层');await p.keyboard.down('w');await p.waitForTimeout(1060);await p.keyboard.up('w');await p.keyboard.press('Space')
 await p.keyboard.press('m');await p.waitForSelector('#atlasMap:visible')
 await p.waitForTimeout(480);await shot('探索地图')
 await p.click('button[data-town="0"]');await p.click('[data-at="streets"]')
 await p.waitForSelector('#townPlan');await p.waitForTimeout(320);await shot('街区平面图')
 await p.click('button[data-at="journal"]');await shot('委托');await p.click('button[data-at="bag"]');await shot('背包')
 await p.click('button[data-at="layers"]');await p.waitForFunction('document.querySelectorAll(".landlist img").length===8 && Array.from(document.querySelectorAll(".landlist img")).every(i=>i.complete&&i.naturalWidth>10)')
 await p.waitForTimeout(300);await shot('行旅图')
 await p.click('#panel .actions button:nth-child(2)')
 await p.locator('button').filter({hasText:/51 话/}).last().click()
 await p.waitForFunction('document.querySelector(".storybook img")?.naturalWidth>10')
 await shot('纪行')
 const found=await p.evaluate(async()=>{const images=Array.from({length:51},(_,i)=>'assets/story'+(1+i)+'.jpg');await Promise.all(images.map(src=>{const im=new Image;im.src=src;return im.decode()}));return images.length})
 console.log('Story images',found)
 if(errors.length||requests.length)process.exitCode=1
 console.log('Offline',requests,'errors',errors,await p.evaluate(()=>performance.getEntriesByType('resource').length))
}catch(e){console.log(String(e),await p.locator('body').innerText().then(v=>v.slice(-330)));await snap('error');process.exitCode=1}finally{await b.close()}})()


