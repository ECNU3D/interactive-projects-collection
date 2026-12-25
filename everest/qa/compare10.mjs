// Same place, same view, old and new renderer. Old sources are the v0.9 backup.
// node qa/compare10.mjs
import {build} from 'esbuild'
import {chromium} from 'playwright'
import fs from 'node:fs'
import path from 'node:path'
const root=process.cwd(),loader={'.glb':'binary','.bin':'binary','.jpg':'dataurl','.jpeg':'dataurl','.webp':'dataurl'}
const shared={name:'shared',setup(b){b.onResolve({filter:/^\.\.\/(assets|research)\//},a=>({path:path.resolve(root,a.path.slice(3))}))}}
const views={camp:['S',0,1,.02,-.12,{camp:true,party:3,clock:560}],icefall:['S',1,24,.02,0],cwm:['S',2,30,.05,.1],wind:['N',3,29,0,0],night:['S',5,20,0,0],cornice:['S',7,30,0,0],summit:['N',8,75,.05,0]}
const browser=await chromium.launch({channel:'chrome',args:['--use-angle=d3d11','--ignore-gpu-blocklist']})
try{await Promise.all([['old','.cache/previous09/src/world.js'],['new','src/world.js']].map(async([tag,entry])=>{
 const code=(await build({entryPoints:[entry],bundle:true,write:false,globalName:'demo',loader,plugins:[shared]})).outputFiles[0].text
 const p=await browser.newPage({viewport:{width:1280,height:720}});p.on('pageerror',e=>console.log(tag,e.message))
 await p.addScriptTag({content:code});await p.evaluate(async()=>{window.canvas=document.createElement('canvas');document.body.appendChild(canvas);window.world=await demo.World(canvas)})
 for(const [name,v] of Object.entries(views)){
  const im=await p.evaluate(([side,i,d,y,x,extra])=>{const s={side,i,d,walked:0,dir:1,x:0,time:15,weather:side==='N'&&i===3?-15*.59+1.57:2.4,lamps:{},passed:{},hour:2,stamina:79,...extra};world.load(s);for(let j=0;j<60;j++)world.render(s,{x,y},false,15+j*.1);return canvas.toDataURL('image/webp',.9).split(',')[1]},v)
  fs.writeFileSync('preview/v10/'+name+'-'+tag+'.webp',Buffer.from(im,'base64'))
 }
}))}finally{await browser.close()}
