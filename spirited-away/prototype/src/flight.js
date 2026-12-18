import * as T from '../lib/three.module.js'
import {ribbon} from './ribbon.js'
import {createDragon} from './dragon.js'
import {createTraveler} from './people.js'
import {cels} from './paint.js'
import {PI,rng,V,group,box,cyl,oval,halo,clamp,obj,batch,line,paint,mix,fadeTex} from './art.js'


const {cos,sin,hypot,exp}=Math, TAU=2*PI
const glow=color=>new T.MeshBasicMaterial({color,fog:false})
const sparkle=glow(0xffefb8),amber=glow(0xffb063),mint=glow(0xaffff0)
const ramp=x=>{x=clamp(x);return x*x*(3-2*x)}
const damp=(a,b,s,dt)=>mix(a,b,1-exp(-s*dt))

// Flatten the distant scenery to a single vertex-coloured mesh per reach of
// the river. Lamps are painted separately so that they glow after sundown.
function scenery(g){
 const lights=group(),darks=group()
 for(const m of g.children.slice())(m.material.isMeshBasicMaterial?lights:darks).add(m)
 for(const p of [lights,darks]){
  if(!p.children.length)continue
  const mat=p===lights?new T.MeshBasicMaterial({vertexColors:true}):new T.MeshLambertMaterial({vertexColors:true})
  for(const m of p.children){
   const geo=m.geometry.clone(),color=m.material.color
   const tint=new T.BufferAttribute(new Float32Array(geo.attributes.position.count*3),3)
   for(let i=0;i<tint.count;i++)tint.setXYZ(i,color.r,color.g,color.b)
   geo.setAttribute('color',tint);m.geometry=geo;m.material=mat
  }
  batch(p,false)
  g.add(...p.children.slice())
 }
 return g
}


// The old footbridge stays below the lowest permitted flight path.
function footbridge(g,z){
 const beam=0xa7392b
 for(let i=-12;i<=12;i++){
  const x=i*.71,y=-5.17-.0072*x*x
  for(const side of [-1,1]){
   const depth=z+side*.89
   cyl(g,beam,x,y+.315,depth,.047,.72,.058,6)
   const rail=box(g,0xe76043,x,y+.585,depth,.74,.086,.099)
   rail.rotation.z=-.0144*x
   box(g,0x672924,x,y-.09,depth,.732,.28,.15).rotation.z=rail.rotation.z
   if(i%5===0){
    cyl(g,0x543f39,x,y-.9,depth,.128,2.06,.144,7)
    box(g,0x722722,x,y+.549,depth,.184,.97,.171)
    box(g,sparkle,x,y+.91,depth,.27,.324,.262)
    cyl(g,0x1d3543,x,y+1.131,depth,.029,.155,.31,4).rotation.y=PI/4
   }
  }
  box(g,0x774938,x,y,z,.705,.095,1.85).rotation.z=-.0144*x
 }
}

// Once the first memory returns, paper lanterns drift out from the banks.
// A third reach lifts them into the sky; the centre lane stays clear.
function procession(root){
 const r=rng(5192),lanterns=[]
 for(let i=0;i<3;i++){
  const g=group(root)
  for(let j=0;j<17;j++){
   const x=(j%2?1:-1)*(r()*4.8+1.2),z=-r()*22
   const y=-6.62
   box(g,0x723d2e,x,y-.163,z,.312,.064,.32)
   box(g,j%4?amber:sparkle,x,y,z,.218,.287,.228)
   box(g,0xd56b34,x,y+.145,z,.24,.02,.24)
   for(let k=0;k<4;k++)box(g,k%2?amber:0x8c7b4f,x+r()*.121-.061,-6.84,z+.2+k*.141,.183*r()+.03,.009,.047)
  }
  lanterns.push(scenery(g))
 }
 const rise=group(root)
 for(let i=0;i<68;i++){
  const x=(i%2?-1:1)*(7.07+r()*15.91),y=r()*10.48,z=-r()*48
  box(rise,i%3?sparkle:amber,x,y,z,.194,.287,.214)
  box(rise,0xcd5a35,x,y-.156,z,.225,.029,.228)
 }
 scenery(rise)
 return (score,progress,t)=>{
  for(let i=0;i<lanterns.length;i++){
   const g=lanterns[i];g.visible=score>=1
   g.position.set(.16*sin(t+i),.026*sin(t*1.98+i),(progress*1.01+22*i+40)%66-40)
  }
  rise.visible=score>=2
  rise.position.set(.16*sin(.75*t),-8+Math.min(10,Math.max(0,(progress-114)*.24))+.24*sin(t*.94),0)
 }
}

function river(root){
 const r=rng(583),banks=[],clouds=[],drift=procession(root)
 const moon=group(root,-26,13,-88)
 oval(moon,glow(0xfff3cd),0,0,0,5.38,5.38,5.38)
 halo(moon,0,0,6,31,'#d3eeff',.56)
 const far=group(root)
 for(let i=-15;i<=15;i++){
  const x=i*8.2,h=r()*9+5
  oval(far,0x344e63,x,-13,-89+r()*8,15+r()*7,h,9)
  oval(far,0x223e56,x,-15,-57+r()*5,11+r()*5,h*.93,8)
 }
 scenery(far)
 const shine=new T.DirectionalLight(0xb9e4ff,1.34)
 shine.position.set(6,12,7);root.add(shine)
 // Broken silver-blue and amber strokes, like reflections of the lanterns.
 const water=paint(768,1024,(c,w,h)=>{
  const grad=c.createLinearGradient(0,0,w,0)
  for(const [x,tint] of [[0,'#142f48'],[.31,'#1e5360'],[.52,'#377683'],[.74,'#235467'],[1,'#132c41']])grad.addColorStop(x,tint)
  c.fillStyle=grad;c.fillRect(0,0,w,h)
  for(let i=0;i<6800;i++){
   const y=r()*h,x=r()*w
   c.fillStyle=r()>.47?'#74bcc3':'#122846'
   c.globalAlpha=r()*.43
   c.fillRect(x,y,1+48*r()**3,.4+r()*2)
  }
  for(let j=0;j<19;j++){
   const cx=j%2?145:605,cy=r()*h
   for(let i=0;i<33;i++){
    c.fillStyle='#ffcb7e';c.globalAlpha=.12+r()*.42
    c.fillRect(cx+r()*40-20,cy+r()*61,1+r()**2*24,.5+r()*2)
   }
  }
 })
 water.wrapT=T.RepeatWrapping;water.repeat.y=4
 const channel=obj(root,new T.PlaneGeometry(24,116),new T.MeshBasicMaterial({map:water}),0,-6.86,-41,false)
 channel.rotation.x=-PI/2
 const roof=0x203646,timber=0x623d35
 function house(g,x,y,z){
  const w=2.2+r()*1.7,h=1.8+r()*1.06
  box(g,0x87584b,x,y+h*.4,z,w,h*1.2,2.26)
  box(g,timber,x,y+h*.57,z,w+.13,.11,2.35)
  box(g,timber,x,y+.04,z,w+.27,.146,2.49)
  for(const a of [-1,1]){
   box(g,roof,x+a*w*.403,y-.72,z+.888,.119,1.711,.128)
   box(g,0x392d32,x+a*w*.466,y+h*.485,z+1.164,.093,h,.077)
   cyl(g,timber,x+a*w*.501,y+h+.258,z,.71,.044,.71,3).rotation.set(PI/2,0,PI/2)
  }
  for(const dy of [.36,.78]){
   for(let j=-2;j<3;j++)box(g,r()>.3?amber:sparkle,x+j*w*.171,y+dy*h,z+1.14,w*.124,h*.162,.018)
   for(let j=-1;j<=1;j++)box(g,amber,x-Math.sign(x)*w*.505,y+dy*h,z+j*.56,.03,h*.162,.36)
  }
  for(const s of [-1,1]){
   const cover=box(g,roof,x,y+h+.35,z+s*.718,w+.8,.153,1.71)
   cover.rotation.x=s*.544
   box(g,timber,x,y+h-.05,z+s*1.43,w+.76,.12,.085)
  }
  box(g,roof,x,y+h+.789,z,w+.94,.139,.208)
  if(r()>.48)box(g,roof,x+w*.201,y+h+.73,z+.46,.38,1.07,.39)
 }
 for(let i=0;i<4;i++){
  const g=group(root)
  for(const s of [-1,1]){
   for(let j=0;j<8;j++){
    const z=-j*3.25,shore=10.51+1.1*sin((i*8+j)*PI/8)
    const x=s*(shore+r()*.78),h=r()*2
    oval(g,0x2a4b57,x,-8.32,z,4.27,3.37+h*.62,3.94)
    oval(g,0x264758,x+s*(5+r()*3),-8.2,z,6.9,5.2+h*2.8,6.87)
    if(j%3===1)house(g,x,-5.01+h*.54,z)
    if(j%2===0)house(g,x+7*s,-3+r()*2,z)
    for(let k=0;k<6;k++){
     const off=k<3?-.78+r()*3.93:r()*12+5.68,cx=x+s*off,cy=off<4?-5.76:-4.56,cz=z+3*r(),ht=(off<4?2:4.12)+r()**2*4.3
     for(let a=0;a<2;a++)cyl(g,a?0x295752:0x193c43,cx,cy+ht*(.29+.28*a),cz,0,ht*(.93-.24*a),ht*(.241-.061*a),7)
    }
   }
   // Vermilion shrine gates with paired lamps overlooking the water.
   if(i%2===(s<0?0:1)){
    const x=8.7*s,y=-3.89,z=-8.35
    for(const a of [-1,1]){
     cyl(g,0xbd4832,x+1.43*a,y-.45,z,.132,5.11,.201,8)
     box(g,0xa83927,x+1.43*a,y-2.07,z,.44,.82,.44)
     oval(g,amber,x+a,y+.43,z,.226,.391,.203)
    }
    box(g,0xd05136,x,y+.92,z,4.1,.158,.234)
    box(g,0xb34526,x,y+1.74,z,4.71,.315,.316)
    box(g,roof,x,y+2,z,5.08,.219,.52)
    box(g,timber,x,y+1.35,z,.566,.85,.383)
   }
  }
  if(i===3)footbridge(g,-14)
  banks.push(scenery(g))
 }
 for(let i=0;i<22;i++){
  const m=halo(root,(r()-.5)*60,-6+r()*3.7,0,7+r()*19,'#b1dbe2',.17)
  m.scale.y*=.22;clouds.push([m,r()*96])
 }
 const dust=new T.BufferGeometry(),sparks=new Float32Array(1800)
 for(let i=0;i<sparks.length;i+=3){sparks[i]=r()*60-30;sparks[i+1]=r()*18-6;sparks[i+2]=-r()*55}
 dust.setAttribute('position',new T.BufferAttribute(sparks,3))
 const points=new T.Points(dust,new T.PointsMaterial({color:0xfff3b4,size:.039,transparent:true,opacity:.85}))
 points.frustumCulled=false;root.add(points)
 return (progress,t,score)=>{
  drift(score,progress,t)
  water.offset.y=progress/29
  for(let i=0;i<banks.length;i++)banks[i].position.z=(i*26+progress+62)%104-62
  for(const [m,p] of clouds)m.position.z=(progress*.72+p)%96-83
  points.position.z=progress%55
  for(let i=2;i<sparks.length;i+=3)if(sparks[i]+points.position.z>7)sparks[i]-=55;else if(sparks[i]+points.position.z< -48)sparks[i]+=55
  dust.attributes.position.needsUpdate=true
  points.material.opacity=.75+.19*sin(t*2.7)
  shine.intensity=1.34+score*.095
 }
}


// A heron travels just ahead of the rider. Its bank and head turn point to
// the same branch as the controls, even if the player orbits the camera.
function guide(root){
 const bird=group(root),white=glow(0xfff7d5),wings=[]
 const body=group(bird)
 oval(body,white,0,.01,0,.108,.112,.308)
 line(body,white,[0,0,-.16],[0,.157,-.39],.07,.04)
 oval(body,white,0,.165,-.39,.059,.069,.092)
 line(body,amber,[0,.16,-.45],[0,.14,-.616],.034,.002)
 for(const s of [-1,1])line(body,white,[0,0,.094],[.059*s,-.061,.42],.074,.011)
 batch(body,false)
 for(const s of [-1,1]){
  const wing=group(bird,.051*s,.061,0)
  const part=oval(wing,white,s*.241,0,-.059,.282,.033,.14)
  part.rotation.y=s*.2
  for(let j=0;j<6;j++){
   const tip=oval(wing,white,s*(.297+.062*j),.016,-.07+.038*j,.343-j*.022,.024,.048)
   tip.rotation.y=-s*(.22+j*.101)
  }
  batch(wing,false);wings.push(wing)
 }
 halo(bird,0,0,0,1.65,'#d6ffff',.48)
 return (dt,t,tx,ty,x,y,boost,side)=>{
  const p=bird.position
  const dx=clamp((tx-x)*.65,-2.78,2.78),dy=clamp((ty-y)*.72,-1.9,2.1)
  const speed=dt>0?7:1e5,d=dt||1
  p.set(damp(p.x,x+dx+side*(1.52-.34*Math.abs(dx)),speed,d),damp(p.y,y+dy+.92+.057*sin(t*4),speed,d),-5.09-.26*sin(t*1.9))
  bird.rotation.set(.14*dy,-.217*dx,-.18*dx)
  for(let i=0;i<2;i++)wings[i].rotation.z=(i?1:-1)*(.27+.60*sin(t*7.82))
  bird.scale.setScalar(boost?.94:.83)
 }
}

// The three roundels recall the lost shoe, the water that carried the child,
// and the river. They are drawn here in vector paths, then textured once.
function emblem(n){
 const icon=paint(256,256,c=>{
  c.translate(128,128);c.lineWidth=8;c.lineCap='round';c.lineJoin='round'
  function path(d,tint,fill=false){
   const p=new Path2D(d)
   if(fill){c.fillStyle=tint;c.fill(p)}
   else{c.strokeStyle=tint;c.stroke(p)}
  }
  if(n===0){
   c.rotate(-.31)
   const shape='M-94 21 Q-98 -19 -40 -20 L-7 -55 Q28 -31 53 -48 Q83 -71 91 -36 L96 33 Q21 56 -75 44 Q-102 41 -94 21 Z'
   path(shape,'#ffad4e',true);path(shape,'#fff6bd')
   path('M-91 22 Q17 40 94 17 M-43 -20 L-24 -3 M-20 -36 L-1 -19','#fff7e9')
  }else if(n===1){
   path('M0 -102 C-22 -54 -83 -13 -58 40 C-42 91 44 90 59 40 C76 0 46 -35 0 -102Z','#76dbe9',true)
   path('M-40 11 Q-46 42 -15 54 M-72 44 C-173 66 -60 110 42 92 Q140 75 78 48','#f9ffe1')
  }else{
   path('M-64 -86 C97 -77 -94 -22 8 -13 C165 8 -56 42 35 105 L-61 84 C-122 24 149 24 -15 4 Q-89 -12 -15 -57 Q-3 -72 -64 -86Z','#bcfffb',true)
   path('M25 -68 C-12 -24 88 -40 83 12 M-90 52 Q-83 35 -52 28','#fff8ba')
  }
 })
 return new T.Sprite(new T.SpriteMaterial({map:icon,transparent:true,depthWrite:false,fog:false}))
}

function marks(root){
 const gates=[]
 for(let n=0;n<4;n++){
  const g=group(root),rim=group(g),gold=n===1||n===3
  const lamp=gold?0xffd384:0x92fff0,light=glow(lamp)
  if(n<2){
   const lantern=group(g)
   oval(lantern,light,0,0,0,.274,.396,.28)
   for(const s of [-1,1]){
    cyl(lantern,sparkle,0,s*.36,0,.188,.075,.188)
    for(let j=1;j<4;j++)obj(lantern,new T.TorusGeometry(.275*Math.sqrt(1-j*j/16),.008,5,16),sparkle,0,s*.099*j,0).rotation.x=PI/2
   }
   line(lantern,light,[0,-.385,0],[0,-.661,0],.017,.061)
   batch(lantern,false)
  }else if(n===2){
   const plume=group(g)
   line(plume,sparkle,[-.44,-.48,0],[.46,.59,0],.025,.013)
   for(let k=0;k<6;k++)for(const s of [-1,1]){
    const petal=oval(plume,light,-.25+k*.104+s*.106,-.18+k*.119-.011*s,0,.079,.193,.025)
    petal.rotation.z=s===1?-1.02:-.24
   }
   batch(plume,false)
  }
  for(const [rad,width,arc] of [[1,.017,1],[1.074,.009,.37]]){
   obj(rim,new T.TorusGeometry(rad,width,5,64,TAU*arc),light)
   if(arc<1)obj(rim,new T.TorusGeometry(rad,width,5,32,TAU*arc),light).rotation.z=PI
  }
  for(let j=0;j<16;j++){
   const a=j*PI/8
   obj(rim,new T.OctahedronGeometry(1),sparkle,1.037*sin(a),1.037*cos(a),0).scale.set(.029,j%4?.039:.105,.029)
  }
  batch(rim,false)
  const bloom=halo(g,0,0,0,3.36,lamp,.77)
  gates.push({g,rim,bloom})
 }
 const icons=[0,1,2].map(n=>{const m=emblem(n);gates[3].g.add(m);m.scale.set(1.61,1.61,1);m.renderOrder=5;return m})
 return (options,index,z,radius,score,t)=>{
  for(const {g} of gates)g.visible=false
  for(const [i,{x,y,id}] of options.entries()){
   const {g,rim,bloom}=gates[id]
   g.visible=true;g.position.set(x,y,z)
   rim.scale.setScalar(radius);rim.rotation.z=t*(id===1?-.55:.41)
   bloom.material.opacity=(i===index?.59:.38)+.11*sin(t*3.47)
  }
  for(let j=0;j<icons.length;j++)icons[j].visible=j===score
 }
}

// Two light currents show the fork ahead. Points move through the curve,
// tracking the rider at the near end and each lantern at the far end.
function current(root,color){
 const n=52,geo=new T.BufferGeometry(),a=new T.BufferAttribute(new Float32Array(n*3),3)
 geo.setAttribute('position',a)
 const mat=new T.PointsMaterial({map:fadeTex,blending:T.AdditiveBlending,color,size:.21,transparent:true,depthWrite:false,fog:false})
 const dust=new T.Points(geo,mat);dust.frustumCulled=false;root.add(dust)
 return (t,x,y,p,z,lit)=>{
  dust.visible=!!p
  if(!p)return
  mat.opacity=lit?.97:.54
  for(let j=0;j<n;j++){
   const u=(j+1+t*9.6)%n/n,amp=sin(PI*u),angle=j*2.399+t
   const h=ramp(u*1.24)
   a.setXYZ(j,mix(x,p.x,h)+amp*(.249*cos(angle)+.7*sin(u*TAU)),
    mix(y+.4,p.y,u)+amp*(.443+.254*sin(angle)),mix(-2.05,z,u))
  }
  a.needsUpdate=true
 }
}

// A passing eddy rolls up dark sediment and ochre leaves. A hit slows the
// dragon briefly. Its crossing plane is separate from all pickups.
function eddy(root){
 const wind=group(root),dark=group(wind),leaves=group(wind)
 for(let j=0;j<10;j++){
  const a=j*TAU/10
  oval(dark,j%3?0x3e2e4c:0x62455f,.79*sin(a),.5*cos(a),.2*sin(4*a),.71+.13*cos(3*a),.55,.81)
 }
 oval(dark,0x372848,0,0,0,1.07,1,.98)
 batch(dark,false)
 for(let j=0;j<23;j++){
  const a=j*TAU/23
  const leaf=oval(leaves,j%3?amber:sparkle,1.39*cos(a),1.13*sin(a),.61*cos(a*2),.127,.029,.042)
  leaf.rotation.z=a+PI/2
 }
 batch(leaves,false)
 return (p,z,t)=>{
  wind.visible=!!p
  if(!p)return
  wind.position.set(p.x,p.y,z)
  dark.rotation.z=.13*sin(t*3);leaves.rotation.z=t*1.16
 }
}

function scatter(root){
 const geom=new T.BufferGeometry(),n=90,points=new T.BufferAttribute(new Float32Array(n*3),3)
 geom.setAttribute('position',points)
 const m=new T.PointsMaterial({map:fadeTex,color:0xffedb0,size:.175,transparent:true,depthWrite:false,blending:T.AdditiveBlending})
 const spray=new T.Points(geom,m);spray.frustumCulled=false;spray.visible=false;root.add(spray)
 let age=2
 return {
  start(x,y,bad){
   age=0;spray.position.set(x,y,-1.7);m.color.set(bad?0xff9676:0xffeba3)
  },
  update(dt){
   age+=dt;spray.visible=age<1.45
   if(!spray.visible)return
   m.opacity=1-ramp(age/1.45)
   for(let i=0;i<n;i++){
    const a=2.4*i,d=(1-exp(-age*4))*(.7+2.72*(.5+.5*sin(i*7.33)))
    points.setXYZ(i,d*cos(a),d*sin(a)+.75*age,age*(3.1+2.7*sin(i*5.63)))
   }
   points.needsUpdate=true
  },
  clear(){age=2;spray.visible=false}
 }
}


// In each memory, choose either lantern. The two routes have distinct
// altitudes, turns, hazards and endpoints; both lead to the same memory.
// Values are relative to the river, in metres. The head crosses at z=-1.55.
const segments=[
 {fork:[[-2.87,1.55],[3.08,-1.22]],plume:[[-.58,-1.6],[.93,2.26]],memory:[[-3.63,.76],[3.62,1.31]],name:'掉进水里的鞋'},
 {fork:[[-3.89,-1.81],[3.57,2.32]],plume:[[1.19,1.58],[-1.35,-1.19]],memory:[[3.91,-1.39],[-3.83,1.9]],name:'托起我的浪花'},
 {fork:[[-2.54,2.24],[2.95,-1.82]],plume:[[-4.28,-1.14],[4.23,2.39]],memory:[[1.89,2.57],[-1.98,.98]],name:'记忆中的那条河'}
]
const point=([x,y],id)=>({x,y,id})
const lengths=[16.9,19.6,20.8]

export function createFlight(){
 const root=group(),body=group(root),dragon=createDragon(),girl=createTraveler()
 body.add(dragon.root,girl.root);cels(body)
 const braid=ribbon(girl)
 girl.root.position.set(0,-.10,0);girl.root.rotation.y=PI
 girl.root.userData.setExpression('surprised',.54)
 const torso=girl.root.getObjectByName('上身')
 const tail=girl.root.getObjectByName('马尾'),head=girl.root.getObjectByName('头部')
 const arms=torso.children.filter(j=>j.name==='肩')
 const legs=girl.root.getObjectByName('重心').children.filter(j=>j.name==='髋')
 const mouse=group(body,.29,.415,.284)
 oval(mouse,0xb5a8a4,0,.081,0,.068,.082,.077)
 oval(mouse,0xc5b5a4,0,.147,-.031,.07,.062,.059)
 for(const s of [-1,1]){
  oval(mouse,0xcb9898,s*.061,.19,-.028,.028,.034,.029)
  oval(mouse,0x3d302b,s*.053,.153,-.068,.008,.009,.007)
 }
 oval(mouse,0x353445,0,.239,0,.027,.034,.022)
 for(const s of [-1,1])oval(mouse,0x52505c,.041*s,.26,0,.03,.012,.025)

 batch(mouse,false)
 const flow=river(root),egret=guide(root),marksAt=marks(root),storm=eddy(root),spray=scatter(root)
 const streams=[current(root,0x99fff0),current(root,0xffcc7c)]
 const target=V()
 let plumes,score,leg,branch,focus,z,radius,options,hazard,hz,misses,tailwind,progress,x,y,vx,vy
 let launched,gust,stumble,notice,noticeTime,speed,lookX,lookY
 let shield,wind,clear,record=0
 try{const n=Number(localStorage.getItem('kohaku.wind.8'));if(Number.isSafeInteger(n)&&n>0)record=n}catch{}
 function note(message,seconds=1.25){
  notice=message;noticeTime=seconds
 }
 function enter(next,retry=false){
  leg=next
  if(!retry)misses=0
  hazard=null;hz=0;focus=0
  if(score===3){options=[];return}
  const route=segments[score]
  if(leg===0){
   options=route.fork.map(point)
   focus=distanceTo(options[1])+.12<distanceTo(options[0])?1:0
  }else{
   const p=point((leg===1?route.plume:route.memory)[branch],leg+1)
   options=[p]
   // Before the feather the eddy occupies the old heading. In the last
   // two runs another eddy guards the inside of the final turn.
   if(!retry&&(leg===1||score>0)){
    const dx=p.x-x,dy=p.y-y,len=hypot(dx,dy)||1
    hazard={x:clamp(p.x-3.55*dx/len,-4.7,4.7),y:clamp(p.y-3.55*dy/len,-2.05,2.92)}
    if(hypot(p.x-hazard.x,p.y-hazard.y)<2.45)hazard.x=p.x>0?p.x-3.43:p.x+3.43
   }
  }
  const span=retry?13.65:lengths[leg]+.71*score
  z=-1.55-span;hz=-1.55-span*.64
  radius=(leg===2?(tailwind?2.07:1.6):leg===1?1.47:1.59)+Math.min(2,misses)*.31
 }
 function distanceTo(p){return hypot(p.x-x,p.y-y)}
 function reset(){
  shield=false;wind=0;clear=true
  plumes=score=branch=progress=x=y=vx=vy=gust=stumble=lookX=lookY=noticeTime=0
  speed=4.75;launched=false;notice='';tailwind=false;spray.clear()
  enter(0);girl.root.userData.setExpression('surprised',.54)
 }
 function finish(){
  shield=false;wind=0
  score=3;tailwind=false;noticeTime=stumble=gust=0;enter(0)
  girl.root.userData.setExpression('smile',.92)
 }
 function sound(name){api.sound?.(name,score/3)}
 function resolve(){
  if(leg===0)focus=Number(distanceTo(options[1])<distanceTo(options[0]))
  const p=options[focus],got=distanceTo(p)<=radius
  if(!got&&leg!==1){
   if(leg===2)clear=false
   misses++;stumble=.44;note(leg===0?'河灯又飘来了':'光环又出现了')
   sound('miss');enter(leg,true);return
  }
  if(got)spray.start(x,y,false)
  if(leg===0){
   branch=focus;gust=.78;shield=!branch;clear=true
   note(branch?'金灯 · 无伤穿环加分':'青灯 · 可挡一次逆风',1.25)
   sound('bell');enter(1)
  }else if(leg===1){
   tailwind=got
   if(got){plumes++;wind+=50;gust=2.75;note('顺风 +50 · 光环扩大',1.38);sound('bell')}
   else note('跟紧白鹭',.89)
   enter(2)
  }else{
   const value=100+(clear?(branch?100:40):0)
   wind+=value
   score++;tailwind=shield=false;gust=.42;stumble=0
   if(score===3&&wind>record){
    record=wind
    try{localStorage.setItem('kohaku.wind.8',String(record))}catch{}
   }
   note(segments[score-1].name+' +'+value,1.8);sound('ok')
   girl.root.userData.setExpression('smile',.63+score*.11)
   enter(0)
  }
 }
 function steer(dt,dx,dy,boost){
  // The first fork waits for input so that reading the controls or taking
  // a photograph cannot award the chapter without a single flight action.
  if(!launched){
   if(hypot(dx,dy)<.055&&!boost&&!api.done)return
   launched=true
  }
  noticeTime-=dt;stumble=Math.max(0,stumble-dt);gust=Math.max(0,gust-dt)
  const p=options[focus]
  // Let the player coast into a nearby catch. If a lantern is missed
  // repeatedly, the current will tow them in once they release the controls.
  const assist=p?Math.max(.19*ramp((z+8)/5)*(1-ramp((distanceTo(p)-.6)/1.7)),
                           clamp((misses-1)*.55)):0
  const tx=p?p.x-x:0,ty=p?p.y-y:0
  const ax=assist*(1-Math.abs(dx)),ay=assist*(1-Math.abs(dy))
  vx=damp(vx,dx*4.85+ax*clamp(tx*3,-5,5),12,dt)
  vy=damp(vy,dy*3.75+ay*clamp(ty*3,-4,4),12,dt)
  x=clamp(x+vx*dt,-5.34,5.34);y=clamp(y+vy*dt,-2.54,3.34)
  if(options.length===2&&distanceTo(options[1-focus])+.48<distanceTo(options[focus]))focus=1-focus
  const pace=(boost?7.72:4.75)+(gust>0?1.8:0)
  speed=damp(speed,pace*(stumble>0?.49:1),6,dt)
  const step=speed*dt;progress+=step
  if(!options.length)return
  z+=step;hz+=step
  if(hazard&&hz>=-1.55){
   if(hypot((x-hazard.x)/1.42,(y-hazard.y)/1.09)<1){
    if(shield){
     shield=false;note('青灯护航 · 挡下逆风',1.23);sound('bell');spray.start(x,y,false)
    }else{
     clear=false;stumble=1.26;gust=0
     vx+=(hazard.x>x?-1:1)*2.4;vy+=1.38
     note('逆风 · 先稳住',1.23);sound('miss');spray.start(x,y,true)
    }
   }
   hazard=null
  }
  if(z>=-1.55)resolve()
 }
 function fly(dt,t,dx,dy,boost,cam,feet,yaw,pitch,distance){
  // Substeps keep keyboard, touch and low frame rates on the same side of
  // the crossing plane. The dragon and GPU buffers are updated only once.
  const count=Math.max(1,Math.ceil(dt*45))
  for(let j=0;j<count;j++)steer(dt/count,clamp(dx,-1,1),clamp(dy,-1,1),boost)
  const p=options[focus]||{x:x+.8*sin(t),y:y+.86}
  const turn=stumble*.076*sin(t*15)
  flow(progress,t,score);egret(dt,t,p.x,p.y,x,y,gust>0,(leg===0?focus:branch)?1:-1)
  marksAt(options,focus,z,radius,score,t);storm(hazard,hz,t);spray.update(dt)
  for(let j=0;j<2;j++){
   const dest=leg===0?options[j]:j===branch?options[0]:null
   streams[j](t,x,y,dest,z,leg!==0||focus===j)
  }

  body.position.set(x,y+.087*Math.sin(t*2.5),0)
  body.rotation.set(.032*vy,-.044*vx,-.072*vx+turn)
  dragon.update(t,1)
  braid(t,true);girl.update(t,0,'sit')
  torso.rotation.x=.262+.046*Math.sin(t*2.51)
  torso.rotation.z=-vx*.016
  torso.rotation.x+=.014*(speed-4.75)
  head.rotation.set(-.202,.12*sin(1.4*t)-.038*(p.x-x),0)
  tail.rotation.x=1.34+.14*sin(4*t)+.037*(speed-4.75)
  for(const l of legs){l.position.x=.115*Math.sign(l.position.x);l.rotation.x=-.627;l.rotation.z=.45*Math.sign(l.position.x)}
  for(const arm of arms){arm.rotation.x=-.766;arm.rotation.z=.301*Math.sign(arm.position.x);arm.getObjectByName('肘').rotation.x=-.28}

  feet.copy(body.position)
  const az=clamp(yaw,-1.56,1.56),d=clamp(distance,3.72,9.02)
  cam.position.set(x*.79+sin(az)*d,y*.80+2.06-pitch*3.6,d*cos(az))
  cam.fov=56.5+(speed-4.75)*.71
  const look=(z< -5?.155:.107)*(1-.47*Math.abs(sin(az)))
  lookX=damp(lookX,(p.x-x)*look,5,dt)
  lookY=damp(lookY,(p.y-y)*look,5,dt)
  target.set(x*.9+lookX,y*.92+.42+lookY,-1.54)
  cam.lookAt(target)
 }
 const api={root,fly,reset,finish,sound:null,get plumes(){return plumes},get score(){return score},get done(){return score===3},
  get wind(){return wind},get record(){return record},
  get direction(){
   const p=options[focus]
   if(!p)return '保持航向'
   const dx=p.x-x,dy=p.y-y
   const key=hypot(dx,dy)<.92?'保持航向':[(Math.abs(dx)<.55?'':dx>0?'向右':'向左'),(Math.abs(dy)<.52?'':dy>0?'上升':'下降')].filter(Boolean).join(' ')
   return ['选河灯','追风羽','穿光环'][leg]+' · '+key
  },
  get instruction(){
   if(score===3)return '本次 '+wind+' 分　·　最佳 '+record+' 分　·　风羽 '+plumes+'/3'
   if(noticeTime>0)return notice+'　'+['任选一盏河灯','绕开紫云，追风羽','穿过记忆光环'][leg]
   if(misses>1)return '松开方向，白鹭会引你靠近'
   if(leg===0)return '方向键或摇杆飞行　·　青灯护航，金灯冲分'
   if(leg===1)return '绕开紫云，拾风羽能扩大光环'
   return '穿过光环，按住 Shift 或「飞」加速'
  }
 }
 reset()
 return api
}

