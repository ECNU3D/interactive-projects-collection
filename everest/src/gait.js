import * as T from 'three'
const up=new T.Vector3(0,1,0)

function gaiter(parent,mat,thigh){
 const geo=new T.CylinderGeometry(thigh?.122:.106,thigh?.102:.087,1,24,34)
 const p=geo.attributes.position,colors=[]
 const c=new T.Color()
 for(let i=0;i<p.count;i++){
 const y=p.getY(i)+.5,x=p.getX(i),z=p.getZ(i),phi=Math.atan2(z,x)
 const fold=Math.sin(49*y+2.1*Math.sin(phi+.44))+Math.sin(89*y+.45*Math.sin(6*phi))+Math.sin(7*y+4*phi)
 const r=1+.031*fold+.028*Math.cos(7*y+phi)
 p.setXYZ(i,x*r,y-.5,z*r)
 c.set(thigh?0x343b46:y<.22?0x181e28:y>.84?0x17212e:y>.77?0xe68029:0x3a434d)
 c.multiplyScalar(.89+.088*fold)
 colors.push(c.r,c.g,c.b)
 }
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals()
 const m=new T.Mesh(geo,mat)
 parent.add(m);m.castShadow=m.receiveShadow=true
 return (a,b,visible)=>{
 m.visible=visible
 const axis=b.clone().sub(a)
 m.position.lerpVectors(a,b,.5)
 m.scale.y=axis.length()+.066
 m.quaternion.setFromUnitVectors(up,axis.normalize())
 }
}
export function trousers(scene,material,side){
 const lower=gaiter(scene,material,false),upper=gaiter(scene,material,true)
 return (boot,base,yaw,lift,visible)=>{
 const joint=(x,y,z)=>new T.Vector3(side*x,y,z).applyAxisAngle(up,yaw).add(base)
 const ankle=boot.clone().add(new T.Vector3(0,.063,0))
 const knee=joint(.142,.568+lift*.52,.075-lift)
 const hip=joint(.117,.927,.314)
 lower(ankle,knee,visible);upper(knee,hip,visible)
 }
}
