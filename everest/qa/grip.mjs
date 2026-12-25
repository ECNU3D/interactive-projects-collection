// Walks every section with a fixed rope or a ladder, up and down, and measures
// what the hands touch and how close anybody gets to the rope.
import {build} from 'esbuild'
import {chromium} from 'playwright'
const only=process.argv.slice(2),cases=[['N',2,1],['N',3,1],['N',4,1],['N',5,1],['N',6,1],['N',7,1],['N',8,1],['S',1,1],['S',3,1],['S',4,1],['S',6,1],['S',7,1],['N',2,-1],['N',4,-1],['N',6,-1],['N',8,-1],['S',1,-1],['S',7,-1]].filter(c=>!only.length||only.includes(c.join('')))
const bundle=await build({stdin:{contents:"export * from './src/world.js';export {seg} from './src/expedition.js'",resolveDir:'.'},bundle:true,write:false,globalName:'demo',loader:{'.glb':'binary','.bin':'binary','.jpg':'dataurl','.jpeg':'dataurl','.webp':'dataurl'}})
const browser=await chromium.launch({channel:'chrome',args:['--use-angle=d3d11','--ignore-gpu-blocklist']}),list=[...cases];let bad=0
await Promise.all([0,1,2].map(async()=>{
 const p=await browser.newPage({viewport:{width:320,height:180}});p.on('pageerror',e=>{bad++;console.log('error',e.message)})
 await p.addScriptTag({content:bundle.outputFiles[0].text});await p.evaluate(async()=>{window.canvas=document.createElement('canvas');document.body.appendChild(canvas);window.world=await demo.World(canvas)})
 while(list.length){
  const [side,i,dir]=list.shift(),r=await p.evaluate(([side,i,dir])=>{
   const s={side,i,d:0,walked:0,dir,x:0,time:0,weather:2.4,lamps:{},passed:{},hour:2,stamina:79,party:3,seed:77,clock:i===5?1400:600,air:{wind:.02,cloud:.1}},len=demo.seg(s)[5],dt=1/20
   s.d=dir>0?0:len;world.load(s);const o={frames:0,hands:{},far:0,wide:0,closest:9,crossed:0,held:0,palm:0,late:0,bridge:side==='S'&&i===1};let was=null
   // On the way up the player stays at the top for a while, so that the team walks to its places.
   for(let k=0;k<len/.8/dt+160;k++){
    s.d=Math.max(0,Math.min(len,s.d+dir*.8*dt));s.walked+=.8*dt;s.time+=dt;s.passed[i+'/'+dir+'/'+len/2]=true;world.render(s,{x:0,y:0},s.d>0&&s.d<len,s.time)
    const q=world.inspect(s);o.frames++
    for(const h of q.hands){const m=o.hands[h.mode]??={n:0,gap:0,jump:0};m.n++;if(h.gap!==undefined&&!(h.sliding&&(h.mode==='rung'||h.mode==='axe')))m.gap=Math.max(m.gap,h.sliding?h.gap-.04:h.gap)// passing a picket, the hand goes over the knot
     // A hand at rest must stay where it is in the world.
     const w=was?.find(e=>e.side===h.side);if(w&&w.mode===h.mode&&!w.sliding&&!h.sliding&&['rope','rail','rung','axe'].includes(h.mode))m.jump=Math.max(m.jump,Math.hypot(...h.p.map((v,j)=>v-w.p[j])))}
    was=q.hands
    for(const e of q.people){o.closest=Math.min(o.closest,e.side);if(e.palm!==null){o.held++;o.pull=Math.max(o.pull||0,e.pull);if(e.palm>.06){o.late++;(o.why??=[]).push([k,s.d,e.d,e.side,e.palm].map(v=>+v.toFixed(2)))}o.palm=Math.max(o.palm,e.palm)}}
   }
   return o},[side,i,dir])
  const f=v=>v.toFixed(3),faults=[]
  for(const [m,h] of Object.entries(r.hands)){if(h.gap>.03)faults.push(m+' gap '+f(h.gap));if(h.jump>.012)faults.push(m+' drifts '+f(h.jump))}
  if(r.closest<.33)faults.push('somebody in the rope '+f(r.closest));if(r.held&&r.late/r.held>.05)faults.push('team hands off the rope '+f(r.late/r.held)+' max '+f(r.palm))
  bad+=faults.length;console.log(side+i,dir>0?'up  ':'down',Object.entries(r.hands).map(([m,h])=>m+' '+h.n+' gap '+f(h.gap)+' still '+f(h.jump)).join(' | '),'| people closest',f(r.closest),'holding',r.held,'off',r.late,'lift',f(r.pull||0),r.why?.length&&process.env.WHY?JSON.stringify(r.why.filter((_,k)=>k%Math.ceil(r.why.length/6)===0)):'',faults.length?'  FAULT '+faults.join(', '):'')
 }
}))
await browser.close();if(bad)process.exit(1)
