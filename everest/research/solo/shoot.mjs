import {build} from 'esbuild'
import {chromium} from 'playwright'
import fs from 'node:fs'
import path from 'node:path'
import {execFileSync} from 'node:child_process'
// Draws the solo sections, and the normal sections from this source and from an earlier
// commit: the solo mode must not change a single pixel of them.
// Run in everest/: node research/solo/shoot.mjs [commit]
const out='.cache/solo-scene',was=process.argv[2]||'4d2e253';fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(out+'/src',{recursive:true})
for(const f of execFileSync('git',['ls-tree','--name-only',was,'src/'],{encoding:'utf8'}).trim().split('\n'))fs.writeFileSync(out+'/'+f,execFileSync('git',['show',was+':everest/'+f],{maxBuffer:1e8}))
const root=process.cwd(),real={name:'real',setup(b){b.onResolve({filter:/^\.\.\/(assets|research)\//},a=>({path:path.resolve(root,'src',a.path)}))}}
const make=async src=>(await build({stdin:{contents:`export * from '${src}/world.js';export {seg} from '${src}/expedition.js'`,resolveDir:root},bundle:true,write:false,globalName:'demo',plugins:[real],loader:{'.glb':'binary','.bin':'binary','.jpg':'dataurl','.jpeg':'dataurl','.webp':'dataurl'}})).outputFiles[0].text
export const places={
 traverse:{side:'S',i:4,at:[11470,17000],to_:[11400,17740],from:7800,to:8230},
 couloir:{side:'S',i:3,at:[11400,17740],to_:[11330,18050],from:8230,to:8570},
 rocks:{side:'N',i:5,at:[11330,18050],to_:[11160,18330],from:8570,to:8690}}
const legs=[['N2',{side:'N',i:2}],['N3',{side:'N',i:3}],...Object.entries(places).map(([n,p])=>[n,{side:p.side,i:p.i,place:{at:p.at,toward:Math.atan2(p.to_[0]-p.at[0],p.at[1]-p.to_[1]),from:p.from,to:p.to,rock:n==='couloir'}}]),['N8',{side:'N',i:8}]]
const browser=await chromium.launch({channel:'chrome',args:['--use-angle=d3d11','--ignore-gpu-blocklist']})
const run=async(src,jobs)=>{
 const p=await browser.newPage({viewport:{width:960,height:540}});p.on('pageerror',e=>console.log('ERROR',src,e.message));p.on('console',m=>m.type()==='error'&&console.log('ERR',src,m.text().slice(0,300)))
 await p.addScriptTag({content:"{let q=1;Math.random=()=>{q=(q*16807)%2147483647;return q/2147483647}}"});await p.addScriptTag({content:await make(src)})
 await p.evaluate(async()=>{window.canvas=document.createElement('canvas');canvas.style.cssText='position:fixed;inset:0;width:960px;height:540px';document.body.style.margin=0;document.body.appendChild(canvas);window.world=await demo.World(canvas)})
 for(const [name,s0,at,look,back] of jobs){
  const r=await p.evaluate(([s0,at,look,back])=>{
   const s={walked:0,dir:1,x:0,time:0,weather:2.4,lamps:{},passed:{},hour:2,stamina:79,party:3,seed:77,clock:s0.i===5&&!s0.solo?1400:600,air:{wind:.02,cloud:.1},back,...s0};const len=demo.seg(s)[5];s.d=len*at
   world.load(s);const v=back?-.35:.7;let gap=0,jump=0,was=null,held=0,swings=0
   for(let k=0;k<240;k++){s.d=Math.max(0,Math.min(len-.5,s.d+v*s.dir/20));s.walked+=Math.abs(v)/20;s.time+=1/20;world.render(s,look,true,s.time)
    const q=world.inspect(s);for(const h of q.hands){if(h.mode==='axe'&&h.sliding&&was&&!was.find(e=>e.side===h.side).sliding)swings++;if(h.mode==='axe'&&!h.sliding){held++;gap=Math.max(gap,h.gap);const w=was?.find(e=>e.side===h.side);if(w&&!w.sliding&&w.mode==='axe')jump=Math.max(jump,Math.hypot(...h.p.map((v,j)=>v-w.p[j])))}}was=q.hands}
   return {url:world.photo(s,look),modes:was.map(h=>h.mode).join(),gap:+gap.toFixed(3),jump:+jump.toFixed(3),held,swings}},[s0,at,look,back])
  fs.writeFileSync(out+'/'+name+'.jpg',Buffer.from(r.url.split(',')[1],'base64'));console.log(name,r.modes,'axe gap',r.gap,'moved while planted',r.jump,'frames held',r.held,'swings',r.swings)
 }
 await p.close()}
const solo=legs.map(([n,s])=>['solo-'+n,{...s,solo:true},.4,{x:0,y:.05}])
solo.push(['solo-down',{...legs[3][1],solo:true},.6,{x:0,y:-.1},true],['solo-out',{...legs[3][1],solo:true,dir:-1},.6,{x:0,y:0}],['solo-top',{side:'N',i:8,solo:true},.94,{x:0,y:0}])
solo.push(['solo-night',{...legs[3][1],solo:true,clock:240},.25,{x:0,y:0}],['solo-top-down',{side:'N',i:8,solo:true,dir:-1},.7,{x:0,y:0}],['solo-summit-noon',{side:'N',i:8,solo:true,clock:660},.4,{x:0,y:.05}])
const plain=[2,3,4,5,8].map(i=>['',{side:'N',i},.4,{x:0,y:.05}]).concat([['',{side:'S',i:3},.4,{x:0,y:.05}]])
const tag=k=>plain.map(j=>[k+'-'+j[1].side+j[1].i,...j.slice(1)])
await Promise.all([run('./src',[...tag('new'),...solo]),run('./'+out+'/src',tag('old'))]);await browser.close()
for(const j of plain){const n=j[1].side+j[1].i,same=fs.readFileSync(out+'/old-'+n+'.jpg').equals(fs.readFileSync(out+'/new-'+n+'.jpg'));console.log('normal',n,same?'identical':'DIFFERENT');if(!same)process.exitCode=1}
