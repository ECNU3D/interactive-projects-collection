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

 await p.click('#start')
 for(let l=1;l<=7;l++){
  await p.waitForSelector('#talk:visible');await p.click('#advance')
  await p.waitForSelector('#hud:visible')
  await p.evaluate(()=>{
    const a=lab,F=a.raw.field,peak=F.trial.target.pos
    a.set(peak.x,peak.z);a.tick(1/30);a.keyOn('e');a.up('e')
    const btn=()=>document.querySelector('#panel .gold').click()
    btn()
    a.keyOn('r');a.up('r');for(let i=0;i<4;i++)a.tick(1/30)
    if(a.snapshot.view!=='panel'||F.trial.active)throw Error('cancel')
    btn()
    for(let i=0;i<7;i++)a.tick(1/30)
    a.draw()
  })
  if(l===1)await snap('wind')
  console.log('trial',l,await p.evaluate(()=>{
    const a=lab,F=a.raw.field,v=a.raw.player
    const tap=k=>{a.keyOn(k);a.up(k)}
    const btn=i=>document.querySelectorAll('#panel .actions button')[i].click()
    const step=d=>{for(let i=0;i<30*d&&a.snapshot.view==='game';i++)a.tick(1/30)}
    for(let t=0;t<1000&&F.trial.active;t++){
       let target=F.trial.target.pos,s=v.pos
       const yaw=Math.atan2(a.raw.camera.position.x-s.x,a.raw.camera.position.z-s.z)
       const want=Math.atan2(s.x-target.x,s.z-target.z)
       let rot=Math.atan2(Math.sin(want-yaw),Math.cos(want-yaw))
       const key=rot<0?'arrowright':'arrowleft'
       if(Math.abs(rot)>.024&&Math.hypot(target.x-s.x,target.z-s.z)>1.6)a.keyOn(key)
       a.tick(1/60);a.up(key)
    }
    if(!F.rec.windBest)throw Error('trial: '+document.querySelector('#panel').innerText.slice(0,145))
    btn(2)
    for(let c of F.camps){
      a.set(c.pos.x,c.pos.z+1.55);step(.08);a.keyOn('j');step(.33);a.up('j')
      if(!c.cool||!F.draft(v.pos))throw Error('gust '+c.i)
      step(.35);tap('r');step(.8)
      if(!v.glide)throw Error('jump')
      tap('j');step(1)
      if(v.plunge||v.jump>0)throw Error('dive')
      if(c.guardian.hp){a.keyOn('j');step(3);a.up('j')}
    }
    if(F.rec.flags.length!==3)throw Error('camps '+F.rec.flags)
    return [F.rec.windBest.toFixed(2),F.bag.wind,F.rec.flags]
  }))
  if(l<7)await p.evaluate(l=>lab.prepare(l),l+1)
 }
}catch(e){console.log(String(e),await p.locator('body').innerText().then(v=>v.slice(-330)));await snap('error');process.exitCode=1}finally{await b.close()}})()
