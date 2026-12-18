import * as T from '../lib/three.module.js'
import {rng} from './art.js'

// The shadow colours on a painted cel change in steps, whereas the scenery
// retains finer gradients. Only diffuse lighting is quantised, never albedo.
export function cels(root){
 root.traverse(mesh=>{
  const m=mesh.material
  if(!m?.isMeshLambertMaterial||m.userData.cel||m.transparent)return
  m.userData.cel=true
  m.onBeforeCompile=shader=>{
   // In profile a drawn mouth wraps visibly past the contour while the
   // pupil follows the nose. Vary just these bands across the curved UVs.
   if(m.userData.face)shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',`
    #include <uv_vertex>
    float side=modelViewMatrix[0].z/length(modelViewMatrix[0].xyz);
    float profile=sign(side)*smoothstep(.63,.985,abs(side));
    float lip=1.-smoothstep(.019,.044,abs(position.y+.08));
    float eye=1.-smoothstep(.018,.033,abs(position.y+.007));
    vMapUv.x+=profile*(.026*eye-.074*lip);
   `)
   shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
    vec3 paintBase=max(diffuseColor.rgb,vec3(.0015));
    vec3 paintLight=(reflectedLight.directDiffuse+reflectedLight.indirectDiffuse)/paintBase;
    float shade=dot(paintLight,vec3(.28,.56,.16));
    float level=.46+.268*smoothstep(.427,.494,shade)+.286*smoothstep(.717,.753,shade);
    vec3 split=mix(vec3(.96,.84,.91),vec3(1.,1.,.98),smoothstep(.47,.60,shade));
    vec3 celLight=paintLight*mix(1.,level/max(shade,.28),.867)*split;
    float fill=clamp(1.0-dot(normal,vec3(0.,0.,1.)),0.,1.);
    outgoingLight=diffuseColor.rgb*celLight*(1.-.106*smoothstep(.604,.646,fill))+totalEmissiveRadiance;
    #include <opaque_fragment>`)
  }
  m.customProgramCacheKey=()=> m.userData.face?'painted-face':'painted-cel'
  m.needsUpdate=true
 })
}

// A repeated tile of fine grain, clumps of pigment and longer brush marks.
// Keep the random seed and grain stationary between frames.
function paper(){
 const w=512,data=new Uint8Array(w*w*4),r=rng(20010720)
 for(let i=0;i<w*w;i++){
  data[4*i]=r()*256;data[4*i+1]=r()*256;data[4*i+2]=r()*256;data[4*i+3]=255
 }
 const tile=new T.DataTexture(data,w,w,T.RGBAFormat)
 tile.wrapS=tile.wrapT=T.RepeatWrapping
 tile.minFilter=tile.magFilter=T.LinearFilter;tile.needsUpdate=true
 return tile
}
// Translucent clusters of sunlight. Project the same tile over the road,
// tree trunks, arch and moving actors so the patches stay put on a pan.
function canopy(){
 const sheet=document.createElement('canvas'),r=rng(55493)
 sheet.width=sheet.height=512
 const c=sheet.getContext('2d')
 c.fillStyle='#161616';c.fillRect(0,0,512,512)
 c.fillStyle='#fff'
 for(let i=0;i<84;i++){
  const cx=512*r(),cy=512*r(),spread=14+27*r(),angle=r()*Math.PI
  for(let j=0;j<48;j++){
   const a=r()*Math.PI*2,rad=spread*r()**.64
   const x=cx+Math.cos(a)*rad,y=cy+.78*Math.sin(a)*rad
   const size=j===0?spread*.97:2+11*r(),tilt=angle+.95*Math.sin(a)
   c.globalAlpha=j===0?.15:.08+r()*.53
   // Wrap the brush stroke, including its outer fringe.
   for(let dx=-512;dx<=512;dx+=512)for(let dy=-512;dy<=512;dy+=512){
    if(Math.abs(x+dx-256)>256+size||Math.abs(y+dy-256)>256+size)continue
    c.beginPath();c.ellipse(x+dx,y+dy,size,.54*size,tilt,0,Math.PI*2);c.fill()
   }
  }
 }
 const tile=new T.CanvasTexture(sheet)
 tile.wrapS=tile.wrapT=T.RepeatWrapping
 return tile
}
const pigment=`
 varying vec2 coords;
 varying vec3 ray;
 uniform sampler2D source,zBuffer,sheet,canopy;
 uniform vec3 eye,feet;
 uniform vec2 pixel;
 uniform float night,room,inkStrength,softLight,grade,place,clock,shower;
 const vec3 intensity=vec3(.27,.57,.16);
 float eyeZ(vec2 uv){
  return .042/max(1.0-texture2D(zBuffer,uv).x*.99988649,.0001);
 }
 vec3 colour(vec2 uv){return texture2D(source,uv).rgb;}
 void main(){
  vec2 px=gl_FragCoord.xy;
  vec3 tooth=texture2D(sheet,px/512.).rgb-.5;
  vec3 dab=texture2D(sheet,(px*vec2(.16,.38)+vec2(px.y*.073,px.x*.031))/512.).rgb-.5;
  vec3 wash=texture2D(sheet,(px*.067+dab.rg*.27)/512.).rgb-.5;
  float form=1.-smoothstep(2.45,6.85,eyeZ(coords));
  vec2 uv=coords+pixel*(tooth.rg*.105+dab.gb*.26+wash.bg*.27)*(1.-.65*form);
  vec2 h=vec2(pixel.x,0.),v=vec2(0.,pixel.y);
  float z=eyeZ(coords);
  vec4 dz=vec4(eyeZ(coords+h),eyeZ(coords-h),eyeZ(coords+v),eyeZ(coords-v))/z-1.;
  float nearSurface=1.-smoothstep(11.,62.,z);
  float cut=max(max(dz.x,dz.y),max(dz.z,dz.w));
  float boundary=smoothstep(.019,.135,cut)*(.48+.52*nearSurface);
  float crease=max(abs(dz.x+dz.y),abs(dz.z+dz.w));
  float edge=smoothstep(.018,.070,crease)*.47*(.57+.43*nearSurface);
  vec3 raw=colour(uv);
  vec3 a=colour(uv+h),b=colour(uv-h),c=colour(uv+v),d=colour(uv-v);
  vec3 clean=(a+b+c+d)*.25;
  float lum=dot(raw,intensity);
  vec3 delta=abs(a-b)+abs(c-d);
  float border=smoothstep(.105,.865,dot(delta,intensity));
  // A broken, coloured pencil follows the tone boundary. Darken mostly
  // on the darker bank of the stroke to retain whites in the eyes.
  float bank=smoothstep(-.07,.073,dot(clean,intensity)-lum);
  float stroke=smoothstep(.043,.33,dot(delta,intensity));
  float ink=max(boundary,edge)+(.22+.22*bank)*border+form*.45*stroke*bank;
  ink=clamp(ink*(.92+dab.x*.28+tooth.y*.18),0.,1.);
  vec3 hue=mix(raw,clean,.208-.154*border);
  // Two short bristle samples along the local tangent. Gate them by colour
  // difference to keep roof tiles and adjacent leaves separate.
  vec2 slope=vec2(dot(a-b,intensity),dot(c-d,intensity));
  vec2 tangent=vec2(slope.y,-slope.x)*inversesqrt(.00002+dot(slope,slope));
  vec2 ofs=pixel*(tangent*(1.95+.83*wash.r)+.39*dab.xy);
  vec3 paintA=colour(uv+ofs),paintB=colour(uv-ofs);
  float wet=.166*(1.-.84*form)*(1.-.85*border);
  hue=mix(hue,paintA,wet*(1.-smoothstep(.021,.166,length(paintA-raw))));
  hue=mix(hue,paintB,wet*(1.-smoothstep(.021,.166,length(paintB-raw))));
  // Broad, extremely soft light spills from the windows, lamps and clouds.
  vec3 glow=texture2D(source,uv,4.32).rgb;
  vec3 farGlow=texture2D(source,uv,5.86).rgb;
  float spill=smoothstep(.19,.75,dot(glow,intensity));
  hue+=softLight*(.045+.21*spill)*glow*(1.-min(1.,lum));
  hue+=softLight*.062*farGlow;
  vec3 base=pow(max(vec3(.00008),hue),vec3(1./2.20));
  float value=dot(base,intensity);
  // Indigo in the darks, warm paper in highlights, a softer shoulder indoors.
  float shade=1.-smoothstep(.07,.65,value);
  vec3 shadow=vec3(.052,.044,.071)+night*vec3(.021,.01,.018);
  vec3 dryPaper=vec3(.985,.974,.927);
  vec3 mixColor=mix(vec3(value),base,grade);
  mixColor=mixColor*mix(vec3(.919,.925,.94),dryPaper,value)+shadow*shade;
  mixColor+=vec3(.015,.019,.022)*(1.-room);
  mixColor=mix(mixColor,vec3(.92,.896,.816),room*.042);
  vec3 line=mix(vec3(.075,.067,.112),mixColor*vec3(.32,.25,.29),.62);
  float density=inkStrength*ink*(.73+.29*nearSurface)*smoothstep(.05,.28,value);
  mixColor=mix(mixColor,line,density);
  if(place>.5){
   vec3 p=eye+ray*z;
   float ground=1.-smoothstep(.02,.064,p.y);
   if(place<1.5){
    // The light and the broad cast shadows share the slope of the
    // sunbeams. Mix two layers of foliage drifting in opposite directions.
    if(p.z>.3&&z<30.){
     vec2 printUV=p.xz+p.y*vec2(.66,-.46);
     vec2 wind=vec2(sin(.63*clock+printUV.y),cos(.53*clock+printUV.x));
     vec2 leaf=printUV*.117;
     float gap=.62*texture2D(canopy,leaf+wind*.004,1.72).r
              +.38*texture2D(canopy,leaf.yx*1.7-wind*.007,1.52).r;
     vec2 spot=printUV-vec2(.35,6.55);
     float glade=exp(-.46*dot(spot,spot));
     float pool=smoothstep(.14,.7,gap+.22*glade);
     float daylight=smoothstep(.39,1.67,p.z)*(1.-night*.84)*(1.-.48*smoothstep(.64,.94,value));
     vec3 tone=mix(vec3(.76,.861,.913),vec3(1.253,1.216,1.044),pool);
     mixColor*=mix(vec3(1.),tone,daylight);
     mixColor+=vec3(.048,.037,.007)*pool*daylight;
    }
    // A warm rectangle, divided by the window lattice, falls across
    // the flagstones in each recess. Keep the vault cool and dim.
    if(p.z<1.1&&p.z>-11.){
     float inside=smoothstep(-11.,-8.9,p.z)*(1.-smoothstep(-1.3,1.1,p.z));
     mixColor*=mix(vec3(1.),vec3(.72,.73,.824),inside);
     float u=abs(p.x),v=abs(fract((p.z+3.143+.19*(2.3-u))/2.718)-.5)*2.718;
     float windowLight=smoothstep(.57,1.05,u)*(1.-smoothstep(1.87,2.145,u))*(1.-smoothstep(.39,.57,v));
     float frame=smoothstep(.028,.118,abs(fract(5.65*v)-.5))*smoothstep(.022,.133,abs(fract(2.8*u)-.5));
     mixColor+=vec3(.325,.181,.066)*inside*ground*windowLight*(.35+.65*frame);
    }
   }else if(place<2.5){
    if(p.z>4.&&p.z<43.&&abs(p.x)<5.4&&night>0.){
     // Separate warm pools under the stalls and festoon lights.
     float shop=smoothstep(2.,4.9,abs(p.x))*(.68+.32*cos(p.z*2.38));
     vec4 dz=p.z-vec4(15.1,23.9,34.,40.1)-p.x*vec4(.143,-.32,.13,.036);
     float light=dot(vec4(1.),1./(1.+.72*dz*dz))*(.58+.19*cos(4.34*p.x));
     float paving=1.-smoothstep(.03,.82,p.y);
     float end=smoothstep(5.,8.,p.z)*(1.-smoothstep(40.,43.,p.z))*(1.-smoothstep(4.6,5.4,abs(p.x)));
     mixColor+=vec3(.24,.11,.034)*night*end*(paving*light+shop*(.43+.57*paving));
    }else if(shower>0.&&p.z<0.&&p.z>-22.&&abs(p.x)<3.1){
     float wet=1.-smoothstep(.04,.1,abs(p.y+1.02*sin(.14279967*p.z)));
     float grain=texture2D(sheet,p.xz*vec2(.005,.018),.41).g;
     float glint=(.48+.52*grain)*smoothstep(1.,3.,abs(p.x)+.52*grain);
     mixColor=mix(mixColor,mix(vec3(.53,.68,.75),vec3(.73,.29,.25),glint),wet*shower*(.27+.23*grain));
    }
   }
   // Deep teal in shadow, sunlit paper in the highs.
   mixColor=(mixColor-vec3(.422,.422,.428))*(1.09+.073*night)+vec3(.422,.422,.428);
   mixColor+=vec3(-.018,.006,.021)*shade;
   vec3 under=(p-feet)*vec3(1.,3.2,1.);
   mixColor*=1.-.34*(1.-smoothstep(.004,.106,dot(under,under)));
  }
  mixColor+=form*(1.-night)*vec3(.003,.004,-.003);
  float fiber=dot(tooth,vec3(.025,.012,.009))+.022*dab.x+.016*wash.z;
  mixColor+=(fiber*(.56+.48*value)+wash*vec3(.014,.015,.018)+.004*tooth)*(1.-.58*form);
  vec2 corner=(coords-.5)*vec2(1.,.8);
  mixColor*=1.-dot(corner,corner)*(.105+night*.063);
  gl_FragColor=vec4(mixColor,1.);
 }`

export function createPainter(renderer){
 let enabled=renderer.capabilities.isWebGL2
 if(!enabled)return {render:(scene,cam)=>renderer.render(scene,cam),toggle:()=>false,quality:()=>0}
 const maxSamples=Math.min(4,renderer.capabilities.maxSamples)
 const target=new T.WebGLRenderTarget(1,1,{
  depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType),depthBuffer:true,
  colorSpace:T.SRGBColorSpace,generateMipmaps:true,minFilter:T.LinearMipMapLinearFilter,
  samples:matchMedia('(pointer: coarse)').matches?0:maxSamples
 })
 function quality(samples){
  const next=samples>0?maxSamples:0
  // Three rebuilds a disposed target on first use. Keep the JS texture
  // references in the shader while releasing all GPU buffers, including depth.
  if(target.samples!==next){target.dispose();target.samples=next}
  return target.samples
 }
 const quadScene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,0,2)
 const uniforms={
  source:{value:target.texture},zBuffer:{value:target.depthTexture},sheet:{value:paper()},canopy:{value:canopy()},
  basis:{value:new T.Matrix3()},eye:{value:new T.Vector3()},feet:{value:new T.Vector3()},scale:{value:new T.Vector2()},
  place:{value:0},clock:{value:0},shower:{value:0},
  pixel:{value:new T.Vector2()},night:{value:0},room:{value:0},grade:{value:1},
  inkStrength:{value:.67},softLight:{value:1}
 }
 const mat=new T.ShaderMaterial({
  uniforms,depthTest:false,depthWrite:false,
  vertexShader:`
   varying vec2 coords;
   varying vec3 ray;
   uniform mat3 basis;
   uniform vec2 scale;
   void main(){
    coords=uv;ray=basis*vec3(position.xy*scale,-1.);
    gl_Position=vec4(position.xy,0.,1.);
   }`,
  fragmentShader:pigment
 })
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),mat)
 quad.frustumCulled=false;quadScene.add(quad)
 function size(width,height){
  if(target.width!==width||target.height!==height){
   target.setSize(width,height)
   uniforms.pixel.value.set(1/width,1/height)
  }
 }
 function render(scene,cam,mode,night=0){
  if(!enabled){renderer.render(scene,cam);return}
  const room=mode==='hall'||mode==='boiler'||mode==='office'
  uniforms.room.value=Number(room)
  uniforms.night.value=night
  uniforms.inkStrength.value=mode==='portrait'?.865:mode==='seat'?.76:mode==='side'?.51:room?.67:.69
  uniforms.grade.value=(room?.825:mode==='side'?.985:.932)-night*.052
  uniforms.softLight.value=mode==='portrait'?.082:mode==='hall'?.85:mode==='office'?.47:mode==='seat'?.22:.215+night*1.09
  renderer.setRenderTarget(target)
  renderer.render(scene,cam)
  const projection=cam.projectionMatrix.elements
  uniforms.basis.value.setFromMatrix4(cam.matrixWorld)
  uniforms.scale.value.set(1/projection[0],1/projection[5])
  uniforms.eye.value.copy(cam.position)
  const outside=scene.userData.outside
  if(outside)uniforms.feet.value.copy(outside.feet)
  uniforms.place.value=outside?.place||0
  uniforms.clock.value=outside?.time||0
  uniforms.shower.value=outside?.shower||0
  renderer.setRenderTarget(null)
  renderer.render(quadScene,camera)
 }
 return {render,quality,size,toggle(){
  enabled=!enabled
  if(!enabled)target.dispose()
  return enabled
 }}
}

