import * as T from '../lib/three.module.js'
import {V,PI,clamp,mix,rng} from './art.js'
import {deck,bank} from './world.js'

// One draw per layer. All seeds live in world space, so an orbit, zoom or
// change of screen orientation does not rearrange the lights around the path.
function layer(parent,uniforms,attributes,vertexShader,fragmentShader,additive=true){
 const q=new T.PlaneGeometry(),geo=new T.InstancedBufferGeometry()
 geo.setIndex(q.index)
 geo.setAttribute('position',q.attributes.position)
 for(const [name,data] of Object.entries(attributes)){
  geo.setAttribute(name,new T.InstancedBufferAttribute(data,4))
  geo.instanceCount=data.length/4
 }
 const material=new T.ShaderMaterial({
  uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,
  blending:additive?T.AdditiveBlending:T.NormalBlending,
  vertexShader,fragmentShader
 })
 material.forceSinglePass=true
 const mesh=new T.Mesh(geo,material)
 mesh.frustumCulled=false;mesh.renderOrder=3
 parent.add(mesh)
 return mesh
}

function fireflies(scene,uniforms,area){
 const r=rng(6291),seeds=[]
 function glints(n,x,z,w,d,h,y=.18){
  for(let i=0;i<n;i++)seeds.push(x+w*(r()-.5),y+h*r(),z+d*(r()-.5),r())
 }
 if(area==='passage'){
  glints(128,0,9,8,14.1,4.6)
  glints(42,0,-5,3.7,8.8,2.19)
  glints(82,0,-18,10,13,2.3)
 }else if(area==='marsh'){
  for(const s of [-1,1])glints(61,s*3.31,4,3.23,14.1,1.83)
  glints(34,-5.9,6.3,3.1,5.2,.83,-.21)
  glints(14,0,12.8,9.7,3.3,2.96)
 }else if(area==='town'){
  glints(98,0,-10,12,24,4.86,.99)
  glints(85,0,24,10,38,6)
  glints(80,0,51,19,14,2.3)
 }else glints(57,0,0,17,16,2.64)
 const mesh=layer(scene,uniforms,{seed:new Float32Array(seeds)},`
  uniform float time,night,gold,shower;
  uniform vec3 traveller;
  attribute vec4 seed;
  varying vec2 local;
  varying vec4 tint;
  void main(){
   local=position.xy*2.;
   float k=seed.w;
   float phase=time*(.38+.49*k)+91.*k;
   vec3 p=seed.xyz;
   p.x+=.36*sin(phase)+.157*sin(phase*2.14);
   p.z+=.24*cos(.68*phase);
   p.y+=.124*cos(1.46*phase)+.09*sin(2.8*phase);
   vec2 delta=p.xz-traveller.xz;
   p.y+=.37*(1.-smoothstep(.21,1.67,length(delta)));
   float pulse=.5+.5*sin(3.27*phase);
   float dusk=min(1.,night+.49*gold);
   vec4 eye=viewMatrix*vec4(p,1.);
   float dist=-eye.z;
   float visibility=smoothstep(.84,2.2,dist)*(1.-smoothstep(10.,23.,dist))*(1.-shower);
   float power=mix(.48+.36*pulse,.11+1.49*pulse*pulse,dusk);
   float size=mix(.116,.243,dusk)*(.63+.62*k)*(.81+.19*pulse);
   vec3 hue=mix(vec3(1.,.704,.27),vec3(.589,1.,.33),smoothstep(.67,.87,k)*dusk);
   tint=vec4(hue,power*visibility);
   eye.xy+=position.xy*size;
   gl_Position=projectionMatrix*eye;
  }`,`
  varying vec2 local;
  varying vec4 tint;
  void main(){
   float r2=dot(local,local);
   float core=1.-smoothstep(.013,.049,r2);
   float mask=core+.32*exp(-6.*r2);
   gl_FragColor=vec4(tint.rgb+core*.236,tint.a*mask);
   #include <colorspace_fragment>
  }`)
 mesh.name='花粉与流萤'
 return mesh
}

// Sunbeams run along the same direction as the projected canopy. Give
// each shaft a soft broken fringe and fade it out before crossing the lens.
function sunbeams(scene,uniforms){
 const beams=new Float32Array([
   .59,6.64,1.339,.174,  1.314,6.25,.281,.081,
  -1.41,4.86,.584,.147, -2.56,4.82,.231,.09,
   2.47,5.45,.59,.146,   2.87,5.17,.17,.18,
  -2.09,9.44,.65,.127,   1.53,14,.8,.11
 ])
 const mesh=layer(scene,uniforms,{shaft:beams},`
  uniform float time,night,gold;
  attribute vec4 shaft;
  varying vec2 local;
  varying vec4 tint;
  void main(){
   local=vec2(position.x*2.,position.y+.5);
   float phase=time*.61+shaft.y*4.68;
   float h=6.16*local.y;
   vec2 across=normalize(vec2(-viewMatrix[0][0],-viewMatrix[2][0])+.00001);
   vec2 base=shaft.xy+across*(.027*cos(phase)+shaft.z*local.x);
   vec3 p=vec3(base.x,h,base.y)+h*vec3(-.66,0.,.46);
   vec4 eye=viewMatrix*vec4(p,1.);
   float alpha=shaft.w*(.93+.16*sin(phase))*smoothstep(.04,2.3,-eye.z);
   tint=vec4(mix(vec3(1.,.79,.4),vec3(1.,.474,.195),gold),alpha*(1.-.925*night));
   gl_Position=projectionMatrix*eye;
  }`,`
  varying vec2 local;
  varying vec4 tint;
  void main(){
   float body=1.-smoothstep(.07,1.,abs(local.x));
   float stripe=1.-smoothstep(.02,.089,abs(local.x+.49));
   float streak=1.-smoothstep(.031,.24,abs(local.x-.27));
   float fade=smoothstep(.0,.43,local.y)*(1.-smoothstep(.56,1.,local.y));
   gl_FragColor=vec4(tint.rgb,tint.a*fade*(.78*body+.21*stripe+.48*streak));
   #include <colorspace_fragment>
  }`)
 mesh.name='树隙光'
 return mesh
}

// A curled leaf, with the two faces of the fold tinted separately.
function blade(){
 const p=[],c=[]
 function point(x,y,z,f){
  p.push(x,y,z);c.push(f,f,.95*f)
 }
 for(const s of [-1,1]){
  for(let j=0;j<=4;j++){
   const t=j/4,bulge=Math.sin(t*PI)
   point(.036*bulge,.05*bulge,t-.5,1.04)
   point(.036*bulge+s*.228*bulge,.09*bulge,t-.5,s<0?.53:.869)
  }
 }
 const idx=[]
 for(let j=0;j<4;j++)for(let k of [0,10]){
  const n=k+2*j
  idx.push(n,n+1,n+2,n+1,n+3,n+2)
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(c,3))
 geo.setIndex(idx)
 return geo
}

function leaves(scene,uniforms){
 const r=rng(8453),litter=156,air=25
 const mat=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true})
 const batch=new T.InstancedMesh(blade(),mat,litter+air)
 batch.name='林中落叶'
 batch.instanceMatrix.setUsage(T.DynamicDrawUsage)
 batch.frustumCulled=false
 scene.add(batch)
 const dummy=new T.Object3D(),items=[],color=new T.Color()
 const warm=new T.Color('#ffbb74'),cool=new T.Color('#6977a2')
 const palette=['#b1bb40','#74a434','#e2b537','#aa722d','#9fad4c','#d18f2a','#b3c945']
 for(let i=0;i<litter+air;i++){
  const ground=i<litter,edge=i<litter*.44
  items.push({
   x:edge?(i%2?1:-1)*(1.79+1.08*r()):6.3*(r()-.5),z:1.84+r()*13,
   y:0,vx:0,vy:0,vz:0,yaw:6.28*r(),length:(ground?.074:.107)+r()*.092,seed:r()
  })
  batch.setColorAt(i,color.set(palette[i%palette.length]).multiplyScalar(ground?.72:1.19))
 }
 const garden=items.map(o=>({...o,z:o.z-3.87}))
 return (area,cam,dt,pace)=>{
  batch.visible=area==='passage'||area==='marsh'
  if(!batch.visible)return
  const grove=area==='passage',feet=uniforms.traveller.value,t=uniforms.time.value
  mat.color.set(0xffffff).lerp(warm,uniforms.gold.value).lerp(cool,uniforms.night.value)
  const drift=grove?items:garden
  for(let i=0;i<drift.length;i++){
   const o=drift[i],k=o.seed,size=o.length
   if(i<litter){
    if(!grove&&i>=86){dummy.scale.setScalar(0)}
    else{
     // Kick only leaves the traveller actually brushed. Ballistic fall
     // and drag let them settle elsewhere even when the player stops.
     const dx=o.x-feet.x,dz=o.z-feet.z
     if(pace>.46&&dx*dx+dz*dz<.125&&o.y<=0){
      o.vx=dx*4+.91*(k-.48)
      o.vz=dz*4-.19;o.vy=1.02+.19*pace+.33*k
     }
     if(o.y>0||o.vy>0){
      o.x+=dt*o.vx;o.z+=dt*o.vz
      o.y=Math.max(0,o.y+dt*(o.vy-3.44*dt))
      o.vy-=6.88*dt
      o.vx*=1-2.18*dt;o.vz*=1-2.18*dt
      o.yaw+=dt*(k-.5)*19
      if(o.y<=0){o.y=0;o.vy=0}
     }
     dummy.position.set(o.x,(grove?.009:.024)+o.y,o.z)
     dummy.scale.setScalar(size)
     dummy.rotation.set(o.y*5.7,o.yaw,o.y*3.61,'YXZ')
    }
   }else{
    const phase=(t*(.065+.054*k)+12.71*k)%1,b=t*(1.23+.78*k)+341*k
    const x=o.x+1.92*phase-.93+.46*Math.sin(b)
    const y=4.82*(1.-phase)+.106*(1.+Math.sin(2.24*b))
    const z=o.z+.49*Math.cos(b*.72)
    dummy.position.set(x,y,z)
    const fade=clamp(phase*13)*clamp((1.-phase)*12)*clamp((dummy.position.distanceTo(cam.position)-.85)*.87)
    dummy.scale.setScalar(size*fade)
    dummy.rotation.set(1.076*Math.sin(2.53*b),b,.71*Math.cos(2.26*b),'YXZ')
   }
   dummy.updateMatrix()
   batch.setMatrixAt(i,dummy.matrix)
  }
  batch.instanceMatrix.needsUpdate=true
 }
}

// Each footfall uses a single pool entry. The first quad is a water ring
// or a dust puff, and its siblings are short ballistic droplets or grit.
function footsteps(scene,uniforms){
 const count=6,stride=8
 const hits=new Float32Array(count*stride*4),motion=new Float32Array(hits.length)
 for(let i=0;i<count*stride;i++)hits[4*i+3]=-2
 const mesh=layer(scene,uniforms,{heel:hits,motion},`
  uniform float time,night;
  attribute vec4 heel,motion;
  varying vec2 local;
  varying vec4 tint;
  varying float ring;
  void main(){
   local=position.xy*2.;
   float age=clamp((time-heel.w)/.56,0.,1.);
   vec3 p=heel.xyz;
   float energy=motion.z;
   float wet=motion.w;
   float unit=motion.x;
   float slope=motion.y;
   float fade=(1.-age)*(1.-age);
   ring=0.;
   vec4 eye;
   if(unit<.1&&wet>.5){
    vec2 offset=local*(.116+age*(.31+.21*energy));
    eye=viewMatrix*vec4(p+vec3(offset.x,offset.y*slope,offset.y),1.);
    ring=age+.01;
   }else{
    float angle=unit*2.4+heel.x*3.48;
    float flight=min(1.,age*(1.57+.62*sin(unit*.674)));
    vec2 offset=flight*(.146+energy*.17)*vec2(cos(angle),sin(angle));
    float lift=(.29+.54*energy)*(1.-flight)*flight;
    float size=.021+.019*energy;
    if(unit<.1){
     lift=.038+.084*age;size=.174+age*.36;
    }else{
     fade*=1.-smoothstep(.58,1.,flight);
     if(wet<.5)size*=.67;
    }
    eye=viewMatrix*vec4(p+vec3(offset.x,lift+offset.y*slope,offset.y),1.);
    eye.xy+=position.xy*size;
   }
   vec3 dust=vec3(.839,.599,.302)*(1.-.69*night);
   tint=vec4(mix(dust,vec3(.79,.946,1.),wet),fade*(wet>.5?.83:unit<.1?.29:.72));
   gl_Position=projectionMatrix*eye;
  }`,`
  varying vec2 local;
  varying vec4 tint;
  varying float ring;
  void main(){
   float r=length(local);
   float mask=ring>0.?1.-smoothstep(.043,.164,abs(r-.81)):1.-smoothstep(.012,.932,r);
   gl_FragColor=vec4(tint.rgb,tint.a*mask);
   #include <colorspace_fragment>
  }`,false)
 mesh.name='脚下 · 水花与尘土'
 const geo=mesh.geometry
 for(const a of Object.values(geo.attributes))if(a.isInstancedBufferAttribute)a.setUsage(T.DynamicDrawUsage)
 let side=1,cursor=0,accumulated=0,last=-2
 return (area,dx,dz,moved,pace,reset)=>{
  const feet=uniforms.traveller.value,time=uniforms.time.value
  if(reset){accumulated=0;last=-2;for(let i=3;i<hits.length;i+=4)hits[i]=-2}
  const wet=uniforms.shower.value>.05&&area==='town'&&feet.z<.24&&feet.z>-22.4
  const dry=area==='passage'&&(feet.z>1.05||feet.z<-10.18)||
   area==='town'&&feet.z>4.1||area==='pen'||area==='marsh'&&feet.z>=-3.8&&feet.z<11.74
  accumulated+=moved/mix(.5285,.9835,clamp((pace-2.62)/2.63))
  if(accumulated>=1&&moved>.001){
   accumulated%=1;side*=-1
   if(wet||dry){
    const x=feet.x+(.102*side*dz-.108*dx)/moved
    const z=feet.z-(.102*side*dx+.108*dz)/moved
    const y=area==='town'?deck(z)+bank(z):0
    const slope=area==='town'?(deck(z+.02)+bank(z+.02)-deck(z-.02)-bank(z-.02))/.04:0
    for(let j=0;j<stride;j++){
     const index=(cursor*stride+j)*4
     hits.set([x,y+.027,z,time],index)
     motion.set([j,slope,clamp(pace/5.25),wet?1:0],index)
    }
    geo.attributes.heel.needsUpdate=geo.attributes.motion.needsUpdate=true
    last=time;cursor=(cursor+1)%count
   }
  }
  mesh.visible=time-last<.56
 }
}

export function ambience(scene,{time,night,gold,shower}){
 const point=V(),uniforms={time,night,gold,shower,traveller:{value:point}}
 const beams=sunbeams(scene,uniforms),falling=leaves(scene,uniforms),steps=footsteps(scene,uniforms)
 let previous='',last=0,lights
 const fields={}
 return (area,cam,feet)=>{
  const t=uniforms.time.value,dt=t-last
  const dx=feet.x-point.x,dz=feet.z-point.z,distance=Math.hypot(dx,dz)
  const reset=previous!==area||dt>.18||distance>.96||dt<=0
  const pace=reset?0:distance/dt
  last=t;previous=area;point.copy(feet)
  if(lights)lights.visible=false
  if(area){
   if(!fields[area])fields[area]=fireflies(scene,uniforms,area)
   lights=fields[area];lights.visible=true
  }
  beams.visible=area==='passage'&&feet.z>-.4
  falling(area,cam,reset?0:dt,pace)
  steps(area,dx,dz,reset?0:distance,pace,reset)
 }
}
