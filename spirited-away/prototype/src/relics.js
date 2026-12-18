import * as T from '../lib/three.module.js'
import {group,shadow,halo,clamp} from './art.js'
import {makeRelic} from './relicModels.js'
import {relics} from './archive.js'

// Each item has one mesh. Its geometry/material are shared with the viewer.
export function relicsInWorld(api,ledger,detail){
 const {feet,state,$,ground}=api,button=$('findRelic'),spots=new Map(),models=new Map()
 let nearest,enabled=false,viewer
 const model=id=>{
  if(!models.has(id))models.set(id,makeRelic(id))
  return models.get(id)
 }
 function makeSpot(r,world){
  const root=group(world.root,r.x,ground(r.z),r.z)
  shadow(root,0,0,0,.76,.57)
  const glow=halo(root,0,.46,0,1.06,'#ffda72',.45)
  const motes=Array.from({length:6},(_,i)=>halo(root,0,0,0,.14+i%3*.048,i%2?'#9bfff2':'#fff5a9',1))
  const item=model(r.id).clone()
  root.add(item)
  const spot={root,item,glow,motes}
  spots.set(r.id,spot)
  return spot
 }
 function available(r,s){
  if(r.condition==='dry')return !s.flood
  if(r.condition==='night')return s.day===2
  if(r.condition==='dusk')return s.day!==0
  return true
 }
 function tick(on){
  enabled=on
  const s=state(),t=s.elapsed
  let next=null
  for(const r of relics){
   let spot=spots.get(r.id)
   const d=!on||s.area!==r.area||ledger.found[r.id]||!available(r,s)?Infinity:Math.hypot(r.x-feet.x,r.z-feet.z)
   if(d>5.4){if(spot)spot.root.visible=false;continue}
   if(!spot)spot=makeSpot(r,s.world)
   const {root,item,glow,motes}=spot
   root.visible=true
   const f=clamp((5.4-d)/1.35)
   item.scale.setScalar(f*.81)
   item.position.y=.52+.16*clamp(2.35-d)+.038*Math.sin(t*2.5)
   glow.position.y=item.position.y
   item.rotation.y=.49*Math.sin(t*1.32)+.15
   glow.material.opacity=f*(.38+.12*Math.sin(t*3))
   for(const [i,m] of motes.entries()){
    const a=t*1.4+i*2.4,h=(t*.47+i/6)%1
    m.position.set(Math.sin(a)*.33,.31+h*.86,Math.cos(a)*.33)
    m.material.opacity=f*Math.sin(h*Math.PI)
   }
   if(d<=1.55)next=r
  }
  if(next!==nearest){
   nearest=next;button.hidden=!next
   if(next)button.innerHTML='<kbd>X</kbd>端详藏物'
  }
 }
 function inspect(){
  if(!enabled||api.popup.open||!nearest||ledger.found[nearest.id])return
  const r=nearest,s=state()
  if(s.area===r.area&&available(r,s)&&Math.hypot(r.x-feet.x,r.z-feet.z)<=1.55)detail(r,true)
 }
 button.onclick=inspect
 function show(id,host){
  if(!viewer)viewer=createViewer()
  viewer(model(id),host)
 }
 return {tick,inspect,show,setVisible(v){if(!v)for(const spot of spots.values())spot.root.visible=false}}
}

// A single small turntable, redrawn only while the player manipulates it.
function createViewer(){
 const renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true})
 renderer.setSize(600,600,false)
 const canvas=renderer.domElement
 canvas.tabIndex=0;canvas.setAttribute('aria-label','藏物模型，拖动或按方向键旋转，双击复位')
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-.34,.34,.34,-.34,.01,4)
 camera.position.z=1.7
 const key=new T.DirectionalLight(0xfff4d8,2.36)
 key.position.set(-.45,.83,1)
 scene.add(new T.HemisphereLight(0xfffafa,0xffdfc1,1.95),key)
 const pivot=group(scene)
 let drag
 const draw=()=>renderer.render(scene,camera)
 function reset(){pivot.rotation.set(.18,-.24,0,'YXZ');draw()}
 function turn(dx,dy){
  pivot.rotation.y+=dx;pivot.rotation.x=clamp(pivot.rotation.x+dy,-1.6,1.6);draw()
 }
 canvas.onpointerdown=e=>{drag=e;canvas.setPointerCapture(e.pointerId)}
 canvas.onpointermove=e=>{
  if(drag?.pointerId!==e.pointerId)return
  turn((e.clientX-drag.clientX)*.022,(e.clientY-drag.clientY)*.022);drag=e
 }
 canvas.onlostpointercapture=()=>{drag=null}
 canvas.ondblclick=reset
 canvas.onkeydown=e=>{
  const a={ArrowRight:[.35,0],ArrowLeft:[-.35,0],ArrowUp:[0,-.24],ArrowDown:[0,.24]}[e.code]
  if(a){e.preventDefault();turn(...a)}
 }
 return (model,host)=>{
  drag=null;pivot.clear();pivot.add(model.clone());host.append(canvas);reset()
 }
}
