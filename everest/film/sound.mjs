// The game's own sound engine, run offline over what was recorded:
//   node film/sound.mjs <outdir> <recording.json | shot name> ...   -> <name>.wav (48 kHz stereo, no music)
import {build} from 'esbuild'
import {chromium} from 'playwright'
import fs from 'node:fs'
import path from 'node:path'
import {shots} from './shots.mjs'
const [out,...list]=process.argv.slice(2);fs.mkdirSync(out,{recursive:true})
const calm={name:'calm',setup(b){b.onLoad({filter:/src[\\/]sound\.js$/},()=>{const a='if(t>=breath){';let t=fs.readFileSync('src/sound.js','utf8');if(t.split(a).length!==2)throw Error('hook');return {loader:'js',resolveDir:'src',contents:t.replace(a,()=>'if(t>=breath&&!window.still){')}})}}
const bundle=await build({entryPoints:['src/sound.js'],bundle:true,write:false,globalName:'engine',plugins:[calm]})
const chrome=await chromium.launch({channel:'chrome'})
const logOf=n=>{
 if(n.endsWith('.json'))return {name:path.basename(n,'.json'),...JSON.parse(fs.readFileSync(n,'utf8'))}
 const q=shots[n],s={side:'S',i:0,d:0,x:0,walked:0,dir:1,weather:2.4,hour:2,stamina:79,...q.s},heard=[],near=!!q.s.crew.length
 for(let k=0;k<q.sec*30;k++){if(q.walk){s.d+=q.walk/30;s.walked+=q.walk/30}heard.push([k/30,'f',{...s,time:15+k/30},!!q.walk&&near])}
 return {name:n,sec:q.sec,heard,still:true}
}
await Promise.all(Array.from({length:3},async()=>{const page=await chrome.newPage();await page.addScriptTag({content:bundle.outputFiles[0].text})
 while(list.length){const log=logOf(list.shift());log.levels=process.env.MUSIC?JSON.parse(process.env.MUSIC):[1,0] // MUSIC=[effects,music] keeps the game's own music

  const data=await page.evaluate(async log=>{
   window.still=!!log.still;const sr=48000,pre=1.5,c=new OfflineAudioContext(2,Math.ceil((log.sec+pre)*sr),sr);let t=0
   const clock=new Proxy(c,{get(o,k){if(k==='currentTime')return t;if(k==='state')return 'running';const v=o[k];return typeof v==='function'?v.bind(o):v}})
   const a=engine.Soundscape(clock);a.active(1);a.mix(...log.levels)
   const first=log.heard.find(h=>h[1]==='f');if(first)for(let k=0;k<pre*30;k++){t=k/30;a.frame({...first[2],lamps:{}},false)}
   for(const [at,kind,x,y] of log.heard){t=at+pre;if(kind==='f')a.frame({...x,lamps:{}},x.camp?y:y);else if(kind==='cue')a.cue(x);else if(kind==='plant')a.plant(x,y)}
   const b=await c.startRendering(),l=b.getChannelData(0),r=b.getChannelData(1),from=Math.round(pre*sr),n=l.length-from,q=new Int16Array(n*2)
   for(let i=0;i<n;i++){q[2*i]=Math.max(-1,Math.min(1,l[from+i]))*32767;q[2*i+1]=Math.max(-1,Math.min(1,r[from+i]))*32767}
   const u=new Uint8Array(q.buffer);let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(s)},log)
  const pcm=Buffer.from(data,'base64'),h=Buffer.alloc(44);h.write('RIFF',0);h.writeUInt32LE(36+pcm.length,4);h.write('WAVEfmt ',8);h.writeUInt32LE(16,16);h.writeUInt16LE(1,20);h.writeUInt16LE(2,22);h.writeUInt32LE(48000,24);h.writeUInt32LE(192000,28);h.writeUInt16LE(4,32);h.writeUInt16LE(16,34);h.write('data',36);h.writeUInt32LE(pcm.length,40)
  fs.writeFileSync(out+'/'+log.name+'.wav',Buffer.concat([h,pcm]));let e=0;const v=new Int16Array(pcm.buffer,pcm.byteOffset,pcm.length>>1);for(let i=0;i<v.length;i+=7)e+=v[i]**2;console.log(log.name,(pcm.length/192000).toFixed(1)+'s',(20*Math.log10(Math.sqrt(e/(v.length/7))/32768)).toFixed(1)+' dB')
 }}))
await chrome.close()
