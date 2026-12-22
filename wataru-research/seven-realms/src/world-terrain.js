import {bindScorch,scorchGLSL} from './scorch.js'
import * as T from 'three';

// Height and road planning are independent of the mesh LOD. The same field
// drives the rendered triangles, navigation, shrubs, sign boards and actors.
const R=624,N=416,S=2*R/N,ROW=N+1,TAU=2*Math.PI;
const {sin,cos,abs,hypot,min,max,floor,sqrt,atan2}=Math;
const clamp=x=>max(0,min(1,x));
const ease=x=>(x=clamp(x),x*x*(3-2*x));
const table=[
 [4.5,1.8,5.7,7.3,4.5,1.7],
 [3.4,8.7,1.7,5.84,3,7.3],
 [2.51,4.3,1.3,8.8,6.55,.38],
 [4.46,2.45,8.25,6.43,2.6,4.4],
 [5.38,.41,10.22,.81,3.67,9.9],
 [1.3,.55,1.37,5.22,1.9,2.26],
 [7.5,3.1,1.6,6.4,5.29,9.81]
];
export function countryside({L,sites,pal,add,texture,textures,PRNG}){
 const rand=PRNG(2357*L), [, , ,grass,shade,light,sand,brown,rock,teal,red,gold,cream]=pal;
 const towns=sites.map((s,i)=>({...s,i,y:Math.fround(2.25*table[L-1][i])}));
 const origin={x:0,z:0,y:0},north={x:0,z:-618,y:0};
 // The roads have a short straight lead-in at each end, leaving room for shop fronts.
 const roads=[],segments=[];
 function link(a,b,bend,width,style){
  let dx=b.x-a.x,dz=b.z-a.z,len=hypot(dx,dz),n=Math.ceil(len/3.45),line=[];
  for(let i=0;i<=n;i++){
   let t=i/n,near=a===origin?33:63,far=b===north?28:63;
   let p=clamp((t*len-near)/(len-near-far));
   let h=a.y+(b.y-a.y)*ease(p);
   let bow=bend*sin(Math.PI*p)**2*(.96+.25*cos(p*TAU+L)+.31*sin(2*p*TAU+L));
   if(style==='north')bow=0;
   let x=a.x+t*dx+bow*dz/len,z=a.z+t*dz-bow*dx/len;
   if(i){
    let [sx,sz,sy]=line[i-1],vx=x-sx,vz=z-sz;
    segments.push({sx,sz,sy,vx,vz,vh:h-sy,den:1/(vx*vx+vz*vz),w:width*.5})
   }
   line.push([x,z,h])
  }
  roads.push({line,width,style})
 }
 const sign=L%2===0?1:-1;
 for(let i=0;i<6;i++){
   let a=towns[i],b=towns[(i+1)%6];
   link(origin,a,(i%2?1:-1)*sign*(22+rand()*23),6.38,'spoke');
   link(a,b,(i%2?1:-1)*sign*(15+rand()*26),5.23,'belt')
 }
 link(origin,north,0,7.35,'north');
 for(const s of towns.filter(t=>t.z<-195&&abs(t.x)>90&&!(L===7&&t.i===3)))link(s,north,Math.sign(s.x)*16,5.28,'pass');
 // Buckets only need to cover samples within the road's grading footprint.
 const buckets=new Map(),bin=(x,z)=>floor((x+654)/15)*128+floor((z+654)/15);
 for(let seg of segments){
  let {sx,sz}=seg;
  for(let u=-2;u<=2;u++)for(let v=-2;v<=2;v++){
   let k=bin(sx,sz)+128*u+v;if(!buckets.has(k))buckets.set(k,[]);buckets.get(k).push(seg);
  }
 }
 const away=[];
 function road(x,z){
  let d=25,h=0;
  for(let q of buckets.get(bin(x,z))||away){
   let px=x-q.sx,pz=z-q.sz,t=clamp((px*q.vx+pz*q.vz)*q.den);
   let d0=sqrt((px-t*q.vx)**2+(pz-t*q.vz)**2)-q.w;
   if(d0<d){d=d0;h=q.sy+t*q.vh}
  }
  return {d,h}
 }
 const townNear=(x,z)=>{let d=Infinity,w;for(let s of towns){let r=(s.x-x)**2+(s.z-z)**2;if(r<d){d=r;w=s}}return [sqrt(d),w]};
 // Two meandering streams cross at a different angle on each layer. The
 // channels turn into a tidal delta in the sixth, and a dry wash in the third.
 const phi=TAU*(L*.131+.8),u0=cos(phi),v0=sin(phi);
 const bank=(x,z)=>{
   const u=x*u0-z*v0,v=z*u0+x*v0;
   const a=abs(v-142-57*sin(u*.014+L)-23*cos(u*.033+L)-9*cos(u*.051));
   const b=abs(u+186+48*cos(v*.009+L)+26*sin(v*.029)-7*cos(v*.063+L));
   return min(a,b*1.326)
 };
 const canal=L===3?5:L===6?24:L===5?7:11;
 const stream=bank;
 const peaks=[];
 for(let i=0;i<4;i++){
   const dir=(i*.5+.256)*Math.PI+L*.35;
   let peak,score=-Infinity;
   for(let a=-20;a<=20;a++)for(let radius of [213,255,294,356,451,503,557]){
     const x=S*Math.round(sin(dir+a*.034)*radius/S),z=S*Math.round(cos(dir+a*.034)*radius/S);
     let dist=townNear(x,z)[0],d=road(x,z).d;
     if(dist<124||d<21||peaks.some(s=>hypot(s.x-x,s.z-z)<172))continue;
     const mark=d+min(dist,151)*.48-abs(a)*.357-abs(radius-(i===3?267:i%2?476:329))*.076+min(54,bank(x,z))*.211;
     if(mark>score){score=mark;peak={x,z,y:[68,84,96,78][i],angle:dir}}
   }
   if(!peak)throw Error('No vacant summit '+L+' / '+i)
   peaks.push(peak)
 }
 // Broken, wind-eroded stone bands follow the ridges rather than concentric rings.
 function cliff(x,z,a){
   for(let p of peaks){
     const u=x-p.x,v=z-p.z;
     if(abs(u)>105||abs(v)>105)continue;
     const d=sqrt(u*u+v*v),r=atan2(u,v)-p.angle;
     const edge=70+12*sin(2*r)+9*sin(5*r+.7)+9*cos(8*r);
     const rise=1-ease((d-12)/(edge-12));
     let ledge=sin(rise*19)*.842+sin(x*.23-z*.15)*.914;
     a+=(p.y+ledge*rise*(1-rise)*10-a)*rise
   }
   return a
 }
 const gridX=i=>i*S-R,gridZ=j=>j*S-R;
 // Merge road grades over a generous runway approaching the northern
 // junction. Intersections share one surface instead of terraced steps.
 function grade(h,x,z){
    const cross=ease((abs(x)-7)/62)
    return z<0?h*cross:h
 }
 function source(x,z){
   const r=sqrt(x*x+z*z);
   if(r<=31||r>=615||z<=-565&&abs(x)<=7)return 0;
   const [dis,dst]=townNear(x,z);
   if(dis<=60)return dst.y;
   const {d,h}=road(x,z);
   if(d<1.72)return grade(h,x,z);
   let water=bank(x,z);
   let a=8.2+sin(x*.035+.023*z+L)*5.36+cos(z*.051-x*.019)*3.277+2.27*sin(x*.079-z*.058+L);
   let ridge=sin(x*.017+1.697*L)*cos(z*.0184)+.216*sin(z*.091+x*.017);
   let flood=0;
   if(L===6){
     const shore=sin(.012*x-.023*z)+cos(x*.018+z*.011);
     flood=ease((shore-.55)/.7)
   }
   if(L===3)a+=6*Math.pow(sin(z*.055+sin(x*.031)),2)
   a+=ridge*ridge*(L===4?25:16);
   a=-1.68+(a+1.68)*ease((water-canal*.79)/22.87)*(1-flood);
   if(L===5&&a>2)a=floor(a*.42)*2.32;
   a=cliff(x,z,a);
   const w=ease((d-1.72)/22);
   if(w<1){const bed=grade(h,x,z);a=bed+(a-bed)*w}
   a=dst.y+(a-dst.y)*ease((dis-60)/35);
   a*=ease((r-31)/39)*ease((615-r)/54);
   return a
 }
 let field=new Float32Array(ROW*ROW);
 const relax=[];
 for(let j=0;j<=N;j++)for(let i=0;i<=N;i++){
   let x=gridX(i),z=gridZ(j),id=j*ROW+i;
   field[id]=source(x,z)
   let r=x*x+z*z;
   if(r>31*31&&r<615*615&&townNear(x,z)[0]>60&&road(x,z).d>1.7)relax.push(id)
 }
 for(let pass=0;pass<2;pass++){
   const next=field.slice();
   for(let id of relax)next[id]=(4*field[id]+field[id+1]+field[id-1]+field[id+ROW]+field[id-ROW])*.125
   field=next
 }
 function ground(x,z){
   if(x*x+z*z>620*620)return 0;
   let u=(x+R)/S,v=(z+R)/S,i=floor(u),j=floor(v),s=u-i,t=v-j,k=j*ROW+i;
   let a=field[k],b=field[k+1],c=field[k+ROW],d=field[k+ROW+1];
   return s+t<=1?a+(b-a)*s+(c-a)*t:d+(b-d)*(1-t)+(c-d)*(1-s)
 }
 // The atlas contains broad colour washes and cobbles. A separate tiled
 // microtexture preserves the brushwork when the follow camera is close.
 const [atlas,surface]=texture(4096),u=surface.image.width/(2*R);
 let ctx=atlas;
 ctx.translate(R*u,R*u);ctx.scale(u,u);ctx.fillStyle=grass;ctx.fillRect(-R,-R,2*R,2*R);
 const blob=(x,z,w,h,c,turn=0)=>{ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(x,z,w,h,turn,0,TAU);ctx.fill()};
 for(let j=0;j<4919;j++){
  let x=rand()*R*2-R,z=rand()*R*2-R,r=rand()*22+4;
  let g=ctx.createRadialGradient(x,z,0,x,z,r),f=j%5<3?shade:light;
  g.addColorStop(0,f+'b9');g.addColorStop(1,f+'00');blob(x,z,r,r,g)
 }
 for(let i=0;i<31973;i++)blob(rand()*R*2-R,rand()*R*2-R,.14+rand()**3*2.17,.058+rand()*.715,i%4===1?light+'94':shade+'3a',.24*rand());
 function stroke(line,w,c,dash){
  ctx.beginPath();for(let p of line)ctx.lineTo(p[0],p[1]);
  ctx.lineJoin='round';ctx.lineCap='round';ctx.lineWidth=w;ctx.strokeStyle=c;
  if(dash)ctx.setLineDash(dash);
  ctx.stroke();if(dash)ctx.setLineDash([])
 }
 // The atlas stops at each town's first intersection. The local street mesh
 // continues to the shop fronts and uses a separate detailed paving texture.
 const paving=roads.map(({line,...rest})=>({...rest,line:line.filter(([x,z])=>townNear(x,z)[0]>37)}));
 for(let j=1;j<N;j++)for(let i=1;i<N;i++){
   const k=j*ROW+i,h=field[k],x=gridX(i),z=gridZ(j);
   if(h>.26||bank(x,z)>canal*2.6&&L!==6||x*x+z*z>600*600||x*x+z*z<44*44||townNear(x,z)[0]<58||road(x,z).d<1)continue;
   blob(x,z,rand()*2+3,rand()*1.4+2.4,h<-.35?L===4?'#a2e1ff':'#59beba':sand+'e8',rand()-.5)
 }
 const wide=L===5?'#434560':brown;
 for(let {line,width:w} of paving)stroke(line,w+1.441,shade+'eb');
 for(let {line,width:w} of paving)stroke(line,w+.491,wide);
 for(let {line,width:w,style} of paving){
  stroke(line,w,sand);
  for(let i=1;i<line.length;i++){
   let [x,z]=line[i-1],[ex,ez]=line[i],a=atan2(ez-z,ex-x),dx=ex-x,dz=ez-z;
   const len=hypot(dx,dz),n=Math.ceil(len/1.08),sw=w*.5;
   ctx.save();ctx.translate(x,z);ctx.rotate(a);
   for(let j=0;j<n;j++){
    let b=j*len/n,g=len/n;
    ctx.fillStyle=wide+'68';ctx.fillRect(b,-sw,.096,w);
    for(let k=0;k<2;k++){
     const e=k*sw-sw;
     ctx.fillStyle=rand()>.61?'#fff9e747':'#86532016';ctx.fillRect(b+.126,e,g-.157,sw);
     ctx.fillStyle=wide+'60';ctx.fillRect(b,e+.31*(j%2),g,.071)
    }
   }
   for(let s of [-1,1]){
    ctx.fillStyle=cream+'b8';ctx.fillRect(0,s*(sw-.22),len,.117);
    ctx.fillStyle=brown+'9b';ctx.fillRect(0,s*(sw-.49),len,.077);
   }
   ctx.restore();
  }
  if(L===5||style==='north')stroke(line,.137,cream,[1.434,1.6])
 }
 // The circular footpath also connects the old shrine's six exits.
 const loop=(x,z,r,w,color)=>{ctx.beginPath();ctx.arc(x,z,r,0,TAU);ctx.lineWidth=w;ctx.strokeStyle=color;ctx.stroke()};
 loop(0,0,18.45,4.62,brown);loop(0,0,18.45,4.348,sand);loop(0,0,20.348,.159,cream);
 function shadow(x,z,r,elong=.83){
  let b=r*1.54;
  ctx.save();ctx.translate(x+r*.261,z-r*.146);ctx.scale(1,elong);
  let g=ctx.createRadialGradient(0,0,.07,0,0,b);g.addColorStop(0,'#151e368b');g.addColorStop(.51,'#262e4d59');g.addColorStop(1,'#20173300');
  blob(0,0,b,b,g);ctx.restore()
 }
 // Stone strata pick up sunlight on the exposed faces of broken ridges.
 // 岩层颜色往灰褐色靠，条纹不再是糖果一样的橙红色
 const stone=new T.Color(rock).lerp(new T.Color('#7f776f'),.5),chalk=new T.Color(L===4?'#c4eeff':L===5?'#70748a':L===7?'#c3958f':'#cfb89a');
 for(let p of peaks)p.y=ground(p.x,p.z);
 const [det,detail]=texture(384);textures.add(detail);
 det.fillStyle='#bbb';det.fillRect(0,0,384,384);
 for(let i=0;i<1793;i++){
  det.beginPath();det.ellipse(384*rand(),384*rand(),.397+rand()**3*4.5,rand()*1.814,rand()-.5,0,TAU);det.fillStyle=i%3?'#ffffff52':'#00000040';det.fill()
 }
 detail.wrapS=detail.wrapT=T.RepeatWrapping;
 // Retain visible paving joints in the follow camera even when a whole
 // 1.2 km island is represented by a single colour atlas.
 const [lane,stones]=texture(512);textures.add(stones);
 lane.fillStyle='#88766b';lane.fillRect(0,0,512,512);
 for(let j=0;j<15;j++){
    let h=512/15,b=j*h;
    for(let x=((j%2)*32)-64;x<512;x+=64){
       const r=4+rand()*5,l=x+1.1,t=b+1.1,w=61.8,dh=h-2.2;
       lane.beginPath();lane.moveTo(l+r,t);lane.lineTo(l+w-r,t);lane.lineTo(l+w,t+4);
       lane.lineTo(l+w,t+dh-4);lane.lineTo(l+w-4,t+dh);lane.lineTo(l+4,t+dh);
       lane.lineTo(l,t+dh-5);lane.lineTo(l,t+4);lane.closePath();
       lane.fillStyle=['#e4dfd7','#eee4d6','#fbf3e4','#d9d2cd','#fff6ee'][floor(rand()*5)];lane.fill();
       lane.fillStyle='#ffffffb3';lane.fillRect(l+r,t+.1,w-2*r,1.6)
    }
 }
 stones.wrapS=stones.wrapT=T.RepeatWrapping;
 stones.anisotropy=4;surface.anisotropy=4
 const mat=new T.MeshBasicMaterial({map:surface,vertexColors:true});
 mat.onBeforeCompile=sh=>{
  sh.uniforms.clay={value:stone};sh.uniforms.chalk={value:chalk};sh.uniforms.brush={value:detail};sh.uniforms.stones={value:stones};
  sh.vertexShader='attribute float laneSdf; attribute float grade; varying vec4 strata; varying float measure;\n'+sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n measure=laneSdf; strata=vec4(position,grade);');
  bindScorch(sh);
  sh.fragmentShader=scorchGLSL+'uniform vec3 chalk,clay; varying vec4 strata; uniform sampler2D brush; uniform sampler2D stones; varying float measure;\n'+sh.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
    float t=texture2D(brush,vMapUv*177.).r;
    vec3 coord=strata.xyz;
    float bend=sin(dot(coord.xz,vec2(.24,.16)))+sin(dot(coord.xz,vec2(-.48,.21)))*.69;
    float reveal=smoothstep(.42,.79,strata.w+bend*.066+.142*(t-.55))*smoothstep(.72,2.55,measure);
    float band=coord.y*.84+bend+.92*sin(dot(coord.xz,vec2(.098,.073)))+.9*t;
    float shelf=.15+.21*smoothstep(-.34,.74,sin(.45*band))+.11*smoothstep(.18,.72,sin(2.4*band))+.12*smoothstep(.2,.78,sin(.32*band));
    diffuseColor.rgb*=.765+.47*t;
    diffuseColor.rgb=mix(diffuseColor.rgb,diffuse*mix(clay,chalk,shelf)*(.86+.18*t),reveal);
    float roadFactor=1.-smoothstep(-.84,.12,measure);
    vec2 pavement=vMapUv*118.56;
    float stone=texture2D(stones,pavement).r;
    diffuseColor.rgb*=mix(1.,.61+.52*stone,roadFactor);
    vec2 burn=texture2D(scorchMap,scorchUv(coord.xz)).rg;
    float char=burn.r*(1.-roadFactor)*(1.-reveal*.6);
    diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.3,.25,.22),char*.85);
    diffuseColor.rgb+=vec3(.55,.18,.03)*burn.g*(.75+.25*sin(scorchTime*13.+coord.x*2.1+coord.z*1.7));
    diffuseColor.rgb*=1.-.17*cloudShade(coord.xz);
    // 按太阳方向给地形加明暗：向阳坡亮、背阴坡暗，夜里差别变小
    vec3 fn=normalize(cross(dFdx(coord),dFdy(coord)));if(fn.y<0.)fn=-fn;
    float lam=dot(fn,normalize(scorchSun.xyz));
    diffuseColor.rgb*=mix(1.,mix(.66,1.14,smoothstep(-.15,.75,lam)),.8*scorchSun.w*(1.-roadFactor*.5));`)
 };
 // Terrain tiles are frustum-culled independently; normals share the same
 // neighbouring height samples on either side of a tile boundary.
 for(let cz=0;cz<N;cz+=26)for(let cx=0;cx<N;cx+=26){
  let positions=[],uv=[],tints=[],slopes=[],roadsdf=[],indices=[];
  for(let j=cz;j<=cz+26;j++)for(let i=cx;i<=cx+26;i++){
   let x=gridX(i),z=gridZ(j),k=j*ROW+i,ht=field[k],r=hypot(x,z);
   if(r>R){x*=R/r;z*=R/r}
   positions.push(x,ht,z);uv.push(.5+x/(2*R),.5-z/(2*R));
   let dx=(field[k+1]||0)-(field[k-1]||0),dz=(field[k+ROW]||0)-(field[k-ROW]||0);
   let c=1+max(-.341,min(.245,(dx*.064-dz*.041)))+ht*.0017;
   slopes.push(sqrt(dx*dx+dz*dz)/6);tints.push(c,c,.96*c+.038);roadsdf.push(townNear(x,z)[0]<39||r<19?4:min(5,road(x,z).d));
   if(i<cx+26&&j<cz+26&&r<R+4.32){
    let k=(j-cz)*27+(i-cx);indices.push(k,k+27,k+1,k+1,k+27,k+28)
   }
  }
  if(!indices.length)continue;
  const geo=new T.BufferGeometry();
  for(let [key,buf,n]of [['position',positions,3],['color',tints,3],['laneSdf',roadsdf,1],['grade',slopes,1],['uv',uv,2]])geo.setAttribute(key,new T.Float32BufferAttribute(buf,n));
  geo.setIndex(indices);geo.computeBoundingSphere();add(geo,mat,'Upland • '+cx+'/'+cz);
 }
 // 水色压暗、降低饱和度；斜着看时混入天色，正下方能看出水的深色
 const waterY=-.407,seaColor=L===4?'#7fc6d6':L===5?'#2c7f8b':L===6?'#2b8c9c':'#33909f';
 const waves={value:0};
 const wm=new T.MeshBasicMaterial({color:seaColor});
 wm.onBeforeCompile=sh=>{
  sh.uniforms.phase=waves;sh.uniforms.skyTint={value:new T.Color(pal[1])};bindScorch(sh);
  sh.vertexShader='varying vec2 riverPoint;varying vec3 toEye;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nriverPoint=position.xy;toEye=cameraPosition-(modelMatrix*vec4(transformed,1.)).xyz;');
  sh.fragmentShader=scorchGLSL+'varying vec2 riverPoint;varying vec3 toEye; uniform float phase; uniform vec3 skyTint;\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec2 p=riverPoint;float t=phase;
    float slow=.56*sin(p.x*.19+p.y*.28+.27*t)+sin(p.y*.4+p.x*.042-.22*t);
    float slope=sin(p.x*.54+p.y*.048+t);
    float w=sin(p.y*2.726+.84*slope+slow+t)+sin(p.y*3.61+.413*p.x+.84*slow-1.42*t)+.53*sin(p.x*1.17+p.y*6.31+.44*t);
    diffuseColor.rgb*=.956+.088*w+.097*slow;
    diffuseColor.rgb+=vec3(.3,.34,.38)*smoothstep(2.0,2.4,w);
    float fres=pow(1.-clamp(normalize(toEye).y,0.,1.),3.);
    diffuseColor.rgb=mix(diffuseColor.rgb*.82,skyTint*.92,fres*.62);
    // 阳光在水面上的闪光，白天才有
    float glint=pow(max(0.,sin(p.x*3.7+t*2.3+slow*2.)*sin(-p.y*3.1+t*1.7)*sin(p.x*.9-p.y*1.3+t*.6)),70.)+pow(max(0.,sin(p.x*5.3-t*2.9)*sin(-p.y*4.9+t*2.1+slope)*sin(p.y*.7+t)),90.);
    diffuseColor.rgb+=vec3(1.,.97,.88)*min(glint,1.)*.75*scorchSun.w;
    diffuseColor.rgb*=1.-.12*cloudShade(vec2(p.x,-p.y));`);
 };
 // Draw only wetted triangles. A single full-world plane bleeds through
 // hilltops at oblique viewpoints when the far clip is two kilometres away.
 const bed=new T.BufferGeometry(),wet=[],cells=[],lookup=new Map();
 const vertex=k=>{
    const index=lookup.get(k)
    if(index!=null)return index
    wet.push((k%ROW)*S-R,R-floor(k/ROW)*S,0)
    const n=wet.length/3-1;lookup.set(k,n);return n
 };
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){
    const k=j*ROW+i,b=k+1,c=k+ROW,d=c+1
    if(min(field[k],field[b],field[c])<waterY)cells.push(vertex(k),vertex(c),vertex(b))
    if(min(field[d],field[b],field[c])<waterY)cells.push(vertex(b),vertex(c),vertex(d))
 }
 bed.setAttribute('position',new T.Float32BufferAttribute(wet,3));bed.setIndex(cells)
 const water=add(bed,wm,'Stream');
 water.position.y=waterY;water.rotation.x=-Math.PI/2;
 return {peaks,waves,towns,ground,roads,road,stream,canal,shadow,townNear,field,surface,waterY}
}


