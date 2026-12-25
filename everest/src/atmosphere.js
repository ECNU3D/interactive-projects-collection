import * as T from 'three'
import {readSky} from './sky.js'
import {film,lens} from './lens.js'

// Seamless, deterministic density baked once. Linear 3D filtering supplies
// sub-voxel motion at runtime, not a camera-aligned stack of sprites.
export function densityTile(){
 const n=64,bytes=new Uint8Array(n**3)
 let seed=884886
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const sum=new Float32Array(n**3)
 for(let scale=4;scale<=64;scale*=2){
 const field=Float32Array.from({length:scale**3},random)
 const at=(x,y,z)=>field[(x%scale)+scale*((y%scale)+scale*(z%scale))]
 const frac=v=>{let a=v%1;return a*a*(3-2*a)}
 for(let i=0;i<sum.length;i++){
 const x=(i%64)*scale/n,y=((i>>6)%64)*scale/n,z=(i>>12)*scale/n
 const a=x|0,b=y|0,c=z|0,u=frac(x),v=frac(y),w=frac(z)
 const line=(j,k)=>at(a,j,k)*(1-u)+at(a+1,j,k)*u
 const slab=k=>line(b,k)*(1-v)+line(b+1,k)*v
 sum[i]+=(slab(c)*(1-w)+slab(c+1)*w-.5)*(.55*(4/scale)**.86)
 }
 }
 for(let i=0;i<sum.length;i++)bytes[i]=T.MathUtils.clamp(127+sum[i]*332,0,255)
 const tex=new T.Data3DTexture(bytes,n,n,n)
 tex.format=T.RedFormat;tex.minFilter=tex.magFilter=T.LinearFilter
 tex.wrapR=tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.needsUpdate=true
 return tex
}
const vertexShader='varying vec2 coord;void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}'
const common=`varying vec2 coord;uniform highp sampler3D density;uniform sampler2D depthMap,skyMap;
uniform vec3 sun,skyTint;uniform mat3 basis;uniform vec2 fov;
uniform float wind,day,time,level,thin,skyGain,direct,gray,crisp,apex;
${readSky}
vec3 viewRay(){return basis*vec3((2.*coord-1.)*fov,-1.);}
float stopAt(float a,float b){return a*b/(b-texture2D(depthMap,coord).r*(b-a));}
float sampleAir(vec3 p){return texture(density,p).r;}
// Air light of the horizon in the viewing direction. Whitens out in bad weather.
vec3 haze(vec3 d){return mix(skyAt(normalize(vec3(d.x,.035,d.z)))*skyGain,skyTint,gray);}
// Seen from the very top, the shadow of the mountain fills one wedge of directions
// at every distance: a pyramid whose tip lies opposite the sun.
float pyramid(vec3 d){
 vec2 s=normalize(sun.xz);float along=-dot(d.xz,s),wide=abs(dot(d.xz,vec2(-s.y,s.x)));
 float gap=-along*sun.y/length(sun.xz)-wide*.58-d.y;
 return apex*smoothstep(0.,.12,along)*smoothstep(-.004,.016+.05*wide,gap);
}
`
// Integrate the cloud layer only between ray/altitude intersections, capped
// by the real mountain depth. Extinction uses step length in world metres.
const clouds=common+`
float cloud(vec3 p){
 vec3 q=(p+vec3(-time*15.,0.,time*3.))*vec3(.00022,.00043,.00022);
 float n=sampleAir(q)*.72+.28*sampleAir(q*3.7+vec3(time*.004,0.,0.));
 float h=(p.y-level)/680.;
 // Billowing tops, flat undersides.
 float body=n-.31*h*h-.10*max(h,0.)*sampleAir(q*9.1)+.05*wind-thin;
 float fine=sampleAir(q*13.);
 if(crisp<=0.)return smoothstep(.45,.80,body)*(.4+.6*fine);
 // Low sun over a broken cloud sea: firmer heaps with open valleys between them.
 body+=crisp*(.17*(fine-.5)+.10*(sampleAir(q*31.)-.5)-.015);
 return smoothstep(.45,mix(.80,.66,crisp),body)*(.4+.6*fine);
}
void main(){
 vec3 ray=viewRay(),d=normalize(ray);
 float sy=abs(d.y)<.0001?.0001:d.y;
 float a=(level-680.)/sy,b=(level+680.)/sy;
 float start=max(0.,min(a,b)),end=min(min(mix(26000.,45000.,crisp),stopAt(65.,52000.)*length(ray)),max(a,b));
 if(end<=start){gl_FragColor=vec4(0.);return;}
 float reach=end-start,bend=mix(1.,1.7,crisp);
 float offset=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00583))));
 vec3 color=vec3(0.);float trans=1.;
 float mu=dot(sun,d);
 float glow=.55+.9*pow(max(0.,mu),5.)+1.7*pow(max(0.,mu),24.);
 vec3 sunTint=mix(vec3(1.,.52,.25),vec3(1.,.975,.94),smoothstep(.02,.34,sun.y));
 vec3 zenith=skyAt(vec3(0.,1.,0.))*skyGain;
 float dark=apex>0.?pyramid(d):0.;
 vec3 air=haze(d)*(1.-.42*dark);
 for(int i=0;i<32;i++){
  float ds=reach*(pow((float(i)+1.)/32.,bend)-pow(float(i)/32.,bend));
  vec3 p=d*(start+reach*pow((float(i)+offset)/32.,bend));
  float rho=cloud(p);
  if(rho>.005){
   float tau=1.7*cloud(p+sun*150.)+1.15*cloud(p+sun*430.);
   if(crisp>0.)tau+=crisp*(1.1*tau+1.6*cloud(p+sun*1100.));
   // Two lobes: the slow one stands in for light scattered many times.
   float shade=.72*exp(-tau)+.28*exp(-tau*.28);
   float powder=1.-.55*exp(-rho*3.4);
   float h=clamp(.5+(p.y-level)/1360.,0.,1.);
   vec3 light=direct*(1.32+1.5*crisp)*mix(sunTint,vec3(1.,.70,.42),.6*crisp)*shade*powder*glow*(1.-.88*dark)+(zenith*(1.5+.35*crisp)+air*.45*(1.-.55*crisp))*(.35+.65*h)*(1.-.30*dark);
   float far=length(p);
   light=mix(light,air,1.-exp(-far*mix(3.4e-5,1.7e-5,crisp)));
   float extinction=exp(-rho*ds*.006);
   color+=trans*(1.-extinction)*light*vec3(.985,1.02,1.);
   trans*=extinction;
   if(trans<.008)break;
  }
 }
 gl_FragColor=vec4(color,1.-trans);
}`
const blend=common+`uniform sampler2D back,air;uniform float thick;
void main(){
 vec3 c=texture2D(back,coord).rgb;
 float z=texture2D(depthMap,coord).r;
 if(z<.999999){
  vec3 ray=viewRay();float dist=stopAt(65.,52000.)*length(ray);
  // Blue light is removed and replaced first, so far ridges recede in colour.
  vec3 T=exp(-dist*thick*(vec3(5.8,13.5,29.)*1.e-6+4.e-6+gray*2.5e-4));
  c=c*T+haze(normalize(ray))*(1.-T)*(apex>0.?1.-.45*pyramid(normalize(ray)):1.);
 }
 // The cloud pass is smaller than the screen. Take only the neighbours that lie
 // at the same distance, otherwise ridges grow a pale outline.
 vec2 grid=vec2(textureSize(air,0)),at=coord*grid-.5,base=floor(at),f=at-base;
 float here=1./max(1.-z,1.e-7);vec4 v=vec4(0.);float sum=0.;
 for(int i=0;i<16;i++){
  // A tent four texels wide also removes the pattern of the jittered steps.
  vec2 o=vec2(i&3,i>>2)-1.,uv=(base+o+.5)/grid,w=max(vec2(0.),1.-abs(o-f)*.5);
  float there=1./max(1.-texture2D(depthMap,uv).r,1.e-7);
  float k=w.x*w.y/(.07+abs(log(there/here)))+1.e-6;v+=texture2D(air,uv)*k;sum+=k;
 }
 v/=sum;gl_FragColor=vec4(v.rgb+c*(1.-v.a),1.);
}`
const mist=common+`
uniform sampler2D sceneMap;uniform vec3 eye;uniform float drift,incline;
// Recover short-range contact shadows under thin gear and loose ice chips
// too small to occupy a probe. Skip depth discontinuities and distant ridges.
float cavity(float z){
 vec3 P=vec3((2.*coord-1.)*fov,-1.)*z;
 vec3 crossN=cross(dFdx(P),dFdy(P));
 if(z>14.||dot(crossN,crossN)<1.e-14)return 0.;
 vec3 normal=normalize(crossN);
 float worldRadius=min(.32,.093*z);
 float blocked=0.;
 vec2 v=vec2(.924,.383);
 for(int i=0;i<10;i++){
   float t=(.11+.091*float(i));
   vec2 uv=coord+v*worldRadius*t/(2.*z*fov);
   float d=18./(450.-texture2D(depthMap,uv).r*449.96);
   vec3 gap=vec3((2.*uv-1.)*fov,-1.)*d-P;
   float w=length(gap);
   blocked+=max(0.,dot(gap,normal)/max(w,.0001)-.115)*(1.-smoothstep(.06*worldRadius,worldRadius,w));
   v=mat2(-.7374,.6755,-.6755,-.7374)*v;
 }
 return min(.45,.148*blocked)*(1.-smoothstep(8.,14.,z));
}
void main(){
 vec3 ray=viewRay(),d=normalize(ray);
 vec3 scene=max(texture2D(sceneMap,coord).rgb,vec3(0.));
 float sceneZ=stopAt(.04,450.);
 scene*=1.-cavity(sceneZ)*vec3(1.,.93,.85);
 float distanceM=min(125.,sceneZ*length(ray));
 if(wind>.13){
 float tau=0.,prev=0.;
 // Quadratic spacing resolves fast sheets of spindrift near the snow.
 for(int i=1;i<=9;i++){
 float edge=distanceM*float(i*i)/81.;
 vec3 offset=d*(edge+prev)*.5;
 vec3 p=eye+offset;
 float cloudlet=sampleAir((p-vec3(drift*.69,0.,time*.43))*vec3(.018,.051,.018));
 float extinction=smoothstep(.34,.77,cloudlet);
 float h=abs(1.35+offset.y+offset.z*incline);
 if(h<2.4&&prev<19.&&wind>.36){
   vec3 swirl=p-vec3(drift,.14*sin(time*2.),time*.7);
   float plume=sampleAir(swirl*vec3(.054,.26,.127));
   extinction+=2.6*smoothstep(.42,.69,plume)*(1.-smoothstep(.18,2.4,h))*smoothstep(.36,.93,wind);
 }
 // Leave a clear window around the observer, especially against dark rock.
 tau+=extinction*(edge-prev)*smoothstep(.65,5.4,.5*(prev+edge));
 prev=edge;
 }
 float into=pow(max(0.,dot(d,sun)),7.);
 vec3 fog=skyTint*.92+direct*vec3(1.,.93,.82)*(.05+.5*into)*(1.-gray*.8);
 scene=mix(scene,fog,1.-exp(-tau*(.030+.036*gray)*wind*wind));
 }
 gl_FragColor=vec4(scene,1.);
}`
const develop=film+`varying vec2 coord;uniform sampler2D sceneMap,bloom,meter;uniform float time,expose,grainy,aspect;
void main(){
 float m=max(texture2D(meter,vec2(.5)).r,.002);
 // Compensate only part of the way. Snow stays brighter than rock, night stays night.
 float e=clamp(1.12*pow(m/.5,-.46),.5,4.6)*expose;
 vec3 c=texture2D(sceneMap,coord).rgb;
 vec3 b=texture2D(bloom,coord).rgb;
 c=mix(c,b,.062)+max(b-1.1,0.)*.05;
 vec2 q=(coord-.5)*vec2(aspect,1.);
 c*=e*(1.-.23*dot(q,q));
 c=filmic(c*1.22);
 // Slight split tone: cool shadows, neutral highlights.
 float l=dot(c,vec3(.2126,.7152,.0722));
 c=mix(vec3(l),c,1.2);
 c+=vec3(-.004,0.,.009)*(1.-smoothstep(0.,.4,l));
 float n=fract(sin(dot(gl_FragCoord.xy+fract(time)*71.,vec2(12.9898,78.233)))*43758.5453)-.5;
 c+=n*grainy*(.008+.004*(1.-l));
 gl_FragColor=vec4(clamp(c,0.,1.),1.);
 #include <colorspace_fragment>
}`
import {lite} from './device.js'
export function atmosphere(renderer,density=densityTile(),table){
 const hdr=renderer.extensions.has('EXT_color_buffer_float')||renderer.extensions.has('EXT_color_buffer_half_float')
 const type=hdr?T.HalfFloatType:T.UnsignedByteType
 const target=()=>new T.WebGLRenderTarget(1,1,{type,depthTexture:new T.DepthTexture(1,1)})
 const terrain=target(),near=target(),vapor=new T.WebGLRenderTarget(1,1,{type,depthBuffer:false}),shot=new T.WebGLRenderTarget(1,1,{type})
 near.samples=Math.min(lite?2:4,renderer.capabilities.maxSamples);shot.samples=lite?0:near.samples
 const camera=new T.OrthographicCamera(-1,1,1,-1,0,1),plane=new T.PlaneGeometry(2,2),optics=lens(renderer,type)
 const u={}
 for(const [k,value] of Object.entries({eye:new T.Vector3(),incline:0,drift:0,density,basis:new T.Matrix3(),sun:new T.Vector3(),fov:new T.Vector2(),depthMap:null,skyMap:table.texture,skyTint:new T.Color(),
  crisp:0,apex:0,skyGain:1,direct:1,gray:0,thick:1,day:1,wind:0,time:0,level:0,thin:0,sceneMap:null,air:vapor.texture,back:terrain.texture,bloom:null,meter:null,expose:1,grainy:1,aspect:1.7}))u[k]={value}
 const pass=fragmentShader=>new T.Mesh(plane,new T.ShaderMaterial({vertexShader,fragmentShader,uniforms:u,depthTest:false,depthWrite:false}))
 const layer=pass(clouds),merge=pass(blend),gather=pass(mist),screen=pass(develop)
 const size=new T.Vector2()
 const render=(far,distant,scene,cam,sky,light,level,time,dt,drift,incline,overlay)=>{
 u.eye.value.copy(cam.position);u.drift.value=drift;u.incline.value=incline
 renderer.getDrawingBufferSize(size)
 for(const t of [terrain,near,shot])t.setSize(size.x,size.y)
 const scale=Math.min(lite?.4:.5,(lite?400:light.crisp>.3?900:640)/Math.max(size.x,lite?size.y:0))
 vapor.setSize(Math.max(1,Math.ceil(size.x*scale)),Math.max(1,Math.ceil(size.y*scale)))
 u.level.value=level;u.thin.value=light.thin||0;u.crisp.value=light.crisp||0;u.apex.value=light.apex||0;u.thick.value=1-.62*(light.crisp||0);u.time.value=time;u.wind.value=light.wind;u.gray.value=light.gray;u.direct.value=light.direct;u.skyGain.value=sky.gain.value
 u.day.value=light.sky;u.skyTint.value.copy(sky.low.value);u.sun.value.copy(sky.sun.value)
 u.fov.value.set(1/distant.projectionMatrix.elements[0],1/distant.projectionMatrix.elements[5]);u.aspect.value=size.x/size.y
 renderer.setRenderTarget(terrain);renderer.clear();renderer.render(far,distant)
 u.basis.value.setFromMatrix4(distant.matrixWorld);u.depthMap.value=terrain.depthTexture
 renderer.setRenderTarget(vapor);renderer.render(layer,camera)
 renderer.setRenderTarget(near);renderer.clear();renderer.render(merge,camera);renderer.render(scene,cam)
 u.depthMap.value=near.depthTexture;u.sceneMap.value=near.texture;u.basis.value.setFromMatrix4(cam.matrixWorld);u.sun.value.copy(light.near)
 renderer.setRenderTarget(shot);renderer.clear();renderer.render(gather,camera)
 // Held equipment shares the exposure and bloom of the scene behind it.
 if(overlay){renderer.clearDepth();renderer.render(...overlay)}
 optics.run(shot.texture,size.x,size.y,dt)
 u.sceneMap.value=shot.texture;u.bloom.value=optics.bloom;u.meter.value=optics.metered;u.expose.value=light.expose??1
 renderer.setRenderTarget(null);renderer.clear();renderer.render(screen,camera)
 }
 return {render,reset:optics.reset,quality(high){near.samples=shot.samples=high?Math.min(4,renderer.capabilities.maxSamples):0;for(const t of [near,shot])t.dispose()}}
}
