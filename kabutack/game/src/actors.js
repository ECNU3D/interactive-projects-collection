// Single-draw, rigid-skinned game models. The source GLBs and their
// 301 samples live in the model review tool. See ../tools/pack-actors.cjs.
import * as T from 'three';
import {cast} from './season/story.js';
import {anatomy, armPoses, gesture, machinery} from './performance.js';

const sources = new Map();

function loadData(id) {
  if(!Object.hasOwn(cast,id)) throw Error('Unknown character '+id);
  if(!sources.has(id)) {
    const pending = new Promise((resolve,reject)=>{
      const embedded=globalThis.GaniranModels?.[id];
      if(embedded){
        delete globalThis.GaniranModels[id];
        return resolve(unpack(...embedded));
      }
      const script=document.createElement('script');
      script.src='assets/actors/'+id+'.js';
      script.onload=()=>{
        script.remove();
        const packed=globalThis.GaniranModels?.[id];
        if(!packed) return reject(Error('Missing character '+id));
        delete globalThis.GaniranModels[id];
        resolve(unpack(...packed));
      };
      script.onerror=()=>{script.remove();reject(Error('无法载入角色 '+id))};
      document.head.appendChild(script);
    });
    sources.set(id,pending);
    pending.catch(()=>sources.delete(id));
  }
  return sources.get(id);
}

async function unpack(meta,packed) {
  const raw=Uint8Array.fromBase64 ? Uint8Array.fromBase64(packed) : Uint8Array.from(atob(packed),c=>c.charCodeAt(0));
  const stream=new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'));
  const buf=await new Response(stream).arrayBuffer();
  const array=(name,type)=>new type(buf,...meta.attrs[name]);
  const p=Float32Array.from(array('positions',Int16Array),x=>x*.0001);
  const n=array('normals',Int8Array);
  const joint=array('bones',Uint8Array), surface=array('surfaces',Uint8Array);
  const geom = new T.BufferGeometry();
  geom.setAttribute('position',new T.BufferAttribute(p,3));
  geom.setAttribute('normal',new T.BufferAttribute(n,3,true));
  geom.setIndex(new T.BufferAttribute(array('indices',Uint16Array),1));

  // Every vertex belongs to exactly one bone and one finish. A nearest-
  // sampled strip holds all roughness, metal and emissive values in one draw.
  const palette=meta.materials, count=palette.length;
  const index=new Uint8Array(joint.length*4), weight=new Uint8Array(index.length);
  const uv=new Float32Array(joint.length*2), color=new Uint16Array(joint.length*3);
  const orm=new Uint8Array(count*4), emission=new Uint8Array(count*4);
  for(let i=0;i<count;i++){
    const m=palette[i];
    orm.set([255, Math.round(Math.max(.22,m[3])*255),Math.round(m[4]*211),255],i*4);
    emission.set([m[5]*255,m[6]*255,m[7]*255,255],i*4);
  }
  for(let i=0;i<joint.length;i++){
    const m=palette[surface[i]];
    index[i*4]=joint[i];weight[i*4]=255;
    uv[i*2]=(surface[i]+.5)/count;uv[i*2+1]=.5;
    for(let c=0;c<3;c++)color[i*3+c]=Math.round(65535*m[c]);
  }
  geom.setAttribute('skinIndex',new T.BufferAttribute(index,4));
  geom.setAttribute('skinWeight',new T.BufferAttribute(weight,4,true));
  geom.setAttribute('uv',new T.BufferAttribute(uv,2));
  geom.setAttribute('color',new T.BufferAttribute(color,3,true));
  const finish=new T.DataTexture(orm,count,1), glow=new T.DataTexture(emission,count,1);
  finish.needsUpdate=glow.needsUpdate=true;
  const material=new T.MeshStandardMaterial({
    vertexColors:true, roughness:1,metalness:1, roughnessMap:finish,metalnessMap:finish,
    emissive:0xffffff, emissiveMap:glow, side:T.DoubleSide, envMapIntensity:.84,
  });
  return {...meta,geom,material,poses:array('poses',Float32Array),bind:array('bind',Float32Array)};
}

const v=new T.Vector3(), q=new T.Quaternion(), sc=new T.Vector3();
const translation=new T.Vector3(), rotation=new T.Quaternion();
const mat=()=>new T.Matrix4();

function rig(data,root,id) {
  const {geom,material,poses,bind,joints,parents}=data;
  const bones=joints.map(name=>{
    const b=new T.Bone();
    b.name=name;b.matrixAutoUpdate=false;
    return b;
  });
  const inverses=joints.map((n,i)=>mat().fromArray(bind,i*16));
  const skeleton=new T.Skeleton(bones,inverses);
  const mesh=new T.SkinnedMesh(geom,material.clone());
  mesh.name=id;mesh.castShadow=true;mesh.receiveShadow=false;mesh.frustumCulled=false;
  mesh.bind(skeleton,mat());
  // Flatten the hierarchy at sample time. Bone matrices remain in avatar
  // space so different skeleton layouts can share the same stride solver.
  root.add(mesh,...bones);
  const stride=joints.length*8;
  function sample(output,frame){
    const f=Math.floor(frame), alpha=frame-f;
    let n=f*stride;
    for(let i=0;i<output.length;i++,n+=8){
      v.fromArray(poses,n);q.fromArray(poses,n+3);let k=poses[n+7];
      if(alpha>0) {
        v.lerp(translation.fromArray(poses,n+stride),alpha);
        q.slerp(rotation.fromArray(poses,n+stride+3),alpha);
        k+=(poses[n+stride+7]-k)*alpha;
      }
      const m=output[i].compose(v,q,sc.setScalar(k));
      if(parents[i]!==-1)m.premultiply(output[parents[i]]);
    }
  }
  function keyFrame(frame){
    const matrices=joints.map(mat);
    sample(matrices,frame);
    const pivots={};
    joints.forEach((name,i)=>pivots[name]=new T.Vector3().setFromMatrixPosition(matrices[i]));
    return {matrices,pivots};
  }
  const frames=[keyFrame(0),keyFrame(300)];
  const parts=bones.map(b=>b.matrix);
  const controls=frames.map(({matrices,pivots},i)=>{
    const jointsForForm=anatomy(id,i===1);
    if(!jointsForForm)return machinery(id,i===1,matrices,pivots,joints,parents,parts,sample);
    return locomotion(id,i===1,matrices,pivots,joints,parents,parts,jointsForForm);
  });
  let cycle=0,elapsed=0;
  function update(dt,state={}) {
    elapsed+=dt;
    const {motion,transform=null,time=elapsed}=state;
    if(transform!=null){
      sample(parts,T.MathUtils.clamp(transform,0,1)*300);
    }else{
      const fast=!!state.super, moving=motion==='run'||motion==='skate';
      const s=T.MathUtils.clamp(state.speed??(moving?1:0),0,1);
      if(!state.air) cycle=(cycle+dt*(fast?11.8 : 10.95)*(s*.8+.54)*(motion==='skate'?.42:1))%(Math.PI*2);
      controls[fast?1 : 0](cycle,s,state,time,dt,root.rotation.y);
    }
    for(const bone of bones)bone.matrixWorldNeedsUpdate=true;
  }
  update(0);
  // Locate the centre of a grip past the wrist, along the animated forearm.
  const sockets=frames.map(({pivots},i)=>{
    const layout=anatomy(id,i===1);
    if(!layout?.[5])return null;
    const [, , , ,fore,wrist]=layout;
    const arm=pivots[wrist+'.L'].x>0?'.L':'.R';
    return [parts[joints.indexOf(fore+arm)],parts[joints.indexOf(wrist+arm)]];
  });
  function grip(out,superMode){
    const [elbow,wrist]=sockets[+superMode];
    v.setFromMatrixPosition(elbow);
    out.setFromMatrixPosition(wrist);
    out.addScaledVector(v.sub(out).normalize(),-.057);
    root.updateMatrix();
    return out.applyMatrix4(root.matrix);
  }
  const {bounds,clipBounds,transforms,radii}=data;
  return {root,update,mesh,grip,meta:{bounds,clipBounds,transforms,radii},dispose(){
    root.removeFromParent();skeleton.dispose();mesh.material.dispose();
  }};
}

function locomotion(id,superMode,base,pivots,names,parents,dest,layout){
  const kabu=id==='B01', crab=id==='B04';
  const [thigh,shin,ankle,armRoot,fore,palm,skull]=layout;
  const chest=mat(), head=mat(), lower=mat(), tail=mat();
  const mapping={};
  const sides=[1,-1].map(s=>{
    // On B05 and B07 the torso is inverted. The former right leg can
    // become the left arm, so match sides by their actual rest pivots.
    const arm=s*pivots[armRoot+'.L'].x>0?'.L':'.R';
    const leg=s*pivots[thigh+'.L'].x>0?'.L':'.R';
    const hand=mat(), humerus=mat(), upper=mat(), calf=mat(), foot=mat();
    mapping[thigh+leg]=upper;mapping[shin+leg]=calf;
    if(ankle)mapping[ankle+leg]=foot;
    if(crab)mapping['Leg.Thigh'+leg]=upper;
    mapping[armRoot+arm]=humerus;mapping[fore+arm]=hand;
    const hip=pivots[thigh+leg], knee=pivots[(id==='DK'?'Thigh':shin)+leg];
    const shoulder=pivots[armRoot+arm], elbow=pivots[fore+arm];
    // Some bots have one rigid shin/boot assembly or a built-in claw.
    // Virtual end points give the solver a direction without adding bones.
    const sole=ankle?pivots[ankle+leg]:new T.Vector3(knee.x,0,0);
    const wrist=palm?pivots[palm+arm]:elbow.clone().add(new T.Vector3(s*.09,-.11,.21));
    return {s,hand,humerus,upper,calf,foot,
      hip,knee,sole,shoulder,elbow,wrist};
  });
  // Straighten the arm using its own joint axes. A claw, a gauntlet and
  // the folded arm on B08 have very different bends in the authored pose.
  for(const a of sides){
    const wrist=a.wrist;
    const upper=a.elbow.clone().sub(a.shoulder).normalize();
    const lower=wrist.clone().sub(a.elbow).normalize();
    function pose(ux,uy,uz,fx,fy,fz){
      const goal=new T.Vector3(ux*a.s,uy,uz).normalize();
      const shoulder=new T.Quaternion().setFromUnitVectors(upper,goal);
      const forearm=new T.Vector3(fx*a.s,fy,fz).normalize().applyQuaternion(shoulder.clone().invert());
      const elbow=new T.Quaternion().setFromUnitVectors(lower,forearm);
      return {shoulder,elbow};
    }
    a.poses=armPoses(pose,a,id);
    // Ordinary B01 and B08 stand with open hands. Curl the three finger
    // segments about their own knuckles before extending either arm.
    a.fingers=[];
    if(!superMode&&(kabu||id==='B08')){
      for(let finger=1;finger<=4;finger++){
        let parent=a.hand;
        for(let joint=1;joint<=3;joint++){
          const key=(kabu?'N.':'Arm.')+'Digit'+finger+'.'+joint+(a.s===1?'.L':'.R');
          const local=mat();
          mapping[key]=local;
          const bend=(kabu?[.63,.49,.24]:[.60,1.12,.86])[joint-1];
          a.fingers.push({local,parent,pivot:pivots[key],bend});
          parent=local;
        }
      }
    }
  }
  const hipHeight=sides[0].hip.y;
  const centre=new T.Vector3(0,hipHeight,0);
  if(skull) mapping[skull]=head;
  if(id==='DK') mapping.Crest=head;
  if(id==='TJ'&&superMode){
    // The canopy and fins move into opposite hands at the end of the clip.
    mapping.Canopy=sides[0].hand;
    mapping['Foil.L']=mapping['Foil.R']=sides[1].hand;
  }
  mapping['Tail00']=tail;
  const neck=pivots[skull], rootTail=pivots.Tail00;
  const idleOffset=(Number(id.slice(1))||id.charCodeAt(0))*.65;
  const wideGuard=!superMode&&['B04','B05','B06','B08'].includes(id);
  const corrections=[];
  for(let i=0;i<names.length;i++){
    corrections.push(mapping[names[i]]??(parents[i]<0?chest:corrections[parents[i]]));
  }
  // Keep the boot parallel to the floor while the knee folds. The contact
  // offset is measured at the ankle after both rotations and applied to the
  // whole figure. No visual offset is written to the gameplay position.
  const pivotTurn=(out,pivot,x,y=0,z=0)=>{
    out.makeRotationFromEuler(angles.set(x,y,z,'YXZ'));
    return out.setPosition(v.copy(pivot).applyMatrix4(out).negate().add(pivot));
  };
  const angles=new T.Euler();
  const armTurn=new T.Quaternion(),bend=new T.Quaternion();
  const turnAt=(out,pivot,quat)=>{
    out.makeRotationFromQuaternion(quat);
    out.setPosition(v.copy(pivot).applyMatrix4(out).negate().add(pivot));
  };
  const smooth=T.MathUtils.smoothstep;
  const blendArm=(a,pose,weight)=>{
    if(!weight)return;
    armTurn.slerp(a.poses[pose].shoulder,weight);
    bend.slerp(a.poses[pose].elbow,weight);
  };
  return (t,s,state,time,dt,yaw)=>{
    const {motion,air=false,vy=0,dash=0}=state;
    // Lead with the near hand or far foot, so the contact reads past the
    // torso. Switching limbs keeps the model's emblems and text intact.
    const side=state.tool?1:(motion==='kick'?yaw<0:yaw>0&&(motion==='punch'||motion==='throw'||motion==='swing'))?-1:1;
    const g=gesture(state,t,time);
    const attack=motion==='punch'?1-g.phase:state.attack||0;
    const hit=motion==='hit'?g.impact:state.hit||0;
    const guard=motion==='brace'?g.hold:state.guard||0;
    // Gameplay counts attack down from one. Load the shoulder, extend just
    // before the contact frame (.70), hold the line, then draw the fist back.
    const f=1-attack;
    const wind=smooth(f,0,.135)*(1-smooth(f,.14,.29));
    const drive=smooth(f,.115,.295)*(1-smooth(f,.49,.91));
    const recover=smooth(f,.5,.78)*(1-smooth(f,.78,1));
    const action=smooth(f,0,.14)*(1-smooth(f,.68,1));
    const recoil=smooth(hit,0,.98);
    const brace=smooth(guard,0,.85)*(1-action);
    const rush=smooth(dash,0,.63);
    const idle=Math.sin(time*3.1+idleOffset)*(1-s)*(1-action);
    const glance=motion==='idle'?Math.sin(time*1.68+idleOffset):0;
    const stride=air?0:s*(1-.54*action)*(1-.45*recoil)*(motion==='skate'?.42:1);
    const jump=motion==='jump'?g.jump:air?1:0,travel=Math.cos(t)*stride;
    const kneePower=superMode?1.22 : .93;
    const plant=(1-jump)*(.21*wind+.29*drive+.12*brace);
    let ground=Infinity;
    for(const a of sides){
      const u=travel*a.s;
      const raise=Math.max(0,-a.s*Math.sin(t))*stride;
      const strike=a.s===side;
      const knee=raise*kneePower+jump*(strike ? .72 : .34)+plant*(strike ? .7 : 1.26)
        +g.crouch+(strike ? .95*g.wind : .18*g.kick)+Math.max(0,a.s*g.step)*.58;
      const swing=-u*(superMode ? .66 : .62)-knee*.62-jump*(strike ? .72 : .06)+a.s*side*plant*.81
        +(strike ? .48*g.wind-1.44*g.kick : 0);
      pivotTurn(a.upper,a.hip,swing);
      pivotTurn(a.calf,a.knee,knee).premultiply(a.upper);
      pivotTurn(a.foot,a.sole,-swing-knee+.07*raise*raise-.16*jump-(strike?1.18*g.kick:0)).premultiply(a.calf);
      const delta=v.copy(a.sole).applyMatrix4(a.foot).y-a.sole.y;
      ground=Math.min(ground,delta);
    }
    const lift=air?0:-(1-jump)*ground+.092*travel**2+.003*stride+g.lift;
    lower.makeTranslation(0,lift,0);
    const lean=(superMode ? .235 : .14)*stride+(superMode ? .28 : .18)*rush+.04*jump;
    const movement=lean*(1-.72*action)+.32*drive-.095*wind+.12*brace-.49*recoil+g.lean;
    const twist=.09*travel+.17*recoil+side*(.32*wind-.63*drive+.13*recover+(state.tool?-g.twist:g.twist))+.055*glance;
    pivotTurn(chest,centre,movement+.014*idle,twist,.033*travel+.14*recoil+side*(g.roll-.08*drive));
    chest.elements[13]+=lift+.007*idle;
    if(neck)pivotTurn(head,neck,-movement*.59+g.nod,-twist*.74+g.look+.13*glance).premultiply(chest);
    if(rootTail){
      // Counter the pitch of the carapace, including its downward travel
      // during recoil, so that the tail clears the ground.
      const clear=(crab ? .23*stride+.25*action+.48*recoil:.09*recoil)+.23*g.crouch+.28*g.kick;
      pivotTurn(tail,rootTail,-movement+clear,.17*Math.sin(time*4.4)).premultiply(chest);
    }
    for(const a of sides) {
      const lead=a.s===side;
      const raising=jump*(.22+.07*Math.tanh(vy));
      const swing=a.s*travel*(superMode ? .72 : .42)-raising+recoil*.27+.07*a.s*glance;
      armTurn.setFromEuler(angles.set(swing,0,a.s*(.025*idle+.09*stride+.23*jump+.57*recoil),'YXZ'));
      bend.setFromEuler(angles.set(-(superMode ? .46 : .23)*stride-.11*jump-.31*recoil,0,0,'YXZ'));
      const load=lead?wind+.68*recover:.67*drive;
      const block=lead?brace:Math.max(brace,.94*wind+.69*recover);
      const extend=lead?drive:0;
      blendArm(a,'load',load);
      blendArm(a,motion==='brace'&&wideGuard?'lowBlock':'block',block);
      blendArm(a,'reach',extend);
      if(state.tool&&lead){
        const carry=state.tool==='bat'?'lowBlock':'scoop';
        blendArm(a,carry,state.tool==='putter'?.42:.8);
      }
      const poses=lead?g.left:g.right;
      if(poses)for(let i=0;i<poses.length;i+=2)blendArm(a,poses[i],poses[i+1]);
      turnAt(a.humerus,a.shoulder,armTurn);a.humerus.premultiply(chest);
      turnAt(a.hand,a.elbow,bend);a.hand.premultiply(a.humerus);
      const clench=Math.max(action,brace,g.grip,state.tool&&lead?.92:0);
      for(const digit of a.fingers){
        const curl=-digit.bend*clench;
        if(kabu)pivotTurn(digit.local,digit.pivot,curl*.39,0,a.s*curl);
        else pivotTurn(digit.local,digit.pivot,0,a.s*curl);
        digit.local.premultiply(digit.parent);
      }
      for(const m of [a.upper,a.calf,a.foot])m.premultiply(lower);
    }
    for(let i=0;i<dest.length;i++)dest[i].multiplyMatrices(corrections[i],base[i]);
  };
}

export async function createActor(id) {
  const root=new T.Group();root.name=id;
  return rig(await loadData(id),root,id);
}

