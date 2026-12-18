import * as T from '../lib/three.module.js'
import {rng} from './art.js'
import {deck} from './world.js'

// Use each drop's landing place as its anchor, so an impact still lines up
// with the falling streak when the player turns or moves the camera.
export function bridgeRain(scene,{time,shower}){
 const rain=new T.Group()
 rain.name='红桥 · 阵雨'
 const random=rng(2020),wood=830,count=wood+3100
 const landings=[],clocks=[]
 for(let i=0;i<count;i++){
  const plank=i<wood
  const x=(random()-.5)*(plank?6.18:24)
  const z=plank?-22*random():10-36*random()
  const slope=(deck(z+.02)-deck(z-.02))/.04
  landings.push(x,Math.abs(x)<3.45?deck(z)+.012:-3,z,slope)
  clocks.push(random(),.76+random()*.53,random())
 }
 const plane=new T.PlaneGeometry(1,1)
 const bed=new T.InstancedBufferAttribute(new Float32Array(landings),4)
 const seed=new T.InstancedBufferAttribute(new Float32Array(clocks),3)
 function layer(n,vertex,alpha){
  const geometry=new T.InstancedBufferGeometry()
  geometry.setAttribute('position',plane.attributes.position)
  geometry.setIndex(plane.index)
  geometry.setAttribute('bed',bed)
  geometry.setAttribute('seed',seed)
  geometry.instanceCount=n
  const material=new T.ShaderMaterial({
   uniforms:{time,shower},transparent:true,depthWrite:false,side:T.DoubleSide,
   vertexShader:`
    attribute vec4 bed;
    attribute vec3 seed;
    uniform float time,shower;
    varying vec2 local;
    varying float opacity;
    void main(){
     local=position.xy*2.;
     float phase=fract(time*seed.y+seed.x);
     ${vertex}
     float z=-eye.z;
     opacity*=shower*smoothstep(.94,2.75,z)*(1.-smoothstep(10.,21.,z));
     gl_Position=projectionMatrix*eye;
    }`,
   fragmentShader:`
    varying vec2 local;
    varying float opacity;
    void main(){
     float mask=${alpha};
     gl_FragColor=vec4(.737,.883,.962,opacity*mask);
     #include <colorspace_fragment>
    }`
  })
  material.forceSinglePass=true
  const mesh=new T.Mesh(geometry,material)
  mesh.frustumCulled=false
  mesh.renderOrder=4
  rain.add(mesh)
 }
 // A slender brush stroke fading towards its upper tip. In the distance
 // the tip narrows to a single, fainter thread instead of blinking out.
 layer(count,`
  float h=10.*(1.-phase)+(position.y+.5)*mix(.109,.34,seed.z);
  vec3 top=bed.xyz+h*vec3(-.108+.023*sin(time*1.2),1.,.036);
  vec4 eye=viewMatrix*vec4(top,1.);
  eye.x+=position.x*(.0065+.00165*max(0.,-eye.z));
  opacity=(.122+.185*seed.z)*smoothstep(.0,.14,phase);
 `,'(1.-local.x*local.x)*smoothstep(-1.,-.48,local.y)*(1.-smoothstep(-.37,1.,local.y))')
 // A short, expanding ellipse settles on the sloping planks. Collapsing
 // inactive quads keeps the typical fragment cost of this layer small.
 layer(wood,`
  float age=min(phase/(.193*seed.y),1.);
  float radius=age<1.?mix(.021,.10+.048*seed.z,age):0.;
  vec2 p=local*radius;
  vec4 eye=viewMatrix*vec4(bed.xyz+vec3(p.x,p.y*bed.w,p.y),1.);
  opacity=.52*(1.-age);
 `,'(1.-smoothstep(.06,.24,abs(length(local)-.74)))*(.72+.28*local.y)')
 scene.add(rain)
 return rain
}
