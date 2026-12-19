const {chromium}=require(require.resolve('playwright',{paths:[__dirname,require('path').resolve(__dirname,'../../../tiangong')]})),path=require('path'),{pathToFileURL}=require('url'),fs=require('fs');
const url=pathToFileURL(path.resolve(__dirname,'../验收/旷野测试/index.html')).href;
(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
 const p=await b.newPage({viewport:{width:1280,height:720}})
 p.on('requestfailed',r=>{console.log('REQUEST FAIL',r.url().split('/').at(-1));process.exitCode=1});p.on('pageerror',e=>console.log('ERROR',e.message,e.stack?.slice(0,270)));p.on('console',e=>{if(e.type()==='error'||e.type()==='warning')console.log(e.text().slice(0,265))})
 p.setDefaultTimeout(30000)
 const snap=n=>p.screenshot({path:path.resolve(__dirname,'../验收/测试截图/qa-'+n+'.jpg'),quality:92})
 try{
 await p.goto(url);await p.waitForSelector('#title:visible')

 await p.context().setOffline(true);

 await p.click('#start');await p.click('#advance');await p.waitForSelector('#hud:visible')
 const a=(fn)=>p.evaluate(fn)
 const key=k=>p.keyboard.press(k)
 const act=s=>p.locator(s).first().click()
 const at=k=>act('[data-at="'+k+'"]')
 const draw=async(n,func)=>{await a(func);await snap(n)}
 await a(()=>{window.step=(d)=>{for(let i=0;i<30*d;i++)lab.tick(1/30);lab.draw()};step(5)})
 await snap('center')
 await key('m');await snap('atlas');await act('[data-town="1"]');await at('route')
 await key('l');await snap('log');await at('bag');await snap('pack');await key('Escape')
 await draw('lift',()=>{const v=lab.raw.field.vents[0];lab.set(v.x,v.z);lab.keyOn('r');lab.up('r');step(1.8)})
 await draw('wing',()=>{lab.keyOn('w');lab.view(-.44,.15);step(1.05);lab.up('w')})
 await draw('mountain',()=>{const peak=lab.raw.field.peaks[0].pos;lab.set(peak.x,peak.z);lab.view(Math.atan2(peak.x,peak.z),.28);step(1.5)})
 await draw('village',()=>{let q=lab.raw.field.posts[0];lab.set(q.x-4,q.z+10);step(3.6)})
 await key('m');await act('[data-town="0"]');await snap('visited');await at('story');await snap('story');await key('Escape')
 await draw('town',()=>{let q=lab.raw.field.posts[1];lab.set(q.x-3.25,q.z+10.5);step(3.6)})
 await draw('dusk',()=>{lab.raw.field.data.hour=18;step(.13)})
 await draw('night',()=>{lab.raw.field.data.hour=20;step(.13)})
 await draw('relic',()=>{let q=lab.raw.field.posts[3];lab.raw.field.data.hour=11;lab.set(q.x,q.z+4);step(3.6)})
 await a(()=>{let s=lab.raw.field.posts[0];lab.set(s.pos.x,s.pos.z+1.6);step(.1);lab.keyOn('e')})
 await snap('chat')
 console.log(await a(()=>({perf:lab.raw.renderer.info.render,stats:lab.raw.renderer.info.memory})))
 await p.reload();await p.waitForSelector('#title:visible');await act('#start');await p.waitForSelector('#hud:visible')
 console.log('reload',await a(()=>lab.raw.field.area?.place))
 await p.setViewportSize({width:390,height:844});await a(()=>{for(let i=0;i<120;i++)lab.tick(1/30);lab.draw()});await snap('short')
 await key('m');await snap('miniAtlas');await key('Escape')
 await p.setViewportSize({width:844,height:390});await snap('wide')
}catch(e){console.log(String(e),await p.locator('body').innerText().then(v=>v.slice(-330)));await snap('error');process.exitCode=1}finally{await b.close()}})()
