import * as T from '../lib/three.module.js'
import {rng} from './art.js'

// Sky coordinates are slopes measured from the vanishing point. The painted
// panorama is sampled by both the dome and the waves, with no second camera.
const palettes=[
 {sky:['#ffb88e','#ff9b82','#cf7193','#69659e','#264674'],sun:[-.115,.103,.041],glow:'#ffc34b',disc:'#fffde1',
  cloud:['#795989','#d57691','#ffad82','#ffdda0'],hill:['#d87a7d','#ad6075','#644c76','#484369'],
  mist:0xe3938a,water:0x315578,tint:0xffe4e4,shine:0xffc778},
 {sky:['#9cc7da','#609eda','#3b5eaa','#192b67','#06163f'],sun:[.121,.112,.042],glow:'#c1fffb',disc:'#ffffe8',
  cloud:['#20355e','#435e9a','#778dc2','#b1daf6'],hill:['#6378ab','#455995','#293d76','#232f5d'],
  mist:0x677fbb,water:0x0d345a,tint:0x708bdc,shine:0xbcefff},
 {sky:['#ffefbf','#fddbb2','#a4daeb','#55a8dc','#3874b9'],sun:[-.081,.109,.033],glow:'#ffe796',disc:'#ffffea',
  cloud:['#949bc1','#d9c9cb','#ffe8c6','#fffdf0'],hill:['#daa8a1','#a29eb3','#5e8eaa','#427788'],
  mist:0xe5c9b3,water:0x177c92,tint:0xfdfce9,shine:0xfffdd1}
]
const tau=Math.PI*2
function panorama(theme){
 const {sky,sun,disc,glow,cloud,hill}=palettes[theme],night=theme===1
 const rand=rng(9431+theme*7)
 const canvas=document.createElement('canvas'),w=3072,h=512
 // Keep the angular coordinates fixed even when using a smaller texture.
 const compact=Math.max(innerWidth,innerHeight)<1000||matchMedia('(pointer: coarse)').matches
 canvas.width=compact?2048:w;canvas.height=h
 const c=canvas.getContext('2d'),sx=sun[0]*1024,sy=sun[1]*1024,R=sun[2]*1024
 c.translate(canvas.width/2,h-16);c.scale(canvas.width/w,-1)
 const gradient=c.createLinearGradient(0,0,0,h)
 sky.forEach((col,i)=>gradient.addColorStop([0,.11,.24,.55,1][i],col))
 c.fillStyle=gradient;c.fillRect(-w/2,-16,w,h)
 function dab(x,y,rx,ry,fill,alpha=1,a=0){
  c.globalAlpha=alpha;c.fillStyle=fill
  c.beginPath();c.ellipse(x,y,rx,ry,a,0,tau);c.fill()
 }
 function bloom(x,y,r,col,alpha){
  const grad=c.createRadialGradient(x,y,0,x,y,r)
  grad.addColorStop(0,col);grad.addColorStop(.28,col+'88');grad.addColorStop(1,col+'00')
  dab(x,y,r,r,grad,alpha)
 }
 if(night){
  for(let i=0;i<1250;i++){
   const x=rand()*w-w/2,y=rand()*h,r=rand()**3*1.15+.3
   dab(x,y,r,r,'#faffea',rand()*.7+.28)
   if(i%13===0&&r>1){bloom(x,y,6,'#a1e5ff',.8);dab(x,y,.55,4,'#fff');dab(x,y,3,.55,'#fff')}
  }
 }
 // Underpainting at low elevation. Keep space for the disc on the inner bank.
 for(let i=0;i<93;i++){
  const x=rand()*w-w/2,y=rand()*246,dir=x>0?1:-1
  for(let j=0;j<8;j++)dab(x+rand()*184-92,y+rand()*8,rand()*110+4,rand()*2+.36,cloud[2],rand()*.16,dir*.025)
 }
 bloom(sx,sy,night?136:356,glow,night?.37:.79)
 bloom(sx,sy,R*2.5,glow,.76)
 dab(sx,sy,R,R,disc)
 if(night)for(let i=0;i<32;i++){
  const angle=rand()*tau,q=rand()*R*.82,r=rand()*5+.8
  dab(sx+Math.cos(angle)*q,sy+Math.sin(angle)*q,r,r*1.18,'#86cae0',rand()*.18)
 }
 // Sun-washed cloud piles. Layering short strokes over the larger lobes
 // gives the lower edge a different character from the sunlit rim.
 function bank(x,y,span,height){
  const side=x>sx?1:-1
  for(let i=0;i<39;i++){
   const f=i/39-.5,dx=f*span*2*side
   const top=height*(.26+.44*rand()+.35*Math.sin(5.8*f+1.3))*Math.cos(f*2.94)
   const r=Math.max(1,top*(.36+.39*rand())),ax=x+dx,ay=y+top-r*.74
   const puffs=[]
   for(let j=0;j<46;j++){
    const a=rand()*tau,size=r*(.057+rand()**2*.24)
    puffs.push([ax+Math.cos(a)*r*1.25,ay+Math.sin(a)*r*.69,size*1.4,size])
   }
   for(let k=3;k>=0;k--){
    const p=k/3,tx=-side*p*r*.145,ty=p*r*.124
    dab(ax+tx,ay+ty,r*1.44,r*.77,cloud[k],k===0?.56:.8)
    for(const [px,py,rx,ry] of puffs)dab(px+tx,py+ty,rx,ry,cloud[k],k===0?.57:.69)
   }
   for(let j=0;j<10;j++)dab(ax+rand()*r*3-r*1.5,ay-r*.42+rand()*r*.7,r*rand()*.83,rand()*3+.4,cloud[1],.28)
  }
  for(let j=0;j<150;j++){
   const f=rand()-.5,ax=x+f*span*2
   dab(ax,y+(rand()-.5)*height*.17,span*rand()*.23,rand()*2+.33,cloud[rand()>.55?2:0],rand()*.25+.05)
  }
 }
 bank(-908,110,432,128);bank(942,96,445,161)
 bank(463,139,289,149);bank(-514,124,259,89)
 bank(-377,73,186,76);bank(296,65,151,37)
 bank(-97,311,512,114)
 for(let i=0;i<110;i++){
  const x=(rand()-.5)*1250,y=22+rand()*88
  if(Math.abs(x-sx)<84&&y>sy-.35*R)continue
  const r=rand()*63+9
  for(let j=0;j<8;j++)dab(x+(rand()-.5)*r,y+rand()*3,r*(.15+.65*rand()),rand()*1.5+.1,i%3?cloud[3]:cloud[1],rand()*.4)
 }
 bloom(sx,sy,R*4.6,glow,night?.07:.22)
 // Four paper-cut ridges. Random midpoint displacement is attenuated around
 // the centre to maintain a recognisable valley all the way to the horizon.
 for(let k=0;k<4;k++){
  const line=new Float32Array(w+1)
  function divide(a,b,disp){
   const m=(a+b)>>1
   if(m===a)return
   line[m]=(line[a]+line[b])*.5+(rand()-.5)*disp
   divide(a,m,disp*.6);divide(m,b,disp*.6)
  }
  for(let x=0;x<w;x+=256){
   line[x+256]=rand()*48+28
   divide(x,x+256,73)
  }
  const g=c.createLinearGradient(0,0,0,137)
  g.addColorStop(0,k===0?sky[0]:hill[k-1]);g.addColorStop(.97,hill[k]);g.addColorStop(1,hill[k])
  c.globalAlpha=1;c.fillStyle=g;c.beginPath();c.moveTo(-w/2,-16)
  for(let i=0;i<w;i++){
   const x=i-w/2,f=1-Math.exp(-((x-sx)**2)/(100000+k*80000))
   const y=Math.max(1,line[i]*(.29+.98*f)*(1.25-k*.22)+12-6*k)
   line[i]=y;c.lineTo(x,y)
  }
  c.lineTo(w/2,-16);c.closePath();c.fill()
  if(k===3){
   for(let i=3;i<w-4;i++){
    const r=rand()*Math.min(2.6,line[i]*.1)
    dab(i-w/2,line[i],r*.59+.12,r+.23,hill[k],.86)
   }
  }
 }
 for(let i=0;i<470;i++){
  const x=rand()*w-w/2,y=rand()**3*9-3
  if(i%32===0)bloom(x,y,9,glow,.68)
  dab(x,y,rand()*1.65+.35,.74,'#ffe095',rand()*.83+.15)
 }
 const tex=new T.CanvasTexture(canvas)
 tex.generateMipmaps=false;tex.minFilter=T.LinearFilter
 return tex
}
const vertex=/* glsl */`
 varying vec3 wp;
 void main(){
  wp=(modelMatrix*vec4(position,1.)).xyz;
  gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
 }`
const ocean=/* glsl */`
 varying vec3 wp;
 uniform sampler2D picture,brush;
 uniform float time,travel;
 uniform vec3 mist,water,shine;
 uniform float night;
 uniform vec2 light;
 vec3 sky(vec2 slope){
  return texture2D(picture,vec2(.5+slope.x/3.,.03125+slope.y*2.)).rgb;
 }
 vec2 noise(vec2 p){return texture2D(brush,p/128.,-1.65).rg;}
 void main(){
  vec3 ray=wp-cameraPosition;
  vec2 slope=ray.xy/-ray.z;
  float grain=noise(gl_FragCoord.xy).x-.5;
  #ifdef SKY
   vec2 warp=noise(slope*87.)-.5;
   warp=warp*.008+(noise(slope*248.+warp)-.5)*.004+(noise(slope*734.)-.5)*.003;
   vec3 col=sky(slope+warp*smoothstep(.043,.085,distance(slope,light)));
   float haze=1.-smoothstep(.002,.023,slope.y);
   col=mix(col,mist,.34*haze);
   if(night>.5){
    vec2 cell=slope*48.;
    vec2 star=noise(floor(cell)+.5);
    float blink=.66+.34*sin(star.g*8.+time*1.9);
    float point=length(fract(cell)-.5+vec2(star.g-.5,fract(star.g*19.)-.5)*.59);
    col+=step(.884,star.r)*(1.-smoothstep(.024,.121,point))*smoothstep(.078,.146,slope.y)*blink;
   }
  #else
   vec2 p=wp.xz-vec2(0.,travel);
   vec2 q=p*vec2(.28,1.76);
   vec2 wave=noise(q+vec2(time*.12,time*.33));
   vec2 chop=noise(q*vec2(2.68,4.71)+wave*.66-vec2(0.,time*.74));
   vec2 dash=noise(q*vec2(6.23,12.23)+chop+vec2(time*.36,time));
   float broad=wave.x*.63+chop.x*.37-.5;
   float narrow=chop.y*.66+dash.y*.34-.5;
   vec2 jitter=vec2(broad*.24+narrow*.15,narrow*.23+broad*.16);
   jitter+=.12*(noise(vec2(p.x,wp.z*.242-time*.5))-.5);
   vec2 reflectAt=vec2(slope.x,-slope.y)+jitter;
   vec3 mirror=sky(reflectAt);
   float fresnel=clamp(1.-abs(slope.y)*1.73,0.,1.);
   vec3 col=mix(water,mirror,.16+.69*fresnel*fresnel);
   float band=abs(slope.x-light.x);
   float glow=exp(-band*band*30.);
   float path=1.-smoothstep(.012,.086,abs(light.x-reflectAt.x));
   float glint=wave.y*.28+chop.y*.54+dash.x*.18;
   float foam=smoothstep(.726,.88,glint);
   col+=shine*(.047*glow+.166*path*smoothstep(.47,.64,glint)+.47*foam*glow);
   col+=.47*foam+.112*broad+.098*narrow;
   float glitter=smoothstep(.759,.882,dash.g*.55+chop.r*.25+chop.g*.20);
   col+=.37*glitter*vec3(.83,.94,1.);
   col=mix(col,mist,.64*smoothstep(88.,291.,-wp.z));
  #endif
  gl_FragColor=vec4(col+grain*.026,1.);
 }`
function mounted(stage,geometry,material){
 const mesh=new T.Mesh(geometry,material)
 stage.add(mesh)
 return mesh
}
export function createRegattaSea(scene){
 const textures=[],stage=new T.Group(),seed=rng(71927)
 scene.add(stage)
 const grains=new Uint8Array(128*128*4)
 for(let i=0;i<grains.length;i++)grains[i]=seed()*256
 const brush=new T.DataTexture(grains,128,128)
 brush.wrapS=brush.wrapT=T.RepeatWrapping
 brush.magFilter=T.LinearFilter
 brush.generateMipmaps=true;brush.minFilter=T.LinearMipmapLinearFilter
 brush.needsUpdate=true
 const leaves=leafTexture()
 const u={night:{value:0},leaves:{value:leaves},picture:{value:null},brush:{value:brush},time:{value:0},travel:{value:0},light:{value:new T.Vector2()}}
 for(const k of ['water','mist','tint','shine'])u[k]={value:new T.Color()}
 const backdrop=mounted(stage,new T.PlaneGeometry(1700,720),
  new T.ShaderMaterial({defines:{SKY:1},uniforms:u,vertexShader:vertex,fragmentShader:ocean,depthWrite:false}))
 backdrop.position.set(0,0,-305);backdrop.renderOrder=-30
 const sea=mounted(stage,new T.PlaneGeometry(1700,410),
  new T.ShaderMaterial({uniforms:u,vertexShader:vertex,fragmentShader:ocean,depthWrite:false}))
 sea.rotation.x=-Math.PI/2;sea.position.z=-183;sea.renderOrder=-29
 const birds=gulls(stage,u)
 const model=builder(u),trackPiece=model(track()),train=model(tram())
 const rails=[]
 for(let i=0;i<6;i++){
  const strip=i?trackPiece.clone():trackPiece
  stage.add(strip);rails.push(strip)
 }
 stage.add(train)
 const isles=[2,0,3,1].map((n,i)=>{
  const chunk=model(isle(32572+i*25187,n))
  stage.add(chunk)
  return chunk
 })
 let last=-1
 return {
  update({time,distance,theme=0}){
   if(last!==theme){
    const p=palettes[theme]
    textures[theme]??=panorama(theme)
    u.picture.value=textures[theme]
    for(const k of ['water','mist','tint','shine'])u[k].value.setHex(p[k],T.LinearSRGBColorSpace)
    u.light.value.set(p.sun[0],p.sun[1])
    u.night.value=Number(theme===1)
    last=theme
   }
   u.time.value=time;u.travel.value=distance
   for(let i=0;i<rails.length;i++){
    const piece=rails[i]
    piece.position.z=distance%36-i*36
    piece.visible=piece.position.z>-168
   }
   for(let i=0;i<isles.length;i++){
    const coast=isles[i]
    coast.position.z=(distance+408-i*63)%252-197
    coast.visible=coast.position.z>-164
   }
   const glide=(time*6.3+121)%218-104
   birds.position.set(glide,14.36,-74+glide*.145)
   birds.scale.setScalar(Math.min(1,(104-Math.abs(glide-5))*.09))
   birds.visible=birds.scale.x>0
   train.position.z=(distance+time*10+221)%328-247
   train.visible=train.position.z>-150
  },
  dispose(){
   scene.remove(stage)
   const materials=new Set(),geometry=new Set()
   stage.traverse(o=>{if(o.geometry)geometry.add(o.geometry);if(o.material)materials.add(o.material)})
   materials.forEach(m=>m.dispose());geometry.forEach(g=>g.dispose())
   textures.forEach(t=>t.dispose());brush.dispose();leaves.dispose()
  }
 }
}

// Geometry is batched into strips of coast. Colours are authored in the same
// sRGB palette as the sky, with a fourth channel for luminous surfaces.
function brushes(){
 const positions=[],colours=[],indices=[],masks=[],halos=[]
 function face(col,shade,a,b,c,d){
  const i=positions.length/3,glow=Number(col>0xffffff)
  const r=((col>>16)&255)*shade,g=((col>>8)&255)*shade,bv=(col&255)*shade
  for(const p of d?[a,b,c,d]:[a,b,c]){
   positions.push(...p);colours.push(Math.min(255,r),Math.min(255,g),Math.min(255,bv),glow*255)
  }
  masks.push(0,0,0,0,0,0)
  if(d)masks.push(0,0)
  indices.push(i,i+1,i+2)
  if(d)indices.push(i,i+2,i+3)
 }
 function tuft(col,shade,x,y,z,w,h){
  const dx=.407*w,dz=.29*w
  face(col,shade,[x-dx,y-h/2,z-dz],[x+dx,y-h/2,z+dz],[x+dx,y+h/2,z+dz],[x-dx,y+h/2,z-dz])
  masks.splice(-8,8,1,1,255,1,255,255,1,255)
 }
 function box(col,x,y,z,w,h,d){
  const l=x-w/2,r=x+w/2,t=y+h/2,b=y-h/2,f=z+d/2,k=z-d/2
  face(col,1,[l,b,f],[r,b,f],[r,t,f],[l,t,f])
  face(col,.8,[l,b,k],[r,b,k],[r,t,k],[l,t,k])
  face(col,.84,[l,b,k],[l,b,f],[l,t,f],[l,t,k])
  face(col,.93,[r,b,k],[r,b,f],[r,t,f],[r,t,k])
  face(col,1.15,[l,t,k],[l,t,f],[r,t,f],[r,t,k])
  face(col,.59,[l,b,k],[l,b,f],[r,b,f],[r,b,k])
 }
 function cone(col,x,y,z,r,b,h,n=8,dx=0,dz=0){
  let p,q
  for(let j=0;j<=n;j++){
   const a=j/n*tau,u=Math.cos(a),v=Math.sin(a)
   const top=[x+dx+u*b,y+h,z+dz+v*b],base=[x+u*r,y,z+v*r]
   if(j)face(col,.93-.17*v+.09*u,p,base,top,b?q:null)
   p=base;q=top
  }
 }
 function shine(x,y,z,r){halos.push([x,y,z,r])}
 function geometry(){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  g.setAttribute('ink',new T.Uint8BufferAttribute(colours,4,true))
  g.setAttribute('leafUV',new T.Uint8BufferAttribute(masks,2,true))
  g.setIndex(indices)
  return g
 }
 return {face,box,cone,tuft,shine,geometry,halos}
}
const coastVertex=/* glsl */`
 attribute vec4 ink;
 attribute vec2 leafUV;
 varying vec3 wp;
 varying vec3 colour;
 varying vec2 uvLeaf;
 uniform vec3 mist,tint;
 uniform float time;
 void main(){
  wp=(modelMatrix*vec4(position,1.)).xyz;
  wp.y*=1.-smoothstep(102.,149.,-wp.z);
  uvLeaf=leafUV;
  vec3 paint=ink.rgb*mix(tint,vec3(1.),ink.w);
  float fog=smoothstep(11.,176.,-wp.z);
  colour=mix(paint,mist,sqrt(fog)*.87);
  #ifdef MIRROR
    wp.x+=min(.145,-wp.y*.057)*sin(20.*wp.y+wp.z*7.+time*3.);
  #endif
  gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
 }`
const coastFragment=/* glsl */`
 varying vec3 wp,colour;
 varying vec2 uvLeaf;
 uniform sampler2D leaves;
 uniform vec3 mist,water;
 uniform sampler2D brush;
 uniform float time,travel;
 void main(){
  #ifdef MIRROR
   vec2 p=mix(cameraPosition.xz,wp.xz,cameraPosition.y/(cameraPosition.y-wp.y))-vec2(0.,travel);
   float strip=texture2D(brush,p*vec2(.0037,.068)+vec2(0.,time*.012)).g;
   float chop=texture2D(brush,p*vec2(.009,.154)+vec2(0.,-time*.006)).r;
   float f=mix(strip,chop,.39);
   if(f>mix(.89,.51,smoothstep(0.,3.6,-wp.y)))discard;
   vec3 sea=mix(water,mist,.18+smoothstep(12.,97.,-wp.z)*.46);
   vec3 col=mix(sea,colour,.76-f*.42)+.037*(chop-.5);
  #else
   vec3 col=colour;
  #endif
  if(uvLeaf.x>0.){
   vec4 dab=texture2D(leaves,uvLeaf);
   if(dab.a<.45)discard;
   float tone=dab.r-.52;
   col+=tone*vec3(.31,.26,.20)*(1.-smoothstep(9.,105.,-wp.z));
  }
  float grain=texture2D(brush,gl_FragCoord.xy/128.).g-.5;
  gl_FragColor=vec4(col+grain*.033,1.);
 }`
function glowGeometry(halos){
 const g=new T.BufferGeometry(),positions=[],offsets=[],triangles=[]
 for(const [x,y,z,r] of halos){
  const i=positions.length/3
  for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
   positions.push(x,y,z)
   offsets.push(a,b,r)
  }
  triangles.push(i,i+1,i+2,i,i+2,i+3)
 }
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 g.setAttribute('offset',new T.Float32BufferAttribute(offsets,3))
 g.setIndex(triangles)
 return g
}
function builder(uniforms){
 const solids=new T.ShaderMaterial({uniforms,vertexShader:coastVertex,fragmentShader:coastFragment,side:T.DoubleSide})
 const reflections=new T.ShaderMaterial({uniforms,defines:{MIRROR:1},vertexShader:coastVertex,fragmentShader:coastFragment,side:T.DoubleSide})
 const glow=new T.ShaderMaterial({
  transparent:true,blending:T.AdditiveBlending,depthWrite:false,
  vertexShader:`
   attribute vec3 offset;
   varying vec2 uvGlow;
   varying float fade;
   void main(){
    uvGlow=offset.xy;
    vec4 pos=modelViewMatrix*vec4(position,1.);
    fade=1.-smoothstep(48.,157.,-pos.z);
    pos.xy+=offset.xy*offset.z;
    pos.z+=.4;
    gl_Position=projectionMatrix*pos;
   }`,
  fragmentShader:`
   varying vec2 uvGlow;
   varying float fade;
   void main(){
    float r=dot(uvGlow,uvGlow);
    float a=exp(-r*6.1)*.33+exp(-r*55.)*.46;
    gl_FragColor=vec4(1.,.52,.19,fade*a);
   }`
 })
 return b=>{
  const g=b.geometry(),group=new T.Group()
  mounted(group,g,solids)
  const reflection=mounted(group,g,reflections)
  reflection.scale.y=-1
  if(b.halos.length)mounted(group,glowGeometry(b.halos),glow)
  return group
 }
}
const bark=0x43303a,soot=0x302b44,indigo=0x485371,stone=0x696476,light=0x1ffda7e,ember=0x1ff9153,red=0xa33933
function track(){
 const b=brushes(),{box,face,cone,shine}=b,x=-13,L=36
 box(0x634c53,x,.51,0,3.91,.53,L)
 for(const sign of [-1,1]){
  const offset=x+sign*1.947
  box(0x302b40,offset,.32,0,.17,.17,L)
  box(0x927565,offset,.767,0,.18,.08,L)
  box(soot,x+sign*.77,.858,0,.106,.21,L)
  box(stone,x+sign*.77,.98,0,.14,.04,L)
 }
 for(let j=-16;j<18;j+=4){
  for(const i of [-1,1])box(0x564b58,x+i*1.34,.238,j,.43,.49,.6)
  box(0x393445,x,.15,j,3.66,.16,.6)
 }
 for(let j=-17.5;j<18;j+=1)box(bark,x,.82,j,3.25,.13,.22)
 // Catenary and its insulators.
 const pole=x-2.02
 cone(0x373040,pole,.02,0,.166,.112,7,7)
 cone(stone,pole,.01,0,.29,.22,1,7)
 box(bark,pole+1.73,6.53,0,4.54,.16,.16)
 box(soot,pole,6.54,0,.37,.41,.34)
 face(bark,1,[pole,5.41,0],[pole,5.62,0],[pole+1.86,6.52,0],[pole+1.61,6.52,0])
 for(const dx of [-.31,1.13,2.12,3.46]){
  cone(stone,pole+dx,6.5,0,.077,.077,.34,5)
  box(0x303346,pole+dx,6.78,0,.26,.12,.23)
  let y=6.88
  for(let j=0;j<6;j++){
   const h=6.88-.58*Math.sin((j+1)*Math.PI/6)
   for(const s of [1,-1])face(soot,1,[pole+dx,y,6*j*s],[pole+dx,h,(6*j+6)*s],[pole+dx,h-.048,(6*j+6)*s],[pole+dx,y-.048,6*j*s])
   y=h
  }
 }
 box(soot,x,5.84,0,.059,.047,L)
 // Stone tōrō mark the outside of the water corridor.
 for(const s of [-1,1]){
  const p=s*8.9,z=1
  box(stone,p,.18,z,1.29,.39,1.29)
  box(0x8a7a75,p,.398,z,1.06,.14,1.06)
  cone(indigo,p,.45,z,.42,.261,.29)
  cone(stone,p,.71,z,.275,.2,1.1)
  cone(stone,p,1.73,z,.25,.61,.246)
  box(0x4b4050,p,2,z,1.12,.14,1.12)
  box(light,p,2.42,z,.754,.79,.754)
  for(const i of [-1,1])for(const j of [-1,1])box(bark,p+i*.39,2.42,z+j*.39,.105,.82,.105)
  box(bark,p,2.81,z,.95,.09,.93)
  box(indigo,p,2.93,z,1.42,.12,1.42)
  cone(stone,p,2.99,z,.84,.251,.421,8)
  cone(0xae814f,p,3.42,z,.2,.18,.15)
  cone(0x725867,p,3.54,z,.17,0,.33)
  shine(p,2.46,z,2.5)
 }
 return b
}
function tram(){
 const b=brushes(),{box,face,cone,shine}=b,x=-13
 for(let car=0;car<3;car++){
  const z=-6.1-car*12.56,L=12.2
  box(soot,x,1.55,z,2.34,.8,L-.25)
  for(const i of [-1,1])box(0x282134,x,1.31,z+i*4.1,2.75,.5,2.8)
  box(0x97242b,x,2.26,z,3,1.23,L)
  box(0xd44836,x,2.64,z,3.03,.39,L+.015)
  box(0xd8a875,x,3.55,z,3.01,1.44,L)
  box(0xf0d597,x,2.87,z,3.07,.118,L+.012)
  box(soot,x,4.29,z,3.27,.21,L+.21)
  box(indigo,x,4.493,z,2.78,.247,L+.07)
  box(0x776676,x,4.655,z,2.11,.133,L)
  for(const i of [-1,1])box(soot,x,4.76,z+i*3,1.24,.21,1.56)
  for(let j=-5;j<=5;j++){
   const p=z+j*1.067,door=Math.abs(j)===4
   if(door)box(0x902e33,x+1.51,2.892,p,.04,2.56,.956)
   box(bark,x+1.532,3.53,p,.058,1.143,.988)
   box(j%3?light:ember,x+1.571,3.53,p,.012,1.011,.863)
   box(0x68434c,x+1.589,3.81,p,.019,.065,.886)
   if(j%3===1||j%2===-1){
    cone(soot,x+1.632,3.14,p+.13,.134,.088,.263,6)
    box(soot,x+1.62,3.16,p+.129,.05,.27,.41)
   }
  }
  if(!car){
   box(soot,x,3.545,.022,2.8,1.197,.092)
   for(const i of [-1,0,1]){
    box(i===1?ember:light,x+i*.89,3.51,.084,.77,1.046,.044)
    box(bark,x+i*.89,3.8,.115,.79,.069,.035)
   }
   box(bark,x,3.08,.11,1.017,.105,.076)
   for(const i of [-1,1]){
    box(0xec9451,x+i*1.1,2.29,.065,.411,.39,.121)
    box(0x1fffeca,x+i*1.1,2.29,.142,.298,.301,.055)
    shine(x+i*1.1,2.29,.173,2.64)
   }
   box(soot,x,2.33,.074,1.4,.51,.1)
   box(0x1fff4ba,x,2.33,.14,1.27,.41,.085)
   box(soot,x,1.65,.132,2.96,.231,.41)
  }
  const a=x+.64
  for(const s of [-1,1]){
   face(soot,1,[a,4.71,z],[a,4.71,z+s*.16],[a,5.32,z+s*.94],[a,5.32,z+s*.77])
   face(soot,1,[a,5.32,z+s*.94],[a,5.32,z+s*.77],[a,5.87,z],[a,5.87,z+s*.16])
  }
  box(soot,x,5.79,z,2.32,.06,.41)
 }
 return b
}


// Low islands with a stilted pavilion. The four roof faces share the
// raised corners and an extra strip of warm paint along the upturned eave.
function pavilion(b,x,z,tiers,r){
 const {face,box,cone,shine}=b
 function roof(y,w,top){
  const ridge=.85*w
  for(const [a,d] of [[1,0],[-1,0],[0,1],[0,-1]]){
   if(a===1||d===-1)continue
   const pt=(f,v)=>{
    const m=w*(1-v*.73),s=m*f
    const h=y+Math.pow(f,4)*(.48-v*.4)+v*(.96+v*(top?.86:.39))
    return [x+a*m+d*s,h,z+d*m+a*s]
   }
   for(let j=-5;j<5;j++){
    const l=j/5,q=(j+1)/5,A=pt(l,0),B=pt(q,0),C=pt(l,.42),D=pt(q,.42)
    face(0x35455b,j%2?1:.94,A,B,D,C)
    face(0x434e65,1,C,D,pt(q,1),pt(l,1))
    face(0xf5be79,1,A,B,[B[0],B[1]-.082,B[2]],[A[0],A[1]-.082,A[2]])
    face(0x2e2439,1,[A[0],A[1]-.082,A[2]],[B[0],B[1]-.082,B[2]],pt(q,.4).map((v,k)=>k===1?v-1.14:v),pt(l,.4).map((v,k)=>k===1?v-1.14:v))
    if(j===-5||j===4)box(0xc28a51,A[0],A[1]+.034,A[2],.12,.175,.129)
   }
  }
  box(0x323045,x,y+.75,z,ridge*1.25,1.16,ridge*1.25)
  if(top){
   box(soot,x,y+1.68,z,w*.61,.32,w*.61)
   cone(0x4e4851,x,y+1.84,z,.53,.187,.48)
   cone(0xbb8345,x,y+2.28,z,.14,.024,1.81)
   for(let i=0;i<4;i++)cone(0x9f704c,x,y+2.41+i*.29,z,.29-.041*i,.156,.14)
  }
 }
 box(0x574449,x,.94,z,8.84,.39,8.84)
 for(const i of [-1,0,1])for(const j of [-1,0,1])box(bark,x+i*3.99,.46,z+j*3.99,.34,1,.34)
 for(let floor=0;floor<tiers;floor++){
  const w=3.56-floor*.346,y=1.14+floor*3.59
  box(0x6c393e,x,y+1.61,z,w*2,3.22,w*2)
  box(0x8a4438,x,y+.24,z,w*2+1.35,.31,w*2+1.35)
  for(const dx of [0,-1]){
   const front=dx===0
   const block=(col,s,t,l,b,h,o)=>box(col,x+(front?s:-l),y+t,z+(front?l:s),front?b:o,h,front?o:b)
   for(let k=-2;k<2;k++){
    const u=(k+.5)*w*.5
    block(r()>.29?light:ember,u,1.67,w+.013,w*.446,1.78,.052)
    for(const j of [-1,0,1])block(bark,u+j*w*.121,1.67,w+.052,.047,1.82,.047)
    block(soot,u,2.27,w+.057,w*.477,.085,.036)
    block(red,u,1.61,w+.078,.095,1.93,.075)
   }
   for(const k of [-2,-1,0,1,2]){
    const s=k*w*.5
    block(red,s,1.86,w+.146,.163,3.017,.212)
    block(0xe29a4c,s,2.81,w+.149,.245,.176,.314)
    block(red,s,.882,w+.606,.121,1.09,.133)
    block(0xffc16a,s,1.454,w+.613,.136,.119,.141)
   }
   block(bark,0,.713,w+.614,w*2.17,.134,.164)
   block(0xd36546,0,1.248,w+.611,w*2.17,.153,.171)
   block(0x9d4135,0,2.981,w+.214,w*2.28,.252,.262)
   if(!floor)for(let j=-2;j<=2;j++){
    const tx=x+(front?j*1.51:-(w+.784)),tz=z+(front?w+.784:j*1.51)
    cone(ember,tx,y+2.231,tz,.201,.294,.307)
    cone(0x1ff6849,tx,y+2.537,tz,.294,.221,.321)
    box(soot,tx,y+2.212,tz,.324,.089,.317)
    shine(tx,y+2.43,tz,1.38)
   }
  }
  roof(y+3.21,w+1.421,floor===tiers-1)
 }
}
function isle(seed,tiers){
 const b=brushes(),r=rng(seed),{cone,face}=b
 const canopy=[0x295056,0x294253,0x614355,0x5a7059,0xa05344,0x99545e,0x443e4f]
 function pine(x,z,h){
  const col=canopy[Math.floor(r()*canopy.length)]
  cone(bark,x,0,z,.28,.04,h*.82,6)
  for(let j=0;j<4;j++){
   const a=j*2.33,rx=Math.sin(a)*h*.183,rz=Math.cos(a)*h*.183,ry=h*(.51+.076*j)
   cone(bark,x,h*.24,z,.157,.051,ry-h*.24,5,rx,rz)
   b.tuft(col,.86+j*.046,x+rx,ry,z+rz,h*.547,h*.414)
   b.tuft(col,.94+j*.047,x+rx*1.21,ry+h*.047,z+rz*1.26,h*.426,h*.327)
  }
  b.tuft(col,1.25,x,h*.886,z,h*.579,h*.474)
 }
 const centre=tiers?23:29
 for(let i=0;i<39;i++){
  const a=(i/39)*tau
  b.tuft(i%2?0x314748:0x3d564d,1,centre+9.52*Math.cos(a),1.05,9.52*Math.sin(a),2.57+r()*2.96,r()*2.58+1)
 }
 cone(0x4b4a56,centre,.01,0,10.8,9.34,.82,20)
 cone(0x3b514e,centre,.8,0,9.49,6.1,.51,18)
 for(let i=0;i<31;i++){
  const a=i/31*tau,x=centre+10.1*Math.cos(a),z=10.1*Math.sin(a),s=1+r()*1.143
  cone(i%3?indigo:stone,x,0,z,s,s*.62,.43+r()*.35,6)
  if(i>7&&i<23){
   for(let j=0;j<8;j++){
    const X=x+r()*2-1,Z=z+r()*2-1,Y=.56+r()*.8
    face(i%2?0x827143:0x4a6959,1,[X,.56,Z],[X+.137,.56,Z+.021],[X+r()*.43,Y,Z+.085])
   }
  }
 }
 for(let j=0;j<11;j++){
  const angle=(r()-.5)*3.1,s=3.7*r()+5.3
  pine(centre+Math.cos(angle)*s,Math.sin(angle)*s,(4.6+r()*5.4)*(angle>.99&&tiers?.59:1))
 }
 if(tiers)pavilion(b,centre-2,0,tiers,r)
 else for(let i=0;i<4;i++)pine(centre-5+r()*4,5*r()-2,5.2+r()*5)
 return b
}

function leafTexture(){
 const canvas=document.createElement('canvas'),w=canvas.width=canvas.height=256,c=canvas.getContext('2d'),r=rng(25753)
 function dot(x,y,rx,ry,value){
  c.fillStyle='hsl(0,0%,'+value+'%)'
  c.beginPath();c.ellipse(x,y,rx,ry,r()-.5,0,tau);c.fill()
 }
 // Draw overlapping sprays in order from the deep boughs toward the lit tips.
 for(let i=0;i<150;i++){
  const y=207-i*1.02,x=128+(r()-.5)*Math.sqrt(1-((y-130)/82)**2)*176
  const radius=6+r()*18,v=58+.28*(125-y)+r()*17-.087*(x-128)
  dot(x,y,radius*1.14,radius,v-17)
  for(let j=0;j<32;j++){
   const a=r()*tau,k=radius*(.62+r()*.83),q=1.3+r()*4
   dot(x+Math.cos(a)*k,y+Math.sin(a)*k,q*1.38,q*.94,v+r()*20-22*Math.sin(a))
  }
 }
 return new T.CanvasTexture(canvas)
}


// A flock, drawn in one pass. The elbow and the outer primaries follow
// different phases of the downstroke, with a glide between strokes.
function gulls(stage,uniforms){
 const b=brushes(),bird=0x493849,wing=0x6d5865,white=0xffeccc
 b.face(bird,1,[0,0,.5],[-.1,.06,-.28],[0,-.1,-.53],[.1,.06,-.28])
 b.face(bird,1,[0,.085,.42],[0,.018,.65],[0,-.14,.17],[0,-.092,-.46])
 for(const side of [-1,1]){
  const root=[side*.062,0,.15],elbow=[side*.59,.292,.05],tip=[side*1.17,.164,-.295]
  b.face(bird,1,root,elbow,[side*.52,.235,-.34],[side*.045,-.124,-.258])
  b.face(wing,1,elbow,tip,[side*.52,.235,-.34])
  b.face(white,1,elbow,tip,[side*.56,.328,.042])
  b.face(bird,1,[0,0,-.22],[side*.24,.011,-.713],[0,-.129,-.395])
 }
 const geometry=b.geometry(),flock=new T.InstancedBufferGeometry()
 flock.setAttribute('position',geometry.attributes.position)
 flock.setAttribute('ink',geometry.attributes.ink)
 flock.setIndex(geometry.index)
 const perBird=[]
 for(let i=0;i<7;i++){
  const side=i%2?1:-1,r=Math.ceil(i/2)
  perBird.push(-i*1.88,side*.731*r+Math.sin(i*5)*.69,side*4.28*r,1-i*.049)
 }
 flock.instanceCount=7
 flock.setAttribute('offset',new T.InstancedBufferAttribute(new Float32Array(perBird),4))
 const birds=mounted(stage,flock,new T.ShaderMaterial({
  uniforms,side:T.DoubleSide,
  vertexShader:`
   attribute vec4 offset,ink;
   uniform vec3 mist,tint;
   uniform float time;
   varying vec3 col;
   void main(){
    float phase=time*5.+offset.z*3.;
    vec3 p=position;
    float stroke=sin(phase)*.74+sin(phase*1.97)*.07;
    float wing=abs(p.x),flap=smoothstep(.18,.68,sin(time*1.5+offset.x*.6));
    p.y+=wing*stroke*flap+max(0.,wing-.49)*cos(phase)*.3*flap;
    p.y+=sin(time*1.86+offset.x)*.25+sin(time*.56)*.42;
    p.xz=mat2(.67,-.74,.74,.67)*p.xz;
    p=p*offset.w+offset.xyz;
    col=mix(ink.rgb*tint,mist,.26);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
   }`,
  fragmentShader:`
   varying vec3 col;
   void main(){gl_FragColor=vec4(col,1.);}`
 }))
 birds.frustumCulled=false
 return birds
}
