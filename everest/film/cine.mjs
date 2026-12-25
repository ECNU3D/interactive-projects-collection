// Film shots without interface: node film/cine.mjs <outdir> <shot[:fps[:scale]]> ...
// Renders World directly with a free camera, frame by frame, into numbered JPEGs.
import {build} from 'esbuild'
import {chromium} from 'playwright'
import fs from 'node:fs'
import {spawn} from 'node:child_process'
import {shots} from './shots.mjs'
const FF='C:/Users/shang/zheyu/视频克隆/tools/ffmpeg/bin/ffmpeg.exe'
const args=process.argv.slice(2),out=args.shift(),still=args[0]==='--still'&&args.shift(),workers=+(process.env.WORKERS||3)
fs.mkdirSync(out,{recursive:true})
// The camera hook is added while bundling; the game's own source stays as it is.
const hook={name:'hook',setup(b){b.onLoad({filter:/src[\\/]world\.js$/},()=>{
 let t=fs.readFileSync('src/world.js','utf8').replace(/\r\n/g,'\n');const put=(a,c)=>{if(t.split(a).length!==2)throw Error('hook '+a.slice(0,50));t=t.replace(a,()=>c)}
 put(" lights(light,clock,s);shadows(night)","\n if(study?.film)study.film({T,cam,distant,heading,origin,base:mountains.position.y,at:(d,x,h)=>new V(curve(d)+x,sample(curve(d)+x,-distance(d))+h,-distance(d)),top:mountains.top,scene,trail});\n lights(light,clock,s);shadows(night)")
 put(" gi.update(light,windLevel,cam,axe.parent===hands,clock,iceSun.value)"," if(study?.bare){axe.visible=left.visible=false;if(me){me.visible=false}tools[0].visible=tools[1].visible=false}\n gi.update(light,windLevel,cam,axe.parent===hands,clock,iceSun.value)")
 put(" if(inside)overlay="," if(study?.bare)overlay=null\n if(inside)overlay=")
 put("return {load,render,","return {view:p=>mountains.view(p),spot:()=>origin,load,render,")
 put(' if(study&&poles){',' if(study&&poles&&!study.film){')
 // Comparison shots put the sun where it stood in the photograph.
 put("const fixed=peak?","const fixed=window.photoSun?new V(...window.photoSun).normalize():peak?")
 put("light.elevation),flat=","window.photoSun?2:light.elevation),flat=")
 put('Math.min(1.55,devicePixelRatio,1750/w)','1')
 return {contents:t,loader:'js',resolveDir:'src'}})}}
const bundle=await build({stdin:{contents:"export * from './src/world.js';export {field,seg} from './src/expedition.js'",resolveDir:'.'},bundle:true,write:false,globalName:'demo',plugins:[hook],loader:{'.glb':'binary','.bin':'binary','.jpg':'dataurl','.jpeg':'dataurl','.webp':'dataurl'}})
const src=fs.readFileSync('film/shots.mjs','utf8').replace(/^export /gm,'')
const browser=await chromium.launch({channel:'chrome',args:['--use-angle=d3d11','--ignore-gpu-blocklist']})
const jobs=args.map(a=>a.split(':')),errors=[]
await Promise.all(Array.from({length:Math.min(workers,jobs.length)},async()=>{
 const p=await browser.newPage({viewport:{width:1920,height:1080}});p.setDefaultTimeout(120000)
 p.on('console',m=>m.type()==='error'&&errors.push(m.text().slice(0,500)));p.on('pageerror',e=>errors.push(e.message))
 await p.addScriptTag({content:bundle.outputFiles[0].text});await p.addScriptTag({content:src+';window.shots=shots'})
 await p.evaluate(async()=>{document.body.style.margin=0;window.canvas=document.createElement('canvas');canvas.style.cssText='width:1920px;height:1080px;display:block';document.body.appendChild(canvas);window.world=await demo.World(canvas)})
 while(jobs.length){
  const [name]=jobs.shift(),q=shots[name];if(!q)throw Error('no shot '+name)
  const fps=30,n=Math.round(q.sec*fps),t0=Date.now()
  await p.evaluate(name=>{
   const q=window.q=shots[name],s=window.s={side:'S',i:0,d:0,x:0,walked:0,dir:1,weather:2.4,lamps:{},passed:{},hour:2,stamina:79,seed:77,party:2,crew:['mingma','pasang'],hap:[],...q.s}
   s.time=15;world.load(s);if(q.near)world.view(q.near)
   window.frame=(k,dt)=>{const u=k*dt,v=u/q.sec;q.move?.(s,u,v);const clock=15+u;s.time=clock;window.photoSun=q.sun;
    const go=!!q.walk&&!s.halt;if(go){s.d+=q.walk*dt*(s.dir||1);s.walked+=q.walk*dt}
    world.render(s,q.look?.(u,v)||{x:0,y:0},go,clock,q.film?{bare:!q.hands,film:h=>q.film({...h,s,u,v:q.d0===undefined&&!q.walk?Math.min(1,Math.max(0,v)):v,q})}:null)}
   for(let k=-(q.warm??45);k<0;k++){const w=s.d,z=s.walked;frame(k,1/30);if(!q.warmwalk){s.d=w;s.walked=z}}
  },name)
  const pick=still?(process.env.AT||'.05,.5,.95').split(',').map(v=>Math.floor(v*(n-1))):null
  let ff,last=-1;if(!still){ff=spawn(FF,['-y','-loglevel','error','-f','image2pipe','-framerate','30','-c:v','mjpeg','-i','-','-c:v','h264_nvenc','-preset','p5','-cq','16','-vf','scale=out_color_matrix=bt709:out_range=tv','-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-pix_fmt','yuv420p',out+'/'+name+'.mp4'],{stdio:['pipe','inherit','inherit']})}
  for(let k=0;k<n;k++){
   const want=!pick||pick.includes(k)
   const r=await p.evaluate(([k,want])=>{frame(k,1/30);return want?canvas.toDataURL('image/jpeg',.95).slice(23):null},[k,want]);if(!want)continue
   const buf=Buffer.from(r,'base64');if(pick)fs.writeFileSync(out+'/'+name+'-'+pick.indexOf(k)+'.jpg',buf);else if(!ff.stdin.write(buf))await new Promise(r=>ff.stdin.once('drain',r))}
  if(ff){ff.stdin.end();await new Promise(r=>ff.on('close',r))}
  console.log(name,q.sec+'s',n,'frames in',((Date.now()-t0)/1000).toFixed(0)+'s')
 }}))
await browser.close();if(errors.length){console.log([...new Set(errors)].slice(0,6).join('\n'));process.exitCode=1}
