// Fast look-dev captures. Renders World directly, four pages at a time.
// node qa/shots.mjs <outdir> [name ...]
import {build} from 'esbuild'
import {chromium} from 'playwright'
import fs from 'node:fs'
export const stations={
 help1:['S',2,24.2,.05,0,{party:0,play:2,hap:[{i:2,dir:1,d:26,id:'ankle'}]}],help2:['S',1,20.2,.05,0,{party:0,play:2,hap:[{i:1,dir:1,d:22,id:'porter'}]}],help3:['S',5,32.2,.05,0,{party:0,play:2,dir:-1}],help4:['S',1,20.2,.05,0,{party:0,play:2,fov:40,hap:[{i:1,dir:1,d:22,id:'ankle'}]}],
 camp:['S',0,1,0,0],moraine:['N',0,30,-.02,.2],glacier:['N',1,19,0,0],icefall:['S',1,24,.02,0],bridge:['S',1,32,0,0],span:['S',1,39,0,0],
 cwm:['S',2,30,.05,.1],wall:['N',2,16,0,0],lhotse:['S',3,30,-.25,.25],wind:['N',3,29,0,0],band:['S',4,40,0,-.2],ridge:['N',4,40,.02,0],
 night:['S',5,20,0,0],ladder:['N',6,35,0,0],southridge:['S',6,52,0,.1],cornice:['S',7,30,0,0],summit:['S',7,83,.05,0],summitN:['N',8,75,.05,0],
 tent:['S',0,1,0,0,{camp:true,inside:true,party:2,clock:570,tent:{bottles:4,cooking:true}}],tentnight:['S',5,0,0,0,{camp:true,inside:true,party:2,clock:1300,tent:{bottles:5,cards:true}}],
 tentdusk:['N',2,0,0,-.35,{camp:true,inside:true,clock:1070,tent:{bottles:3}}],tentstorm:['S',2,0,0,.4,{camp:true,inside:true,clock:720,air:{wind:.8,cloud:1},tent:{bottles:3}}],
 outside:['S',0,1,.02,-.25,{camp:true,party:3,clock:560}],high:['S',3,0,.02,0,{camp:true,party:2,clock:1050}],dawn:['S',7,83,.05,0,{clock:315}],noon:['N',8,75,.05,0,{clock:640}],
 near1:['S',0,1,-.02,.32,{camp:true,party:3,clock:560,fov:17}],near2:['S',0,1,-.02,-.06,{camp:true,party:3,clock:560,fov:19}],near3:['S',0,1,-.02,-.34,{camp:true,party:3,clock:560,fov:17}],near4:['S',0,1,.12,.35,{camp:true,party:3,clock:700,fov:14}],near5:['S',0,1,.0,.1,{camp:true,party:3,clock:1050,fov:24}],
 back1:['S',2,30,.10,-.03,{fov:26}],back2:['S',7,30,.13,-.14,{fov:20}],
 look0:['S',0,1,0,0,{camp:true,inside:true,party:2,clock:570,tent:{bottles:4}}],look1:['S',0,1,0,1.57,{camp:true,inside:true,party:2,clock:570,tent:{bottles:4}}],look2:['S',0,1,0,3.14,{camp:true,inside:true,party:2,clock:570,tent:{bottles:4}}],look3:['S',0,1,0,-1.57,{camp:true,inside:true,party:2,clock:570,tent:{bottles:4}}],lookup:['S',0,1,1.3,2.4,{camp:true,inside:true,clock:570,tent:{}}],lookdown:['S',0,1,-1.1,.8,{camp:true,inside:true,clock:570,tent:{}}],
 mess:['S',0,1,0,0,{camp:true,inside:'mess',clock:750,guests:['pasang','nima','yangjin','hans'],meal:{kind:'noodle',level:0,hot:1}}],messback:['S',0,1,0,2.8,{camp:true,inside:'mess',clock:750,guests:['pasang','nima']}],messnight:['S',0,1,-.05,0,{camp:true,inside:'mess',clock:1170,guests:['mingma','doctor','yangjin'],meal:{kind:'dal',level:1.4,hot:1,bite:.5}}],
 walk1:['S',2,30,0,-.02,{party:3,fov:34,play:7}],walk2:['S',2,30,0,-.02,{party:3,fov:20,play:7.3}],walk3:['S',4,40,.05,0,{party:3,fov:26,play:8}],walk4:['S',5,30,.0,0,{party:3,fov:30,play:8}],walk5:['S',0,12,-.05,.1,{camp:true,party:4,crew:['mingma','pasang','yangjin','nima'],clock:560,play:46,still:true,fov:40}],
 crack:['S',2,30,-.35,.3,{at:'crack'}],drop:['S',1,18,-.15,0,{drop:.5}],plaza:['S',0,8,-.02,0,{camp:true,party:4,clock:560,fov:64}],dining:['S',0,10,-.02,.62,{camp:true,party:4,clock:560,fov:60}],wallspot:['S',0,13,-.02,-.75,{camp:true,party:4,clock:560,fov:60}],
 side1:['S',0,14,.02,1.57,{camp:true,party:0,crew:[],clock:560,x:4.4,play:12.3,still:true,fov:26,strip:.16}],side2:['S',0,14,.02,1.57,{camp:true,party:0,crew:[],clock:560,x:4.4,play:17.8,still:true,fov:26,strip:.16}],up1:['S',5,30,.02,.0,{party:3,fov:22,play:8,strip:.22}],bowl1:['S',2,30,.02,0,{party:3,fov:24,play:8,strip:.18}],
 meet1:['S',6,30,.03,.0,{party:2,fov:24,play:9}],meet2:['S',7,34,.03,0,{fov:26}],
 peakA:['S',0,8,.18,0,{camp:true,party:0,crew:[],clock:560}],peakB:['S',0,8,.18,1.3,{camp:true,party:0,crew:[],clock:560}],peakC:['S',0,8,.18,-1.3,{camp:true,party:0,crew:[],clock:560}],peakD:['S',0,8,.18,3.1,{camp:true,party:0,crew:[],clock:560}],peakN:['N',0,8,.14,0,{camp:true,party:0,crew:[],clock:560}],peakN2:['N',0,8,.14,.9,{camp:true,party:0,crew:[],clock:900}],peakW:['S',2,30,.2,.1,{party:0}],peakW2:['S',2,30,.2,-.9,{party:0}],peakH:['N',4,40,.1,-1.5,{party:0}],
 me1:['S',0,8,-1.25,0,{camp:true,party:0,crew:[],clock:560,play:3}],me2:['S',0,8,-.62,2.5,{camp:true,party:0,crew:[],clock:560,play:3.2}],me3:['S',2,30,-1.2,0,{party:0,play:3}],me4:['S',2,30,-.5,2.7,{party:0,play:3.1}],me5:['S',1,38,-.6,0,{party:0}],me6:['S',7,30,-1.0,.3,{party:0,play:3}],me7:['S',1,18,-.55,2.4,{party:0,play:2}],me8:['N',0,8,-.25,.2,{camp:true,party:0,crew:[],clock:560,play:3}],me9:['N',2,16,-.9,0,{party:0,play:2}],
 sh1:['S',0,13,-.62,-1.86,{camp:true,party:0,crew:[],clock:560,play:3.05}],sh2:['S',0,13,-.62,-1.86,{camp:true,party:0,crew:[],clock:560}],sh3:['S',2,30,-.62,-1.86,{party:0,play:3.1}],sh4:['S',1,16,-.62,-1.86,{party:0,play:3}],sh5:['N',4,30,-.62,-1.86,{party:0,play:3}],sh6:['S',2,30,-.62,-1.86,{party:0}],
 shade0:['S',0,8,-.9,2.5,{camp:true,party:0,crew:[],clock:560}],
 // Hands on the ropes and the ladders, and the top.
 g_wall:['N',2,16,0,0,{party:2,clock:360,play:3}],g_wall2:['N',2,16,-.45,.35,{party:2,clock:360,play:3.3}],g_wind:['N',3,40,0,0,{party:2,clock:600,weather:3,time:0,play:3}],g_ridge:['N',4,40,-.1,.1,{party:2,clock:600,play:3}],g_night:['N',5,40,0,0,{party:2,clock:1400,play:3}],g_down:['N',4,40,-.1,-.1,{party:2,clock:600,dir:-1,play:3}],
 g_foot:['N',6,36,.05,0,{party:0,clock:320,play:1}],g_lad1:['N',6,41,0,0,{party:0,clock:330,play:1}],g_lad2:['N',6,43,0,0,{party:0,clock:330,play:1.35}],g_lad3:['N',6,46,-.2,0,{party:0,clock:330,play:1.7}],g_laddn:['N',6,46,0,0,{party:0,clock:700,dir:-1,play:1}],
 g_span:['S',1,37,0,0,{party:0,clock:500,play:1}],g_span2:['S',1,39,.1,0,{party:0,clock:500,play:1.3}],g_corn:['S',7,20,0,0,{party:2,clock:330,play:2}],
 n_a:['N',4,40,-.04,.1,{party:3,clock:600,play:3,fov:20}],n_b:['N',8,40,.0,.08,{party:3,clock:600,play:4,fov:18}],n_c:['N',4,40,-.1,-.08,{party:2,clock:600,dir:-1,play:3.4,fov:20}],n_d:['N',2,16,-.1,.03,{party:2,clock:360,play:3.6,fov:20}],n_e:['N',5,40,-.02,.06,{party:2,clock:1400,play:5,fov:26}],n_f:['N',4,40,-.12,.55,{party:0,clock:600,play:3}],
 m_lad:['N',6,40.5,0,0,{party:0,clock:330,play:2,strip:.22,fov:72}],m_wall:['N',2,16,0,0,{party:2,clock:360,play:3,strip:.24,fov:72}],m_ridge:['N',4,40,-.1,.15,{party:1,clock:600,play:3,strip:.2,fov:72}],m_npc:['N',4,40,.0,.10,{party:1,clock:600,play:3,strip:.2,fov:24}],
 t_60:['N',8,58,.05,0,{party:3,clock:384,air:{wind:.02,cloud:.1},play:2}],t_68:['N',8,64,.05,0,{party:3,clock:392,air:{wind:.02,cloud:.1},play:5}],t_72:['N',8,64,.05,0,{party:3,clock:396,air:{wind:.02,cloud:.1},play:9}],t_top:['N',8,68,.05,0,{party:3,clock:400,air:{wind:.02,cloud:.1},play:8.6}],
 t_sh:['N',8,75.9,.12,3.44,{party:0,clock:400,air:{wind:.02,cloud:.1}}],t_mk:['N',8,75.9,.12,-.75,{party:0,clock:400,air:{wind:.02,cloud:.1}}],t_noon:['N',8,75.9,.1,.3,{party:0,clock:640,air:{wind:.02,cloud:.1}}],t_bad:['N',8,75.9,.1,.3,{party:0,clock:840,air:{wind:.3,cloud:.7}}],
 t_l:['N',8,75.9,.1,1.2,{party:3,clock:400,air:{wind:.02,cloud:.1}}],t_r:['N',8,75.9,.1,-1.2,{party:3,clock:400,air:{wind:.02,cloud:.1}}],t_b:['N',8,75.9,.05,3.0,{party:3,clock:400,air:{wind:.02,cloud:.1}}],t_s:['S',7,84.9,.1,0,{party:3,clock:340,air:{wind:.02,cloud:.1}}],
 snow:['S',2,30,-.62,.12],rock:['N',4,40,-.35,.5]}
const [out='.cache/v10/shots',...only]=process.argv.slice(2)
const names=only.length?only:Object.keys(stations)
fs.mkdirSync(out,{recursive:true})
const bundle=await build({stdin:{contents:"export * from './src/world.js';export {field} from './src/expedition.js'",resolveDir:'.'},bundle:true,write:false,globalName:'demo',loader:{'.glb':'binary','.bin':'binary','.jpg':'dataurl','.jpeg':'dataurl','.webp':'dataurl'}})
const browser=await chromium.launch({channel:'chrome',args:['--use-angle=d3d11','--ignore-gpu-blocklist']})
const errors=[]
try{
 await Promise.all([0,1,2,3].map(async k=>{
  const mine=names.filter((_,i)=>i%4===k)
  if(!mine.length)return
  const p=await browser.newPage({viewport:{width:1280,height:720}})
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,900))})
  p.on('pageerror',e=>errors.push(e.message))
  await p.addScriptTag({content:bundle.outputFiles[0].text})
  await p.evaluate(async()=>{window.canvas=document.createElement('canvas');document.body.appendChild(canvas);window.world=await demo.World(canvas)})
  for(const name of mine){
   const [side,i,d,y,x,extra]=stations[name]
   const r=await p.evaluate(async([side,i,d,y,x,extra])=>{
    const s={side,i,d,walked:0,dir:1,x:0,time:15,weather:side==='N'&&i===3?-15*.59+1.57:2.4,lamps:{},passed:{},hour:2,stamina:79,...extra}
    s.seed??=77;if(s.at==='crack'){const c=demo.field(s).cracks[2];s.d=c.d-2.6;s.x=c.x+c.s*1.6;s.passed['crack'+s.i+'/'+c.k]='open';x=0}
    if(s.drop)s.drop={t:s.drop,x:s.x+.4,d:s.d+4,r:1.1}
    const t=performance.now();world.load(s);const load1=performance.now()-t;if(s.inside==='mess'&&s.meal)await world.mess().pictures(s.meal.kind)
    if(s.play){const n=s.play*30;for(let j=0;j<n;j++){if(!s.still){s.d+=(s.dir||1)*.9/30;s.walked+=.9/30;s.time+=1/30}world.render(s,{x,y},!s.still,15+j/30)}}
const load=load1,T0=s.play?15+s.play:15
    if(!s.play)for(let j=0;j<40;j++)world.render(s,{x,y},false,15+j*.1)
    if(s.fov){world.zoom(s.fov);for(let j=0;j<4;j++)world.render(s,{x,y},false,s.play?T0:19,{fov:s.fov})}
    if(s.strip){
     const sheet=document.createElement('canvas');sheet.width=1920;sheet.height=1100;const p=sheet.getContext('2d')
     for(let q=0;q<8;q++){for(let j=0;j<6;j++){if(!s.still)s.d+=(s.dir||1)*.8*s.strip/6;s.walked+=.8*s.strip/6;world.render(s,{x,y},!s.still,T0+q*s.strip+j*s.strip/6,{fov:s.fov})}
      const w=canvas.width,h=canvas.height,cw=h*480/550;p.drawImage(canvas,(w-cw)/2,0,cw,h,q%4*480,(q>>2)*550,480,550)}
     return {im:sheet.toDataURL('image/jpeg',.93).split(',')[1],load,frame:0}
    }
    const g=canvas.getContext('webgl2'),px=new Uint8Array(4)
    const t2=performance.now()
    for(let j=0;j<20;j++)world.render(s,{x,y},!!s.play&&!s.still,(s.play?T0:19)+j*.016,s.fov&&{fov:s.fov})
    g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,px)
    return {im:canvas.toDataURL('image/jpeg',.93).split(',')[1],load,frame:(performance.now()-t2)/20}
   },[side,i,d,y,x,extra])
   fs.writeFileSync(out+'/'+name+'.jpg',Buffer.from(r.im,'base64'))
   console.log(name,'load',Math.round(r.load),'ms  frame',r.frame.toFixed(1),'ms')
  }
 }))
}finally{await browser.close()}
if(errors.length){console.error([...new Set(errors)].join('\n').slice(0,4000));process.exit(1)}
