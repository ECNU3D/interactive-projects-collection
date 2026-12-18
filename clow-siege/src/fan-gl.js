// One context across battles. The border and reverse are shared by all 52 GLBs.
// The relief, normals, gem palette and texture belong to each individual card.
const vertex=`#version 300 es
precision highp float;
layout(location=0) in vec3 pos;
layout(location=1) in vec3 normal;
layout(location=2) in vec2 uv;
layout(location=3) in float material;
uniform vec2 size;
uniform vec4 pose;
uniform vec3 turn;
uniform vec3 colors[16];
out vec3 vNormal;
out vec3 vColor;
out vec2 vUV;
out vec2 local;
out vec2 screenPt;
flat out int mat;
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
vec3 rotateCard(vec3 p){
 p.xz=rot(-turn.x)*p.xz;
 p.yz=rot(turn.y)*p.yz;
 p.xy=rot(-turn.z)*p.xy;
 return p;
}
void main(){
 vec3 p=rotateCard(pos);
 float w=1.0-p.z*.036;
 screenPt=pose.xy+vec2(p.x,-p.y)*pose.z/w;
 gl_Position=vec4((screenPt/size*2.-1.)*vec2(1,-1)*w,(pose.w-p.z*.045)*w,w);
 mat=int(material+.5);
 vColor=colors[mat];
 vNormal=rotateCard(normal);
 vUV=uv;
 local=pos.xy;
}`
const fragment=`#version 300 es
precision highp float;
precision highp int;
in vec3 vNormal;
in vec3 vColor;
in vec2 vUV;
in vec2 local;
in vec2 screenPt;
flat in int mat;
uniform sampler2D enamel;
uniform vec3 light;
uniform vec4 cover[3];
uniform int covers;
uniform float dim;
uniform float focus;
out vec4 outColor;
void main(){
 vec3 n=normalize(vNormal);
 vec3 key=normalize(light);
 float diffuse=max(0.,dot(n,key));
 vec3 eye=vec3(0.,0.,1.);
 float shine=pow(max(0.,dot(n,normalize(key+eye))),32.);
 float sheen=1.-smoothstep(0.,.45,abs(local.x+.33*local.y+.85*light.x+2.5*n.x));
 float edge=pow(1.-abs(n.z),2.);
 vec3 c;
 if(mat==0){
  vec3 pigment=texture(enamel,vUV).rgb;
  float raised=dot(n,vec3(.38,.59,.12));
  c=pigment*(.80+.22*diffuse+raised*.42)+vec3(1.,.89,.64)*(.048*shine+.08*sheen*focus);
 }else{
  vec3 base=pow(vColor,vec3(.4545));
  vec3 r=reflect(-eye,n);
  float band=smoothstep(.50,.92,cos(r.x*7.+r.y*4.+local.x*.5+light.x*3.));
  float glint=pow(max(0.,dot(r,normalize(vec3(.56,-.5,.70)))),18.);
  float metal=(mat==1||mat==5||mat==6)?0.21:1.;
  c=base*(.50+.45*diffuse+metal*(band*.31+edge*.32));
  c+=vec3(1.,.94,.76)*(shine*.55+glint*.65+sheen*.14)*(.22+.78*metal);
  if(mat==10||mat==11||mat>=13)c+=base*(.24+focus*.24);
 }
 // Contact shadows cast by the cards in front of this one.
 for(int j=0;j<3;j++){
  if(j>=covers)break;
  vec4 b=cover[j];
  vec2 q=screenPt-b.xy-vec2(0.,4.);
  float cs=cos(b.w),sn=sin(b.w);
  vec2 d=abs(vec2(q.x*cs+q.y*sn,-q.x*sn+q.y*cs))-vec2(b.z,b.z*2.18);
  c*=.57+.43*smoothstep(-6.,15.,max(d.x,d.y));
 }
 c=mix(c,vec3(dot(c,vec3(.30,.57,.13)))*vec3(.68,.65,.83),dim*.77);
 outColor=vec4(c,1.);
}`

function bytes(text){
 if(Uint8Array.fromBase64)return Uint8Array.fromBase64(text)
 const data=atob(text),out=new Uint8Array(data.length)
 for(let i=0;i<data.length;i++)out[i]=data.charCodeAt(i)
 return out
}
function program(gl){
 const p=gl.createProgram()
 for(const [type,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
  const s=gl.createShader(type)
  gl.shaderSource(s,src);gl.compileShader(s)
  gl.attachShader(p,s)
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s))
  gl.deleteShader(s)
 }
 gl.linkProgram(p)
 if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p))
 return p
}

class CardStudio{
 constructor(canvas){
  this.canvas=canvas
  const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power',depth:true})
  if(!gl)throw Error('WebGL2 unavailable')
  this.gl=gl
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();canvas.dataset.mode='fallback'})
  canvas.addEventListener('webglcontextrestored',()=>{
   try{this.init()}catch{canvas.dataset.mode='fallback'}
  })
  this.init()
 }
 init(){
  const gl=this.gl,bank=window.CLOW_MESH
  this.bank=bank
  this.cache=new Map()
  const p=program(gl)
  this.u=Object.fromEntries(['size','pose','turn','dim','focus','light','colors[0]','cover[0]','covers'].map(k=>[k,gl.getUniformLocation(p,k)]))
  gl.useProgram(p);gl.clearColor(0,0,0,0);gl.enable(gl.DEPTH_TEST)
  gl.enable(gl.CULL_FACE)
  this.frame=this.mesh(bytes(bank.frame.v),bytes(bank.frame.i))
  this.front=new Float32Array(bytes(bank.face.v).buffer)
  this.triangles=bytes(bank.face.i)
  this.canvas.dataset.mode='webgl'
  this.dirty=true
 }
 mesh(vertices,indices){
  const gl=this.gl,vao=gl.createVertexArray(),v=gl.createBuffer(),i=gl.createBuffer()
  gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,v)
  gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.STATIC_DRAW)
  for(let [k,n,offset] of [[0,3,0],[1,3,12],[2,2,24],[3,1,32]]){
   gl.enableVertexAttribArray(k)
   gl.vertexAttribPointer(k,n,gl.FLOAT,false,40,offset)
  }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,i)
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW)
  return {v,i,vao,count:indices.byteLength/4}
 }
 get(id){
  const cache=this.cache,gl=this.gl
  if(cache.has(id)){
   const ob=cache.get(id);cache.delete(id);cache.set(id,ob);return ob
  }
  const card=this.bank.cards[id]
  const z=new Uint16Array(bytes(card.z).buffer),n=new Int8Array(bytes(card.n).buffer)
  const data=this.front.slice()
  for(let j=0;j<z.length;j++){
   data[j*10+2]=z[j]/65535
   for(let k=0;k<3;k++)data[j*10+3+k]=n[3*j+k]/127
  }
  const ob=this.mesh(data,this.triangles)
  ob.colors=new Float32Array(card.colors.flat())
  ob.map=gl.createTexture()
  cache.set(id,ob)
  const image=new Image()
  image.onload=()=>{
   if(cache.get(id)!==ob||this.cache!==cache||gl.isContextLost())return
   gl.bindTexture(gl.TEXTURE_2D,ob.map)
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image)
   gl.generateMipmap(gl.TEXTURE_2D)
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
   ob.ready=true;this.dirty=true
  }
  image.src=window.CLOW_CARDS[id-1].thumb
  while(cache.size>9){
   const key=cache.keys().next().value,old=cache.get(key)
   gl.deleteBuffer(old.v);gl.deleteBuffer(old.i);gl.deleteVertexArray(old.vao);gl.deleteTexture(old.map)
   cache.delete(key)
  }
  return ob
 }
 paint(poses,w,h){
  const c=this.canvas,gl=this.gl,u=this.u
  gl.viewport(0,0,c.width,c.height)
  gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
  gl.uniform2f(u.size,w,h)
  this.dirty=false
  const top=[]
  for(let j=poses.length-1;j>=0;j--){
   const a=poses[j]
   if(!a)continue
   const ob=this.get(a.id)
   if(!ob.ready)continue
   gl.uniform3fv(u['colors[0]'],ob.colors)
   gl.uniform4f(u.pose,a.x,a.y,a.width/2,.6-j*.38)
   gl.uniform3f(u.turn,a.yaw,a.pitch,a.roll)
   gl.uniform3f(u.light,a.light,.48,1.18)
   gl.uniform1f(u.dim,a.dim);gl.uniform1f(u.focus,a.focus)
   gl.uniform1i(u.covers,top.length/4)
   if(top.length)gl.uniform4fv(u['cover[0]'],top)
   gl.bindTexture(gl.TEXTURE_2D,ob.map)
   for(const m of [this.frame,ob]){
    gl.bindVertexArray(m.vao);gl.drawElements(gl.TRIANGLES,m.count,gl.UNSIGNED_INT,0)
   }
   top.push(a.x,a.y,a.width*.48,a.roll)
  }
 }
 // Capture a small tilted model for the flying card, without adding another GL context.
 token(id,target){
  const c=this.canvas
  if(!this.get(id).ready)return false
  const width=84,h=218,w=h*c.width/c.height
  this.paint([{id,x:w*.5,y:h*.5,width,yaw:-.31,pitch:.07,roll:0,dim:0,focus:1,light:-.52}],w,h)
  const sw=c.height*.48
  target.width=192;target.height=400
  target.getContext('2d').drawImage(c,(c.width-sw)*.5,0,sw,c.height,0,0,192,400)
  this.dirty=true
  return true
 }
}
let studio,attempted=false
export function attachStudio(el){
 if(!attempted){
  attempted=true
  if(window.CLOW_MESH){
   try{studio=new CardStudio(el)}catch(err){console.warn('Hand preview fallback:',err.message)}
  }
 }
 if(!studio){el.dataset.mode='fallback';return null}
 if(el!==studio.canvas)el.replaceWith(studio.canvas)
 studio.dirty=true
 return studio
}
