import * as T from 'three'
import {bindScorch,scorchGLSL} from './scorch.js'
// A ring of reusable 9 m patches follows the player. Walking across a patch
// boundary refreshes just one row. Position seeds use world cells, so the
// same flower grows in the same spot when a route is retraced.
export function meadow({L,root,objs,land,breeze,PRNG,wide=globalThis.__realmWideGrass??true}){
 const {sin,cos,abs,floor}=Math
 const {ground,road,townNear}=land,slots=[],side=wide?11:9,size=9,per=L===2?252:L===3||L===5?91:185
 const colors=[
   ['#639f3a','#ade158','#a0d35c','#e5ef88','#81c142'],
   ['#339e74','#99e569','#65b55f','#d7ef87','#a3d74d'],
   ['#dc9254','#f6cf72','#d38b4e','#b8c06a','#85b168'],
   ['#a8cced','#dff8ff','#78abbf','#eafaff','#9fe0f9'],
   ['#8ba1af','#5b8e87','#8a95ca','#ad986f','#92a366'],
   ['#63ad5d','#deed67','#88cd5f','#e5f2a8','#98dc6f'],
   ['#85a948','#b3cf60','#aadc75','#fde994','#72bc64']
 ][L-1].map(h=>new T.Color(h))
 const flora=(L===4?['#eefeff','#68dfff','#c3c9ff']:['#fff5d6','#ffb820','#ff8383']).map(h=>new T.Color(h))
 const material=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true})
 material.customProgramCacheKey=()=>'meadow-'+wide
 material.onBeforeCompile=sh=>{
    sh.uniforms.meadowTime=breeze;bindScorch(sh)
    sh.vertexShader=(wide?'#define WIDE_NEAR 32.\n#define WIDE_FAR 46.\n':'#define WIDE_NEAR 23.\n#define WIDE_FAR 35.\n')+scorchGLSL+'uniform float meadowTime;varying vec2 meadowXZ;varying float meadowGlow;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
       vec3 center=instanceMatrix[3].xyz;meadowXZ=center.xz;
       float amount=1.0-smoothstep(WIDE_NEAR,WIDE_FAR,length(cameraPosition.xz-center.xz));
       vec2 burn=texture2D(scorchMap,scorchUv(center.xz)).rg;meadowGlow=burn.g;
       amount*=1.-smoothstep(.35,.7,burn.r);
       amount*=1.-step(.5,texture2D(scorchCut,scorchUv(center.xz)).r)*.92;
       float sway=sin(meadowTime*2.13+dot(center.xz,vec2(.81,.5)))+.4*cos(meadowTime*2.61+center.z);
       transformed.x+=.37*position.y*sway*(1.+burn.g*2.);
       vec2 away=center.xz-scorchPlayer.xz;float near=length(away);
       float press=(1.-smoothstep(.35,1.55,near))*step(abs(scorchPlayer.y-center.y),1.2);
       transformed.xz+=normalize(away+vec2(.001))*position.y*press*1.1;
       vec2 blow=center.xz-scorchGust.xz;float gd=length(blow);
       float gust=scorchGust.w*(1.-smoothstep(.5,4.5,gd))*step(abs(scorchGust.y-center.y),2.5);
       transformed.xz+=normalize(blow+vec2(.001))*position.y*gust*1.6;
       transformed.y=position.y*amount*(1.-press*.55)-.132*(1.-amount);`)
    sh.fragmentShader=scorchGLSL+'varying vec2 meadowXZ;varying float meadowGlow;\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
       diffuseColor.rgb*=1.-.17*cloudShade(meadowXZ);
       // 大片草地的颜色起伏：有的地方偏黄，有的偏深
       float patchN=sin(meadowXZ.x*.043+sin(meadowXZ.y*.031))*sin(meadowXZ.y*.037+1.3)+.4*sin(meadowXZ.x*.11-meadowXZ.y*.09);
       diffuseColor.rgb*=mix(vec3(.9,.95,.88),vec3(1.12,1.08,.86),smoothstep(-.6,.8,patchN));
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.2,.42,.08),meadowGlow*.55);`)
 }
 const m=new T.Matrix4(),q=new T.Quaternion(),scale=new T.Vector3(),xyz=new T.Vector3(),up=new T.Vector3(0,1,0)
 function patch(bud,cap){
   const p=[],c=[],g=new T.BufferGeometry()
   function facet(a,b,d){
      p.push(...a,...b,...d)
      c.push(.46,.62,.39,.58,.68,.49,1.04,1.09,1.04)
   }
   if(bud){
      for(let i=0;i<4;i++){
         const a=i*Math.PI*.5,b=a+.79
         facet([0,.345,0],[.183*sin(a),.43,.183*cos(a)],[.146*sin(b),.538,.146*cos(b)])
      }
      facet([-.031,-.046,0],[.031,-.046,0],[.021,.438,.043])
   }else{
      for(let i=0;i<5;i++){
         let a=i*2.4,x=.142*sin(a),z=.142*cos(a),u=.041*cos(a),v=.041*sin(a)
         facet([x-u,-.093,z+v],[x+u,-.093,z-v],[x*1.65,.26+.056*(i%3),z*1.65])
      }
   }
   g.setAttribute('position',new T.Float32BufferAttribute(p,3))
   g.setAttribute('color',new T.Float32BufferAttribute(c,3))
   const mesh=new T.InstancedMesh(g,material,cap*side*side)
   mesh.name=bud?'Meadow blossoms':'Meadow grass'
   mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
   mesh.setColorAt(0,colors[0]);mesh.instanceColor.setUsage(T.DynamicDrawUsage)
   root.add(mesh);objs.push(mesh)
   return mesh
 }
 const bloomSize=11,grass=patch(false,per),flowers=patch(true,bloomSize)
 let lastX=-1e5,lastZ=-1e5,dormant=false
 function update(x,z){
    if(z<-628||Math.hypot(x,z)>637){
       grass.visible=flowers.visible=false;dormant=true;return
    }
    if(dormant){grass.visible=flowers.visible=true;dormant=false}
    const xx=floor(x/size),zz=floor(z/size)
    if(xx===lastX&&zz===lastZ)return
    lastX=xx;lastZ=zz
    const reach=(side-1)/2
    for(let j=zz-reach;j<=zz+reach;j++)for(let i=xx-reach;i<=xx+reach;i++){
       const id=(i+99)%side+side*((j+99)%side),key=i*512+j
       if(slots[id]===key)continue
       slots[id]=key
       const rng=PRNG((key+68127)*137+L*129),end=(id+1)*per,fb=(id+1)*bloomSize
       let a=id*per,b=id*bloomSize
       for(let k=0;k<per;k++){
          const u=(i+rng())*size,v=(j+rng())*size,d=u*u+v*v
          if(d<21*21||d>617*617||townNear(u,v)[0]<51)continue
          const y=ground(u,v)
          if(y<-.34||abs(ground(u+.52,v)-y)+abs(ground(u,v+.52)-y)>.39)continue
          const clear=road(u,v).d
          if(clear<.195)continue
          const num=.65+rng()*.88
          xyz.set(u,y,v);q.setFromAxisAngle(up,rng()*6.283)
          scale.set(.78+rng()*.97,num,.82+rng()*.91)
          m.compose(xyz,q,scale)
          grass.setMatrixAt(a,m);grass.setColorAt(a++,colors[floor(rng()*colors.length)])
          if(b<fb&&rng()<.042){
             flowers.setMatrixAt(b,m);flowers.setColorAt(b++,flora[floor(rng()*flora.length)])
          }
       }
       m.makeTranslation(0,-2200,0)
       for(;a<end;a++)grass.setMatrixAt(a,m)
       for(;b<fb;b++)flowers.setMatrixAt(b,m)
    }
    for(let t of [grass,flowers]){t.instanceMatrix.needsUpdate=true;t.instanceColor.needsUpdate=true}
 }
 return {update}
}
