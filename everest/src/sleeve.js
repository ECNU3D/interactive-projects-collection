import {Mesh,Quaternion,Vector3,Float32BufferAttribute,DynamicDrawUsage} from 'three'

const forward=new Vector3(0,0,1)
// Bend the upper fabric back toward the shoulder when the player looks down.
// The wrist and elbow are separate pivots. Use the same deformed geometry for
// lighting, the shadow pass and the screen, leaving cuff hardware rigid.
export function sleeveRig(hand,geometry,material,sign){
 const g=geometry.clone(),arm=new Mesh(g,material)
 hand.add(arm)
 arm.position.set(.066,-.054,.10)
 arm.frustumCulled=false
 const p=geometry.attributes.position,n=geometry.attributes.normal
 function dynamic(attr){
   const dst=new Float32BufferAttribute(new Float32Array(attr.count*3),3)
   for(let i=0;i<attr.count;i++)dst.copyAt(i,attr,i)
   return dst.setUsage(DynamicDrawUsage)
 }
 const pos=dynamic(p),nor=dynamic(n),rows=new Map()
 g.setAttribute('position',pos);g.setAttribute('normal',nor)
 const joint=.287
 for(let i=0;i<p.count;i++){
   const z=p.getZ(i)
   if(z<joint-.056)continue
   if(!rows.has(z))rows.set(z,[])
   rows.get(z).push(i)
 }
 const point=new Vector3(),axis=new Vector3(),temp=new Vector3(),spin=new Quaternion()
 const wristInverse=new Quaternion(),bend=new Quaternion()
 return (base,angle,world,phase,stride,eye)=>{
   arm.castShadow=arm.receiveShadow=world
   wristInverse.copy(hand.quaternion).invert()
   function local(x,y,z){
     point.set(sign*x,y,z)
     if(world)point.applyAxisAngle(new Vector3(0,1,0),angle).add(base)
     point.sub(hand.position).applyQuaternion(wristInverse)
     point.x*=sign
     return point.sub(arm.position)
   }
   const offset=world&&hand.userData.elbow
   const elbow=local(.348+(offset?offset[0]:.02*stride*Math.sin(phase*.5)),world?eye-.61+(offset?offset[1]:0):-.57,world?-.02+(offset?offset[2]:0):-.08)
   arm.quaternion.setFromUnitVectors(forward,elbow.normalize())
   const shoulder=local(.232,world?eye-.23:-.23,.102).applyQuaternion(spin.copy(arm.quaternion).invert())
   shoulder.z-=joint
   const stretch=shoulder.length()/(.47-joint)
   bend.setFromUnitVectors(forward,shoulder.normalize())
   for(const [z,indices] of rows){
     const w=Math.min(1,(z-joint+.056)/.112)
     spin.identity().slerp(bend,w*w*(3-2*w))
     axis.copy(forward).applyQuaternion(spin).multiplyScalar((z-joint)*(1+(stretch-1)*Math.max(0,2*w-1)))
     axis.z+=joint
     for(const i of indices){
       temp.set(p.getX(i),p.getY(i),0).applyQuaternion(spin).add(axis)
       pos.setXYZ(i,temp.x,temp.y,temp.z)
       temp.fromBufferAttribute(n,i).applyQuaternion(spin)
       nor.setXYZ(i,temp.x,temp.y,temp.z)
     }
   }
   pos.needsUpdate=nor.needsUpdate=true
 }
}
