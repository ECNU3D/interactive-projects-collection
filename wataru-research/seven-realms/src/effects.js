import * as T from 'three'
const TAU=2*Math.PI
const $=s=>document.getElementById(s)
export function fx(scene,floor=()=>0){
 const field=new T.Group();scene.add(field)
 const active=[],texts=[]
 const circle=new T.CircleGeometry(1,64),bit=new T.OctahedronGeometry(1),line=new T.PlaneGeometry(1,1),ring=new T.RingGeometry(.95,1,64)
 const arc=new T.RingGeometry(.78,1,50,1,.1,Math.PI-.2)
 const geometries=[bit,circle,ring,line,arc]
 const mat=(color,opacity=1)=>new T.MeshBasicMaterial({color,transparent:true,opacity,side:T.DoubleSide,depthWrite:false,toneMapped:false})
 function add(g,c,x,y,z,t,upd,opacity=1){
   const o=new T.Mesh(g,mat(c,opacity));field.add(o);o.position.set(x,y,z);active.push({o,t,upd,age:0});return o
 }
 function burst(p,col,n=12,size=1){
   for(let i=0;i<n;i++){
     let a=Math.random()*TAU,v=(.5+Math.random()*2.6)*size,vy=Math.random()*4*size
     add(bit,i%4?col:0xfffaeb,p.x,p.y,p.z,.32+Math.random()*.42,(o,t,dt)=>{
       o.position.x+=Math.sin(a)*v*dt;o.position.z+=Math.cos(a)*v*dt;o.position.y+=(vy-t*4)*dt
       o.scale.setScalar((1-t)*.11*size);o.scale.y*=1.9;o.rotation.z=a+t*4;o.material.opacity=1-t*t
     }).scale.setScalar(.02)
   }
 }
 function wave(p,c,r,d=.42,height=.12){
    let o=add(ring,c,p.x,p.y+height,p.z,d,(o,t)=>{o.scale.setScalar((1-(1-t)**2)*r);o.material.opacity=1-t})
    o.rotation.x=-Math.PI/2;o.scale.setScalar(.01)
 }
 function slash(p,angle,r,c,big,flip){
    for(let i=0;i<(big?3:1);i++){
       const o=add(arc,i%2?0xffffdf:c,p.x,p.y+(big?1.94:1.05),p.z,.25+.06*i,(o,t)=>{
         o.rotation.set(Math.PI/2+(flip?-.23:.23)+i*.33,angle+(t-.55)*(flip?-1:1)*1.45,.1,'YXZ')
         o.scale.setScalar(r*(.73+t*.33-i*.11));o.material.opacity=.82*(1-t*t)
       });o.scale.setScalar(.01)
    }
 }
 function beam(p,a,len,width,c,vertical=false){
    for(let i=0;i<2;i++){
      let w=(i?.27:.61)*width
      let o=add(bit,i?0xfff4c5:c,p.x,p.y+(vertical?len/2:1.05),p.z,.345,(o,t)=>{o.scale.set(w*(1-t),w*(1-t),len*.56);o.material.opacity=1-t})
      if(vertical)o.rotation.x=Math.PI/2
      else{o.rotation.y=a;o.position.x+=Math.sin(a)*len/2;o.position.z+=Math.cos(a)*len/2}
    }
 }
 function number(p,s,col='#fff4bb'){
    let el=document.createElement('div');el.className='float';el.textContent=s;el.style.color=col;$('labels').append(el)
    texts.push({el,p:p.clone(),age:0})
 }
 function decal(shape,c=0xff3c24){
    let group=new T.Group(),geos=[],{r=1,inner=0,width=0,len=0,x,z,a=0}=shape
    field.add(group);group.position.set(x,floor(x,z)+.085,z);group.rotation.y=a
    const area=(g,opa,x=0,z=0)=>{
      let o=new T.Mesh(g,mat(c,opa));o.rotation.x=-Math.PI/2;group.add(o);o.position.set(x,0,z);o.renderOrder=4
      if(!geometries.includes(g))geos.push(g);return o
    }
    let core
    if(len){
      core=area(line,.32,0,len/2);core.scale.set(width,len,1)
      for(let dx of [-1,1])area(line,.9,dx*width/2,len/2).scale.set(.1,len,1)
    }else{
      core=area(new T.RingGeometry(inner,r,64),.32)
      for(const rad of [inner,r])if(rad>0)area(new T.RingGeometry(rad-.095,rad,64),.96)
    }
    return {pulse(t){core.material.opacity=.22+t*.25+.1*Math.sin(t*18)},dispose(){group.removeFromParent();group.children.forEach(o=>o.material.dispose());geos.forEach(g=>g.dispose())}}
 }
 const shadowTex=(()=>{let el=document.createElement('canvas');el.width=el.height=96;let ctx=el.getContext('2d'),g=ctx.createRadialGradient(48,48,0,48,48,48);g.addColorStop(0,'#080d20c0');g.addColorStop(.65,'#0d183f73');g.addColorStop(1,'#0e1c3a00');ctx.fillStyle=g;ctx.fillRect(0,0,96,96);return new T.CanvasTexture(el)})()
 const shadows=[]
 function shadow(root,r){
   let o=new T.Mesh(line,new T.MeshBasicMaterial({map:shadowTex,transparent:true,depthWrite:false}))
   o.rotation.x=-Math.PI/2;o.scale.set(2.6*r,1.95*r,1);field.add(o);shadows.push({root,o});return o
 }
 // 挥砍拖尾：记录最近一小段时间里剑身根部和剑尖的位置，连成一条渐隐的光带。
 // 两帧之间剑尖转过的角度很大，所以中间按圆弧补点，光带才是弯的。
 const trails=[]
 function trail(color=0xfff1c0){
   const N=48,pos=new Float32Array(N*6),col=new Float32Array(N*6),g=new T.BufferGeometry()
   g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('color',new T.BufferAttribute(col,3))
   const idx=[];for(let i=0;i<N-1;i++){const a=i*2;idx.push(a,a+1,a+2,a+1,a+3,a+2)};g.setIndex(idx)
   const m=new T.MeshBasicMaterial({vertexColors:true,transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,toneMapped:false})
   const o=new T.Mesh(g,m);o.frustumCulled=false;o.renderOrder=6;field.add(o)
   const tint=new T.Color(color),pts=[],last={b:new T.Vector3(),t:new T.Vector3(),ok:false}
   const db=new T.Vector3(),dt0=new T.Vector3(),d1=new T.Vector3()
   function add(b,t,age){pts.push({b:b.clone(),t:t.clone(),age});if(pts.length>N)pts.shift()}
   const q={life:.13,
     push(b,t){
       if(last.ok){
         db.subVectors(last.t,last.b);d1.subVectors(t,b);const l0=db.length(),l1=d1.length()
         const steps=Math.min(6,Math.ceil(db.normalize().angleTo(d1.normalize())/.12))
         for(let i=1;i<steps;i++){const k=i/steps;dt0.lerpVectors(last.b,b,k);const dir=db.clone().lerp(d1,k).normalize();add(dt0,dt0.clone().addScaledVector(dir,l0+(l1-l0)*k),(1-k)*.016)}
       }
       add(b,t,0);last.b.copy(b);last.t.copy(t);last.ok=true
     },
     cut(){last.ok=false},
     step(dt){
       for(const p of pts)p.age+=dt
       while(pts.length&&pts[0].age>q.life)pts.shift()
       const n=pts.length;o.visible=n>1
       for(let i=0;i<N;i++){
         const p=pts[Math.min(i,n-1)]||{b:dt0,t:dt0,age:1}
         const f=i<n?Math.pow(1-p.age/q.life,1.6):0
         pos.set([p.b.x,p.b.y,p.b.z,p.t.x,p.t.y,p.t.z],i*6)
         col.set([tint.r*f*.25,tint.g*f*.25,tint.b*f*.25,tint.r*f*1.4,tint.g*f*1.4,tint.b*f*1.4],i*6)
       }
       g.attributes.position.needsUpdate=g.attributes.color.needsUpdate=true
       g.setDrawRange(0,Math.max(0,n-1)*6)
     },
     color(c){tint.set(c)},
     dispose(){o.removeFromParent();g.dispose();m.dispose();trails.splice(trails.indexOf(q),1)}}
   trails.push(q);return q
 }
 // 落地、急停、翻滚时脚下扬起的尘土，用柔和的圆形贴图慢慢散开
 const puffTex=(()=>{let el=document.createElement('canvas');el.width=el.height=64;let ctx=el.getContext('2d'),g=ctx.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,.85)');g.addColorStop(.5,'rgba(255,255,255,.35)');g.addColorStop(1,'rgba(255,255,255,0)');ctx.fillStyle=g;ctx.fillRect(0,0,64,64);return new T.CanvasTexture(el)})()
 function dust(p,n=6,size=1,color=0xd9c7a2){
   for(let i=0;i<n;i++){
     const a=Math.random()*TAU,v=(.6+Math.random()*1.4)*size,s=new T.Sprite(new T.SpriteMaterial({map:puffTex,color,transparent:true,depthWrite:false,opacity:.5}))
     s.position.set(p.x+Math.sin(a)*.2*size,p.y+.15,p.z+Math.cos(a)*.2*size);field.add(s)
     const life=.45+Math.random()*.35
     active.push({o:s,t:life,age:0,upd:(o,t,dt)=>{o.position.x+=Math.sin(a)*v*dt*(1-t);o.position.z+=Math.cos(a)*v*dt*(1-t);o.position.y+=dt*.5*size;o.scale.setScalar((.35+t*1.1)*size);o.material.opacity=.45*(1-t)}})
   }
 }
 function update(dt,project){
   for(const q of trails)q.step(dt)
   for(let {root,o} of shadows){o.visible=root.visible;o.position.copy(root.position);if(o.visible){o.position.y=.052+floor(o.position.x,o.position.z);o.material.opacity=1/(1+Math.max(0,root.position.y-o.position.y))}}
   for(let i=active.length-1;i>=0;i--){let q=active[i];q.age+=dt
     if(q.age>=q.t){field.remove(q.o);q.o.material.dispose();active.splice(i,1)}else q.upd(q.o,q.age/q.t,dt)
   }
   for(let i=texts.length-1;i>=0;i--){let q=texts[i];q.age+=dt;q.p.y+=dt*1.8
    if(q.age>.87){q.el.remove();texts.splice(i,1)}else{q.el.style.opacity=Math.min(1,3-q.age*3.5);project(q.el,q.p,0)}
   }
 }
 function dispose(){for(const q of [...trails])q.dispose();field.removeFromParent();field.traverse(o=>o.material?.dispose());shadowTex.dispose();puffTex.dispose();geometries.forEach(g=>g.dispose());texts.forEach(q=>q.el.remove())}
 return {update,beam,burst,wave,slash,shadow,number,decal,dispose,trail,dust}
}
