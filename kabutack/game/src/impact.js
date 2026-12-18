import * as T from 'three';
import {TAU,clamp,canvasMap,circle,mesh} from './art.js';

// Contact art sits on the plane facing the camera. The origin stays attached
// to the point of contact, so it separates from the target as they fly back.
function contactMap(kind){
  const armor=kind==='guard',heavy=kind==='heavy';
  return canvasMap(256,256,c=>{
    c.translate(128,128);
    c.lineJoin='round';
    const outer=armor?'#04bcff':heavy?'#ff5416':'#ffa21d';
    const inner=armor?'#8ffeff':'#ffeb44';
    const haze=c.createRadialGradient(0,0,3,0,0,117);
    haze.addColorStop(0,'white');haze.addColorStop(.37,outer+'96');haze.addColorStop(1,outer+'00');
    c.fillStyle=haze;c.fillRect(-128,-128,256,256);
    function polygon(points,color,border,l=0){
      c.beginPath();
      for(const [x,y] of points)c.lineTo(x,y);
      c.closePath();c.fillStyle=color;c.fill();
      if(l){c.lineWidth=l;c.strokeStyle=border;c.stroke()}
    }
    for(let j=0;j<13;j++){
      const a=TAU*j/13+.105*Math.cos(j*12),r=66+53*Math.sin(j*2.34)**2;
      c.save();c.rotate(a);
      const w=j%2?3.5:7.4;
      polygon([[armor?46:28,0],[56,w],[r,-4],[65,-w]],j%3?inner:'#ffffff',outer,2);
      c.restore();
    }
    if(armor){
      const hex=(r,t)=>Array.from({length:6},(_,i)=>[Math.sin(i*TAU/6+t)*r,Math.cos(i*TAU/6+t)*r]);
      polygon(hex(73,0),'#047cce94','#acffff',7);
      polygon(hex(60,0),'#18d7ff99','white',3);
      polygon([[-36,-24],[0,-41],[36,-24],[31,13],[0,41],[-31,13]],'#53edff','white',7);
      polygon([[0,-32],[26,-18],[22,9],[0,28]],'#1786c0');
    }else{
      const points=[];
      for(let j=0;j<18;j++){
        const a=TAU*j/18,r=j%2?27:54+37*Math.sin(7*j)**2;
        points.push([Math.cos(a)*r,Math.sin(a)*r]);
      }
      polygon(points,inner,outer,7);
      polygon(points.map(([x,y])=>[x*.72,y*.72]),'#fffde9');
      polygon([[-106,20],[-11,-9],[104,-21],[12,8]],'white');
    }
  });
}

export function contactEffects(scene){
  const art={hit:contactMap('hit'),heavy:contactMap('heavy'),guard:contactMap('guard')};
  const pool=Array.from({length:6},()=>{
    const flare=new T.Sprite(new T.SpriteMaterial({map:art.hit,transparent:true,depthTest:false,depthWrite:false}));
    flare.renderOrder=12;scene.add(flare);
    const ring=circle(scene,0xffffff,1,0,0,0,.09);
    ring.renderOrder=10;
    flare.visible=ring.visible=false;
    return {flare,ring,life:0};
  });
  let index=0;
  function play(kind,x,y,z,yaw){
    const effect=pool[index++%pool.length],{flare,ring}=effect;
    const armor=kind==='guard'||kind==='deflect',heavy=kind==='heavy'||kind==='ram'||kind==='smash';
    const size={deflect:.82,smash:1.37,knock:.85}[kind]??(heavy?2.38:armor?1.82:1.57);
    effect.size=size;
    effect.life=effect.duration=kind==='deflect'?.10:heavy?.25:.19;
    effect.first=true;
    flare.material.map=armor?art.guard:heavy?art.heavy:art.hit;
    flare.material.rotation=armor?0:Math.sin(yaw)*.55;
    flare.position.set(x,y,z);
    ring.position.set(x,y,z);
    ring.material.color.set(armor?0x7cf6ff:heavy?0xffb32d:0xffef9e);
  }
  function update(dt,camera){
    for(const e of pool){
      const {flare,ring}=e;
      if(!e.first)e.life=Math.max(0,e.life-dt);
      e.first=false;
      flare.visible=ring.visible=e.life>0;
      if(!flare.visible)continue;
      const k=1-e.life/e.duration;
      flare.material.opacity=clamp(1-k*1.43);
      flare.scale.setScalar(e.size*(.86+.56*Math.sin(k*2.8)));
      ring.quaternion.copy(camera.quaternion);
      ring.material.opacity=.93*(1-k)**2;
      ring.scale.setScalar(e.size*(.22+.67*(1-(1-k)**3)));
    }
  }
  return {play,update,clear(){for(const e of pool)e.life=0}};
}

// Keep short trails in world space so the two ribbons bend through a turn.
export function speedTrails(scene,color){
  const count=10,vertices=new Float32Array(count*2*3),colors=new Float32Array(count*2*4);
  const edges=[];
  for(let i=0;i<count;i++){
    for(let k=0;k<2;k++)colors.set([1,1,1,.82*(1-i/(count-1))**1.7],i*8+k*4);
    const v=i*2;
    if(i)edges.push(v-2,v-1,v,v-1,v+1,v);
  }
  const strips=[-1,1].map(side=>{
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.BufferAttribute(vertices.slice(),3));
    geo.setAttribute('color',new T.BufferAttribute(colors,4));geo.setIndex(edges);
    const o=mesh(scene,geo,new T.MeshBasicMaterial({side:T.DoubleSide,transparent:true,vertexColors:true,color,depthWrite:false,blending:T.AdditiveBlending}));
    o.frustumCulled=false;o.visible=false;
    return {side,o,pos:geo.attributes.position,history:[]};
  });
  return function update(p,t){
    for(const {side,o,pos,history} of strips){
      if(!p||(!p.super&&!p.dash)||p.speed<.6||p.hit>.1){history.length=0;o.visible=false;continue}
      const x=p.x+Math.cos(p.yaw)*side*(p.super?.46:.36);
      const z=p.z-Math.sin(p.yaw)*side*(p.super?.46:.36);
      const y=p.y+(p.super?1.23:.85);
      const last=history[0];
      if(last&&Math.hypot(x-last.x,z-last.z)>2.65)history.length=0;
      if(!history.length||t-last.t>=1/84)history.unshift({x,y,z,t});
      while(history.length>1&&t-history.at(-1).t>.147)history.pop();
      if(history.length>count)history.length=count;
      o.visible=history.length>1;
      if(!o.visible)continue;
      for(let i=0;i<count;i++){
        const h=history[Math.min(i,history.length-1)];
        const r=(p.dash?.102:.072)*(1-i/(count-1));
        pos.setXYZ(i*2,h.x,h.y+r,h.z);
        pos.setXYZ(i*2+1,h.x,h.y-r,h.z);
      }
      pos.needsUpdate=true;
    }
  };
}
