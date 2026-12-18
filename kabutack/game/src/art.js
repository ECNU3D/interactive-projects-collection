import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
export const PI=Math.PI, TAU=PI*2;
export const clamp=(x,l=0,h=1)=>Math.min(h,Math.max(l,x));
export const damp=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-dt*k));
export function random(seed=7054){
  return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
}
export function canvasMap(w,h,paint,repeat=1){
  const c=document.createElement('canvas');c.width=w;c.height=h;
  const ctx=c.getContext('2d');paint(ctx,w,h);
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
  map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(repeat,repeat);
  map.anisotropy=4;
  return map;
}
export function mesh(parent,geo,mat,x=0,y=0,z=0){
  const obj=new T.Mesh(geo,mat);obj.position.set(x,y,z);parent.add(obj);
  return obj;
}
export function group(parent,x=0,y=0,z=0,yaw=0){
  const obj=new T.Group();obj.position.set(x,y,z);obj.rotation.y=yaw;parent.add(obj);return obj;
}
const base=new T.BoxGeometry(1,1,1), lowBall=new T.IcosahedronGeometry(1,1);
const mats=new Map();
export function paint(color){
  if(color?.isMaterial)return color;
  if(!mats.has(color)) mats.set(color,new T.MeshLambertMaterial({color}));
  return mats.get(color);
}
export function box(p,c,w,h,d,x,y,z){
  const o=mesh(p,base,paint(c),x,y,z);o.scale.set(w,h,d);return o;
}
export function ball(p,c,x,y,z,w,h=w,d=w){
  const o=mesh(p,lowBall,paint(c),x,y,z);o.scale.set(w,h,d);return o;
}
export function rod(p,c,r,len,x,y,z,n=10,r2=r){
  return mesh(p,new T.CylinderGeometry(r,r2,len,n),paint(c),x,y,z);
}
const up=new T.Vector3(0,1,0);
export function link(p,c,rad,start,end,n=7){
  const a=new T.Vector3(...start),b=new T.Vector3(...end),mid=a.clone().lerp(b,.5);
  const o=rod(p,c,rad,a.distanceTo(b),...mid,n);
  o.quaternion.setFromUnitVectors(up,b.sub(a).normalize());return o;
}
export function panel(p,map,w,h,x,y,z,tilt=0,basic=false){
  const m=map.isMaterial?map:new (basic?T.MeshBasicMaterial:T.MeshLambertMaterial)({map,transparent:true,alphaTest:.28,side:T.DoubleSide});
  const o=mesh(p,new T.PlaneGeometry(w,h),m,x,y,z);o.rotation.x=tilt;return o;
}
export function words(ctx,str,x,y,size,ink,rim='',stroke=0){
  ctx.save();ctx.font='1000 '+size+'px "Microsoft YaHei","PingFang SC",sans-serif';
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round';
  if(stroke){ctx.strokeStyle=rim;ctx.lineWidth=stroke;ctx.strokeText(str,x,y)}
  ctx.fillStyle=ink;ctx.fillText(str,x,y);ctx.restore();
}
// Most scenery uses a single vertex-colour material per static batch.
export function batch(parent,shadow=true,receive=true){
  parent.updateWorldMatrix(true,true);
  const inv=parent.matrixWorld.clone().invert(),sets=new Map(),sources=new Set();
  const plain=new T.MeshLambertMaterial({vertexColors:true});
  parent.traverse(o=>{
    if(!o.isMesh || Array.isArray(o.material))return;
    const m=o.material,material=m.isMeshLambertMaterial&&!m.map&&!m.transparent&&!m.vertexColors?plain:m;
    const geo=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();
    geo.applyMatrix4(new T.Matrix4().multiplyMatrices(inv,o.matrixWorld));
    if(material===plain){
      const cols=new Float32Array(geo.attributes.position.count*3);
      for(let i=0;i<cols.length;i+=3)m.color.toArray(cols,i);
      geo.setAttribute('color',new T.BufferAttribute(cols,3));
    }
    if(!sets.has(material))sets.set(material,[]);
    sets.get(material).push(geo);sources.add(o.geometry);
  });
  parent.clear();
  for(const [m,pieces] of sets){
    const o=mesh(parent,mergeGeometries(pieces,false),m);
    o.castShadow=shadow&&!m.transparent;o.receiveShadow=receive;
    for(const g of pieces)g.dispose();
  }
  for(const g of sources)if(g!==base&&g!==lowBall)g.dispose();
  return parent;
}
export function starShape(r=1){
  const s=new T.Shape();
  for(let i=0;i<10;i++){
    const a=i*PI/5,R=i%2?r*.51:r;
    s[i?'lineTo':'moveTo'](-Math.sin(a)*R,Math.cos(a)*R);
  }
  s.closePath();return s;
}
export function star(p,r,x=0,y=0,z=0){
  const o=group(p,x,y,z);
  const geo=new T.ExtrudeGeometry(starShape(),{depth:.2,bevelSize:.082,bevelThickness:.083,bevelSegments:3});
  const m=new T.MeshStandardMaterial({color:0xffc319,emissive:0xff9f00,emissiveIntensity:.36,metalness:.32,roughness:.27});
  mesh(o,geo,m,0,0,-.1);
  // A faceted, reflective inset catches the light as the collectible spins.
  const pts=[],cols=[];
  const edges=starShape(.936).getPoints();
  for(let i=0;i<10;i++){
    const a=edges[i],b=edges[(i+1)%10];
    pts.push(0,0,.397,a.x,a.y,.19,b.x,b.y,.19);
    for(let j=0;j<3;j++)cols.push(...new T.Color(i%2?0xffec5e:0xffc015).toArray());
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setAttribute('color',new T.Float32BufferAttribute(cols,3));g.computeVertexNormals();
  const face=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
  mesh(o,g,face);mesh(o,g,face).rotation.y=PI;
  o.scale.setScalar(r);return o;
}
export function circle(p,c,r,x,y,z,width=.08,opacity=1){
  const m=new T.MeshBasicMaterial({color:c,transparent:true,opacity,depthWrite:false,side:T.DoubleSide});
  const o=mesh(p,new T.RingGeometry(Math.max(0,r-width),r,64),m,x,y,z);o.rotation.x=-PI/2;return o;
}
export function radial(stops){
  return canvasMap(128,128,c=>{
    const g=c.createRadialGradient(64,64,0,64,64,64);
    for(let i=0;i<stops.length;i++)g.addColorStop(i/(stops.length-1),stops[i]);
    c.fillStyle=g;c.fillRect(0,0,128,128);
  });
}
const shine=radial(['#fffdea','#fff49d99','#ffe04e3b','#ffd42a0e','#ffac0000']);
export function glow(p,x,y,z,r,color=0xffe150){
  const g=new T.Sprite(new T.SpriteMaterial({map:shine,color,blending:T.AdditiveBlending,depthWrite:false,opacity:.6}));
  g.position.set(x,y,z);g.scale.setScalar(r);p.add(g);return g;
}
export function makePad(p,x,y,z,r){
  const g=group(p,x,y,z);
  rod(g,0x253b56,r,.1,0,.05,0,32);
  rod(g,0xff9a27,r*.95,.1,0,.117,0,32);
  rod(g,0x28c2b4,r*.84,.055,0,.185,0,32);
  for(const k of [-.22,.18])for(const s of [-1,1]){
    const o=box(g,0xfffce7,.54*r,.018,.145*r,.218*r*s,.217,k*r);
    o.rotation.y=-s*.53;
  }
  return batch(g,false);
}
export function makeBox(p,x,z,w,d,h){
  const g=group(p,x,h/2,z);
  box(g,0xa3552b,w-.08,h-.08,d-.08,0,0,0);
  for(let k=0;k<4;k++){
    const a=group(g,0,0,0,k*PI/2),sx=k%2?d:w,sz=k%2?w:d;
    for(let i=0;i<5;i++)box(a,i%2?0xd78338:0xdf9649,sx/5-.018,h-.1,.06,(i-2)*sx/5,0,sz*.5-.04);
    for(const s of [-1,1]){
      box(a,0xffbc67,sx,.122,.09,0,s*(h*.5-.065),sz/2-.02);
      box(a,0xf5ae57,.128,h-.1,.084,s*(sx*.5-.07),0,sz/2-.02);
    }
    const o=box(a,0xf3aa59,Math.hypot(h-.24,sx-.24),.134,.065,0,0,sz/2+.004);
    o.rotation.z=Math.atan2(h-.24,sx-.24);
  }
  box(g,0xeb9d46,w-.1,.08,d-.1,0,h/2-.035,0);
  return batch(g);
}

