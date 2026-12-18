import {clamp,PI} from './art.js'

// Camera yaw always means radians, never the sine of an unbounded angle.
// Both cameras live in the same train frame and keep separate zoom settings.
export function railCamera(){
 const views={}
 let current
 function enter(id,fresh=false){
  if(fresh){views.seat=null;views.side=null}
  current=id
  return views[id]||(views[id]=[0,0,id==='seat'?2.32:36])
 }
 function remember(yaw,pitch,radius){views[current]=[yaw,pitch,radius]}
 function drag(id,yaw,pitch,dx,dy){
  const inside=id==='seat',limit=inside?1.495:PI*.46
  return [clamp(yaw-dx,-limit,limit),clamp(pitch-dy,inside?-.587:-.683,inside?.66:.007)]
 }
 function render(cam,id,x,yaw,pitch,distance){
  if(id==='seat'){
   // Pan around a fixed eye point. A shorter lens-to-seat distance is
   // represented by optical zoom, so the eye never passes through a strap.
   cam.position.set(x-6.72,1.909,1.214)
   cam.fov=47.8*distance/2.32
   cam.rotation.set(-.191+pitch,yaw,0,'YXZ')
  }else{
   // Keep the original sea-level framing, then bring the train toward
   // centre as the view gets steeper or approaches either end.
   const elevation=clamp(.008-pitch,.001,.75)
   const flat=Math.cos(elevation)*distance
   cam.position.set(x+flat*Math.sin(yaw),1.308+distance*Math.sin(elevation),flat*Math.cos(yaw))
   const lift=.212*Math.exp(-elevation*2.86)*(1-.48*Math.sin(yaw)**2)
   cam.rotation.set(lift-elevation,yaw,0,'YXZ')
   cam.fov=49
  }
 }
 return {enter,remember,drag,render}
}
