// The SDK is optional in desktop browsers and may arrive after the game.
(() => {
 const root=document.documentElement
 let unsubscribe,revision=0
 function apply({safeArea}={}){
  if(!safeArea)return
  for(const edge of ['left','top','right','bottom']){
   const value=Number(safeArea[edge])
   if(Number.isFinite(value)){
    root.style.setProperty('--sdk-'+edge,Math.max(0,value)+'px')
    root.style.setProperty('--floor-'+edge,'0px')
   }
  }
 }
 async function watch(){
  const api=window.toy
  if(!api||unsubscribe)return
  const token=++revision
  try{
   if(!api.isSupport||await api.isSupport('getContainerState')){
    const status=await api.getContainerState()
    if(revision===token)apply(status)
   }
  }catch{}
  try{
   if((!api.isSupport||await api.isSupport('onContainerChange'))&&revision===token){
    unsubscribe=api.onContainerChange(apply)||(()=>{})
   }
  }catch{}
 }
 document.getElementById('toy-sdk').addEventListener('load',watch,{once:true})
 watch()
 window.addEventListener('pagehide',()=>{
  ++revision
  if(typeof unsubscribe==='function')unsubscribe()
  unsubscribe=null
 })
 window.addEventListener('pageshow',e=>{if(e.persisted)watch()})
 // Request album access only on a player's explicit Save tap. A cancelled
 // permission prompt must never be retried through the download fallback.
 window.saveToyCard=async(canvas,button)=>{
  const api=window.toy
  if(!api?.saveImageToAlbum)return false
  try{if(!await api.isSupport('saveImageToAlbum'))return false}catch{return false}
  try{
   button.disabled=true
   let base64Data=canvas.toDataURL('image/png')
   if(base64Data.length>1900000)base64Data=canvas.toDataURL('image/jpeg',.94)
   await api.saveImageToAlbum({base64Data,hintMsg:'将这张旅途明信片保存到相册'})
   button.textContent='已保存到相册'
  }catch(err){
   if(err?.type==='unsupported')return false
   button.textContent='未保存 · 重试'
  }finally{button.disabled=false}
  return true
 }
 const film=document.getElementById('toyFilm')
 film.onclick=async()=>{
  const id=film.dataset.bvid
  if(window.toy?.navigate){
   try{await window.toy.navigate({type:'video',id});return}catch{}
  }
  // No top-level redirects from the game iframe. Give a selectable BV number
  // if the embedding browser also blocks new windows.
  const panel=document.querySelector('dialog')
  panel.className='toyFilm'
  panel.querySelector('h2').textContent='三分钟实机介绍'
  const link=document.createElement('a')
  link.target='_blank';link.rel='noopener noreferrer'
  link.href='https://www.bilibili.com/video/'+id+'/'
  link.textContent='在 B 站观看视频 ↗'
  const note=document.createElement('p')
  note.textContent='也可在 B 站搜索 '+id
  panel.querySelector('section').replaceChildren(link,note)
  panel.showModal()
 }
})()
