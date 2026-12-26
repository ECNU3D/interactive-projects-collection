import {sleeveRig} from './sleeve.js'
import {radiance} from './radiance.js'
import {section} from './daylight.js'
import {icefall} from './khumbu.js'
import {bunting,clothLine} from './fabric.js'
import {iceScan} from './survey.js'
import {skyBake} from './skylight.js'
import {atmosphere,densityTile} from './atmosphere.js'
import {skyDome,skyTable} from './sky.js'
import {snowpack} from './snow.js'
import {daylightAt} from './hours.js'
import {tentScene} from './tent.js'
import {campGear,campKit} from './basecamp.js'
import {crowdKit} from './people.js'
import {altitude} from './expedition.js'
import {bytes,counted} from './files.js'
import {lite} from './device.js'
import boulder from '../assets/boulder.glb'
import boulderD from '../assets/boulder_01_diff_1k.jpg'
import boulderN from '../assets/boulder_01_nor_gl_1k.jpg'
import boulderA from '../assets/boulder_01_arm_1k.jpg'

import {mountainsFrom} from './alpine.js'
import {lanyard} from './lanyard.js'
import {ropeLine,ropeHand,wrap,fingers,sameFingers} from './rope.js'
import {flake,calvedBlock,fractureField,rubble} from './ice.js'
import leatherN from '../assets/leather-nor_gl.jpg'
import leatherR from '../assets/leather-Rough.jpg'
import {groundSampler,polePair} from './poles.js'
import {pennant,finishKit,veil,halo,translucent,braided} from './detail.js'
import {weather,squall,mineral} from './weather.js'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import cirrusD from '../assets/cirrus.jpg'
import snowD from '../assets/snow_01-Diffuse.jpg'
import snowN from '../assets/snow_01-nor_gl.jpg'
import rockD from '../assets/rock_06-Diffuse.jpg'
import rockN from '../assets/rock_06-nor_gl.jpg'
import trailD from '../assets/rocky_trail-Diffuse.jpg'
import trailN from '../assets/rocky_trail-nor_gl.jpg'
import models from '../assets/field.glb'
import {link,journey,steepness} from './chain.js'
import {seg,clamp,feature,onSpan,gust,field as routeOf} from './expedition.js'
import {middle,open as openGround,ease,roped,ROPE} from './roam.js'
import {company} from './party.js'
import {hazards} from './hazards.js'
import {diningScene} from './mess.js'
import '../research/geo/routes.js'
import '../research/geo/grid.js'
const V=T.Vector3,C=T.Color,{sin,cos,abs,floor}=Math
const mesh=(parent,geo,mat)=>{let m=new T.Mesh(geo,mat);parent.add(m);return m}
function random(seed){return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)}
function grain(){
 let r=random(23),a=Float32Array.from({length:512*512},r),pixels=new Uint8Array(a.length*4)
 for(let k=0;k<a.length;k++){
 let x=k%512,y=k>>9,n=0
 for(let b=1;b<=128;b*=2){
 const i=x-x%b,j=y-y%b,dx=x%b/b,dy=y%b/b
 let get=(s,t)=>a[(s&511)+512*(t&511)]
 n+=((get(i,j)*(1-dx)+get(i+b,j)*dx)*(1-dy)+(get(i,j+b)*(1-dx)+get(i+b,j+b)*dx)*dy-.5)*.18
 }
 let g=clamp(201+n*195,92,255)
 pixels.set([g,g,g,255],k*4)
 }
 let texture=new T.DataTexture(pixels,512,512)
 texture.wrapS=texture.wrapT=T.RepeatWrapping;texture.generateMipmaps=true
 texture.magFilter=T.LinearFilter;texture.minFilter=T.LinearMipmapLinearFilter;texture.anisotropy=4;texture.needsUpdate=true
 return texture
}
function surface(g){
 const p=g.attributes.position,uv=[]
 for(let i=0;i<p.count;i++)uv.push((p.getX(i)+p.getZ(i)*.35)*.49,(p.getY(i)+p.getZ(i)*.77)*.53)
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));return g
}
World.prepare=section
export async function World(canvas,extract){
 let renderer=new T.WebGLRenderer({canvas,antialias:!lite,preserveDrawingBuffer:!lite,powerPreference:'high-performance'})
 renderer.autoClear=false
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap
 const far=new T.Scene(),scene=new T.Scene(),hands=new T.Scene()
 const cam=new T.PerspectiveCamera(72,1,.04,450),distant=new T.PerspectiveCamera(72,1,65,52000),handCam=new T.PerspectiveCamera(68,1,.01,5)
 // `pace` is the share of the full resolution that this device can keep up with.
 let pace=1,shade=0
 const resize=()=>{
  const w=innerWidth,h=innerHeight
  renderer.setPixelRatio((lite?Math.min(1.5,devicePixelRatio,1400/Math.max(w,h)):Math.min(1.55,devicePixelRatio,1750/w))*pace);renderer.setSize(w,h,false)
  for(let c of [cam,distant,handCam]){c.aspect=w/h;c.updateProjectionMatrix()}}
 resize();window.addEventListener('resize',resize)
 // iPhones report the new size a moment after they have been turned.
 window.addEventListener('orientationchange',()=>{setTimeout(resize,150);setTimeout(resize,600)})
 // Middle frame time of the last 45 frames: too slow lowers the resolution, plenty of room raises it.
 const beats=[];let calm=0,tick=0,before=null,rest=0
 function keepUp(now){
  if(!lite)return
  const gap=now-tick;tick=now;if(gap<=0||gap>400)return
  beats.push(gap);if(beats.length<45)return
  const mid=beats.sort((a,b)=>a-b)[22];beats.length=0;if(rest-->0)return
  // Battery savers hold the browser at 30 frames. Then fewer pixels gain nothing: put them back.
  if(before&&mid>before.mid*.93){pace=before.pace;before=null;rest=25;return resize()}
  before=null
  if(mid>30&&pace>.56){before={mid,pace};pace=Math.max(.55,pace*(mid>45?.78:.88));calm=0;resize()}
  else if(mid<19&&pace<1&&++calm>8){pace=Math.min(1,pace*1.1);calm=0;resize()}
 }
 const noise=grain(),table=skyTable(),cirrus=await counted(cirrusD,u=>new T.TextureLoader().loadAsync(u))
 cirrus.wrapS=cirrus.wrapT=T.RepeatWrapping;cirrus.anisotropy=8
 const sky=skyDome(noise,table.texture,cirrus)
 const density=densityTile(),film=atmosphere(renderer,density,table)
 const hemi=new T.HemisphereLight(0xe0eeff,0x8496af,1.72),sun=new T.DirectionalLight(0xffedcf,2.05)
 sun.castShadow=true;sun.shadow.mapSize.setScalar(lite?1536:2048);Object.assign(sun.shadow.camera,{left:-23,right:23,bottom:-23,top:23,near:1,far:110});sun.shadow.normalBias=.026;sun.shadow.bias=-.0004
 scene.add(hemi,sun,sun.target)
 const torch=new T.SpotLight(0xffecd1,0,39,.57,.82,1.2)
 torch.shadow.mapSize.setScalar(lite?512:768)
 torch.shadow.camera.near=.24;torch.shadow.camera.far=39
 torch.shadow.normalBias=.012;torch.shadow.bias=-.00035
 scene.add(torch,torch.target)
 const fLight=hemi.clone(),fSun=sun.clone();fSun.castShadow=false;far.add(fLight,fSun)
 const hLight=hemi.clone(),hSun=sun.clone();hSun.castShadow=false;hSun.position.set(-2,5,1);hands.add(hLight,hSun)
 const assets={}
 let field=await new GLTFLoader().parseAsync(await bytes(models),'')
 const fabric=new T.MeshStandardMaterial({vertexColors:true,map:noise,bumpMap:noise,bumpScale:.025,roughness:.87,side:T.DoubleSide})
 const tex=async(src,rep)=>{let t=await counted(src,u=>new T.TextureLoader().loadAsync(u));t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.setScalar(rep);t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());return t}
 async function material(diff,norm,rep,k){
 let [a,b]=await Promise.all([tex(diff,rep),tex(norm,rep)])
 return new T.MeshStandardMaterial({map:a,normalMap:b,normalScale:new T.Vector2(k,k),vertexColors:true,side:T.DoubleSide,roughness:.94})
 }
 const [snow,stone,scree]=await Promise.all([material(snowD,snowN,.62,.82),material(rockD,rockN,1.4,1.05),material(trailD,trailN,.67,.88)])
 const kit=extract?null:await campKit(),crowd=extract?null:await crowdKit(kit),figure=crowd?.figure
 const survey=await new GLTFLoader().parseAsync(await bytes(boulder),'')
 assets.Boulder=survey.scene.children[0].geometry
 const [map,normalMap,orm]=await Promise.all([boulderD,boulderN,boulderA].map(src=>tex(src,1)))
 for(const m of [map,normalMap,orm])m.flipY=false
 map.colorSpace=T.SRGBColorSpace
 const block=new T.MeshStandardMaterial({map,normalMap,aoMap:orm,roughnessMap:orm,color:0xdfe4ed,normalScale:new T.Vector2(.92,.92)})
 const grid=new Uint16Array(Uint8Array.from(atob(window.GRID),c=>c.charCodeAt()).buffer)
 const mountains=await mountainsFrom(grid,renderer,noise,stone.map,stone.normalMap)
 far.add(mountains,sky)
 stone.color.setRGB(2.9,2.9,3.1);scree.color.setRGB(1.31,1.32,1.36)
 const cliff=snow.clone();cliff.normalScale.setScalar(1.52);cliff.color.setRGB(.83,1.06,1.18)
 const faults=fractureField()
 const lip={value:-100},iceSun={value:new T.Vector4(0,1,0,0)};mineral(cliff,true,noise,faults,lip,iceSun);mineral(stone,false,noise)
 snowpack(snow,noise)
 const sheet=cliff.clone()
 mineral(sheet,true,noise,faults,lip,iceSun,true)
 const rig=field.scene.getObjectByName('ClimberRig')
 field.scene.traverse(m=>{if(m.isMesh){assets[m.name]=m.geometry;surface(m.geometry)}})
 for(let i=0;i<4;i++)assets['CalfScan'+i]=iceScan(i)
 sameFingers(assets.Pole,assets.Mitten)
 assets.Tooth=flake(-1)
 for(let i=0;i<4;i++)assets['Flake'+i]=flake(i)
 for(let i=0;i<8;i++)assets['Calf'+i]=calvedBlock(i)
 const shell=fabric.clone();shell.bumpScale=.003;shell.roughness=.57;shell.map=noise.clone();shell.map.repeat.setScalar(14);shell.map.needsUpdate=true;shell.bumpMap=null; shell.normalMap=await tex(leatherN,6);shell.normalScale.setScalar(.67);shell.roughnessMap=await tex(leatherR,6);shell.roughness=1.25
 const veilMesh=veil(noise),frost={value:0},haloMat=halo(),flagMat=translucent(new T.MeshStandardMaterial({color:0xe04a14,side:T.DoubleSide,roughness:.8}),.6)
 const linen=fabric.clone();linen.bumpScale=.001;linen.roughness=1;translucent(linen,.7)
 hands.add(veilMesh);finishKit(shell,noise,frost)
 const ledgeFloor=stone.clone();mineral(ledgeFloor,false,noise)
 const gi=radiance(density)
 for(const mat of [cliff,sheet,snow,scree,stone,ledgeFloor,block,fabric,...(kit?[kit.tent,kit.gear,...crowd.materials]:[])])gi.bind(mat,false,[sheet,snow,scree,ledgeFloor].includes(mat))
 gi.bind(shell,true)
 const straps=[lanyard(scene,1),lanyard(scene,-1)],tent=await tentScene(),risk=hazards(),mess=extract?null:await diningScene(crowd)
 let flags=[],plant,sample
 let axe=mesh(hands,assets.Axe,shell),left=mesh(hands,assets.Axe,shell)
 left.scale.x=-1
 const sleeves=[axe,left].map((hand,i)=>sleeveRig(hand,assets.Sleeve,shell,i?-1:1))
 function equip(hand,geometry){
   if(hand.geometry===geometry)return
   hand.geometry=geometry;hand.userData.elbow=null
   hand.updateMorphTargets()
 }
 let trail=new T.Group(),cans=[],stones=[];scene.add(trail)
 let back_=0,solo=false
 // Only on the solo climb: the ground across the joins, the way of the far view, the local slope and share of wall.
 let chain=null,trip=null,incl=0,wall=0
 let side,t,len,loc,slope,mid,curve,distance,height,ground,origin,heading,sceneSeed,ice,rock,exposed
 const groupMat=braided(new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.62}))
 // The player: the same rigged body as everybody else. It is seen when looking
 // down, and it casts the shadow.
 const me=extract?null:figure('red',scene),mine=me?.own()
 if(me){mine.poles(false);gi.bind(mine.material,false,false)}
 // What each hand holds: a place on the rope, a rung of the ladder, the axe in the snow.
 const holding=[axe,left].map((hand,i)=>({hand,a:i?-1:1,rope:ropeHand(),rung:{i:-1,u:1,p:new V(),from:new V()},pick:{u:1,on:false,p:new V(),from:new V(),n:new V(0,1,0)},mode:''}))
 let rope=null,rails=[],rungs=[]
 const walk={phase:0,x:null,z:0,turn:0,up:{L:false,R:false}}
 const sign=new T.MeshBasicMaterial({color:new C(5.2,3.9,1.9)})
 haloMat.color.setRGB(2.4,2,1.4);haloMat.fog=false
 let windLevel=0,lastTime=0,stride=0,lamps,team,flakes,peak,lane,free,solids=[],eyeY=null,sink=0,places=[],ice2=null,stood=null
 function load(s){
 solo=!!s.solo;flags=[];scene.remove(trail)
 trail.traverse(o=>{if(o.isSkinnedMesh)o.skeleton.dispose();if(o.isInstancedMesh)o.dispose();if(o.geometry&&!o.isSprite&&!Object.values(assets).includes(o.geometry))o.geometry.dispose();if(o.isPoints)o.material.dispose()})
 trail=new T.Group();scene.add(trail)
 side=s.side;[, , , , loc,len,t]=seg(s)
 rope=null;rails=[];rungs=[];for(const q of holding){q.rope.drop();q.rung.i=-1;q.rung.u=1;q.pick.on=false;q.mode=''}
 sceneSeed=loc*217+533;solids=[];places=[];eyeY=null;ice2=stood=null
 const g=extract?{lane:()=>0,cracks:[],finds:[]}:routeOf(s);lane=g.lane;free=!!openGround[t]
 chain=solo&&s.place?.track?link(s):null;trip=null
 let rand=random(sceneSeed),rng=(a,b)=>a+(b-a)*rand()
 peak=s.i===routesLast(s.side);mid=len/2;ice=['glacier','bridge','wall'].includes(t);exposed=['ladder','wind','ridge','night','cornice'].includes(t);rock=t==='camp'||t==='ladder'||t==='night'
 slope=steepness[t];incl=slope;wall=t==='wall'?1:0
 const special=d=>clamp(d-mid+6,0,12)
 curve=chain?chain.curve:d=>middle(t,d)
 distance=d=>t==='ladder'?d-.9*special(d):d
 height=chain?chain.height:d=>d*slope-(peak?Math.max(0,d-len+2)*.34+Math.max(0,d-len-1)*1.25:0)+(t==='ladder'?(.995-slope)*special(d):t==='bridge'?-slope*special(d):.17*sin(d*.28)+.069*cos(d*.58))
 // A trench trodden by everyone who went before, with loose snow at its edges.
 const trodden=t==='bowl'&&!extract?(x,d)=>{const xt=x-lane(clamp(d,0,len)),step=Math.round(d/.5),heel=step%2?.16:-.16
  return .05*Math.exp(-((abs(xt)-.82)**2)/.06)-.085*Math.exp(-(xt*xt)/.30)-.03*Math.exp(-((xt-heel)**2/.012+(d-step*.5)**2/.02))+.05*ease(1,3,abs(xt))*sin(x*2.1+d*1.3)*cos(d*.7-x)}:null
 ground=chain?chain.ground:(x,d)=>{
 let a=Math.abs(x),margin=Math.max(0,a-(exposed?1.12:2.25)),ripples=(.29*sin(x*1.5+d*.82)+.14*sin(3*x-d*1.36)+.075*cos(x*9+d*4.35)+.04*sin(24*x-d*8))
 let outside=exposed?(x>0?-margin*1.75:margin*(t==='ridge'?-.95:1.22)):margin*(.07+.065*cos(d*.17))
 if(peak)outside=T.MathUtils.lerp(outside,-Math.max(0,a-2)*1.6,clamp((d-len+16)/7,0,1));return height(d)+outside+(trodden?trodden(x,d):0)+ripples*Math.min(1,a*.31+.085)
 }
 // The own tent stands on a shelf dug into the slope, on its upper side.
 const dug=solo&&s.tentAt!==undefined&&!s.camp?{x:-2.7,d:s.tentAt}:null
 if(dug){const raw=ground;dug.y=raw(-1.7,dug.d);ground=(x,d)=>{const r=Math.hypot(x-dug.x,d-dug.d);return r>3?raw(x,d):T.MathUtils.lerp(dug.y,raw(x,d),T.MathUtils.smoothstep(r,1.55,3))}}
 lip.value=t==='bridge'?height(mid): -100
 let track=window.ROUTES[side].paths.flat();origin=track[loc];let next=track[Math.min(track.length-1,loc+18)]
 heading=Math.atan2(next[0]-origin[0],origin[1]-next[1]);let heading_=null,alt_=s.place?.alt
 if(chain)trip=journey(s,mountains);if(trip){origin=trip.from;heading=heading_=trip.at(s.d).yaw}
 // Center a perspective view at each surveyed section. Keep real east/north and vertical units.
 let y0=peak?8848.86:mountains.height(origin)+70;back_=heading_===null?heading:heading_
 mountains.position.set(-origin[0],-y0-30,-origin[1]);mountains.view(origin,trip?.to);mountains.beyond(origin&&seg(s)[3]>7000)
 const start=-42,stop=len+53
 const camps=s.camp&&!s.push
 let pos=[],cols=[],tris=[],uv=[],width=65
 for(let j=0;j<=(stop-start)*4;j++){
 let d=start+j*.25
 for(let i=0;i<width;i++){
 let x=(i-32)/8;x*=1+Math.pow(abs(x)/3,5)
 let k=pos.length/3,xt=x-(free?lane(clamp(d,0,len)):0)
 let h=ground(x,d)
 if(chain)h+=chain.bank(x,d)
 else if(ice){
   const bank=clamp((abs(xt)-.46)*1.1,0,1)
   h+=bank*(.101+.126*sin(x*3+d*.92)+.079*cos(4.7*x+d*2.5))
   // Broken crust beside the packed track and staggered depressions underfoot.
   const step=Math.round(d/.5),heel=step%2?.154:-.154
   if(!solo)h-=.036*Math.exp(-((xt-heel)**2/.012+(d-step*.5)**2/.019))
   h+=.065*bank*abs(sin(x*13+d*7)*cos(d*1.64+x))
 }
 if(t==='bridge'&&abs(d-mid)<5.94+.54*sin(x*2.3+d)*Math.min(1,abs(x)))h-=14+1.1*cos(x*3)
 if(t==='ladder'&&abs(d-mid)<6.01&&x>.3)h-=special(d)
 pos.push(x+curve(d),h,-distance(d));uv.push(xt*.58,d*.56)
 let mix=chain?chain.tint(x,d,i):clamp((rock?.7:.025)+.25*sin(d*.35+x)*cos(d*.89-x*.7)+rng(-.08,.08)+(exposed?Math.min(1,abs(x)*.2):0),0,1)
 if(!chain&&!rock)mix=clamp((mix-(exposed?.56:.34))*(exposed?1.5:.5),0,.8)
 if(t==='bridge'&&abs(d-mid)<6)mix=.05
 let col=(chain?new C(0xffffff).lerp(new C(0xeaf6ff),chain.cold(d)):new C(ice?0xeaf6ff:0xffffff)).lerp(new C(0x655d53),mix)
 if(t==='bridge'&&h<height(d)-5)col.set(0x041727)
 if(!solo&&abs(xt)<.44)col.multiplyScalar(rock?.87+.06*sin(d*10):.95+.03*sin(d*10))
 cols.push(col.r,col.g,col.b)
 if(j&&i)tris.push(k-width-1,k-width,k,k,k-1,k-width-1)
 }}
 let terrain=new T.BufferGeometry()
 terrain.setAttribute('position',new T.Float32BufferAttribute(pos,3));terrain.setAttribute('color',new T.Float32BufferAttribute(cols,3));terrain.setIndex(tris);terrain.computeVertexNormals()
 terrain.setAttribute("uv",new T.Float32BufferAttribute(uv,2))
 // Project abrupt rock cuts and crevasse walls on their dominant plane.
 if(t==='ladder'||t==='bridge'){
 const indexed=terrain
 terrain=indexed.toNonIndexed();indexed.dispose()
 const p=terrain.attributes.position,st=terrain.attributes.uv
 const a=new V(),b=new V(),c=new V()
 for(let i=0;i<p.count;i+=3){
 a.fromBufferAttribute(p,i);b.fromBufferAttribute(p,i+1);c.fromBufferAttribute(p,i+2)
 const n=b.sub(a).cross(c.sub(a))
 if(abs(n.y)*2>=Math.max(abs(n.x),abs(n.z)))continue
 for(let j=i;j<i+3;j++)st.setXY(j,(abs(n.x)>abs(n.z)?p.getZ(j):p.getX(j))*.58,p.getY(j)*.56)
 }
 }
 let floorMesh=mesh(trail,terrain,t==='camp'?scree:t==='ladder'?ledgeFloor:snow);floorMesh.userData.reflector='trail';floorMesh.receiveShadow=true;floorMesh.castShadow=true
 sample=groundSampler(pos,width,start);plant=polePair(sample)
 // Bake obscured skylight into the trail under the individual ice blocks.
 const contact=ice||chain?.all.some(q=>q.ice)?new Float32Array(pos.length/3):null
 const batches={},dummy=new T.Object3D()
 const spans={}
 function reach(name,x,d,y,w,h,b){
  const geo=assets[name];if(!geo||extract)return
  const q=spans[name]??=(geo.computeBoundingBox(),geo.boundingBox),top=y+height(d)+q.max.y*h-ground(x,d)
  if(top<.5)return
  const r=.36*((q.max.x-q.min.x)*w+(q.max.z-q.min.z)*b)/2+.05;if(r>.2&&abs(x)-r<15)solids.push([x+curve(d),-d,r])
 }
 function put(name,x,d,y,w,h,b,rot=0,rx=0,rz=0){
 // Blocks in the way go under the snow: the baked light of the ice counts every one.
 if(dug&&name!=='Dome'&&Math.hypot(x-dug.x,d-dug.d)<1.7+.8*Math.max(w,b))y-=9
 // Keep the flagged route and the places of the camp clear.
 if(free&&!extract&&d>0&&d<len&&/Calf|Flake|Boulder|Stone|Serac/.test(name)&&!(t==='bridge'&&abs(d-mid)<7.5)){
  const c=lane(d);if(abs(x)<7)x+=c*(1-ease(3,7,abs(x)))
  const gap=.75+.8*Math.max(w,b);if(w>.3&&abs(x-c)<gap)x=c+(x<c?-gap:gap)
  if(t==='camp'&&w>.3&&d<33&&abs(x)<14&&d>12)x=(x<0?-1:1)*(15+abs(x)*.5)
 }
 reach(name,x,d,y,w,h,b)
 if(contact&&name.startsWith('Calf')&&w>.17&&y>-.8){
 const radius=1.45*Math.max(w,b)
 const lo=Math.max(0,Math.floor((d-radius-start)*4)),hi=Math.min((stop-start)*4,Math.ceil((d+radius-start)*4))
 const cx=x+curve(d)
 for(let j=lo;j<=hi;j++)for(let k=j*width;k<(j+1)*width;k++){
 const r=((pos[3*k]-cx)**2+(pos[3*k+2]+d)**2)/(radius*radius)
 if(r<1)contact[k]=Math.max(contact[k],.63*(1-r)**2)
 }
 }
 dummy.position.set(x+curve(d),height(d)+y,-distance(d));dummy.scale.set(w,h,b);dummy.rotation.set(rx,rot,rz);dummy.updateMatrix()
 ;(batches[name]??=[]).push(dummy.matrix.clone())
 }
 // The same stones for one of the sections of the climb, wherever it is loaded. The own
 // ones keep their places in the list, as the light of the ice was computed for each.
 const guests={}
 function lay(q){
  let k=0
  return (name,x,e,y,w,h,b,rot=0,rx=0,rz=0)=>{
   const d=e+q.off,here=chain.keep(q,d,k++)&&d>-41&&d<len+52&&x>-18&&x<(q.t==='wall'?15:18)
   if(q.own){if(here)put(name,x,d,y,w,h,b,rot,rx,rz);else{(batches[name]??=[]).push(new T.Matrix4().makeScale(0,0,0).setPosition(0,-900,0))}return}
   const list=guests[q.key+'/'+name]??={q,name,count:0,at:[]},i=list.count++;if(!here)return
   dummy.position.set(x+curve(d),height(d)+y,-d);dummy.scale.set(w,h,b);dummy.rotation.set(rx,rot,rz);dummy.updateMatrix();list.at.push([i,dummy.matrix.clone()])
  }
 }
 let plastic=[]
 function pipe(a,b,r,col,n=7){
 let geo=new T.CylinderGeometry(r,r,a.distanceTo(b),n,1,true).toNonIndexed()
 for(let k=0,q=geo.attributes.uv,l=a.distanceTo(b);k<q.count;k++)q.setY(k,q.getY(k)*l)
 geo.applyQuaternion(new T.Quaternion().setFromUnitVectors(new V(0,1,0),b.clone().sub(a).normalize()))
 geo.translate(...a.clone().lerp(b,.5).toArray())
 let color=new C(col),ar=[]
 for(let k=0;k<geo.attributes.position.count;k++)ar.push(color.r,color.g,color.b)
 geo.setAttribute('color',new T.Float32BufferAttribute(ar,3));plastic.push(geo)
 }
 const p=(x,d,y=0)=>new V(curve(d)+x,height(d)+y,-distance(d))
 function flag(x,d,large=false){
 if(solo)return
 let here=p(x,d,ground(x,d)-height(d)-.21),pole=here.clone().add(new V(0,large?2.49:1.87,0))
 pipe(here,pole,.019,0x383c43)
 flags.push(pennant(pole,trail,flagMat,flags.length))
 }
 for(let d=4;d<len;d+=10)if((abs(d-mid)>7||!['bridge','ladder'].includes(t))&&!(peak&&d>len-6))flag((free?lane(d):0)-.96,d)
 flag(-.82,len,true)
 // Everything lying about on one section. The names are those of the whole load.
 const strew=(t,ice,rock,exposed,peak,len,mid,put,ground,height)=>{
 for(let j=0;j<600;j++){
 let d=rng(-16,len+18),x=rng(.54,10)*(rand()<.5?1:-1)
 if(abs(d-mid)<6.3&&['bridge','ladder'].includes(t))continue
 let a=(.035+rand()**3*.27)*(rock?1.3:.48)
 put(ice?'Calf'+(5+j%3):'Stone'+j%3,x,d,ground(x,d)-height(d),a,a*.6,a*.81,rng(0,6))
 }
 for(let j=0;j<180;j++){
 let x=(j%2?1:-1)*rng(4.8,33),d=rng(-18,len+22)
 if(t==='bridge'&&abs(x)<21)continue
 if(peak&&d>len-18||exposed&&x>0||!ice&&t==='bowl'||t==='camp'&&d<24||t==='ridge'&&abs(x)>12)continue
 let h=ice?rng(1,9):rng(.65,3.8)
 let w=Math.min(abs(x)*.56,rng(1.4,5))
 if(t==='camp'){h*=.4;w=Math.min(w,h*1.6)}
 if(t==='wind')h*=.5
 if(t==='wall'&&x>0)h*=.24
 if(t==='wall'&&x<0&&d<67)h*=1.35
 put(ice&&abs(x)<13&&j%3!==1?'CalfScan'+j%4:(ice?'Serac':t==='camp'?'Stone':'Ledge')+j%3,x,d,ground(x,d)-height(d)-.48,w,h,w*.95,rng(-1,1),rng(-.17,.17),rng(-.14,.14))
 }
 if(!ice&&t!=='bowl')for(let j=0;j<20;j++){
 const d=(j+.5)*len/20
 if((t==='ladder'&&abs(d-mid)<7)||peak&&d>len-14||t==='camp'&&d<14&&j%2)continue
 const a=rng(.48,1.56),x=(exposed||j%2?-1:1)*(a+1.15+rng(0,.65))
 put('Boulder',x,d,ground(x,d)-height(d)-a*.33,a,a*rng(.6,1.36),a*.87,rng(-3,3),rng(-.24,.19),rng(-.38,.36))
 }
 }
 if(!chain)strew(t,ice,rock,exposed,peak,len,mid,put,ground,height)
 else{
  const own=rand
  for(const q of [chain.me,...chain.all.filter(q=>!q.own)]){
   rand=random(q.after)
   const put_=lay(q),ground_=(x,d)=>ground(x,d+q.off),height_=d=>height(d+q.off)
   strew(q.t,q.ice,q.rock,q.exposed,q.peak,q.len,q.mid,put_,ground_,height_);if(q.ice)rubble(put_,rng,q.t,q.len,ground_,height_)
  }
  rand=own
 }
 if(t==='bridge'){
   // The corridor bends with the flags, with a pocket at everything worth finding.
   const shift=(x,d)=>free?lane(clamp(d,0,len))*(1-ease(3,7,abs(x))):0
   const geo=icefall(rng,height,len,(x,d)=>g.finds.some(f=>x*(f.x-lane(f.d))>0&&abs(d-f.d)<1.9&&abs(x)<abs(f.x)+1.4)),q=geo.attributes.position
   for(let i=0;i<q.count;i++)q.setX(i,q.getX(i)+shift(q.getX(i),-q.getZ(i)))
   geo.computeVertexNormals();if(free&&!extract)ice2=standing(geo,geo.userData.bankStart)
   const fall=mesh(trail,geo,sheet)
   fall.receiveShadow=fall.castShadow=true;fall.userData.reflector='fall'
 }
 if(ice&&!chain)rubble(put,rng,t,len,ground,height)
 if(t==='bridge'||t==='ladder'){
 for(let n=0;n<4;n++)put('Bridge',0,mid-4.5+3*n,.12,1,1,1,0,t==='bridge'?0:1.47)
 for(let a of [-1,1]){
 for(let k=-1;k<=1;k+=2){const e=mid+k*(t==='bridge'?6.8:k>0?6.9:6);pipe(p(.56*a,e,-.45),p(.56*a,e,1.04),.027,0x313e53)}
 if(!extract&&t==='bridge')rails[a>0?0:1]=ropeLine(trail,groupMat,[-6.8,6.8].map(k=>({d:mid+k,p:p(.56*a,mid+k,.98)})),{radius:.009,color:[.89,.1,.007],sag:.09})
 if(t==='bridge')for(let j=0;j<8;j++){let d=rng(mid-5.6,mid+5.6)
 put('Serac'+j%3,a*rng(2.2,4),d,-6,1.1,rng(3.7,5.1),1.24,rng(0,3))}
 }
 if(t==='ladder')for(let i=0;i<24;i++){
 let d=mid+5.98
 put('Ledge'+i%3,2.05+i%4*.95,d,-2.45-Math.floor(i/4)*1.95-i%4*1.65,.92,1.5,.89,rng(-.4,.4))
 }
 if(t==='ladder')for(let i=0;i<15;i++)put('Ledge'+i%3,-2.65,mid-5+i*.73,-.3,1.38,1.6,1.6,rng(-.3,.3))
 }
 if(!solo&&(exposed||t==='wall')){
 // The fixed rope runs from picket to picket. On the ladder it hangs down the wall.
 const {from,to}=roped(t,len,peak),y=t==='wall'?.74:.92,over=o=>{const v=p(o*.56,mid+6,.34);v.z+=.13;return v}
 const knots=[]
 for(let d=from;d<=to;d+=6){
  if(t==='ladder'&&abs(d-mid)<7.5)continue
  knots.push({d,p:p(-ROPE,d,y)})
  pipe(p(-ROPE,d,-.3),p(-ROPE,d,y+.07),.019,0x374855);pipe(p(-ROPE,d,y-.035),p(-ROPE,d,y+.035),.031,0xf8ac18)
 }
 if(t==='ladder'){
  const down=o=>[{d:mid-6,p:p(o*.56,mid-6,.98)},{d:mid+6,p:over(o)},{d:mid+6.9,p:p(o*.56,mid+6.9,.95)}]
  knots.push(...down(-1));knots.sort((a,b)=>a.d-b.d);if(!extract)rails[0]=ropeLine(trail,groupMat,down(1),{radius:.009,color:[.89,.1,.007],sag:0})
  const lean=new T.Euler(1.47,0,0);for(let n=0;n<4;n++)for(let i=0;i<10;i++)rungs.push(new V(0,.004,1.35-.3*i).applyEuler(lean).add(p(0,mid-4.5+3*n,.12)))
 }
 if(!extract)rope=ropeLine(trail,groupMat,knots,{sag:t==='ladder'?.02:.05})
 }
 for(let [d] of feature(s))if(t!=='ladder')flag((free?lane(d):0)+.86,d)
 function camp(d,count){
 if(solo)return
 for(let i=0;i<count;i++){
 let x=(i%2?1:-1)*(3.45+floor(i/6)*4),u=d+floor((i%6)/2)*4
 put('Dome',x,u,ground(x,u)-height(u)-.25,1,1,1,x>0?-1.2:1.2);if(!extract)solids.push([x+curve(u),-u,1.28])}
 }
 // The one tent of a solo climb, left behind on the way to the top.
 if(dug){put('Dome',dug.x,dug.d,dug.y-height(dug.d)-.14,.8,.8,.8,1.2);if(!extract)solids.push([dug.x+curve(dug.d),-dug.d,1.05])}
 if(t==='camp')camp(2,16)
 if(t==='night')camp(-3,2)
 if(!extract&&!solo&&s.i&&s.i<5)camp(-2.6,exposed?2:4)
 if(!extract&&!solo&&s.i<=5){
  const other=random(sceneSeed+91),range=(a,b)=>a+(b-a)*other(),lay=(x,d)=>p(x,d,ground(x,d)-height(d))
  const level=(x,d)=>{const n=new V(ground(x+.35,d)-ground(x-.35,d),0,-(ground(x,d+.35)-ground(x,d-.35)));return new V(-n.x/.7,1,-n.z/.7).normalize()}
  campGear(kit,range,lay,level,t==='camp',o=>solids.push(o)).forEach((g,i)=>{const o=mesh(trail,g,i?kit.tent:kit.gear);o.castShadow=o.receiveShadow=true})
  if(t==='camp'){
   const cairn=new T.InstancedMesh(kit.far.Stone,block,130),q=new T.Object3D()
   for(let i=0;i<130;i++){const k=i/130,a=i*2.4,r=1.2*(1-k)*(.72+.35*other()),b=range(.13,.27)*(1-.35*k);q.position.copy(lay(4.9+r*Math.cos(a),12.2+r*Math.sin(a)));q.position.y+=k*1.5+.03;q.scale.set(b*1.2,b*.72,b);q.rotation.set(range(-.3,.3),range(0,6),range(-.3,.3));q.updateMatrix();cairn.setMatrixAt(i,q.matrix)}
   cairn.castShadow=cairn.receiveShadow=true;trail.add(cairn)
   solids.push([curve(12.2)+4.9,-12.2,1.15]);const top=lay(4.9,12.2);top.y+=2.5;pipe(lay(4.9,12.2),top,.03,0x645444)
   const small=[]
   for(let k=0;k<6;k++){
    const a=k*1.047+.3,far=lay(4.9+7.5*Math.cos(a),12.2+7.5*Math.sin(a));far.y+=.1
    let from=top
    for(let i=1;i<=18;i++){const v=i/18,to=top.clone().lerp(far,v);to.y-=1.15*Math.sin(Math.PI*v)*.55;pipe(from,to,.006,0x434344,4)
     if(i>1)small.push({n:i+k*7,a:from,b:to,color:[0x194a9a,0xe5e2d5,0xd33e21,0x107451,0xe7b31c][i%5]})
     from=to}
   }
   flags.push(bunting(trail,linen,small))
   practice(lay)
  }else places.push({id:'tent',x:curve(1.2)-1.9,z:-1.2,r:1.6,label:'进入自己的帐篷'},{id:'gate',x:curve(11),z:-11,r:2,label:'离开营地，继续上山'})
 }
 // Practice wall and ladder, and the table for games.
 function practice(lay){
  const one=(geo,mat,x,d,y,sx,sy,sz,ry=0,rx=0,rz=0)=>{const m=mesh(trail,geo,mat),q=lay(x,d);m.position.set(q.x,q.y+y,q.z);m.scale.set(sx,sy,sz);m.rotation.set(rx,ry,rz);m.castShadow=m.receiveShadow=true;return m}
  const wall=[[7.6,18.6,2.3,3.6,1.5,.4,'CalfScan1'],[9.3,17.5,1.6,2.7,1.6,1.3,'CalfScan2'],[6.3,20.2,1.3,2.2,1.5,2.2,'CalfScan0']]
  for(const [x,d,w,h,b,ry,n] of wall){one(assets[n],cliff,x,d,-.5,w,h,b,ry);solids.push([curve(d)+x,-d,.62*w])}
  for(const d of [21.4,25.0]){one(assets.Boulder,block,3.6,d,-.25,.95,.72,.8,d);solids.push([curve(d)+3.6,-d,.62])}
  one(assets.Bridge,fabric,3.6,23.2,.46,1,1,1.15)
  const box=(x,d,ry)=>{one(kit.shapes.Case,kit.gear,x,d,-.01,1,1,1,ry);solids.push([curve(d)+x,-d,.36])}
  box(2.35,15.4,.5);box(-2.6,24.4,.2)
  const tin=new T.MeshStandardMaterial({color:0xb9402c,roughness:.38,metalness:.55}),top=lay(-2.6,24.4);cans=[]
  for(const [x,y] of [[-.13,0],[0,0],[.13,0],[-.065,1],[.065,1],[0,2]]){const m=mesh(trail,new T.CylinderGeometry(.052,.052,.125,20),tin);m.castShadow=m.receiveShadow=true;m.userData.home=new V(top.x+x,top.y+.40+.0625+y*.126,top.z);m.position.copy(m.userData.home);cans.push(m)}
  const spot=(id,x,d,r,label)=>places.push({id,x:curve(d)+x,z:-d,r,label})
  spot('tent',-2.0,1.6,1.3,'进入自己的帐篷');spot('mess',-3.9,15.6,1.7,'进入餐厅帐篷');spot('store',2.0,9.2,1.4,'查看营地物资');spot('cairn',3.5,12.2,1.5,'在经幡塔前献哈达');spot('ice',6.0,17.0,1.9,'练习攀冰');spot('ladder',3.6,20.4,1.5,'练习走横梯');spot('board',1.6,15.6,1.2,'下虎羊棋');spot('throw',-1.6,19.6,1.6,'扔石子打罐子');spot('medic',6.0,22.8,1.7,'测血氧，练习呼吸');spot('gate',0,31,2.2,'离开大本营')
 }
 if(s.i<=4)camp(len+1,4)
 if(!solo&&(t==='camp'||s.i===routesLast(side))){
 // On the summit the line hangs above the view, not across it.
 let d=t==='camp'?8:len+1.9,lift=t==='camp'?0:.95
 for(let a of [-1,1])pipe(p(3*a,d,-5),p(3*a,d,3.2+lift),.036,0x645444)
 let last=p(-3,d,3.15+lift)
 for(let i=0;i<24;i++){
 let x=-3+(i+1)*.25,y=2.64+lift+.51*(x/3)**2
 let pt=p(x,d,y);pipe(last,pt,.009,0x434344)
 flags.push(clothLine(trail,linen,i,last,pt,[0xd33e21,0x194a9a,0xe7b31c,0x107451,0xe5e2d5][i%5]))
 last=pt}
 }
 if(contact){
 const attr=terrain.attributes.color
 const indexed=terrain.index!==null
 for(let j=0;j<attr.count;j++){
 const ao=contact[indexed?j:tris[j]]
 attr.setXYZ(j,attr.getX(j)*(1-ao),attr.getY(j)*(1-.94*ao),attr.getZ(j)*(1-.8*ao))
 }
 }
 skyBake(pos,width,chain?{...batches,...Object.fromEntries(Object.entries(guests).map(([k,g])=>[k,g.at.map(a=>a[1])]))}:batches,terrain,tris,ice)
 if(plastic.length){let merged=mergeGeometries(plastic);let z=mesh(trail,merged,groupMat);z.castShadow=true;plastic.forEach(g=>g.dispose())}
 for(let [name,batch] of Object.entries(batches)){
 const real=name==='Dome'&&kit
 if(real){
  // Only tents beside the path are close enough to need the full mesh.
  const at=new V(),d0=s.d,far=batch.filter(a=>Math.abs(-at.setFromMatrixPosition(a).z-distance(d0))>(lite?3:6.5))
  batch=batch.filter(a=>!far.includes(a))
  if(far.length){const f=new T.InstancedMesh(kit.far.CampTent,kit.tent,far.length);far.forEach((a,i)=>f.setMatrixAt(i,a));f.castShadow=f.receiveShadow=true;f.userData.reflector=4;trail.add(f)}
  if(!batch.length)continue
 }
 let m=new T.InstancedMesh(real?kit.shapes.CampTent:assets[name],real?kit.tent:name==='Boulder'?block:/Ledge|Stone/.test(name)?stone:/Serac|Calf|Flake|Tooth/.test(name)?cliff:fabric,batch.length)
 m.userData.reflector=name==='Bridge'?5:name==='Dome'?4:m.material===cliff?2:3
 batch.forEach((a,i)=>m.setMatrixAt(i,a));m.castShadow=m.receiveShadow=true;trail.add(m)
 }
 const icy={}
 for(const g of Object.values(guests)){
  if(!g.at.length){if(/Serac|Calf|Flake/.test(g.name)&&!g.q.rocks)(icy[g.q.key]??=[]).push(null);continue}
  const m=new T.InstancedMesh(assets[g.name],g.name==='Boulder'?block:/Ledge|Stone/.test(g.name)?stone:cliff,g.at.length)
  g.at.forEach(([,a],i)=>m.setMatrixAt(i,a));m.castShadow=m.receiveShadow=true;trail.add(m)
  if(m.material===cliff){if(g.q.rocks)petrify(m,g.count);else (icy[g.q.key]??=[]).push({mesh:m,count:g.count,at:g.at.map(a=>a[0])})}
 }
 const axis=new V(0,1,0)
 const solar=peak&&!solo?new V(-.3,.088,-.96):new V(-.65,.42,-.61).applyAxisAngle(axis,heading)
 if(!extract)mountains.cast(solar.clone().normalize().applyAxisAngle(axis,-back_))
 if(extract)return extract(trail,t==='ladder'?(slope*len+(.995-slope)*12)/(len-10.8):slope,solar.normalize(),t,Array.from({length:16},(_,i)=>{
   const z=i*6.5
   const d=t==='ladder'?z+.9*clamp((z-mid+6)*10,0,12):z
   return [curve(d),height(d)+1.63,-distance(d)]
 }))
 gi.load(trail,t==='ladder'?(slope*len+(.995-slope)*12)/(len-10.8):slope,solar.normalize(),rock,side+s.i,tris,chain&&{width,icy,share:chain.share,all:chain.all.map(q=>({key:q.key,off:q.off,own:q.own,q})),start})
 // A couloir high on the face has rock walls, not seracs: the same places, other stones.
 if(solo&&s.place?.rock)for(const m of [...trail.children])if(m.isInstancedMesh&&m.userData.reflector===2)petrify(m)
 function petrify(m,all=m.count){
  m.visible=false;const big=new T.Box3().setFromBufferAttribute(m.geometry.attributes.position).getSize(new V()).y
  const n=new T.InstancedMesh(assets['Ledge'+all%3],stone,m.count),q=new T.Matrix4(),pos=new V(),rot=new T.Quaternion(),size=new V(),own=new T.Box3().setFromBufferAttribute(n.geometry.attributes.position).getSize(new V()).y
  for(let i=0;i<m.count;i++){m.getMatrixAt(i,q);q.decompose(pos,rot,size);const k=big/own,near=Math.abs(pos.x-curve(-pos.z));if(size.y*big<.5)size.setScalar(0);else size.set(size.x*k*1.25,size.y*k*.8,size.z*k*1.25);pos.y-=.25*size.y*own;n.setMatrixAt(i,q.compose(pos,rot,size))}
  n.castShadow=n.receiveShadow=true;trail.add(n)
 }
 const floorAt=(X,Z)=>sample(X,Z)
 team=company({figure,trail,kit,t,len,mid,rope,peak,lane:d=>free?lane(clamp(d,0,len)):0,curve,ground:floorAt,s})
 for(const p of team.queue){p.lamp=mesh(trail,new T.SphereGeometry(.026,10,8),sign);const glow=new T.Sprite(haloMat);glow.scale.setScalar(.62);glow.position.z=.11;p.lamp.add(glow)}
 team.avoid((x,z,r,self)=>push(x,z,r,self))
 for(const f of g.finds){const [X,Z]=push(f.x+curve(f.d),-f.d,.7);f.d=clamp(-Z,2,len-2);f.x=X-curve(f.d)}
 risk.load({trail,g,t,sample,curve,kit,block,ice:cliff,assets,stone,s});stones=[]
 lamps=mesh(trail,new T.SphereGeometry(.16,9,8),sign)
 flakes=squall(rand);trail.add(flakes)
 stride=0;if(!s.soft)windLevel=weather(s,t,gust(s));lastTime=s.time;shade=0;if(!s.soft)film.reset()
 }
 function routesLast(side){return side==='N'?8:7}
 // Keep a body of radius r out of tents, rocks, ice and other people.
 function push(X,Z,r,self,people){
  for(let n=0;n<2;n++){
   for(const o of solids){
    if(o.box){
     const [cx,cz,a,hw,hl]=o.box,dx=X-cx,dz=Z-cz,u=dx*cos(a)-dz*sin(a),v=dx*sin(a)+dz*cos(a),pu=hw+r-abs(u),pv=hl+r-abs(v)
     if(pu>0&&pv>0){if(pu<pv){const k=Math.sign(u||1)*pu;X+=k*cos(a);Z-=k*sin(a)}else{const k=Math.sign(v||1)*pv;X+=k*sin(a);Z+=k*cos(a)}}
     continue
    }
    const dx=X-o[0],dz=Z-o[1],m=o[2]+r;if(abs(dx)>m||abs(dz)>m)continue
    const q=Math.hypot(dx,dz)||.001;if(q<m){X=o[0]+dx/q*m;Z=o[1]+dz/q*m}
   }
   // People are walked around, never into: the push also turns a little to the side.
   if(people)for(const o of people){const dx=X-o[0],dz=Z-o[1],m=o[2]+r,q=Math.hypot(dx,dz)||.001;if(q<m){const u=(dx>=0?1:-1)*(dz>=0?1:-1)*-.045,c=cos(u),n=sin(u);X=o[0]+(dx*c-dz*n)/q*m;Z=o[1]+(dx*n+dz*c)/q*m}}
  }
  return [X,Z]
 }
 // Where the ice of the icefall stands too high to step on: one flag per 20 cm.
 function standing(geo,count){
  const p=geo.attributes.position,ix=geo.index,X0=-13,D0=-2,S=5,w=26*S,h=Math.ceil((len+4)*S),map=new Uint8Array(w*h),a=new V(),b=new V(),c=new V(),e=new V()
  for(let i=0;i<count;i+=3){
   a.fromBufferAttribute(p,ix.getX(i));if(abs(a.x)>13)continue
   b.fromBufferAttribute(p,ix.getX(i+1));c.fromBufferAttribute(p,ix.getX(i+2))
   const n=Math.min(24,Math.ceil(Math.max(a.distanceTo(b),b.distanceTo(c),c.distanceTo(a))*7))
   for(let u=0;u<=n;u++)for(let v=0;v<=n-u;v++){
    e.set(0,0,0).addScaledVector(a,u/n).addScaledVector(b,v/n).addScaledVector(c,1-(u+v)/n)
    const x=floor((e.x-X0)*S),d=floor((-e.z-D0)*S);if(x<0||d<0||x>=w||d>=h)continue
    if(e.y-ground(e.x,-e.z)>.55)map[d*w+x]=1
   }
  }
  const solid=(x,d)=>{const i=floor((x-X0)*S),j=floor((d-D0)*S);return i<0||i>=w||j>=0&&j<h&&map[j*w+i]>0}
  return (x,d,r=.24)=>{for(let k=0;k<8;k++)if(solid(x+r*cos(k*.785),d+r*sin(k*.785)))return true;return solid(x,d)}
 }
 // After every step of the player.
 function bump(s){
  if(t==='ladder'||onSpan(s)&&!s.camp)return
  const X=curve(s.d)+s.x,Z=-s.d,[a,b]=push(X,Z,.27,null,s.camp?team?.bodies():null)
  if(a!==X||b!==Z){s.d=s.camp?-b:clamp(-b,0,len);s.x=a-curve(s.d)}
  if(!ice2||abs(s.d-mid)<6.6){stood=[s.x,s.d];return}
  if(!stood&&ice2(s.x,s.d))s.x=lane(s.d)// A save from inside the ice.
  // Slide along a wall of ice, or stop in front of it.
  if(ice2(s.x,s.d)&&stood&&!ice2(...stood)){
   if(!ice2(s.x,stood[1]))s.d=stood[1];else if(!ice2(stood[0],s.d))s.x=stood[0];else [s.x,s.d]=stood
  }
  stood=[s.x,s.d]
 }
 // Whoever or whatever the player is standing in front of.
 function near(s,look){
  const X=curve(s.d)+s.x,Z=-s.d,yaw=-Math.atan2(curve(s.d+1)-curve(s.d-1),2)+(s.dir<0?Math.PI:0)+look.x
  const facing=(x,z)=>{const dx=x-X,dz=z-Z,q=Math.hypot(dx,dz);return q<.6?1:(-sin(yaw)*dx-cos(yaw)*dz)/q}
  let best=null
  for(const p of team.crewAt()){const q=Math.hypot(p.x-X,p.z-Z);if(q<2.5&&facing(p.x,p.z)>.55&&(!best||q<best.q))best={kind:'person',id:p.id,q}}
  if(!best)for(const p of places){const q=Math.hypot(p.x-X,p.z-Z);if(q<p.r&&(!best||q/p.r<best.q))best={kind:'place',id:p.id,label:p.label,q:q/p.r}}
  return best
 }
 // Stones thrown at the tins behind the tents.
 function toss(s,look,power){
  if(!cans.length)return
  const m=mesh(trail,assets.Boulder,block),dir=cam.getWorldDirection(new V());m.scale.setScalar(.045);m.castShadow=true
  m.position.copy(cam.position).addScaledVector(dir,.4).add(new V(0,-.12,0));m.userData.v=dir.multiplyScalar(6+8*power).add(new V(0,2.3,0));m.userData.t=0;stones.push(m)
 }
 function flight(dt){
  let hits=0
  for(const m of [...stones,...cans]){
   const v=m.userData.v;if(!v)continue
   const n=4,h=dt/n
   for(let i=0;i<n;i++){
    v.y-=9.8*h;m.position.addScaledVector(v,h);const r=cans.includes(m)?.055:.04,y=sample(m.position.x,m.position.z)+r
    if(m.position.y<y){m.position.y=y;if(v.y<0)v.y*=-.28;v.x*=.72;v.z*=.72}
    if(stones.includes(m))for(const c of cans){if(c.userData.v||m.position.distanceTo(c.position)>.115)continue
     c.userData.v=v.clone().multiplyScalar(.55).add(new V((c.position.x-m.position.x)*9,.9,0));c.userData.spin=new V(3+5*Math.random(),2,4*Math.random());v.multiplyScalar(.45);hits++}
   }
   if(m.userData.spin){m.rotation.x+=m.userData.spin.x*dt*Math.min(1,v.length());m.rotation.z+=m.userData.spin.z*dt*Math.min(1,v.length())}
  }
  // A tin without support falls as well.
  const up=cans.filter(c=>!c.userData.v)
  for(const c of up){const {home}=c.userData;if(home.y<cans[0].userData.home.y+.02)continue
   if(!up.some(q=>q!==c&&Math.abs(q.userData.home.y-home.y+.126)<.01&&abs(q.userData.home.x-home.x)<.1&&!q.userData.v)){c.userData.v=new V((Math.random()-.5)*.5,.1,.3);c.userData.spin=new V(2,1,3);hits++}}
  return hits
 }
 function restack(){for(const c of cans){c.position.copy(c.userData.home);c.rotation.set(0,0,0);c.userData.v=null;c.userData.spin=null}for(const m of stones)trail.remove(m);stones=[]}
 // Phones draw the shadows of the sun on every second frame. The headlamp moves with the eye, so at night each frame counts.
 function shadows(night){
  if(!lite)return
  const map=renderer.shadowMap;sun.castShadow=!night;map.autoUpdate=night;if(!night&&shade--<=0){map.needsUpdate=true;shade=pace<.8?2:1}
 }
 // Upright phones see a narrow strip: open the lens, except in close-ups.
 const lens=(f,room)=>cam.aspect<1&&f>50?2*Math.atan(Math.tan(f*Math.PI/360)*(1+(room?.62:.3)*Math.min(1,(f-50)/22)*Math.min(1,(1-cam.aspect)/.45)))*180/Math.PI:f
 function render(s,look,moving,clock,study){
 const wide72=lens(s.fov||72,s.camp&&s.inside==='mess')
 if(!study&&cam.fov!==wide72){
   cam.fov=distant.fov=wide72;cam.updateProjectionMatrix();distant.updateProjectionMatrix()
 }
 if(chain){incl=chain.slope(s.d);wall=chain.wall(s.d)}
 const d=s.d,span=!s.camp&&onSpan(s),vertical=span&&t==='ladder',light=daylightAt(s,t,len),night=light.night
 let storm=gust(s)||(!solo&&s.dir<0&&s.lamps[s.i]===undefined&&(s.i===5||s.hour===4))
 const day=light.sky
 let dt=clamp(clock-lastTime,0,.15);lastTime=clock
 windLevel+=(weather(s,t,gust(s))-windLevel)*(1-Math.exp(-dt*2.7))
 let cold=.19*windLevel,phase=(s.walked??s.d)*2*Math.PI/.52
 let yaw=Math.atan2(curve(d+1)-curve(d-1),2)
 const inside=s.camp&&s.inside,open=free||s.camp,px=curve(d)+s.x,pz=-distance(d)
 // Facing in, the climber leans along the slope: `along` it and `off` it are the eyes, measured from the feet.
 const steepUp=t==='wall'&&!s.camp&&s.dir>0,tilt=Math.atan(incl),near=clamp((incl-.2)/.7,0,1),along=.30+.68*near,wallUp=chain&&!s.camp&&s.dir>0?wall:steepUp?1:0,off=.88-.27*near
 const lean=s.back?along*cos(tilt)-off*sin(tilt):solo?.18*wallUp:0,bodyHeight=inside?.95:s.back?along*sin(tilt)+off*cos(tilt):span&&t==='bridge'?1.4:1.59-.21*wallUp,deep=s.camp?0:s.deep||0
 sink+=(deep*(t==='camp'?.02:.17)-sink)*(1-Math.exp(-dt*6))
 // Nobody walks through the ladder: the body stops in front of it, and the eyes go up with the first steps.
 const rise=t==='ladder'&&!s.camp?Math.min(T.MathUtils.smoothstep(d,mid-7.5,mid-6),1-T.MathUtils.smoothstep(d,mid+6,mid+7.2)):0,back=.60*rise-lean
 const level=(span||t==='ladder'?height(d):sample(px,pz))
 eyeY=eyeY===null?level:eyeY+clamp(level-eyeY,-.5,.5)*(1-Math.exp(-dt*(moving?9:14)))
 const footY=span||t==='ladder'?height(d):eyeY-sink
 // The whole body goes along with a hard breath.
 const chest=s.breath&&!s.camp?s.breath.effort**1.5*sin(2*Math.PI*s.breath.at-.5):0,bow=s.camp?0:s.breath?.bow||0
 cam.position.set(px,footY+bodyHeight+(moving?(span?.011:.023+.02*deep)*sin(phase):.009*sin(clock*2))+.024*chest-.09*bow,pz+back)
 const crossing=span&&t==='bridge'
 if(crossing)phase=(s.d-mid+6)*Math.PI*2/.3
 const plain=Math.atan(incl)*.86*s.dir*(open?cos(look.x):1)-.14,pitch=s.back?tilt-.76+.13*near:peak&&d>len-12?-.21:rise?T.MathUtils.lerp(plain,s.dir>0?.70:-.86,s.dir>0?rise*(1-.9*T.MathUtils.smoothstep(d,mid+2.6,mid+5.6)):rise):span?-.74:plain+((solo?.17:.34)-plain)*wallUp
 let baseYaw=-(yaw+(s.dir<0&&!vertical?Math.PI:0))
 const bodyYaw=baseYaw+(open&&!span?look.x:0),transfer=stride*sin(phase*.5)
 const shift=(crossing?.024:.021)*transfer
 cam.position.x+=shift*cos(bodyYaw)
 cam.position.z-=shift*sin(bodyYaw)
 cam.rotation.set(clamp(pitch+look.y+.013*chest-.20*bow+stride*(crossing?.007:.006)*cos(phase),-1.46,1.46),baseYaw+look.x+.007*transfer,
     ((crossing?.006:.011)+.009*windLevel)*transfer+.003*windLevel*sin(3.1*clock)+.006*windLevel**3*sin(clock*5.1+sin(clock*3.7)),'YXZ')
 distant.position.set(0,cam.position.y-height(0),0)
 if(trip){const p=trip.at(d);back_=heading=p.yaw;mountains.position.set(-p.x,-p.y,-p.z);distant.position.y=cam.position.y-height(d)}
 distant.rotation.set(cam.rotation.x,cam.rotation.y-back_,cam.rotation.z,'YXZ')
 lights(light,clock,s);shadows(night)
 team.render(s,dt,clock,windLevel,cam.position,light,span)
 risk.render(s,dt,clock,light,windLevel)
 lamps.visible=s.lamps[s.i]!==undefined
 if(lamps.visible){let m=s.lamps[s.i];lamps.position.set(curve(m)-.63,height(m)+.86,-distance(m))}
 flakes.visible=windLevel>.055
 flakes.position.copy(cam.position)
 flakes.geometry.setDrawRange(0,Math.floor(10000*windLevel))
 const uniforms=flakes.material.uniforms
 uniforms.eye.value.copy(cam.position);uniforms.time.value=clock;uniforms.light.value=.34+.69*day
 uniforms.strength.value=windLevel;uniforms.scale.value=canvas.height
 uniforms.drift.value+=dt*(.88+windLevel*8)
 frost.value=clamp((t==='camp'?0:.15)+windLevel*.85,0,1)
 for(const animate of flags)animate(clock,windLevel)
 const veilU=veilMesh.material.uniforms
 veilMesh.visible=windLevel>.12
 veilU.offset.value+=dt*cam.matrixWorld.elements[0]*(.26+windLevel)
 veilU.power.value=windLevel;veilU.sun.value=.24+.76*day
 stride+=(Number(moving)-stride)*(1-Math.exp(-dt*9))
 const base=new V(px,footY,pz+back),contacts=s.camp?[]:grasp({s,dt,clock,base,bodyYaw,bodyHeight,span,vertical,phase,d,raise:clamp(look.y,0,.3)*.7})
 if(s.camp)for(const q of holding){q.hand.visible=false;straps[q.a>0?0:1](false)}
 if(me)body(s,dt,clock,lean?base.clone().setZ(pz):base,bodyYaw,{span,crossing,vertical,inside,moving,phase,d})
 // Optional fixed lens for examining a single motion phase in the render tests.
 if(study&&axe.geometry===assets.Pole){
   cam.fov=distant.fov=study.fov
   cam.updateProjectionMatrix();distant.updateProjectionMatrix()
   if(study.focus){
     const target=axe.localToWorld(new V(-.012,0,0))
     cam.lookAt(target)
     distant.rotation.set(cam.rotation.x,cam.rotation.y-heading,cam.rotation.z,'YXZ')
   }
   if(study.grip)axe.morphTargetInfluences.splice(0,5,...study.grip)
 }
 gi.update(light,windLevel,cam,false,clock,iceSun.value)
 hSun.position.copy(sun.position).sub(cam.position).applyQuaternion(cam.quaternion.clone().invert())
 hSun.color.copy(sun.color)
 let overlay=!s.camp?[hands,handCam]:null
 if(inside)overlay=s.inside==='mess'?mess.pose(cam,look,s,light,windLevel,clock,dt):tent.pose(cam,look,s.tent||{},light,windLevel,clock)
 film.render(far,distant,scene,cam,sky.material.uniforms,light,5980-altitude(s),clock,dt,uniforms.drift.value,incl,overlay)
 return contacts
 }
 // Where the two hands are. Everything they hold stands still in the world.
 const ARM=.82 // metres from the shoulder to the grip at full stretch
 const lateral=new V(),elbow=new V(),spot=new V(),tip=new V()
 function grasp({s,dt,clock,base,bodyYaw,bodyHeight,span,vertical,phase,d,raise}){
  const roof=rope&&!span&&d<rope.to+.1&&(t!=='ladder'||abs(d-mid)>=6),line=s.dir>0?-1:1,turned=Math.abs(Math.atan2(sin(cam.rotation.y-bodyYaw),cos(cam.rotation.y-bodyYaw)))<1.05
  lateral.set(cos(bodyYaw),0,-sin(bodyYaw))
  const place=(x,y,z,out)=>out.set(base.x+x*cos(bodyYaw)+z*sin(bodyYaw),base.y+y,base.z-x*sin(bodyYaw)+z*cos(bodyYaw))
  const taken=[],bars=[[],[]];let sound=[]
  for(const q of holding){
   const mode=vertical?'rung':span?'rail':roof&&q.a===line?'rope':s.back?'axe':peak&&s.dir>0&&q.a<0?'rest':t==='wall'&&s.dir>0?'axe':'pole'
   if(mode!==q.mode){q.mode=mode;q.rope.drop();q.rung.i=-1;q.pick.on=false}
   equip(q.hand,mode==='pole'?assets.Pole:mode==='axe'?assets.Axe:assets.Mitten)
   q.hand.visible=turned;q.hand.castShadow=q.hand.receiveShadow=true;if(q.hand.parent!==scene)scene.add(q.hand)
  }
  if(holding.some(q=>q.mode==='pole'))sound=plant([axe,left],base.clone(),bodyYaw,dt,clock,clamp(handCam.aspect,.55,1.76),windLevel,s.walked,s.stamina).filter(a=>holding[a>0?0:1].mode==='pole')
  for(const q of holding){
   const {hand,a,mode}=q,strap=straps[a>0?0:1];let clip=null
   if(mode!=='pole'){
    const arm=(x,y,z)=>{hand.userData.elbow=[x,y,z];return place(a*(.348+x),bodyHeight-.61+y,-.02+z,elbow).sub(hand.position)}
    if(mode==='rope'||mode==='rail'){
     const own=mode==='rope'?rope:rails[a>0?0:1],steep=t==='wall',reach=.84
     // The hand lifts the rope towards the body, as far as the arm allows.
     const wish=(x,out)=>{
      own.at(x,out);const lat=out.clone().sub(base).dot(lateral)
      if(mode==='rope'){
       const want=clamp(handCam.aspect*.25,.17,.37);if(a*lat>want)out.addScaledVector(lateral,(a*want-lat)*.85)
       out.y=Math.max(out.y+.05,base.y+bodyHeight-(steep?.60:.42)+.55*(out.y-.92-base.y))
      }
      place(a*.23,bodyHeight-.23,-.06,spot);const l=out.distanceTo(spot);if(l>reach)out.sub(spot).multiplyScalar(reach/l).add(spot);return out
     }
     q.rope.move(dt,own,{d,dir:s.dir,lo:mode==='rail'?.30:steep?.52:.46,hi:mode==='rail'?.68:steep?.86:.80,time:.36,wish,follow:stride>.4?0:.6})
     hand.position.copy(q.rope.p)
     // Thumb ahead and up along the rope. The rope bends into the fist and out of it.
     const bar=q.rope.axis.clone().multiplyScalar(s.dir);bar.y+=mode==='rail'?.55:steep?.5:.8;bar.addScaledVector(lateral,-a*.12).normalize();wrap(hand,bar,arm(.05,.12,.02))
     const hold={d:q.rope.d,p:q.rope.p,axis:bar.multiplyScalar(s.dir),dir:s.dir};if(mode==='rope')hold.tail=q.rope.p.clone().addScaledVector(q.rope.axis,-s.dir*.27).addScaledVector(lateral,a*.05).add(spot.set(0,-.25,0));(mode==='rope'?taken:bars[a>0?0:1]).push(hold)
     fingers(hand,q.rope.loose,dt);clip=[own,q.rope.d+s.dir*.3]
    }else if(mode==='rung'){
     const r=q.rung,eye=base.y+bodyHeight+(s.dir>0?raise:0),up=s.dir>0,side=a>0?0:1
     if(r.i<0){let i=up?rungs.findIndex(v=>v.y>eye+.10):rungs.findLastIndex(v=>v.y<eye-.06);if(i<0)i=up?rungs.length-1:0;if(i%2!==side)i+=up?1:-1;r.i=clamp(i,side,rungs.length-2+side);r.u=1}
     else if(r.u>=1){const y=rungs[r.i].y-eye,to=r.i+(up?2:-2);if((up?y<.10:y>-.06)&&rungs[to]){r.from.copy(r.p);r.i=to;r.u=0}}
     r.p.copy(rungs[r.i]);r.p.x+=a*.118
     if(r.u<1){r.u=Math.min(1,r.u+dt/.42);const k=r.u*r.u*(3-2*r.u);r.p.lerpVectors(r.from,spot.copy(r.p),k);r.p.z+=.085*sin(Math.PI*r.u)}
     hand.position.copy(r.p);wrap(hand,spot.set(-a,0,0),arm(.03,.16,-.06).clone());fingers(hand,sin(Math.PI*r.u),dt)
    }else if(mode==='axe'){
     // Alone, an arm is as long as an arm: the pick is moved before the body leaves it behind.
     // from, to: where a pick goes in and where it is taken out, metres ahead of the eyes.
     const k=q.pick,eyes=-base.z,reach=clamp((incl-.2)/.7,0,1),[from,to]=s.back?[.32+.10*reach,.64+.16*reach]:solo?[.92,.56]:[1.20,.80],lead=solo?-k.p.z-eyes:(-k.p.z-d)*s.dir,site=(x,out)=>{const X=base.x+a*.25+curve(x)-curve(d);return out.set(X,sample(X,-x),-x)}
     const gone=s.back?lead>to:lead<to,other=holding[a>0?1:0].pick
     if(!k.on||abs(lead)>1.8){k.on=true;k.u=1;site(solo?eyes+from+(to-from)*(a>0?.1:.6):d+.95,k.p)}
     else if(k.u>=1&&gone&&(!solo||other.u>=1)){k.from.copy(k.p);k.u=0}
     if(k.u<1){k.u=Math.min(1,k.u+dt/(solo?.72+.4*(s.breath?.effort||0):.62));const e=k.u<.8?1.02*ease(0,.8,k.u):1.02-.02*(k.u-.8)/.2;site(solo?eyes+from:d+1.20,spot);k.p.lerpVectors(k.from,spot,e);if(k.u>=1){k.p.copy(spot);sound.push(a)}}
     // Pick down into the slope, shaft along it, the fist a hand's breadth above the snow.
     const X=k.p.x,Z=k.p.z,n=new V(-(sample(X+.2,Z)-sample(X-.2,Z))/.4,1,-(sample(X,Z+.3)-sample(X,Z-.3))/.6).normalize();n.x*=.3;n.normalize()
     const air=k.u<1?sin(Math.PI*Math.min(1,k.u/.96)):0,along=new V(0,0,-1).addScaledVector(n,n.z).normalize(),f=.30-.95*air
     const shaft=along.clone().multiplyScalar(cos(f)).addScaledVector(n,-sin(f)),out=n.clone().multiplyScalar(cos(f)).addScaledVector(along,sin(f)),ex=shaft.clone().cross(out)
     tip.copy(k.p).addScaledVector(n,-.035+.24*air)
     hand.position.copy(tip).addScaledVector(shaft,-.242).addScaledVector(out,.223).addScaledVector(ex,.006);hand.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(ex,shaft,out));arm(.03,.02,0)
    }else{
     // Nothing left to hold: the arm hangs beside the body.
     place(a*.36,.86,-.10,spot);if(!q.pick.on){q.pick.on=true;q.pick.p.copy(hand.position)}q.pick.p.lerp(spot,1-Math.exp(-dt*5));hand.position.copy(q.pick.p);wrap(hand,spot.set(-sin(bodyYaw),.35,-cos(bodyYaw)).normalize(),arm(.02,.10,.02));fingers(hand,.2,dt)
    }
   }
    // The sleeve would stretch to any length. Longer than this looks like an ape.
   if(solo){place(a*.232,bodyHeight-.23,.102,spot);const l=hand.position.distanceTo(spot);if(l>ARM)hand.position.sub(spot).multiplyScalar(ARM/l).add(spot)}
   sleeves[a>0?0:1](base,bodyYaw,true,phase,stride,bodyHeight)
   q.clip=clip;if(!clip)strap(false)
  }
  rope?.draw(taken.concat(team.holds()));rails.forEach((r,i)=>r?.draw(bars[i]))
  // The safety sling: its carabiner runs on the rope just ahead of the hand.
  for(const q of holding)if(q.clip){const [own,x]=q.clip,at=own.point(x,new V()),on=own.point(x+.1,new V()).sub(own.point(x-.1,spot)).normalize();straps[q.a>0?0:1](q.hand.visible,at,on,place(q.a*.13,bodyHeight-.66,-.10,tip).clone())}
  return sound
 }
 const up=new V(0,1,0),grip={L:new V(),R:new V()}
 function body(s,dt,clock,base,bodyYaw,{span,crossing,vertical,inside,moving,phase,d}){
  me.visible=!vertical&&!inside
  if(!me.visible){walk.x=null;return}
  // How far the ground really passed, and in which direction relative to the view.
  const dx=walk.x===null?0:base.x-walk.x,dz=walk.x===null?0:base.z-walk.z;walk.x=base.x;walk.z=base.z
  const gone=Math.min(.3,Math.hypot(dx,dz)),ahead=-dx*sin(bodyYaw)-dz*cos(bodyYaw),aside=dx*cos(bodyYaw)-dz*sin(bodyYaw)
  const back=ahead<-.35*gone?-1:1,want=gone>.002?clamp(Math.atan2(-aside*back,Math.abs(ahead)),-.95,.95):0
  walk.turn+=(want-walk.turn)*(1-Math.exp(-dt*6))
  walk.phase+=back*gone/1.04
  const yaw=bodyYaw+Math.PI+walk.turn,c=cos(yaw),n=sin(yaw),lean=.25
  me.position.set(base.x+lean*sin(bodyYaw),base.y,base.z+lean*cos(bodyYaw));me.rotation.y=yaw
  const deep=t==='ladder'?(x,z)=>height(d)-base.y:(x,z)=>sample(me.position.x+x*c+z*n,me.position.z-x*n+z*c)-base.y-sink
  let feet=null
  if(crossing){feet={}
   // Hold a boot on each actual 30 cm rung until the other leg takes load.
   ;['R','L'].forEach((k,j)=>{const u=(d-mid+6)/.6-j*.5,f=u-Math.floor(u),v=clamp((f-.56)/.44,0,1)
    feet[k]=[(j?1:-1)*.082,height(d)+.05-base.y+.107*sin(Math.PI*v),lean+.10+(.035+.6*(v*v*(3-2*v)-f))]})
  }
  const grade=span||t==='ladder'?0:Math.atan(sample(base.x+.4*n,base.z+.4*c)-sample(base.x-.4*n,base.z-.4*c))
  const held=!s.camp&&[[axe,'R'],[left,'L']].map(([hand,k])=>{
   hand.updateMatrix();grip[k].set(0,0,.05).applyMatrix4(hand.matrix)})
  mine.arms(!!s.camp);mine.show(Math.abs(Math.atan2(sin(cam.rotation.y-bodyYaw),cos(cam.rotation.y-bodyYaw)))<.75);mine.pack(!s.camp)
  me.step({phase:walk.phase,go:crossing?0:stride,k:1.04/me.length,grade,lean:.05+Math.max(0,sin(grade))*.3*stride,time:clock,floor:deep,feet,twist:-walk.turn,pose:'stand',hold:1-stride,hands:held?grip:null})
  // A print where each boot comes down.
  if(!s.camp&&!span)for(const k of 'LR'){const high=me.down[k]>.03;if(walk.up[k]&&!high&&moving){const p=me.feet[k].clone().applyAxisAngle(up,yaw).add(me.position);risk.step(p.x,sample(p.x,p.z),p.z,yaw-Math.PI)}walk.up[k]=high}
 }
 const cool=new C(0x9fb9d8),overcast=new C(.60,.655,.71),clearAir=new C(.40,.56,.80)
 function lights(light,clock,s){
 let u=sky.material.uniforms
 light.wind=windLevel
 light.gray=clamp(light.cloud*.9+Math.max(0,windLevel-.45)*1.5,0,1)
 const clear=1-.93*light.gray
 light.direct=light.sun*clear
 u.time.value=clock;u.day.value=light.sun;u.stars.value=light.stars;u.veil.value=clamp(light.cloud*1.5,0,1);u.gray.value=light.gray
 // Direction of the visible sun. Its light keeps the baked azimuth and elevation.
 const fixed=peak&&!solo?new V(-.3,.088,-.96).normalize().applyAxisAngle(new V(0,1,0),-heading):new V(-.65,.42,-.61).normalize()
 const near_=fixed.clone();fixed.applyAxisAngle(new V(0,1,0),heading-back_);fSun.position.copy(fixed)
 const el=Math.min(Math.asin(fixed.y),light.elevation),flat=Math.hypot(fixed.x,fixed.z)
 u.sun.value.set(fixed.x/flat*Math.cos(el),Math.sin(el),fixed.z/flat*Math.cos(el))
 light.thin=altitude(s)<6900?.15*(1-Math.min(1,light.cloud*2)):0
 light.near=u.sun.value.clone().applyAxisAngle(new V(0,1,0),back_)
 // Above the weather in clean air, and on the last metres the mountain's own shadow.
 const up_=altitude(s);light.crisp=T.MathUtils.smoothstep(up_,7700,8650)*(1-light.gray)**2*(1-clamp((light.cloud-.25)*2.5,0,1));light.apex=peak?T.MathUtils.smoothstep(up_,8815,8846)*light.crisp*light.sun:0
 u.crisp.value=light.crisp
 table.update(renderer,u.sun.value,altitude(s),light.gray*.6,light.crisp)
 u.gain.value=.84-.24*clamp((altitude(s)-5600)/2600,0,1)
 u.low.value.copy(clearAir).lerp(overcast,Math.min(1,light.gray*2.2)).multiplyScalar(light.sky*(.95-.12*light.cloud))
 u.low.value.r+=light.warm*.08*light.sky
 scene.fog=new T.FogExp2(u.low.value,.0009+.036*windLevel**2+.012*light.gray**3)
 far.fog=null
 hemi.color.setRGB(.66,.80,1.02).lerp(new C(.93,.97,1.02),light.gray);hemi.groundColor.setRGB(.62,.66,.72)
 hemi.intensity=hLight.intensity=light.sky*(1.02+.95*light.gray);fLight.intensity=hemi.intensity*1.05
 // Little haze, little stray light: the shaded faces go darker and bluer.
 fLight.intensity*=1-.42*light.crisp;hemi.intensity*=1-.22*light.crisp;hLight.intensity=hemi.intensity
 fLight.color.copy(hemi.color);hLight.color.copy(hemi.color).lerp(new C(1,1,1),.4)
 sun.intensity=fSun.intensity=4.7*light.direct+light.moon
 sun.color.setRGB(1,.93-.36*light.warm,.83-.60*light.warm)
 if(light.moon>light.direct)sun.color.copy(cool)
 fSun.color.copy(sun.color);hSun.intensity=sun.intensity*.62;hLight.intensity+=light.night?.16:0
 sun.target.position.copy(cam.position)
 sun.position.copy(near_).applyAxisAngle(new V(0,1,0),heading).multiplyScalar(49).add(cam.position)
 const lightDir=sun.position.clone().sub(cam.position).normalize()
 // Keep fine snow shadows on the same texel until a whole texel is crossed.
 const right=new V(0,1,0).cross(lightDir).normalize(),up=lightDir.clone().cross(right)
 for(const axis of [right,up]){
   const grid=46/sun.shadow.mapSize.x,offset=cam.position.dot(axis)
   const shift=Math.round(offset/grid)*grid-offset
   sun.target.position.addScaledVector(axis,shift);sun.position.addScaledVector(axis,shift)
 }
 iceSun.value.set(lightDir.x,lightDir.y,lightDir.z,sun.intensity*.49)
 // On upright phones the gloves sit inside the beam and would burn out, so the lamp starts past them.
 torch.position.copy(cam.position);if(cam.aspect<1)torch.position.add(cam.getWorldDirection(new V()).multiplyScalar(.42))
 torch.target.position.copy(cam.position).add(cam.getWorldDirection(new V()))
 torch.castShadow=light.night
 torch.intensity=light.night&&!s.dark?solo?12-5.5*wall:26:0
 }
 // For the tests: what the hands touch, and how far everybody is from the rope.
 function inspect(s){
  const out={hands:[],people:[]},v=new V(),near=(line,p,d)=>{let m=9;for(let x=d-.3;x<d+.3;x+=.005)m=Math.min(m,line.point(x,v).distanceTo(p));return m}
  for(const q of holding){const p=q.hand.position,mode=q.mode,o={side:q.a>0?'R':'L',mode,sliding:mode==='rung'?q.rung.u<1:mode==='axe'?q.pick.u<1:q.rope.u<1}
   if(mode==='rope')o.gap=near(rope,p,q.rope.d);if(mode==='rail')o.gap=near(rails[q.a>0?0:1],p,q.rope.d)
   if(mode==='rung')o.gap=Math.min(...rungs.map(r=>Math.hypot(r.y-p.y,r.z-p.z)));if(mode==='axe')o.gap=Math.abs(new V(-.006,.242,-.223).applyQuaternion(q.hand.quaternion).add(p).sub(q.pick.p).length()-.035)
   o.p=p.toArray();out.hands.push(o)}
  if(rope)for(const [x,z,,p] of team.bodies()){const d=-z;if(d>rope.from&&d<rope.to&&t!=='ladder'){const f=p.w.figure,h=p.w.hand;out.people.push({d,side:x-rope.at(d,v).x,palm:h?.on&&f.visible?near(rope,f.palm(h.side,new V()),h.d):null,pull:h?.on?h.at?.distanceTo(rope.at(h.d,v)):0})}}
  return out
 }
 // A still of what the player sees, as a picture file.
 function photo(s,look){render(s,look,false,s.time,{fov:cam.fov});return canvas.toDataURL('image/jpeg',.92)}
 return {load,render,photo,inspect,pace:()=>pace,keepUp,block:bump,near,toss,flight,restack,cansDown:()=>cans.filter(c=>c.userData.v).length,where:id=>{const p=places.find(p=>p.id===id);return p&&{d:-p.z,x:p.x-curve(-p.z)}},person:id=>{const p=team.crewAt().find(p=>p.id===id);return p&&{d:-p.z,x:p.x-curve(-p.z),yaw:p.yaw}},mess:()=>mess,zoom(f){cam.fov=distant.fov=f;cam.updateProjectionMatrix();distant.updateProjectionMatrix()},bounce:gi.bounce,studyLight:gi.studyLight}
}
