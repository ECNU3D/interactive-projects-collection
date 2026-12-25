import * as T from 'three'
import {sphere,panorama} from './tent.js'
import {faceMaterials} from './face.js'
import sky from '../assets/mess-sky.webp'
import lamp from '../assets/mess-lamp.webp'
import mask from '../assets/mess-mask.webp'
import noodle from '../assets/food-noodle.webp'
import dal from '../assets/food-dal.webp'
import fried from '../assets/food-fried.webp'
import momo from '../assets/food-momo.webp'
import biteNoodle from '../assets/bite-noodle.webp'
import biteDal from '../assets/bite-dal.webp'
import biteFried from '../assets/bite-fried.webp'
import biteMomo from '../assets/bite-momo.webp'
// Inside the dining tent, from the player's chair (blender/mess.py). The room and
// the food are path traced; the people at the table are the solid models, drawn
// between the back of the room and the things standing on the table.
const plates={noodle,dal,fried,momo},bites={noodle:biteNoodle,dal:biteDal,fried:biteFried,momo:biteMomo}
// Chairs seen from the player's eye: x right, z towards the viewer, and the eye height.
const seats=[[-.62,-1.76,-.12],[.52,-1.76,.12],[1.50,-1.76,.55],[-1.62,-1.76,-.55]],EYE=1.20
const {sin,cos,PI,atan2}=Math
export async function diningScene(crowd){
 const [a,b,m]=await Promise.all([panorama(sky),panorama(lamp),panorama(mask)]),food={},v=x=>({value:x})
 const u={skyL:v(a),lampL:v(b),maskL:v(m),dish:v(a),level:v(0),mix2:v(0),hasDish:v(0),skyC:v(new T.Color()),lampC:v(new T.Color()),wind:v(0),clock:v(0)}
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(72,1,.03,12)
 const layer=front=>new T.ShaderMaterial({side:T.BackSide,transparent:front,depthWrite:false,depthTest:false,uniforms:u,
  vertexShader:'varying vec3 at;void main(){at=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec3 at;uniform sampler2D skyL,lampL,maskL,dish;uniform vec3 skyC,lampC;uniform float wind,clock,level,mix2,hasDish;
  ${sphere}
  vec3 plate(vec2 c,float n,float row){return pow(texture2D(dish,vec2((clamp(c.x,.003,.997)+n)/3.,(clamp(c.y,.004,.996)+row)/2.)).rgb,vec3(2.2));}
  void main(){
   vec3 r=normalize(at);vec2 q=around(r);slopes(q);
   vec4 m=textureGrad(maskL,q,gx,gy);
   ${front?'if(m.b<.02)discard;':''}
   float push=(sin(clock*2.1+r.x*5.+r.y*3.)*.5+sin(clock*3.7-r.x*4.+r.z*6.)*.5)*(.2+wind)+sin(clock*16.+r.y*21.+r.x*9.)*sin(clock*5.3+r.z*7.)*wind*wind;
   q+=m.g*push*vec2(.0010,.0018);
   vec3 day=1.2*light(skyL,q),night=.5*light(lampL,q);
   // The player's own place is replaced by the meal in front of them.
   vec2 c=vec2((q.x-.5)*360./48.+.5,((q.y-.5)*180.+68.)/46.);
   float edge=hasDish*smoothstep(0.,.03,c.x)*smoothstep(1.,.97,c.x)*smoothstep(0.,.03,c.y)*smoothstep(1.,.97,c.y);
   if(edge>0.){float n=floor(level);
    day=mix(day,1.2*mix(plate(c,n,1.),plate(c,min(n+1.,2.),1.),mix2),edge);night=mix(night,.5*mix(plate(c,n,0.),plate(c,min(n+1.,2.),0.),mix2),edge);}
   vec3 col=day*skyC+night*lampC;
   col*=1.+m.g*push*.05;
   col=mix(vec3(dot(col,vec3(.2126,.7152,.0722))),col,.86);
   gl_FragColor=vec4(col,${front?'smoothstep(.02,.6,m.b)':'1.'});
  }`})
 const ball=new T.SphereGeometry(6,64,40),back=new T.Mesh(ball,layer(false)),front=new T.Mesh(ball,layer(true))
 back.renderOrder=-10;front.renderOrder=20;back.frustumCulled=front.frustumCulled=false;scene.add(back,front)
 // Light on the people: yellow roof above, white and blue walls, bulbs in the evening.
 const hemi=new T.HemisphereLight(0xfff0cf,0xb59a7a,1),side=new T.DirectionalLight(0xe9f1ff,1),bulbs=new T.PointLight(0xffd0a0,1,6,1.6);side.position.set(-2,2.2,2.6);bulbs.position.set(.35,.95,-.75);scene.add(hemi,side,bulbs)
 const names=['pasang','nima','yangjin','mingma','doctor','hans'],guests={}
 for(const n of names){
  const f=crowd.figure(n,scene,{pose:'bowl'});f.visible=false
  // The outdoor light field does not reach in here.
  f.traverse(o=>{if(o.isMesh){const q=o.material;const c=Array.isArray(q)?faceMaterials(q[0].map):new T.MeshStandardMaterial({map:q.map,normalMap:q.normalMap,roughnessMap:q.roughnessMap,color:q.color,roughness:q.roughness,metalness:q.metalness,side:q.side,vertexColors:q.vertexColors});o.material=c;o.renderOrder=2;o.frustumCulled=false}})
  const bowl=new T.Mesh(new T.LatheGeometry([[0,.004],[.030,.004],[.033,0],[.050,.022],[.064,.052],[.063,.054],[.046,.022],[0,.012]].map(p=>new T.Vector2(...p)),36),new T.MeshStandardMaterial({color:0xf2f0ea,roughness:.2,side:T.DoubleSide}));bowl.renderOrder=2
  const rice=new T.Mesh(new T.SphereGeometry(.052,20,10,0,PI*2,0,PI*.5),new T.MeshStandardMaterial({color:0xe9e2cf,roughness:.8}));rice.scale.y=.32;rice.position.y=.036;rice.renderOrder=2;bowl.add(rice);scene.add(bowl);bowl.visible=false
  const pair=new T.Group();for(const a of [-1,1]){const c=new T.Mesh(new T.CylinderGeometry(.0034,.0020,.235,8),new T.MeshStandardMaterial({color:0x7a3a1c,roughness:.5}));c.position.set(.007*a,-.075,0);c.rotation.z=.035*a;c.renderOrder=2;pair.add(c)}scene.add(pair);pair.visible=false
  guests[n]={f,bowl,pair,seed:names.indexOf(n)*1.7}
 }
 // The player's chopsticks.
 const sticks=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,uniforms:{map:v(null),tint:v(new T.Color())},vertexShader:'varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 q;uniform sampler2D map;uniform vec3 tint;void main(){vec4 c=texture2D(map,q);gl_FragColor=vec4(pow(c.rgb,vec3(2.2))*tint,c.a);}'}))
 sticks.renderOrder=30;sticks.visible=false;scene.add(sticks)
 const pictures=async kind=>{if(!food[kind]){const load=async url=>{const t=await panorama(url,false);t.wrapS=T.ClampToEdgeWrapping;return t};const [dish,bite]=await Promise.all([load(plates[kind]),load(bites[kind])]);food[kind]={dish,bite}}return food[kind]}
 const steam=Array.from({length:6},(_,i)=>{const s=new T.Sprite(new T.SpriteMaterial({map:haze(),transparent:true,opacity:0,depthTest:false,depthWrite:false}));s.renderOrder=25;s.userData.k=i/6;scene.add(s);return s})
 const aimAt=new T.Vector3(),mouthAt=new T.Vector3(),downward=new T.Vector3(0,-1,0);let shown=0,lift=0
 return {scene,cam,pictures,
  // Where the head of guest k is seen from the player's chair.
  seat:k=>seats[k]&&[atan2(-seats[k][0],-seats[k][1]),.23],
  // meal: {kind, level 0..3, bite 0..1 progress of the current mouthful, hot}
  pose(world,look,s,light,wind,clock,dt){
   const meal=s.meal||{},pic=food[meal.kind]
   cam.fov=world.fov;cam.aspect=world.aspect;cam.updateProjectionMatrix()
   cam.rotation.set(-.30+look.y+.0022*sin(clock*1.6),look.x+.0016*sin(clock*.9),.0015*sin(clock*1.1),'YXZ')
   const dark=Math.max(0,1-light.sky*2.2)
   u.wind.value=.1+wind;u.clock.value=clock
   u.skyC.value.setRGB(1,.99,.97).multiplyScalar(light.sky*(.50+.18*light.gray)+light.direct*.30*(1-.3*light.warm))
   u.lampC.value.setScalar((.10+dark)*5.2)
   u.hasDish.value=pic?1:0;if(pic)u.dish.value=pic.dish
   const level=Math.min(2,Math.max(0,meal.level||0));shown+=(level-shown)*(1-Math.exp(-dt*4));u.level.value=Math.min(1.999,shown)|0;u.mix2.value=shown>=2?1:shown-Math.floor(shown)
   hemi.intensity=light.sky*1.25+dark*.30;side.intensity=light.sky*1.5+light.direct*.5;bulbs.intensity=dark*2.7+.15
   const list=(s.guests||[]).slice(0,4)
   for(const n of names){
    const g=guests[n],k=list.indexOf(n);g.f.visible=g.bowl.visible=g.pair.visible=k>=0;if(k<0)continue
    const [x,z,turn]=seats[k],t=clock+g.seed*7,cycle=(t*.105+g.seed)%1,talk=s.talk===n?1:0,mouth=talk&&s.mouth?1:0
    // Lift, eat, chew, look around.
    const eat=talk?0:T.MathUtils.smoothstep(cycle,.05,.16)*(1-T.MathUtils.smoothstep(cycle,.25,.36)),look2=talk||cycle>.55?Math.max(-.8,Math.min(.8,atan2(-x,-z)-turn))*(talk?1:.6):.35*sin(t*.31)
    g.f.position.set(x,-EYE,z);g.f.rotation.y=turn;g.f.sit(clock+g.seed*3,.44,look2,'bowl',0,eat,mouth)
    g.f.palm('L',g.bowl.position);g.bowl.position.y-=.030;g.bowl.rotation.y=turn
    // Chopsticks: towards the bowl, then up to the mouth.
    g.f.palm('R',g.pair.position);aimAt.copy(g.bowl.position);aimAt.y+=.05;mouthAt.set(0,-.02,.10).applyMatrix4(g.f.head.matrixWorld);aimAt.lerp(mouthAt,eat).sub(g.pair.position).normalize();g.pair.quaternion.setFromUnitVectors(downward,aimAt)
   }
   const b=meal.bite||0,near=Math.min(1,b/.62),up=b?sin(Math.min(1,near)*PI/2):0;lift+=(up-lift)*(1-Math.exp(-dt*14))
   sticks.visible=!!pic&&meal.sticks!==false&&(b>0||lift>.02||!!meal.ready)
   if(sticks.visible){
    // From the bowl to just under the mouth. After the bite the sticks go back empty.
    const from=new T.Vector3(.05,-.36,-.55),to=new T.Vector3(.015,-.105,-.34),e=b>.62?1-(b-.62)/.38:near,q=e*e*(3-2*e)
    sticks.position.copy(from).lerp(to,q);sticks.position.x+=.004*sin(clock*2.3);sticks.position.y+=.004*sin(clock*1.9)
    sticks.rotation.set(-.42+.25*q,0,0);const size=.46-.10*q;sticks.scale.set(size,size,1);sticks.material.uniforms.map.value=pic.bite;sticks.material.uniforms.tint.value.copy(u.skyC.value).multiplyScalar(1.5).add(new T.Color(1,.72,.45).multiplyScalar(u.lampC.value.r*.12))
    sticks.visible=b>0&&b<.80
   }
   for(const q of steam){const k=(q.userData.k+clock*.17)%1;q.position.set(.05*sin(k*6+q.userData.k*9),-.40+k*.34,-.57);q.scale.setScalar(.07+.18*k);q.material.opacity=pic&&(meal.hot??1)>.05?.13*meal.hot*(1-k)*Math.min(1,k*5):0;q.material.color.setScalar(light.sky*.9+dark*.35);q.material.rotation=k*2+q.userData.k*6}
   return [scene,cam]
  }}
}
let cloud
function haze(){
 if(cloud)return cloud
 const c=document.createElement('canvas');c.width=c.height=64;const p=c.getContext('2d'),g=p.createRadialGradient(32,32,0,32,32,32)
 g.addColorStop(0,'rgba(255,255,255,.8)');g.addColorStop(.5,'rgba(255,255,255,.3)');g.addColorStop(1,'rgba(255,255,255,0)');p.fillStyle=g;p.fillRect(0,0,64,64);return cloud=new T.CanvasTexture(c)
}
