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

 const seq=JSON.parse(fs.readFileSync(path.join(__dirname,'relic-test.json'),'utf8'))
 await p.click('#start')
 for(let l=1;l<=7;l++){
   await p.waitForSelector('#talk:visible');await p.click('#advance');await p.waitForSelector('#hud:visible')
   console.log(l,await p.evaluate(([l,test])=>{
     const a=globalThis.lab,raw=a.raw,F=raw.field,r=F.rec,b=F.bag
     const step=n=>{for(let i=0;i<30*n&&a.snapshot.view==='game';i++)a.tick(1/30)},e=()=>{a.keyOn('e');a.up('e')}
     const check=(q,label)=>{if(!q)throw Error(label+' / '+a.snapshot.view+' / '+document.querySelector('#prompt').textContent+' / '+document.querySelector('#panel').innerText.slice(-135))}
     const go=(p,x=0,z=.95)=>{a.set(p.x+x,p.z+z);step(.07)}
     const button=(i=0)=>document.querySelectorAll('#panel .actions button')[i].click()
     const talk=()=>{check(a.snapshot.view==='talk','chat');e()}
     const interact=(p,...args)=>{go(p,...args);e()}
     for(let foe of raw.foes.filter(f=>f.town)){go(foe.pos,0,2.38);a.keyOn('j');step(3.1);a.up('j')}
     check(a.snapshot.data.defeated.length===2,'guards')
     const first=F.posts[0]
     for(let s of F.posts){
       interact(s.pos);talk()
       if(!r.read.includes(s.i)){interact(s.pos);talk()}
       if(s.task){check(a.snapshot.view==='panel','ask'+s.i);button();check(F.status(s.i)===1,'accept')}
     }
     check(r.visited.length===6&&r.read.length===6,'visit')
     for(let d of F.devices){
       const box=F.loot.find(o=>o.lock===d.n)
       interact(box.pos);check(!r.opened.includes(box.i),'premature loot')
       for(let i of test[d.n]){const p=d.group.points[i];interact(p,0,.28);step(.21)}
       check(r.devices.includes(d.n),'relic'+d.n+' '+d.group.objective())
       interact(box.pos);check(r.opened.includes(box.i),'reward')
     }
     for(let s of F.todos){
       const q=s.task
       if(F.status(s.i)===1){
         const p=F.goalFor(s.i).pos
         if(q.kind==='fight'){go(p,0,2.3);a.keyOn('j');step(4.2);a.up('j')}
         else if(q.kind==='quiz'){interact(p);button(q.right)}
         else {interact(p);talk()}
       }
       check(F.status(s.i)===2,'return '+q.title)
       interact(s.pos);talk()
       if(F.status(s.i)===2){interact(s.pos);talk()}
       check(F.status(s.i)===3,'finish '+q.kind)
     }
     for(let q of F.loot.filter(q=>q.lock<0)){interact(q.pos,0,.21);check(r.opened.includes(q.i),'loot'+q.i+' '+q.pos.toArray())}
     for(let q of F.bushes){interact(q.pos,0,.1);check(r.picked.includes(q.k),'plant'+q.k)}
     check(r.opened.length===12&&r.picked.length===18&&b.seals===4*l,'counters')
     const old=b.meal
     interact(first.camp,0,.5);button();button();check(b.meal===old+2,'cook');button(4);button(2)
     step(.05);check(a.snapshot.data.hour>=20,'rest')
     raw.player.hp-=60;a.keyOn('t');check(b.meal===old+1&&raw.player.hp===raw.player.cap-15,'eat')
     F.travel(2);step(.05);check(F.area?.i===2,'travel')
     F.travel(-1);step(.2)
     const vent=F.vents[0];go(vent,0,0)
     a.keyOn('r');a.up('r');step(2)
     check(raw.player.glide&&raw.player.pos.y>14,'lift '+JSON.stringify(raw.player.pos))
     a.keyOn('w');step(3.1);a.up('w')
     check(raw.player.jump>1&&raw.player.pos.z<-22,'glide')
     a.keyOn('r');a.up('r');step(2.5);check(!raw.player.glide&&raw.player.jump===0,'land')
     return {visited:r.visited.length,devices:r.devices.length,opened:r.opened.length,picked:r.picked.length,quests:b.seals,wind:b.wind}
   },[l,seq[l-1]]))
   if(l<7)await p.evaluate(l=>lab.prepare(l),l+1)
 }
 await p.reload();await p.waitForSelector('#title:visible');await p.click('#start');await p.waitForSelector('#hud:visible')
 const report=await p.evaluate(()=>{const {bag,rec}=lab.raw.field;return [bag.seals,bag.wind,rec.opened.length,rec.picked.length,lab.raw.field.bushes.length,lab.raw.field.parcels.length]})
 if(report.join()!=='28,42,12,18,0,0')throw Error('save '+report)
 console.log('reload',report)
 await p.keyboard.press('m');await p.click('[data-at="layers"]');await p.click('[data-layer="1"]');await p.waitForSelector('#hud:visible')
 const first=await p.evaluate(()=>[lab.snapshot.level,lab.snapshot.data.defeated.length,lab.raw.field.rec.opened.length,lab.raw.field.rec.visited.length,lab.raw.field.rec.devices.length,lab.raw.field.bag.seals])
 if(first.join()!=='1,2,12,6,3,28')throw Error('cross layer '+first)
 console.log('revisit',first)
}catch(e){console.log(String(e),await p.locator('body').innerText().then(v=>v.slice(-330)));await snap('error');process.exitCode=1}finally{await b.close()}})()
