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

 await p.click('#start');await p.waitForSelector('#talk:visible');await p.click('#advance');await p.waitForSelector('#hud:visible')
 const report=await p.evaluate(()=>{
    const a=lab,F=a.raw.field
    window.step=d=>{for(let j=0;j<30*d;j++)a.tick(.033);a.draw()}
    step(4)
    return [F.entrances.length,F.routes.map(q=>[q.kind,q.x,q.y,q.z]),F.entrances.filter(q=>q.hiddenSuite).length,a.raw.renderer.info.render]
 })
 console.log(report);await snap('big-field')
 for(const kind of ['cave','dungeon','shop','suite','home','inn','workshop','archive']){
   const test=await p.evaluate(kind=>{
      let door=lab.raw.field.entrances.find(q=>kind==='suite'?q.hiddenSuite:q.kind===kind)
      if(!door)return
      window.door=door
      const {x,z,a}=door
      lab.set(x+5*Math.sin(a),z+5*Math.cos(a));lab.view(a,.25);step(3.2);return door.name
   },kind)
   if(!test)continue
   await snap('gate-'+kind)
   console.log(kind,test,await p.evaluate(()=>{
     lab.set(door.x,door.z);lab.tick(.033)
     const txt=lab.nearest()?.text;lab.interact()
     if(!lab.raw.room)throw Error('cannot enter '+txt)
     step(2.7);return [txt,lab.raw.room.entry.id,lab.raw.player.pos.toArray()]
   }))
   await snap('inside-'+kind)
   await p.keyboard.press('m');await p.waitForSelector('#plan:visible',{timeout:4000});await p.waitForTimeout(480);await snap('plan-'+kind)
   if(kind==='cave'||kind==='inn'){
     await p.getByRole('button',{name:'查看线索',exact:true}).click()
     await p.getByRole('button',{name:'返回平面图',exact:true}).click()
     await p.getByRole('button',{name:'回到门外',exact:true}).click()
     if(!await p.evaluate(()=>!lab.raw.room))throw Error('indoor map exit failed '+kind)
     continue
   }
   await p.keyboard.press('Escape')
   await p.evaluate(()=>lab.exit())
 }
}catch(e){console.log(String(e),await p.locator('body').innerText().then(v=>v.slice(-330)));await snap('error');process.exitCode=1}finally{await b.close()}})()

