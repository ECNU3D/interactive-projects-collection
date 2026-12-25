import {build} from 'esbuild'
import {chromium} from 'playwright'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const bundle=await build({entryPoints:['src/sound.js'],bundle:true,write:false,globalName:'audioQA'})
const chrome=await chromium.launch({channel:'chrome'})
try{
const page=await chrome.newPage()
await page.addScriptTag({content:bundle.outputFiles[0].text})
const reel=process.argv.includes('--reel')
const result=await page.evaluate(async ([reel,plants])=>{
 const sr=32000,c=new OfflineAudioContext(2,48*sr,sr)
 let t=0
 const clock=new Proxy(c,{get(o,k){
 if(k==='currentTime')return t
 if(k==='state')return 'running'
 const v=o[k];return typeof v==='function'?v.bind(o):v
 }})
 const a=audioQA.Soundscape(clock)
 a.active(1)
 for(let i=0;i<480;i++){
 t=i/10
 const stage=reel?(t>=8&&t<12?3:1):[0,1,3,5,8,8][Math.min(5,Math.floor(t/8))]
 const s={side:stage===1&&(!reel||t>=12)?'S':'N',d:reel?[18,24,29,31,43.9][Math.min(4,Math.floor(t/4))]:stage===1?41:10,i:stage,dir:t>=40?-1:1,time:t,stamina:78,weather:reel?-.59*10+1.57:0,lamps:{}}
 s.walked=reel?[.55,.78,.52,.86,.6][Math.min(Math.floor(t/4),4)]*(t%4):t*.92
 if(reel){s.d+=s.walked;if(t>=4&&t<8)s.walked+=.52}
 if(i===(reel?160:80)||!reel&&i===160)a.cue('lock')
 if(!reel&&i===320)a.cue('summit')
 if(i===(reel?193:455))a.active(0)
 while(plants.length&&plants[0][0]<=t){const [at,...sides]=plants.shift();for(let sign of sides)a.plant(sign,'glacier')}
 a.frame(s,t<(reel?20:32)||t>=40)
 }
 const out=await c.startRendering(),l=out.getChannelData(0),r=out.getChannelData(1)
 let max=0,raw='',power=Array(6).fill(0),silent=0
 for(let i=0;i<l.length;i++){
 max=Math.max(max,Math.abs(l[i]),Math.abs(r[i]))
 power[Math.floor(i/sr/8)]+=l[i]**2/(8*sr)
 if(i>=47*sr)silent+=l[i]**2/sr
 for(const v of [l[i],r[i]]){const n=Math.round(v*32767);raw+=String.fromCharCode(n&255,(n>>8)&255)}
 }
 return {max,power,silent,data:btoa(raw)}
},[reel,reel?JSON.parse(fs.readFileSync('.cache/plants.json')):[]])
const {data,...stats}=result
console.log(stats)
assert(stats.max<1&&stats.power.slice(0,reel?2:6).every(p=>p>.000001)&&stats.silent<1e-10)
fs.mkdirSync('.cache',{recursive:true})
fs.writeFileSync(reel?'.cache/reel.pcm':'.cache/preview.pcm',Buffer.from(data,'base64'))
}finally{await chrome.close()}
