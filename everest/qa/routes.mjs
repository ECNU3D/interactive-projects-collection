import {build} from 'esbuild'
import {chromium} from 'playwright'
import {routes} from '../src/expedition.js'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const p=await browser.newPage({viewport:{width:960,height:540}})
 const errors=[]
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,900))})
 p.on('pageerror',e=>errors.push(e.message))
 const bundle=await build({entryPoints:['src/world.js'],bundle:true,write:false,globalName:'game',loader:{'.glb':'binary','.jpg':'dataurl'}})
 await p.addScriptTag({content:bundle.outputFiles[0].text})
 await p.evaluate(async()=>{
   window.canvas=document.createElement('canvas')
   window.world=await game.World(canvas)
 })
 for(const [side,path] of Object.entries(routes))for(const [i,seg] of path.entries()){
   const status=await p.evaluate(([side,i,len])=>{
     const s={side,i,d:5,walked:0,dir:1,x:0,time:1,weather:1.25,lamps:{},hour:2,stamina:78}
     world.load(s)
     const gl=canvas.getContext('webgl2'),changes=[]
     const pixels=()=>{const a=new Uint8Array(canvas.width*canvas.height*4)
       gl.readPixels(0,0,canvas.width,canvas.height,gl.RGBA,gl.UNSIGNED_BYTE,a)
       return a
     }
     for(const [d,dir] of [[5,1],[len/2,1],[len-3,-1]]){
       s.d=d;s.dir=dir;s.time+=.03
       world.bounce(0)
       world.render(s,{x:0,y:0},false,s.time)
       const a=pixels()
       world.bounce(1)
       world.render(s,{x:0,y:0},false,s.time)
       const b=pixels()
       let sum=0
       for(let j=1;j<a.length;j+=4)sum+=b[j]-a[j]
       changes.push(Number((4*sum/a.length).toFixed(3)))
     }
     return {error:gl.getError(),changes}
   },[side,i,seg[5]])
   assert.deepEqual(errors,[])
   console.log(side+i,seg[0],status.changes)
   assert.equal(status.error,0)
   assert.ok(status.changes.every(delta=>delta>.02))
 }
}finally{await browser.close()}
