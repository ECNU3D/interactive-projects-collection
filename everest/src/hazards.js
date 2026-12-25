import * as T from 'three'
import {foundKey} from './expedition.js'
// What the ground hides and what comes down on it: crevasses under the snow,
// falling ice, footprints, and things left behind beside the route.
const {sin,cos,PI,hypot,max,min}=Math
function dot(soft){
 const c=document.createElement('canvas');c.width=c.height=64;const p=c.getContext('2d'),g=p.createRadialGradient(32,32,0,32,32,32)
 g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(soft,'rgba(255,255,255,.75)');g.addColorStop(1,'rgba(255,255,255,0)');p.fillStyle=g;p.fillRect(0,0,64,64);return new T.CanvasTexture(c)
}
export function hazards(){
 const round=dot(.55),smoke=dot(.05),lit={value:1}
 const crackMat=(c,k)=>new T.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-6,uniforms:{open:{value:0},lit,span:{value:c.long},w:{value:c.w},k:{value:k*2.7+1}},
  vertexShader:'attribute vec2 slot;varying vec2 q;varying vec3 at;void main(){q=slot;vec4 p=modelMatrix*vec4(position,1.);at=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
  fragmentShader:`varying vec2 q;varying vec3 at;uniform float open,lit,span,w,k;
  float n(float x){return .5*sin(x*2.3+k)+.3*sin(x*5.7+k*3.1)+.2*sin(x*13.1+k*1.7);}
  void main(){
   float u=q.x,taper=smoothstep(0.,.9,u)*smoothstep(0.,1.3,span-u);
   float x=q.y-.10*n(u*.8+4.),hw=.5*w*taper*(.86+.34*n(u));
   float dist=length(at-cameraPosition),far=1.-smoothstep(38.,60.,dist);
   // Settled snow over the gap: only a shallow, slightly grey trough.
   float trough=exp(-pow(x/(w*.62+.05),2.))*taper;
   vec4 c=vec4(.10,.19,.30,(.20+.07*n(u*3.))*trough*far);
   float hair=smoothstep(.030,.0,abs(x-.35*w*n(u*1.7)))*smoothstep(.1,.6,n(u*2.1+2.))*taper;
   c.a=max(c.a,.42*hair*far);
   if(open>0.){
    float s=hw*open;
    if(abs(x)<s){
     vec3 D=normalize(at-cameraPosition);
     float across=-D.z,gap=(across>0.?s-x:s+x)/max(abs(across),.02),depth=gap*max(-D.y,.02);
     float band=.5+.5*sin(depth*11.+2.*n(u*1.3)),deep=1.-exp(-depth*1.25);
     vec3 ice=mix(vec3(.50,.74,.86),vec3(.10,.30,.46),1.-exp(-depth*3.4));
     ice=mix(ice*(.80+.26*band),vec3(.004,.012,.024),deep);
     c=vec4(ice*lit*(across>0.?1.:.72),1.);
    }else{
     float e=abs(x)-s,rim=exp(-e*24.);
     c=vec4(mix(vec3(.12,.22,.33),vec3(1.05)*lit,rim),max(.30*exp(-e*4.),.75*rim)*taper);
    }
   }
   gl_FragColor=c;
  }`})
 let root,cracks,finds,prints,count,foot,fall,shards,puffs,shadow,gone
 return {
  load({trail,g,t,sample,curve,kit,block,ice,assets,stone,s}){
   root=new T.Group();trail.add(root);count=0;foot=null;fall=null;gone=null
   cracks=g.cracks.map(c=>{
    const n=Math.ceil(c.long/.16),m=9,pos=[],slot=[],idx=[]
    for(let i=0;i<=n;i++)for(let j=0;j<m;j++){const u=c.long*i/n,v=(j/(m-1)*2-1)*1.25,d=c.d+c.tilt*u+v,x=curve(d)+c.x+c.s*u;pos.push(x,sample(x,-d)+.018,-d);slot.push(u,v);if(i&&j){const a=i*m+j;idx.push(a-m-1,a-m,a,a,a-1,a-m-1)}}
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('slot',new T.Float32BufferAttribute(slot,2));geo.setIndex(idx)
    const mat=crackMat(c,c.k);mat.side=T.DoubleSide;const mesh=new T.Mesh(geo,mat);mesh.renderOrder=1;root.add(mesh);return {c,mesh}})
   finds=kit?g.finds.map(f=>{
    const o=new T.Group(),X=curve(f.d)+f.x,Z=-f.d,y=sample(X,Z),add=(geo,mat,x,dy,z,ry=0,sc=1,rx=0,rz=0)=>{const m=new T.Mesh(geo,mat);m.position.set(x,sample(X+x,Z+z)-y+dy,z);m.rotation.set(rx,ry,rz);m.scale.setScalar(sc);m.castShadow=m.receiveShadow=true;o.add(m);return m}
    if(f.kind==='cache'){add(kit.far.Case,kit.gear,0,-.12,0,f.k,1,.06,.09);add(kit.far.DuffelA,kit.gear,.62,-.14,.1,1.1+f.k)}
    if(f.kind==='bottle')add(kit.far.Oxygen,kit.gear,0,-.02,0,1.2+f.k*2)
    if(f.kind==='shelter')for(let i=0;i<5;i++)add(assets.Boulder,block,1.5*cos(.5+i*.55),-.18,-1.5*sin(.5+i*.55),i*1.7,.62+.16*((i*7)%3))
    if(f.kind==='view')for(let i=0;i<9;i++)add(kit.far.Stone,block,.05*sin(i*2.4),.02+i*.105,.05*cos(i*2.4),i*1.3,.26*(1-i*.075))
    o.position.set(X,y,Z);root.add(o);return {f,o}}):[]
   prints=new T.InstancedMesh(new T.PlaneGeometry(.17,.36).rotateX(-PI/2),new T.MeshBasicMaterial({map:round,color:0x0d2036,transparent:true,opacity:t==='camp'?.0:.30,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4}),260)
   prints.count=0;prints.frustumCulled=false;prints.visible=t!=='camp';root.add(prints)
   shadow=new T.Mesh(new T.PlaneGeometry(2,2,14,14).rotateX(-PI/2),new T.MeshBasicMaterial({map:round,color:0x07131f,transparent:true,opacity:0,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-5}));shadow.visible=false;shadow.frustumCulled=false;root.add(shadow)
   const rocky=t==='wind'||t==='wall'&&s.side==='S',mat=rocky?block:ice
   fall=new T.Mesh(rocky?assets.Boulder:assets.CalfScan1,mat);fall.castShadow=true;fall.visible=false;root.add(fall)
   shards=new T.InstancedMesh(rocky?assets.Boulder:assets.Calf1,mat,34);shards.castShadow=true;shards.visible=false;shards.frustumCulled=false;root.add(shards)
   puffs=Array.from({length:16},()=>{const p=new T.Sprite(new T.SpriteMaterial({map:smoke,transparent:true,opacity:0,depthWrite:false}));p.visible=false;root.add(p);return p})
   this.sample=sample;this.curve=curve
  },
  step(x,y,z,yaw){
   if(!prints?.visible)return
   const m=new T.Matrix4().makeRotationY(yaw);m.setPosition(x,y+.012,z);prints.setMatrixAt(count++%260,m);prints.count=min(260,count);prints.instanceMatrix.needsUpdate=true
  },
  render(s,dt,clock,light,wind){
   const {sample,curve}=this
   lit.value=.10+light.sky*.42+light.direct*.62+(light.night?.10:0)
   for(const {c,mesh} of cracks){const v=s.passed['crack'+s.i+'/'+c.k],u=mesh.material.uniforms.open;const to=v==='open'?1:v==='seen'?.72:0;u.value+=(to-u.value)*(1-Math.exp(-dt*5));if(to===0)u.value=0}
   for(const {f,o} of finds)o.visible=f.kind==='shelter'||f.kind==='view'||!s.passed[foundKey(s,f)]
   const drop=s.drop
   if(drop){
    const X=curve(drop.d)+drop.x,Z=-drop.d,y=sample(X,Z),h=drop.t>1.35?0:1;gone={x:X,y,z:Z,r:drop.r,t:0}
    shadow.visible=true;const wide=drop.r*(1.35-.12*drop.t);shadow.position.set(X,y,Z);shadow.scale.set(wide,1,wide);shadow.material.opacity=min(.94,.66+.12*(3-drop.t),4*(3.02-drop.t))
    // Laid over the uneven snow point by point; a flat disc would disappear under it.
    const lie=shadow.geometry.attributes.position;for(let i=0;i<lie.count;i++)lie.setY(i,sample(X+lie.getX(i)*wide,Z+lie.getZ(i)*wide)-y+.035);lie.needsUpdate=true
    fall.visible=!!h;fall.scale.setScalar(drop.r*.62);fall.position.set(X-.5*drop.t,y+.2+4.9*drop.t*drop.t+7*drop.t,Z);fall.rotation.set(clock*3.1,clock*1.7,clock*2.3)
    // Small pieces arrive first.
    shards.visible=true;for(let i=0;i<34;i++){const k=(i*.371)%1,q=(clock*1.1+k)%1,a=i*2.4,r=drop.r*(.2+1.1*k),sc=i<16?.035+.03*k:0;mat4.compose(v3.set(X+r*cos(a),y+3.4*(1-q*q),Z+r*sin(a)),q4.setFromAxisAngle(ax,clock*5+i),v4.setScalar(sc));shards.setMatrixAt(i,mat4)}shards.instanceMatrix.needsUpdate=true
   }else if(gone&&gone.t<3.2){
    gone.t+=dt;const q=gone.t;shadow.visible=fall.visible=false;shards.visible=true
    for(let i=0;i<34;i++){const k=(i*.619)%1,a=i*2.4,v=(1.2+3.4*k)*gone.r,hit=.38+.5*k,tt=min(q,hit),x=gone.x+v*tt*cos(a)*.8,z=gone.z+v*tt*sin(a)*.8,g=sample(x,z);mat4.compose(v3.set(x,max(g+.02,gone.y+.2+(4.9*hit)*tt-4.9*tt*tt),z),q4.setFromAxisAngle(ax,(q<hit?q*9:hit*9)+i),v4.setScalar(gone.r*(.06+.17*((i*.283)%1))));shards.setMatrixAt(i,mat4)}
    shards.instanceMatrix.needsUpdate=true
    puffs.forEach((p,i)=>{const a=i*2.4,k=(i*.41)%1,e=1-Math.exp(-q*3);p.visible=q<2.8;p.position.set(gone.x+cos(a)*(.4+1.5*k)*e*gone.r+wind*q*1.4,gone.y+.25+(.5+1.1*k)*e,gone.z+sin(a)*(.4+1.5*k)*e*gone.r);p.scale.setScalar(.8+2.4*e*(.6+k*.6));p.material.opacity=.42*Math.exp(-q*1.5);p.material.color.setScalar(lit.value*1.25)})
   }else{shadow.visible=fall.visible=false;for(const p of puffs)p.visible=false}
  }
 }
}
const mat4=new T.Matrix4(),v3=new T.Vector3(),v4=new T.Vector3(),q4=new T.Quaternion(),ax=new T.Vector3(.5,.7,.5).normalize()
