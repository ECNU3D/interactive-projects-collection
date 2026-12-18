import * as T from 'three';
import {createEquipment} from './equipment.js';
import {createActor} from '../actors.js';
import {cast,robotId} from './story.js';
const dim=(box,n)=>box[n+3]-box[n];

// Share the street's WebGL context and environment. Only the stage changes
// parents. No readback, snapshots, or textures of the animated characters.
export function createStage(renderer,world){
  const surface=renderer.domElement,home=document.createComment('street canvas');
  surface.before(home);
  const scene=new T.Scene(),cam=new T.OrthographicCamera(0,1,1,0,1,120000);
  cam.position.z=100000;
  scene.environment=world.environment;scene.environmentIntensity=.96;
  scene.add(new T.HemisphereLight(0xfffaff,0xc8ddff,1.49));
  for(const [x,y,z,power,color] of [[3,7,5,2.25,0xfff3df],[-4,3,-4,3.6,0x95dfff],[-4,1,5,.87,0xdbf6ff]]){
    const light=new T.DirectionalLight(color,power);light.position.set(x,y,z);scene.add(light);
  }
  const equipment=createEquipment(scene);
  const pool=new Map(),used=new Map(),visible=[];
  let width=0,height=0,stack=0,clock=0;
  function get(id,i=0){
    if(!pool.has(id))pool.set(id,[]);
    const list=pool.get(id);
    if(!list[i]){
      const slot=list[i]={actor:null};
      createActor(id).then(actor=>{
        slot.actor=actor;actor.root.visible=false;actor.mesh.castShadow=false;
        scene.add(actor.root);
      }).catch(e=>{
        console.error(e);
        const status=document.getElementById('rigIssue');
        status.textContent=cast[id]+' 加载失败，请重新打开游戏。';status.hidden=false;
      });
    }
    return list[i].actor;
  }
  function begin(host,dt){
    clock+=dt;stack=0;used.clear();equipment.hide();
    for(const actor of visible)actor.root.visible=false;
    visible.length=0;
    if(surface.parentNode!==host)host.append(surface);
    width=host.clientWidth;height=host.clientHeight;
    if(!width||!height)return false;
    const size=renderer.getSize(viewSize);
    if(size.x!==width||size.y!==height){
      const ratio=Math.min(2,Math.max(1.25,devicePixelRatio),Math.sqrt(2000000/(width*height)));
      renderer.setPixelRatio(ratio);renderer.setSize(width,height,false);
    }
    cam.right=width;cam.top=height;cam.updateProjectionMatrix();
    return true;
  }
  const viewSize=new T.Vector2();
  function put(id,x,bottom,h,w,yaw,dt,state,zoom=0){
    const i=used.get(id)||0;
    used.set(id,i+1);
    const actor=get(id,i);
    if(!actor)return;
    const {root,meta}=actor;
    const form=state.super?1:0,box=meta.bounds[form];
    const clip=meta.clipBounds;
    // A single floor line survives form changes. Preserve space for aerial
    // turns and side-mounted parts when the original clip is playing.
    const closeUp=surface.parentNode.id==='modelStage';
    const fit=(b,i)=>Math.min(h/dim(b,1),w/(closeUp?2*meta.radii[i]:
      Math.max(dim(b,0),dim(b,2)*Math.abs(Math.sin(yaw)))));
    const scale=T.MathUtils.lerp(fit(box,form),fit(clip,2),zoom);
    stack+=Math.max(w,h)*1.8;
    root.visible=true;root.scale.setScalar(scale);
    const onField=surface.parentNode.id==='seriesBoard';
    if(onField&&actor.fieldPose&&dt>0)yaw=T.MathUtils.damp(root.rotation.y,yaw,18,dt);
    actor.fieldPose=onField;
    root.rotation.set(.055,yaw,0);
    const offset=closeUp?0:(box[0]+box[3])*.5*scale*Math.cos(yaw);
    root.position.set(x-offset,height-bottom-box[1]*scale,stack);
    stack+=Math.max(w,h)*1.8;
    actor.update(dt,{time:clock+i*.5,...state});
    visible.push(actor);return actor;
  }
  function finish(){
    renderer.render(scene,cam);
    const ids=visible.map(a=>a.mesh.name).join(' ');
    if(surface.dataset.cast!==ids)surface.dataset.cast=ids;
  }
  function board(host,items,dt){
    if(!begin(host,dt))return;
    const factor=height/540;
    for(const {id,x,y,h,flip,state,zoom,prop} of items){
      const action=['run','skate','throw','kick','punch','swing'].includes(state.motion);
      const turn=(flip?-1:1)*(action?.68:.305)+.052*Math.sin(clock*2+x*.01);
      if(prop)state.tool=prop.kind;
      const actor=put(id,x*width/960,(y+h*.487)*factor,h*.96*factor,h*1.02*factor,turn,dt,state,zoom);
      if(actor&&prop)equipment.attach(actor,state,prop,factor);
    }
    finish();
  }
  function slots(host,dt,resolve){
    if(!host||!begin(host,dt))return;
    const area=host.getBoundingClientRect(),fx=width/area.width,fy=height/area.height;
    for(const [i,anchor] of host.querySelectorAll('[data-rig]').entries()){
      const rect=anchor.getBoundingClientRect(),key=anchor.dataset.rig,id=robotId(key);
      const {yaw,state,zoom=0}=resolve(id,i,key);
      const h=rect.height*fy;
      put(id,(rect.left-area.left+rect.width*.5)*fx,(rect.bottom-area.top)*fy-.035*h,
        h*.93,rect.width*fx*.96,yaw,dt,{super:key!==id,...state},zoom);
    }
    finish();
  }
  function leave(){
    home.after(surface);delete surface.dataset.cast;
  }
  return {board,slots,leave,meta:id=>get(id)?.meta,warm:key=>get(robotId(key))};
}
