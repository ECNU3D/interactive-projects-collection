import {chromium} from 'playwright'
import {build} from 'esbuild'
import assert from 'node:assert/strict'
const bundle=await build({stdin:{resolveDir:process.cwd(),contents:`
import * as T from 'three'
import {atmosphere} from './src/atmosphere.js'
export function fixture(){
 const cv=document.createElement('canvas')
 const renderer=new T.WebGLRenderer({canvas:cv,preserveDrawingBuffer:true})
 renderer.setSize(640,360);renderer.autoClear=false
 const near=new T.Scene(),far=new T.Scene(),air=atmosphere(renderer)
 const cam=new T.PerspectiveCamera(72,16/9,.04,450),distant=new T.PerspectiveCamera(72,16/9,65,52000)
 const rock=new T.Mesh(new T.BoxGeometry(80,80,8),new T.MeshBasicMaterial({color:0x1f4054}))
 rock.position.set(-25,0,-100);far.add(rock)
 const wall=new T.Mesh(new T.BoxGeometry(2,6,1),new T.MeshBasicMaterial({color:0x902116}))
 wall.position.set(3.6,0,-4);near.add(wall)
 const sky={day:{value:1},sun:{value:new T.Vector3(1,.3,.2).normalize()},low:{value:new T.Color(0xc5deec)}}
 return t=>{
 air(far,distant,near,cam,sky,0,-1310,t,0)
 const gl=renderer.getContext(),pixels=new Uint8Array(640*360*4)
 gl.readPixels(0,0,640,360,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
 return pixels
 }
}`},bundle:true,write:false,globalName:'qa'})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const p=await browser.newPage()
 const errors=[]
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,500))})
 await p.addScriptTag({content:bundle.outputFiles[0].text})
 const result=await p.evaluate(()=>{
 const render=qa.fixture(),a=render(10),b=render(10.00001),c=render(21)
 function diff(second,x0,x1,y0,y1){
 let sum=0,count=0
 for(let i=x0;i<x1;i++)for(let j=y0;j<y1;j++){
 let k=(j*640+i)*4
 sum+=Math.abs(a[k]-second[k]);count++
 }
 return sum/count
 }
 return {stable:diff(b,0,640,0,360),clouds:diff(c,365,445,0,105),near:diff(c,540,600,30,150),rock:diff(c,210,300,110,200)}
 })
 console.log(result)
 assert.deepEqual(errors,[])
 assert.ok(result.stable<.15&&result.clouds>1&&result.rock<.1&&result.near<.1)
}finally{await browser.close()}
