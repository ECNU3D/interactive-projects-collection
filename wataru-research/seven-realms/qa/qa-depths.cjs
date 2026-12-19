// Test-only harness: the avatar is staged at the outside of each door.
// Within the depths only W, changing camera heading, E/J/K/T and game ticks are used.
const path=require('node:path')
const {pathToFileURL}=require('node:url')
const {chromium}=require(require.resolve('playwright',{paths:[__dirname,path.resolve(__dirname,'../../../tiangong')]}))
const es=require(require.resolve('esbuild',{paths:[__dirname,path.resolve(__dirname,'../../../tiangong')]}))
const base=path.dirname(require.resolve('three',{paths:[__dirname,path.resolve(__dirname,'../../../daguanyuan')]}))
const url=pathToFileURL(path.resolve(__dirname,'../验收/旷野测试/index.html')).href
const spec=es.buildSync({stdin:{resolveDir:__dirname,contents:`
 import {walkthrough,makeWalker} from './depths-test.js'
 import {makePlan} from '../src/depths-plan.js'
 window.depthQA={walkthrough,makeWalker,makePlan}
`},platform:'browser',format:'iife',bundle:true,write:false,alias:{three:path.join(base,'three.module.js')}}).outputFiles[0].text
async function run(){
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
 try{
   const page=await browser.newPage({viewport:{width:960,height:540}})
   page.on('pageerror',e=>{process.exitCode=1;console.error(e.message)})
   page.on('requestfailed',r=>{process.exitCode=1;console.error(r.url(),r.failure())})
   page.setDefaultTimeout(60000)
   await page.context().setOffline(true)
   await page.goto(url);await page.waitForSelector('#title:visible')
   await page.addScriptTag({content:spec})
   await page.click('#start')
   const results=[]
   for(let l=1;l<=7;l++){
     if(l>1)await page.evaluate(l=>lab.prepare(l),l)
     await page.waitForSelector('#talk:visible');await page.click('#advance')
     await page.waitForSelector('#hud:visible')
     for(let large of [false,true]){
       const log=await page.evaluate(play,[l,large]);console.log('DEPTH',JSON.stringify(log));results.push(log)
     }
   }
   const sum=k=>results.reduce((v,s)=>v+s[k],0)
   const check=await page.evaluate(()=>Object.values(lab.snapshot.data.atlas).flatMap(q=>Object.values(q.depths||{})).length)
   console.log('TOTAL',JSON.stringify({areas:check,walked:Math.round(sum('walked')),chests:sum('chests'),seconds:Math.round(sum('seconds')),attacks:sum('attacks')}))
   if(check!==14||sum('chests')!==42)process.exitCode=1
 }finally{await browser.close()}
}
function play([l,large]){
 const a=lab,{walkthrough,makePlan,makeWalker}=window.depthQA
 const F=a.raw.field,p=a.raw.player,kind=large?'dungeon':'cave'
 const door=F.entrances.find(q=>q.kind===kind)
 const pos=()=>p.pos,near=(x,z)=>Math.hypot(pos().x-x,pos().z-z)
 const assert=(ok,msg)=>{if(!ok)throw Error(door.name+' '+msg+' '+JSON.stringify({view:a.snapshot.view,x:pos().x,z:pos().z,hp:p.hp,goal:a.snapshot.task}))}
 const tap=k=>{a.keyOn(k);a.up(k)}
 a.set(door.x,door.z);tap('e')
 const room=a.raw.room
 assert(room?.entry.id===door.id,'door')
 const state=F.rec.depths[door.id],plan=makePlan(l,large),walker=makeWalker(room,plan)
 let seconds=0,walked=0,attacks=0
 const step=dt=>{
    const x=pos().x,z=pos().z;a.tick(dt)
    seconds+=dt;walked+=near(x,z)
    assert(a.snapshot.view==='game','unexpected panel')
 }
 const wait=sec=>{for(let j=0;j<Math.round(sec*30);j++)step(1/30)}
 function approach(x,z,limit){
   const d=near(x,z)
   if(d<=limit+.001)return
   a.view(Math.atan2(pos().x-x,pos().z-z),.47)
   a.keyOn('w');step(Math.min(.05,(d-limit)/5.3));a.up('w')
 }
 function feed(){
   if(p.hp<p.cap-24&&F.bag.meal>0)tap('t')
 }
 function go(q){
   feed()
   if(p.remaining>0)wait(.66)
   const path=walker(pos(),q)
   for(let [x,z] of path){
     for(let count=0;count<12&&near(x,z)>.018;count++)approach(x,z,0)
     if(near(x,z)>.3)assert(false,'wall target '+x+' '+z)
   }
 }
 step(.02)
 for(const op of walkthrough(l,large)){
   if(op.kind==='go')go(op)
   if(op.kind==='E'){
     assert(a.nearest(),'E')
     tap('e')
   }
   if(op.kind==='hold'){
     a.keyOn('k');wait(2.31);a.up('k');step(.02)
   }
   if(op.kind==='wall'||op.kind==='golem'){
     const objective=()=>op.kind==='wall'?state.broken:state.guardGone
     for(let i=0;i<11&&!objective();i++){
       feed()
       for(let j=0;j<5;j++)approach(op.x,op.z,1.46)
       a.keyOn('j');wait(.35);a.up('j');wait(.48);attacks++
     }
     assert(objective(),'strike '+op.kind)
   }
 }
 assert(!a.raw.room,'return to surface')
 assert(state.cleared&&state.solved&&state.broken&&state.guardGone&&state.opened.length===3,'completion')
 const before=JSON.stringify(F.bag)
 a.set(door.x,door.z);tap('e')
 assert(a.raw.room?.entry.id===door.id,'reentry')
 assert(!a.raw.room.map.markers.some(m=>m.type==='chest'||m.type==='enemy'||m.type==='switch'),'restore')
 assert(JSON.stringify(F.bag)===before,'double reward')
 tap('e');assert(!a.raw.room,'second exit')
 return {level:l,name:door.name,walked:+walked.toFixed(1),seconds:+seconds.toFixed(2),attacks,chests:state.opened.length,hp:p.hp}
}
run().catch(e=>{console.error(e.message);process.exitCode=1})
