import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { motionController } from './motion.js';

const views = {
  front: [0,0,1], right: [1,0,0], back: [0,0,-1], left: [-1,0,0],
  quarter: [.67,.146,1], rear: [-.75,.16,-1],
  heroL: [-.32,.068,1], heroR: [.32,.068,1],
};

function freeTree(root) {
  const resources = new Set();
  root.traverse(node => {
    if (node.geometry) resources.add(node.geometry);
    if (node.skeleton) resources.add(node.skeleton);
    if (node.isInstancedMesh) resources.add(node);
    for (const m of [node.material].flat()) if (m) {
      resources.add(m);
      for (const t of Object.values(m)) if (t?.isTexture) resources.add(t);
    }
  });
  for (const r of resources) {
    r.source?.data?.close?.();
    r.dispose();
  }
  root.removeFromParent();
}

// FileReader is never asked to resolve a sibling path. Embedded image BufferViews
// are converted into temporary blob: URLs by GLTFLoader.
async function parse(file) {
  const bytes = file instanceof ArrayBuffer ? file : await file.arrayBuffer();
  const info = new DataView(bytes);
  if (bytes.byteLength < 24 || info.getUint32(0,true) !== 0x46546c67 ||
      info.getUint32(4,true)!==2 || info.getUint32(8,true)!==bytes.byteLength ||
      info.getUint32(16,true)!==0x4e4f534a) throw new Error('请选择有效的 GLB 2.0 模型');
  const source = new TextDecoder().decode(new Uint8Array(bytes, 20, info.getUint32(12,true)));
  const json = JSON.parse(source);
  for (const b of [...(json.buffers || []),...(json.images || [])]) {
    if ('uri' in b && !/^data:/i.test(b.uri)) throw new Error('只支持内嵌贴图和数据的 GLB 文件');
  }
  const manager = new T.LoadingManager();
  manager.setURLModifier(url => {
    if (!/^(blob|data):/i.test(url)) throw new Error('不能加载外部资源');
    return url;
  });
  const gltf = await new GLTFLoader(manager).parseAsync(bytes, '');
  return gltf;
}

// Studio reflection cards are HDR emitters in a separate PMREM capture scene.
// They never affect the alpha channel or appear in the visible background.
function studio(renderer) {
  const room = new T.Scene();
  room.background = new T.Color(.19,.20,.22);
  function card(x, y, z, width, height, intensity, warm=0) {
    const material = new T.MeshBasicMaterial({
      color:new T.Color(intensity*(1+warm), intensity, intensity*(1-warm)),
      side:T.DoubleSide
    });
    const mesh = new T.Mesh(new T.PlaneGeometry(width,height), material);
    mesh.position.set(x,y,z);
    mesh.lookAt(0,0,0);
    room.add(mesh);
  }
  card(-4, 5, 4, 5.2, 3.3, 5.5, .03);
  card(5, 1, 3, 1.35, 6.2, 4.6, -.07);
  card(-2.1, .8, 5.6, 1.18, 5.3, 2.4, .04);
  card(.5, -2.1, 4.4, 5.8, 1.1, 1.65, .02);
  card(-6, .8, -.8, .9, 6.7, 5);
  card(3, 4, -5, 3.7, 3.4, 6, -.03);
  card(.3, 7, 0, 6.8, 2, 3.5);
  card(0, -5, 0, 14, 12, .36);
  const pmrem = new T.PMREMGenerator(renderer);
  const target = pmrem.fromScene(room, .016, .1, 50);
  pmrem.dispose();
  freeTree(room);
  return target;
}

// Orthographic contact projection. Encode height above the floor into alpha,
// then soften the footprint twice. Only runs once after each successful load.
function footprint(renderer, subject, size) {
  const n=384, side=Math.max(size.x,size.z,size.y*.45)*1.55;
  const scene = new T.Scene();
  const eye = new T.OrthographicCamera(-side/2,side/2,side/2,-side/2,0,size.y*.17);
  eye.position.set(0,-size.y*.51,0);
  eye.up.set(0,0,-1);
  eye.lookAt(0,0,0);
  const mat = new T.ShaderMaterial({
    side:T.DoubleSide,
    vertexShader:'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'void main(){gl_FragColor=vec4(0.,0.,0.,1.-smoothstep(.06,.98,gl_FragCoord.z));}'
  });
  scene.overrideMaterial=mat;
  scene.add(subject);
  const target=new T.WebGLRenderTarget(n,n);
  const pixels=new Uint8Array(n*n*4);
  try {
    renderer.setRenderTarget(target);
    renderer.render(scene,eye);
    renderer.readRenderTargetPixels(target,0,0,n,n,pixels);
  } finally {
    scene.remove(subject);
    renderer.setRenderTarget(null);
    target.dispose();
    mat.dispose();
  }
  const mask = document.createElement('canvas');
  const blur = document.createElement('canvas');
  mask.width=mask.height=blur.width=blur.height=n;
  mask.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(pixels.buffer),n,n),0,0);
  const ctx=blur.getContext('2d');
  for (const [radius,weight] of [[19,.30],[5,.60]]) {
    ctx.filter='blur('+radius+'px)';
    ctx.globalAlpha=weight;
    ctx.drawImage(mask,0,0);
  }
  const shadow = new T.Mesh(new T.PlaneGeometry(side,side),new T.MeshBasicMaterial({
    map:new T.CanvasTexture(blur), transparent:true, depthWrite:false, opacity:.8,
    toneMapped:false
  }));
  shadow.position.y=-size.y/2;
  shadow.rotation.x=-Math.PI/2;
  shadow.renderOrder=-1;
  return shadow;
}

function createPreview(host) {
  const renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance'});
  renderer.setClearColor(0,0);
  renderer.toneMapping=T.NeutralToneMapping;
  renderer.toneMappingExposure=1.27;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFShadowMap;
  renderer.shadowMap.autoUpdate=false;
  const canvas=renderer.domElement;
  Object.assign(canvas.style,{display:'block', width:'100%', height:'100%', cursor:'grab'});
  host.appendChild(canvas);
  const camera=new T.OrthographicCamera(-1,1,1,-1,.01,30);
  const controls=new OrbitControls(camera,canvas);
  controls.minZoom=.6;
  controls.maxZoom=3;
  controls.enableDamping=false;
  controls.screenSpacePanning=true;
  controls.rotateSpeed=.7;
  controls.zoomSpeed=.85;
  controls.addEventListener('start',()=>canvas.style.cursor='grabbing');
  controls.addEventListener('end',()=>canvas.style.cursor='grab');
  const scene=new T.Scene();
  const reflections=studio(renderer);
  scene.environment=reflections.texture;
  scene.environmentIntensity=.93;
  function lamp(x,y,z,strength,color) {
    const l=new T.DirectionalLight(color,strength);
    l.position.set(x,y,z);
    scene.add(l);
    return l;
  }
  const key=lamp(-3,5,4,1.65,0xfff8f2);
  key.castShadow=true;
  Object.assign(key.shadow.camera,{left:-1.4,right:1.4,top:1.4,bottom:-1.4,near:1,far:11});
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.mapSize.set(1536,1536);
  key.shadow.normalBias=.002;
  key.shadow.bias=-.00007;
  key.shadow.radius=3;
  lamp(3,1,3,.63,0xdbeaff);
  lamp(2.5,3,-4,1.5,0xeef6ff);
  let object, contact, motion, disposed=false, version=0, frame=0, oldZoom=1, lastView='front';
  const bounds=new T.Vector3(1,2,1);
  const axisX=new T.Vector3(), axisY=new T.Vector3();
  function invalidate() {
    if (!disposed && !frame) frame=requestAnimationFrame(paint);
  }
  function paint() {
    frame=0;
    if (disposed || !object) return;
    motion?.update();
    camera.updateMatrixWorld();
    // Absolute bases project the enclosing box onto the orthographic image.
    axisX.setFromMatrixColumn(camera.matrixWorld,0);
    axisY.setFromMatrixColumn(camera.matrixWorld,1);
    const projected = motion
      ? motion.projected
      : a=>Math.abs(a.x)*bounds.x+Math.abs(a.y)*bounds.y+Math.abs(a.z)*bounds.z;
    const aspect=canvas.width/canvas.height;
    const h=Math.max(projected(axisY)/.86,projected(axisX)/aspect/.91)/2;
    camera.left=-aspect*h;
    camera.right=aspect*h;
    camera.top=h;
    camera.bottom=-h;
    camera.updateProjectionMatrix();
    // A very slight tilt keeps the contact patch perceptible in a flat elevation.
    const dir=camera.position.clone().sub(controls.target).normalize();
    contact.visible=dir.y>-.02;
    // Keep the planar axes aligned to the model's floor axes as the camera turns.
    contact.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),
      new T.Vector3(dir.x*.11,1,dir.z*.11).normalize())
      .multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),-Math.PI/2));
    renderer.render(scene,camera);
  }
  function resize() {
    if (disposed) return;
    const w=host.clientWidth, h=host.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(Math.max(1,Math.sqrt(2400000/(w*h))),2,Math.max(1.5,window.devicePixelRatio||1)));
    renderer.setSize(w,h,false);
    invalidate();
  }
  const observer=new ResizeObserver(resize);
  observer.observe(host);
  resize();
  let dragging=false, syncing=false, followHero=false;
  controls.addEventListener('start',()=>dragging=true);
  controls.addEventListener('end',()=>dragging=false);
  function setPose({eye,target,zoom}) {
    followHero=false;
    syncing=true;
    controls.target.fromArray(target);
    camera.position.fromArray(eye);
    camera.zoom=zoom;
    controls.update();
    invalidate();
    syncing=false;
  }
  function notify() {
    invalidate();
    if(dragging && !syncing) {
      // Zoom alone leaves the film camera active. Orbit or pan takes control.
      if(camera.zoom===oldZoom) followHero=false;
      host.dispatchEvent(new CustomEvent('previewpose',{detail:{
        eye:camera.position.toArray(),target:controls.target.toArray(),zoom:camera.zoom
      }}));
    }
    if (camera.zoom!==oldZoom) {
      oldZoom=camera.zoom;
      host.dispatchEvent(new CustomEvent('previewzoom',{detail:oldZoom}));
    }
  }
  controls.addEventListener('change',notify);
  function updateHeroView() {
    const [az,tilt]=motion.angles;
    const radius=6*Math.cos(tilt);
    syncing=true;
    camera.position.set(radius*Math.sin(az),6*Math.sin(tilt),radius*Math.cos(az));
    controls.update();
    syncing=false;
  }
  function setView(name) {
    if (disposed || !Object.hasOwn(views,name)) return;
    lastView=name;
    controls.target.set(0,0,0);
    followHero=name==='heroL'&&Boolean(motion?.angles);
    if(followHero) updateHeroView();
    else {
      camera.position.set(...views[name]).normalize().multiplyScalar(6);
      controls.update();
    }
    invalidate();
  }
  function setZoom(number) {
    if (!Number.isFinite(number) || disposed) return;
    camera.zoom=T.MathUtils.clamp(number,.6,3);
    camera.updateProjectionMatrix();
    notify();
  }
  function reset(){ setZoom(1); setView('front'); }
  function setTime(seconds){
    if(disposed||!motion?.seek(seconds)) return;
    if(followHero) updateHeroView();
    invalidate();
  }
  function showRig(value){
    if(disposed||!motion) return;
    motion.showRig(value);
    invalidate();
  }
  function release(){
    if(motion) motion.dispose();
    else if(contact) freeTree(contact);
    if(object) freeTree(object);
    motion=object=contact=null;
  }
  async function load(file) {
    if(disposed) throw new Error('预览器已关闭');
    const id=++version;
    const {scene:asset,animations}=await parse(file);
    const clip=animations.find(a=>a.duration>0);
    if(disposed || id!==version) {
      freeTree(asset);
      throw new DOMException('模型载入已取消','AbortError');
    }
    let meshes=0,triangles=0;
    asset.traverse(node=>{
      if (node.isLight || node.isCamera) node.visible=false;
      if (!node.isMesh) return;
      node.castShadow=node.receiveShadow=true;
      meshes++;
      const g=node.geometry;
      triangles+=Math.floor((g.index?.count ?? g.attributes.position.count)/3)*(node.isInstancedMesh?node.count:1);
    });
    asset.updateMatrixWorld(true);
    const box=new T.Box3().setFromObject(asset,true);
    const size=box.getSize(new T.Vector3());
    const extent=Math.max(...size.toArray());
    if(!meshes||!Number.isFinite(extent)||size.y<=0) {
      freeTree(asset);
      throw new Error('未找到可预览的三维网格');
    }
    const next=new T.Group();
    next.add(asset);
    if(clip){
      const animation=motionController(renderer,scene,next,asset,clip,box,bounds);
      release();
      motion=animation;
      contact=motion.contact;
    } else {
      next.scale.setScalar(2/extent);
      box.getCenter(next.position).multiplyScalar(-2/extent);
      const nextBounds=size.clone().multiplyScalar(2/extent);
      const shadow=footprint(renderer,next,nextBounds);
      release();
      bounds.copy(nextBounds);
      contact=shadow;
    }
    const extentLimit=clip?2:1.4;
    Object.assign(key.shadow.camera,{left:-extentLimit,right:extentLimit,top:extentLimit,bottom:-extentLimit});
    key.shadow.camera.updateProjectionMatrix();
    object=next;
    scene.add(object,contact);
    renderer.shadowMap.needsUpdate=true;
    setView(lastView);
    resize();
    return {triangles,meshes,width:size.x,height:size.y,depth:size.z,duration:clip?.duration||0};
  }
  function dispose(){
    if(disposed) return;
    disposed=true;
    version++;
    cancelAnimationFrame(frame);
    observer.disconnect();
    controls.dispose();
    release();
    key.shadow.dispose();
    reflections.dispose();
    renderer.dispose();
    canvas.remove();
  }
  setView('front');
  return { load, setView, setZoom, setPose, setTime, showRig, reset, resize, dispose };
}

window.createPreview=createPreview;
