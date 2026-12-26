import {daylight,injectDaylight,section,missing} from './daylight.js'
import * as T from 'three'

// A 2/3 metre probe lattice sheared parallel to the average trail grade.
// Lighting is in linear RGB. Empty-space samples store incoming bounced
// irradiance and visibility of the upper hemisphere, independently of shadows.
const W=32,H=40,D=176,S=W*H,N=S*D,scale=1.5
const {round,sqrt,max,min,abs}=Math
const snow=[.81,.88,.94],blue=[.30,.63,.78],stone=[.22,.19,.17],fly=[.83,.24,.055]
const xyz=(x,y,z)=>x+y*W+z*S

export function bake(trail,slope,sun,rock){
 const solid=new Uint8Array(N),nx=new Float32Array(N),ny=new Float32Array(N),nz=new Float32Array(N)
 const surfaces=[],albedo=[null,snow,blue,stone,fly]
 function mark(x,y,z,a,b,c,type){
   const u=round(x*scale+16),v=round((y+z*slope)*scale+19),w=round(-z*scale+10)
   if(u<1||v<1||w<1||u>=W-1||v>=H-1||w>=D-1)return
   const i=xyz(u,v,w)
   if(!solid[i])surfaces.push(i)
   solid[i]=type===2&&b>.68?1:type
   nx[i]+=a;ny[i]+=b;nz[i]+=c
 }
 // Use static vertex samples only. Exclude the climber, flags and equipment.
 for(const m of trail.children){
   if(!m.userData.reflector)continue
   const kind=m.userData.reflector
   const {position,normal}=m.geometry.attributes
   const p=position.array,n=normal.array
   const count=m.isInstancedMesh?m.count:1
   for(let j=0;j<count;j++){
     const a=m.isInstancedMesh?m.instanceMatrix.array:null,k=j*16
     if(!a){
       for(let i=0;i<p.length;i+=3)mark(p[i],p[i+1],p[i+2],n[i],n[i+1],n[i+2],kind==='fall'?2:rock?3:1)
       continue
     }
     const x=a[k+12],y=a[k+13],z=a[k+14]
     const r=a[k]**2+a[k+1]**2+a[k+2]**2,h=a[k+4]**2+a[k+5]**2+a[k+6]**2,b=a[k+8]**2+a[k+9]**2+a[k+10]**2
     if(max(r,h,b)<.078||abs(x)>14)continue
     const step=3*max(1,Math.floor(position.count/(75+max(r,h,b)*28)))
     for(let i=0;i<p.length;i+=step){
       const q=p[i],l=p[i+1],t=p[i+2],u=n[i]/r,v=n[i+1]/h,w=n[i+2]/b
       mark(x+a[k]*q+a[k+4]*l+a[k+8]*t,
            y+a[k+1]*q+a[k+5]*l+a[k+9]*t,
            z+a[k+2]*q+a[k+6]*l+a[k+10]*t,
            a[k]*u+a[k+4]*v+a[k+8]*w,
            a[k+1]*u+a[k+5]*v+a[k+9]*w,
            a[k+2]*u+a[k+6]*v+a[k+10]*w,kind)
     }
   }
 }
 // Rays leave the grid through a sentinel border. Include every crossed
 // layer even on steep sections, so adjacent rows never wrap into each other.
 const outside=255
 for(let i=0;i<N;i++){
   const x=i%W,y=Math.floor(i/W)%H
   if(!x||x===W-1||!y||y===H-1||i<S||i>=N-S)solid[i]=outside
 }
 function ray(x,y,z,radius){
   const steps=[],dv=y+z*slope,inc=1/max(abs(x),abs(dv),abs(z))
   for(let t=inc;t<=radius;t+=inc)steps.push(xyz(round(x*t),round(dv*t),round(-z*t)))
   return {x,y,z,steps}
 }
 function cast(i,steps){
   for(let j=0;j<steps.length;j++){
     const hit=i+steps[j]
     if(solid[hit])return solid[hit]===outside?-1:hit
   }
   return -1
 }
 const solar=ray(sun.x,sun.y,sun.z,29).steps,dirs=[]
 const K=18
 for(let j=0;j<K;j++){
   const y=1-2*(j+.5)/K,r=sqrt(1-y*y),a=2.399963*j
   dirs.push(ray(r*Math.cos(a),y,r*Math.sin(a),14))
 }
 const emitted=new Float32Array(N*3),first=new Float32Array(N*3)
 const links=new Int32Array(surfaces.length*K),weights=new Float32Array(links.length)
 for(let v=0;v<surfaces.length;v++){
   const i=surfaces[v],inv=1/max(.00001,sqrt(nx[i]**2+ny[i]**2+nz[i]**2))
   let x=nx[i]*inv,y=ny[i]*inv,z=nz[i]*inv
   const cosine=d=>max(0,x*d.x+y*d.y+z*d.z)
   const sunlit=cast(i,solar)<0?cosine(sun):0
   let sky=0
   for(let j=0;j<K;j++){
     const d=dirs[j],weight=cosine(d)*4/K
     if(!weight)continue
     const hit=cast(i,d.steps)
     if(hit<0){if(d.y>0)sky+=weight}
     else{links[v*K+j]=hit*3;weights[v*K+j]=weight}
   }
   const tint=albedo[solid[i]]
   for(let c=0;c<3;c++)emitted[i*3+c]=tint[c]*(sky*[.29,.39,.54][c]+sunlit*[.86,.78,.66][c])
 }
 // A lit patch returns energy to other patches. Keep the first solution
 // immutable during gathering to avoid order-dependent light propagation.
 for(let v=0;v<surfaces.length;v++){
   const i=surfaces[v],tint=albedo[solid[i]]
   for(let c=0;c<3;c++){
     let reflected=0
     for(let k=v*K;k<(v+1)*K;k++)reflected+=emitted[links[k]+c]*weights[k]
     first[i*3+c]=emitted[i*3+c]+reflected*tint[c]
   }
 }
 const rgba=new Uint8Array(N*4)
 for(let i=0;i<N;i++){
   if(solid[i]===outside){rgba[4*i+3]=255;continue}
   let r=0,g=0,b=0,a=0
   for(let j=0;j<K;j++){
     const hit=cast(i,dirs[j].steps)
     if(hit<0){if(j<K/2)a++;continue}
     r+=first[hit*3];g+=first[hit*3+1];b+=first[hit*3+2]
   }
   rgba[i*4]=min(255,round(r*255/K));rgba[i*4+1]=min(255,round(g*255/K))
   rgba[i*4+2]=min(255,round(b*255/K));rgba[i*4+3]=round(a*510/K)
 }
 return rgba
}

export function radiance(density){
 const traced=daylight()
 let sunClock
 const field=new T.Data3DTexture(new Uint8Array(N*4),W,H,D);field.needsUpdate=true
 field.minFilter=field.magFilter=T.LinearFilter
 const uniforms={cloudMap:{value:density},skyDrift:{value:new T.Vector4()},cloudGain:{value:1},...traced.uniforms,probeGrid:{value:field},grade:{value:0},gain:{value:1},flux:{value:1},handBasis:{value:new T.Matrix4()}}
 function bind(mat,kit=false,surface=false){
   if(surface){mat.defaultAttributeValues={returnSky:[0,0,0,1],returnSun:[0,0,0,.5]}}
   const previous=mat.onBeforeCompile,key=mat.customProgramCacheKey()
   mat.customProgramCacheKey=()=>key+'-irradiance'+kit+surface
   mat.onBeforeCompile=(q,r)=>{
     previous(q,r)
     Object.assign(q.uniforms,uniforms)
     q.vertexShader='varying vec3 probePoint;uniform mat4 handBasis;\n'+q.vertexShader.replace('#include <project_vertex>',`
       #include <project_vertex>
       vec4 localPoint=vec4(transformed,1.);
       #ifdef USE_INSTANCING
       localPoint=instanceMatrix*localPoint;
       #endif
       probePoint=(${kit?'handBasis*':''}modelMatrix*localPoint).xyz;
     `)
     q.fragmentShader='varying vec3 probePoint;uniform highp sampler3D probeGrid;uniform float gain,flux,grade;uniform mat4 handBasis;\n'+q.fragmentShader.replace('#include <lights_fragment_end>',`
       #include <lights_fragment_end>
       vec3 worldN=inverseTransformDirection(normal,viewMatrix);
       ${kit?'worldN=mat3(handBasis)*worldN;':''}
       vec3 loc=probePoint+worldN*.58;
       vec3 uvw=(vec3(loc.x,loc.y+loc.z*grade,-loc.z)*1.5+vec3(16.5,19.5,10.5))/vec3(32.,40.,176.);
       vec3 weight=smoothstep(vec3(0.),vec3(.14,.12,.04),min(uvw,1.-uvw));
       float probeFade=useTrace?0.:weight.x*weight.y*weight.z;
       vec4 bounced=texture(probeGrid,uvw);
       reflectedLight.indirectDiffuse*=mix(1.,.27+.73*bounced.a,probeFade);
       reflectedLight.indirectDiffuse+=diffuseColor.rgb*bounced.rgb*probeFade*gain*flux*(.76-.35*worldN.y);
     `)
     // Project the advected 3D density along sunlight. Apply it to the sun
     // only, so the moving headlamp and sky illumination remain independent.
     q.fragmentShader='uniform highp sampler3D cloudMap;uniform vec4 skyDrift;uniform float cloudGain;\n'+q.fragmentShader.replace('#include <lights_fragment_begin>',`
       vec2 plane=probePoint.xz-skyDrift.xy*probePoint.y;
       vec3 uvCloud=vec3(plane-vec2(3.8,-.85)*skyDrift.z,skyDrift.z*.22)*.0049;
       float cover=texture(cloudMap,uvCloud).r*.70+texture(cloudMap,uvCloud*2.78+vec3(.0,.17,.42)).r*.30;
       float cloudLight=1.-cloudGain*smoothstep(.33,.68,cover)*skyDrift.w;
       ${T.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );','getDirectionalLightInfo( directionalLight, directLight ); directLight.color *= cloudLight;')}
     `)
     injectDaylight(q,surface)
   }
 }
 let shown
 return {bind,load(trail,slope,sun,rock,key,indices,line){
   shown=trail
   // Still on its way: start with the plain light and swap when it arrives.
   const keys=[key,...line?line.all.filter(q=>!q.own).map(q=>q.key):[]].filter(missing)
   if(keys.length)Promise.all(keys.map(section)).then(()=>{if(shown===trail)traced.load(key,trail,indices,line)}).catch(()=>{})
   const ready=traced.load(key,trail,indices,line)
   uniforms.grade.value=slope
   if(ready)return
   field.image.data=bake(trail,slope,sun,rock);field.needsUpdate=true
 },update(light,wind,cam,overlay,time,sun){
   const y=Math.max(.26,sun.y)
   uniforms.skyDrift.value.set(sun.x/y,sun.z/y,sunClock??time,Math.min(.85,.08+light.cloud*1.1))
   traced.update(light)
   uniforms.flux.value=light.sky*(1-.52*wind)
   cam.updateMatrixWorld()
   if(overlay)uniforms.handBasis.value.copy(cam.matrixWorld)
   else uniforms.handBasis.value.identity()
 },studyLight(ice,cloud,t){sunClock=t;uniforms.scatterGain.value=ice;uniforms.cloudGain.value=cloud},bounce(value){uniforms.gain.value=value}}
}
