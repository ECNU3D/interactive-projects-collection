// Fresh, offline house and underground entrance sweep. Move to the nominal
// door point, let actual collisions settle, then use the normal E interaction.
// The test-only coordinate setter skips travel between individual buildings.
const {chromium}=require(require.resolve('playwright',{paths:[__dirname,require('path').resolve(__dirname,'../../tiangong')]}))
const path=require('node:path'),{pathToFileURL}=require('node:url')
const url=pathToFileURL(path.resolve(__dirname,'../本地素材库/游戏验收/旷野测试/index.html')).href

async function run(){
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
 try{
   const p=await browser.newPage({viewport:{width:960,height:540}})
   p.on('pageerror',e=>{console.error('JS',e);process.exitCode=1})
   p.on('requestfailed',r=>{console.error('asset',r.url());process.exitCode=1})
   p.setDefaultTimeout(35000)
   const layers=[]
   await p.context().setOffline(true)
   await p.goto(url);await p.click('#start')
   for(let level=1;level<=7;level++){
     if(level>1)await p.evaluate(l=>lab.prepare(l),level)
     await p.waitForFunction(l=>lab.snapshot.level===l&&lab.snapshot.view==='talk',level)
     await p.keyboard.press('e');await p.waitForSelector('#hud:visible')
     const results=await p.evaluate(testEntrances)
     layers.push(results)
     console.log('Doors',level,JSON.stringify(results))
   }
   await p.reload();await p.click('#start');await p.waitForSelector('#hud:visible')
   const sum=key=>layers.reduce((s,q)=>s+q[key],0)
   const readback=await p.evaluate(()=>Object.values(lab.snapshot.data.atlas).map(q=>q.entered.length))
   const saved=readback.every((v,i)=>v===layers[i].total)&&readback.length===7
   console.log('DOORS',JSON.stringify({houses:sum('houses'),caves:sum('caves'),dungeons:sum('dungeons'),pass:sum('pass'),total:sum('total'),readback,saved}))
   if(sum('pass')!==sum('total')||sum('caves')!==7||sum('dungeons')!==7||!saved)process.exitCode=1
 }finally{await browser.close()}
}

function testEntrances(){
 const a=globalThis.lab,{field,world,player}=a.raw
 const doors=field.entrances
 const result={houses:0,caves:0,dungeons:0,pass:0,total:doors.length,largestShift:0,failed:[]}
 const step=()=>{a.tick(1/30);a.tick(1/30)}
 const distance=q=>Math.hypot(player.pos.x-q.x,player.pos.z-q.z)
 const check=(status,msg)=>{if(!status)throw Error(msg)}
 function clearance(o){
    const dx=player.pos.x-o.x,dz=player.pos.z-o.z
    if(!o.halfW)return Math.hypot(dx,dz)-o.r
    const c=Math.cos(o.a||0),s=Math.sin(o.a||0)
    return Math.hypot(Math.max(0,Math.abs(dx*c-dz*s)-o.halfW),Math.max(0,Math.abs(dx*s+dz*c)-o.halfD))
 }
 const list=new Set()
 for(const q of doors){
   result[q.kind==='cave'?'caves':q.kind==='dungeon'?'dungeons':'houses']++
   try{
     check(!list.has(q.id),'duplicate id');list.add(q.id)
     a.set(q.x,q.z);step()
     const before=a.nearest()?.text
     a.interact()
     check(a.raw.room?.entry.id===q.id,'entry '+before+' / '+(a.raw.room?.entry.id||a.snapshot.view))
     step()
     const after=a.nearest()?.text
     a.interact()
     check(!a.raw.room&&a.snapshot.view==='game','exit '+after)
     step()
     const moved=distance(q)
     check(moved<2.75,'drift '+moved)
     check(Math.abs(player.pos.y-world.ground(player.pos.x,player.pos.z))<.06,'unsupported')
     for(const o of world.obstacles)if(player.pos.y<=(o.y||0)+(o.h||3.4))check(clearance(o)>=.507,'inside obstacle '+JSON.stringify([o.x,o.z,clearance(o)]))
     for(const o of field.blocks)check(clearance(o)>=.487,'inside item '+JSON.stringify([o.x,o.z,clearance(o)]))
     check(field.rec.inside==null&&field.rec.entered.includes(q.id),'save missing')
     result.largestShift=Math.max(result.largestShift,+moved.toFixed(3))
     result.pass++
   }catch(e){
     result.failed.push([q.id,q.name,e.message])
     if(a.raw.room)a.exit()
     if(a.snapshot.view!=='game')a.keyOn('escape')
   }
 }
 return result
}
run().catch(e=>{console.error(e);process.exitCode=1})
