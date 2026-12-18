import * as T from 'three';
import {speedTrails} from './impact.js';
import {PI,TAU,clamp,group,mesh,star,glow,circle,batch,rod,box,link,ball,radial,canvasMap,panel,words} from './art.js';
import {shards,gateZ,floorHeight} from './street.js';

function prize(parent,size){
  const root=group(parent),obj=star(root,size),aura=glow(root,0,0,0,size*5);
  const twinkles=[];
  for(let i=0;i<4;i++){
    const s=group(root);
    const mat=new T.MeshBasicMaterial({color:i%2?0xffffff:0xffe236});
    box(s,mat,.076,.36,.076,0,0,0);box(s,mat,.28,.063,.068,0,0,0);
    twinkles.push(s);
  }
  function draw(t,loc,arena=false,yaw=0){
    root.position.set(loc.x,loc.y+(arena?0:Math.sin(t*3.7)*.09),loc.z);
    obj.rotation.order='YXZ';
    obj.rotation.y=arena?0:yaw+.36*Math.sin(t*2.5);
    obj.rotation.x=arena?-.66:0;
    obj.rotation.z=.2*Math.sin(4*t);
    for(let i=0;i<4;i++){
      const a=t*.92+i*1.571;
      twinkles[i].position.set(Math.sin(a)*size*1.41,Math.sin(a*3)*size,Math.cos(a)*size*1.36);
      twinkles[i].scale.setScalar((.6+.55*Math.sin(a*5.02))*size*1.55);
    }
    aura.material.opacity=.67+.22*Math.sin(4*t);
  }
  return {root,draw};
}
function giantClaw(parent){
  const base=group(parent),g=group(base),metal=0x193050,yellow=0xffad12;
  rod(g,metal,.086,15,0,7.9,0);
  rod(g,yellow,.26,.4,0,.55,0);
  rod(g,metal,.52,.21,0,.34,0,16);
  rod(g,yellow,.58,.36,0,.12,0,16,.81);
  rod(g,metal,.85,.18,0,-.14,0,16);
  for(let i=0;i<12;i++){
    const ring=group(g,0,0,0,i*TAU/12);
    box(ring,i%2?yellow:0xff5537,.2,.12,.06,0,-.14,.83);
  }
  batch(g);
  const arms=[];
  for(let i=0;i<3;i++){
    const limb=group(base,0,-.1,0,i*TAU/3);
    const arm=group(limb,0,0,.58);
    link(arm,yellow,.17,[0,0,0],[0,-.79,.61]);
    link(arm,metal,.156,[0,-.79,.61],[0,-1.42,.24]);
    link(arm,0xf3f6fe,.09,[0,-1.42,.24],[0,-1.54,-.08]);
    ball(arm,metal,0,-.79,.61,.246);
    rod(arm,yellow,.13,.51,0,-.79,.61).rotation.z=PI*.5;
    arms.push(batch(arm));
  }
  const warning=group(parent);
  const disc=circle(warning,0xff2028,2.1,0,.05,0,2.1,.32);
  circle(warning,0xff2d38,2.11,0,.052,0,.165);
  const inner=circle(warning,0xfffc7b,2.02,0,.055,0,.12);
  return function draw(m,t){
    const c=m?.claw;
    base.visible=!!c&&c.phase!=='idle';
    warning.visible=base.visible&&c.phase!=='carry';
    if(!base.visible)return;
    warning.position.set(c.x,0,c.z);
    disc.material.opacity=.26+.13*Math.sin(27*t);
    inner.scale.setScalar(c.phase==='warning'?1-c.progress:.13);
    const p=c.progress;
    const y=c.phase==='warning'?9-p*3:c.phase==='grab'?6-p*4.24:m.players[c.target].y+1.9;
    base.position.set(c.x,y,c.z);base.rotation.y=t*.8;
    for(const a of arms)a.rotation.x=c.phase==='carry'?.18:c.phase==='grab'?-.56+.72*p:-.56;
  }
}
// Feather both tails and the inner radius so a swing reads as a slash.
function slash(inner,outer){
  const verts=[],rgba=[],indices=[];
  for(let i=0;i<=32;i++){
    const t=i/32,a=PI*(.14+.72*t),weight=Math.sin(PI*t)**.74;
    const r=outer-(outer-inner)*weight;
    for(const [distance,opacity] of [[r,0],[r+(outer-r)*.79,.9],[outer,1]]){
      verts.push(Math.cos(a)*distance,Math.sin(a)*distance,0);
      rgba.push(1,1,1,weight*opacity);
    }
    if(i)for(let j=0;j<2;j++){
      const v=i*3+j;
      indices.push(v-3,v-2,v,v-2,v+1,v);
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(verts,3));
  g.setAttribute('color',new T.Float32BufferAttribute(rgba,4));
  g.setIndex(indices);return g;
}
// A cosmetic reward for finishing all three cup stages. Project the seal on
// the actual street surface and leave it behind while the player jumps.
export function championSeal(town){
  const art=canvasMap(512,512,c=>{
    c.translate(256,256);c.lineCap='round';
    c.shadowBlur=10;c.shadowColor='#ff9912';
    for(const [r,col,width] of [[196,'#ffbe18',6],[207,'#fff9c6',3],[220,'#ffdb34',8]]){
      c.strokeStyle=col;c.lineWidth=width;
      for(let i=0;i<6;i++){
        const a=i*PI/3;
        c.beginPath();c.arc(0,0,r,a+.14,a+PI/3-.14);c.stroke();
      }
    }
    for(let i=0;i<6;i++){
      c.rotate(PI/3);c.beginPath();
      for(let j=0;j<10;j++){
        const r=j%2?13:27;
        c.lineTo(Math.sin(j*PI/5)*r,-208-Math.cos(j*PI/5)*r);
      }
      c.closePath();c.fillStyle='#ffce27';c.fill();c.strokeStyle='#ffffde';c.lineWidth=3;c.stroke();
    }
  });
  const surface=new T.MeshBasicMaterial({map:art,transparent:true,depthWrite:false,side:T.DoubleSide});
  const seal=mesh(town,new T.PlaneGeometry(2.15,2.15),surface);
  seal.rotation.x=-PI/2;
  return (p,t,reduce)=>{
    seal.visible=!!p;
    if(!p)return;
    const y=floorHeight(p.x,p.z);
    seal.position.set(p.x,y+.032,p.z);
    seal.rotation.z=reduce?0:t*.45;
    surface.opacity=clamp(.98-(p.y-y)*.32);
  };
}
export function effects(scene,town){
  const slashBody=slash(.71,1.46),slashEdge=slash(1.36,1.50);
  const drop=radial(['#10213cec','#162d4cb0','#10234c61','#13224c00']);
  const marks=[0,1,2,3].map(i=>{
    const root=group(scene),team=i<2?0xf73c32:0x0060ff;
    const shadow=panel(root,new T.MeshBasicMaterial({map:drop,depthWrite:false,transparent:true}),1.86,1.51,0,.019,0,-PI/2);
    const ring=group(root);
    const rim=circle(ring,0xffffff,.84,0,.03,0,.16);
    circle(ring,team,.808,0,.036,0,.104);
    const shield=circle(ring,0xffee52,.96,0,.02,0,.064);
    const arrow=mesh(ring,new T.ConeGeometry(.14,.28,3),new T.MeshBasicMaterial({color:team}),0,.05,.99);
    arrow.rotation.x=PI/2;
    const tint=[0xffbf27,0x41ffbf,0xffef38,0xed94ff][i];
    const aura=glow(root,0,.7,0,3.5,tint);
    const trail=speedTrails(scene,tint);
    const armor=circle(ring,0x83faff,1.04,0,.042,0,.064);
    const rimLight=circle(root,0xffe842,1.1,0,0,0,.042);
    const arc=mesh(root,slashBody,new T.MeshBasicMaterial({color:0xffed68,vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide}));
    arc.rotation.x=PI/2;
    const edge=mesh(root,slashEdge,new T.MeshBasicMaterial({color:0xfffbde,vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide}));
    edge.rotation.x=PI/2;
    const streak=group(root);
    for(let j=0;j<6;j++){
      const o=box(streak,new T.MeshBasicMaterial({color:j%2?0xfff162:0xf0ffff}),.037,.037,1+Math.random(),j%2?.45:-.45,.22+.14*j,-1.1);
      o.rotation.y=(j%2?1:-1)*.082;
    }
    return function draw(p,m,active,t){
      trail(p,t);
      root.visible=!!p;
      if(!p)return;
      const ground=m?(!p.air?p.y:0):floorHeight(p.x,p.z);
      root.position.set(p.x,ground,p.z);root.rotation.y=p.yaw;
      ring.visible=!!m;rim.material.color.set(active?0xfff333:0xffffff);
      ring.scale.setScalar(active?1.15:1);
      shield.visible=p.shield>0;
      armor.visible=p.super&&!p.armorCd;
      armor.material.opacity=.82+.16*Math.sin(t*8);
      rimLight.visible=p.super&&p.speed>.65&&!p.air;
      if(rimLight.visible){
        const phase=(t*3.5)%1;
        rimLight.position.y=.09;
        rimLight.scale.setScalar(.48+phase*.60);
        rimLight.material.opacity=.62*(1-phase);
        rimLight.material.color.setHex(tint);
      }
      shadow.material.opacity=clamp(.92-(p.y-ground)*.19,.29,.94);
      aura.visible=p.super;aura.position.y=p.y-ground+.75;aura.material.opacity=.4+.1*Math.sin(t*12);
      arc.visible=edge.visible=p.attack>0&&p.attack<.92;
      if(arc.visible){
        const swing=clamp((.92-p.attack)/.56);
        const opacity=Math.sin(PI*swing);
        arc.position.y=edge.position.y=p.y-ground+(p.super?1.25:.88);
        arc.material.color.setHex(p.super?0xffab12:0xffec56);
        arc.material.opacity=opacity*(p.super?.74:.55);
        edge.material.opacity=opacity;
        arc.scale.setScalar(p.super?1.44:1.11);edge.scale.copy(arc.scale);
        arc.rotation.z=edge.rotation.z=(.42-swing)*2.07;
        arc.rotation.y=edge.rotation.y=.18*(1-swing);
      }
      streak.visible=p.dash>0;streak.position.y=p.y-ground;streak.scale.z=p.dash;
    }
  });
  const scraps=shards.map(s=>{
    const a=prize(town,.412);
    const ring=circle(town,0xffea42,.58,s.x,.04,s.z,.04);
    return {a,ring};
  });
  const portal=group(town,0,0,gateZ);
  circle(portal,0xffe027,2.08,0,.037,0,.15);
  circle(portal,0xffffff,1.84,0,.031,0,.05);
  const tile=canvasMap(512,136,c=>{
    c.beginPath();c.roundRect(5,5,502,126,46);c.fillStyle='#133358';c.fill();
    c.strokeStyle='white';c.lineWidth=9;c.stroke();
    words(c,'★  2V2 争夺赛',256,68,63,'#ffdd31');
  });
  const sign=panel(portal,tile,3.05,.81,0,2.44,0,0,true);
  const prizeStar=prize(scene,.68);
  const claw=giantClaw(scene);
  const particles=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial(),128);
  particles.frustumCulled=false;scene.add(particles);
  const dummy=new T.Object3D(),bits=[];
  function burst(x,y,z,paint=0xffd635,n=20){
    for(let i=0;i<n;i++){
      const angle=Math.random()*TAU,r=Math.random()*4.6;
      bits.push({x,y,z,color:new T.Color(i%3?paint:0xffffe4),vx:r*Math.sin(angle),vy:1.7+Math.random()*5,vz:r*Math.cos(angle),age:.4+Math.random()*.39});
    }
    if(bits.length>128)bits.splice(0,bits.length-128);
  }
  function update(dt,t,m,w,yaw){
    sign.visible=w.players[w.controlled].z>=gateZ-1.2;
    sign.position.y=2.49+Math.sin(t*3)*.09;
    if(!m)scraps.forEach(({a,ring},i)=>{
      a.root.visible=ring.visible=!w.obtained[i];
      if(a.root.visible){
        const s=shards[i];
        a.draw(t+i,i===1&&!w.broken?{...s,y:2.24}:s,false,yaw);
        ring.scale.setScalar(1+.15*Math.cos(t*4));
      }
    });
    prizeStar.root.visible=!!m;
    if(m)prizeStar.draw(t,m.star,true);
    claw(m,t);
    marks.forEach((draw,i)=>draw(m?m.players[i]:i===w.controlled?w.players[i]:null,m,m?.controlled===i||m?.versus&&m.rival===i,t));
    for(let i=bits.length-1;i>=0;i--){
      const o=bits[i];o.age-=dt;o.vy-=16*dt;
      o.x+=o.vx*dt;o.y+=o.vy*dt;o.z+=o.vz*dt;
      if(o.age<0||o.y<0)bits.splice(i,1);
    }
    bits.forEach((o,i)=>{
      dummy.rotation.set(i+t*7,t*5,i*3);dummy.position.set(o.x,o.y,o.z);
      dummy.scale.set(.084,.19,.096).multiplyScalar(clamp(o.age*3.5));
      dummy.updateMatrix();particles.setMatrixAt(i,dummy.matrix);particles.setColorAt(i,o.color);
    });
    particles.count=bits.length;particles.instanceMatrix.needsUpdate=true;
    if(particles.instanceColor)particles.instanceColor.needsUpdate=true;
  }
  return {burst,update,clear(){bits.length=0}};
}
// A separate stage keeps the original flip visible, even in tight alleys.
export function stage(world){
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(41,1,.05,50);
  scene.environment=world.environment;
  const key=new T.DirectionalLight(0xfff6e3,2.15);
  key.position.set(-2,4,6);scene.add(key,new T.HemisphereLight(0xffffff,0xc5dfff,1.8));
  const mat=new T.ShaderMaterial({depthWrite:false,depthTest:false,uniforms:{u:{value:0},hue:{value:0},aspect:{value:1}},
    vertexShader:'varying vec2 p;void main(){p=position.xy;gl_Position=vec4(p,1.,1.);}',
    fragmentShader:`varying vec2 p; uniform float u,hue,aspect;
    void main(){
      vec2 uv=p*vec2(aspect,1.);float a=atan(uv.y,uv.x);float r=length(uv);
      float ray=pow(abs(sin(38.*a+sin(a*13.+u*3.))),7.)*.36+pow(abs(sin(a*82.+u*2.)),15.)*.29;
      vec3 color=mix(vec3(.86,.075,.008),vec3(.002,.62,.37),hue);
      color=mix(vec3(.002,.025,.138),color,clamp(1.21-r*.82+ray,0.,1.));
      color+=vec3(1.,.72,.25)*((ray+.15)*(1.-smoothstep(.16,1.1,r))+.4*pow(max(0.,1.-r),2.)+.14*pow(max(0.,sin(25.*r-u*15.)),9.));
      gl_FragColor=vec4(color,1.);
      #include <colorspace_fragment>
    }`});
  const bg=mesh(scene,new T.PlaneGeometry(2,2),mat);bg.frustumCulled=false;bg.renderOrder=-99;
  return (renderer,actor,anim,aspect,dt)=>{
    const f=clamp(anim.elapsed/anim.duration);
    mat.uniforms.u.value=anim.elapsed;mat.uniforms.hue.value=anim.id;mat.uniforms.aspect.value=aspect;
    cam.aspect=aspect;cam.updateProjectionMatrix();
    const d=(3.15+.7*Math.sin(PI*f))*Math.max(1,.8/aspect);
    cam.position.set(Math.sin(TAU*f)*d*.26,1.46,d);cam.lookAt(0,1+Math.sin(PI*f)*.2,0);
    scene.add(actor.root);actor.root.position.set(0,0,0);actor.root.rotation.y=-.23*Math.sin(PI*f);
    actor.update(dt,{transform:f});renderer.render(scene,cam);world.add(actor.root);
  }
}
