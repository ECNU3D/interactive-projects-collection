import * as T from 'three'
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js'
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js'
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js'
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js'
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js'

// 画面后期：柔和泛光、分区调色、太阳眩光、暗角和远景空气感。
// 室内、地下与首领战场使用同一条管线，只调整强度。
// 远景空气感：把线性雾改成前缓后急的曲线，远处先褪色变灰，再融进地平线的天色。
// 所有用雾的材质都会经过这段，所以在模块载入时改写一次。
T.ShaderChunk.fog_fragment=`#ifdef USE_FOG
 #ifdef FOG_EXP2
  float fogFactor=1.0-exp(-fogDensity*fogDensity*vFogDepth*vFogDepth);
 #else
  float fogT=clamp((vFogDepth-fogNear)/(fogFar-fogNear),0.,1.);
  float fogFactor=min(.97,1.0-exp(-1.7*fogT*fogT-.95*fogT));
  float fogLum=dot(gl_FragColor.rgb,vec3(.299,.587,.114));
  gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(fogLum)*.85+fogColor*.15,smoothstep(.04,.55,fogT)*.32);
 #endif
 gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,fogFactor);
#endif`
const Grade={
 uniforms:{tDiffuse:{value:null},sun:{value:new T.Vector2(.5,.8)},sunVis:{value:0},aspect:{value:1},vignette:{value:.32},sat:{value:1.08},warmth:{value:1},dusk:{value:0},heat:{value:0},time:{value:0},flash:{value:0},rays:{value:1},contrast:{value:.32},calm:{value:1}},
 vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`uniform sampler2D tDiffuse;uniform vec2 sun;uniform float sunVis,aspect,vignette,sat,warmth,dusk,heat,time,flash,rays,contrast,calm;varying vec2 vUv;
 void main(){
  vec2 uv=vUv;
  if(heat>.001){float hk=heat*smoothstep(.75,.15,vUv.y)*(1.-smoothstep(.25,.5,abs(vUv.x-.5)));uv.x+=hk*.0022*sin(uv.y*64.+time*9.);uv.y+=hk*.0014*cos(uv.x*51.+time*7.);}
  vec4 src=texture2D(tDiffuse,uv);vec3 c=src.rgb;
  float l=dot(c,vec3(.2126,.7152,.0722));
  // 压低黄绿色和过于鲜艳的颜色：草地、树冠的荧光绿偏向橄榄绿，整体饱和度降一些
  float hi=max(c.r,max(c.g,c.b)),lo=min(c.r,min(c.g,c.b)),chroma=(hi-lo)/(hi+1e-4);
  float lime=smoothstep(0.,.22,c.g-c.b)*smoothstep(-.18,.06,c.g-c.r);
  c=mix(c,vec3(l),calm*(.26*lime+.2*smoothstep(.5,.95,chroma)));
  c*=1.-calm*.1*lime;
  c=mix(vec3(l),c,sat);
  vec3 cool=vec3(.9,.96,1.09),warm=vec3(1.06,1.0,.91);
  c*=mix(vec3(1.),mix(cool,warm,smoothstep(.04,.62,l)),warmth);
  c=mix(c,c*vec3(1.08,.9,.8),dusk*.35);
  c=c*(1.+c*.06)/(1.+c*.13);
  // 对比曲线：在接近人眼感受的亮度上做 S 形调整，暗部更沉，亮部更通透
  vec3 pc=pow(max(c,0.),vec3(1./2.2)),qc=clamp(pc,0.,1.);
  qc=mix(qc,qc*qc*(3.-2.*qc),contrast);
  c=pow(qc+max(pc-1.,0.),vec3(2.2));
  vec2 d=(vUv-sun)*vec2(aspect,1.);float r=dot(d,d);
  vec3 glare=vec3(1.,.88,.66)*(.18*exp(-r*9.)+.055*exp(-r*1.1));
  vec2 ghost=(vec2(.5)-sun)*vec2(aspect,1.);
  for(int i=1;i<4;i++){vec2 g=(vUv-(sun+(vec2(.5)-sun)*(.55*float(i))))*vec2(aspect,1.);glare+=vec3(.55,.75,1.)*.018*exp(-dot(g,g)*float(120+i*90));}
  c+=glare*sunVis;
  // 光柱：从画面朝太阳方向采样亮的天空，树冠和山体挡住的地方会留下暗缝
  if(sunVis>.01){
   vec2 st=(sun-vUv)/28.;vec2 q=vUv;float decay=1.;vec3 shaft=vec3(0.);
   for(int i=0;i<28;i++){q+=st;vec3 sc=texture2D(tDiffuse,clamp(q,0.,1.)).rgb;float b=max(0.,dot(sc,vec3(.3,.59,.11))-.78);shaft+=sc*b*decay;decay*=.94;}
   c+=shaft*.09*sunVis*rays;
  }
  vec2 v=vUv-.5;c*=1.-vignette*smoothstep(.12,.62,dot(v,v)*1.9);
  c+=vec3(1.,.95,.8)*flash;
  c+=(fract(sin(dot(vUv*vec2(1733.,947.)+time*7.,vec2(12.9898,78.233)))*43758.5453)-.5)*.006;
  gl_FragColor=vec4(c,src.a);
 }`
}
export function postfx(renderer,lite=false){
 // 手机只保留调色和暗角，不做泛光和光柱
 const size=new T.Vector2();renderer.getSize(size)
 const target=new T.WebGLRenderTarget(size.x,size.y,{type:T.HalfFloatType,samples:lite?2:4})
 const composer=new EffectComposer(renderer,target)
 const pass=new RenderPass(new T.Scene(),new T.PerspectiveCamera())
 const bloom=new UnrealBloomPass(new T.Vector2(size.x/2,size.y/2),.32,.55,.86)
 const grade=new ShaderPass(lite?{...Grade,fragmentShader:Grade.fragmentShader.replace('if(sunVis>.01){','if(false){')}:Grade),out=new OutputPass()
 composer.addPass(pass);if(!lite)composer.addPass(bloom);composer.addPass(grade);composer.addPass(out)
 const u=grade.uniforms,sunPos=new T.Vector3(),toSun=new T.Vector3()
 let enabled=true,t=0
 function setSize(w,h,ratio){composer.setPixelRatio(ratio);composer.setSize(w,h);bloom.resolution.set(w*ratio/2,h*ratio/2);u.aspect.value=w/h}
 // look 决定这一帧的风格：户外按太阳高度调整，室内更暖，地下更冷。
 function render(scene,camera,look={}){
  if(!enabled)return renderer.render(scene,camera)
  pass.scene=scene;pass.camera=camera;t+=1/60
  const {sun,day=1,mode='field',heat=0,flash=0}=look
  u.sunVis.value=0
  if(sun&&mode==='field'){
   toSun.copy(sun).normalize();sunPos.copy(camera.position).addScaledVector(toSun,1000).project(camera)
   const facing=camera.getWorldDirection(new T.Vector3()).dot(toSun)
   if(sunPos.z<1&&facing>0){u.sun.value.set(sunPos.x*.5+.5,sunPos.y*.5+.5);u.sunVis.value=Math.min(1,facing*1.6)*Math.max(0,Math.min(1,day*1.4-.2))}
  }
  u.dusk.value=mode==='field'?Math.max(0,1-Math.abs(day-.55)*3)*.8:0
  u.warmth.value=mode==='indoor'?1.25:mode==='depths'?.55:1
  u.sat.value=mode==='depths'?.94:mode==='arena'?1.02:.97
  u.contrast.value=mode==='indoor'?.2:mode==='depths'?.26:.32
  u.calm.value=mode==='field'?1:.6
  u.vignette.value=mode==='depths'?.5:mode==='arena'?.38:.3
  bloom.strength=mode==='field'?.28+.22*(1-day):mode==='depths'?.48:.34
  bloom.threshold=mode==='field'?.82+.1*day:.72
  u.heat.value=heat;u.time.value=t;u.flash.value=flash;u.rays.value=mode==='field'?1:0
  composer.render()
 }
 function toggle(on){enabled=on}
 function dispose(){composer.dispose();target.dispose()}
 return {render,setSize,toggle,dispose,get enabled(){return enabled}}
}
