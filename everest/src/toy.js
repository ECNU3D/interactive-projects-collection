import {zlibSync,unzlibSync,strToU8,strFromU8} from 'three/addons/libs/fflate.module.js'
// The Bilibili Toy host. Every call here does nothing when the page runs
// elsewhere, and a refused or failed call never stops the game.
const root=globalThis.document?.documentElement
// The SDK is loaded beside the game and may arrive later than the first screen.
const sdk=globalThis.document?.getElementById('toy-sdk')?new Promise(r=>{
 const look=()=>globalThis.toy&&r(globalThis.toy);look()
 const tag=document.getElementById('toy-sdk');tag.addEventListener('load',look);tag.addEventListener('error',()=>r(null))
 if(document.readyState==='complete')look();else addEventListener('load',look)
 setTimeout(()=>r(globalThis.toy||null),8000)
}):Promise.resolve(globalThis.toy||null)
const known={}
export async function can(name){
 const api=await sdk;if(!api||typeof api[name]!=='function')return null
 try{return await (known[name]??=Promise.resolve(api.isSupport?api.isSupport(name):true))?api:null}catch{return null}
}
// ---- Container: safe area, direction, closing ----
export const container={turns:false,wide:null}
function fit(state){
 if(!state)return
 for(const side of ['top','right','bottom','left']){const n=Number(state.safeArea?.[side]);if(Number.isFinite(n))root.style.setProperty('--toy-'+side,Math.max(0,n)+'px')}
 if(state.orientation)container.wide=state.orientation==='landscape'
 dispatchEvent(new Event('resize'))
}
export async function watch(closing){
 const api=await can('onContainerChange')
 // The subscription delivers the full state once at the start.
 if(api){try{const off=api.onContainerChange(fit);addEventListener('pagehide',e=>{if(!e.persisted)off?.()})}catch{}}
 container.turns=!!await can('setContainerMode')&&Math.min(screen.width,screen.height)<600
 const shut=await can('onPageClose');if(shut)try{shut.onPageClose(closing)}catch{}
}
const upright='everest-upright'
export const prefersUpright=()=>{try{return localStorage.getItem(upright)==='1'}catch{return false}}
// Phones play best lying down. The player can turn it back in the pause menu.
export async function turn(wide,keep){
 if(keep)try{localStorage.setItem(upright,wide?'0':'1')}catch{}
 const api=container.turns&&await can('setContainerMode')
 if(api)try{await api.setContainerMode({orientation:wide?'landscape':'portrait',immersive:true})}catch{}
}
// ---- Pictures and sharing ----
export async function album(data){
 const api=await can('saveImageToAlbum');if(!api)return false
 await api.saveImageToAlbum({base64Data:data,hintMsg:'需要相册权限来保存峰顶照片'});return true
}
export async function share(){const api=await can('share');if(api)await api.share({path:'index.html'})}
// ---- Expedition in the cloud ----
// One value holds 1024 bytes, so the packed save is cut into pieces and all of
// them travel in one request. Written at camps, on pause and when the page is
// hidden, never while walking.
const PIECE=1000,MOST=100
let last='',next=0,gap=20000,queued=null,timer=0
export const pack=v=>{const b=zlibSync(strToU8(JSON.stringify(v)),{level:9});let t='';for(const x of b)t+=String.fromCharCode(x);return btoa(t)}
export const unpack=t=>JSON.parse(strFromU8(unzlibSync(Uint8Array.from(atob(t),x=>x.charCodeAt(0)))))
export function pieces(value,at){
 const text=value?pack(value):'',n=Math.ceil(text.length/PIECE),out={head:JSON.stringify({v:1,at,n,size:text.length})}
 for(let i=0;i<n;i++)out['run'+i]=text.slice(i*PIECE,(i+1)*PIECE)
 return n>MOST?null:out
}
export function join(all){
 let head;try{head=JSON.parse(all.head)}catch{return null}
 if(head?.v!==1)return null
 if(!head.n)return {at:head.at,value:null}
 let text='';for(let i=0;i<head.n;i++)text+=all['run'+i]||''
 if(text.length!==head.size)return null
 try{return {at:head.at,value:unpack(text)}}catch{return null}
}
export async function store(value,at,now){
 const mark=JSON.stringify(value);if(mark===last)return
 queued=[value,at,mark];clearTimeout(timer)
 const left=next-Date.now();if(left>0&&!now){timer=setTimeout(flush,left);return}
 return flush()
}
async function flush(){
 clearTimeout(timer);if(!queued)return
 const [value,at,mark]=queued;queued=null
 const api=await can('setCloudStorage'),items=api&&pieces(value,at);if(!items)return
 next=Date.now()+gap
 try{await api.setCloudStorage(items);last=mark;gap=20000}
 catch(e){if(e?.code===307044){gap=Math.min(gap*2,600000);next=Date.now()+gap;queued??=[value,at,mark];timer=setTimeout(flush,gap)}}
}
export async function fetchRun(){const api=await can('getCloudStorage');if(!api)return null;try{return join(await api.getCloudStorage())}catch{return null}}
