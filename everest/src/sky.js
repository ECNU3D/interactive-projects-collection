import * as T from 'three'

// Single scattering through a spherical atmosphere, seen from the observer's
// real altitude. The thin air above 7,000 m gives the dark zenith by itself.
// Written once per frame into a small equirectangular map (upper hemisphere),
// which then lights the horizon haze, the cloud sea and distant ridges.
const table=`
precision highp float;
varying vec2 coord;uniform vec3 sun;uniform float altitude,turbid,crisp;
const float R=6360e3,TOP=6440e3;
const vec3 BR=vec3(5.8e-6,13.5e-6,33.1e-6);
const vec3 OZ=vec3(.65e-6,1.88e-6,.085e-6);
float exitAt(vec3 p,vec3 d,float r){float b=dot(p,d),c=dot(p,p)-r*r,h=b*b-c;return h<0.?-1.:-b+sqrt(h);}
float ground(vec3 p,vec3 d){float b=dot(p,d),c=dot(p,p)-R*R,h=b*b-c;return h<0.||b>0.?-1.:-b-sqrt(h);}
vec3 dens(vec3 p){float h=max(0.,length(p)-R);return vec3(exp(-h/8000.),exp(-h/1200.)*(1.+turbid*3.),max(0.,1.-abs(h-25000.)/15000.));}
vec3 absorb(vec3 od){return exp(-(BR*od.x+vec3(4.4e-6)*od.y+OZ*od.z));}
void main(){
 float az=(coord.x-.5)*6.2831853,v=coord.y;
 float el=v*v*1.5707963;
 vec3 d=vec3(cos(az)*cos(el),sin(el),sin(az)*cos(el));
 vec3 o=vec3(0.,R+altitude,0.);
 float end=exitAt(o,d,TOP),ds=end/20.;
 vec3 od=vec3(0.),ray=vec3(0.),mie=vec3(0.);
 // Denser steps close to the eye, where the air is thickest.
 float prev=0.;
 for(int i=0;i<20;i++){
  float t=end*pow(float(i+1)/20.,2.);
  float w=t-prev;vec3 p=o+d*(prev+t)*.5;prev=t;
  vec3 q=dens(p)*w;od+=q;
  if(ground(p,sun)>0.)continue;
  float L=exitAt(p,sun,TOP)/6.;vec3 l=vec3(0.);
  for(int j=0;j<6;j++)l+=dens(p+sun*L*(float(j)+.5))*L;
  vec3 a=absorb(od+l);
  ray+=q.x*a;mie+=q.y*a;
 }
 float mu=dot(d,sun);
 float g=.78,pr=.0596831*(1.+mu*mu),pm=.1193662*(1.-g*g)*(1.+mu*mu)/((2.+g*g)*pow(1.+g*g-2.*g*mu,1.5));
 vec3 c=22.*(ray*BR*pr+mie*vec3(4.e-6)*pm);
 // Skylight scattered again, strongest where the path is longest.
 c+=ray*BR*.24*smoothstep(-.12,.2,sun.y);
 // Low sun reddens the last few degrees above the horizon.
 float low=smoothstep(.24,.01,sun.y)*smoothstep(-.14,.02,sun.y);
 c+=low*exp(-el*6.5)*(.05+.95*pow(max(dot(normalize(vec3(d.x,0.,d.z)),normalize(vec3(sun.x,.0,sun.z))),0.),5.))*vec3(.95,.37,.10)*.62;
 // Clean air above 8,000 m: a deep sky down to a narrow bright rim, gold towards the sun.
 if(crisp>0.){
  float side=.5+.5*dot(normalize(d.xz+1.e-5),normalize(sun.xz)),rim=exp(-el*9.),dawn=smoothstep(.34,.06,sun.y)*smoothstep(-.10,.03,sun.y);
  // The first pass is violet above the haze. Pull it back to a clear blue.
  float level=dot(c,vec3(.2126,.7152,.0722));
  c=mix(c,level*mix(vec3(.50,1.02,1.95),vec3(.28,.92,2.75),smoothstep(.08,.75,el)),crisp*.80*smoothstep(.035,.20,el));
  c*=mix(vec3(1.),mix(vec3(.50,.64,.86),vec3(.66),side),crisp*exp(-el*5.)*dawn);
  c*=mix(vec3(1.),vec3(1.,.70,.30),crisp*dawn*exp(-el*3.4)*pow(side,3.));
  c+=crisp*dawn*(exp(-el*13.)*pow(side,2.2)*vec3(1.35,.60,.11)+exp(-el*6.)*pow(side,10.)*vec3(.75,.42,.12)+exp(-pow((el-.09)*13.,2.))*pow(1.-side,1.6)*vec3(.11,.045,.035));
 }
 gl_FragColor=vec4(c,1.);
}`
export const readSky=`
vec3 skyAt(vec3 d){
 float el=asin(clamp(d.y,0.,1.));
 return texture2D(skyMap,vec2(atan(d.z,d.x)*.15915494+.5,sqrt(el*.63661977))).rgb;
}`
export function skyTable(){
 const target=new T.WebGLRenderTarget(192,96,{type:T.HalfFloatType,depthBuffer:false})
 target.texture.wrapS=T.RepeatWrapping
 const uniforms={sun:{value:new T.Vector3(0,1,0)},altitude:{value:5400},turbid:{value:0},crisp:{value:0}}
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,0,1)
 scene.add(new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms,depthTest:false,depthWrite:false,
  vertexShader:'varying vec2 coord;void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:table})))
 let stamp=''
 return {texture:target.texture,update(renderer,sun,altitude,turbid,crisp=0){
  const key=[sun.x,sun.y,sun.z,altitude/40,turbid,crisp].map(v=>v.toFixed(3)).join()
  if(key===stamp)return
  stamp=key
  uniforms.sun.value.copy(sun);uniforms.altitude.value=altitude;uniforms.turbid.value=turbid;uniforms.crisp.value=crisp
  const old=renderer.getRenderTarget();renderer.setRenderTarget(target);renderer.render(scene,camera);renderer.setRenderTarget(old)
 }}
}
export function skyDome(noise,skyMap,cirrus){
 const u={noiseMap:{value:noise},cirrusMap:{value:cirrus},skyMap:{value:skyMap},sun:{value:new T.Vector3(-.65,.42,-.61).normalize()},
  day:{value:1},stars:{value:0},veil:{value:0},gray:{value:0},time:{value:0},crisp:{value:0},low:{value:new T.Color()},top:{value:new T.Color()},gain:{value:1}}
 const m=new T.Mesh(new T.SphereGeometry(38000,42,32),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:u,
 vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec3 p;uniform vec3 sun,low;uniform sampler2D noiseMap,skyMap,cirrusMap;uniform float day,time,stars,veil,gray,gain,crisp;
 ${readSky}
 float fbm(vec2 q){return texture2D(noiseMap,q).r*.55+texture2D(noiseMap,q*2.7+.31).r*.28+texture2D(noiseMap,q*7.1+.17).r*.17;}
 float hash(vec3 q){q=fract(q*.3183099+.1);q*=17.;return fract(q.x*q.y*q.z*(q.x+q.y+q.z));}
 void main(){
  vec3 d=normalize(p);float y=max(0.,d.y);
  vec3 c=skyAt(d)*gain+stars*vec3(.0055,.0092,.0185)*(1.2-y);
  c=max(mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,1.22),vec3(0.));
  float mu=dot(d,sun);
  // High ice cloud on a curved shell about 5 km above the climber. The sheet is
  // already soft, so opacity follows it directly and never through a threshold.
  vec2 f=d.xz/(y+.16);
  vec2 q=vec2(f.x*.83+f.y*.56,-f.x*.56+f.y*.83)*.115+vec2(time*.00022,.0);
  float cirri=texture2D(cirrusMap,q+vec2(.13,.41)).r;
  float wide=texture2D(cirrusMap,q.yx*.43+vec2(.62,.07)).r;
  float a=cirri*cirri*(.16+.5*veil)+cirri*veil*.5+wide*wide*.05+wide*.6*veil+.5*veil*veil;
  a=clamp(a,0.,.88)*smoothstep(.03,.30,y)*(1.-.72*crisp);
  float glow=.62+.7*pow(max(mu,0.),6.)+1.6*pow(max(mu,0.),48.);
  vec3 lit=(skyAt(normalize(vec3(sun.x,.06,sun.z)))*.42+skyAt(vec3(0.,1.,0.))*.9)*gain+day*vec3(1.,.94,.86)*.62*glow*smoothstep(-.02,.2,sun.y);
  c=mix(c,lit,a);
  // Solid overcast during bad weather.
  c=mix(c,low*(.92+.24*(fbm(q*.35)-.78)),gray);
  float disk=smoothstep(.99990,.99996,mu);
  c+=(1.-gray)*(1.-.7*a)*smoothstep(-.02,.03,sun.y)*mix(vec3(1.,.9,.74),vec3(1.,.74,.38),crisp*smoothstep(.34,.06,sun.y))*(disk*90.+pow(max(mu,0.),1400.)*3.2+pow(max(mu,0.),90.)*(.16+.55*crisp)+crisp*pow(max(mu,0.),14.)*.16);
  if(stars>.01){
   vec3 cell=floor(d*230.),off=fract(d*230.)-.5;float h=hash(cell);
   float s=step(.9935,h)*smoothstep(.34,.04,length(off))*(.25+3.*pow(fract(h*917.),9.));
   float band=exp(-pow(dot(d,normalize(vec3(.55,.34,-.76)))*3.4,2.))*(.35+.9*smoothstep(.62,.95,fbm(d.xy*.9+d.zx*.6)));
   c+=stars*(1.-gray)*smoothstep(0.,.22,y)*(s*vec3(.82,.9,1.)*1.1+band*vec3(.0065,.0068,.0092));
  }
  gl_FragColor=vec4(min(c,vec3(60.)),1.);
 }`}))
 m.renderOrder=-5;return m
}
