// Export the exact static triangle soup from the route generator.
import {routes} from '../src/expedition.js'
import {build} from 'esbuild'
import {chromium} from 'playwright'
import fs from 'node:fs'
const bundle=await build({entryPoints:['src/world.js'],bundle:true,write:false,globalName:'demo',loader:{'.glb':'binary','.jpg':'dataurl'}})
const browser=await chromium.launch({channel:'chrome'})
fs.mkdirSync('.cache/light',{recursive:true})
try{
 const page=await browser.newPage()
 await page.addScriptTag({content:bundle.outputFiles[0].text})
 await page.evaluate(async()=>{
   function serialize(trail,slope,sun,terrain,probes){
     function binary(a){
       const bytes=new Uint8Array(a.buffer,a.byteOffset,a.byteLength)
       let str=''
       for(let i=0;i<bytes.length;i+=16384)str+=String.fromCharCode(...bytes.subarray(i,i+16384))
       return btoa(str)
     }
     const meshes=[]
     for(const m of trail.children){
       const id=m.userData.reflector
       if(!id)continue
       const {position,normal}=m.geometry.attributes
       const points=new Float32Array(position.count*3),normals=points.slice()
       for(let i=0;i<position.count;i++){
         const a=3*i
         points[a]=position.getX(i);points[a+1]=position.getY(i);points[a+2]=position.getZ(i)
         normals[a]=normal.getX(i);normals[a+1]=normal.getY(i);normals[a+2]=normal.getZ(i)
       }
       meshes.push({id,p:binary(points),n:binary(normals),f:m.geometry.index?binary(new Int32Array(m.geometry.index.array)):null,
           matrices:m.isInstancedMesh?binary(m.instanceMatrix.array):null})
     }
     return {slope,sun:sun.toArray(),meshes,terrain,probes}
   }
   window.game=await demo.World(document.createElement('canvas'),serialize)
 })
 const all=Object.entries(routes).flatMap(([side,path])=>path.map((_,i)=>side+i))
 for(const key of process.argv.length>2?process.argv.slice(2):all){
   const data=await page.evaluate(key=>game.load({side:key[0],i:+key[1],d:0,time:0,dir:1}),key)
   fs.writeFileSync('.cache/light/'+key+'.json',JSON.stringify(data))
   console.log(key,data.meshes.length)
 }
}finally{await browser.close()}
