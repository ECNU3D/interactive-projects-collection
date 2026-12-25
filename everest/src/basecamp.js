import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {bytes,counted} from './files.js'
import kit from '../assets/camp.glb'
import light from '../assets/camp-far.glb'
import tentC from '../assets/camp-tent-color.webp'
import tentN from '../assets/camp-tent-normal.webp'
import tentR from '../assets/camp-tent-rough.webp'
import gearC from '../assets/camp-gear-color.webp'
import gearN from '../assets/camp-gear-normal.webp'
import gearR from '../assets/camp-gear-rough.webp'

// Equipment modelled and baked in blender/camp.py. Loose pieces are merged into
// one mesh per camp, tents are instanced.
const {PI}=Math
export async function campKit(){
 const tex=async(url,srgb)=>{const t=await counted(url,u=>new T.TextureLoader().loadAsync(u));t.flipY=false;t.anisotropy=8;t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;return t}
 const gltf=async u=>new GLTFLoader().parseAsync(await bytes(u),'')
 const [model,small,a,b,c,d,e,f]=await Promise.all([gltf(kit),gltf(light),tex(tentC,true),tex(tentN),tex(tentR),tex(gearC,true),tex(gearN),tex(gearR)])
 // `far` holds decimated copies (blender/camp-far.py): distant tents and everything small.
 const shapes={},far={}
 for(const [scene,into] of [[model.scene,shapes],[small.scene,far]]){scene.updateMatrixWorld(true)
 scene.traverse(o=>{if(!o.isMesh)return;const g=o.geometry;g.applyMatrix4(o.matrixWorld);for(const k of Object.keys(g.attributes))if(!['position','normal','uv'].includes(k))g.deleteAttribute(k);into[o.name]=g})}
 const mat=(map,normalMap,roughnessMap)=>new T.MeshStandardMaterial({map,normalMap,roughnessMap,side:T.DoubleSide,roughness:1,metalness:0})
 return {shapes,far,tent:mat(a,b,c),gear:mat(d,e,f)}
}
// lay(x,d) gives the ground point, level(x,d) the slope of the ground there.
// solid() receives what a walker cannot pass.
export function campGear(kit,rng,lay,level,full,solid=()=>{}){
 const parts=[],m=new T.Matrix4(),q=new T.Quaternion(),turn=new T.Quaternion(),tip=new T.Quaternion(),one=new T.Vector3(1,1,1),up=new T.Vector3(0,1,0),z=new T.Vector3(1,0,0)
 function add(name,x,d,y=0,ry=0,lie=0,scale=1){
  const p=lay(x,d);if(size[name])solid([p.x,p.z,size[name]]);if(name==='MessTent')solid({box:[p.x,p.z,ry,1.85,2.95]})
  q.setFromUnitVectors(up,level(x,d)).multiply(turn.setFromAxisAngle(up,ry)).multiply(tip.setFromAxisAngle(z,lie))
  const o=new T.Vector3(0,y,0).applyQuaternion(new T.Quaternion().setFromUnitVectors(up,level(x,d)))
  parts.push((kit.far[name]||kit.shapes[name]).clone().applyMatrix4(m.compose(p.add(o),q,one.setScalar(scale))))
 }
 const size={Barrel:.30,Case:.36,DuffelA:.30,DuffelB:.30,Jerrycan:.16,Solar:.45}
 const bags=['DuffelA','DuffelB']
 if(full){
  for(const [x,d,t] of [[2.6,3.6],[3.05,4.15],[2.5,4.45],[-2.7,5.2],[-3.15,4.75],[2.9,9.6],[-2.4,10.4,1],[3.4,9.1],[2.75,9.0]])add('Barrel',x,d,t?.28:-.01,rng(0,6),t?PI/2:0)
  for(const [x,d,r,y] of [[-2.35,3.7,.3],[-2.42,3.74,.42,.38],[-2.95,3.3,-.5],[2.5,7.3,.2],[2.98,7.0,1.2],[2.56,7.27,.1,.38]])add('Case',x,d,y||0,r)
  for(let i=0;i<9;i++)add(bags[i%2],(i%2?1:-1)*rng(2.0,3.4),rng(1.6,13),-.01,rng(0,6))
  for(let i=0;i<12;i++)add('Oxygen',-2.15+.02*(i%2),6.2+.118*(i%6)+.059*Math.floor(i/6),.095*Math.floor(i/6),PI/2+.03+(i%5?0:PI))
  for(let i=0;i<4;i++)add(i%2?'CoilA':'CoilB',(i%2?1:-1)*rng(1.7,2.6),rng(2,11),0,rng(0,6))
  for(let i=0;i<5;i++)add('Jerrycan',2.0+.27*(i%3),11+.42*Math.floor(i/3),0,rng(-.25,.25))
  add('Solar',2.7,1.9,0,-2.4);
 }else{
  for(let i=0;i<5;i++)add('Oxygen',1.75,2.7+.125*i,0,PI/2+.05)
  add('DuffelA',-1.75,3.1,-.02,.4);add('DuffelB',-1.95,3.8,-.02,1.1);add('CoilA',1.7,2.0,0,.6);add('Jerrycan',-1.6,2.3,0,.5)
 }
 const out=mergeGeometries(parts);parts.splice(0).forEach(g=>g.dispose());if(!full)return [out]
 add('MessTent',-6.3,17.4,-.05,.93);add('MessTent',8.8,25.0,-.05,-.93)
 return [out,mergeGeometries(parts)]
}
