import * as T from 'three'

// World scale texture projection keeps steep cliffs and slender ice fins in proportion.
export function mineral(mat,ice,noise,fault,lip,light,sheet=false){
 mat.customProgramCacheKey=()=>sheet?'split-ice':ice?'blue-ice':'gneiss'
 mat.onBeforeCompile=q=>{
 q.uniforms.detail={value:noise}
 if(ice){q.uniforms.fault={value:fault};q.uniforms.lip=lip;q.uniforms.iceSun=light}
 q.vertexShader='varying vec3 geo;\n'+q.vertexShader.replace('#include <project_vertex>',`
 #ifdef USE_INSTANCING
 geo=(instanceMatrix*vec4(transformed,1.)).xyz;
 #else
 geo=transformed;
 #endif
 #include <project_vertex>`)
 q.fragmentShader='varying vec3 geo;uniform sampler2D detail,fault;uniform float lip;\n'+q.fragmentShader.replace('#include <map_fragment>',`
 vec3 slope=normalize(cross(dFdx(geo),dFdy(geo)));
 ${ice?'slope=normalize(mix(slope,inverseTransformDirection(normalize(vNormal),viewMatrix)*(gl_FrontFacing?1.:-1.),'+(sheet?'.46':'.71')+'));':''}
 vec3 w=pow(abs(slope),vec3(5.));w/=dot(w,vec3(1.));
 vec3 p=geo*${ice?'.27':'.46'};
 ${ice?'':'vec3 grain=texture2D(map,p.xy).rgb*w.z+texture2D(map,p.zy).rgb*w.x+texture2D(map,p.xz).rgb*w.y;'}
 float n=texture2D(detail,geo.xz*.076+geo.y*.029).r;
 float vein=sin(geo.y*8.+geo.x*.9+n*5.+2.*sin(geo.z*.86));
 float cap=smoothstep(.52,1.17,slope.y+.94*(n-.72));
 ${ice?`
 // Interleaved firn, blue ice and dusty seams follow a common folded bedding plane.
 vec2 wallUV=vec2(geo.x+.68*geo.z,geo.y-.18*geo.x+.12*geo.z);
 float face=texture2D(detail,wallUV*.096).r;
 float broad=texture2D(detail,wallUV*vec2(.034,.063)+.045*n).r;
 float relief=texture2D(detail,wallUV*vec2(.34,.92)).r;
 float grain=texture2D(detail,wallUV*vec2(2.4,3.6)).r;
 float bed=wallUV.y+.23*sin(.78*geo.x+.42*geo.z)+.093*sin(.81*geo.z)+.48*(broad-.8)+.18*(face-.8);
 float strata=texture2D(detail,vec2(wallUV.x*.031,bed*.42)).r;
 float hair=texture2D(detail,vec2(wallUV.x*.32+.29*face,bed*.93+.074*broad)).r;
 float cloud=texture2D(detail,vec2(geo.z*.23+geo.x*.1,geo.y*.14+geo.x*.078)).r;
 strata=mix(strata,cloud,.6);
 vec2 warp=.006*vec2(face,n)+.021*vec2(broad,cloud);
 vec2 faultUV=mix(wallUV,geo.xz,smoothstep(.62,.96,abs(slope.y)))*.19+warp;
 float cleft=texture2D(fault,faultUV).r;
 float fine=texture2D(fault,wallUV*.45+warp.yx).r;
 float lines=clamp(.91*cleft+.56*fine,0.,1.);
 float mass=smoothstep(.53,.99,.54*broad+.33*face+.13*n);
 float frostline=smoothstep(.67,.93,.29*strata+.31*broad+.17*relief+.23*face);
 float white=smoothstep(.29,.85,slope.y+.67*(n-.76)+.51*(face-.78));
 white=max(white,frostline*.54);
 ${sheet?'white=max(white,smoothstep(.13,.87,vColor.r+.35*(face-.78)));':''}
 float dirt=1.-smoothstep(.48,.63,strata*.74+hair*.26);
 float packed=smoothstep(.69,.97,.48*face+.29*broad+.23*strata);
 vec3 layers=mix(vec3(.076,.293,.359),vec3(.72,.85,.89),mass);
 layers=mix(layers,vec3(.24,.27,.27),.55*dirt);
 layers*=.99+.148*(hair-.74)+.128*(relief-.76);
 vec3 firn=mix(vec3(.82,.89,.92),vec3(1.08,1.06,1.02),smoothstep(.58,.97,n));
 diffuseColor.rgb=mix(layers,firn,white)*(.98+.22*(grain-.75));
 float split=lines*(1.-.84*white);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.034,.129,.183),split*.78);
 float edge=max(0.,texture2D(fault,faultUV+vec2(.0026,-.0014)).r-cleft);
 diffuseColor.rgb+=vec3(.41,.54,.6)*edge*(1.-white);
 ${sheet?'diffuseColor.rgb*=mix(vec3(.115,.27,.37),vec3(1.),vColor.g);':''}
 float depth=clamp((lip-geo.y)*.17,0.,1.);
 diffuseColor.rgb*=mix(vec3(1.),vec3(.016,.082,.16),depth);
 `:`
 diffuseColor.rgb=diffuseColor.rgb*grain*(.91+.22*vein+.36*(n-.66));
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.72,.8,.89)*grain*1.85,cap*.88);
 `}
 `)
 if(sheet)q.fragmentShader=q.fragmentShader.replace('#include <color_fragment>','')
 if(!ice)return
 // Vertex transport traced on the actual instances, including occlusion
 // at the far side of the ice. Interpolate energy, not encoded values.
 q.vertexShader=`uniform highp sampler2D iceAtlas;varying vec4 icePath;
 #ifdef USE_INSTANCING
 attribute float iceBase;
 #endif
 `+q.vertexShader.replace('#include <project_vertex>',`
 int address=gl_VertexID;
 #ifdef USE_INSTANCING
 address+=int(iceBase);
 #endif
 vec4 fluxIce=texelFetch(iceAtlas,ivec2(address%1024,address/1024),0);
 icePath=fluxIce*fluxIce;
 #include <project_vertex>`)
 q.fragmentShader='uniform highp sampler2DArray valley;uniform vec4 iceSun;uniform float scatterGain;varying vec4 icePath;\n'+q.fragmentShader.replace('#include <normal_fragment_maps>',`
 vec2 xy=texture2D(normalMap,p.xy*1.6).rg*2.-1.;
 vec2 zy=texture2D(normalMap,p.zy*1.6).rg*2.-1.;
 vec2 xz=texture2D(normalMap,p.xz*1.6).rg*2.-1.;
 vec3 micro=w.z*vec3(xy,0.)+w.x*vec3(0.,zy.yx)+w.y*vec3(xz.x,0.,xz.y);
 // Derivative bump darkens narrow fissures on the far edge, highlights the near edge.
 vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition);
 vec3 sx=cross(py,normal),sy=cross(normal,px);
 float det=dot(px,sx);
 float offset=-split*.0026+strata*.0031+relief*.0016;
 vec3 lipN=sign(det)*(sx*dFdx(offset)+sy*dFdy(offset))/max(abs(det),1.e-7);
 normal=normalize(normal+mat3(viewMatrix)*micro*(.09+.11*white)-lipN*min(1.,.55/max(.001,length(lipN))));
 `).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n roughnessFactor=clamp(.34-.09*packed+.52*white+.22*lines+.15*dirt,.18,.94);')
 .replace('#include <opaque_fragment>',`
 vec3 L=normalize(mat3(viewMatrix)*iceSun.xyz);
 vec3 V=normalize(vViewPosition);
 float forwardScatter=pow(max(0.,dot(-V,L)),3.);
 float rim=pow(1.-clamp(dot(normal,V),0.,1.),2.);
 float wrap=smoothstep(-.36,.94,dot(-normal,L)+.21);
 // Local reflection probes blend along the actual section. Blur by roughness.
 vec3 rayW=inverseTransformDirection(reflect(-V,normal),viewMatrix);
 float pIndex=clamp(-geo.z/6.5,0.,15.);
 vec2 lookup=vec2(atan(rayW.z,rayW.x)*.15915494,asin(clamp(rayW.y,-1.,1.))*.31830989)+.5;
 float blur=roughnessFactor*roughnessFactor*4.3;
 vec4 env=mix(textureLod(valley,vec3(lookup,floor(pIndex)),blur),textureLod(valley,vec3(lookup,ceil(pIndex)),blur),fract(pIndex));
 vec3 reflection=env.rgb*energy.x+env.a*vec3(.82,.78,.68)*energy.y*cloudLight;
 float fresnel=.019+.981*pow(1.-clamp(dot(normal,V),0.,1.),5.);
 float gloss=(1.-white*.94)*(1.-depth)*(1.-roughnessFactor*.77);
 outgoingLight=mix(outgoingLight,reflection,gloss*fresnel);
 // Recover spectral attenuation from the straight-path coefficient. The
 // wider, diffuse term comes from 12 paths over the inward hemisphere.
 vec3 transmitted=pow(vec3(max(icePath.a,1.e-4)),vec3(2.72,1.12,.73));
 vec3 soft=max(icePath.rgb,vec3(0.))*vec3(.74,1.26,1.43);
 float frost=(1.-.84*white)*(1.-.76*lines)*(1.-depth);
 float bubbles=smoothstep(.46,.97,relief*.53+hair*.31+.16*grain);
 float scatter=scatterGain*frost*(.74+.51*bubbles)*(1.-.38*dirt);
 vec3 diffuse=soft*(.41*energy.x+.92*iceSun.w*cloudLight);
 vec3 beam=transmitted*iceSun.w*cloudLight*(.11+.41*forwardScatter+.22*rim)*(.3+.7*wrap);
 outgoingLight+=scatter*(diffuse+beam);
 if(!(dot(outgoingLight,vec3(1.))<1.e4))outgoingLight=diffuseColor.rgb*.4;
 #include <opaque_fragment>`)
 }
}
export function squall(random){
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(Array.from({length:30000},()=>random()*20-10),3))
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{eye:{value:new T.Vector3()},time:{value:0},strength:{value:0},drift:{value:0},scale:{value:1},light:{value:1}},
 vertexShader:`uniform vec3 eye;uniform float time,strength,drift,scale;
 varying float alpha,blur;varying vec2 wind;
 void main(){
 float k=fract(position.z*17.31);
 vec3 p=position+vec3(drift*(.75+.48*k)+sin(time*1.7+position.z)*.33,-time*(1.+k),sin(time*.71+position.y));
 p=mod(p-eye+10.,20.)-10.;
 vec4 v=modelViewMatrix*vec4(p,1.);
 gl_Position=projectionMatrix*v;
 float depth=max(.1,-v.z);
 blur=1.-smoothstep(.3,2.3,depth);
 vec3 vel=mat3(viewMatrix)*vec3((.88+strength*8.)*(.75+.48*k)+.56*cos(time*1.7+position.z),-1.-k,.71*cos(time*.71+position.y));
 vec2 streak=vel.xy+v.xy*vel.z/depth;
 wind=normalize(streak+vec2(.0001,0.));
 alpha=smoothstep(.19,.68,depth)*(1.-smoothstep(7.,10.,length(p)))*(.22+.52*k)*(.5+strength*.52)*(1.-blur*.68);
 gl_PointSize=clamp((.006+.019*k*k+.0055*length(streak)+.037*blur)*scale/depth,1.,78.);
 }`,
 fragmentShader:`uniform float strength,light;varying float alpha,blur;varying vec2 wind;
 void main(){vec2 p=(gl_PointCoord-.5)*vec2(2.,-2.);
 vec2 q=vec2(dot(p,wind),dot(p,vec2(wind.y,-wind.x))*(1.6+strength*3.6)/(1.+2.*blur));
 float a=1.-smoothstep(.04,1.,length(q));
 gl_FragColor=vec4(vec3(.85,.94,1.)*light,a*alpha);
 #include <colorspace_fragment>
 }`})
 const points=new T.Points(g,m)
 points.frustumCulled=false
 return points
}
export function weather(s,t,gust){
 if(gust||!s.solo&&s.dir<0&&s.lamps[s.i]===undefined&&(s.i===5||s.hour===4))return 1
 const wave=.5+.5*Math.sin(s.time*.32+s.weather),storm=s.air?.wind??0
 // The good day chosen for the summit is a still one.
 const calm=s.i===(s.side==='N'?8:7)?.3:1
 return Math.min(1,calm*({wind:.42,wall:.22,glacier:.12,night:.15,bridge:.08,ridge:.2,cornice:.24}[t]||.025)*(.5+wave)+storm*(.62+.38*wave))
}
