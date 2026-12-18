// Render the game's own score with pickups tied to the selected race frames.
const fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright')
const here=path.resolve(__dirname,'../../.cache/launch')
const read=p=>JSON.parse(fs.readFileSync(path.join(here,p),'utf8'))
const cues=[[.08,'tick'],[1.55,'tick'],[3.33,'boost'],[5.83,'go'],[10.5+50/30,'tick'],[16.6,'go'],[31.4,'tick'],[32.5,'tick'],[35.03,'go'],[41.4,'finish'],[44.6,'tick'],[47.72,'tick'],[76.33,'guard'],[77.23,'blue'],[79.47,'gold'],[81.6,'gold'],[84.07,'blue'],[86.38,'finish'],[89.1,'tick'],[91,'go'],[93.1,'finish']]
for(const [name,at,offset,dur] of [['10-basic',16.6,0,10.8],['09-ghost',27.4,0,3.5],['05-duel',35,1.33,6.5],['08-replay',44.8,5,2]]){
 const rows=read('race/'+name+'.json')
 for(let i=1;i<rows.length;i++){
  const p=rows[i-1],r=rows[i],dt=r.t-offset
  if(dt<0||dt>=dur)continue
  if(r.power>p.power)cues.push([at+dt,'boost'])
  if(r.blue>p.blue||r.gold>p.gold)cues.push([at+dt,r.blue>p.blue?'blue':'gold',r.combo])
 }
}
for(const {at,sel} of read('shift/shift-timing.json'))cues.push([47.8+at,at===20.5?'finish':at===10.8?'hit':sel.includes('Serve')?'gold':'tick',Math.floor(at)%4])
fs.writeFileSync(path.join(here,'foley.json'),JSON.stringify(cues,null,1))
async function score({foley,cues}){
 const hz=48000,len=hz*99
 const ctx=new OfflineAudioContext(2,len,hz)
 let now=0
 const clock=new Proxy(ctx,{get(o,k){
  if(k==='currentTime')return now
  if(k==='state')return 'running'
  const a=o[k];return typeof a==='function'?a.bind(o):a
 }})
 const s=window.createLanternScore(clock)
 s.levels(foley?0:.85,foley?.9:0)
 s.transition('lobby',0)
 const order=cues.sort((a,b)=>a[0]-b[0])
 for(let j=0;j<99*60;j++){
  now=j/60
  if(j===200)s.transition('run',0)
  if(j===630)s.transition('lobby',0)
  if(j===996)s.transition('run',0)
  if(j===1854)s.transition('run',1)
  if(j===2490)s.transition('finish',1)
  if(j===2850&&!foley)s.transition('exit')
  if(j===4308)s.transition('run',2)
  if(j===5586)s.transition('finish',0)
  if(j===5811)s.transition('exit')
  let prog=now<10?now/12:now<31?(now-10)/22:now<48?(now-31)/11:(now-71.8)/20
  s.mix({progress:Math.min(1,Math.max(0,prog)),combo:now>19&&now<42?6:0,boosting:now>=23&&now<26||now>38&&now<41||now>84&&now<87})
  while(order[0]&&order[0][0]<=now){const [,key,n]=order.shift();s.cue(key,n)}
  s.tick()
 }
 const buffer=await ctx.startRendering(),l=buffer.getChannelData(0),r=buffer.getChannelData(1)
 const a=new Int16Array(len*2)
 for(let i=0;i<len;i++){a[2*i]=Math.min(1,Math.max(-1,l[i]))*32766;a[2*i+1]=Math.min(1,Math.max(-1,r[i]))*32766}
 for(let i=0;i<a.length;i+=262144){
  const bytes=new Uint8Array(a.subarray(i,i+262144).buffer,i*2,Math.min(262144,a.length-i)*2)
  let part=''
  for(let k=0;k<bytes.length;k+=16384)part+=String.fromCharCode(...bytes.subarray(k,k+16384))
  await window.pcm(btoa(part))
 }
}
;(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true})
 try{
  const p=await b.newPage()
  let dest
  await p.exposeFunction('pcm',d=>fs.appendFileSync(dest,Buffer.from(d,'base64')))
  await p.addScriptTag({content:fs.readFileSync(path.join(__dirname,'../src/score.js'),'utf8').replace('export function createLanternScore','window.createLanternScore=function')})
  for(const foley of [false,true]){
   dest=path.join(here,(foley?'fx':'music')+'.pcm');fs.writeFileSync(dest,'')
   await p.evaluate(score,{foley,cues})
   console.log(dest,fs.statSync(dest).size)
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

