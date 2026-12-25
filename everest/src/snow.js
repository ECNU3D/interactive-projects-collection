// Wind-packed snow under a hard sun. Albedo stays near .9, so nearly all of the
// visible shape comes from normals, self-shadowed ripples and single crystals.
export function snowpack(mat,noise){
 mat.customProgramCacheKey=()=>'windpack'
 mat.onBeforeCompile=q=>{
  q.uniforms.grit={value:noise}
  q.fragmentShader=`uniform sampler2D grit;
  float drift(vec2 p){
   // Sastrugi: long tapering ridges cut on the windward side.
   float a=texture2D(grit,p*vec2(.045,.21)+texture2D(grit,p*.031).r*.13).r;
   float b=texture2D(grit,p*vec2(.16,.62)).r;
   float c=texture2D(grit,p*1.9).r;
   return a*.10+b*.033+c*.0052;
  }
  vec3 crystal(vec2 c){vec3 q=fract(vec3(c.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yxz+33.33);return fract((q.xxy+q.yzz)*q.zyx);}
  `+q.fragmentShader.replace('#include <map_fragment>',`
   float crust=texture2D(grit,probePoint.xz*.31).r;
   float fleck=texture2D(grit,probePoint.xz*2.3).r;
   vec3 grainC=texture2D(map,vMapUv).rgb;
   diffuseColor.rgb=vec3(.885,.905,.93)*(.90+.13*grainC.g)*(.955+.06*crust+.04*(fleck-.78));
  `).replace('#include <normal_fragment_maps>',`
   #include <normal_fragment_maps>
   vec2 sp=probePoint.xz;float e=.028;
   float h0=drift(sp);
   vec2 slope=vec2(drift(sp+vec2(e,0.))-h0,drift(sp+vec2(0.,e))-h0)/e;
   float nearby=1.-smoothstep(16.,46.,length(vViewPosition));
   float trodden=smoothstep(.2,1.3,abs(vMapUv.x));
   slope*=(.23+.26*trodden)*(.35+.65*nearby);
   normal=normalize(normal-mat3(viewMatrix)*vec3(slope.x,0.,slope.y));
  `).replace('#include <roughnessmap_fragment>',`
   #include <roughnessmap_fragment>
   roughnessFactor=mix(.52,.86,smoothstep(.62,.94,crust));
  `).replace('#include <opaque_fragment>',`
   vec3 V=normalize(vViewPosition),L=directionalLights[0].direction;
   vec3 sunE=directionalLights[0].color*cloudLight;
   float ndl=dot(normal,L);
   float facing=dot(-V,L);
   // Light entering the lit side leaks a short way past the terminator, bluer with depth.
   float leak=max(0.,(ndl+.34)/1.34)-max(ndl,0.);
   outgoingLight+=diffuseColor.rgb*sunE*leak*vec3(.055,.085,.12);
   outgoingLight+=reflectedLight.directDiffuse*pow(max(facing,0.),4.)*.38;
   // Individual crystal faces. Cell size follows the pixel footprint in two octaves.
   vec3 H=normalize(L+V);
   float lod=max(0.,log2(length(fwidth(sp))*150.));
   float base=floor(lod),mixer=fract(lod);
   for(int k=0;k<2;k++){
    float cells=210.*exp2(-base-float(k));
    vec2 g=sp*cells,id=floor(g);vec3 r=crystal(id);
    vec3 face=normalize(normal*1.5+mat3(viewMatrix)*(r*2.-1.));
    float hit=smoothstep(.9945,.9995,dot(face,H))*step(length(fract(g)-.5),.42);
    outgoingLight+=reflectedLight.directDiffuse*hit*(k==0?1.-mixer:mixer)*13.*exp(-length(vViewPosition)*.045);
   }
   #include <opaque_fragment>
  `)
 }
}
