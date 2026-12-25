import {unzlibSync} from 'three/addons/libs/fflate.module.js'
import {lite} from './device.js'
// Two ways to ship the same assets. The offline page carries them inside the
// script. The web package (tools/toy.mjs) keeps them as files: each import is
// then an address, chosen for the device, and its size counts for the bar.
const sizes=new Map();let sum=0,done=0,tell=null
export function pick(high,low,highSize,lowSize,first){
 const url=lite?low:high,size=lite?lowSize:highSize
 if(!sizes.has(url)){sizes.set(url,size);if(first)sum+=size}
 return url
}
const wait=ms=>new Promise(r=>setTimeout(r,ms))
export const progress=f=>{tell=f}
const count=n=>{done+=n;tell?.(Math.min(1,done/(sum||1)))}
// Three tries: phones lose the network in lifts and on stairs.
async function pull(url,seen){
 for(let k=0;;k++)try{
  const r=await fetch(url);if(!r.ok)throw Error('HTTP '+r.status)
  if(!seen||!r.body?.getReader)return new Uint8Array(await r.arrayBuffer())
  const parts=[],reader=r.body.getReader();let n=0
  for(;;){const {done:end,value}=await reader.read();if(end)break;parts.push(value);n+=value.length;seen(n)}
  const out=new Uint8Array(n);n=0;for(const p of parts){out.set(p,n);n+=p.length}
  return out
 }catch(e){if(k>1)throw Error('文件下载失败，请检查网络后重试。');await wait(700*(k+1))}
}
// Models arrive with their bytes sorted by position within a number (tools/toy.mjs).
const BLOCK=49152,ways=[[1,0],[2,0],[4,0],[4,1],[8,0],[8,1],[12,0],[12,1]]
export function unsort(a){
 const v=new DataView(a.buffer,a.byteOffset),len=v.getUint32(0,true),count=v.getUint32(4,true),out=new Uint8Array(len);let at=8+count
 for(let b=0;b<count;b++){
  const from=b*BLOCK,size=Math.min(BLOCK,len-from),[st,delta]=ways[a[8+b]],n=Math.floor(size/st)
  for(let k=0;k<st;k++){let p=from+k,q=at+k*n,was=0;for(let i=0;i<n;i++,p+=st){was=delta?was+a[q++]&255:a[q++];out[p]=was}}
  for(let i=n*st;i<size;i++)out[from+i]=a[at+i]
  at+=size
 }
 return out
}
// The bytes of a model, wherever they are.
export async function bytes(src){
 if(typeof src!=='string')return src.buffer.slice(src.byteOffset,src.byteOffset+src.byteLength)
 let seen=0;const size=sizes.get(src)||0,data=await pull(src,size?n=>{const m=Math.min(n,size);if(m>seen){count(m-seen);seen=m}}:null)
 count(size-seen);return unsort(unzlibSync(data)).buffer
}
// Loads a picture and counts it.
export async function counted(url,load){
 for(let k=0;;k++)try{const out=await load(url);count(sizes.get(url)||0);sizes.delete(url);return out}
 catch(e){if(k>1||url.startsWith('data:'))throw Error('图片下载失败，请检查网络后重试。');await wait(700*(k+1))}
}
// A light section: a short index, then the packed streams one after another.
export async function parts(src){
 const data=await pull(src),n=new DataView(data.buffer,data.byteOffset).getUint32(0,true),index=JSON.parse(new TextDecoder().decode(data.subarray(4,4+n)))
 return Object.fromEntries(Object.entries(index).map(([k,v])=>[k,Array.isArray(v)&&k!=='layout'?data.subarray(4+n+v[0],4+n+v[0]+v[1]):v]))
}
