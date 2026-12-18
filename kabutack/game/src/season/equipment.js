import * as T from 'three';

// All measurements here use the same 960 × 540 coordinates as the courts.
// The grip follows the sampled bones. The other end stays on the fishing
// line, the golf ball or the baseball strike plane as appropriate.
function equipment(kind){
  const holder=new T.Group();
  function piece(geometry,color,roughness=.38,metalness=.18){
    const mesh=new T.Mesh(geometry,new T.MeshStandardMaterial({color,roughness,metalness}));
    holder.add(mesh);
    return mesh;
  }
  function shaft(a,b,from,to,color,metal=.2){
    const shape=new T.CylinderGeometry(b,a,to-from,16);
    shape.translate(0,(to+from)/2,0);
    piece(shape,color,.35,metal);
  }
  if(kind==='basket'||kind==='shot'){
    const orange=kind==='basket',r=orange?24:21;
    piece(new T.SphereGeometry(r,36,24),orange?0xff670a:0x627891,orange?.56:.26,orange?.02:.72);
    if(orange){
      const seam=new T.TorusGeometry(r,.98,6,48);
      for(const [rx,ry] of [[0,1.57],[1.57,0],[0,.54],[0,-.54]]){
        piece(seam,0x201825).rotation.set(rx,ry,0);
      }
    }
  }else if(kind==='bat'){
    shaft(6,6,-.12,.24,0x203956);
    shaft(9,9,-.14,-.11,0xffbd36);
    shaft(6,12,.24,.65,0xffce7c);
    shaft(12,12,.65,.96,0xffe7be);
    shaft(12.3,12.3,.78,.84,0xe4412b);
    shaft(12,9,.96,1,0xffe7be);
  }else if(kind==='rod'){
    shaft(6,5,-.12,.26,0x392c43);
    shaft(5,2.4,.26,1,0x1f3959);
    for(const t of [.22,.57,.92])shaft(5.6-2.3*t,5.6-2.3*t,t,t+.035,0xffb233);
  }else{
    shaft(2.4,1.85,-.09,1,0x15273c);
    shaft(3,3,-.11,.18,0xff6b21);
    piece(new T.BoxGeometry(13,.12,7),0xe6f2ff,.27,.76).position.y=1;
  }
  return holder;
}

export function createEquipment(scene){
  const tools=new Map(),hand=new T.Vector3(),tip=new T.Vector3(),axis=new T.Vector3(0,1,0);
  function attach(actor,state,{kind,x,y,travel},unit){
    if(!tools.has(kind)){
      const model=equipment(kind);
      tools.set(kind,model);scene.add(model);
    }
    const model=tools.get(kind);
    model.visible=true;
    tip.set(x*unit,(540-y)*unit,actor.root.position.z);
    const held=state.transform==null;
    if(held)actor.grip(hand,state.super);
    if(kind==='basket'||kind==='shot'){
      if(!held&&travel<=0){model.visible=false;return}
      model.scale.setScalar(unit);
      tip.z+=unit*105;
      if(held&&travel<.16){
        hand.x+=unit*13;hand.y+=unit*9;hand.z+=unit*17;
        tip.lerp(hand,1-T.MathUtils.smoothstep(travel,0,.16));
      }
      model.position.copy(tip);model.rotation.set(.2,.35,-travel*10-.28);
    }else{
      if(!held){model.visible=false;return}
      model.position.copy(hand);
      tip.z=hand.z+unit*30;
      tip.sub(hand);
      model.scale.set(unit,tip.length(),unit);
      model.quaternion.setFromUnitVectors(axis,tip.normalize());
    }
  }
  return {attach,hide(){for(const obj of tools.values())obj.visible=false}};
}
