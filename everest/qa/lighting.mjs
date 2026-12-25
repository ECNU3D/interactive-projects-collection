import {build} from 'esbuild'
import {chromium} from 'playwright'
import fs from 'node:fs'
import {routes} from '../src/expedition.js'
import {grip} from '../src/poles.js'
import assert from 'node:assert/strict'
const bundle=await build({entryPoints:['src/world.js'],bundle:true,write:false,globalName:'demo',loader:{'.glb':'binary','.jpg':'dataurl'}})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
fs.mkdirSync('preview/gi',{recursive:true})
const errors=[]
try{
const p=await browser.newPage({viewport:{width:1280,height:720}})
p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
p.on('pageerror',e=>errors.push(e.message))
await p.addScriptTag({content:bundle.outputFiles[0].text})
await p.evaluate(async()=>{
 window.canvas=document.createElement('canvas')
 document.body.appendChild(canvas)
 window.world=await demo.World(canvas)
})
const effects=[['transmission','S',17,.14,-.51,1],['cut','S',32,-.23,.51,1],['wallIce','N',17,.11,.39,2],['drift','S',17,-.025,.12,1],['snowSun','S',32,-.28,.25,2]]
const stations=Object.entries(routes).flatMap(([side,path])=>path.map(([title,,,,,len],i)=>[side+i,side,side+i==='N3'?29:len/2,-.1,0,i,title]))
fs.writeFileSync('preview/stations.js','const stations='+JSON.stringify(stations.map(([id,,,,,,title])=>[id,title]))+'\n')
for(const [name,side,d,y,x,index=1,title] of [...effects,...stations,['palm','N',18,-.12,0],['kit','N',18,-.17,0],['lip','S',30,-.12,0],['rift','S',39,-.11,.14],['towers','S',17,.12,-.36]]){
 const unloaded={morphTargetInfluences:Array(5).fill(0)}
 grip(unloaded,.75,1,0,15,0,1)
 const {ims,ms,delta}=await p.evaluate(([side,d,y,x,palm,pose,index,name])=>{
 const s={side,i:index,d,walked:0,dir:1,x:0,time:15,weather:-.59*15+1.57,lamps:{},hour:2,stamina:79}
 const start=performance.now()
 world.load(s)
 const ms=Math.round(performance.now()-start)
 const ctx=document.createElement('canvas');ctx.width=canvas.width;ctx.height=canvas.height
 const pen=ctx.getContext('2d')
 const frames=[],ims=[]
 for(const value of [0,1]){
   const scatter=['transmission','cut','wallIce'].includes(name),drift=['drift','snowSun'].includes(name)
   world.studyLight(scatter?value:1,scatter?0:1,drift?(value?20:13):undefined)
   world.bounce(palm||scatter||drift?1:value)
   world.render(s,{x,y},false,15,palm?{focus:true,fov:20,grip:value?[0,0,0,0,0]:pose}:null)
   pen.drawImage(canvas,0,0)
   frames.push(pen.getImageData(0,0,ctx.width,ctx.height).data)
   ims.push(canvas.toDataURL('image/jpeg',.96).split(',')[1])
 }
 let sum=0
 for(let i=0;i<frames[0].length;i+=4)sum+=Math.abs(frames[1][i+1]-frames[0][i+1])
 return {ims,ms,delta:sum*4/frames[0].length}
 },[side,d,y,x,name==='palm',unloaded.morphTargetInfluences,index,name])
 console.log(name,ms,delta)
 ims.forEach((s,i)=>fs.writeFileSync('preview/gi/'+name+i+'.jpg',Buffer.from(s,'base64')))
 if(errors.length)throw Error(errors[0])
 if(process.argv.includes('--check'))assert.ok(delta>(title||effects.some(row=>row[0]===name)?.02:.35)&&delta<38)
}
}finally{await browser.close()}
