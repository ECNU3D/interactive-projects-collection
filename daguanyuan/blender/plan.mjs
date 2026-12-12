/* Export dimensions, placements and gameplay coordinates, without triangulating the old scene. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createCanvas } from '@napi-rs/canvas';
import * as THREE from 'three';
import { GeoBuilder } from '../js/geo.js';
import { frame, mulberry } from '../js/parts.js';
import * as layout from '../js/layout.js';
import { buildCompound } from '../js/compound.js';
import { buildBridges, buildStreet, buildAlleys } from '../js/world.js';
import { RONG_DEFS } from '../js/data/rong.js';
import { NING_DEFS } from '../js/data/ning.js';
import { YUAN_DEFS } from '../js/data/yuan.js';
import { INTERIORS } from '../js/interior.js';
import { FIGURES, GROUPS, Crowd } from '../js/people.js';
import { TOUR_PATH } from '../js/data/tour.js';
import { plaqueTexture, coupletTexture } from '../js/plaques.js';
import { getTexture } from '../js/textures.js';

globalThis.document = { createElement: () => createCanvas(256, 256) };
const root = fileURLToPath(new URL('../', import.meta.url));
const dir = path.join(root, 'build/garden');
const textureDir = path.join(root, 'assets/garden/textures');
fs.mkdirSync(dir, {recursive:true});
fs.mkdirSync(textureDir, {recursive:true});
const zones = {};
function zone(id) {
  return zones[id] ??= { parts: [], roofs: [], details: [], specimens: [] };
}
GeoBuilder.prototype.detail = function(k,o) { zone(this.name).details.push([k,o]); };
GeoBuilder.prototype.recordPath = function(points,w,ch,color) {
  for(let i=1;i<points.length;i++) {
    const [x,z]=points[i-1],dx=points[i][0]-x,dz=points[i][1]-z;
    const length=Math.hypot(dx,dz);
    if(length<.1) continue;
    const n=Math.ceil(length/.85),sideX=-dz/length*w/2,sideZ=dx/length*w/2;
    for(let j=0;j<n;j++) {
      const a=j/n,b=(j+1)/n,m=(a+b)/2,cx=x+m*dx,cz=z+m*dz;
      if(layout.waterDepth(cx,cz)>0 || (layout.walkHeight(cx,cz)??0)>layout.groundHeight(cx,cz)+.16) continue;
      const corners=[[a,-1],[a,1],[b,1],[b,-1]].map(([t,s])=>{
        const px=x+t*dx+s*sideX,pz=z+t*dz+s*sideZ;
        return [px,layout.groundHeight(px,pz)+.075,pz];
      });
      this.quad(...corners,color,{ch});
    }
  }
};
GeoBuilder.prototype.recordRoof = function(o) { zone(this.name).roofs.push(o); };
GeoBuilder.prototype.specimen = function(kind,x,y,z,scale,seed,rot) {
  const random = mulberry(seed);
  const variant = Math.floor(random()*2);
  zone(this.name).specimens.push([kind,variant,x,y,z,scale*(.94+random()*.12),rot ?? random()*Math.PI*2]);
};
GeoBuilder.prototype.bake = function(g,color,o={}) {
  const {x=0,y=0,z=0,sx=1,sy=1,sz=1,rx=0,ry=0,rz=0,order='XYZ',ch='flat'} = o;
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz,order));
  const {width=1,height=1,depth=1,radius=0.5,radiusTop=0,radiusBottom=0.5,tube=.03} = g.parameters;
  const kind = g.type.replace('Geometry','');
  const dims = kind==='Box' || kind==='Plane' ? [sx*width, sy*height, sz*depth] :
    kind==='Cylinder' || kind==='Cone' ? [sx,sy*height,sz,radiusTop,kind==='Cone'?radius:radiusBottom] :
    kind==='Torus' ? [radius,tube,1] : [sx*radius,sy*radius,sz*radius];
  zone(this.name).parts.push([kind,ch,color,[x,y,z],q.toArray(),dims,o.uvScale,o.uvOffset,o.uvMode]);
  return this;
};
GeoBuilder.prototype.quad = function(a,b,c,d,color,o={}) {
  zone(this.name).parts.push(['Quad',o.ch ?? 'flat',color,[a,b,c,d],o.uv ?? null]);
  return this;
};
GeoBuilder.prototype.emit = function() {};
const scene = {add() {}};
buildBridges(scene); buildStreet(scene); buildAlleys(scene);
const defs=[...RONG_DEFS,...NING_DEFS,...YUAN_DEFS];
for(const def of defs) buildCompound(scene,def);
for(const it of INTERIORS) {
  const F=frame(it.x,it.z,it.rot);
  F.y=layout.groundHeight(it.x,it.z)+it.y;
  it.build(new GeoBuilder(it.id),F);
}
for(const [name,tex] of Object.entries({plaque:plaqueTexture(),couplet:coupletTexture(),
  ...Object.fromEntries(['hexi','xuanzi','sushi','ice','zhiling','tortoise','lattice','silk','paper'].map(k=>[k,getTexture(k)]))})) {
  fs.writeFileSync(path.join(textureDir,name+'.png'),tex.image.toBuffer('image/png'));
}
const random=mulberry(461913);
const clearYards=YUAN_DEFS.filter(d=> !d.id.includes('scatter') && !['yuan-wall','yuan-perimeter'].includes(d.id) && d.x1-d.x0<220);
function onTrail(x,z,r) {
  return TOUR_PATH.some(([a,b],i)=>{
    if(!i) return false;
    const [c,d]=TOUR_PATH[i-1], dx=c-a,dz=d-b;
    const t=Math.min(1,Math.max(0,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)));
    return Math.hypot(x-a-dx*t,z-b-dz*t)<r;
  });
}
for(let i=0;i<2300;i++) {
  const x=random()*356-178,z=-220-random()*624;
  if(clearYards.some(d=>x>d.x0-3 && x<d.x1+3 && z>d.z0-3 && z<d.z1+3)) continue;
  if(layout.waterDepth(x,z)>0 || onTrail(x,z,3) || layout.colliders.some(b=>x>b.x0-2 && x<b.x1+2 && z>b.z0-2 && z<b.z1+2)) continue;
  const gb=new GeoBuilder('grove-'+Math.floor((x+185)/90)+'-'+Math.floor((-z-210)/80));
  const y=layout.groundHeight(x,z), choice=random();
  const kind=choice<.075?'woodland':choice<.125?'huai':choice<.17?'song':choice<.26?'liu':choice<.32?'tao':choice<.5?'shrub':'meadow';
  gb.specimen(kind,x,y,z,.7+random()*.53,i+3181);
}
// A mixed belt beyond the outer wall gives the garden a wooded horizon in the flying view.
const grove=new GeoBuilder('woodland-perimeter');
for(let i=0;i<850;i++) {
  const side=i%3, depth=random()*65;
  const x=side===2 ? -265+random()*530 : (side ? 1:-1)*(192+depth);
  const z=side===2 ? -864-depth*.71 : -210-random()*650;
  grove.specimen('woodland',x,layout.groundHeight(x,z)-.05,z,.81+random()*.86,85189+i);
}
// Link the planting beds to their tree roots, keeping paving, water and thresholds clear.
for(const [name,data] of Object.entries(zones)) {
  const beds=new GeoBuilder(name);
  for(const [kind,,x,y,z,s] of [...data.specimens]) {
    if(kind==='lotus') continue;
    if(kind==='zhu' && random()>.16) continue;
    if(!['taihu','zhu','song','liu','hai','tao','mei','gui','shrub','huai','jiao'].includes(kind)) continue;
    for(let i=0;i<(kind==='taihu'?7:3);i++) {
      const a=random()*Math.PI*2,rr=(.4+random()*1.65)*Math.min(s,1.4);
      const px=x+Math.cos(a)*rr,pz=z+Math.sin(a)*rr;
      if(layout.waterDepth(px,pz)>0 || onTrail(px,pz,1.1) ||
        layout.platforms.some(b=>px>b.x0-.2 && px<b.x1+.2 && pz>b.z0-.2 && pz<b.z1+.2)) continue;
      const def=defs.find(d=>d.id===name);
      if(def?.pave?.some(([cx,cz,w,d])=>Math.abs(px-cx)<w/2 && Math.abs(pz-cz)<d/2)) continue;
      beds.specimen(i===0 && kind!=='mei'?'fern':'grasses',px,layout.groundHeight(px,pz)+.015,pz,.68+random()*.67,Math.floor(random()*1e6));
    }
  }
  for(const p of data.specimens) if(p[0]==='lotus' && layout.waterDepth(p[2],p[4])<.2) {
    let best=null,bd=Infinity;
    for(const {a:[ax,az],b:[bx,bz],w} of layout.STREAM) {
      const dx=bx-ax,dz=bz-az;
      const t=Math.max(0,Math.min(1,((p[2]-ax)*dx+(p[4]-az)*dz)/(dx*dx+dz*dz)));
      const cx=ax+dx*t,cz=az+dz*t,dist=Math.hypot(p[2]-cx,p[4]-cz);
      if(dist<bd) {bd=dist;best=[cx,cz,w,dx,dz];}
    }
    const [cx,cz,w,dx,dz]=best, offset=(random()-.5)*w*.58/Math.hypot(dx,dz);
    p[2]=cx-dz*offset+(random()-.5)*1.5;p[4]=cz+dx*offset+(random()-.5)*1.5;
  }
}
const banks=new GeoBuilder('stream-planting');
for(const {a:[ax,az],b:[bx,bz],w} of layout.STREAM) {
  const dx=bx-ax,dz=bz-az,len=Math.hypot(dx,dz);
  for(let j=0;j<len;j+=1.2+random()*2.3) for(const side of [-1,1]) {
    const t=j/len,off=side*(w/2+.40+random()*1.4);
    const x=ax+t*dx-dz/len*off,z=az+t*dz+dx/len*off;
    if(layout.waterDepth(x,z)>0 || layout.platforms.some(p=>x>=p.x0&&x<=p.x1&&z>=p.z0&&z<=p.z1) || onTrail(x,z,1)) continue;
    const height=layout.groundHeight(x,z);
    const bank=Math.min(1,(Math.abs(off)-w/2+2.6)/3.8);
    const y=-1.55+(height+1.52)*bank**1.18;
    banks.specimen(random()<.25?'fern':'grasses',x,y,z,1+random()*.85,(random()*1e6)|0);
  }
}
const {buildNav,navH,navSnap,navResolve}=await import('../js/nav.js');
buildNav();
const placeholder={geometry:new THREE.BufferGeometry(),material:new THREE.MeshBasicMaterial()};
const crowd=new Crowd(scene,Object.fromEntries(GROUPS.map(g=>[g.key,placeholder])));
const spawns=crowd.groups.flatMap(({agents},i)=>agents.map(a=>[GROUPS[i].key,a.x,navH(a.x,a.z),a.z,a.yaw,a.s]));
const figures=FIGURES.map(f=>{
  const [x,z]=navResolve(...(navSnap(f.x,f.z,6) ?? [f.x,f.z]),.55);
  return {...f,x,z,y:navH(x,z)};
});
const plan={zones,crowd:spawns, hills:layout.HILLS, streams:layout.STREAM, route:TOUR_PATH,
  figures, groups:GROUPS, colliders:layout.colliders, platforms:layout.platforms,
  regions:layout.REGIONS, interiors:INTERIORS.map(({id,name,x,z})=>({id,name,x,z})),
  yards:clearYards.map(({x0,x1,z0,z1})=>[x0,x1,z0,z1])};
fs.writeFileSync(path.join(dir,'plan.json'),JSON.stringify(plan,(_,v)=>typeof v==='number'? Math.round(v*1e6)/1e6:v));
console.log(Object.keys(zones).length+' construction zones');
