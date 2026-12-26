import * as T from 'three'
import {W,H,K,CELL,LEFT,DOWN,SIDE,across,deep,smooth,tileOf} from './massif.js'
import {counted} from './files.js'
import {lite} from './device.js'
import {farRanges} from './ranges.js'
import riseD from '../assets/massif-rise.webp'
import eastD from '../assets/massif-east.webp'
import southD from '../assets/massif-south.webp'
import snowD from '../assets/massif-snow.webp'

// One channel of a grey picture, w pixels wide. The canvas is given back at once:
// iPhones allow little canvas memory in total.
const pixels=async(src,w,h)=>{
 const im=await counted(src,async u=>{const m=new Image();m.src=u;await m.decode();return m}),c=document.createElement('canvas');c.width=w;c.height=h
 const g=c.getContext('2d',{willReadFrequently:true}),out=new Uint8Array(w*h);g.drawImage(im,0,0,w,h)
 for(let y=0;y<h;y+=200){const n=Math.min(200,h-y),d=g.getImageData(0,y,w,n).data;for(let i=0,k=y*w;i<w*n;i++)out[k+i]=d[4*i]}
 c.width=c.height=0;return out
}
const quad='varying vec2 at;void main(){at=uv;gl_Position=vec4(position.xy,0.,1.);}'
// March every point towards the sun and around the horizon.
const march=`precision highp float;varying vec2 at;uniform sampler2D tall;uniform vec3 sun;uniform float around;
const vec2 N=vec2(1200.,1600.);
float h(vec2 p){p=clamp(p-.5,vec2(0.),N-1.001);ivec2 i=ivec2(p);vec2 f=fract(p);
 return mix(mix(texelFetch(tall,i,0).r,texelFetch(tall,i+ivec2(1,0),0).r,f.x),mix(texelFetch(tall,i+ivec2(0,1),0).r,texelFetch(tall,i+ivec2(1,1),0).r,f.x),f.y);}
void main(){
 vec2 p=at*N;float y=h(p)+3.;
 if(around<.5){
  float flatness=length(sun.xz),open=1.,t=1.3;vec2 d=sun.xz/flatness;float rise=sun.y/flatness*15.;
  for(int i=0;i<88;i++){vec2 q=p+d*t;if(q.x<0.||q.y<0.||q.x>N.x||q.y>N.y)break;
   open=min(open,(y+rise*t-h(q))/(t*.30+3.));if(open<=0.)break;t=t*1.052+.35;}
  open=clamp(open,0.,1.);gl_FragColor=vec4(open*open*(3.-2.*open));return;
 }
 float shut=0.;
 for(int k=0;k<12;k++){float a=float(k)*.5236+.2;vec2 d=vec2(cos(a),sin(a));float s=0.,t=1.5;
  for(int i=0;i<14;i++){s=max(s,(h(p+d*t)-y)/(15.*t));t*=1.42;}
  shut+=s*s/(1.+s*s);}
 gl_FragColor=vec4(1.-shut/12.);
}`
export async function mountainsFrom(raw,renderer,noise,rock,norm){
 // Slopes and snow of the far view at half size on phones: 10 MB instead of 41.
 const w=lite?LEFT/2:LEFT,h=lite?DOWN/2:DOWN,rise=await pixels(riseD,LEFT,DOWN),height=smooth(raw),map=new Uint8Array(w*h*4).fill(255)
 for(let i=0;i<height.length;i++)height[i]+=(rise[i]-128)/1.4
 for(const [k,src] of [eastD,southD,snowD].entries()){const p=await pixels(src,w,h);for(let i=0;i<p.length;i++)map[4*i+k]=p[i]}
 const form=new T.DataTexture(map,w,h);form.magFilter=T.LinearFilter;form.minFilter=T.LinearMipmapLinearFilter;form.generateMipmaps=true;form.anisotropy=8;form.needsUpdate=true
 const half=new Float32Array(1200*1600);for(let y=0;y<1600;y++)for(let x=0;x<1200;x++){const k=2*y*LEFT+2*x;half[y*1200+x]=(height[k]+height[k+1]+height[k+LEFT]+height[k+LEFT+1])/4}
 const tall=new T.DataTexture(half,1200,1600,T.RedFormat,T.FloatType);tall.needsUpdate=true
 const plate=()=>new T.WebGLRenderTarget(1200,1600,{depthBuffer:false,format:T.RedFormat,generateMipmaps:false}),lit=plate(),sky=plate()
 const pass=new T.ShaderMaterial({vertexShader:quad,fragmentShader:march,uniforms:{tall:{value:tall},sun:{value:new T.Vector3()},around:{value:0}},depthTest:false,depthWrite:false})
 const stage=new T.Scene(),lens=new T.Camera();stage.add(new T.Mesh(new T.PlaneGeometry(2,2),pass))
 const bake=to=>{const old=renderer.getRenderTarget();renderer.setRenderTarget(to);renderer.render(stage,lens);renderer.setRenderTarget(old)}
 pass.uniforms.around.value=1;bake(sky);pass.uniforms.around.value=0
 const mat=new T.MeshLambertMaterial({side:T.DoubleSide})
 mat.onBeforeCompile=q=>{
 Object.assign(q.uniforms,{stoneNormal:{value:norm},strata:{value:rock},grainTex:{value:noise},form:{value:form},litMap:{value:lit.texture},skyMap:{value:sky.texture}})
 q.vertexShader='varying vec3 peakPoint;\n'+q.vertexShader.replace('#include <begin_vertex>',`
 #include <begin_vertex>
 peakPoint=position;`)
 q.fragmentShader=`varying vec3 peakPoint;uniform sampler2D strata,grainTex,stoneNormal,form,litMap,skyMap;
 vec3 tw;
 float gr(vec2 p){return (texture2D(grainTex,p).r-.788)*4.6;}
vec2 tf;
 // Noise drawn out down the slope, on the two upright planes.
 float fall(vec3 p,float f,float g){return gr(vec2(p.z*f,p.y*g))*tf.x+gr(vec2(p.x*f+.37,p.y*g))*tf.y;}
 float even(vec3 p,float f,float g){return (texture2D(grainTex,vec2(p.z*f,p.y*g),1.6).r*tf.x+texture2D(grainTex,vec2(p.x*f+.37,p.y*g),1.6).r*tf.y)*4.6;}
 float tri(vec3 p){return gr(p.zy)*tw.x+gr(p.xz)*tw.y+gr(p.xy)*tw.z;}
 `+q.fragmentShader.replace('#include <map_fragment>',`
 vec2 where=peakPoint.xz/vec2(18000.,24000.);
 vec4 shape=texture2D(form,where);
 // Surface direction from the 7.5 m survey. Tiny figures survive at any distance.
 vec3 n;n.xz=-(shape.rg*2.-1.)*1.0039;n.y=sqrt(max(.02,1.-dot(n.xz,n.xz)));n=normalize(n);
 tw=pow(abs(n),vec3(4.));tw/=dot(tw,vec3(1.));tf=pow(abs(n.xz)+1.e-4,vec2(5.));tf/=tf.x+tf.y;
 vec3 P=peakPoint;float steep=1.-n.y;
 float n1=tri(P*.00042),n2=tri(P*.0019),n3=tri(P*.0081),n4=tri(P*.033),n5=tri(P*.14);
 float bed=P.y+.09*P.x-.05*P.z+46.*n1+13.*n2;
 float shelf=(texture2D(grainTex,vec2(bed*.0033,(P.x+P.z)*.00006)).r*.6+texture2D(grainTex,vec2(bed*.0127,(P.x-P.z)*.0002)).r*.4-.788)*6.;
 float ledge=(texture2D(grainTex,vec2(bed*.031,(P.x+P.z)*.0011)).r-.788)*5.;
 vec2 side=normalize(vec2(-n.z,n.x)+1.e-4);
 // Runnels finer than the survey, drawn along the fall line.
 vec3 Q=P+vec3(1.,0.,1.)*(6.*n3+1.6*n4);float run=fall(Q,.0046,.0009),thin=fall(Q,.0185,.0034);
 float high=smoothstep(5200.,5900.,P.y);
 float lying=shape.b,ragged=1.-abs(2.*lying-1.);
 // Ground closer than a few kilometres: cracks, chutes and steps below the survey size.
 float hair=fall(Q,.072,.013),step2=(texture2D(grainTex,vec2(bed*.093,(P.x+P.z)*.004)).r-.788)*5.;
 float chute=1.25*run+1.05*thin+.6*hair,tread=1.1*ledge+.8*step2;
 float edge=lying-.5+(ragged*.42+.04)*(.30*n4+.22*n5+.26*n3+steep*(chute+.7*tread));
 // Bare rock still holds snow in its chutes and on its treads.
 edge=max(edge,smoothstep(.02,.45,lying+.10*n3+.25*high-.12)*(.62*steep+.18)*(chute*.9+tread*.6)-.26);
 float soft=clamp(fwidth(edge)*.9,.035,.4);
 float snow=smoothstep(-soft,soft,edge);
 // Dust of snow on small ledges, too fine to be drawn one by one.
 snow=max(snow,high*.22*smoothstep(.0,1.1,ledge+.5*n4+.3*n5)*smoothstep(.02,.5,lying+.12*n3));
 vec3 tex=texture2D(strata,P.zy*.017).rgb*tw.x+texture2D(strata,P.xz*.017).rgb*tw.y+texture2D(strata,P.xy*.017).rgb*tw.z;
 vec3 tex2=texture2D(strata,P.zy*.0031).rgb*tw.x+texture2D(strata,P.xz*.0031).rgb*tw.y+texture2D(strata,P.xy*.0031).rgb*tw.z;
 float grainy=dot(tex,vec3(.4))*dot(tex2,vec3(.4))*4.9;
 vec3 stoneC=mix(vec3(.062,.055,.053),vec3(.168,.138,.112),clamp(.45+.40*n2+.38*shelf,0.,1.));
 // Yellow Band limestone below the summit pyramid, brown moraine in the valleys.
 stoneC=mix(stoneC,vec3(.33,.245,.145),.7*smoothstep(8130.,8210.,bed)*(1.-smoothstep(8420.,8520.,bed)));
 stoneC=mix(stoneC,vec3(.205,.172,.14),(1.-high)*.75);
 stoneC*=mix(1.,clamp(grainy,.45,1.75),.6)*(1.+.2*n4+.16*n5+.22*shelf*steep);
 stoneC*=mix(1.,clamp(.95+.46*chute+.30*tread,.22,1.6),smoothstep(.12,.45,steep));
 vec3 snowC=vec3(.86,.89,.925)*(1.+.03*n4+.03*run*steep);
 snowC=mix(snowC,vec3(.60,.76,.86),.55*smoothstep(.5,.9,steep)*smoothstep(.7,1.,lying)*(1.-smoothstep(6900.,7500.,P.y)));
 diffuseColor.rgb=mix(stoneC,snowC,snow);
 `).replace('#include <normal_fragment_maps>',`
 vec3 bump=vec3(0.);
 for(int k=0;k<3;k++){
  float f=k==0?.0024:k==1?.0105:.052;
  vec2 xy=texture2D(stoneNormal,P.xy*f).rg*2.-1.;
  vec2 zy=texture2D(stoneNormal,P.zy*f).rg*2.-1.;
  vec2 xz=texture2D(stoneNormal,P.xz*f).rg*2.-1.;
  bump+=(tw.z*vec3(xy,0.)+tw.x*vec3(0.,zy.yx)+tw.y*vec3(xz.x,0.,xz.y))*(k==0?.18:k==1?.5:.55);
 }
 // Slopes of the chutes and steps, from neighbouring samples.
 vec3 along=vec3(side.x,0.,side.y);
 float r1=even(Q+along*1.6,.0046,.0009)-even(Q,.0046,.0009),r2=even(Q+along*.4,.0185,.0034)-even(Q,.0185,.0034),r3=even(Q+along*.1,.072,.013)-even(Q,.072,.013);
 // Fade whatever is smaller than a pixel, or the faces glitter while walking.
 float px=length(fwidth(P));r2*=1.-smoothstep(2.5,11.,px);r3*=1.-smoothstep(.7,3.,px);
 bump.xz-=side*(r1*3.+r2*2.2+r3*1.4)*smoothstep(.1,.5,steep)*mix(1.4,.34,snow);
 float t2=(texture2D(grainTex,vec2(bed*.031+.004,(P.x+P.z)*.0011)).r-.788)*5.-ledge,t3=(texture2D(grainTex,vec2(bed*.093+.004,(P.x+P.z)*.004)).r-.788)*5.-step2;
 bump.y-=(t2*(1.-smoothstep(3.,12.,px))*1.2+t3*(1.-smoothstep(1.,4.,px))*.6)*smoothstep(.1,.5,steep)*(1.-snow);
 normal=normalize(mat3(viewMatrix)*(n+bump*mix(1.,.20+.5*steep,snow)));
 `).replace('#include <lights_fragment_begin>',T.ShaderChunk.lights_fragment_begin
  .replace('getDirectionalLightInfo( directionalLight, directLight );','getDirectionalLightInfo( directionalLight, directLight ); directLight.color*=texture2D(litMap,where).r;'))
 .replace('#include <lights_fragment_end>',`
 #include <lights_fragment_end>
 float opened=texture2D(skyMap,where).r;opened*=opened;
 // Part of the hidden sky is replaced by light from the snowfields opposite.
 reflectedLight.indirectDiffuse*=opened+(1.-opened)*vec3(.46,.44,.41);
 `)
 }
 const massif=new T.Group(),tiles=[]
 for(let j=0;j<deep;j++)for(let i=0;i<across;i++){const mesh=new T.Mesh(new T.BufferGeometry(),mat);massif.add(mesh);tiles.push({mesh,make:tileOf(height,i,j),x:(i+.5)*SIDE*CELL,z:(j+.5)*SIDE*CELL,error:0})}
 massif.height=([x,z])=>4000+raw[Math.floor(z/30)*W+Math.floor(x/30)]/10
 massif.top=([x,z])=>height[Math.min(DOWN-1,Math.max(0,Math.floor(z/CELL)))*LEFT+Math.min(LEFT-1,Math.max(0,Math.floor(x/CELL)))]
 // Beyond the survey, seen from high on the mountain only.
 const beyond=farRanges([11146,18418],[W*30,H*30],massif.top,noise);massif.add(beyond);massif.beyond=on=>{beyond.visible=on}
 // Triangles as fine as the distance asks for.
 // to: where the climber will have got to before the next call.
 massif.view=([x,z],to=[x,z])=>{
  let n=0
  for(const t of tiles){
   const far=Math.max(0,Math.min(Math.hypot(t.x-x,t.z-z),Math.hypot(t.x-to[0],t.z-to[1]))-SIDE*CELL*.7),error=(lite?[2,4,8,14]:[1,2,4,8,14]).find(e=>e*(lite?620:820)>far)||(lite?30:22)
   if(error!==t.error){t.error=error;const {points,faces}=t.make(error),g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(points,3));g.setAttribute('normal',new T.BufferAttribute(new Int8Array(points.length).fill(64),3,true));g.setIndex(new T.BufferAttribute(faces,1));g.computeBoundingSphere();t.mesh.geometry.dispose();t.mesh.geometry=g}
   n+=t.mesh.geometry.index.count/3
  }
  massif.count=n
 }
 let key=''
 massif.cast=sun=>{const k=[sun.x,sun.y,sun.z].map(v=>v.toFixed(3)).join();if(k===key)return;key=k;pass.uniforms.sun.value.copy(sun).normalize();bake(lit)}
 return massif
}
