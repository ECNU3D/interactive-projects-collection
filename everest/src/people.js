import * as T from 'three'
import {bytes as fileBytes,counted} from './files.js'
import {lite} from './device.js'
import gait from '../assets/gait.json' with {type:'json'}
import mingma from '../assets/people/mingma.bin'
import pasang from '../assets/people/pasang.bin'
import yangjin from '../assets/people/yangjin.bin'
import nima from '../assets/people/nima.bin'
import doctor from '../assets/people/doctor.bin'
import hans from '../assets/people/hans.bin'
import mingmaH from '../assets/people/mingma-head.bin'
import mingmaHT from '../assets/people/mingma-head.webp'
import pasangH from '../assets/people/pasang-head.bin'
import pasangHT from '../assets/people/pasang-head.webp'
import yangjinH from '../assets/people/yangjin-head.bin'
import yangjinHT from '../assets/people/yangjin-head.webp'
import nimaH from '../assets/people/nima-head.bin'
import nimaHT from '../assets/people/nima-head.webp'
import doctorH from '../assets/people/doctor-head.bin'
import doctorHT from '../assets/people/doctor-head.webp'
import hansH from '../assets/people/hans-head.bin'
import hansHT from '../assets/people/hans-head.webp'
import {movement,faceMaterials,JAW,BLINK} from './face.js'
import red from '../assets/people/red.bin'
import orange from '../assets/people/orange.bin'
import blue from '../assets/people/blue.bin'
import gold from '../assets/people/gold.bin'
import pack from '../assets/people/pack.bin'
import mingmaT from '../assets/people/mingma.webp'
import pasangT from '../assets/people/pasang.webp'
import yangjinT from '../assets/people/yangjin.webp'
import nimaT from '../assets/people/nima.webp'
import doctorT from '../assets/people/doctor.webp'
import hansT from '../assets/people/hans.webp'
import redT from '../assets/people/red.webp'
import orangeT from '../assets/people/orange.webp'
import blueT from '../assets/people/blue.webp'
import goldT from '../assets/people/gold.webp'
import packT from '../assets/people/pack.webp'

// Solid, rigged bodies from blender/people_form.py and blender/people.py. All
// rest rotations are zero, so a bone angle is an angle in body axes: +z ahead,
// +x to the left hand, +y up. Walking comes from assets/gait.json (blender/gait.py):
// one captured stride of the whole body, fitted to each skeleton and to the ground.
const files={mingma:[mingma,mingmaT],pasang:[pasang,pasangT],yangjin:[yangjin,yangjinT],nima:[nima,nimaT],doctor:[doctor,doctorT],hans:[hans,hansT],red:[red,redT],orange:[orange,orangeT],blue:[blue,blueT],gold:[gold,goldT],pack:[pack,packT]}
// Modelled heads from blender/heads.py, on the same skeleton as the body.
const heads={mingma:[mingmaH,mingmaHT],pasang:[pasangH,pasangHT],yangjin:[yangjinH,yangjinHT],nima:[nimaH,nimaHT],doctor:[doctorH,doctorHT],hans:[hansH,hansHT]}
const {sin,hypot,PI}=Math,V=T.Vector3
const parent={Spine:'Hips',Chest:'Spine',Head:'Chest'};for(const s of 'LR')Object.assign(parent,{['Upper'+s]:'Chest',['Fore'+s]:'Upper'+s,['Hand'+s]:'Fore'+s,['Thigh'+s]:'Hips',['Shin'+s]:'Thigh'+s,['Foot'+s]:'Shin'+s})
async function read([bytes,url],face){
 const map=await counted(url,u=>new T.TextureLoader().loadAsync(u));map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
 const b=await fileBytes(bytes),len=new DataView(b).getUint32(0,true),head=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,len)))
 let o=4+len;const {n,t,lo,hi}=head,raw=new Uint16Array(b,o,n*4),pos=new Float32Array(n*3);o+=n*8
 for(let i=0;i<n;i++)for(let j=0;j<3;j++)pos[i*3+j]=lo[j]+raw[i*4+j]/65535*(hi[j]-lo[j])
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3))
 g.setAttribute('uv',new T.BufferAttribute(new Uint16Array(b,o,n*2),2,true));o+=n*4
 g.setAttribute('normal',new T.InterleavedBufferAttribute(new T.InterleavedBuffer(new Int8Array(b,o,n*4),4),3,0,true));o+=n*4
 g.setAttribute('skinIndex',new T.BufferAttribute(new Uint8Array(b,o,n*4),4));o+=n*4
 g.setAttribute('skinWeight',new T.BufferAttribute(new Uint8Array(b,o,n*4),4,true));o+=n*4
 if(face){movement(g,pos,new Uint8Array(b,o,n*4),head);o+=n*4;let at=0;head.groups.forEach((c,i)=>{g.addGroup(at,c,i);at+=c})}
 g.setIndex(new T.BufferAttribute(new Uint16Array(b,o,t*3),1));g.computeBoundingSphere()
 if(face){map.anisotropy=lite?8:16;return {...head,g,materials:faceMaterials(map)}}
 const material=new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:.55,roughness:.88,metalness:0})
 return {...head,g,material}
}
// Where the hands and feet are for each occupation.
const both=(u,f)=>({L:[u,f],R:[[-u[0],u[1],u[2]],[-f[0],f[1],f[2]]]})
const poses={
 mug:both([.22,-.93,.22],[-.50,.16,.84]),read:both([.24,-.93,.25],[-.40,.06,.90]),pot:both([.30,-.88,.36],[-.12,.02,.98]),
 bottle:both([.24,-.92,.28],[-.42,-.10,.88]),rope:{L:[[.26,-.95,.10],[-.42,.10,.90]],R:[[-.24,-.96,.02],[-.05,-.93,.36]]},
 bowl:{L:[[.24,-.86,.44],[-.62,.16,.77]],R:[[-.26,-.86,.44],[.40,.10,.91]]},
 stand:both([.52,-.85,.02],[.27,-.92,.27]),seat:both([.22,-.86,.45],[-.42,-.20,.86]),rest:both([.20,-.97,.05],[.06,-.96,.24]),poles:both([.24,-.92,.12],[.12,-.42,.89])
}
export async function crowdKit(gear){
 const names=Object.keys(files),data=Object.fromEntries((await Promise.all(names.map(n=>read(files[n])))).map((d,i)=>[names[i],d]))
 const faces=Object.fromEntries((await Promise.all(Object.keys(heads).map(async n=>[n,await read(heads[n],true)]))))
 const steel=new T.MeshStandardMaterial({color:0xb9bcc0,metalness:.85,roughness:.34}),enamel=new T.MeshStandardMaterial({color:0xe9ecee,roughness:.35}),tea=new T.MeshStandardMaterial({color:0x4a2410,roughness:.15}),carbon=new T.MeshStandardMaterial({color:0x23272b,roughness:.5,metalness:.4}),paper=new T.MeshStandardMaterial({color:0xe6e2d6,roughness:.95}),board=new T.MeshStandardMaterial({color:0x5b4632,roughness:.8})
 const lathe=(p,m,k=28)=>{const o=new T.Mesh(new T.LatheGeometry(p.map(q=>new T.Vector2(...q)),k),m);o.castShadow=true;return o}
 const cyl=(a,b,h,m,y=0)=>{const o=new T.Mesh(new T.CylinderGeometry(a,b,h,20),m);o.position.y=y;o.castShadow=true;return o}
 const things={
  mug(){const g=new T.Group();g.add(lathe([[0,0],[.038,0],[.042,.004],[.043,.085],[.045,.088],[.040,.086],[.039,.01],[0,.008]],enamel),cyl(.039,.039,.001,tea,.072));const h=new T.Mesh(new T.TorusGeometry(.026,.005,8,20,PI*1.1),enamel);h.position.set(.043,.044,0);h.rotation.z=-PI*.55;g.add(h);g.position.y=-.04;return g},
  pot(){const g=new T.Group();g.add(lathe([[0,0],[.150,0],[.158,.008],[.160,.17],[.166,.174],[.156,.172],[.154,.012],[0,.01]],steel,40),lathe([[0,.215],[.02,.213],[.02,.2],[.15,.186],[.166,.176],[0,.174]],steel,40));for(const a of [-1,1]){const h=new T.Mesh(new T.TorusGeometry(.036,.006,8,16,PI),steel);h.position.set(.163*a,.13,0);h.rotation.set(PI/2,0,-a*PI/2);g.add(h)}g.position.y=-.07;return g},
  bottle(){const g=new T.Group(),m=new T.Mesh(gear.shapes.Oxygen,gear.gear);m.castShadow=true;m.rotation.z=PI/2;m.position.x=.26;g.add(m);return g},
  rope(){const g=new T.Group();const m=new T.Mesh(gear.shapes.CoilA,gear.gear);m.castShadow=true;m.rotation.x=PI/2;m.position.y=-.10;g.add(m);return g},
  read(){const g=new T.Group(),a=new T.Mesh(new T.BoxGeometry(.225,.006,.31),board),b=new T.Mesh(new T.BoxGeometry(.205,.004,.285),paper);b.position.y=.005;a.castShadow=true;g.add(a,b);g.rotation.x=.45;return g},
  flask(){const g=new T.Group();g.add(lathe([[0,0],[.035,0],[.037,.004],[.037,.19],[.030,.205],[.030,.245],[.026,.25],[0,.25]],steel));g.position.y=-.10;return g}
 }
 const e=new T.Euler(),Q=T.Quaternion,q0=new Q(),q1=new Q(),v0=new V(),v1=new V(),v2=new V(),v3=new V(),down=new V(0,-1,0)
 const order=['Hips','Spine','Chest','Head','UpperL','ForeL','HandL','ThighL','ShinL','FootL','UpperR','ForeR','HandR','ThighR','ShinR','FootR']
 function figure(name,trail,job){
  const d=data[name],bones={},root=new T.Group(),J=Object.fromEntries(d.bones.map((b,i)=>[b,new V(...d.joints[i])]))
  for(const n of d.bones){const b=bones[n]=new T.Bone();b.name=n;const p=parent[n];b.position.copy(J[n]);if(p)b.position.sub(J[p])}
  for(const n of d.bones)(parent[n]?bones[parent[n]]:root).add(bones[n])
  const body=new T.SkinnedMesh(d.g,d.material);body.castShadow=body.receiveShadow=true;body.frustumCulled=false;root.add(body);root.updateMatrixWorld(true);body.bind(new T.Skeleton(d.bones.map(n=>bones[n])))
  const fd=faces[name],face=fd&&new T.SkinnedMesh(fd.g,fd.materials);if(face){face.castShadow=face.receiveShadow=true;face.frustumCulled=false;root.add(face);face.bind(body.skeleton,body.bindMatrix)}
  // `G` holds every bone rotation in body axes; the local one follows from the parent.
  const G=Object.fromEntries(order.map(n=>[n,new Q()])),along={}
  for(const s of 'LR'){along['Upper'+s]=J['Fore'+s].clone().sub(J['Upper'+s]).normalize();along['Fore'+s]=J['Hand'+s].clone().sub(J['Fore'+s]).normalize();along['Thigh'+s]=J['Shin'+s].clone().sub(J['Thigh'+s]).normalize();along['Shin'+s]=J['Foot'+s].clone().sub(J['Shin'+s]).normalize()}
  const local=n=>{const p=parent[n];bones[n].quaternion.copy(p?q0.copy(G[p]).invert():q0.identity()).multiply(G[n])}
  const set=(n,x,y=0,z=0)=>{G[n].setFromEuler(e.set(x,y,z,'YXZ'));local(n)}
  const aim=(n,dir)=>{G[n].setFromUnitVectors(along[n],dir);local(n)}
  const thigh=J.ShinL.distanceTo(J.ThighL),shin=J.FootL.distanceTo(J.ShinL),leg=thigh+shin,sole=J.FootL.y,hip=J.ThighL.y
  const load=['red','orange','blue','gold'].includes(name)
  if(load){
   const p=data.pack,m=new T.Mesh(p.g,p.material);m.castShadow=m.receiveShadow=true;m.rotation.y=PI;const back=d.lo[2]
   m.position.set(0,J.Chest.y-.40,Math.max(back,-.17)-.135).sub(J.Chest);bones.Chest.add(m)
  }
  let held;if(job?.hold){held=things[job.hold]();const g=new T.Group();g.add(held);held=g;root.add(g)}
  const poles=[];if(load)for(const s of 'LR'){const g=new T.Group();g.add(cyl(.009,.006,1.16,carbon,-.42),cyl(.016,.014,.15,carbon,.13),cyl(.042,.042,.006,carbon,-.93));root.add(g);poles.push([s,g,new V()])}
  trail.add(root)
  // Everybody walks a little differently.
  let h=7;for(const c of name)h=(h*31+c.charCodeAt(0))%997
  const own={arms:.80+.4*(h%7)/6,sway:.8+.5*(h%5)/4,wide:.012*(h%4),lag:.02*((h%3)-1)}
  // Blinking every few seconds; the jaw moves in syllables, with short rests.
  const smooth=T.MathUtils.smoothstep,express=(t,talk=0)=>{
   if(!face)return;const m=face.morphTargetInfluences,c=(t*.27+h*.13)%1,k=c*3.7,b=smooth(k,0,.07)*(1-smooth(k,.10,.22))
   m[BLINK]=Math.max(b,.04+.03*sin(t*.4));m[JAW]=talk*Math.max(0,.30+.32*sin(t*13.1)+.22*sin(t*7.3+1)+.12*sin(t*21.7))*smooth(sin(t*1.9)+sin(t*.83+2),-1.1,-.4)
  }
  root.leg=leg;root.length=gait.stride*leg
  const palm=(s,out)=>out.copy(along['Fore'+s]).multiplyScalar(.085).applyMatrix4(bones['Hand'+s].matrixWorld)
  // Two-bone leg in three dimensions. The knee points where the actor's knee did.
  function limb(s,hipAt,ankle,knee){
   const r=v2.copy(ankle).sub(hipAt),l=Math.min(r.length(),leg*.9985);r.normalize()
   const c=T.MathUtils.clamp((thigh*thigh+l*l-shin*shin)/(2*thigh*l),-1,1),bend=v3.copy(knee).addScaledVector(r,-knee.dot(r)).normalize()
   const t=r.clone().multiplyScalar(c).addScaledVector(bend,Math.sqrt(1-c*c))
   aim('Thigh'+s,t);aim('Shin'+s,r.multiplyScalar(l).addScaledVector(t,-thigh).normalize())
  }
  const frame=new Float32Array(36),F=gait.frames
  function read(u){const k=(u-Math.floor(u))*48,i=Math.floor(k)%48,j=(i+1)%48,w=k-Math.floor(k);for(let c=0;c<36;c++)frame[c]=F[i][c]+(F[j][c]-F[i][c])*w;return frame}
  const flat=()=>0,at={L:new V(),R:new V()},hips=new V(),knee=new V(),arm=new V(),still=poses.rest
  /* One moment of standing or walking. phase: strides since the start, go: 0 standing
     to 1 walking, k: stride length against the actor's, grade: slope ahead,
     lean: forward lean, floor(x,z): ground in body axes relative to the root. */
  root.step=({phase=0,go=0,k=1,grade=0,lean=0,wind=0,time=0,floor=flat,look=0,nod=0,twist=0,pose,hold=1,talk=0,feet=null,hands=null})=>{
   const f=read(phase),t=time+h,breath=sin(t*(go>.3?2.4:1.45)),rest=1-go,climb=Math.max(0,sin(grade))
   const shift=.026*Math.tanh(2.2*sin(t*.21))*rest
   let y=hip-.012-.03*climb*go+(f[1]-1.131)*leg*go*.9-.004*breath*rest-.016*Math.abs(shift/.026)*rest
   for(const s of 'LR'){
    const a=s==='L'?1:-1,o=s==='L'?10:23
    const ax=(f[o]*leg*go)+a*(.02+own.wide)*go+a*(.105+own.wide+(own.apart||0))*rest,az=(f[o+2]+.02)*leg*k*go+(a>0?.045:-.03)*rest
    const up=Math.max(0,f[o+1]-.051)*leg*(.62+.38*k)*go,air=T.MathUtils.smoothstep(f[o+1],.075,.2)*go
    const p=feet?at[s].fromArray(feet[s]).setY(feet[s][1]+sole):at[s].set(ax,floor(ax,az)+sole+up+air*(.02+.13*Math.abs(sin(grade))),az)
    root.down[s]=feet?0:up+air*.05
    // The pelvis sinks until both feet are within reach.
    const side=hypot(ax-a*.095,az),high=p.y+Math.sqrt(Math.max(.02,(leg*.997)**2-side*side))
    y=Math.min(y,high)
   }
   hips.set((f[0]*leg*own.sway*go)+shift,y+J.Hips.y-hip,(.03*climb+.02*lean)*go);bones.Hips.position.copy(hips)
   set('Hips',.10*lean,f[3]*.9*go*k+twist*.15,f[4]*.8*go-shift*1.6)
   express(t,talk);const roll=(f[8]*.7+f[6]*.4)*go*own.sway
   set('Spine',lean*.55+.02+.006*breath,f[3]*.4*go*k+twist*.45,roll+shift*.8)
   set('Chest',lean+.03+.014*breath+(f[7]-.05)*.4*go,(f[5]*.85*own.arms)*go*k+twist*.8,roll*.8)
   const glance=look+.15*sin(t*.29+1)*T.MathUtils.smoothstep(sin(t*.17),0,.4)*(look?.2:1)
   set('Head',.35*lean+nod+.03*sin(t*.53)*rest+(f[9]*.25+.02)*go,twist*.8+glance,.03*sin(t*.41)*rest+roll*.3)
   const hold3=pose?hold:0
   for(const s of 'LR'){
    const a=s==='L'?1:-1,o=s==='L'?10:23
    v0.set(a*.095,hip-J.Hips.y,0).applyQuaternion(G.Hips).add(hips)
    knee.set(f[o+4]*.5*go+a*.10*rest,.15,f[o+6]).normalize();limb(s,v0,at[s],knee)
    const ahead=Math.atan((floor(at[s].x,at[s].z+.11)-floor(at[s].x,at[s].z-.09))/.2),roll2=(f[o+3]-.33)*(.55+.25*k)*go
    set('Foot'+s,-ahead*(1-.6*T.MathUtils.smoothstep(f[o+1],.07,.2)*go)+roll2,a*(.10+own.wide*3),0)
    // Arms: the actor's swing, with room for a down suit, or what the hands are doing.
    const m=.45+.55*k,p=(poses[pose]||still)[s],r=still[s]
    const swing=load?1:0,oz=(s==='L'?f[25]:f[12])*go*k
    for(const [bone,c,idle,q] of [['Upper'+s,o+7,r[0],p[0]],['Fore'+s,o+10,r[1],p[1]]]){
     const fore=bone[0]==='F',out=a*(fore?.05:.15)
     arm.set(f[c]+out,f[c+1],(f[c+2]-(fore?.35:-.05))*m*own.arms+(fore?.30:-.03)).normalize()
     v1.set(...idle).normalize();v1.z+=.012*breath;arm.lerp(v1,rest)
     if(hold3){v1.set(q[0],q[1]+.02*breath*rest,q[2]+oz*swing*(fore?.12:.55)+(swing?0:oz*.06)).normalize();arm.lerp(v1,hold3)}
     arm.normalize();aim(bone,arm)
    }
    G['Hand'+s].copy(G['Fore'+s]).multiply(q1.setFromAxisAngle(along['Fore'+s],a*(hold3?1.1:.8)*.6));local('Hand'+s)
   }
   root.updateMatrixWorld(true)
   // Hands that hold something at a known place in the world.
   if(hands){for(const s of 'LR')if(hands[s]){
    const a=s==='L'?1:-1,U=J['Fore'+s].distanceTo(J['Upper'+s]),F2=J['Hand'+s].distanceTo(J['Fore'+s])+.085
    root.worldToLocal(v2.copy(hands[s])).sub(root.worldToLocal(bones['Upper'+s].getWorldPosition(v0)))
    const l=Math.min(v2.length(),(U+F2)*.998);v2.normalize();const c=T.MathUtils.clamp((U*U+l*l-F2*F2)/(2*U*l),-1,1)
    v3.set(a*.55,-.75,-.45);v3.addScaledVector(v2,-v3.dot(v2)).normalize();arm.copy(v2).multiplyScalar(c).addScaledVector(v3,Math.sqrt(1-c*c))
    aim('Upper'+s,arm);aim('Fore'+s,v2.multiplyScalar(l).addScaledVector(arm,-U).normalize());G['Hand'+s].copy(G['Fore'+s]);local('Hand'+s)
   }root.updateMatrixWorld(true)}
   if(held){palm('L',v0);palm('R',v1);if(job.one)v0.copy(v1);else v0.add(v1).multiplyScalar(.5);root.worldToLocal(v0);held.position.copy(v0)}
   for(const [s,g] of poles){
    // The hand on the rope carries no pole.
    if(!own.bare)g.visible=!hands?.[s];
    // The tip stays where it was planted while the body passes it, then swings ahead.
    const a=s==='L'?1:-1,u=phase+(a>0?.5:0)+own.lag,w=u-Math.floor(u),K=gait.stride*leg*k,plant=.60,z0=.42*K-.05
    const swing=T.MathUtils.smoothstep((w-plant)/(1-plant),0,1),tz=(w<plant?z0-w*K:z0-plant*K+swing*plant*K+0*K)*go+.10*rest,tx=a*(.34+.05*sin(swing*PI)*go)
    const tip=v1.set(tx,floor(tx,tz)-.03+(w>plant?.16*sin(PI*(w-plant)/(1-plant)):0)*go,tz)
    palm(s,v0);root.worldToLocal(v0);g.position.copy(v0);g.quaternion.setFromUnitVectors(down,tip.sub(v0).normalize())
   }
  }
  // Sitting on a case or on the bench in the dining tent.
  root.sit=(time,seat=.44,look=0,pose=job?.pose||'seat',cold=0,bite=0,talk=0)=>{
   const t=time+h,b=sin(t*1.45),c=T.MathUtils;express(t,talk)
   bones.Hips.position.set(.010*sin(t*.37),J.Hips.y-(hip-seat-.09),-.02);const lean=.16+cold*.05+.10*bite+.03*talk*sin(t*1.7)
   set('Hips',0,.04*sin(t*.23));set('Spine',lean*.6+.006*b,look*.12);set('Chest',lean+.012*b,look*.28+.03*sin(t*.31),.02*sin(t*.4))
   set('Head',lean*.5+.05+(job?.nod??0)+.18*bite+.05*talk*sin(t*5.3)+.03*sin(t*.53),look+.10*sin(t*.29+1)*c.smoothstep(sin(t*.17),0,.4),.03*sin(t*.41)+.04*talk*sin(t*2.9))
   for(const s of 'LR'){
    const a=s==='L'?1:-1;aim('Thigh'+s,v0.set(a*.22,-.14,1).normalize());aim('Shin'+s,v0.set(a*.04,-1,.05).normalize());set('Foot'+s,0,a*.15)
    const p=(poses[pose]||poses.seat)[s],k=s==='R'?bite:0;aim('Upper'+s,v0.set(p[0][0],p[0][1]+.35*k,p[0][2]+.25*k).normalize());aim('Fore'+s,v0.set(p[1][0]*(1-k*.3),p[1][1]+1.15*k,p[1][2]-.35*k).normalize())
    G['Hand'+s].copy(G['Fore'+s]).multiply(q1.setFromAxisAngle(along['Fore'+s],a*.7));local('Hand'+s)
   }
   root.updateMatrixWorld(true)
   if(held){palm('L',v0);palm('R',v1);if(job.one)v0.copy(v1);else v0.add(v1).multiplyScalar(.5);root.worldToLocal(v0);held.position.copy(v0)}
  }
  // The player's own body: the camera is inside its head, so head and (when the
  // separate gloves are on screen) arms are only drawn into the shadow.
  root.own=()=>{
   own.apart=.085
   const mine=d.material.clone(),bare={value:1},shut={value:0},far=d.bones.map(n=>n==='Head'?2:/Upper|Fore|Hand/.test(n)?1:0)
   mine.onBeforeCompile=q=>{q.uniforms.bareArms=bare;q.uniforms.shut=shut
    q.vertexShader='varying float hideHead,hideArm;\n'+q.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n hideHead=0.;hideArm=0.;for(int i=0;i<4;i++){int b=int(skinIndex[i]+.5);float w=skinWeight[i];'+far.map((v,i)=>v?`if(b==${i})${v===2?'hideHead':'hideArm'}+=w;`:'').join('')+'}')
    q.fragmentShader='varying float hideHead,hideArm;uniform float bareArms,shut;\n'+q.fragmentShader.replace('void main() {','void main() {\n if(shut>.5||hideHead>.12||hideArm*(1.-bareArms)>.35)discard;').replace('#include <map_fragment>','#include <map_fragment>\n diffuseColor.g+=.05*max(0.,diffuseColor.r-diffuseColor.b*2.);')}
   body.material=mine;mine.side=T.DoubleSide
   const veil=new T.MeshBasicMaterial({colorWrite:false,depthWrite:false});for(const o of bones.Chest.children)if(o.isMesh)o.material=veil
   return {material:mine,show(on){shut.value=on?0:1},arms(on){bare.value=on?1:0},poles(on){own.bare=true;for(const [,g] of poles)g.visible=on},pack(on){for(const o of bones.Chest.children)if(o.isMesh)o.visible=on}}
  }
  root.down={L:0,R:0};root.feet=at;root.head=bones.Head;root.held=held;root.palm=(side,out)=>palm(side,out)
  root.lampAt=out=>out.set(0,.17,.15).applyMatrix4(bones.Head.matrixWorld)
  return root
 }
 return {figure,materials:names.map(n=>data[n].material).concat(...Object.values(faces).map(f=>f.materials)).concat(steel,enamel,carbon)}
}
