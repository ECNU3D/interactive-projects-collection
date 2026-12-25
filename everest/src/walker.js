import {MathUtils} from 'three'
// Someone who walks by themselves: a position on the ground, a heading, and the
// phase of the stride, which only advances with the distance really covered. A
// planted foot therefore stays on its spot.
const {clamp,smoothstep}=MathUtils,turn=(a,b)=>{let d=(b-a)%(2*Math.PI);if(d>Math.PI)d-=2*Math.PI;if(d<-Math.PI)d+=2*Math.PI;return d}
export {turn}
export function walker(figure,x,z,yaw=0){
 const w={figure,x,z,yaw,v:0,go:0,phase:Math.random(),k:.8,slow:0,look:0,
  // ground(x,z): height in world axes. want: speed asked for in m/s.
  move(dt,want,to,ground,o={}){
   w.yaw+=clamp(turn(w.yaw,to),-dt*(2.2+1.6*(1-w.go)),dt*(2.2+1.6*(1-w.go)))
   // High up people step, breathe, then step again.
   const pulse=o.high?1+.75*o.high*Math.sin(w.phase*4*Math.PI-.9):1
   w.v+=(want-w.v)*(1-Math.exp(-dt*3.2))
   const step=w.v*pulse*dt,active=w.v>.06
   w.go+=((active?1:0)-w.go)*(1-Math.exp(-dt*(active?6:4)))
   w.x+=step*Math.sin(w.yaw);w.z+=step*Math.cos(w.yaw)
   return w.draw(dt,step,ground,o)
  },
  draw(dt,step,ground,o={}){
   const s=Math.sin(w.yaw),c=Math.cos(w.yaw),y=ground(w.x,w.z),grade=Math.atan((ground(w.x+.5*s,w.z+.5*c)-ground(w.x-.5*s,w.z-.5*c)))
   w.slope=(w.slope??grade)+(grade-(w.slope??grade))*(1-Math.exp(-dt*4))
   const k=clamp(.40+.44*w.v,.42,1)*(1-.38*Math.abs(Math.sin(w.slope)))
   w.k+=(k-w.k)*(1-Math.exp(-dt*3));w.phase+=step/(figure.length*w.k)
   w.y=(w.y??y)+(y-(w.y??y))*(1-Math.exp(-dt*9))
   figure.position.set(w.x,w.y,w.z);figure.rotation.y=w.yaw
   w.look+=((o.look||0)-w.look)*(1-Math.exp(-dt*3.5));w.twist=(w.twist||0)+((o.twist||0)-(w.twist||0))*(1-Math.exp(-dt*3))
   figure.step({phase:w.phase,go:smoothstep(w.go,0,1),k:w.k,grade:w.slope,lean:(o.lean??.05)+Math.max(0,Math.sin(w.slope))*.42*w.go+(o.wind||0)*.12,wind:o.wind,time:o.time||0,look:w.look,nod:o.nod||0,twist:w.twist,pose:o.pose,hold:o.hold??1,talk:o.talk||0,hands:o.hands,
    floor:(lx,lz)=>ground(w.x+lx*c+lz*s,w.z-lx*s+lz*c)-w.y})
   return w
  }}
 return w
}
