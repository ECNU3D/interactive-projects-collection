import * as THREE from 'three';
import { GLTFLoader } from '../lib/loaders/GLTFLoader.js';
import { MeshoptDecoder } from '../lib/meshopt_decoder.module.js';
import { mergeGeometries } from '../lib/utils/BufferGeometryUtils.js';
import { Water } from '../lib/Water.js';
import { colliders, platforms, REGIONS, waterDepth } from './layout.js';
import { buildNav } from './nav.js';
import { lampGlow, trackMaterial } from './daylight.js';

const root = new URL('../assets/garden/', import.meta.url);
const modelExtension = document.documentElement.dataset.modelExtension || '.glb';
const url = file => new URL(file, root).href;
const gltf = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const files = new Map();
const breeze = {value:0};
const movingLeaves=new Set(['folium','botany','fern_02','grass_medium_01','shrub_03','woodland_leaves']);
const canopy=new Set(['woodland','song','liu','zhu','gui','hai','huai','mei','tao','li','xing','yu','zhe','sang','jin','jiao']);
const leafDepth=new Map();
function bendLeaves(shader) {
  shader.uniforms.gardenTime=breeze;
  shader.vertexShader='uniform float gardenTime;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    #ifdef USE_INSTANCING
      float phase=instanceMatrix[3].x*.21+instanceMatrix[3].z*.15;
      float gust=sin(gardenTime*1.12+phase+position.y*.67)+.27*sin(gardenTime*2.23+phase+position.x*1.8);
      float flex=min(.082,max(0.,position.y)*.016);
      transformed.x+=gust*flex;
      transformed.z+=sin(gardenTime*.94+phase+position.z)*flex*.48;
    #endif
  `);
}
function leafShadow(material) {
  if(!leafDepth.has(material)) {
    const depth=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,
      map:material.map,alphaTest:material.alphaTest,side:material.side});
    depth.onBeforeCompile=bendLeaves;leafDepth.set(material,depth);
  }
  return leafDepth.get(material);
}
export function gardenTime(t) { breeze.value=t; }
const maps = new Map(), materials = new Map(), textureJobs = new Map();
const texLoader = new THREE.TextureLoader();
const photo = new Set(['grass','earth','rock','stone','mandi','cobble','plaster','wood','brick','thatch','ceramic','costume','bark']);
const painted = new Set(['hair-ponytail01','hair-braid01','plaque','couplet','hexi','sushi','xuanzi','paper','silk','lattice','ice','zhiling','tortoise','fern_02','shrub_03','grass_medium_01','woodland_leaves','woodland_branches','woodland_trunk']);
const surface = { tile:'ceramic', liuli:'ceramic', ridge:'rock', bamboo:'wood',
  'window-paper':'paper','window-dim':'paper','lantern-silk':'silk','lantern-ivory':'paper' };
const measured = new Set(['stone','mandi','brick','cobble','wood','bark','plaster','costume','ceramic']);

function texture(key, normal=false, packed=false) {
  const id=key+(packed?'-surface':normal?'-n':'');
  if (!maps.has(id)) {
    const file=url('textures/'+id+(painted.has(key)?'.png':'.jpg'));
    let done,failed;
    const task=new Promise((resolve,reject)=>{done=resolve;failed=reject;});
    task.catch(()=>{});
    textureJobs.set(id,task);
    const t=texLoader.load(file,done,undefined,()=>failed(Error('贴图读取失败 '+id)));
    t.flipY=false;
    t.wrapS=t.wrapT=THREE.RepeatWrapping;
    t.anisotropy=4;
    if (!normal && !packed) t.colorSpace=THREE.SRGBColorSpace;
    maps.set(id,t);
  }
  return maps.get(id);
}
function dress(mesh) {
  const name=mesh.material.name;
  if (!materials.has(name)) {
    const m=mesh.material;
    const key=surface[name] ?? name;
    if (photo.has(key)||painted.has(key)||key.startsWith('face-')||key.startsWith('cast-portrait-')||key.startsWith('cast-profile-')||['folium','brocade','robe-damask','iris-detail','eave-seal'].includes(key)) m.map=texture(key);
    if (photo.has(key)||key==='eave-seal') {
      m.normalMap=texture(key,true);
      // glTF texture coordinates increase downwards.
      m.normalScale.set(.58,-.58);
    }
    if(measured.has(key)) {
      m.roughnessMap=m.aoMap=texture(key,false,true);
      m.aoMapIntensity=.76;
    }
    if(name.startsWith('window-') || name.startsWith('lantern-')) {
      m.side=THREE.DoubleSide;
      m.emissive.set(name==='lantern-silk'?0xff6c24:name.startsWith('window-')?0xffae66:0xffbf73);
      m.userData.lampEmission=({'window-dim':.092,'window-paper':.42,'lantern-silk':1.75,'lantern-ivory':1.4})[name];
      if(name.startsWith('window-')) m.emissiveMap=texture('window-glow');
      else m.onBeforeCompile=shader=>{
        shader.uniforms.lampGlow=lampGlow;
        shader.fragmentShader='uniform float lampGlow;\n'+shader.fragmentShader.replace('#include <lights_fragment_end>',
          '#include <lights_fragment_end>\n reflectedLight.directDiffuse=mix(reflectedLight.directDiffuse,min(reflectedLight.directDiffuse,diffuseColor.rgb*0.56),lampGlow);');
      };
    }
    if(name.startsWith('hair-')) {
      m.side=THREE.DoubleSide;m.alphaTest=.32;m.roughness=.56;
    }
    if(name==='brocade') m.roughness=.57;
    if (['fern_02','shrub_03','grass_medium_01','woodland_leaves'].includes(key)) {
      m.alphaTest=.42;m.side=THREE.DoubleSide;
    }
    if (['tile','liuli','wood','plaster'].includes(name)) {
      m.side=THREE.DoubleSide;m.shadowSide=THREE.FrontSide;
    }
    if (movingLeaves.has(name)) {
      m.onBeforeCompile=shader=>{
        bendLeaves(shader);
        shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_end>',`
          #include <lights_fragment_end>
          #if NUM_DIR_LIGHTS > 0
            reflectedLight.indirectDiffuse += diffuseColor.rgb * directionalLights[0].color
              * max(0.,dot(-normal,directionalLights[0].direction)) * .095;
          #endif
        `);
      };
    }
    m.envMapIntensity=name==='liuli'||name==='brass'? .82 : .36;
    trackMaterial(m);
    materials.set(name,m);
  } else if (materials.get(name)!==mesh.material) mesh.material.dispose();
  mesh.material=materials.get(name);
  mesh.castShadow=name!=='water' && name!=='grass' && name!=='earth';
  mesh.receiveShadow=true;
}
async function model(name) {
  if (!files.has(name)) {
    files.set(name,gltf.loadAsync(url(name+modelExtension)).then(({scene})=>{
      scene.traverse(node=>{ if (node.isMesh) dress(node); });
      return scene;
    }).catch(err=>{ files.delete(name); throw err; }));
  }
  return files.get(name);
}
export { model as loadGardenModel };
export const waitForGardenTextures = () => Promise.all(textureJobs.values());
const extentDistance=(b,x,z)=>Math.hypot(Math.max(0,b[0]-x,x-b[1]),Math.max(0,b[2]-z,z-b[3]));
function positiveGeometry(mesh) {
  // Quantized assets can store their dequantization on a parent node. Instances need metre-space vertices.
  mesh.updateWorldMatrix(true,false);
  const g=mesh.geometry.clone();
  const p=g.attributes.position;
  if (!(p.array instanceof Float32Array) || p.normalized) {
    const out=new Float32Array(p.count*3);
    for(let i=0;i<p.count;i++) {out[i*3]=p.getX(i);out[i*3+1]=p.getY(i);out[i*3+2]=p.getZ(i);}
    g.setAttribute('position',new THREE.BufferAttribute(out,3));
  }
  g.applyMatrix4(mesh.matrixWorld);
  g.computeBoundingSphere();
  return g;
}
export async function castModels() {
  const cast=await model('figures'), result={};
  for(const owner of cast.children) {
    const geometries=[],mats=[];
    owner.traverse(node=>{
      if(!node.isMesh) return;
      const geo=positiveGeometry(node);
      // Convert packed normals, colors and UVs to a common layout before joining garment and face.
      for(const [attr,dimension] of Object.entries({position:3,normal:3,color:3,uv:2})) {
        const src=geo.getAttribute(attr);
        const dst=new Float32Array(geo.getAttribute('position').count*dimension);
        for(let i=0;i<dst.length/dimension;i++) for(let j=0;j<dimension;j++)
          dst[i*dimension+j]=src ? src[['getX','getY','getZ'][j]](i) : attr==='color'?1:0;
        geo.setAttribute(attr,new THREE.BufferAttribute(dst,dimension));
      }
      geometries.push(geo);mats.push(node.material);
    });
    if(!geometries.length) continue;
    result[owner.name.slice(4)]={geometry:mergeGeometries(geometries,true),material:mats};
    geometries.forEach(g=>g.dispose());
  }
  await Promise.all(textureJobs.values());
  return result;
}
export async function daylight(scene, renderer, touch) {
  const sky=await texLoader.loadAsync(url('textures/sky.jpg'));
  sky.colorSpace=THREE.SRGBColorSpace;
  sky.mapping=THREE.EquirectangularReflectionMapping;
  scene.background=sky;
  const filter=new THREE.PMREMGenerator(renderer);
  scene.environment=filter.fromEquirectangular(sky).texture;
  filter.dispose();
  const sun=new THREE.DirectionalLight(0xffefda,2.8);
  const fill=new THREE.HemisphereLight(0xd9e4ed,0xb6a387,1.0);
  fill.name='庭院天光';
  scene.add(sun,sun.target,fill);
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  sun.castShadow=true;
  sun.shadow.mapSize.setScalar(touch?1024:2048);
  const span=touch?32:43;
  Object.assign(sun.shadow.camera,{left:-span,right:span,top:span,bottom:-span,near:1,far:190});
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias=-.00013;sun.shadow.normalBias=.018;
  return sun;
}

export class Garden {
  constructor(scene,touch,onError) {
    this.scene=scene;this.touch=touch;this.onError=onError;
    this.blocks=[];this.cells=[];this.templates=new Map();this.version=0;
    this.hint=document.getElementById('enter-hint');
  }
  async open() {
    const response=await fetch(url('world.json'));
    if (!response.ok) throw Error('园区清单读取失败 '+response.status);
    const w=await response.json();
    this.modelAliases=w.modelAliases ?? {};
    colliders.push(...w.colliders);platforms.push(...w.platforms);REGIONS.push(...w.regions);
    buildNav();
    this.blocks=w.blocks.map(b=>({...b}));
    this.lamps=w.lamps;
    this.interiors=w.interiors;
    const cells=new Map();
    for (const [kind,variant,x,y,z,s,angle] of w.specimens) {
      const cx=Math.floor(x/30)*30, cz=Math.floor(z/30)*30, id=cx+','+cz;
      if (!cells.has(id)) cells.set(id,{bounds:[cx,cx+30,cz,cz+30],kinds:new Map(),lod:-1});
      const cell=cells.get(id);
      const key=kind+'_'+variant;
      if(!cell.kinds.has(key)) cell.kinds.set(key,[]);
      const matrix=new THREE.Matrix4().makeRotationY(angle).scale(new THREE.Vector3(s,s,s));
      matrix.setPosition(x,y,z);
      cell.kinds.get(key).push(matrix);
    }
    this.cells=[...cells.values()];
  }
  async specimen(key,lod) {
    const id=key+':'+lod;
    if(!this.templates.has(id)) {
      const kind=key.slice(0,key.lastIndexOf('_'));
      const name=kind+(lod?'-near':'-far');
      this.templates.set(id,model(this.modelAliases[name] ?? name).then(s=>{
        const node=s.getObjectByName(key);
        if(!node) throw Error('缺少模型 '+key);
        const parts=[];
        node.traverse(n=>{if(n.isMesh) parts.push({g:positiveGeometry(n),m:n.material});});
        return parts;
      }).catch(e=>{this.templates.delete(id);throw e;}));
    }
    return this.templates.get(id);
  }
  async cellGroup(cell,lod) {
    cell.cache??=[];
    if(!cell.cache[lod]) cell.cache[lod]=Promise.all([...cell.kinds].map(async([key,matrices])=>{
      const parts=await this.specimen(key,lod);
      return parts.map(({g,m})=>{
        const mesh=new THREE.InstancedMesh(g,m,matrices.length);
        matrices.forEach((mat,i)=>mesh.setMatrixAt(i,mat));
        mesh.computeBoundingSphere();
        mesh.castShadow=Boolean(lod)||canopy.has(key.slice(0,key.lastIndexOf('_')));
        if(movingLeaves.has(m.name)) mesh.customDepthMaterial=leafShadow(m);
        mesh.receiveShadow=true;
        return mesh;
      });
    })).then(parts=>{
      const group=new THREE.Group(); group.name='园林植栽';
      group.add(...parts.flat());group.visible=false;this.scene.add(group);return group;
    }).catch(e=>{cell.cache[lod]=null;throw e;});
    return cell.cache[lod];
  }
  async block(b,file) {
    b.tasks??=new Map();
    if(!b.tasks.has(file)) b.tasks.set(file,model(file).then(group=>{
      group.visible=false;
      this.scene.add(group);
      const water=group.getObjectByName('QinfangWater');
      if(water) {
        const part=water.isMesh?water:water.children.find(n=>n.isMesh);
        const g=positiveGeometry(part);
        const vertices=g.getAttribute('position'),depths=new Float32Array(vertices.count);
        for(let i=0;i<vertices.count;i++) depths[i]=Math.max(0,waterDepth(vertices.getX(i),vertices.getZ(i)));
        g.setAttribute('bankDepth',new THREE.BufferAttribute(depths,1));
        g.translate(0,.57,0);g.rotateX(Math.PI/2);
        const normals=texture('ripples',true);
        const size=this.touch?320:640;
        const mirror=new Water(g,{textureWidth:size,textureHeight:size,waterNormals:normals,
          bedSampler:texture('cobble'),sunDirection:new THREE.Vector3(.64,.86,.51).normalize(),
          waterColor:0x527e69,sunColor:0xffecd4,distortionScale:1.08,fog:true,refreshMs:this.touch?100:62});
        mirror.rotation.x=-Math.PI/2;mirror.position.y=-.57;mirror.receiveShadow=true;
        part.visible=false;this.scene.add(mirror);this.water=mirror;
      }
      return group;
    }).catch(e=>{b.tasks.delete(file);throw e;}));
    return b.tasks.get(file);
  }
  async view(p,fly=false,range=0) {
    const version=++this.version;
    const jobs=[];
    for(const b of this.blocks) {
      const dist=extentDistance(b.bounds,p.x,p.z);
      const limit=b.name.startsWith('rooms-')?65:(range || (fly?460:155));
      const visible=dist<limit;
      if(b.group) b.group.visible=visible;
      if(!visible) {
        if(dist>limit+95 && b.tasks?.size) {
          for(const [id,job] of b.tasks) {
            b.tasks.delete(id);
            job.then(g=>{
              if(b.tasks.has(id)) return;
              g.removeFromParent();g.traverse(n=>n.geometry?.dispose());files.delete(id);
            }).catch(()=>{});
          }
          b.group=null;b.file=null;
        }
        continue;
      }
      const simplified=b.name.startsWith('court-') && (fly || dist>(this.touch?27:52));
      const name=b.name+(simplified?'-far':'');
      const file=this.modelAliases[name] ?? name;
      if(file!==b.file) jobs.push(this.block(b,file).then(g=>{
        if(this.version!==version) return;
        if(b.group) b.group.visible=false;
        b.file=file;b.group=g;g.visible=true;
      }));
    }
    for(const cell of this.cells) {
      const dist=extentDistance(cell.bounds,p.x,p.z);
      const lod=dist<(range || (fly?260:125))?(dist<(this.touch?18:31)&&!fly?1:0):-1;
      if(cell.current) cell.current.visible=lod>=0;
      if(lod<0 || (cell.lod===lod && cell.current)) continue;
      jobs.push(this.cellGroup(cell,lod).then(group=>{
        if(this.version!==version) return;
        if(cell.current) cell.current.visible=false;
        cell.current=group;cell.lod=lod;group.visible=true;
      }));
    }
    await Promise.all(jobs);
    await Promise.all(textureJobs.values());
  }
  update(p,fly) {
    if(!this.last || Math.hypot(p.x-this.last.x,p.z-this.last.z)>8 || fly!==this.last.fly) {
      this.last={x:p.x,z:p.z,fly};
      this.view(p,fly).catch(e=>{this.onError(e);this.last=null;});
    }
    const it=this.interiors?.find(it=>Math.hypot(it.x-p.x,it.z-p.z)<22);
    if(this.near!==it) {
      this.near=it;this.hint.classList.toggle('hidden',!it);
      this.hint.textContent=it?it.name+' · 可入内':'';
    }
  }
}
