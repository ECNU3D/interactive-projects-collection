const {chromium}=require('../../../tiangong/node_modules/playwright')
const {buildSync}=require('../../../tiangong/node_modules/esbuild')
const path=require('path'),fs=require('fs')
const lib=path.resolve(__dirname,'../../../daguanyuan/node_modules/three')
const data=buildSync({stdin:{contents:`
import * as T from 'three'
import {loadActor}from './actors.js'
window.show=async function(ids){
 const scene=new T.Scene()
 const rnd=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
 document.body.appendChild(rnd.domElement);document.body.style.margin='0'
 rnd.setSize(1200,520)
 rnd.setClearColor(0x87bfe3)
 scene.add(new T.HemisphereLight(0xfffaff,0xaeb4bc,1.9))
 const lamp=new T.DirectionalLight(0xfff8ed,2.5)
 lamp.position.set(-3,5,6);scene.add(lamp)
 const cm=new T.OrthographicCamera(-3.3,3.3,1.43,-1.43,.01,100)
 cm.position.set(0,1.68,10);cm.lookAt(0,1,0)
 let actors=[]
 for (const [n,id]of ids.entries()){
   let actor=await loadActor(id,2)
   actor.root.position.x=(n-.5*(ids.length-1))*6.5/ids.length
   actors.push(actor);scene.add(actor.root)
 }
 const ground=new T.Mesh(new T.PlaneGeometry(20,18),new T.MeshStandardMaterial({color:0xc5d6d4}))
 ground.rotation.x=-Math.PI/2;scene.add(ground)
 function draw(m,p){
   actors.forEach((a,i)=>{
     if(i===1)a.root.rotation.y=-.69
     if(i===2)a.root.rotation.y=2.74
     for(let j=0;j<=p;j++)a.update(1/60,m,j/60,.358+j/60)
   })
   rnd.render(scene,cm)
 }
 window.paint=draw
 draw('idle',1)
 return rnd.info.render
}`,resolveDir:path.resolve(__dirname,'../src')},bundle:true,format:'iife',write:false,alias:{'three/addons':path.join(lib,'examples/jsm'),'three':path.join(lib,'build/three.module.js')}}).outputFiles[0].text
const dir=path.resolve(__dirname,'../../本地素材库/Blender/全员精修/GLB')
;(async()=>{
 const b=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
 try{
 const p=await b.newPage({viewport:{width:1200,height:520}})
 p.on('console',m=>console.log(m.type(),m.text()))
 p.on('pageerror',e=>console.log(e))
 await p.exposeFunction('fetchData',id=>fs.readFileSync(path.join(dir,fs.readdirSync(dir).find(f=>f.startsWith(id+'_')))).toString('base64'))
 await p.evaluate(()=>{window.realmBytes=async id=>Uint8Array.from(atob(await window.fetchData(id)),c=>c.charCodeAt(0)).buffer})
 await p.addScriptTag({content:data})
 console.log(await p.evaluate(ids=>window.show(ids),process.argv.slice(2)))
 for(const [m,f]of [['idle',1],['run',14],['attack',30],['guard',25],['roll',30],['dead',60]]){
  await p.evaluate(([m,f])=>window.paint(m,f),[m,f])
  await p.screenshot({path:path.resolve(__dirname,'../验收/测试截图/actor-'+m+'.png')})
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)})

