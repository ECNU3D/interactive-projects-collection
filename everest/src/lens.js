import * as T from 'three'

// Camera response: bloom, metering and a filmic curve. The scene stays linear
// and unclamped until this file, so sunlit snow, glints and the sun disk keep
// their relative brightness.
const vertexShader='varying vec2 coord;void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}'
export const film=`
// Stephen Hill's fit of the ACES reference transform.
vec3 filmic(vec3 c){
 c=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777)*c;
 c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.4329510)+.238081);
 return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*c,0.,1.);
}`
export function lens(renderer,type){
 const levels=5,camera=new T.OrthographicCamera(-1,1,1,-1,0,1),plane=new T.PlaneGeometry(2,2)
 const make=()=>new T.WebGLRenderTarget(1,1,{type,depthBuffer:false})
 const down=Array.from({length:levels},make),up=Array.from({length:levels-1},make)
 const meter=[0,1].map(()=>new T.WebGLRenderTarget(1,1,{type,depthBuffer:false,minFilter:T.NearestFilter,magFilter:T.NearestFilter}))
 const u={source:{value:null},small:{value:null},texel:{value:new T.Vector2()},first:{value:0},before:{value:null},rate:{value:1}}
 const pass=fragmentShader=>new T.Mesh(plane,new T.ShaderMaterial({vertexShader,fragmentShader,uniforms:u,depthTest:false,depthWrite:false}))
 const shrink=pass(`varying vec2 coord;uniform sampler2D source;uniform vec2 texel;uniform float first;
 vec3 tap(vec2 o){vec3 c=texture2D(source,coord+o*texel).rgb;c=min(max(c,vec3(0.)),vec3(24.));return first>.5?c/(1.+.22*max(c.r,max(c.g,c.b))):c;}
 void main(){vec3 c=tap(vec2(0.))*.25;
 c+=(tap(vec2(-1.,-1.))+tap(vec2(1.,-1.))+tap(vec2(-1.,1.))+tap(vec2(1.,1.)))*.125;
 c+=(tap(vec2(-2.,0.))+tap(vec2(2.,0.))+tap(vec2(0.,-2.))+tap(vec2(0.,2.)))*.0625;
 gl_FragColor=vec4(c,1.);}`)
 const grow=pass(`varying vec2 coord;uniform sampler2D source,small;uniform vec2 texel;
 void main(){vec3 c=vec3(0.);
 for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)c+=texture2D(small,coord+vec2(float(i),float(j))*texel).rgb*(i==0?2.:1.)*(j==0?2.:1.)*.0625;
 gl_FragColor=vec4(mix(texture2D(source,coord).rgb,c,.62),1.);}`)
 // Centre-weighted log average, like a hand-held camera in program mode.
 const gauge=pass(`varying vec2 coord;uniform sampler2D source,before;uniform float rate;
 void main(){float s=0.,w=0.;
 for(int i=0;i<12;i++)for(int j=0;j<8;j++){vec2 q=(vec2(float(i),float(j))+.5)/vec2(12.,8.);
  float k=exp(-2.4*dot(q-.5,q-.5));vec3 c=texture2D(source,q).rgb;
  s+=k*log(max(.0012,dot(c,vec3(.2126,.7152,.0722))));w+=k;}
 float now=exp(s/w),old=texture2D(before,vec2(.5)).r;
 gl_FragColor=vec4(old>0.&&rate<1.?mix(old,now,now>old?min(1.,rate*2.6):rate):now);}`)
 const draw=(mesh,target)=>{renderer.setRenderTarget(target);renderer.render(mesh,camera)}
 let flip=0,fresh=2,quality=1
 return {reset(){fresh=2},set quality(v){quality=v},get bloom(){return up[0].texture},get metered(){return meter[flip].texture},run(source,w,h,dt){
  let tw=1/w,th=1/h
  for(let i=0;i<levels;i++){
   w=Math.max(2,w>>1);h=Math.max(2,h>>1);down[i].setSize(w,h)
   if(i<levels-1)up[i].setSize(w,h)
   u.source.value=i?down[i-1].texture:source;u.first.value=i?0:1;u.texel.value.set(tw,th);draw(shrink,down[i]);tw=1/w;th=1/h
  }
  for(let i=levels-2;i>=0;i--){
   const s=i===levels-2?down[levels-1]:up[i+1]
   u.source.value=down[i].texture;u.small.value=s.texture;u.texel.value.set(1/s.width,1/s.height);draw(grow,up[i])
  }
  u.source.value=down[levels-1].texture;u.before.value=meter[flip].texture;u.rate.value=fresh>0?1:1-Math.exp(-dt*.9);flip=1-flip;fresh--
  draw(gauge,meter[flip])
 }}
}
