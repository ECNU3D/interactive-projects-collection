import * as T from 'three'

export function finishKit(mat,noise,level){
 mat.onBeforeCompile=q=>{
 q.uniforms.icing=level
 q.uniforms.weave={value:noise}
 q.vertexShader='varying vec3 cloth; varying float upward;\n'+q.vertexShader.replace('#include <project_vertex>',`
 cloth=position;
 upward=normalize(mat3(modelMatrix)*normal).y;
 #include <project_vertex>`)
 q.fragmentShader='varying vec3 cloth; varying float upward;uniform float icing;uniform sampler2D weave;\n'+q.fragmentShader.replace('#include <color_fragment>',`
 #include <color_fragment>
 vec2 u=cloth.xz+cloth.y*vec2(.39,.76);
 float thread=texture2D(weave,u*5.).r*.55+texture2D(weave,cloth.xy*6.1-cloth.z*3.).r*.45;
 float patches=texture2D(weave,u*1.41).r;
 float grains=smoothstep(.878,.958,thread+.49*(patches-.8));
 float dust=grains*smoothstep(-.14,.92,upward)*icing;
 float metal=1.-smoothstep(-.20,-.16,cloth.y);
 float hide=smoothstep(.039,.19,vColor.r-vColor.b)*(1.-smoothstep(.08,.17,cloth.z));
 float leather=hide*(1.-metal);
 float knuckle=exp(-pow(abs(cloth.x+.044)*78.,2.))*smoothstep(.007,.031,cloth.y);
 float folds=sin((cloth.z-.41*cloth.x)*1900.+3.3*patches+2.6*thread);
 float ridge=smoothstep(.49,.97,folds)*knuckle*leather;
 float contact=1.-smoothstep(.019,.04,length(cloth.xz*vec2(1.,.86)));
 diffuseColor.rgb*=1.-.22*ridge-.38*contact*leather;
 diffuseColor.rgb+=.024*ridge*vec3(.8,.51,.28);
 float wear=smoothstep(.71,.98,thread)*smoothstep(.61,.92,patches);
 diffuseColor.rgb*=.88+.48*(thread-.66);
 diffuseColor.rgb+=vec3(.12,.085,.044)*leather*wear;
 vec2 uvGrid=u*265.;
 vec2 grid=abs(fract(uvGrid)-.5);
 float ripstop=(1.-smoothstep(.025,.084,min(grid.x,grid.y)))*(1.-leather);
 float fade=1.-smoothstep(.2,.76,length(fwidth(uvGrid)));
 diffuseColor.rgb*=1.-ripstop*.13*fade;
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.72,.86,.95),dust*.81);
 `).replace('#include <roughnessmap_fragment>',`\n #include <roughnessmap_fragment>\n roughnessFactor=mix(clamp(roughnessFactor*.88-.14*leather*wear+.07*ridge,.39,.89),.32,metal);\n `).replace('#include <opaque_fragment>',`\n float grazing=pow(1.-max(0.,dot(normal,normalize(vViewPosition))),4.);\n outgoingLight+=reflectedLight.indirectDiffuse*grazing*(.52+metal);\n #include <opaque_fragment>\n `)
 }
}

export function pennant(here,parent,material,index){
 const g=new T.PlaneGeometry(1,1,10,3)
 const mesh=new T.Mesh(g,material)
 mesh.position.copy(here)
 mesh.castShadow=true
 parent.add(mesh)
 return (clock,level)=>{
 const a=g.attributes.position
 for(let j=0;j<4;j++)for(let i=0;i<=10;i++){
 const k=i/10,phase=index-clock*(6+level*12)+k*7
 a.setXYZ(j*11+i,.48*k-.018*k*Math.sin(phase),-.25*(.5*k+(1-k)*j/3)+k*(.031*Math.cos(phase)-.08*(1-level)),(.08+.056*level)*k*Math.sin(phase+j*.3))
 }
 a.needsUpdate=true;g.computeVertexNormals()
 }
}

// Thin curtains of spindrift move across both the terrain and the near-camera gear.
export function veil(noise){
 const mat=new T.ShaderMaterial({depthTest:false,depthWrite:false,transparent:true,
 uniforms:{field:{value:noise},offset:{value:0},power:{value:0},sun:{value:1}},
 vertexShader:`varying vec2 q;void main(){q=uv;gl_Position=vec4(position.xy,0.,1.);}`,
 fragmentShader:`varying vec2 q; uniform sampler2D field;uniform float offset,power,sun;
 void main(){
 vec2 p=vec2(q.x,q.y+.21*q.x);
 float swirl=texture2D(field,vec2(p.x*.38-offset*.05,p.y*.93)).r;
 float sheet=texture2D(field,vec2(p.x*.68-offset*.093,p.y*2.3+swirl*.2)).r;
 float fleck=texture2D(field,vec2(p.x*.82-offset*.81,p.y*7.3)).r;
 float haze=.054*smoothstep(.63,.96,swirl)*smoothstep(.63,.95,sheet);
 float flake=.41*smoothstep(.952,1.,fleck)*smoothstep(.87,.99,sheet);
 gl_FragColor=vec4(vec3(.76,.86,.96)*sun,power*(haze+flake));
 #include <colorspace_fragment>
 }`})
 const mesh=new T.Mesh(new T.PlaneGeometry(2,2),mat)
 mesh.frustumCulled=false;mesh.renderOrder=100
 return mesh
}
export function halo(){
 const c=document.createElement('canvas');c.width=c.height=96
 const pen=c.getContext('2d'),g=pen.createRadialGradient(48,48,0,48,48,48)
 for(const [k,a] of [[0,1],[.07,.85],[.16,.36],[.38,.11],[1,0]])g.addColorStop(k,'rgba(255,221,138,'+a+')')
 pen.fillStyle=g;pen.fillRect(0,0,96,96)
 return new T.SpriteMaterial({map:new T.CanvasTexture(c),depthWrite:false,blending:T.AdditiveBlending})
}

// Thin dyed cloth passes some sunlight through to the shaded side.
export function translucent(mat,k=.55,extra=''){
 const before=mat.onBeforeCompile,key=mat.customProgramCacheKey()
 mat.customProgramCacheKey=()=>key+'-cloth'+k+extra.length
 mat.onBeforeCompile=(q,r)=>{
  before(q,r)
  q.fragmentShader=q.fragmentShader.replace('#include <opaque_fragment>',`
   float through=max(0.,-dot(normal,directionalLights[0].direction));
   outgoingLight+=pow(diffuseColor.rgb,vec3(1.25))*directionalLights[0].color*through*${k.toFixed(2)}*.318;
   ${extra}
   #include <opaque_fragment>`)
 }
 return mat
}
// Kernmantle sheath: two crossing strands with dark flecks.
export function braided(mat){
 mat.customProgramCacheKey=()=>'braid'
 mat.onBeforeCompile=q=>{
  q.vertexShader='varying vec2 strand;varying float cord;\n'+q.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n strand=uv;cord=step(.5,color.r-color.b);')
  q.fragmentShader='varying vec2 strand;varying float cord;\n'+q.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec2 k=vec2(strand.x*10.+strand.y*46.,strand.x*10.-strand.y*46.);
   float fade=1.-smoothstep(.25,1.1,max(fwidth(k.x),fwidth(k.y)));
   float weave=.5+.5*sin(k.x*6.2832)*sin(k.y*6.2832);
   diffuseColor.rgb*=mix(1.,.62+.52*weave,cord*fade);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.05,.05,.07),cord*fade*.75*step(.94,fract(k.x*.25)));
  `)
 }
 return mat
}
