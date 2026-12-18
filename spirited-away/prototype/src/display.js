// Use one renderer for the journey and the regatta. Constrain fill rate
// independently of CSS pixels so touch targets don't shrink on dense screens.
const slot='kohaku.quality.8'
export function displayControls({$,renderer,painter,cam,toast}){
 const menu=$('travelTools'),opener=$('moreTools'),full=$('screenBtn')
 const touch=matchMedia('(pointer:coarse)')
 // Some WebKit compositors stop presenting a WebGL canvas when its
 // backing store changes size after the first paint. Keep one surface
 // across rotations there and resize just the visible viewport.
 const webkit=/AppleWebKit/.test(navigator.userAgent)&&!/Chrome\/|Chromium\//.test(navigator.userAgent)
 const canvas=renderer.domElement
 const limit=touch.matches?1536:2048
 const edge=Math.min(limit,Math.max(1024,Math.ceil(Math.max(innerWidth,innerHeight)*Math.min(devicePixelRatio,2))))
 let width,height
 if(webkit){
  renderer.setDrawingBufferSize(edge,edge,1)
  $('view').style.overflow='hidden'
  Object.assign(canvas.style,{position:'absolute',bottom:'0',left:'0'})
 }
 function capture(){
  if(!webkit)return canvas.toDataURL('image/jpeg',.95)
  const crop=document.createElement('canvas')
  crop.width=width;crop.height=height
  crop.getContext('2d').drawImage(canvas,0,edge-height,width,height,0,0,width,height)
  return crop.toDataURL('image/jpeg',.95)
 }
 const choices=[...menu.querySelectorAll('[data-quality]')]
 let requested='auto',scale=1,previous,frames=0,seconds=0,fast=0,dirty=false
 function resize(){
  const w=Math.max(1,innerWidth),h=Math.max(1,innerHeight)
  const high=requested==='high',light=requested==='light'
  const pixels=light?660000:high?2900000:touch.matches?1180000:2180000
  const cap=light?1:high?2:touch.matches?1.55:1.75
  const ratio=Math.min(devicePixelRatio,cap,Math.sqrt(pixels/(w*h)))*scale
  cam.aspect=w/h;cam.updateProjectionMatrix()
  painter.quality(high||!light&&!touch.matches&&scale>.85?4:0)
  if(webkit){
   const fit=Math.min(edge/Math.max(w,h),ratio)
   width=Math.max(1,Math.floor(w*fit));height=Math.max(1,Math.floor(h*fit))
   canvas.style.width=(edge*w/width)+'px'
   canvas.style.height=(edge*h/height)+'px'
   renderer.setViewport(0,0,width,height)
  }else renderer.setDrawingBufferSize(w,h,ratio)
  painter.size?.(webkit?width:canvas.width,webkit?height:canvas.height)
  dirty=true
  previous=undefined;frames=seconds=0
 }
 function quality(value){
  requested=value;scale=1;fast=0
  for(const b of choices)b.setAttribute('aria-pressed',String(value===b.dataset.quality))
  resize()
 }
 try{
  const value=localStorage.getItem(slot)
  if(choices.some(b=>b.dataset.quality===value))requested=value
 }catch{}
 for(const b of choices)b.onclick=()=>{
  quality(b.dataset.quality)
  try{localStorage.setItem(slot,requested)}catch{}
 }
 // Only step down on sustained slow frames. Allow extra headroom before
 // going back up, to avoid reallocating the colour/depth buffers in a loop.
 function sample(ms,playing){
  if(requested!=='auto')return
  const dt=(ms-previous)/1000
  previous=playing?ms:undefined
  if(!(dt>0&&dt<.22))return
  seconds+=dt;frames++
  if(seconds<2.5)return
  const fps=frames/seconds
  seconds=frames=0
  fast=fps>52?fast+1:0
  if(fps<28&&scale>.7){scale=scale>.9?.82:.68;resize()}
  else if(fast>=5&&scale<1){scale=scale<.8?.82:1;fast=0;resize()}
 }
 quality(requested)
 window.addEventListener('resize',resize)
 touch.addEventListener?.('change',resize)
 function close(){menu.hidden=true;opener.setAttribute('aria-expanded','false')}
 function toggle(){
  if(!menu.hidden){close();return}
  menu.hidden=false;opener.setAttribute('aria-expanded','true')
  menu.scrollTop=0
 }
 window.addEventListener('pointerdown',e=>{
  if(!menu.hidden&&!menu.contains(e.target)&&!opener.contains(e.target))close()
 },true)
 menu.addEventListener('click',e=>{
  const b=e.target.closest('button')
  if(b&&!b.dataset.quality)close()
 })
 full.hidden=!document.fullscreenEnabled
 full.onclick=async()=>{
  try{
   if(document.fullscreenElement)await document.exitFullscreen()
   else await document.documentElement.requestFullscreen()
  }catch{toast('当前窗口无法切换全屏')}
 }
 document.addEventListener('fullscreenchange',()=>{full.textContent=document.fullscreenElement?'退出全屏':'全屏游玩'})
 return {sample,close,toggle,capture,consumeResize(){const resized=dirty;dirty=false;return resized},get open(){return !menu.hidden}}
}
