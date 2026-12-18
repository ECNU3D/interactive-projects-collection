// End slate and both cover crops for the Bilibili Toy launch trailer.
// Run from prototype with node tools/launch-title.cjs. The scene uses the
// game's own traveller, regatta sea shader, paper models and animation rig.
const fs=require('node:fs'),path=require('node:path'),esbuild=require('esbuild')
const {chromium}=require('playwright')
const {spawn}=require('node:child_process'),{once}=require('node:events')
process.chdir(path.resolve(__dirname,'..'))
const saveDir=path.resolve('../.cache/launch/title')
const delivery=path.resolve('../output/B站Toy上线')
const artFont=path.resolve('../../qingming_picture/.cache/ma.ttf')
const read=f=>fs.readFileSync(f,'utf8')
for(const d of [saveDir,delivery])fs.mkdirSync(d,{recursive:true})
const game=`
import * as T from '../lib/three.module.js'
import {createTraveler} from './people.js'
import {cels} from './paint.js'
import {createRegattaSea} from './regattaSea.js'
import {PI,group,paint,fadeTex,clamp,mix,rng} from './art.js'
import {boats} from './regattaRules.js'
`+read('src/regattaView.js').replace(/^import .*$/gm,'').split('export function regattaView')[0]

function makeTitle(){
 const renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true,powerPreference:'high-performance'})
 renderer.setPixelRatio(1)
 const seaScene=new T.Scene(),sea=createRegattaSea(seaScene),cam=new T.PerspectiveCamera(39,16/9,.035,420)
 const hull=boatModel(1),shadow=new T.Mesh(hull.children[0].geometry,reflection())
 seaScene.add(hull,shadow)
 const bulbs=Array.from({length:9},(_,i)=>{
   const light=buoy(i%3===0?'blue':'gold')
   seaScene.add(light);return light
 })
 const heroScene=new T.Scene(),heroCam=new T.PerspectiveCamera(28,16/9,.035,12),hero=createTraveler(true)
 hero.root.userData.setUniform(true);cels(hero.root)
 const head=hero.root.getObjectByName('头部'),tail=hero.root.getObjectByName('马尾')
 const key=new T.DirectionalLight(0xffedce,1.97)
 key.position.set(3,4,3)
 const rim=new T.DirectionalLight(0xffad5f,2.16)
 rim.position.set(1.5,2,-3)
 heroScene.add(hero.root,key,rim,new T.HemisphereLight(0xffefd6,0xf8c1be,1.68))
 const canvas=document.createElement('canvas'),p=canvas.getContext('2d',{alpha:false})
 const clamp=x=>Math.max(0,Math.min(x,1)),ease=x=>1-(1-clamp(x))**3
 let seed=21445
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const particles=Array.from({length:72},()=>[rnd(),rnd(),rnd(),rnd()*5])
 function gradient(x,y,u,v,colors){
   const g=p.createLinearGradient(x,y,u,v)
   for(const [f,c] of colors)g.addColorStop(f,c)
   return g
 }
 const sheet=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h})
 const face=document.fonts.check('400px Ma')?'Ma,STXingkai,KaiTi':'STXingkai,KaiTi'
 const wording=sheet(1380,525),q=wording.getContext('2d')
 q.textAlign='center';q.textBaseline='middle';q.lineJoin='round'
 for(const [i,ch] of [...'千与千寻'].entries()){
   const [x,y,n,r]=[[208,230,433,-.039],[497,263,319,.14],[800,237,407,.047],[1120,238,380,.018]][i]
   q.save()
   q.translate(x,y);q.rotate(r);q.scale(.99,1.1)
   q.font=n+'px '+face
   const g=q.createLinearGradient(-50,-166,10,188)
   g.addColorStop(0,'#fffde6');g.addColorStop(.58,'#fff8cf');g.addColorStop(1,'#ffce64')
   q.lineWidth=7;q.fillStyle=q.strokeStyle=g;q.strokeText(ch,0,0);q.fillText(ch,0,0)
   q.restore()
 }
 const label=sheet(1400,245),b=label.getContext('2d')
 b.lineJoin='round';b.lineCap='round'
 const red=b.createLinearGradient(80,4,1290,236)
 red.addColorStop(0,'#b41f15');red.addColorStop(.53,'#e34028');red.addColorStop(1,'#a51b16')
 b.fillStyle=b.strokeStyle=red
 b.beginPath();b.moveTo(81,23);b.bezierCurveTo(271,12,852,14,1350,20)
 b.lineTo(1317,220);b.bezierCurveTo(863,220,617,224,62,223);b.closePath();b.fill()
 for(let i=0;i<1200;i++){
   const y=19+rnd()*203,offset=(120-y)*.21
   const x=offset+46+48*rnd()
   b.globalAlpha=.15+.8*rnd();b.lineWidth=.5+4*rnd()
   b.beginPath();b.moveTo(x,y);b.bezierCurveTo(382,y-4,730,y+4,1315+offset+39*rnd(),y-1);b.stroke()
 }
 b.globalAlpha=1;b.fillStyle='#fffde6';b.font='bold 138px "Microsoft YaHei"'
 b.textAlign='left';b.textBaseline='middle'
 b.shadowColor='#712314';b.shadowBlur=5;b.shadowOffsetY=4
 b.fillText('B站',110,122)
 b.fillStyle='#ffdb7d';b.font='italic 900 157px Arial';b.fillText('Toy',369,122)
 b.font='bold 141px "Microsoft YaHei"';b.fillStyle='#fffde6';b.fillText('正式上线',718,122)
 function gleam(x,y,s){
   p.save();p.translate(x,y);p.scale(s,s);p.beginPath()
   p.moveTo(0,-19);p.quadraticCurveTo(1,-2,13,0);p.quadraticCurveTo(2,1,0,19)
   p.quadraticCurveTo(-1,1,-13,0);p.quadraticCurveTo(-1,-2,0,-19)
   p.shadowBlur=12;p.shadowColor='#ffaf28';p.fillStyle='#fff2a4';p.fill();p.restore()
 }
 function words(W,H,t){
   const wide=W/H>1.5,rt=ease(t/.51),u=ease((t-.19)/.47)
   const sx=(wide?.83:.594),sy=wide?.74:.741
   p.save()
   p.translate(W*(wide?.38:.402),125+52*(1-rt));p.rotate(-.063)
   p.scale(sx,sy)
   p.save();p.globalAlpha=rt
   p.shadowColor='#120925';p.shadowBlur=22;p.shadowOffsetY=9;p.drawImage(wording,0,0)
   p.shadowBlur=45;p.drawImage(wording,0,0)
   p.shadowBlur=4;p.drawImage(wording,0,0);p.restore()
   p.save();p.translate(35,451);p.scale(.929,1)
   p.beginPath();p.rect(-50,-35,1510*u,336);p.clip()
   p.shadowColor='#210b24be';p.shadowOffsetY=7;p.shadowBlur=12;p.drawImage(label,0,0)
   p.restore()
   p.globalAlpha=rt
   for(const [x,y,s] of [[325,82,1.4],[707,433,1.5],[1298,71,1],[555,124,.65],[390,388,.7],[58,340,.88],[1323,367,1.18]]){
    gleam(x,y,s*(1+.3*Math.sin(x+t*3.6)))
   }
   p.restore()
   for(const [sx,sy,s,phase] of particles){
     const x=(sx+.014*t*s+.006*Math.sin(t+phase))%1,y=(1+sy-.036*s*t)%1
     if(x<.375&&x>.09&&y<.68&&y>.19||x>.38&&y>.19&&y<.64)continue
     const strength=Math.sin(phase+t*1.45)**2*Math.sin(y*3.14)
     p.globalAlpha=strength*.8
     if(s>.865)gleam(W*x,y*H,.45+strength*.59)
     else {
      p.fillStyle='#ffe390';p.beginPath();p.arc(x*W,y*H,s*4.9+.9,0,Math.PI*2);p.fill()
     }
   }
   p.globalAlpha=1
 }
 window.shot=({w=1920,h=1080,t=2.5,theme=0,body=.83,angle=.285,span=.589,x=.204,y=.445,shirt=true,exp='smile',distance=78,camX=0,boatX=.233,boatZ=.565,boatScale=.48,look=-.012,primary=true}={})=>{
   const a=w/h,wide=a>1.49,dt=t-2.5,phase=3.74+t,k=h/1080,W=1080*a,H=1080
   if(canvas.width!==w||canvas.height!==h){
     canvas.width=w; canvas.height=h;renderer.setSize(w,h,false)
   }
   p.setTransform(k,0,0,k,0,0)
   sea.update({time:t+26.6,distance:distance+dt*.74,theme,aspect:a})
   cam.position.set(camX+.055*dt,2.36,6.53-.026*dt)
   cam.rotation.set(-.147,look,0,'YXZ')
   cam.aspect=a;cam.updateProjectionMatrix()
   hull.position.set(boatX+.016*dt,.064+.023*Math.sin(t*2.18),boatZ)
   hull.rotation.set(.035*Math.cos(t*2.21),1.03+.11*Math.sin(t*.76),.044*Math.cos(t*1.65))
   hull.scale.setScalar(boatScale);shadow.position.copy(hull.position)
   shadow.rotation.copy(hull.rotation);shadow.scale.copy(hull.scale)
   shadow.material.uniforms.time.value=t
   bulbs.forEach((obj,i)=>{
     const z=[.225,1.45,.635,-4.3,-2.76,-8,-10,-14,-22][i],u=[1.865,-3.23,3.058,3.31,-1.93,1.58,-2.86,4,-.61][i]
     obj.visible=i!==1&&i!==4&&i!==6&&i!==3
     obj.position.set(u*a/(16/9),.02+.043*Math.sin(t*3+i*4),z+dt*.041);obj.scale.setScalar((.386+(i%3)*.036)*(wide?1:.86))
   })
   renderer.render(seaScene,cam)
   p.save();p.filter='saturate(1.13) contrast(1.06)';p.drawImage(renderer.domElement,0,0,W,H);p.restore()
   p.fillStyle=gradient(W*.4,0,W*.76,H*.95,[[0,'#09204700'],[.42,'#23072774'],[.82,'#100b2200'],[1,'#04294118']]);p.fillRect(0,0,W,H)
   // The head turns towards the viewer, eyes and shoulders driven by the game.
   const tan=Math.tan(heroCam.fov*Math.PI/360)
   const size=span*(1+.054*(1-ease(t/1.4))-.009*dt)
   heroCam.aspect=a;heroCam.position.set(0,1.21,size/(2*tan))
   heroCam.setViewOffset(w,h,w*(.5-x),h*(.5-y),w,h)
   heroCam.updateProjectionMatrix()
   const turn=ease((t-.12)/1.95)
   hero.root.rotation.y=body+.03*Math.sin(phase*.72)
   hero.root.userData.setUniform(shirt);hero.update(phase)
   head.rotation.set(.062+.026*Math.sin(phase*2)-.046*turn,angle-body+.455*(1-turn)+.042*Math.sin(phase*1.41),.069+.034*Math.sin(phase*1.32),'YXZ')
   hero.root.userData.setExpression(exp,.21+.47*turn)
   tail.rotation.set(.3+.08*Math.cos(phase*2),.13*Math.sin(phase*1.1),.12*Math.cos(phase*1.42))
   renderer.render(heroScene,heroCam)
   p.save()
   p.shadowBlur=30*k;p.shadowColor='#ffb145b8';p.drawImage(renderer.domElement,0,0,W,H)
   p.restore()
   p.fillStyle=gradient(0,820,0,H,[[0,'#170e2400'],[1,'#13092190']])
   p.fillRect(0,820,W,H-820)
   if(primary)words(W,H,t)
   return canvas.toDataURL('image/jpeg',.972).split(',')[1]
 }
}

const build=esbuild.buildSync({stdin:{contents:game+'\n('+makeTitle.toString()+')()',resolveDir:path.resolve('src')},bundle:true,format:'iife',write:false,charset:'utf8'})
const wide={},tall={w:1440,span:.666,x:.213,angle:.396,body:1.03,look:.017,boatX:.26}
const candidates=[{}, {...tall,w:720,h:540}, {t:0},{t:.66},{t:1.17},{t:4.9667}]
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--mute-audio']})
 try{
  const page=await browser.newPage({viewport:{width:1920,height:1080}})
  page.on('pageerror',e=>console.error(e.stack))
  await page.setContent('<!doctype html><meta charset=utf-8>')
  if(fs.existsSync(artFont))await page.evaluate(async b=>{const f=new FontFace('Ma','url(data:font/ttf;base64,'+b+')');await f.load();document.fonts.add(f)},fs.readFileSync(artFont).toString('base64'))
  await page.addScriptTag({content:build.outputFiles[0].text})
  const render=async o=>Buffer.from(await page.evaluate(o=>window.shot(o),o),'base64')
  if(process.argv.includes('--proof')){
   for(const [i,o] of candidates.entries())fs.writeFileSync(saveDir+'/proof'+i+'.jpg',await render({w:960,h:540,...o}))
   return
  }
  for(const [name,op] of [['cover169',wide],['cover43',tall]])fs.writeFileSync(delivery+'/'+name+'.jpg',await render(op))
  if(process.argv.includes('--covers'))return
  const enc=spawn('ffmpeg',['-hide_banner','-loglevel','warning','-y','-framerate','30','-f','image2pipe','-vcodec','mjpeg','-i','-','-vf','scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p','-c:v','libx264','-preset','fast','-crf','14','-threads','7','-movflags','+faststart','-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709',saveDir+'/end.mp4'],{stdio:['pipe','ignore','inherit'],windowsHide:true})
  const done=once(enc,'close')
  for(let f=0;f<150;f++){
   if(!enc.stdin.write(await render({...wide,t:f/30})))await once(enc.stdin,'drain')
   if(!(f%30))console.log(f)
  }
  enc.stdin.end()
  if((await done)[0])throw Error('Encoding failed')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
