import * as T from 'three'
import {lite} from './device.js'
// The mountains beyond the survey, out to 47 km. The named summits stand at their
// real bearing, distance and height; the ridges between them are invented.
// East and south in metres from the top of Everest.
const peaks=[
 ['马卡鲁峰',16100,10900,8485,1.02],['珠穆隆索',18000,6500,7804,.95],['卓奥友峰',-26000,-11800,8188,.80],['格仲康',-18000,-12200,7952,.92],
 ['章子峰北',-4000,-19500,6900,.7],['巴伦策',5400,13000,7162,.95],['姜朗峰',5400,23700,7319,.9],['阿玛达布拉姆',-6300,14100,6812,1.25],['康特加',-10600,21500,6782,1.2],['塔姆塞尔库',-13800,22000,6608,1.2],
 ['门隆则',-46000,2000,7181,1.05],
 // Kangchenjunga and Jannu are 120 km away: drawn nearer and as high as they appear.
 ['干城章嘉',44500,11800,8290,.62],['干城章嘉南',43700,14000,8180,.70],['贾努峰',41600,13200,7850,.95]
]
const table=new Float32Array(65536);{let s=90210;for(let i=0;i<65536;i++)table[i]=((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296)}
const soft=t=>t*t*t*(t*(t*6-15)+10)
function noise(x,y){const i=Math.floor(x),j=Math.floor(y),u=soft(x-i),v=soft(y-j),g=(a,b)=>table[(a&255)+256*(b&255)];return (g(i,j)*(1-u)+g(i+1,j)*u)*(1-v)+(g(i,j+1)*(1-u)+g(i+1,j+1)*u)*v}
// Sharp crests between rounded hollows, finer ones only on the high ground.
function ridged(x,y,n){let sum=0,a=.5,w=1;for(let o=0;o<n;o++){let v=1-Math.abs(2*noise(x,y)-1);v*=v*w;w=Math.min(1,v*1.9);sum+=v*a;a*=.52;const t=x*1.62-y*1.18+7.3;y=x*1.18+y*1.62+3.1;x=t}return sum}
const step=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)}
export function rangeHeight(x,z){
 const crest=ridged(x/8200+3.7,z/8200+9.2,6),wide=noise(x/21000+40,z/21000+11)
 const south=step(16000,42000,z),north=step(-15000,-30000,z)
 let h=4550+2650*crest*(1-.45*north)+900*(wide-.4)-1500*south
 for(const [,px,pz,top,fall] of peaks){
  const dx=x-px,dz=z-pz,r=Math.hypot(dx,dz);if(r>9000)continue
  const a=Math.atan2(dz,dx),arm=.72+.34*Math.abs(Math.sin(a*1.5+top)),y=top-r*fall*arm*(1-.35*step(600,6000,r))+(crest-.42)*900*step(150,1800,r)
  // Flank and surrounding ridge meet softly.
  const k=260,d=Math.max(0,1-Math.abs(y-h)/k/2);h=Math.max(h,y)+d*d*k*.5
 }
 return h-(x*x+z*z)/1.5e7
}
export function farRanges(centre,survey,edge,noiseMap){
 const [W,H]=survey,rings=lite?90:170,round=lite?520:1040,pos=new Float32Array(rings*(round+1)*3),tri=[]
 for(let j=0,o=0;j<rings;j++){
  const r=5600*Math.pow(47000/5600,j/(rings-1))
  for(let i=0;i<=round;i++,o+=3){
   const a=(i%round)/round*2*Math.PI,x=r*Math.cos(a),z=r*Math.sin(a),X=x+centre[0],Z=z+centre[1]
   const out=Math.max(-X,X-W,-Z,Z-H,0),inside=Math.min(X,W-X,Z,H-Z)
   let h=inside>900?2000:rangeHeight(x,z)
   if(inside<=900&&out<4200){const rim=edge([Math.max(60,Math.min(W-60,X)),Math.max(60,Math.min(H-60,Z))])-40;h=rim+(h-rim)*step(0,4200,out)}
   pos[o]=X;pos[o+1]=h;pos[o+2]=Z
   if(i&&j){const k=j*(round+1)+i;tri.push(k-round-2,k-round-1,k,k,k-1,k-round-2)}
  }
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setIndex(tri);g.computeVertexNormals()
 const m=new T.MeshLambertMaterial({side:T.DoubleSide})
 m.onBeforeCompile=q=>{
  q.uniforms.grainTex={value:noiseMap}
  q.vertexShader='varying vec3 spot,facing;\n'+q.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n spot=position;facing=normal;')
  q.fragmentShader=`varying vec3 spot,facing;uniform sampler2D grainTex;
  float gr(vec2 p){return (texture2D(grainTex,p).r-.788)*4.6;}
  `+q.fragmentShader.replace('#include <map_fragment>',`
  if(spot.x>0.&&spot.z>0.&&spot.x<${W.toFixed(1)}&&spot.z<${H.toFixed(1)})discard;
  vec3 n=normalize(facing);n*=sign(n.y+1.e-5);
  vec2 lean=pow(abs(n.xz)+1.e-4,vec2(4.));lean/=lean.x+lean.y;
  // Gullies run down the faces.
  float gully=gr(vec2(spot.z*.00115,spot.y*.00022))*lean.x+gr(vec2(spot.x*.00115+.4,spot.y*.00022))*lean.y;
  float fine=gr(vec2(spot.z*.0041,spot.y*.0009))*lean.x+gr(vec2(spot.x*.0041+.7,spot.y*.0009))*lean.y;
  float steep=1.-n.y;
  float snow=smoothstep(.62,.30,steep+.16*gully+.12*fine)*smoothstep(4700.,5700.,spot.y+350.*gully);
  snow=max(snow,.45*smoothstep(.2,1.2,fine+gully)*smoothstep(5600.,6600.,spot.y));
  fine*=1.-smoothstep(14000.,26000.,length(spot.xz-vec2(11146.,18418.)));diffuseColor.rgb=mix(vec3(.115,.100,.095)*(1.+.35*fine),vec3(.86,.89,.93),snow);`)
  .replace('#include <normal_fragment_maps>',`
  float e=70.;vec3 side=normalize(vec3(-n.z,0.,n.x)+1.e-5),Q=spot+side*e;
  float g2=gr(vec2(Q.z*.00115,Q.y*.00022))*lean.x+gr(vec2(Q.x*.00115+.4,Q.y*.00022))*lean.y;
  float f2=gr(vec2(Q.z*.0041,Q.y*.0009))*lean.x+gr(vec2(Q.x*.0041+.7,Q.y*.0009))*lean.y;
  n=normalize(n-side*((g2-gully)*.75+(f2-fine)*.22)*smoothstep(.06,.4,steep));
  normal=normalize(mat3(viewMatrix)*n);`)
 }
 const mesh=new T.Mesh(g,m);mesh.frustumCulled=false;mesh.name='ranges';return mesh
}
