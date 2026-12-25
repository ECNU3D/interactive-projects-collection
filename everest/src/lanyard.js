import * as T from 'three'

const up=new T.Vector3(0,1,0)
const mesh=(root,g,m)=>{
 const object=new T.Mesh(g,m)
 root.add(object)
 object.castShadow=object.receiveShadow=true
 return object
}
// The safety sling: a carabiner that runs on the rope, and webbing back to the waist.
export function lanyard(scene,a){
 const root=new T.Group()
 scene.add(root);root.visible=false
 const alloy=new T.MeshStandardMaterial({color:0xbcc9d5,metalness:.32,roughness:.32})
 const dark=new T.MeshStandardMaterial({color:0x202834,roughness:.72})
 const strap=new T.MeshStandardMaterial({color:0x187d78,roughness:.84})
 strap.onBeforeCompile=q=>{
   q.fragmentShader='varying vec2 woven;\n'+q.fragmentShader.replace('#include <color_fragment>',`
     vec2 grid=woven*vec2(44.,82.);
     float ribs=sin(grid.y*6.28+2.*sin(grid.x*6.28));
     float border=smoothstep(.83,.92,abs(sin(woven.x*6.2832)));
     float dash=smoothstep(.28,.36,abs(fract(woven.y*23.)-.5));
     diffuseColor.rgb*=1.+ribs*.24*(1.-smoothstep(.19,.7,length(fwidth(grid))));
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.026,.038,.036),border);
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.56,.62,.52),.82*border*dash);
   `)
   q.vertexShader='varying vec2 woven;\n'+q.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\n woven=uv;')
 }
 const gate=new T.MeshStandardMaterial({color:0xffa633,roughness:.4})
 const clip=new T.Group();root.add(clip)
 const frame=mesh(clip,new T.TorusGeometry(.037,.0061,14,44,Math.PI*1.54),alloy)
 frame.geometry.rotateZ(Math.PI*.23)
 frame.scale.y=1.57
 for(let i=0;i<=4;i++){
   const eye=mesh(clip,new T.CylinderGeometry(.007,.007,.003,14),i%2?alloy:dark)
   eye.position.set(.028,.031-i*.003,0)
 }
 const lock=mesh(clip,new T.CylinderGeometry(.007,.007,.081,18),gate)
 lock.position.x=.028
 for(let i=-2;i<=2;i++){
 const ridge=mesh(clip,new T.CylinderGeometry(.0097,.0097,.002,14),dark)
 ridge.position.set(.028,.006*i,0)
 }
 const bands=Array.from({length:6},()=>mesh(root,new T.CylinderGeometry(.012,.012,1,14),strap))
 const ring=mesh(root,new T.TorusGeometry(.018,.005,8,18),strap)
 const axisX=new T.Vector3(),axisY=new T.Vector3(),end=new T.Vector3(),from=new T.Vector3(),to=new T.Vector3(),span=new T.Vector3(),basis=new T.Matrix4()
 // at: a point of the rope, along: direction of the rope there, waist: the other end.
 return (on,at,along,waist)=>{
 root.visible=!!on
 if(!on)return
 axisY.copy(up).addScaledVector(along,-along.y).normalize();axisX.crossVectors(axisY,along)
 clip.quaternion.setFromRotationMatrix(basis.makeBasis(axisX,axisY,along));clip.rotateZ(a*.12)
 // The rope lies in the upper bow of the ring.
 clip.position.copy(at).addScaledVector(axisY,-.041)
 end.copy(clip.position).addScaledVector(axisY,-.058);ring.position.copy(end);ring.quaternion.copy(clip.quaternion)
 const slack=Math.max(.04,.30-.22*end.distanceTo(waist));from.copy(end)
 bands.forEach((band,i)=>{
  const u=(i+1)/bands.length;to.lerpVectors(end,waist,u);to.y-=slack*4*u*(1-u)
  span.subVectors(to,from);band.position.lerpVectors(from,to,.5);band.scale.set(1,span.length()+.004,.3);band.quaternion.setFromUnitVectors(up,span.normalize());from.copy(to)
 })
 }
}
