// 素材地址。离线版直接用 assets 目录；Toy 版打包时换成带内容指纹的文件名，
// 手机和平板读取较小的一份。
const table=typeof __FILES__!=='undefined'?__FILES__:null
export const TOY=typeof __TOY__!=='undefined'&&__TOY__
export const touch=!!globalThis.matchMedia?.('(pointer:coarse)').matches
export const phone=TOY&&touch
export function file(name){
 const q=table?.[name]
 return q?(Array.isArray(q)?q[phone?1:0]:q):'assets/'+name
}
// 正在下载的模型数，用来在加载画面显示进度
export const loading={all:0,done:0,show:null}
export async function bytes(name){
 const url=file(name);let last
 for(let i=0;i<3;i++){
  try{const r=await fetch(url);if(!r.ok)throw Error('HTTP '+r.status);return await r.arrayBuffer()}
  catch(e){last=e;await new Promise(ok=>setTimeout(ok,500*2**i))}
 }
 throw Error('网络不稳定，素材没有下载完整（'+(last?.message||'')+'）')
}
// 室内挂画和壁画的贴图。双击打开的离线版读不了 assets 里的图片做贴图，只能用内嵌的剧照
export const wallArt=ep=>TOY?file('story'+ep+'.jpg'):'data:image/jpeg;base64,'+__WALLART__[ep-1]
