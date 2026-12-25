import * as T from 'three'
import {counted} from './files.js'
import sky from '../assets/tent-sky.webp'
import sun from '../assets/tent-sun.webp'
import lamp from '../assets/tent-lamp.webp'
import fire from '../assets/tent-fire.webp'
import mask from '../assets/tent-mask.webp'

// The tent interior is a path traced panorama (blender/tent.py) seen from the
// sleeping bag. Four light layers are stored apart and added here, so the same
// picture follows the clock, the weather, the lantern and the stove. The door is
// cut out and shows the live route.
const load=async (url,mips=true)=>{
 const t=await counted(url,u=>new T.TextureLoader().loadAsync(u))
 t.colorSpace=T.NoColorSpace;t.wrapS=T.RepeatWrapping;t.anisotropy=8;t.generateMipmaps=mips;if(!mips)t.minFilter=T.LinearFilter;return t
}
// Shared by the two interiors: direction to texture position on a full sphere,
// with derivatives that ignore the jump where the left and right edges meet.
export const sphere=`
  vec2 around(vec3 r){return vec2(atan(r.x,-r.z)/6.2831853+.5,asin(clamp(r.y,-1.,1.))/3.14159265+.5);}
  vec2 gx,gy;
  void slopes(vec2 q){gx=dFdx(q);gy=dFdy(q);gx.x-=floor(gx.x+.5);gy.x-=floor(gy.x+.5);}
  vec3 light(sampler2D t,vec2 q){return pow(textureGrad(t,q,gx,gy).rgb,vec3(2.2));}`
export {load as panorama}
export async function tentScene(){
 const [a,b,c,d,e]=await Promise.all([load(sky),load(sun),load(lamp),load(fire),load(mask)])
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(72,1,.03,9),v=x=>({value:x})
 const u={skyL:v(a),sunL:v(b),lampL:v(c),fireL:v(d),maskL:v(e),skyC:v(new T.Color()),sunC:v(new T.Color()),lampC:v(new T.Color()),fireC:v(new T.Color()),wind:v(0),clock:v(0)}
 const shell=new T.Mesh(new T.SphereGeometry(4,64,40),new T.ShaderMaterial({side:T.BackSide,transparent:true,depthWrite:false,depthTest:false,uniforms:u,
  vertexShader:'varying vec3 at;void main(){at=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec3 at;uniform sampler2D skyL,sunL,lampL,fireL,maskL;uniform vec3 skyC,sunC,lampC,fireC;uniform float wind,clock;
  ${sphere}
  void main(){
   vec3 r=normalize(at);
   vec2 q=around(r),edge=q;slopes(q);
   // Loose nylon breathes between the poles and snaps in gusts.
   float cloth=textureGrad(maskL,q,gx,gy).g;
   float slow=sin(clock*2.1+r.x*5.+r.y*3.)*.5+sin(clock*3.7-r.x*4.+r.z*6.)*.5;
   float snap=sin(clock*17.+r.y*21.+r.x*9.)*sin(clock*5.3+r.z*7.);
   float push=slow*(.25+wind)+snap*wind*wind*.8;
   q+=cloth*push*vec2(.0011,.0021);
   float shade=1.+cloth*push*.045;
   vec4 m=textureGrad(maskL,edge,gx,gy);
   vec3 c=light(skyL,q)*skyC+1.3*light(sunL,q)*sunC+.3*light(lampL,q)*lampC+.12*light(fireL,q)*fireC;
   c+=smoothstep(.985,1.,textureGrad(lampL,q,gx,gy).g)*lampC*1.2;
   // The camera develops colour strongly for snow. Dyed cloth needs less.
   c=mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,.80);
   gl_FragColor=vec4(c*shade,m.r);
  }`}))
 shell.frustumCulled=false;scene.add(shell)
 // Steam over the pot.
 const map=puff(),steam=Array.from({length:7},(_,i)=>{const s=new T.Sprite(new T.SpriteMaterial({map,transparent:true,opacity:0,depthTest:false,depthWrite:false}));s.userData.k=i/7;scene.add(s);return s})
 const pot=new T.Vector3(.25,-.47,-1.18)
 return {scene,cam,pose(world,look,state,light,wind,clock){
  cam.fov=world.fov;cam.aspect=world.aspect;cam.updateProjectionMatrix()
  cam.rotation.set(-.17+look.y+.0022*Math.sin(clock*1.6),look.x+.0016*Math.sin(clock*.9),.0015*Math.sin(clock*1.1),'YXZ')
  u.wind.value=.1+wind;u.clock.value=clock
  const dark=Math.max(0,1-light.sky*3),lit=state.lantern??dark
  u.skyC.value.setRGB(1,.98,.95).multiplyScalar(light.sky*(.62+.22*light.gray))
  u.sunC.value.setRGB(1,1-.36*light.warm,1-.6*light.warm).multiplyScalar(light.direct*.62+light.moon*.05)
  u.lampC.value.setScalar(lit*3.4*(1+.03*Math.sin(clock*13)*Math.sin(clock*7.7)))
  u.fireC.value.setScalar(state.cooking?2.2+.3*Math.sin(clock*31)*Math.sin(clock*11):0)
  const glow=light.sky*.8+lit*.35
  for(const s of steam){const k=(s.userData.k+clock*.2)%1;s.position.set(pot.x+.03*Math.sin(k*7+s.userData.k*9),pot.y+k*.5,pot.z);s.scale.setScalar(.06+.2*k);s.material.opacity=state.cooking?.16*(1-k)*Math.min(1,k*6):0;s.material.color.setScalar(glow);s.material.rotation=k*2+s.userData.k*6}
  return [scene,cam]
 }}
}
function puff(){
 const c=document.createElement('canvas');c.width=c.height=64;const p=c.getContext('2d'),g=p.createRadialGradient(32,32,0,32,32,32)
 g.addColorStop(0,'rgba(255,255,255,.8)');g.addColorStop(.5,'rgba(255,255,255,.3)');g.addColorStop(1,'rgba(255,255,255,0)');p.fillStyle=g;p.fillRect(0,0,64,64);return new T.CanvasTexture(c)
}
