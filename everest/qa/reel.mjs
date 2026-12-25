import {build} from 'esbuild'
import {chromium} from 'playwright'
import fs from 'node:fs'
const bundle=await build({entryPoints:['src/world.js'],bundle:true,write:false,globalName:'reel',loader:{'.glb':'binary','.jpg':'dataurl'}})
const chrome=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
const page=await chrome.newPage({viewport:{width:1280,height:720}})
await page.addScriptTag({content:bundle.outputFiles[0].text})
await page.evaluate(async()=>{
 window.canvas=document.createElement('canvas')
 document.body.appendChild(canvas)
 window.world=await reel.World(canvas)
})
fs.mkdirSync('.cache/reel',{recursive:true})
const plants=[]
for(let i=Number(process.argv[2]||0);i<Number(process.argv[3]||480);i++){
 const b=await page.evaluate(i=>{
 const k=Math.floor(i/96),t=i/24,u=t%4
 const [side,j,d,speed]=[['N',1,18,.55],['N',1,24,.78],['N',3,29,.52],['S',1,31,.86],['S',1,43.9,.6]][k]
 const s={side,i:j,walked:u*speed+(k===1?.52:0),d:d+u*speed,dir:1,x:0,time:t,weather:-.59*10+1.57,lamps:{},hour:2,stamina:79}
 if(i%96===0)world.load(s)
 const contacts=world.render(s,{x:[.08,.068,.21,-.24,.049][k]*Math.sin(u*.94),y:[-.11,-.88-.15*Math.sin(u*Math.PI/2),-.065*Math.sin(u*.97),-.09-.27*Math.sin(u*.76),-.15+.19*Math.cos(u*1.4)][k]},speed>0,t,k===0?{focus:true,fov:24+4*Math.cos(1.57*u)}:null)
 return {contacts,frame:canvas.toDataURL('image/jpeg',.94).split(',')[1]}
 },i)
 fs.writeFileSync('.cache/reel/'+i+'.jpg',Buffer.from(b.frame,'base64'))
 if(b.contacts.length)plants.push([i/24,...b.contacts])
 if(i%96===95)console.log('scene',1+Math.floor(i/96))
}
fs.writeFileSync('.cache/plants.json',JSON.stringify(plants))
}finally{await chrome.close()}
