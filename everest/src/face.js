import * as T from 'three'
// Modelled heads from blender/heads.py. Every vertex says how far it follows the
// jaw, the upper lid and the lower lid; two morph targets are derived from that.
const {cos,sin,PI}=Math
export const JAW=0,BLINK=1
export function movement(g,pos,x,{eye,lid,hinge}){
 const n=pos.length/3,jaw=new Float32Array(n*3),blink=new Float32Array(n*3),span=(lid[0]-lid[1])*PI/180
 const turn=(out,i,y0,z0,a)=>{const y=pos[i*3+1]-y0,z=pos[i*3+2]-z0;out[i*3+1]+=y*cos(a)-z*sin(a)-y;out[i*3+2]+=y*sin(a)+z*cos(a)-z}
 for(let i=0;i<n;i++){
  if(x[i*4])turn(jaw,i,hinge[0],hinge[1],x[i*4]/255*.16)
  if(x[i*4+1])turn(blink,i,eye[1],eye[2],x[i*4+1]/255*span*1.02)
  if(x[i*4+2])turn(blink,i,eye[1],eye[2],-x[i*4+2]/255*span*.10)
 }
 g.morphAttributes.position=[new T.BufferAttribute(jaw,3),new T.BufferAttribute(blink,3)];g.morphTargetsRelative=true
}
// Skin, eyes, hair. Locks of hair are lit by the skull they grow on, not by the
// side of the card that happens to face the camera.
export function faceMaterials(map){
 const skin=new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:.22,roughness:.66}),eyes=new T.MeshStandardMaterial({map,roughness:.16,envMapIntensity:.7}),hair=new T.MeshStandardMaterial({map,roughness:.72,alphaTest:.4,side:T.DoubleSide})
 hair.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')}
 // Light travels a little way through skin: the edge of a shadow turns red.
 skin.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <lights_physical_pars_fragment>',T.ShaderChunk.lights_physical_pars_fragment.replace('float dotNL = saturate( dot( geometryNormal, directLight.direction ) );','float rawNL=dot(geometryNormal,directLight.direction);vec3 dotNL=saturate((rawNL+vec3(.12,.03,.01))/(1.+vec3(.12,.03,.01)));'))}
 return [skin,eyes,hair]
}
