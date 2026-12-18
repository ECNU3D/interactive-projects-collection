import * as T from 'three';

// Keep part of the take-off and landing visible. A completely body-locked
// camera makes a jump look like a zoom. Smooth the measured ground clearance
// over a short window so the framing does not chase a swinging foot.
function airFraming(keys) {
  const window=.19;
  let from=0;
  return keys.map(([time,center,height,width,lift=0])=>{
    while (keys[from][0]<time-window) from++;
    let sum=0,weight=0;
    for (let i=from;i<keys.length && keys[i][0]<time+window;i++) {
      const w=1-Math.abs(keys[i][0]-time)/window;
      sum+=Math.max(0,keys[i][4]||0)*w;
      weight+=w;
    }
    const offset=height*.055*T.MathUtils.smoothstep(sum/weight,0,height*.16);
    return [time,center-offset,height+offset,width,lift];
  });
}

// Authored framing is measured in model space. The horizontal envelope is a
// cylinder: rotating a tall robot around Y should not make it shrink or drift.
function samplePath(keys, t, result) {
  let lo=0, hi=keys.length-1;
  while(hi-lo>1) {
    const mid=(lo+hi)>>1;
    if (keys[mid][0]<=t) lo=mid;
    else hi=mid;
  }
  const a=keys[lo], b=keys[hi];
  const mix=T.MathUtils.clamp((t-a[0])/(b[0]-a[0]||1),0,1);
  for (let i=1;i<=result.length;i++) result[i-1]=T.MathUtils.lerp(a[i]||0,b[i]||0,mix);
}

// Draw links and pivot points over the skin. Hidden assemblies collapse at
// their mounting axes. Their bones should vanish along with them.
function rigOverlay(asset) {
  const bones=[],tips=new Map();
  asset.traverse(b=>{
    if (!b.isBone || b.userData.hideRig) return;
    bones.push(b);
    const tail=b.userData.tail;
    if (tail?.length===3 && !b.children.some(c=>c.isBone&&!c.userData.hideRig)) {
      tips.set(b,new T.Vector3().fromArray(tail));
    }
  });
  const root=new T.Group();
  root.visible=false;
  function batch(geometry,color,opacity,order) {
    const material=new T.MeshBasicMaterial({
      color,toneMapped:false,depthTest:false,depthWrite:false,transparent:true,opacity
    });
    const mesh=new T.InstancedMesh(geometry,material,Math.max(1,bones.length+tips.size));
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.frustumCulled=false;
    mesh.renderOrder=order;
    root.add(mesh);
    return mesh;
  }
  const body=new T.CylinderGeometry(.38,1,1,8,1,true);
  const dot=new T.SphereGeometry(1,12,8);
  const sleeves=batch(body,0x042d46,.65,41);
  const shafts=batch(body,0x65dcff,.93,42);
  const rings=batch(dot,0x003349,.98,43);
  const pins=batch(dot,0xe3feff,1,44);
  const active=new Set();
  const up=new T.Vector3(0,1,0),p=new T.Vector3(),q=new T.Vector3();
  const mid=new T.Vector3(),d=new T.Vector3(),s=new T.Vector3();
  const quat=new T.Quaternion(),unit=new T.Quaternion(),m=new T.Matrix4();
  let points=0,links=0;
  function point(pos,radius) {
    rings.setMatrixAt(points,m.compose(pos,unit,s.setScalar(radius)));
    pins.setMatrixAt(points++,m.compose(pos,unit,s.setScalar(radius*.63)));
  }
  function link(start,end,radius) {
    d.subVectors(end,start);
    const len=d.length();
    if (len<.005) return;
    quat.setFromUnitVectors(up,d.multiplyScalar(1/len));
    mid.lerpVectors(start,end,.5);
    const r=Math.min(radius*.66,len*.085);
    sleeves.setMatrixAt(links,m.compose(mid,quat,s.set(r*1.55,len,r*1.55)));
    shafts.setMatrixAt(links++,m.compose(mid,quat,s.set(r,len,r)));
  }
  function update(time) {
    if (!root.visible) return;
    active.clear();
    for (const b of bones) {
      const span=b.userData.active;
      if (span && (time<span[0] || time>span[1])) continue;
      if (b.matrixWorld.getMaxScaleOnAxis()>.002) active.add(b);
    }
    points=links=0;
    for (const b of active) {
      p.setFromMatrixPosition(b.matrixWorld);
      const minor=/digit|finger|thumb|tip|knuckle/i.test(b.name);
      const radius=minor ? .0065 : .015;
      point(p,radius);
      if (active.has(b.parent)) {
        q.setFromMatrixPosition(b.parent.matrixWorld);
        link(q,p,radius);
      }
      if (tips.has(b)) {
        q.copy(tips.get(b)).applyMatrix4(b.matrixWorld);
        link(p,q,radius*.93);
        point(q,radius*.72);
      }
    }
    for (const mesh of [sleeves,shafts,rings,pins]) {
      mesh.count=mesh===rings||mesh===pins?points:links;
      mesh.instanceMatrix.needsUpdate=true;
    }
  }
  function dispose() {
    root.removeFromParent();
    for (const mesh of root.children) {mesh.dispose();mesh.material.dispose()}
    body.dispose();
    dot.dispose();
  }
  return {root,update,dispose};
}

// The animated subject may have an entirely different footprint every frame.
// Render a height mask directly on the GPU, then blur its ambient and contact
// components separately. No canvas readbacks or CPU deformation are needed.
function animatedShadow(renderer,scene,diameter) {
  const n=256;
  const side=Math.max(2.7,diameter*1.25);
  const eye=new T.OrthographicCamera(-side/2,side/2,side/2,-side/2,0,1.7);
  eye.up.set(0,0,-1);
  eye.layers.set(1);
  const mask=new T.ShaderMaterial({
    side:T.DoubleSide,
    vertexShader:`
      #include <skinning_pars_vertex>
      void main(){
        #include <skinbase_vertex>
        #include <begin_vertex>
        #include <skinning_vertex>
        gl_Position=projectionMatrix*modelViewMatrix*vec4(transformed,1.);
      }`,
    fragmentShader:`
      void main(){
        float h=max(0.,1.7*gl_FragCoord.z-.04);
        gl_FragColor=vec4(exp(-h*9.),exp(-h*2.6),0.,1.);
      }`
  });
  const src=new T.WebGLRenderTarget(n,n);
  const tmp=new T.WebGLRenderTarget(n,n,{depthBuffer:false});
  const flat=new T.Scene();
  const camera=new T.OrthographicCamera(-1,1,1,-1,0,2);
  const blur=new T.ShaderMaterial({
    depthTest:false,depthWrite:false,
    uniforms:{mask:{value:null},delta:{value:new T.Vector2()},last:{value:false}},
    vertexShader:`
      varying vec2 tex;
      void main(){tex=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`
      uniform sampler2D mask;
      uniform vec2 delta;
      uniform bool last;
      varying vec2 tex;
      void main(){
        vec2 xy=last?vec2(1.-tex.x,tex.y):tex;
        vec2 sum=vec2(0.);
        float wsum=0.;
        for(int i=-6;i<=6;i++){
          float a=float(i),w=exp(-a*a*.092);
          sum+=w*vec2(texture2D(mask,xy+a*delta*1.25).r,texture2D(mask,xy+a*delta*4.6).g);
          wsum+=w;
        }
        sum/=wsum;
        gl_FragColor=last?vec4(0.,0.,0.,dot(sum,vec2(.53,.33))):vec4(sum,0.,1.);
      }`
  });
  const quad=new T.Mesh(new T.PlaneGeometry(2,2),blur);
  quad.frustumCulled=false;
  flat.add(quad);
  const shadow=new T.Mesh(new T.PlaneGeometry(side,side),new T.MeshBasicMaterial({
    map:src.texture,transparent:true,toneMapped:false,depthWrite:false
  }));
  shadow.renderOrder=-1;
  function project(center,altitude) {
    shadow.position.y=-center;
    shadow.material.opacity=T.MathUtils.clamp(1-altitude*.42,.15,1);
    eye.position.set(0,-center-.04,0);
    eye.lookAt(0,1-center,0);
    const target=renderer.getRenderTarget();
    const original=scene.overrideMaterial;
    const enabled=renderer.shadowMap.enabled;
    try {
      renderer.shadowMap.enabled=false;
      scene.overrideMaterial=mask;
      renderer.setRenderTarget(src);
      renderer.render(scene,eye);
      scene.overrideMaterial=original;
      const u=blur.uniforms;
      u.mask.value=src.texture;
      u.delta.value.set(1/n,0);
      u.last.value=false;
      renderer.setRenderTarget(tmp);
      renderer.render(flat,camera);
      u.mask.value=tmp.texture;
      u.delta.value.set(0,1/n);
      u.last.value=true;
      renderer.setRenderTarget(src);
      renderer.render(flat,camera);
    } finally {
      renderer.setRenderTarget(target);
      scene.overrideMaterial=original;
      renderer.shadowMap.enabled=enabled;
    }
  }
  function dispose() {
    shadow.removeFromParent();
    shadow.geometry.dispose();
    shadow.material.dispose();
    src.dispose();tmp.dispose();
    quad.geometry.dispose();
    mask.dispose();blur.dispose();
  }
  return {shadow,project,dispose};
}

export function motionController(renderer,scene,group,asset,clip,box,bounds) {
  const mixer=new T.AnimationMixer(asset);
  const action=mixer.clipAction(clip);
  action.setLoop(T.LoopOnce,1);
  action.clampWhenFinished=true;
  action.play();
  const skeletons=new Set();
  asset.traverse(node=>{
    if(node.isMesh){node.frustumCulled=false;node.layers.enable(1)}
    if(node.skeleton) skeletons.add(node.skeleton);
  });
  const size=box.getSize(new T.Vector3());
  const path=asset.userData.cameraPath;
  const heroPath=asset.userData.heroPath;
  const widthPath=asset.userData.widthPath;
  const widths=widthPath?.[0]?.length>2 ? new Array(widthPath[0].length-1).fill(0) : null;
  function projected(a) {
    const horizontal=Math.hypot(a.x,a.z);
    let width=bounds.x;
    if(widths && horizontal>1e-6) {
      // Interpolate neighbouring support directions. Horizontal +Z in
      // the browser corresponds to -Y in the Blender authoring space.
      const count=widths.length, step=Math.PI/count;
      const az=(Math.atan2(-a.z,a.x)+Math.PI)%Math.PI;
      const j=Math.floor(az/step), f=az-j*step;
      width=Math.min(width,(widths[j%count]*Math.sin(step-f)+widths[(j+1)%count]*Math.sin(f))/Math.sin(step));
    }
    return horizontal*width+Math.abs(a.y)*bounds.y;
  }
  const angles=Array.isArray(heroPath)&&heroPath.length ? [0,0] : null;
  const keys=Array.isArray(path)&&path.length?airFraming(path):
    [[0,(box.max.y+box.min.y)/2,size.y,Math.hypot(size.x,size.z),0]];
  const footprint=animatedShadow(renderer,scene,Math.max(...keys.map(k=>k[3])));
  const rig=rigOverlay(asset);
  scene.add(rig.root);
  const data=[0,0,0,0];
  let time=-1,dirty=true;
  function seek(seconds) {
    if (!Number.isFinite(seconds)) return false;
    const current=T.MathUtils.clamp(seconds,0,clip.duration);
    if(current===time) return false;
    time=current;
    // LoopOnce pauses itself at the last key. Always unpause before a seek
    // so dragging backwards immediately after playback remains deterministic.
    action.paused=false;
    mixer.setTime(time);
    samplePath(keys,time,data);
    if(angles) samplePath(heroPath,time,angles);
    if(widths) samplePath(widthPath,time,widths);
    group.position.y=-data[0];
    bounds.set(data[2],data[1],data[2]);
    dirty=true;
    return true;
  }
  function update() {
    if (!dirty) return;
    group.updateMatrixWorld(true);
    // The directional pass may have marked this renderer frame as processed.
    // Refresh before projecting so a random seek also casts the *new* pose.
    for (const skeleton of skeletons) skeleton.update();
    footprint.project(data[0],data[3]);
    rig.update(time);
    renderer.shadowMap.needsUpdate=true;
    dirty=false;
  }
  function showRig(value) {
    rig.root.visible=Boolean(value);
    if(!dirty) rig.update(time);
  }
  function dispose() {
    mixer.stopAllAction();
    mixer.uncacheRoot(asset);
    footprint.dispose();
    rig.dispose();
  }
  seek(0);
  return {contact:footprint.shadow,angles,projected,seek,update,showRig,dispose};
}

