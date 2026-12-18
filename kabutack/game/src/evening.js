import * as T from 'three';
import {PI,canvasMap,radial,group} from './art.js';

// The houses and the 12 shops share one 2048px sign/window atlas in shops.js.
// A quarter-size emission layer preserves its lettering, curtains and shelves.
// Keep the day material untouched and swap the shared instance only at dusk.
function shopLights(scene){
  const day=scene.getObjectByName('住宅 0')?.children[0]?.material;
  if(!day?.map?.image)return ()=>{};
  const buildings=[];
  scene.traverse(o=>{if(o.material===day)buildings.push(o)});
  const lit=day.clone();
  lit.emissiveMap=canvasMap(512,512,c=>{
    c.scale(.25,.25);
    c.fillStyle='black';c.fillRect(0,0,2048,2048);
    const layer=(top,h)=>c.drawImage(day.map.image,0,top,1536,h,0,top,1536,h);
    layer(0,864);
    layer(1120,896);
    c.globalCompositeOperation='multiply';
    c.fillStyle='#ffba71';c.fillRect(0,1120,1536,896);
    c.globalCompositeOperation='screen';
    for(let i=0;i<4;i++){
      const x=384*i;
      const light=c.createLinearGradient(0,1120,0,1568);
      light.addColorStop(0,'#ffae68bd');light.addColorStop(1,'#eb64222d');
      c.fillStyle=light;c.fillRect(x,1120,384,448);
      if(i===1||i===3){
        c.fillStyle='#ff9442b0';c.fillRect(x,1568,384,448);
      }
    }
  });
  lit.emissive.setHex(0xfff8ea);lit.emissiveIntensity=.69;
  return active=>{for(const building of buildings)building.material=active?lit:day};
}

// Strand lights and street lamps use two batches regardless of the number
// of bulbs. No point-light loops, shadow maps or postprocessing passes.
function streetLamps(root){
  const glows=[],pools=[];
  const glow=(x,y,z,w,h,color,push=0)=>glows.push({x,y,z,w,h,color,push});
  const pool=(x,y,z,w,h,color)=>pools.push({x,y,z,w,h,color,push:0});
  for(const s of [-1,1]){
    for(const z of [10.82,32.18]){
      const pos=z+(s>0?.55:0);
      glow(s*4.11,4.14,pos,3.03,2.86,0xbe711c,.29);
      glow(s*4.11,4.14,pos,1.05,.71,0xffcb67,.29);
      pool(s*3.66,.012,pos,6.72,7.86,0x77441d);
    }
    glow(s*4.22,5.79,18.92,2.35,2.35,0xff9832,.25);
    for(const z of [2.25,8.75,23,29,35,41]){
      pool(s*5.99,.129,z,4.78,8.3,0x692f0f);
      glow(s*6.83,2.11,z,4.64,2.11,0x441c09,.03);
    }
    const z=s<0?25.5:6.9;
    glow(s*5.04,1.56,z,2.35,2.03,0x30445c,.19);
    pool(s*4.98,.129,z,3.28,2.1,0x2d5669);
  }
  // Paper lanterns beneath the awnings, including the ice shop's single lamp.
  for(const [side,z,rise,width] of [[-1,41,2.2,6],[-1,8.75,2.2,6.5],[1,23,2.2,6],[1,8.75,2.33,6.5]]){
    for(const k of [-1,1]){
      if(side>0&&z===23&&k<0)continue;
      glow(side*6.415,rise,z+side*k*(width/2-.426),1.52,1.82,0xff6424,.237);
    }
  }
  pool(.2,.004,14,4.8,29,0x361206);
  pool(.8,.004,25,6.2,32,0x261007);
  glow(4.61,1.31,29.3,2.13,1.89,0x2b6df5,.1);
  pool(4.63,.129,29.48,3.53,3.4,0x3939b7);
  for(let j=-13;j<=13;j++){
    glow(j*.31,4.31+.73*Math.cos(j*PI/28),18.92,.62,.62,0xffbb5a,.12);
  }
  for(const [z,h] of [[25.2,6.76],[10,6.03],[34.9,5.6]]){
    for(let j=1;j<22;j+=2){
      glow(-6.38+12.76*j/22,h-Math.sin(j/22*PI)*1.19,z,.8,.8,0xffbd6f,.04);
    }
  }
  const plane=new T.PlaneGeometry(),dummy=new T.Object3D();
  function batch(list,map){
    const mat=new T.MeshBasicMaterial({map,transparent:true,fog:false,depthWrite:false,blending:T.AdditiveBlending});
    const lights=new T.InstancedMesh(plane,mat,list.length);
    lights.frustumCulled=false;
    const color=new T.Color();
    list.forEach((b,i)=>lights.setColorAt(i,color.setHex(b.color)));
    root.add(lights);
    return (q,forward)=>{
      list.forEach(({x,y,z,w,h,push},i)=>{
        dummy.position.set(x,y,z).addScaledVector(forward,push);
        dummy.scale.set(w,h,1);dummy.quaternion.copy(q);
        dummy.updateMatrix();lights.setMatrixAt(i,dummy.matrix);
      });
      lights.instanceMatrix.needsUpdate=true;
    };
  }
  const floor=batch(pools,radial(['#fff','#ffffffc5','#ffffff65','#ffffff21','#fff0']));
  const face=batch(glows,radial(['#fff','#ffffffa0','#ffffff49','#ffffff27','#ffffff12','#fff0']));
  const forward=new T.Vector3(),last=new T.Quaternion(0,0,0,0);
  floor(new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),-PI/2),forward);
  return camera=>{
    if(last.equals(camera.quaternion))return;
    last.copy(camera.quaternion);
    face(last,forward.set(0,0,1).applyQuaternion(last));
  };
}

export function eveningLights(scene){
  const root=group(scene);
  root.name='商店街暮灯';
  const shops=shopLights(scene),aim=streetLamps(root);
  return {
    set(active){root.visible=active;shops(active)},
    aim
  };
}
