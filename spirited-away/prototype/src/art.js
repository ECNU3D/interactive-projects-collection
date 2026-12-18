import * as T from '../lib/three.module.js'
import {mergeGeometries} from '../lib/BufferGeometryUtils.js'
export const PI=Math.PI, V=(...p)=>new T.Vector3(...p),clamp=(x,lo=0,hi=1)=>Math.min(hi,Math.max(lo,x)),mix=(a,b,t)=>a+(b-a)*t
export function rng(seed){return ()=>((seed=seed*16807%2147483647)/2147483647)}
export const group=(p,x=0,y=0,z=0)=>{let o=new T.Group();if(p)p.add(o);o.position.set(x,y,z);return o}
export function paint(w,h,fn){
 const ca=document.createElement('canvas');ca.width=w;ca.height=h
 fn(ca.getContext('2d'),w,h);
 const tex=new T.CanvasTexture(ca);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return tex
}
const mats=new Map()
export function mat(c){
 if(c.isMaterial)return c;
 if(!mats.has(c))mats.set(c,new T.MeshLambertMaterial(c.isTexture?{map:c}:{color:c}))
 return mats.get(c)
}
export function obj(parent,geo,c,x=0,y=0,z=0,casts=true){
 const m=new T.Mesh(geo,mat(c));m.position.set(x,y,z);m.castShadow=casts;m.receiveShadow=true;parent.add(m);return m
}
const cube=new T.BoxGeometry(),ball=new T.SphereGeometry(1,12,9),panel=new T.PlaneGeometry()
export function box(o,c,x,y,z,w,h,d){let m=obj(o,cube,c,x,y,z);m.scale.set(w,h,d);return m}
export function oval(o,c,x,y,z,w,h,d){let m=obj(o,ball,c,x,y,z);m.scale.set(w,h,d);return m}
export function cyl(o,c,x,y,z,r,h,b=r,n=16){return obj(o,new T.CylinderGeometry(r,b,h,n),c,x,y,z)}
export function plane(o,c,x,y,z,w,h){let m=obj(o,panel,c,x,y,z,false);m.scale.set(w,h,1);return m}
export function line(o,c,a,b,r,r2=r,n=8){
 const v=V(...b).sub(V(...a)),p=V(...a).addScaledVector(v,.5)
 const m=cyl(o,c,p.x,p.y,p.z,r2,v.length(),r,n)
 m.quaternion.setFromUnitVectors(V(0,1,0),v.normalize());return m
}
export function batch(g,shadow=true){
 g.updateWorldMatrix(true,true)
 const inv=g.matrixWorld.clone().invert(),parts=new Map()
 g.traverse(m=>{
  if(!m.isMesh)return;
  const geo=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone()
  geo.applyMatrix4(new T.Matrix4().multiplyMatrices(inv,m.matrixWorld))
  const key=m.material;if(!parts.has(key))parts.set(key,[]);parts.get(key).push(geo)
 })
 g.clear()
 for(const [c,list] of parts){
  const geo=mergeGeometries(list,false)
  if(!geo)throw Error('Geometry attributes do not match')
  const mesh=obj(g,geo,c,0,0,0,shadow);mesh.receiveShadow=true
  for(const s of list)s.dispose()
 }
 return g
}
export function patina(base,kind='wood',seed=21){
 const r=rng(seed)
 return paint(512,512,(c,w,h)=>{
  c.fillStyle=base;c.fillRect(0,0,w,h)
  const wood=kind==='wood'
  for(let i=0;i<(wood?2600:26000);i++){
   const x=r()*w,y=r()*h,s=(.13+r()**4)* (wood?70:13)
   c.fillStyle=r()>.49?'#ffefbc':'#2d1520'
   c.globalAlpha=r()*(wood?.14:.085)
   if(wood){
    c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+s*.3,y+r()*6-3,x+s,y);c.lineTo(x+s*.6,y+1+r()*2);c.fill()
   }else c.fillRect(x,y,s,s*r())
  }
  c.globalAlpha=1
 })
}
export const fadeTex=paint(128,128,c=>{
 let g=c.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'#fff');g.addColorStop(.25,'#fffb');g.addColorStop(.6,'#fff3');g.addColorStop(1,'#fff0');c.fillStyle=g;c.fillRect(0,0,128,128)
})
export function halo(p,x,y,z,size,col='#ffbb59',a=.52){
 let s=new T.Sprite(new T.SpriteMaterial({map:fadeTex,color:col,opacity:a,transparent:true,blending:T.AdditiveBlending,depthWrite:false}))
 s.position.set(x,y,z);s.scale.set(size,size,1);p.add(s);return s
}
const shade=new T.MeshBasicMaterial({map:fadeTex,color:'#281729',transparent:true,depthWrite:false,opacity:.55})
export function shadow(p,x,y,z,w,h){let m=plane(p,shade,x,y+.017,z,w,h);m.rotation.x=-PI/2;return m}
export function plaque(p,text,x,y,z,w,h,bg,fg,size=.75){
 const map=paint(512,192,(c,W,H)=>{
  c.fillStyle=bg;c.fillRect(0,0,W,H)
  c.lineWidth=4;c.strokeStyle=fg;c.strokeRect(8,8,W-16,H-16)
  c.textBaseline='middle';c.fillStyle=fg;c.textAlign='center';c.font='bold '+size*H+'px KaiTi, STKaiti, SimSun, serif';c.fillText(text,W/2,H*.54,W*.9)
 })
 return plane(p,map,x,y,z,w,h)
}
