import * as T from 'three'
import transport from '../assets/ice-transport.json' with {type:'json'}
import maps from '../assets/daylight.json' with {type:'json'}
import {unzlibSync} from 'three/addons/libs/fflate.module.js'
import {parts,unsort} from './files.js'

// In the web package every section is a file of its own, fetched when needed.
const got={},asked={}
const part=(all,kind,key)=>typeof all[key]==='string'?got[kind+key]:all[key]
export function section(key){
 return asked[key]??=Promise.all([['m',maps],['i',transport]].map(async([kind,all])=>{if(typeof all[key]==='string')got[kind+key]=await parts(all[key])}))
  .catch(e=>{delete asked[key];throw e})
}
export const missing=key=>typeof maps[key]==='string'&&!got['m'+key]||typeof transport[key]==='string'&&!got['i'+key]
export const sections=Object.keys(maps).filter(k=>typeof maps[k]==='string')
function decode(data){
 if(typeof data!=='string')return unsort(unzlibSync(data))
 const chars=atob(data),bytes=new Uint8Array(chars.length)
 for(let i=0;i<bytes.length;i++)bytes[i]=chars.charCodeAt(i)
 return unzlibSync(bytes)
}
function grid(){
 const t=new T.Data3DTexture(new Uint8Array(20*16*168*4),20,16,168)
 t.minFilter=t.magFilter=T.LinearFilter;t.needsUpdate=true
 return t
}
export function daylight(){
 const sky=grid(),solar=grid()
 const atlas=new T.DataArrayTexture(new Uint8Array(16*96*48*4),96,48,16)
 atlas.wrapS=T.RepeatWrapping;atlas.minFilter=T.LinearMipmapLinearFilter;atlas.magFilter=T.LinearFilter
 atlas.generateMipmaps=true;atlas.needsUpdate=true
 // One texel per vertex per instance. Unpack one section at a time.
 const through=new T.DataTexture(new Uint8Array(1024*704*4),1024,704)
 through.needsUpdate=true
 // Ice of the section before or after, seen across the join: the same places in the light
 // computed for that section. guests: which of its pieces each mesh shows.
 function loadGuests(key,guests){
   const pack=part(transport,'i',key);if(!pack)return
   let start=0
   for(const [j,[n,count]] of pack.layout.entries()){
     const own=guests[j];if(own){
       if(n!==own.mesh.geometry.attributes.position.count||count!==own.count)throw Error('Rebake ice for '+key)
       own.mesh.geometry.setAttribute('iceBase',new T.InstancedBufferAttribute(Float32Array.from(own.at,i=>start+i*n),1))
     }
     start+=n*count
   }
   through.image.data.set(decode(pack.values));through.needsUpdate=true
 }
 function loadIce(key,trail){
   const pack=part(transport,'i',key)
   if(!pack)return
   let start=0,j=0
   for(const mesh of trail.children){
     if(!['fall',2].includes(mesh.userData.reflector))continue
     const [n,count]=pack.layout[j++],g=mesh.geometry
     if(n!==g.attributes.position.count||count!==(mesh.isInstancedMesh?mesh.count:1))throw Error('Rebake ice for '+key)
     if(mesh.isInstancedMesh){
       g.setAttribute('iceBase',new T.InstancedBufferAttribute(Float32Array.from({length:count},(_,i)=>start+i*n),1))
     }else if(start!==0)throw Error('Ice sheet must precede instances')
     start+=n*count
   }
   const bytes=decode(pack.values)
   if(bytes.length!==start*4)throw Error('Truncated ice '+key)
   through.image.data.set(bytes);through.needsUpdate=true
 }
 // On both sides of a join the light of the ground is mixed like the ground itself.
 function join(data,line){
   const a=data.slice(),row=line.width*8,rows=a.length/row
   for(const q of line.all){
     if(q.own)continue
     const m=part(maps,'m',q.key),b=m&&decode(m.trail);if(!b)continue
     for(let j=0;j<rows;j++){
       const w=line.share(q.q,line.start+j/4),from=j-q.off*4;if(w<=0||from<0||(from+1)*row>b.length)continue
       for(let i=0;i<row;i++)a[j*row+i]+=Math.round((b[from*row+i]-data[j*row+i])*w)
     }
   }
   return a
 }
 const uniforms={iceAtlas:{value:through},scatterGain:{value:1},probeY:{value:new T.Vector2()},valley:{value:atlas},skyReturn:{value:sky},sunReturn:{value:solar},useTrace:{value:false},energy:{value:new T.Vector2(1,1)}}
 function load(key,trail,indices,line){
   loadIce(key,trail);if(line)for(const [k,list] of Object.entries(line.icy))loadGuests(k,list)
   const m=part(maps,'m',key)
   uniforms.probeY.value.set(...(key==='N6'?[1/1.3,7]:[1.5,5.5]))
   uniforms.useTrace.value=!!m
   if(!m)return false
   for(const mesh of trail.children){
     const name=mesh.userData.reflector
     if(name!=='trail'&&name!=='fall')continue
     const g=mesh.geometry,data=decode(m[name])
     let a=data
     if(line&&name==='trail')a=join(data,line)
     if(!g.index){
       a=new Uint8Array(indices.length*8)
       const src=new Uint32Array(data.buffer,data.byteOffset,data.length/4),dst=new Uint32Array(a.buffer)
       for(let j=0;j<indices.length;j++){
         dst[j*2]=src[indices[j]*2];dst[j*2+1]=src[indices[j]*2+1]
       }
     }
     // Tents and boulders of the camp have moved since the bake: no black spots where they stood.
     if(name==='trail'&&/0$/.test(key))for(let k=0;k<4;k++){
       const some=[];for(let i=k;i<a.length;i+=8*31)some.push(a[i]);some.sort((x,y)=>x-y)
       const low=some[some.length>>1]*.62;for(let i=k;i<a.length;i+=8)if(a[i]<low)a[i]=low-(low-a[i])*.25
     }
     if(a.length!==8*g.attributes.position.count)throw Error('Rebake daylight for '+key)
     const buffer=new T.InterleavedBuffer(a,8)
     g.setAttribute('returnSky',new T.InterleavedBufferAttribute(buffer,4,0,true))
     g.setAttribute('returnSun',new T.InterleavedBufferAttribute(buffer,4,4,true))
   }
   atlas.image.data=decode(m.env);atlas.needsUpdate=true
   const bytes=decode(m.volume),pair=new Uint32Array(bytes.buffer,bytes.byteOffset,bytes.length/4)
   const a=new Uint32Array(sky.image.data.buffer),b=new Uint32Array(solar.image.data.buffer)
   for(let i=0;i<a.length;i++){a[i]=pair[i*2];b[i]=pair[i*2+1]}
   sky.needsUpdate=solar.needsUpdate=true
   return true
 }
 return {load,uniforms,update(light){
   // The bake assumed a 2.52 sun and a 1.46 sky. Rescale each transport separately.
   uniforms.energy.value.set(light.sky*(.74+.62*light.gray),(4.7*light.direct+light.moon)/2.52)
 }}
}
export function injectDaylight(q,surface){
 if(surface){
   q.vertexShader='attribute vec4 returnSky,returnSun;varying vec4 mappedSky,mappedSun;\n'+q.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     mappedSky=returnSky;mappedSun=returnSun;`)
 }
 q.fragmentShader=(surface?'varying vec4 mappedSky,mappedSun;':'')+
   'uniform highp sampler3D skyReturn,sunReturn;uniform bool useTrace;uniform vec2 energy,probeY;\n'+q.fragmentShader.replace('#include <aomap_fragment>',`
     if(useTrace){
       ${surface?`
         vec4 a=mappedSky,b=mappedSun;
         float visibility=a.a;
         float directional=1.;
         float envelope=1.;
       `:`
         vec3 point=probePoint+.26*worldN;
         vec3 coord=(vec3(point.x,(point.y+point.z*grade)*probeY.x/1.5,-point.z)*1.5+vec3(10.,probeY.y,8.5))/vec3(20.,16.,168.);
         vec4 a=texture(skyReturn,coord),b=texture(sunReturn,coord);
         float visibility=a.a;
         float directional=clamp(1.+1.42*(2.*b.a-1.)*worldN.y,.26,1.68);
         vec3 border=smoothstep(vec3(0.),vec3(.16,.18,.04),min(coord,1.-coord));
         float envelope=border.x*border.y*border.z;
       `}
       vec3 radiance=a.rgb*energy.x+b.rgb*energy.y*mix(1.,cloudLight,.78);
       reflectedLight.indirectDiffuse*=mix(1.,.12+.88*visibility,envelope);
       reflectedLight.indirectDiffuse+=diffuseColor.rgb*radiance*directional*envelope*gain;
     }
     #include <aomap_fragment>`)
}
