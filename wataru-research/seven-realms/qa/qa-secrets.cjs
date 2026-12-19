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
 const at=k=>p.click('[data-at="'+k+'"]')
 await p.keyboard.press('m');await p.waitForTimeout(450);await snap('outer')
 await p.click('[data-town="0"]');await at('streets');await p.waitForTimeout(400);await snap('streets')
 await p.locator('[data-door]').first().click()
 console.log('tracking',await p.evaluate(()=>lab.raw.field.rec.track))
 await p.keyboard.press('m');await p.locator('[data-below]').first().click();await p.waitForTimeout(400);await snap('below');await at('trackgate:0')
 await p.evaluate(()=>{const a=lab,F=a.raw.field;let d=F.entrances.find(q=>q.hiddenSuite);a.set(d.x,d.z);a.interact();for(let i=0;i<80;i++)a.tick(.04);a.draw()})
 await snap('house-save');await p.reload();await p.click('#start');await p.waitForSelector('#hud:visible')
 if(!await p.evaluate(()=>lab.raw.room?.entry.hiddenSuite))throw Error('bad room save')
 await p.evaluate(()=>lab.interact())
 for(let i=1;i<=7;i++){
   if(i>1){await p.evaluate(i=>lab.prepare(i),i);await p.waitForSelector('#talk:visible');await p.click('#advance')}
   await p.keyboard.press('m');await p.waitForSelector('#atlasMap:visible')
   console.log('Street plans',i,await p.evaluate(()=>{
     const current=lab.raw.field.world
     const total=current.doors.length
     let count=0
     for(let j=0;j<6;j++){
        document.querySelector('[data-town="'+j+'"]').click()
        document.querySelector('[data-at="streets"]').click()
        const el=document.querySelector('#townPlan')
        if(!el||!current.townPlans[j].pavementMap?.width)throw Error('street plan '+j)
        count+=document.querySelectorAll('#panel [data-door]').length
        document.querySelector('[data-at="zoomBack"]').click()
     }
     if(count!==total)throw Error('door count '+count+' of '+total)
     return count
   }));await p.keyboard.press('Escape')
   console.log(i,await p.evaluate(i=>{
     const a=lab,F=a.raw.field
     const step=d=>{for(let k=0;k<30*d;k++)a.tick(1/30)}
     const go=(x,z)=>{a.set(x,z);step(.1)}
     const tap=(x,z)=>{go(x,z);let opt=a.nearest();if(!opt)throw Error('missing E '+x+', '+z);a.interact()}
     let count=0
     for(const d of F.entrances.filter(o=>o.hiddenSuite)){
        tap(d.x,d.z);const room=a.raw.room
        if(!room)throw Error('missing room '+d.name)
        const note=room.objects.find(o=>o.type==='note')
        tap(note.x,note.z+1.55);a.keyOn('escape')
        const lock=room.objects.find(o=>o.type==='switch')
        tap(lock.x,lock.z+1.5)
        const right=(i+d.town)%3
        document.querySelectorAll('#panel .actions button')[right].click()
        step(1)
        if(!room.log.unlock)throw Error('unlock failed '+d.name)
        go(0,lock.z+2);a.keyOn('w');step(1);a.up('w')
        const box=room.objects.find(o=>o.label==='打开密室宝箱')
        if(Math.abs(a.raw.player.pos.z-box.z)>2.7)throw Error('door blocked '+a.raw.player.pos.z+' '+box.z)
        a.interact()
        if(!room.log.secret)throw Error('lost treasure')
        a.exit();count++
     }
     for(let q of F.routes.slice(2))tap(q.x,q.z+1.88)
     if(count!==6||F.rec.shrines.length!==3)throw Error('hidden portals '+F.rec.shrines.length+' houses '+count)
     return [count,F.rec.shrines.length,F.bag.wind]
   },i))
 }
}catch(e){console.log(String(e),await p.locator('body').innerText().then(v=>v.slice(-330)));await snap('error');process.exitCode=1}finally{await b.close()}})()


