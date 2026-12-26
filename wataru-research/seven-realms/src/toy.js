// B 站 Toy 接口。页面不在 Toy 里时，这里的函数什么也不做；
// 接口不支持、被拒绝或超时都不影响继续玩。
import {zlibSync,unzlibSync,strToU8,strFromU8} from 'three/addons/libs/fflate.module.js'
const root=document.documentElement,tag=document.getElementById('toy-sdk')
const sdk=tag?new Promise(ok=>{
 const look=()=>globalThis.toy&&ok(globalThis.toy);look()
 tag.addEventListener('load',look);tag.addEventListener('error',()=>ok(null));addEventListener('load',look)
 setTimeout(()=>ok(globalThis.toy||null),8000)
}):Promise.resolve(null)
const known={}
export async function can(name){
 const api=await sdk;if(!api||typeof api[name]!=='function')return null
 try{return await (known[name]??=Promise.resolve(api.isSupport?api.isSupport(name):true))?api:null}catch{return null}
}
export const busy=e=>e?.code===307044
// ---- 安全区、横竖屏 ----
export const container={turns:false,wide:null}
function fit(s){
 if(!s)return
 for(const side of ['top','right','bottom','left']){const n=Number(s.safeArea?.[side]);if(Number.isFinite(n))root.style.setProperty('--toy-'+side,Math.max(0,n)+'px')}
 if(s.orientation)container.wide=s.orientation==='landscape'
 dispatchEvent(new Event('resize'))
}
const upright='seven.realms.upright'
export async function watch(closing){
 const api=await can('onContainerChange')
 if(api)try{const off=api.onContainerChange(fit);addEventListener('pagehide',e=>{if(!e.persisted)off?.()})}catch{}
 container.turns=!!await can('setContainerMode')&&Math.min(screen.width,screen.height)<600
 const shut=await can('onPageClose');if(shut)try{shut.onPageClose(closing)}catch{}
 // 手机默认横屏；玩家在暂停菜单里改成竖屏后会记住
 let keep=false;try{keep=localStorage.getItem(upright)==='1'}catch{}
 if(container.turns)await turn(!keep)
}
export async function turn(wide,remember){
 if(remember)try{localStorage.setItem(upright,wide?'0':'1')}catch{}
 const api=container.turns&&await can('setContainerMode')
 if(api)try{await api.setContainerMode({orientation:wide?'landscape':'portrait',immersive:true})}catch{}
}
// ---- 云存档 ----
// 一个值最多 1024 字节，存档压缩后切成几段，一次请求全部写入。
// 只在存档点写，间隔至少 20 秒；被限流后间隔逐次加倍。
const PIECE=1000,MOST=100
export const pack=v=>{const b=zlibSync(strToU8(JSON.stringify(v)),{level:9});let t='';for(const x of b)t+=String.fromCharCode(x);return btoa(t)}
export const unpack=t=>JSON.parse(strFromU8(unzlibSync(Uint8Array.from(atob(t),x=>x.charCodeAt(0)))))
export function pieces(value){
 const text=pack(value),n=Math.ceil(text.length/PIECE),out={head:JSON.stringify({v:1,n,size:text.length})}
 for(let i=0;i<n;i++)out['part'+i]=text.slice(i*PIECE,(i+1)*PIECE)
 return n>MOST?null:out
}
export function join(all){
 try{
  const head=JSON.parse(all.head);if(head.v!==1)return null
  let text='';for(let i=0;i<head.n;i++)text+=all['part'+i]||''
  return text.length===head.size?unpack(text):null
 }catch{return null}
}
// better(云端, 本机) 为 true 时保留云端；读到云端存档之前不会写入，避免新进度盖掉旧进度
export function cloudSave({better,local}){
 let read=false,last='',next=0,gap=20000,queued=null,timer=0
 async function pull(){
  const api=await can('getCloudStorage');if(!api)return null
  const got=join(await api.getCloudStorage());read=true;return got
 }
 async function flush(){
  clearTimeout(timer);timer=0;if(!queued)return
  const value=queued,mark=JSON.stringify(value);queued=null
  if(mark===last)return
  const api=await can('setCloudStorage');if(!api)return
  next=Date.now()+gap
  try{
   if(!read){const there=await pull();if(there&&better(there,local())){last=mark;return}}
   const items=pieces(value);if(!items)return
   await api.setCloudStorage(items);last=mark;gap=20000
  }catch(e){if(busy(e)){gap=Math.min(gap*2,600000);next=Date.now()+gap;queued??=value;timer||=setTimeout(flush,gap)}}
 }
 return {
  pull:()=>pull().catch(()=>null),
  push(value,now){queued=value;const left=next-Date.now();if(left>0){if(!now)timer||=setTimeout(flush,left);return}flush()}
 }
}
