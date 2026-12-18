import * as T from '../lib/three.module.js'
import {V,rng,mix} from './art.js'
import {bridgeRain} from './rain.js'
import {ambience} from './ambience.js'
// An angular strip surrounds the observer. The value channel stores light
// within each cloud, and the alpha channel stores how much sky shows through.
// Bake the banks once instead of evaluating volumes in every water pixel.
function cloudStudy(){
 const w=4096,h=640,px=w/(Math.PI*2),rand=rng(41239)
 const sheet=document.createElement('canvas')
 sheet.width=w;sheet.height=h
 const c=sheet.getContext('2d')
 c.translate(w*.5,h);c.scale(1,-1)
 function dab(x,y,rx,ry,tone,opacity,tilt=0){
  if(rx<.18||ry<.18)return
  const level=Math.floor(Math.min(255,Math.max(0,tone*255)))
  c.fillStyle='rgb('+level+',0,0)';c.globalAlpha=opacity
  c.beginPath();c.ellipse(x,y,rx,ry,tilt,0,2*Math.PI);c.fill()
 }
 function lobe(x,y,rx,ry,tone,alpha){
  // The top edge catches light, while the underside dissolves into the sky.
  for(let i=0;i<14;i++){
   const u=i/14
   dab(x-rx*u*.12,y+ry*u*.3,rx*(1.16-.72*u),ry*(1.12-.43*u),
    tone-.25+.35*u,alpha*(.10+.26*u))
  }
  for(let i=0;i<50;i++){
   const a=rand()*6.283,dx=Math.cos(a),dy=Math.sin(a)
   const f=.7+rand()*.36,b=.05+.31*rand()**2
   const ox=x+rx*f*dx,oy=y+ry*f*dy
   const value=tone+.21*dy-.083*dx+rand()*.22-.23
   dab(ox,oy,rx*b,ry*b,value,alpha*.27)
   dab(ox-rx*b*.17,oy+ry*b*.22,rx*b*.83,ry*b*.78,value+.1,alpha*.19)
   dab(ox-rx*b*.29,oy+ry*b*.49,rx*b*.63,ry*b*.26,value+.18,alpha*.26,-.25*dx)
  }
 }
 function bank(az,base,width,height,alpha=1){
  const x=az*px,y=base*px,b=width*px,r=height*px
  // Low wind-swept trails, then distant peaks, then the broken lower rim.
  for(let i=0;i<85;i++){
   const u=2*rand()-1
   const tone=.26+rand()*.47
   dab(x+u*b*.56,y+rand()*r*.13,b*(.023+rand()*.16),(.01+.04*rand())*r,tone,alpha*.09,rand()*.045-.02)
  }
  const peak=(rand()-.5)*.47
  const count=10+Math.round(1.9*b/r)
  for(let i=0;i<count;i++){
   const u=(i/count-.5),shape=Math.max(.1,Math.cos(u*Math.PI))
   const plume=Math.exp(-19*(u-peak)**2)
   const length=r*(.29+.319*plume+.394*rand())*shape
   const size=length*(.29+rand()*.25)
   lobe(x+u*b,y+length-size,size*(1.03+rand()*.43),size,.786+rand()*.185,alpha)
  }
  for(let i=0;i<12;i++){
   const u=i/12-.5
   const t=.1+.9*Math.cos(u*Math.PI)
   const size=(.096+rand()*.17)*r*t
   lobe(x+u*b,y+.08*r+size*.65,size*1.62,size,.314+rand()*.28,alpha*.71)
  }
  for(let j=0;j<125;j++){
   const u=(rand()-.5)*1.07
   dab(x+u*b,y+rand()*r*.14,b*(.01+rand()*.08),r*(.003+rand()*.018),rand()*.56,alpha*.105,rand()*.065-.036)
  }
 }
 // Low clouds are visible between the train window frames in still 042.
 bank(-.03,.008,.878,.158)
 bank(.454,.032,.382,.087,.89)
 bank(-.637,.049,.367,.1,.84)
 bank(-1.31,.062,.805,.254)
 bank(1.422,.062,1.23,.253)
 bank(2.448,.012,.802,.142,.86)
 bank(-2.51,.018,.94,.192,.82)
 // The higher group sits behind the steam pipe in 040. Leave generous
 // patches of blue between the large, sunlit masses over the town.
 bank(.085,.3,.511,.181)
 bank(.525,.365,.252,.126,.77)
 bank(-.648,.275,.498,.109,.76)
 bank(-1.75,.386,.777,.229)
 bank(1.943,.274,.633,.263)
 bank(-2.758,.299,.401,.193)
 bank(2.805,.379,.467,.133)
 lobe(120,265,40,29,.862,.86)
 lobe(74,242,30,15,.676,.81)
 lobe(-87,222,52,19,.663,.76)
 bank(1.165,.401,.551,.145,.74)
 bank(1.619,.355,.378,.068,.67)
 bank(-.332,.384,.471,.105,.73)
 for(let i=0;i<31;i++){
  const az=rand()*5.8-2.9,y=.179+rand()*.67
  const rx=.065+rand()*.282
  for(let j=0;j<56;j++){
   const a=rand()-.5
   dab((az+rx*a)*px,(y+a*.018+rand()*.008)*px,rx*px*rand()*.27,rand()**2*4+.36,.74+rand()*.23,.087,.06)
  }
 }
 const tex=new T.CanvasTexture(sheet)
 tex.wrapS=T.RepeatWrapping;tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter
 return tex
}
const noiseCode=`
uniform sampler2D grain,evening,skyPaint;
uniform float rail,paintReady,garden;
uniform float time,night,gold,shower;
float n(vec2 p){return texture2D(grain,fract(p)).r;}
vec3 horizon(vec3 d){
 float h=clamp(d.y,0.,1.);
 float elev=asin(h),az=atan(d.x,-d.z);
 float towardBridge=1.-rail;
 vec3 zen=mix(vec3(.017,.57,.829),vec3(.249,.369,.676),gold);
 vec3 base=mix(mix(vec3(.755,.905,.893),vec3(.555,.821,.915),rail),vec3(1.,.697,.535),gold);
 zen=mix(zen,vec3(.069,.091,.154),night);
 base=mix(base,vec3(.338,.348,.414),night);
 float slope=smoothstep(-.11,mix(.58,.429,rail),h);
 vec3 rgb=mix(base,zen,slope);
 rgb+=vec3(-.022,.045,.039)*smoothstep(.06,.33,h)*(1.-smoothstep(.34,.51,h))*(1.-night)*(1.-gold);
 // The sunlit side of the bridge looks toward the pale turquoise haze
 // behind the cliff, as seen from the railing in 020.
 float haze=towardBridge*(1.-night)*(1.-gold)*smoothstep(.16,.89,d.x)*(1.-smoothstep(.35,.58,h));
 rgb=mix(rgb,vec3(.618,.86,.856),haze*.52);
 // Keep the banks in the same quadrant for late arrivals at the pier.
 float drift=.072*sin(time*.022)+.038*h*sin(time*.037);
 vec2 p=vec2(az+drift,elev);
 float body=n(p*.089)-.5;
 float edge=n(p*.253+body*.012)-.5;
 float fleck=n(p*.614+edge*.01)-.5;
 float drag=n(p*vec2(1.5,3.4)+fleck*.009)-.5;
 float rough=body*.026+edge*.016+fleck*.007+drag*.003;
 vec2 uv=vec2(.5+(p.x+rough)*.15915494,elev*1.018+rough);
 uv.x+=towardBridge*(.084-.013*h);
 uv.y+=haze*.026;
 vec4 layer=texture2D(skyPaint,uv);
 float opacity=layer.a*smoothstep(.001,.018,h);
 // The sea shares the same moon and sunset as the sky. Use the actual
 // view direction here so that the clouds drift past a stationary disk.
 if(night>.005){
  vec3 moon=normalize(vec3(mix(.64,.116,garden),mix(.395,.362,garden),-1.));
  float radius=length(d-moon);
  // Keep the lunar disk round near the edge of a wide-angle lens.
  vec3 center=mat3(viewMatrix)*moon,ray=mat3(viewMatrix)*d;
  vec2 offset=center.xy/max(.1,-center.z)-ray.xy/max(.1,-ray.z);
  float disk=(1.-smoothstep(.031,.034,length(offset)))*step(radius,.065);
  vec2 stars=vec2(az,elev)*64.;
  vec2 cell=floor(stars);
  vec2 seeds=vec2(n((cell+.5)/128.),n((cell.yx+23.5)/128.));
  vec2 point=fract(seeds*11.);
  float strength=smoothstep(.936,1.,seeds.x);
  float star=strength*(1.-smoothstep(.012,.112,length(fract(stars)-point)));
  float pulse=.71+.29*cos(1.76*time+313.*seeds.y);
  rgb+=vec3(.93,.916,.76)*night*(1.-shower)*star*pulse*smoothstep(.1,.38,h);
  rgb+=vec3(.27,.388,.52)*night*exp(-11.5*radius);
  float terminator=1.-smoothstep(.015,.049,length(offset+vec2(.012,-.011)));
  rgb=mix(rgb,vec3(.846,.829,.725)+fleck*.091+.159*terminator,disk*night);
 }else if(gold>.005&&rail<.5){
  vec3 sun=normalize(vec3(-.81,.268,.80));
  float radius=length(d-sun);
  rgb+=vec3(.47,.223,.094)*gold*exp(-5.49*radius);
  rgb=mix(rgb,vec3(1.,.978,.799),gold*(1.-smoothstep(.043,.048,radius)));
 }
 float value=clamp(layer.r+body*.185+edge*.127+fleck*.076+drag*.032,0.,1.);
 vec3 bright=mix(vec3(.978,.999,1.),vec3(1.,.815,.682),gold);
 vec3 shade=mix(vec3(.49,.665,.779),vec3(.515,.44,.552),gold);
 vec3 cloud=mix(shade,bright,smoothstep(.171,.959,value));
 cloud=mix(cloud,vec3(.806,.9,.903),haze*.323);
 cloud=mix(cloud,vec3(.188,.187,.243)+value*vec3(.143,.126,.102),night);
 rgb=mix(rgb,cloud,opacity*(.974-night*.41));
 if(shower>.001){
  // Reuse the painted billows for a much lower, flatter ceiling. Let the
  // turquoise light along the river show through the banks of drizzle.
  vec4 bank=texture2D(skyPaint,vec2(uv.x-.26+time*.00072,uv.y*.77+.072));
  float grey=body*.063+edge*.03+fleck*.008+drag*.007;
  vec3 rainCloud=mix(vec3(.734,.850,.856),vec3(.324,.468,.575),smoothstep(.02,.63,h));
  rainCloud+=grey+(bank.r-.61)*bank.a*.154+(value-.65)*opacity*.165;
  rgb=mix(rgb,rainCloud,shower*.965);
 }
 // Project only the sky above the roofline in still 043, leaving the
 // railway, shore and reflected carriage entirely in world space.
 if (rail*gold*paintReady>.001) {
  float u=.5+atan(d.x,-d.z)*.681+.012*sin(time*.04);
  float v=clamp(.00+atan(max(0.,d.y),max(.01,-d.z))*1.107,0.,1.);
  vec3 clouds=texture2D(evening,vec2(u,.331+v)).rgb;
  clouds=mix(vec3(.332,.297,.407),clouds,smoothstep(0.,.063,h));
  rgb=mix(rgb,clouds,rail*gold*paintReady*(1.-smoothstep(.613,.762,v)));
 }
 return rgb;
}`
function program(uniforms,fragmentShader){
 return new T.ShaderMaterial({side:T.DoubleSide,uniforms,
 vertexShader:`varying vec3 wp;void main(){wp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
 fragmentShader:`varying vec3 wp;${noiseCode}
 void main(){vec3 ray=normalize(wp-cameraPosition);${fragmentShader}
 gl_FragColor=vec4(pow(max(vec3(0.),color),vec3(2.2)),1.);
 #include <colorspace_fragment>
 }`})
}
export function atmosphere(scene){
 const r=rng(74649),data=new Uint8Array(128*128);for(let i=0;i<data.length;i++)data[i]=r()*256;
 const tex=new T.DataTexture(data,128,128,T.RedFormat)
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.magFilter=tex.minFilter=T.LinearFilter;tex.needsUpdate=true
 const uniforms={grain:{value:tex},time:{value:0},night:{value:0},gold:{value:0}}
 uniforms.shower={value:0}
 uniforms.garden={value:0}
 uniforms.skyPaint={value:cloudStudy()}
 uniforms.rail={value:0}
 uniforms.paintReady={value:0}
 const texture=new T.TextureLoader().load(typeof SUNSET_JPEG==='string'?SUNSET_JPEG:(window.__stills?.[43]||''),()=>{uniforms.paintReady.value=1})
 texture.wrapS=T.MirroredRepeatWrapping
 uniforms.evening={value:texture}
 const skyMat=program(uniforms,`
 vec3 color=horizon(ray);
 `)
 const sky=new T.Mesh(new T.SphereGeometry(285,36,22),skyMat);
 skyMat.depthWrite=false;sky.renderOrder=-10;sky.frustumCulled=false;scene.add(sky);
 const waterMat=program(uniforms,`
 vec2 p=wp.xz;
 float dist=length(wp-cameraPosition);
 vec2 st=p*vec2(.002,.012);
 float ripple=n(st+vec2(time*.0009,time*.005))*.6+n(st*1.93-vec2(.011,time*.0064))*.4;
 float chop=n(st*vec2(2.42,5.24)+vec2(time*.004,-time*.012+ripple*.008));
 float brush=n(st*vec2(7.1,14.3)+vec2(.33-time*.004,time*.028+chop*.014));
 float wake=(chop-.5)*.72+(brush-.5)*.28;
 float r=ripple-.5;
 vec3 d=reflect(ray,normalize(vec3(r*.051+wake*.024,1.,r*.11+wake*.094)));
 vec3 sea=mix(vec3(.04,.533,.628),vec3(.425,.423,.568),gold);
 sea=mix(sea,vec3(.038,.132,.184),night);
 sea=mix(sea,vec3(.267,.449,.498),shower);
 vec3 color=mix(sea,horizon(d),.17+.52*pow(1.-abs(ray.y),2.));
 color+=r*.076+wake*.063;
 float gleam=smoothstep(.72,.857,ripple*.28+brush*.36+chop*.36)*(1.-smoothstep(17.,88.,dist));
 color+=vec3(.75,.81,.81)*gleam*(1.-.7*night);
 color=mix(color,horizon(vec3(1.,.002,0.)),smoothstep(58.,205.,dist)*.73);
 if(rail>.5){
  vec3 seaBlue=mix(vec3(.075,.518,.717),vec3(.382,.728,.87),smoothstep(0.,.15,ray.y+.15));
  seaBlue+=.093*r+.12*wake+.29*gleam;
  color=mix(color,seaBlue,.83*(1.-max(gold,night)));
 }
 if (rail*gold*paintReady>.001) {
  vec3 sunset=horizon(normalize(vec3(ray.x,abs(ray.y)*1.51+r*.076,ray.z)));
  color=mix(color,mix(vec3(.425,.40,.562),sunset,.62)+.024*r,rail*gold*paintReady);
 }
 `)
 const water=new T.Mesh(new T.PlaneGeometry(500,500),waterMat)
 water.rotation.x=-Math.PI/2;water.position.y=-6.5;scene.add(water)
 const hemi=new T.HemisphereLight('#fff9e5','#ddd3c7',1.72)
 const sun=new T.DirectionalLight(0xffeed2,1.85)
 sun.castShadow=true;sun.shadow.mapSize.set(2048,2048)
 Object.assign(sun.shadow.camera,{near:.5,far:115,left:-27,right:27,bottom:-27,top:27});sun.shadow.camera.updateProjectionMatrix()
 sun.shadow.normalBias=.023;sun.shadow.bias=-.00029;sun.shadow.radius=2
 scene.add(hemi,sun,sun.target)
 const fog=new T.FogExp2(0xaedbdc,.0095);scene.fog=fog
 const tint=(target,a,b,c,g,d)=>target.set(a).lerp(temp.set(b),g).lerp(temp.set(c),d)
 const temp=new T.Color()
 let rainField
 const effects=ambience(scene,uniforms)
 const outside=scene.userData.outside={place:0,time:0,shower:0,feet:V()}
 function update(t,cam,focus,g,d,inside,train,rain=0,area=''){
  const shower=inside||train?0:Math.min(1,Math.max(0,rain))
  outside.time=t;outside.shower=shower;outside.feet.copy(focus)
  outside.place=area==='passage'?1:area==='town'?2:area==='pen'||(area==='marsh'&&focus.z>=-4)?3:0
  uniforms.garden.value=area==='marsh'?1:0
  uniforms.shower.value=shower
  if(shower>0&&!rainField)rainField=bridgeRain(scene,uniforms)
  if(rainField)rainField.visible=shower>0
  sky.position.copy(cam.position);sky.visible=water.visible=!inside;
  uniforms.rail.value=train?1:0;uniforms.night.value=d;uniforms.gold.value=g;uniforms.time.value=t;
  effects(outside.place?area:'',cam,focus)
  tint(fog.color,'#bfdbd6','#e7afa2','#293346',g,d);fog.density=train?.004:inside?.014:.0095
  if(inside)fog.color.set('#8d5e44')
  sun.position.copy(focus).add(V(-23,34-g*18,17))
  sun.target.position.copy(focus)
  hemi.intensity=inside?1.92:mix(1.84,1.4,g)*(1-.32*d)
  sun.intensity=inside?.08:mix(1.94,1.55,g)*(1-.59*d)
  tint(hemi.color,'#fffce9','#ffd9c3','#8e9bc5',g,d)
  tint(hemi.groundColor,'#e5d9ce','#fbad99','#635278',g,d)
  tint(sun.color,'#fff3dc','#ffcb8a','#c1d5ff',g,d)
  if(shower>0){
   fog.color.lerp(temp.set('#adced2'),shower)
   fog.density=mix(fog.density,.0178,shower)
   sun.color.lerp(temp.set('#daf0ff'),shower)
   sun.intensity=mix(sun.intensity,.38,shower)
   hemi.color.lerp(temp.set('#d3e9fd'),shower)
   hemi.groundColor.lerp(temp.set('#afc7d1'),shower)
   hemi.intensity=mix(hemi.intensity,2.02,shower)
  }
  if(inside){hemi.color.set('#ffebc4');hemi.groundColor.set('#ffc68c')}
 }
 return {update,water,sun,hemi}
}
