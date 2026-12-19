const {chromium}=require(require.resolve('playwright',{paths:[__dirname,require('path').resolve(__dirname,'../../../tiangong')]})),path=require('path'),{pathToFileURL}=require('url'),fs=require('fs');
const url=pathToFileURL(path.resolve(__dirname,'../验收/旷野测试/index.html')).href;
(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
 const p=await b.newPage({viewport:{width:1280,height:720}})
 p.on('pageerror',e=>console.log('ERROR',e.message,e.stack?.slice(0,270)));p.on('console',e=>{if(e.type()==='error'||e.type()==='warning')console.log(e.text().slice(0,265))})
 p.setDefaultTimeout(30000)
 const snap=n=>p.screenshot({path:path.resolve(__dirname,'../验收/测试截图/qa-'+n+'.jpg'),quality:92})
 try{
 await p.goto(url);await p.waitForSelector('#title:visible')

 await p.context().setOffline(true);await snap('menu')
 const test=JSON.parse(fs.readFileSync(path.join(__dirname,'puzzle-test.json'),'utf8'))
 await p.click('#start')
 for(let l=1;l<=7;l++){
  await p.waitForSelector('#talk:visible')
  await p.click('#advance');await p.waitForSelector('#hud:visible')
  if(l===1){await p.waitForTimeout(750);await snap('meadow')}
  const log=await p.evaluate(([l,seq])=>{
   const a=globalThis.lab,log=[],step=(t)=>{for(let i=0;i<t*30&&a.snapshot.view==='game';i++)a.tick(1/30)}
   const key=k=>{a.keyOn(k);a.up(k)}
   for(let [x,z]of a.raw.chests.map(q=>[q.pos.x,q.pos.z])){a.set(x,z);step(.05);key('e');if(a.snapshot.view==='memory'){key('e');key('e')}step(.07)}
   if(Object.keys(a.snapshot.data.jewels).length!==l*3)throw Error('crystal '+l+' '+JSON.stringify(a.snapshot.data.jewels))
   for(let f of a.raw.foes.filter(f=>!f.side)){
    a.set(f.pos.x,f.pos.z+2.41);a.keyOn('j');step(4.1);a.up('j')
   }
   log.push(['enemies',a.snapshot.data.defeated,a.snapshot.hp])
   for(let i of seq){
     const q=a.snapshot.points[i];a.set(q.x,q.z+1.41);step(.07);key('e');step(.14)
   }
   log.push(['puzzle',a.snapshot.state,a.snapshot.task])
   a.set(0,-616.1);a.keyOn('w');step(4);a.up('w')
   log.push(['bridge',a.snapshot.view,a.snapshot.state,a.snapshot.p]);return log
  },[l,test[l-1]])
  console.log(l,JSON.stringify(log))
  if(!await p.locator('#veil').isVisible()){await snap('fail'+l);break}
  await p.locator('#panel .gold').first().click()
  await p.evaluate(()=>{if(lab.snapshot.view==='reveal')lab.keyOn('space')})
  await p.evaluate(()=>{lab.keyOn('w');for(let i=0;i<26;i++)lab.tick(1/30);lab.up('w');lab.draw()})
  if([1,4,7].includes(l))await snap('boss'+l)
  let result=await p.evaluate(()=>{
    const a=globalThis.lab,step=t=>{for(let i=0;i<t*30&&a.snapshot.view==='game';i++)a.tick(1/30)}
    if([2,5,6].includes(a.snapshot.level))a.keyOn('f');step(.15);a.up('f')
    let phases=new Set(),blocks=0,rolls=0
    for(let j=0;j<560&&a.snapshot.view==='game';j++){
      let s=a.snapshot;phases.add(s.state);let [life,x,z]=s.foes[0];let d=Math.hypot(x-s.p[0],z-s.p[1])
      if(s.state==='heart'){
        a.up('j');if(d>5.3)a.keyOn('w');else{a.up('w');a.keyOn('k')}
      }else if(life>0){
        const act=a.raw.boss.action,tt=act?act.remaining-act.t/2:0
        if(act&&tt<.77&&tt>-.06){
          a.up('j');a.up('w');if(tt<.25){a.keyOn('k');blocks++}
          step(.095);continue
        }else a.up('k')
        
        if(d>5.2){a.keyOn('w');a.up('j')}else{a.up('w');a.keyOn('j')}
        if(a.raw.player.en>=100)a.keyOn('q')
      }
      step(.115)
    }
    a.up('j');a.up('k');a.up('w');return [a.snapshot.data.won,a.snapshot.hp,a.snapshot.foes[0][0],Array.from(phases),a.snapshot.view,blocks,document.querySelector('h2')?.textContent]
  })
  console.log('fight',l,result)
  if(l===7||result[0]<l){await snap('result'+l); if(result[0]!==7)throw Error('campaign '+l);break}
  await p.locator('#panel .gold').first().click()
 }
}catch(e){console.log(String(e),await p.locator('body').innerText().then(v=>v.slice(-330)));await snap('error');process.exitCode=1}finally{await b.close()}})()

