// Seven Realms character runtime. World coordinates are in metres, up is +Y and forward is +Z.
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneRig } from 'three/addons/utils/SkeletonUtils.js';
import { TOY } from './files.js';
import { openModel } from './toy-model.js';

const loader = new GLTFLoader();
const cache = new Map();
const limit = 16;
const toyModel = TOY && !globalThis.realmRawModels;
const clamp = (x, a=0, b=1) => Math.max(a,Math.min(x,b));
const smooth = x => (x=clamp(x), x*x*(3-2*x));
const tau = Math.PI*2;
const clean = s => s.replace(/[.\s]/g,'');
const V = T.Vector3, Q = T.Quaternion;
const durationHit = {
  C00:32,C01:31,C02:35,C04:32,C05:32,C10:32,C13:31,C21:35,C29:31,C35:32,C37:31,
  C39:32,C41:31,C47:31,C61:35,C69:31,M00:88,M01:37,M02:37,M05:42,M06:37,M08:37,
  M09:41,M13:34,M21:37,M28:33,M38:34,M45:28,M51:35,M55:36,M58:37,
  M12:31,M14:33,M24:33,M33:33,M43:33,M48:33,M52:33
};

// The supplied GLBs contain hundreds of opaque, untextured parts sharing a single skin.
// Carry their linear base colour, glow, metalness and roughness on the vertices so a
// whole actor costs one draw call. Blink deltas still have their own morph channel.
function actorSurface(){
  const material = new T.MeshStandardMaterial({
    vertexColors:true, side:T.DoubleSide, metalness:1, roughness:1
  });
  material.name = 'Painted armor and cloth';
  material.onBeforeCompile = shader => {
    const io='varying vec3 vPaintGlow; varying vec2 vPaintFinish;\n';
    shader.vertexShader='attribute vec3 paintGlow; attribute vec2 paintFinish;\n'+io+
      shader.vertexShader.replace('#include <color_vertex>',
        '#include <color_vertex>\n vPaintGlow=paintGlow; vPaintFinish=paintFinish;');
    shader.fragmentShader=io+shader.fragmentShader
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vPaintGlow;\n float rimV=1.-max(dot(normal,normalize(vViewPosition)),0.);\n totalEmissiveRadiance += vec3(1.,.93,.8)*pow(rimV,3.2)*.32*(.4+.6*diffuseColor.rgb);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n metalnessFactor *= vPaintFinish.x;')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor *= vPaintFinish.y;');
  };
  material.customProgramCacheKey=()=> 'realm-paint-161-rim';
  return material;
}
export function batch(scene,id){
  const parts=[];
  const stored=[];
  scene.traverse(o=>{
    if(!o.isSkinnedMesh)return;
    // The game has the blade drawn. Leave the scabbard on Wataru's back without a second hilt.
    if(id==='C00' && /Back.*(spiral|upper_relief|seal|gold_setting|emerald|flourish)/i.test(o.name))stored.push(o);
    else parts.push(o);
  });
  for(const o of stored)o.removeFromParent();
  const first=parts[0];
  if(!first)throw new Error('No character skin found');
  const compatible=parts.every(o=>o.skeleton===first.skeleton && !Array.isArray(o.material) &&
    o.geometry.index && o.geometry.attributes.skinWeight && !o.material.map && !o.material.transparent &&
    o.bindMatrix.equals(first.bindMatrix));
  if(!compatible)return;
  let n=0,tri=0,blink=false;
  for(const p of parts){
    n+=p.geometry.attributes.position.count;
    tri+=p.geometry.index.count;
    blink ||= p.morphTargetDictionary?.Blink!==undefined;
  }
  const g=new T.BufferGeometry();
  const pos=new Float32Array(n*3),normal=new Float32Array(n*3),joint=new Uint16Array(n*4),
    weight=new Float32Array(n*4),color=new Float32Array(n*3),glow=new Float32Array(n*3),
    finish=new Float32Array(n*2),indices=new (n>65535?Uint32Array:Uint16Array)(tri);
  const eyelid=blink?new Float32Array(n*3):null;
  let vi=0,ii=0;
  for(const p of parts){
    const {geometry:pg,material:m}=p;
    const a=pg.attributes;
    const put=(out,attr,width)=>{
      if(!attr.isInterleavedBufferAttribute && !attr.normalized)out.set(attr.array,vi*width);
      else for(let i=0;i<attr.count;i++){
        const k=(vi+i)*width;
        out[k]=attr.getX(i);out[k+1]=attr.getY(i);out[k+2]=attr.getZ(i);
        if(width===4)out[k+3]=attr.getW(i);
      }
    };
    put(pos,a.position,3);put(normal,a.normal,3);put(joint,a.skinIndex,4);put(weight,a.skinWeight,4);
    const target=pg.morphAttributes.position?.[p.morphTargetDictionary?.Blink];
    if(eyelid&&target)put(eyelid,target,3);
    for(let i=vi;i<vi+a.position.count;i++){
      m.color.toArray(color,i*3);
      if(m.emissive)m.emissive.toArray(glow,i*3);
      finish[i*2]=m.metalness??0;
      finish[i*2+1]=m.roughness??.65;
    }
    const src=pg.index.array;
    for(let i=0;i<src.length;i++)indices[ii++]=src[i]+vi;
    vi+=a.position.count;
  }
  for(const [name,arr,size] of [
    ['position',pos,3],['normal',normal,3],['skinIndex',joint,4],['skinWeight',weight,4],
    ['color',color,3],['paintGlow',glow,3],['paintFinish',finish,2]
  ])g.setAttribute(name,new T.BufferAttribute(arr,size));
  g.setIndex(new T.BufferAttribute(indices,1));
  if(eyelid){
    const morph=new T.BufferAttribute(eyelid,3);
    morph.name='Blink';g.morphAttributes.position=[morph];g.morphTargetsRelative=true;
  }
  const mesh=new T.SkinnedMesh(g,actorSurface());
  mesh.name='CharacterSkin';
  mesh.bind(first.skeleton,first.bindMatrix);
  mesh.castShadow=true;mesh.receiveShadow=true;
  // Blender stores bind vertices in skeleton space, even for multi-primitive subgroups.
  scene.add(mesh);
  for(const p of parts){
    const group=p.parent;
    p.removeFromParent();
    if(group?.isGroup&&!group.children.length&&group!==scene)group.removeFromParent();
    p.geometry.dispose();p.material.dispose();
  }
}
function evict(){
  if(cache.size<=limit)return;
  for(const [id,record]of cache){
    if(record.refs||!record.ready)continue;
    cache.delete(id);
    record.scene.traverse(o=>{
      if(!o.isMesh)return;
      o.geometry.dispose();
      for(const m of [o.material].flat())m.dispose();
      o.skeleton?.dispose();
    });
    if(cache.size<=limit)break;
  }
}
function request(id){
  let rec=cache.get(id);
  if(rec){cache.delete(id);cache.set(id,rec);return rec}
  rec={refs:0,ready:false};
  cache.set(id,rec);
  rec.promise=(async()=>{
    let gltf;
    if(toyModel)gltf=await openModel(id,actorSurface);
    else if(typeof globalThis.realmBytes==='function'){
      let bytes=await globalThis.realmBytes(id);
      if(ArrayBuffer.isView(bytes))bytes=bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength);
      gltf=await loader.parseAsync(bytes,'');
    }else gltf=await loader.loadAsync('assets/'+id+'.glb');
    const scene=gltf.scene;
    if(!toyModel)batch(scene,id);
    rec.scene=scene;
    rec.clip=gltf.animations.find(c=>c.name.includes('IK'))||gltf.animations[0];
    rec.ready=true;
    evict();
  })().catch(err=>{cache.delete(id);throw err});
  return rec;
}
export function preload(id){return request(id).promise}

// Read the baked export at exact attack times. Sampling all tracks before adding a pose
// prevents accumulated drift, and skips the much heavier glTF morph weight channels.
function rigControls(scene,clip,id){
  const nodes=new Map(), bones={}, skin=[];
  scene.traverse(o=>{
    nodes.set(o.name,o);
    if(o.isBone)bones[clean(o.name)]=o;
    if(o.isSkinnedMesh){
      skin.push(o);
      o.castShadow=true;o.receiveShadow=true;
    }
  });
  const B=name=>bones[clean(name)];
  const tracks=[];
  for(const track of clip?.tracks||[]){
    const dot=track.name.lastIndexOf('.');
    const node=nodes.get(track.name.slice(0,dot)),prop=track.name.slice(dot+1);
    if(!node?.isBone||!['position','quaternion','scale'].includes(prop))continue;
    tracks.push({node,out:node[prop],interp:track.createInterpolant()});
  }
  function sample(frame){
    const t=clamp(frame/24,0,clip?.duration||0);
    for(const c of tracks)c.out.fromArray(c.interp.evaluate(t));
  }
  const dragon=id==='M00';
  if(dragon&&B('Sword')&&B('hand.R')){
    // In the source clip the sword starts on the back and is picked up at frame 30.
    // This game enters its battle pose already holding it. Keep the sampled grip on the hand
    // for the entire locomotion cycle, including the first and last attack frames.
    sample(85);scene.updateMatrixWorld(true);
    const blade=B('Sword');
    B('hand.R').attach(blade);
    for(let j=tracks.length-1;j>=0;j--)if(tracks[j].node===blade)tracks.splice(j,1);
  }
  const start=dragon?120:1;
  sample(start);scene.updateMatrixWorld(true);
  const entries=Object.values(bones).map(o=>({
    o,pos:o.position.clone(),rot:o.quaternion.clone(),scale:o.scale.clone(),
    fromPos:new V(),fromRot:new Q(),parentQ:o.parent.getWorldQuaternion(new Q()),
    invQ:o.parent.getWorldQuaternion(new Q()).invert()
  }));
  const pivots=new Map(entries.map(p=>[p.o,p]));
  function home(){
    for(const p of entries){
      p.o.position.copy(p.pos);p.o.quaternion.copy(p.rot);p.o.scale.copy(p.scale);
    }
  }
  function save(){
    for(const p of entries){p.fromRot.copy(p.o.quaternion);p.fromPos.copy(p.o.position)}
  }
  function mix(u){
    for(const p of entries){
      p.o.quaternion.slerp(p.fromRot,1-u);
      p.o.position.lerp(p.fromPos,1-u);
    }
  }
  // Pose in the actor's axes rather than relying on Blender's per-bone roll convention.
  const e=new T.Euler(),dq=new Q();
  function turn(name,x=0,y=0,z=0){
    const o=B(name),p=pivots.get(o);
    if(!p)return;
    dq.setFromEuler(e.set(x,y,z,'YXZ')).premultiply(p.invQ).multiply(p.parentQ);
    o.quaternion.premultiply(dq);
  }
  function rest(...names){for(const n of names){const o=B(n),p=pivots.get(o);if(p)o.quaternion.copy(p.rot)}}
  // 改变某块骨骼的静止缩放，之后每一帧回到静止姿势时都会沿用
  function resize(name,k){const p=pivots.get(B(name));if(p)p.scale.multiplyScalar(k)}
  function blink(time){
    const t=(time+id.charCodeAt(id.length-1)*.052)%4.6;
    const amount=Math.max(0,1-Math.abs(t-.9)/.074,1-Math.abs(t-3.71)/.092);
    for(const o of skin){
      const j=o.morphTargetDictionary?.Blink;
      if(j!==undefined)o.morphTargetInfluences[j]=amount;
    }
  }
  return {skin,B,sample,home,turn,save,mix,blink,rest,resize};
}

// 让骨骼 o 指向子骨骼 k 的方向转到朝着世界坐标点 p
function aimBone(o,k,p){
  const from=o.getWorldPosition(new V()),dir=k.getWorldPosition(new V()).sub(from).normalize();
  const dq=new Q().setFromUnitVectors(dir,p.clone().sub(from).normalize());
  o.quaternion.copy(o.parent.getWorldQuaternion(new Q()).invert().multiply(dq).multiply(o.getWorldQuaternion(new Q())));
  o.updateMatrixWorld(true);
}
// 两节手臂的反向运动：手腕放到 target，肘部朝 pole 一侧弯
function reachArm(B,s,target,pole){
  const upper=B('upper_arm.'+s),elbow=B('forearm.'+s),hand=B('hand.'+s);
  if(!upper||!elbow||!hand)return;
  const a=upper.getWorldPosition(new V()),b=elbow.getWorldPosition(new V()),d=hand.getWorldPosition(new V());
  const l1=b.distanceTo(a),l2=d.distanceTo(b),dir=target.clone().sub(a);
  const len=clamp(dir.length(),Math.abs(l1-l2)+1e-4,l1+l2-1e-4);
  dir.normalize();
  const wrist=a.clone().addScaledVector(dir,len),along=(l1*l1-l2*l2+len*len)/(2*len);
  const bend=pole.clone().addScaledVector(dir,-dir.dot(pole)).normalize();
  const joint=a.clone().addScaledVector(dir,along).addScaledVector(bend,Math.sqrt(Math.max(0,l1*l1-along*along)));
  aimBone(upper,elbow,joint);aimBone(elbow,hand,wrist);
}
// 三段连斩：每一段剑身在一个平面里扫过，手腕沿以胸前为圆心的弧线移动。
// 参数 u 是这一段的进度，0.5 左右剑身扫过正前方，正好是伤害判定的时刻。
const SWINGS=[
  // 第一刀：从右后方横斩到左前方
  {from:-2.35,to:1.55,blade:(a,u)=>[Math.sin(a),.05-.18*u,Math.cos(a)],center:[-.04,.56,.07],edge:[0,1,0],spine:[-.62,.62],hips:[-.3,.3],lean:.22,stance:1},
  // 第二刀：从左下方反手斜撩到右上方
  {from:2.0,to:-1.5,blade:(a,u)=>[Math.sin(a),-.5+1.15*u,Math.cos(a)],center:[0,.55,.08],edge:[.45,-.9,0],spine:[.6,-.66],hips:[.28,-.32],lean:.16,stance:-1},
  // 第三刀：跳起举过头顶，向前下方劈砍
  {from:2.25,to:-1.05,blade:a=>[.06,Math.sin(a),Math.cos(a)],center:[-.02,.6,.06],edge:[-1,0,0],spine:[-.12,.12],hips:[0,0],lean:.5,stance:1,slam:true}
];
function swingCurve(u){
  // 0~0.3 蓄力后拉，0.3~0.62 快速挥出，之后收势并慢慢回到持剑站姿
  if(u<.3){const k=smooth(u/.3);return {t:-.08*k,k}}
  if(u<.62){const x=(u-.3)/.32;return {t:-.08+1.08*x*x*(3-2*x),k:1}}
  return {t:1+.04*Math.sin((u-.62)/.38*Math.PI),k:1-smooth((u-.78)/.22)}
}

function bounds(skin){
  const box=new T.Box3();
  for(const o of skin){
    o.computeBoundingBox();
    box.union(o.boundingBox.clone().applyMatrix4(o.matrixWorld));
    o.boundingSphere=o.boundingBox.getBoundingSphere(new T.Sphere());
    o.boundingSphere.radius*=1.83;
  }
  return box;
}
// A small set of extremal bind-space vertices per joint. Re-skin only those points to
// find the sole or shoulder touching the ground rather than scanning the entire surface.
function contactVertices(o){
  const a=o.geometry.attributes;
  const axes=[[1,0,0],[0,1,0],[0,0,1],[0,1,1],[0,1,-1],[1,1,0],[-1,1,0]];
  const n=axes.length*2;
  const score=new Float32Array(n*o.skeleton.bones.length).fill(-Infinity);
  const vertex=new Int32Array(score.length).fill(-1);
  for(let i=0;i<a.position.count;i++){
    const j=a.skinIndex.getX(i)*n;
    const x=a.position.getX(i),y=a.position.getY(i),z=a.position.getZ(i);
    for(let d=0;d<axes.length;d++){
      const ax=axes[d],v=ax[0]*x+ax[1]*y+ax[2]*z,k=j+2*d;
      if(v>score[k]){score[k]=v;vertex[k]=i}
      if(-v>score[k+1]){score[k+1]=-v;vertex[k+1]=i}
    }
  }
  const all=[...new Set(vertex)].filter(i=>i>=0);
  return {all,feet:all.filter(i=>/foot|toe|shin/i.test(o.skeleton.bones[a.skinIndex.getX(i)].name))};
}
function legChain(B,s){
  const get=k=>B(k+'.'+s)?.getWorldPosition(new V());
  const a=get('thigh'),b=get('shin'),c=get('foot');
  if(!a||!b||!c)return null;
  const l1=Math.hypot(b.y-a.y,b.z-a.z),l2=Math.hypot(c.y-b.y,c.z-b.z);
  const upper0=Math.atan2(b.z-a.z,a.y-b.y);
  const lower0=Math.atan2(c.z-b.z,b.y-c.y);
  if(l1*l2<1e-8)return null;
  return {s,l1,l2,upper0,lower0,height:a.y-c.y,z0:c.z-a.z};
}
// Plan ankle tracks in the sagittal plane. A flat stance interval and a shorter,
// high heel recovery produce a planted stride without resetting the skin or its IK bake.
function stride(turn,leg,u,sink,mech,reach=1){
  const {s,l1,l2,upper0,lower0,z0}=leg;
  const L=l1+l2;
  const support=mech?.49:.41;
  let strideZ,lift=0,toe=0;
  const ext=L*(mech?.255:.399)*reach;
  if(u<support){
    strideZ=ext*(1-2*u/support);
    toe=.09*Math.pow(1-u/support,3)-.125*Math.pow(u/support,4);
  }else{
    const t=(u-support)/(1-support),swing=Math.sin(t*Math.PI);
    strideZ=ext*(-1+2*smooth(t)-.24*Math.sin(t*tau));
    lift=L*(mech?.178:.361)*(.75+.25*reach)*swing*swing*(1+.365*Math.cos(Math.PI*t));
    toe=-.125+.215*smooth(t)-.63*swing*(1-t);
  }
  const down=leg.height+sink-lift,front=z0+strideZ;
  const knee=Math.acos(clamp((down*down+front*front-l1*l1-l2*l2)/(2*l1*l2),-.97,.999));
  const thigh=Math.atan2(front,down)+Math.atan2(l2*Math.sin(knee),l1+l2*Math.cos(knee));
  const hip=upper0-thigh,shin=knee-(upper0-lower0);
  turn('thigh.'+s,hip);
  turn('shin.'+s,shin);
  turn('foot.'+s,-hip-shin-toe);
  turn('toe.'+s,Math.max(0,-toe)*.55);
}
function attackTime(id,phase){
  if(id==='M00'){
    return phase<.5 ? 60+56*phase : 88+64*(phase-.5);
  }
  const hit=durationHit[id]||35;
  return phase<.5?1+(hit-1)*phase*2:hit+(72-hit)*(phase-.5)*2;
}

// A hinged two-panel kite. Each rigid section, including the hand rail, costs one draw.
function skyRig(root,base,B,h){
  const kit=new T.Group(),scale=h/2,up=new V(0,1,0);
  kit.name='SkyWing';kit.scale.setScalar(scale);
  root.updateMatrixWorld(true);
  const red=0xed3026,scarlet=0xff5432,wine=0x941934,ink=0x24233d;
  const gold=0xf4a525,light=0xffe788,pearl=0xfff4c4,aqua=0x2adceb;
  const material=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.47,metalness:.16});
  function part(name,build){
    const pos=[],colors=[];
    function tri(a,b,c,tint){
      const color=new T.Color(tint).toArray();
      pos.push(...a,...b,...c);colors.push(...color,...color,...color);
    }
    function add(g,color){
      const p=g.attributes.position;
      const get=i=>new V().fromBufferAttribute(p,g.index?g.index.getX(i):i).toArray();
      for(let j=0;j<(g.index?.count||p.count);j+=3)tri(get(j),get(j+1),get(j+2),color);
      g.dispose();
    }
    function bar(a,b,r,color,end=r){
      const d=new V().fromArray(b).sub(new V().fromArray(a));
      const mid=d.clone().multiplyScalar(.5).add(new V().fromArray(a));
      const g=new T.CylinderGeometry(end,r,d.length(),8);
      g.applyQuaternion(new Q().setFromUnitVectors(up,d.normalize())).translate(...mid.toArray());
      add(g,color);
    }
    function jewel(p,size,c){add(new T.OctahedronGeometry(1).scale(...size).translate(...p),c)}
    build({bar,tri,jewel});
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    g.computeVertexNormals();
    const panel=new T.Mesh(g,material);
    panel.name=name;kit.add(panel);
    return panel;
  }
  const gripY=1.32,gripZ=.412;
  part('Dragon yoke',({bar,jewel})=>{
    bar([-.49,gripY,gripZ],[.49,gripY,gripZ],.022,gold);
    for(const s of [-1,1]){
      const a=[.49*s,gripY,gripZ],b=[.53*s,2.38,.17],c=[.58*s,2.23,-.50];
      bar([.22*s,gripY,gripZ],[.445*s,gripY,gripZ],.028,ink);
      for(const x of [.224,.443])bar([x*s,gripY,gripZ],[(x+.019)*s,gripY,gripZ],.032,light);
      bar(a,b,.022,gold);bar(a,c,.012,ink);bar(b,c,.022,light);
      bar(a,[.50*s,1.455,.38],.04,red,.03);
      jewel(a,[.06,.071,.063],gold);
      bar([0,2.38,-.12],b,.055,gold,.03);
      bar([0,2.36,-.18],[.235*s,2.53,-.22],.084,gold,.053);
      bar([.235*s,2.53,-.22],[.304*s,2.739,-.32],.054,light,.002);
    }
    jewel([0,2.39,-.16],[.23,.225,.22],gold);
    jewel([0,2.39,-.26],[.144,.158,.18],ink);
    jewel([0,2.39,-.31],[.114,.133,.151],aqua);
  });
  const panels=[-1,1].map(s=>{
    const panel=part(s<0?'Vermilion right':'Vermilion left',({bar,tri,jewel})=>{
      const p=(x,y,z)=>[x*s,y-2.4,z];
      const v=(a,b,u)=>a.map((x,i)=>x+(b[i]-x)*u);
      const leading=[p(.01,2.4,.14),p(.53,2.42,.23),p(1.12,2.54,.23),p(1.70,2.68,.13),p(2.1,2.71,-.03),p(2.44,2.84,-.205)];
      const hem=[p(.01,2.29,-.30),p(.53,2.24,-.53),p(1.02,2.2,-.74),p(1.49,2.24,-.68),p(1.93,2.37,-.58),p(2.44,2.84,-.205)];
      const tips=[p(.29,2.19,-.61),p(.86,2.04,-1.02),p(1.52,1.995,-1.16),p(2.139,2.124,-1.053),p(2.42,2.402,-.72)];
      for(let i=0;i<5;i++){
        const a=leading[i],b=leading[i+1],c=hem[i],d=hem[i+1],t=tips[i];
        const q=v(v(a,b,.47),t,.41);q[1]+=.066;
        const strip=(l,r,k,u,col)=>{
          const e=v(l,k,u),f=v(r,k,u);
          tri(l,r,e,col);tri(e,r,f,col);
          return [e,f];
        };
        bar(a,b,.047,gold,i===4?.002:.047);
        bar(a,c,.013,light);bar(c,t,.018,gold,.004);bar(d,t,.015,light,.004);
        let [e,f]=strip(a,b,q,.21,pearl);
        [e,f]=strip(e,f,q,.18,gold);
        tri(e,f,q,red);
        tri(a,c,q,i%2?scarlet:red);
        tri(b,q,d,i%2?red:wine);
        for(const j of [c,d]){
          const [l,r]=strip(j,q,t,.45,j===c?red:wine);
          const [m,n]=strip(l,r,t,.145,light);
          const [x,y]=strip(m,n,t,.15,gold);
          tri(x,y,t,i%2?red:scarlet);
        }
        if(i>0)jewel(a,[.064,.075,.07],i===1?light:gold);
      }
      bar(leading[3],p(2.035,2.9,.02),.064,gold,.037);
      bar(p(2.035,2.9,.02),p(2.095,3.04,-.06),.037,light,.001);
    });
    panel.position.y=2.4;
    return panel;
  });
  // Build a grip frame from the original sword and knuckles; keep the two palms
  // on the bar even when a transition blends the spine or a parent rotates.
  const pos=o=>o.getWorldPosition(new V()),rot=o=>o.getWorldQuaternion(new Q());
  const frame=(axis,forward)=>{
    const x=axis.clone().normalize(),z=new V().crossVectors(x,forward).normalize();
    return new Q().setFromRotationMatrix(new T.Matrix4().makeBasis(x,new V().crossVectors(z,x),z));
  };
  const sword=B('Sword');
  const arms=[-1,1].map(s=>{
    const bone=n=>B(n+(s<0?'.R':'.L'));
    const upper=bone('upper_arm'),elbow=bone('forearm'),hand=bone('hand');
    const axis=s<0?up.clone().applyQuaternion(rot(sword)):pos(bone('index')).sub(pos(bone('little')));
    const center=s<0?pos(sword):new V(.395,.916,.256).multiplyScalar(scale);
    const offset=center.sub(pos(hand));
    const delta=frame(new V(-s,0,0),new V(0,.27,1)).multiply(frame(axis,offset).invert());
    const fingers=['index','middle','ring','little'].map(bone);
    return {upper,elbow,hand,s,fingers,offset:offset.applyQuaternion(delta),q:delta.multiply(rot(hand))};
  });
  function aim(o,k,p){
    const from=pos(o),dir=pos(k).sub(from).normalize();
    const dq=new Q().setFromUnitVectors(dir,p.clone().sub(from).normalize());
    o.quaternion.copy(rot(o.parent).invert().multiply(dq).multiply(rot(o)));
    o.updateMatrixWorld(true);
  }
  function update(motion,phase){
    const glide=motion==='glide',c=phase*tau;
    // Keep the folded kite out of character bounds between flights.
    if(glide&&!kit.parent)base.add(kit);
    if(!glide&&kit.parent)kit.removeFromParent();
    if(!glide&&motion!=='climb')return;
    sword.scale.setScalar(.0001);
    for(let i=0;i<2;i++){
      const {upper,elbow,hand,s,offset,q,fingers}=arms[i];
      panels[i].rotation.z=s*.022*Math.sin(c);
      const grip=glide?new V(.337*s,gripY,gripZ):new V(s*(.36+.027*Math.sin(c)*s),1.33+s*.227*Math.cos(c),.322-.056*Math.max(0,-s*Math.sin(c)));
      const lift=new Q().setFromAxisAngle(new V(1,0,0),glide?0:-.77);
      const wrist=base.localToWorld(grip.multiplyScalar(scale).sub(offset.clone().applyQuaternion(lift)));
      const a=pos(upper),b=pos(elbow),d=pos(hand),l1=b.distanceTo(a),l2=d.distanceTo(b);
      const dir=wrist.clone().sub(a);
      const dist=clamp(dir.length(),Math.abs(l1-l2)+.00001,l1+l2-.00001);
      dir.normalize();
      wrist.copy(a).addScaledVector(dir,dist);
      const along=(l1*l1-l2*l2+dist*dist)/(2*dist);
      const pole=new V(.54*s,-1,-.34).applyQuaternion(rot(base));
      pole.addScaledVector(dir,-dir.dot(pole)).normalize();
      const joint=a.addScaledVector(dir,along).addScaledVector(pole,Math.sqrt(Math.max(0,l1*l1-along*along)));
      aim(upper,elbow,joint);aim(elbow,hand,wrist);
      const palm=lift.multiply(q);
      hand.quaternion.copy(rot(hand.parent).invert().multiply(rot(base)).multiply(palm));
      if(!glide){
        // Uncurl the gloved fingers against the rock, hooking them on the pull.
        const curl=new Q().setFromAxisAngle(new V(1,0,0),-1.14-.24*s*Math.sin(c));
        curl.premultiply(palm.clone().invert()).multiply(palm);
        for(const finger of fingers)finger.quaternion.premultiply(curl);
      }
      hand.updateMatrixWorld(true);
    }
    if(glide)kit.updateMatrixWorld(true);
  }
  function dispose(){
    for(const o of kit.children)o.geometry.dispose();
    material.dispose();kit.removeFromParent();
  }
  return {update,dispose};
}

export async function loadActor(id,height){
  const resource=request(id);
  resource.refs++;
  try{await resource.promise}catch(err){resource.refs--;throw err}
  const scene=cloneRig(resource.scene);
  const root=new T.Group(),pivot=new T.Group(),base=new T.Group();
  root.name=id;root.add(pivot);pivot.add(base);base.add(scene);
  const {skin,B,sample,home,turn,save,mix,blink,rest,resize}=rigControls(scene,resource.clip,id);
  // 人物模型原本是大头身比例，把头缩小一些，看起来更像少年而不是幼童
  if(id[0]==='C')resize('head',.82);
  const sword=id==='C00'?B('Sword'):null;
  const box=resource.box??(resource.box=bounds(skin));
  const natural=box.max.y-box.min.y;
  if(!Number.isFinite(natural)||natural<.00001)throw new Error('Invalid actor bounds '+id);
  const h=height>0?height:natural,scale=h/natural;
  const supports=resource.supports??(resource.supports=skin.map(contactVertices));
  const ground=new V(),objectM=new T.Matrix4(),originM=new T.Matrix4();
  const legs=['R','L'].map(s=>legChain(B,s)).filter(Boolean);
  const mech=id[0]==='M',wings=!legs.length;
  const hips=B('hips')?'hips':'pelvis';
  const length=legs[0]?.height||natural*.42;
  const mid=.47*h;
  pivot.position.y=mid;base.position.y=-mid;
  scene.position.y=-box.min.y*scale;
  scene.scale.setScalar(scale);
  const blade=!!(B('Sword')||B('Weapon.R')||B('Card.R'));
  const travel=id==='C00'?skyRig(root,base,B,h):null;
  let last='',clock=0,fade=1,oldTilt=new Q(),disposed=false;
  const shift=new V(),lastShift=new V();
  function update(dt,motion='idle',phase=0,time=0,opt=null){
    if(disposed)return;
    dt=clamp(dt,0,.1);phase=clamp(phase);
    const swing=sword&&motion==='attack'&&opt?.combo!=null?SWINGS[opt.combo%3]:null;
    const state=motion+(swing?opt.combo%3:'');
    const transition=last!==state;
    if(transition){
      save();oldTilt.copy(pivot.quaternion);
      lastShift.copy(pivot.position);lastShift.y-=mid;
      fade=last&&dt>0?0:1;
      if(motion==='run'&&!/^run/.test(last))clock=.12;
      last=state;
    }
    const pulse=Math.sin(time*(mech?2.14:3.18));
    const impact=Math.sin(Math.PI*phase),power=smooth(phase);
    let nod=0,twist=0,bank=0,dy=0,dx=0,dz=0,cut=null;
    home();
    if(swing){
      // 主角的三段连斩用程序动作，身体先拧向反方向蓄力，再带着剑扫过去
      const {t,k}=swingCurve(phase),u=clamp(t),sw=swing;
      cut={sw,a:sw.from+(sw.to-sw.from)*t,u,k};
      const yaw=(sw.spine[0]+(sw.spine[1]-sw.spine[0])*clamp(t,-.1,1.04))*k;
      const hipYaw=(sw.hips[0]+(sw.hips[1]-sw.hips[0])*u)*k;
      const pitch=sw.slam?(-.38+.95*smooth(clamp(t,0,.8)/.8))*k:sw.lean*k*(.25+.75*u);
      turn(hips,0,hipYaw,0);
      turn('spine',pitch*.6,yaw*.55,0);turn('chest',pitch*.4,yaw*.45,0);
      turn('head',-pitch*.55,-yaw*.75,0);
      const front=sw.stance>0?'L':'R',back=sw.stance>0?'R':'L',bend=k*(sw.slam?1.25:1);
      turn('thigh.'+front,-.58*bend,0,0);turn('shin.'+front,.72*bend);turn('foot.'+front,-.12*bend);
      turn('thigh.'+back,.36*bend,0,0);turn('shin.'+back,.5*bend);turn('foot.'+back,-.3*bend);
      turn('upper_arm.L',(sw.slam?-.5:.55*u-.25)*k,0,(.5+.2*u)*k);turn('forearm.L',-.5*k);
      turn('back.trim',-.25*k-.3*u*k);turn('ponytail',(-.2-.35*u)*k,yaw*.4);
      dy=-.06*h*k;dz=.075*h*k*smooth(u);
      if(sw.slam)dy=h*(.09*Math.sin(Math.PI*clamp(phase/.44))-.1*smooth((phase-.4)/.14)*k);
    }else if(motion==='attack'){
      sample(attackTime(id,phase));
      // C03 carries travelling gear, so her action is a short shoulder-led strike.
      if(id==='C03'){
        const punch=Math.pow(impact,4);
        turn('spine',.12*punch,.33*punch,0);
        turn('upper_arm.R',-.82*punch,.12*punch,0);
        turn('forearm.R',-.26*punch);
        turn('upper_arm.L',.36*punch);
      }
      dz=(wings?.068:0)*h*impact*impact;
      if(wings)nod=.098*impact;
    }else if(motion==='run'){
      // 步频跟着实际速度走：慢走步子短、步频低，冲刺时步子拉长，脚掌不在地上打滑
      const speed=opt?.speed,reach=speed==null||mech?1:clamp(.62+speed*.095,.7,1.5);
      const rate=speed==null||mech||!legs.length?(mech?1.43:2.18):clamp(speed*.41/(2*(legs[0].l1+legs[0].l2)*.399*reach*scale),.9,3.3);
      clock=(clock+dt*rate)%1;
      const c=clock*tau;
      const sine=Math.sin(c),strideWave=Math.cos(c+.22);
      const bounce=-Math.cos(2*(c-1.31));
      const sink=-(mech?.047:.083)*length*(.6+.4*reach)+(mech?.022:.044)*length*bounce*reach;
      for(let j=0;j<legs.length;j++)stride(turn,legs[j],(clock+.5*j)%1,sink,mech,reach);
      dy=sink*scale;
      dx=.011*h*sine;
      turn(hips,0,.10*strideWave,.036*sine);
      turn('spine',mech?.113:.216,-.255*strideWave,-.071*sine);
      turn('head',mech?-.052:-.122,.105*strideWave,.032*sine);
      const right=(blade?(mech?.142:.285):.513)*(.45+.55*reach),arm=.45+.55*reach;
      turn('upper_arm.R',right*strideWave-.062,0,-.041);
      turn('upper_arm.L',-.493*arm*strideWave-.129,0,.059);
      turn('forearm.R',blade?-.107:-.46+.083*sine);
      turn('forearm.L',-.49-.083*sine);
      turn('hand.R',blade?.091-.103*strideWave:0);
      turn('back.trim',-.27+.084*sine,-.052*strideWave,0);
      turn('ponytail',-.253+.172*Math.sin(c-.54),.118*strideWave);
      if(wings){dy=.029*h*Math.sin(c);nod=.184;bank=.055*sine}
    }else if(motion==='guard'){
      turn('spine',.149,.23,-.033);
      turn('head',-.126,-.172,0);
      turn('upper_arm.L',-.577,-.24,-.213);
      turn('forearm.L',-.72,-.41,-.213);
      turn('upper_arm.R',-.314,.152,.068);
      turn('forearm.R',-.326,.215,0);
      turn('hand.R',-.086,.18,.196);
      turn('thigh.L',-.217);turn('shin.L',.416);turn('foot.L',-.199);
      turn('thigh.R',-.192);turn('shin.R',.407);turn('foot.R',-.215);
      dy=-h*.014;
    }else if(motion==='hit'){
      const recoil=phase<.2?smooth(phase/.2):1-smooth((phase-.2)/.8);
      turn('spine',-.347*recoil,-.26*recoil,.16*recoil);
      turn('head',-.176*recoil,.19*recoil);
      turn('upper_arm.R',.332*recoil,0,-.288*recoil);
      turn('upper_arm.L',.371*recoil,0,.35*recoil);
      dz=-.08*h*recoil;nod=-.084*recoil;
    }else if(motion==='roll'&&mech){
      // A heavy armoured machine thrusts diagonally; a full somersault would drive
      // its crown and its long sword through the terrain.
      const burst=impact*impact;
      turn('spine',.19*impact,.16*impact,.175*impact);
      turn('upper_arm.R',.34*burst,0,-.13*burst);
      turn('upper_arm.L',-.358*burst,0,.17*burst);
      turn('thigh.R',-.41*impact);turn('shin.R',.75*impact);
      turn('thigh.L',.195*impact);turn('shin.L',.474*impact);
      bank=.124*impact;nod=.153*impact;dy=.105*h*impact;
    }else if(motion==='roll'){
      const tuck=Math.pow(impact,.61);
      turn('spine',.566*tuck);turn('head',.408*tuck);
      turn('thigh.R',-1.085*tuck);turn('thigh.L',-1.298*tuck);
      turn('shin.R',1.435*tuck);turn('shin.L',1.645*tuck);
      turn('upper_arm.L',-.72*tuck,0,-.132*tuck);
      turn('forearm.L',-.908*tuck);
      turn('upper_arm.R',.44*tuck,0,-.245*tuck);
      if(blade)turn('hand.R',.154*tuck,.55*tuck,.19*tuck);
      nod=tau*power;bank=.23*impact;dy=-.141*h*impact;
    }else if(travel&&motion==='glide'){
      const swing=Math.sin(phase*tau);
      nod=.272+.018*pulse;bank=.048*swing;
      turn('spine',.053,0,-.018*swing);turn('head',-.282,.082*swing);
      turn('back.trim',-.18,.04*swing);turn('ponytail',-.44+.082*swing);
      for(const [s,dir]of [['R',-1],['L',1]]){
        turn('thigh.'+s,-.065+.105*swing*dir,0,.057*dir);
        turn('shin.'+s,.487+.123*dir+.067*swing);
        turn('foot.'+s,.202-.064*swing*dir);
      }
    }else if(travel&&motion==='climb'){
      const c=phase*tau,reach=Math.cos(c),shift=Math.sin(c);
      nod=.106;twist=-.047*reach;bank=.051*reach;
      dx=-.029*h*shift;dy=.017*h*Math.sin(c*2);
      turn('spine',.112,-.082*reach,.023*reach);
      turn('head',-.372,.081*reach,-.067*reach);
      turn('ponytail',-.14+.133*shift);turn('back.trim',-.22,-.096*shift);
      for(const [s,dir]of [['R',-1],['L',1]]){
        const bend=.5-.5*dir*reach,fold=Math.max(0,dir*shift);
        const hip=-.48-1.03*bend-.172*fold,knee=.43+.994*bend+.27*fold;
        turn('thigh.'+s,hip,.30*dir,.14*dir);
        turn('shin.'+s,knee);
        turn('foot.'+s,-hip-knee+.165-.165*fold);
      }
    }else if(motion==='swim'){
      // 蛙泳：身体前倾贴着水面，双臂向前伸出再向两侧划开，双腿蹬水与手臂错开半拍。
      const k=Math.pow(Math.sin(Math.PI*phase),.8),kick=Math.pow(Math.sin(Math.PI*((phase+.5)%1)),.8);
      nod=.72+.05*k;dy=-.04*h*k;dz=.05*h*kick;
      turn('spine',-.08);turn('head',-.62+.08*k);
      turn('ponytail',-.5+.12*Math.sin(phase*tau));turn('back.trim',-.36);
      for(const [s,dir]of [['R',-1],['L',1]]){
        turn('upper_arm.'+s,-2.25+1.15*k,0,dir*(.12+.95*k));
        turn('forearm.'+s,-.2-.75*k);
        turn('thigh.'+s,.42-.95*kick,0,dir*.28*kick);
        turn('shin.'+s,.15+1.35*kick);
        turn('foot.'+s,.5-.3*kick);
      }
    }else if(motion==='jump'){
      const tuck=.24+.76*impact,ext=.4-phase;
      turn('spine',.103*tuck);
      turn('thigh.R',-.82*tuck);turn('shin.R',1.062*tuck);
      turn('thigh.L',.329*tuck);turn('shin.L',.496*tuck);
      turn('foot.L',.306*tuck);turn('foot.R',-.149*tuck);
      turn('upper_arm.L',-1.289*tuck,0,.26*tuck);
      turn('upper_arm.R',.441*tuck,0,-.143*tuck);
      turn('back.trim',-.285*tuck);turn('ponytail',-.424*tuck);
      nod=-ext*.209;
    }else if(motion==='dead'&&mech){
      const fall=smooth(phase*1.36);
      turn('spine',.57*fall,.13*fall,.128*fall);turn('head',.25*fall);
      turn('upper_arm.L',.34*fall,0,.12*fall);
      turn('upper_arm.R',.4*fall,0,-.23*fall);
      turn('thigh.L',-1.04*fall);turn('shin.L',1.56*fall);turn('foot.L',-.52*fall);
      turn('thigh.R',-.53*fall);turn('shin.R',1.52*fall);turn('foot.R',-.99*fall);
      bank=.073*fall;dy=-.186*h*fall;
    }else if(motion==='dead'){
      const fall=smooth(phase*1.37);
      turn('spine',.27*fall);turn('head',.144*fall);
      turn('upper_arm.L',0,0,.503*fall);
      turn('upper_arm.R',0,0,-.219*fall);
      turn('thigh.L',-.342*fall);turn('shin.L',.573*fall);
      nod=-1.619*fall;bank=.193*fall;
      dy=-.328*h*fall;dz=-.263*h*fall;
    }else{
      const breathe=mech?.011:.022;
      turn('spine',.012+breathe*pulse,.023*sineSlow(time),0);
      turn('head',-.018*pulse,-.053*sineSlow(time),0);
      turn('upper_arm.R',-.023*pulse,0,-.014*pulse);
      turn('upper_arm.L',-.037*pulse,0,.017*pulse);
      turn('forearm.L',-.111-.023*pulse);
      turn('hand.R',-.029*pulse,0,.013*pulse);
      turn('ponytail',.041*pulse,.063*sineSlow(time));
      turn('back.trim',-.032+.025*pulse);
    }
    if(opt&&!mech&&!wings&&(motion==='run'||motion==='idle')){
      // 加速时身体前倾，转弯时向内侧倾，落地时膝盖弯曲缓冲
      nod+=opt.lean||0;bank+=opt.bank||0;
      const k=opt.land||0;
      if(k>0){
        for(const s of ['L','R']){turn('thigh.'+s,-.55*k);turn('shin.'+s,1.0*k);turn('foot.'+s,-.42*k)}
        turn('spine',.32*k);turn('head',-.22*k);
        turn('upper_arm.L',-.25*k,0,.35*k);turn('upper_arm.R',-.2*k,0,-.3*k);
        dy-=.085*h*k;
      }
    }
    if(opt?.carry&&!mech&&!wings&&motion!=='dead'){
      // 举物：人物头大手短，双手够不过头顶，所以把箱罐顶在头上，双手抬到头两侧扶住，走路时手臂轻微晃动。
      const bob=motion==='run'?.05*Math.sin(clock*tau*2):.02*pulse;
      rest('upper_arm.L','upper_arm.R','forearm.L','forearm.R','hand.L','hand.R');
      for(const [s,dir]of [['R',-1],['L',1]]){
        turn('upper_arm.'+s,-2.6+bob,0,dir*.2);
        turn('forearm.'+s,.6-bob);
        turn('hand.'+s,-.2);
      }
    }
    if(wings&&motion!=='dead'){
      dy+=h*(.042+.026*pulse);bank+=.024*sineSlow(time);
    }
    if(id==='M09'){
      const lift=motion==='attack'?.15*impact:motion==='run'?.116:motion==='guard'?.077:0;
      turn('tail.01',lift);
      if(motion==='run'||motion==='idle'){
        const wave=motion==='run'?.031:.015;
        for(let j=2;j<=9;j++)turn('tail.0'+j,0,wave*Math.sin(time*3.4-j*.56),0);
      }
    }
    if(motion!=='attack'&&motion!=='dead'){
      for(const [s,dir]of [['R',-1],['L',1]]){
        const beat=.063*Math.sin(time*4.1)*dir;
        turn('wing.'+s,0,beat,beat*.78);turn('pinion.'+s,0,beat*.48,beat*.4);
      }
    }
    pivot.rotation.set(nod,twist,bank,'YXZ');
    shift.set(dx,dy,dz);
    if(fade<1){
      fade=clamp(fade+dt/(motion==='attack'||motion==='hit'?.059:.098));
      if(motion==='attack')fade=Math.max(fade,clamp(phase*4.5));
      const u=smooth(fade);mix(u);shift.lerp(lastShift,1-u);pivot.quaternion.slerp(oldTilt,1-u);
    }
    pivot.position.copy(shift);pivot.position.y+=mid;
    blink(motion==='dead'?3.71:time);
    root.updateMatrixWorld(true);
    travel?.update(motion,phase);
    if(cut){
      // 右手沿弧线移动，剑身沿挥砍平面转动，刃口朝着挥动方向
      const {sw,a,u,k}=cut,w=k*smooth(fade);
      const R=root.getWorldQuaternion(new Q()),dir=new V(...sw.blade(a,u)).normalize();
      const n=new V(...sw.edge).normalize(),tangent=new V().crossVectors(n,dir);
      if(tangent.lengthSq()<1e-4)tangent.set(0,0,1);
      tangent.normalize().multiplyScalar(Math.sign(sw.to-sw.from));
      const c=new V(...sw.center).multiplyScalar(h).add(pivot.position).sub(new V(0,mid,0));
      const target=root.localToWorld(c.addScaledVector(dir,.17*h).add(new V(0,0,.03*h)));
      const hand=B('hand.R'),now=hand.getWorldPosition(new V());
      reachArm(B,'R',now.lerp(target,w),new V(-.7,-.55,-.45).applyQuaternion(R).normalize());
      const wy=dir.applyQuaternion(R),wz=tangent.applyQuaternion(R),wx=new V().crossVectors(wy,wz).normalize();
      wz.crossVectors(wx,wy);
      const want=new Q().setFromRotationMatrix(new T.Matrix4().makeBasis(wx,wy,wz)).multiply(sword.quaternion.clone().invert());
      const local=hand.parent.getWorldQuaternion(new Q()).invert().multiply(want);
      hand.quaternion.slerp(local,w);hand.updateMatrixWorld(true);
    }
    if(!wings && (cut||['run','hit','guard','roll','dead'].includes(motion))){
      const soles=cut||motion==='run'||motion==='guard'||motion==='hit';
      let low=Infinity;
      originM.copy(root.matrixWorld).invert();
      for(let j=0;j<skin.length;j++){
        const o=skin[j];
        objectM.multiplyMatrices(originM,o.matrixWorld);
        for(const i of soles?supports[j].feet:supports[j].all){
          o.getVertexPosition(i,ground);
          low=Math.min(low,ground.applyMatrix4(objectM).y);
        }
      }
      if(Number.isFinite(low)){
        const contact=motion==='dead' || (motion==='roll'&&!mech);
        const correction=contact?-low:Math.max(0,-low);
        pivot.position.y+=correction;
        if(correction!==0)pivot.updateMatrixWorld(true);
      }
    }
  }
  update(0,'idle',0,0);
  // 剑身根部和剑尖的世界坐标，用来画挥砍拖尾
  const bladeBase=new V(0,.45,0),bladeTip=new V(0,2.1,0);
  function edge(base,tip){
    if(!sword)return false;
    base.copy(bladeBase);sword.localToWorld(base);tip.copy(bladeTip);sword.localToWorld(tip);return true;
  }
  function dispose(){
    if(disposed)return;
    disposed=true;
    root.removeFromParent();
    travel?.dispose();
    for(const s of new Set(skin.map(o=>o.skeleton)))s.dispose();
    root.clear();resource.refs--;evict();
  }
  return {root,update,dispose,blade:edge};
}
function sineSlow(t){return Math.sin(t*1.57)}

