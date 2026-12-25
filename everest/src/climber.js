import cycles from '../assets/stride.json' with {type:'json'}
import * as T from 'three'
import {clone} from 'three/addons/utils/SkeletonUtils.js'

const {sin,cos,atan2,acos,hypot,PI}=Math
const angle=v=>acos(T.MathUtils.clamp(v,-1,1))
const thigh=hypot(.37,.045),shin=hypot(.38,.045)
export function capture(u,grade){
 const k=((u%1+1)%1)*48,i=Math.floor(k),w=k-i
 const steep=T.MathUtils.smoothstep(grade,.06,.72)
 const sample=(c,j)=>T.MathUtils.lerp(c[i][j],c[(i+1)%48][j],w)
 return cycles[0][0].map((_,j)=>T.MathUtils.lerp(sample(cycles[0],j),sample(cycles[1],j),steep))
}
export function legIK(drop,reach){
 const r=Math.max(.05,hypot(drop,reach))
 const theta=atan2(reach,drop)
 const hip=theta+angle((thigh**2+r*r-shin**2)/(2*thigh*r))
 const knee=theta-angle((shin**2+r*r-thigh**2)/(2*shin*r))
 return [atan2(.045,.37)-hip,-atan2(.045,.38)-knee]
}

// Rigid component weights come from the GLB. Apply parent-space deltas in
// character axes, keeping the original Blender rest rotations and bone rolls.
export function climber(source,material){
 const root=clone(source)
 root.updateMatrixWorld(true)
 const body=root.getObjectByName('Partner')
 body.material=material;body.castShadow=body.receiveShadow=true
 body.frustumCulled=false
 const bones={},rest={},base={},inverse={}
 for(const b of body.skeleton.bones){
 const n=b.name
 bones[n]=b;rest[n]=b.quaternion.clone()
 base[n]=b.parent.getWorldQuaternion(new T.Quaternion())
 inverse[n]=base[n].clone().invert()
 }
 const e=new T.Euler(),q=new T.Quaternion()
 function set(n,x,y=0,z=0){
 q.setFromEuler(e.set(x,y,z))
 bones[n].quaternion.copy(inverse[n]).multiply(q).multiply(base[n]).multiply(rest[n])
 }
 root.userData.pose=(u,x,curve,ground,steep,wind,time,facing=1,walking=1)=>{
 const yaw=facing>0?Math.PI-Math.atan((curve(u+.3)-curve(u-.3))/.6):0
 const grade=Math.atan(steep)*facing
 const period=.96-.29*Math.abs(grade)
 const phase=u/period*2*PI
 const data=capture(u/period,grade)
 const center=ground(x,u)
 root.position.set(curve(u)+x,center,-u)
 root.rotation.y=yaw
 const lean=.22+grade*.38+wind*.14+.016*sin(time*2.5)
 const drop=.061+Math.abs(grade)*.163+.009*cos(2*phase)-data[0]*.6*walking
 bones.Hips.position.set((.023*sin(phase)+data[1]*.4)*walking,.91-drop,0)
 set('Torso',lean,.052*sin(phase)-data[2]*1.7,.027*sin(phase)+data[1]*.44+.11*wind)
 set('Head',-.55*lean+.034*sin(phase*2),.14*sin(time*.62))
 for(const a of [-1,1]){
 const side=a<0?'L':'R'
 const t=((u/period+(a<0?.5:0))%1+1)%1
 const f=t<.5?.25-t:-.25+.5*T.MathUtils.smoothstep(2*t-1,0,1)
 const channel=a<0?1:0
 const reach=(f*period*.67+data[5+channel]*.21)*walking+.058*a*(1-walking)
 const clearance=t>.5?sin((2*t-1)*PI)*(.043+.105*Math.abs(grade)+data[7+channel]*.48)*walking:0
 const dz=reach*cos(yaw)-a*.108*sin(yaw)
 const dx=reach*sin(yaw)+a*.108*cos(yaw)
 const floor=ground(curve(u)+x+dx-curve(u-dz),u-dz)
 const [upper,lower]=legIK(.75-drop+center-floor-clearance,reach)
 set('Thigh'+side,upper)
 set('Shin'+side,lower-upper)
 set('Boot'+side,-grade*.84-lower+.16*clearance)
 const swing=(.12*a*cos(phase)-data[3+channel]*3.6)*walking
 set('Upper'+side,swing-lean-.16,0,.064*a)
 set('Fore'+side,-.27-.13*sin(time*2)-.29*grade)
 set('Grip'+side,.34-swing*.56+.23*grade)
 }
 }
 return root
}
