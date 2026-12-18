import {mix,clamp,PI} from './art.js'

// One full cycle starts and ends on the same heel. Advance by the distance
// the player actually covered after collision resolution, including on slopes.
export function choreography(actor,ground){
 const root=actor.root,part=name=>root.getObjectByName(name)
 const hip=part('重心'),chest=part('上身'),head=part('头部'),tail=part('马尾')
 const legs=hip.children.filter(o=>o.name==='髋').map(thigh=>{
  const s=Math.sign(thigh.position.x)
  const arm=chest.children.find(o=>o.name==='肩'&&Math.sign(o.position.x)===s)
  return {s,arm,elbow:arm.getObjectByName('肘'),thigh,knee:thigh.getObjectByName('膝'),ankle:thigh.getObjectByName('踝')}
 })
 const damp=(a,b,k,dt)=>mix(a,b,1-Math.exp(-k*dt))
 let stride=0,gaze=0,nod=0,roll=0,run=0,face='neutral',strength=0
 function reset(){
  run=gaze=roll=nod=stride=strength=0;face='neutral'
  root.userData.setExpression?.(face)
 }
 function walk(t,dt,speed,meters,turn,subject,expression){
  actor.update(t,speed)
  const p=root.position,yaw=root.rotation.y
  const drive=clamp(speed*2.16),breath=Math.sin(t*2.08)
  run=damp(run,clamp((speed-.49)*2.08),17,dt)
  roll=damp(roll,clamp(turn/Math.max(.001,dt),-6,6)/6*drive,10,dt)
  let look=.105*Math.sin(t*.89)*(1-drive),tilt=-.034*breath*(1-drive)
  let mood=run>.61?'determined':'neutral',intent=.8
  if(subject){
   const dx=subject[0]-p.x,dz=subject[1]-p.z,d=Math.hypot(dx,dz)
   const angle=Math.atan2(dx,dz)-yaw,offset=Math.atan2(Math.sin(angle),Math.cos(angle))
   if(Math.abs(offset)<1.96){
    look=clamp(offset,-.62,.62)*(1-.47*run)
    tilt=-clamp(Math.atan2(subject[2]-1.21,d),-.18,.34)
    mood=subject[3];intent=clamp(1.25-d*.12,.51,1)
   }
  }
  gaze=damp(gaze,look,8,dt);nod=damp(nod,tilt,7,dt)
  if(mood!==face){
   strength=Math.max(0,strength-7*dt)
   if(strength<=.001)face=mood
  }else strength=damp(strength,intent,8,dt)
  root.userData.setExpression?.(expression||face,expression?1:strength)
  // Shorten stance during a sprint so that both feet leave the deck.
  const length=mix(1.057,1.967,run),contact=mix(.506,.286,run)
  stride=(stride+meters/length)%1
  const angle=2*PI*stride,swing=Math.cos(angle),beat=Math.sin(2*angle)
  const lift=(1-Math.cos(2*angle))*.5
  const y=mix(.629+.002*breath,mix(.560+.055*lift,.57+.098*(.5-.5*Math.sin(2*angle)),run),drive)
  hip.position.set(.015*drive*Math.sin(angle),y,0)
  hip.rotation.set(0,-.10*drive*swing,-.024*drive*Math.sin(angle))
  chest.rotation.set(.013+.014*breath+drive*(.05+.145*run),.189*drive*swing,-.124*roll+.041*drive*Math.sin(angle))
  head.rotation.set(nod-.023*drive-.091*run+.009*drive*beat,gaze-.089*drive*swing+.16*roll,.248*roll+.019*Math.sin(1.68*t)-drive*.022*Math.sin(angle))
  tail.rotation.set(.057+.047*breath+drive*(.29+.416*run+.188*Math.sin(2*angle-1.11)),.08*drive*swing-.41*roll,.042*breath+.237*drive*Math.sin(angle-.53)+.57*roll)
  for(const {s,arm,elbow,thigh,knee,ankle} of legs){
   const f=(stride+(s<0?.5:0))%1
   const recover=clamp((f-contact)/(1-contact))
   const raised=Math.sin(PI*recover),pass=Math.cos(PI*recover)
   const z=drive*length*contact*(f<contact?.5-f/contact:-.5*pass-.055*Math.sin(2*PI*recover))
   const up=drive*(.112+.156*run)*raised*raised*(1+.48*pass)
   const footZ=p.z+Math.cos(yaw)*z-Math.sin(yaw)*s*.063
   const slope=ground(footZ)-p.y
   const dy=y-.09-up-slope
   const bend=Math.acos(clamp((dy*dy+z*z-.263**2-.283**2)/(2*.263*.283),-1,1))
   thigh.rotation.x=-Math.atan2(z,dy)-Math.atan2(.283*Math.sin(bend),.263+.283*Math.cos(bend))
   knee.rotation.x=bend
   const tip=.46*raised*(.5+.5*pass)-.18*clamp((f-.87)/.13)-.14*clamp(1-f/.1)
   ankle.rotation.x=-thigh.rotation.x-bend+drive*tip-.5*(ground(footZ+.05)-ground(footZ-.05))*Math.cos(yaw)*10
   const counter=s*Math.cos(angle-.29)
   arm.rotation.set(.069+drive*(.314+.73*counter+.35*run*counter),0,s*(.241+.019*breath+drive*.11+run*.092*(1-counter))+.07*roll)
   elbow.rotation.set(-.235-drive*(.37+run*.674)+drive*.18*counter,0,-s*(.296+.14*drive))
  }
 }
 return {walk,reset}
}
