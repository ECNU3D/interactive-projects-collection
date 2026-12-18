import {attachStudio} from './fan-gl.js'

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
const lerp=(a,b,k)=>a+(b-a)*k
const rad=Math.PI/180

// The card bodies turn in 3D, while the touch strips stay where the hand was dealt.
export class Fan{
 constructor(hand){
  this.hand=hand;this.root=document.querySelector('.hand')
  this.studio=attachStudio(this.root.querySelector('#fan3d'))
  this.canvas=this.root.querySelector('#fan3d')
  this.items=hand.cards.map((el,k)=>({el,k,lift:0,slide:0,tilt:0}))
  this.time=0;this.pointer=0
  this.resize()
 }
 resize(){
  const w=this.w=this.root.clientWidth,h=this.h=this.root.clientHeight
  const ratio=clamp(this.root.getBoundingClientRect()[this.hand.root.classList.contains('portrait')?'height':'width']/w*devicePixelRatio,1.2,2)
  this.canvas.width=Math.round(w*ratio);this.canvas.height=Math.round(h*ratio)
  this.pitch=this.hand.cards[0].offsetWidth
  this.invalid=true
 }
 get supported(){return this.studio&&this.canvas.dataset.mode==='webgl'}
 token(el,id){
  if(!this.supported)return
  const canvas=document.createElement('canvas')
  if(this.studio.token(id,canvas))el.querySelector('img').replaceWith(canvas)
 }
 focus(x){
  const k=this.hand.slot
  if(k<0||k>3)return
  this.pointer=clamp((x-this.hand.center(this.hand.cards[k]).x)/this.pitch,-.6,.6)
 }
 indexAt(p){
  const point=this.hand.center(this.root)
  const x=p.x-point.x
  if(Math.abs(x)>this.w/2||Math.abs(p.y-point.y)>this.h/2)return -1
  // At the outer tips the fan is wider than at the base.
  const pitch=this.pitch+clamp((point.y-p.y)*.18,-12,18)
  return clamp(Math.floor(x/pitch+2),0,3)
 }
 frame(now){
  const {w,h,pitch,items,hand}=this
  const still=hand.quiet,dt=Math.max(0,Math.min(90,now-this.time))
  this.time=now
  let repaint=this.invalid||this.supported&&this.studio.dirty
  const active=items.findIndex(o=>o.el.classList.contains('active'))
  const poses=[]
  const approach=(obj,key,target,ms)=>{
   const before=obj[key]
   if(target===before)return before
   repaint=true
   return obj[key]=still||Math.abs(target-before)<.003?target:lerp(before,target,1-Math.exp(-dt/ms))
  }
  const webgl=this.supported
  if(this.mode!==webgl){this.mode=webgl;repaint=true}
  for(const o of items){
   const {el,k}=o,id=+el.dataset.id,side=k-1.5
   if(!id)continue
   const dim=+el.classList.contains('dim'),held=k===active&&hand.moving
   if(o.id!==id){
    const first=!o.id
    o.until=now+(first?410+k*67:345);o.duration=first?410:345
    o.id=id;o.lift=0;o.slide=0;repaint=true
   }
   const focused=k===active&&!held
   if(focused||held||still)o.until=0
   const lift=approach(o,'lift',+focused,focused?51:72)
   const tilt=approach(o,'tilt',focused?this.pointer:0,60)
   const away=active<0||held||k===active?0:Math.sign(k-active)*(Math.abs(k-active)===1?19:4)
   const slide=approach(o,'slide',away,62)
   const flight=clamp((o.until-now)/o.duration,0,1)
   const flip=flight*flight*(3-2*flight)
   if(o.dim!==dim||o.held!==held||o.flight!==flight||o.focused!==focused)repaint=true
   Object.assign(o,{dim,held,flight,focused})
   const angle=side*16.2*(1-lift)+tilt*4+flip*21
   const roll=angle*rad
   const width=lerp(clamp(pitch*1.22,111,117),136,lift)
   const x=w*.5+side*pitch+slide+flip*(w*.42-side*pitch)
   const pitch3d=lerp(-.225,-.09,lift)
   const yaw=side*.15*(1-lift)-lift*.16+tilt*.40+flip*Math.PI
   const y=lerp(171+side*side*10,160,lift)+flip*128
   const pose={id,x,y,width,roll,yaw,pitch:pitch3d,light:-.61+tilt*1.22+lift*.36,dim,focus:lift}
   o.pose=pose
   if(!held)poses.push(pose)
   if(webgl){
    const index=this.studio.get(id)
    if(o.ready!==index.ready){o.ready=index.ready;repaint=true}
   }
  }
  if(!repaint)return
  this.invalid=false
  if(webgl){
   poses.sort((a,b)=>a.focus-b.focus)
   this.studio.paint(poses,w,h)
   this.studio.get(hand.b.queue[0])
  }
  for(const o of items){
   if(!o.pose)continue
   const {el,k,pose:{x,y,roll,width,yaw},held,lift,flight}=o
   const s=el.style
   const mid=w*.5+(k-1.5)*pitch
   const dx=x-mid,angle=roll/rad
   s.setProperty('--lift',lift.toFixed(3))
   s.setProperty('--angle',angle.toFixed(2)+'deg')
   s.setProperty('--arrival',clamp(1-flight*1.85,0,1))
   s.setProperty('--artW',width+'px')
   s.setProperty('--artH',width*2.19+'px')
   s.setProperty('--dx',dx+'px')
   s.setProperty('--dy',y+'px')
   s.setProperty('--yaw',yaw+'rad')
   // Badges stay upright outside the illustration, even on tilted edge cards.
   const crown=width*1.06
   s.setProperty('--crownX',dx+Math.sin(roll)*crown+'px')
   s.setProperty('--crownY',Math.max(27,y-Math.cos(roll)*crown)+'px')
   s.setProperty('--baseX',dx-Math.sin(roll)*(206-y)+'px')
   el.classList.toggle('printOnly',!webgl||!o.ready)
   el.classList.toggle('inFlight',held)
  }
 }
}
