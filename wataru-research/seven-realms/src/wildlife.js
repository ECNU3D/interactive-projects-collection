import * as T from 'three';

// Small animals move in bounded territories. Body parts are instanced by
// geometry, so another animal in a family adds no draw calls.
const {sin,cos,sqrt,abs,max,min,hypot,atan2,PI}=Math,TAU=2*PI;
const clamp=x=>min(1,max(0,x));
const colors=[
 ['#ce7643','#f4ce8b','#2bc4c5','#144775'],
 ['#b77a50','#f5e5c0','#78d846','#3a8669'],
 ['#ffab55','#eed797','#e44329','#653862'],
 ['#86b5d0','#ecf4ff','#579fff','#314f9f'],
 ['#b38a91','#e6d8ea','#fa8639','#88466c'],
 ['#de9f4b','#fff0db','#039fcd','#193f76'],
 ['#a15977','#ffcedb','#dc4079','#602450']
];
const cream='#fff5dc',brown='#4f2f36',ink='#15162a',pink='#f29293',gold='#ffca46',white='#ffffff';
const sides=[-1,1];
export function wildlife(scene,world,level,field){
 let seed=level*73061+938;
 const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const ground=world.ground,group=new T.Group();
 group.name='Wildlife';scene.add(group);
 const [doe,hare,bird,wing]=colors[level-1];
 const batches=[],mat=new T.MeshLambertMaterial({vertexColors:true,emissive:0x13111d});
 const base=[new T.IcosahedronGeometry(1,0),new T.SphereGeometry(1,8,6),new T.CylinderGeometry(.33,1,1,6)];
 const local=new T.Matrix4(),rotation=new T.Euler(),normalMat=new T.Matrix3(),v=new T.Vector3(),q=new T.Color();
 let xyz=[],normal=[],rgb=[];
 function shape(id,color,x,y,z,w,h,d,roll=0,pitch=0,yaw=0){
  let g=base[id],{position:p,normal:n}=g.attributes;
  local.makeRotationFromEuler(rotation.set(pitch,yaw,roll,'YXZ')).scale(v.set(w,h,d)).setPosition(x,y,z);
  normalMat.getNormalMatrix(local);q.set(color);
  for(let k=0;k<(g.index?.count||p.count);k++){
   let j=g.index?g.index.getX(k):k;
   v.fromBufferAttribute(p,j).applyMatrix4(local);xyz.push(v.x,v.y,v.z);
   v.fromBufferAttribute(n,j).applyMatrix3(normalMat).normalize();normal.push(v.x,v.y,v.z);
   rgb.push(q.r,q.g,q.b)
  }
 }
 const ball=(...a)=>shape(0,...a),round=(...a)=>shape(1,...a),tip=(...a)=>shape(2,...a);
 function instances(name,g,m,cap){
  const o=new T.InstancedMesh(g,m,cap);
  o.name=name;o.frustumCulled=false;o.count=0;
  o.instanceMatrix.setUsage(T.DynamicDrawUsage);
  group.add(o);batches.push(o);return o
 }
 function part(name,build,cap=80){
  xyz=[];normal=[];rgb=[];build();
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  geo.setAttribute('normal',new T.Float32BufferAttribute(normal,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  geo.computeBoundingSphere();
  return instances(name,geo,mat,cap)
 }
 function eyes(x,y,z,r){
  for(let side of sides){
   round(ink,x*side,y,z,r*.98,r*1.267,r*.811,0,0,side*.391);
   ball(white,x*side-.135*r,y+.423*r,z+.725*r,.405*r,.421*r,.314*r)
  }
 }
 const deerBody=part('Spotted deer',()=>{
  round(doe,0,.028,-.059,.359,.393,.66);
  ball(cream,0,-.101,-.022,.305,.299,.577);
  ball(doe,0,.26,.369,.272,.429,.239,0,.321);
  ball(cream,0,.282,.489,.176,.337,.159,0,.43);
  ball(cream,0,.19,-.652,.126,.189,.112,0,-.637);
  for(let side of sides)for(let j=0;j<6;j++){
   let z=-.477+j*.12,y=.14+.085*(j%2);
   let x=.353*sqrt(max(.03,1-((z+.06)/.663)**2-((y-.028)/.393)**2));
   ball(cream,x*side,y,z,.048,.047,.049)
  }
 });
 const deerHead=part('Deer · muzzle and antlers',()=>{
  round(doe,0,.136,.15,.375,.362,.354);
  round(cream,0,.048,.376,.219,.164,.253);
  round(ink,0,.096,.604,.107,.074,.068);
  eyes(.183,.181,.445,.069);
  for(let j of sides){
   ball(doe,.352*j,.345,.069,.126,.248,.087,-j*1.039);
   ball(pink,.367*j,.356,.121,.082,.185,.051,-j*1.063);
   tip(brown,.186*j,.543,.024,.064,.373,.063,-j*.378,-.194);
   tip(brown,.276*j,.637,.01,.045,.216,.043,-j*1.021);
   ball(gold,.265*j,.753,-.018,.053,.064,.053);
   ball(pink,.261*j,.089,.386,.063,.032,.051)
  }
  ball(cream,0,.309,.454,.054,.081,.039)
 });
 const hoof=part('Deer · hooves',()=>{
  ball(doe,0,-.116,0,.121,.241,.114);
  tip(doe,0,-.302,0,.092,.558,.1,PI);
  ball(brown,0,-.588,.019,.084,.118,.113)
 },176);
 const bunnyBody=part('Cotton tails',()=>{
  round(hare,0,.046,-.049,.253,.257,.329);
  for(let j of sides)round(hare,.14*j,.012,-.169,.136,.169,.162);
  round(cream,0,.004,.059,.204,.194,.21);
  ball(white,0,.109,-.338,.118,.113,.116)
 });
 const bunnyHead=part('Cotton tails · ears',()=>{
  for(let j of sides){
   ball(hare,.136*j,.355,.024,.092,.264,.092,-j*.248,-.142);
   ball(pink,.144*j,.372,.08,.05,.193,.055,-j*.271,-.154)
  }
  round(hare,0,.066,.061,.263,.255,.237);
  round(cream,0,.006,.201,.151,.103,.137);
  eyes(.128,.085,.267,.046);
  ball(brown,0,.036,.346,.042,.029,.022);
  for(let j of sides)ball(pink,.156*j,.012,.248,.051,.026,.029)
 });
 const rabbitLeg=part('Cotton tails · paws',()=>{
  ball(hare,0,-.043,0,.094,.146,.116);
  ball(cream,0,-.149,.057,.071,.058,.134,0,-.081)
 },176);
 const bluebird=part('Sunbirds',()=>{
  round(bird,0,0,0,.191,.188,.273);
  round(cream,0,-.021,.097,.183,.179,.198);
  round(bird,0,.167,.148,.206,.207,.189);
  eyes(.107,.188,.313,.039);
  tip(gold,0,.129,.353,.071,.181,.079,0,PI*.5);
  for(let j of sides){
   ball(wing,.059*j,.056,-.262,.077,.035,.229,0,.334,.28*j);
   ball(bird,.038*j,.338,.099,.037,.09,.038,-j*.487,-.755)
  }
 });
 const wings=sides.map(side=>part('Sunbirds · flight feathers',()=>{
  ball(wing,.165*side,0,-.034,.24,.063,.155,0,0,.35*side);
  for(let i=0;i<4;i++){
   const a=.225+i*.312;
   ball(i===0?cream:i===1?bird:wing,side*(.393-.061*i),0,-.067-.064*i,.223,.032,.062,0,0,side*a)
  }
 }));
 for(let g of base)g.dispose();
 const shadowMat=new T.MeshBasicMaterial({color:0x1a2439,transparent:true,depthWrite:false,opacity:.26,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-3});
 const floorGeo=new T.CircleGeometry(1,10);floorGeo.rotateX(-PI/2);
 const shade=instances('Paw prints',floorGeo,shadowMat,180);
 const root=new T.Matrix4(),child=new T.Matrix4(),final=new T.Matrix4();
 function emit(mesh,x=0,y=0,z=0,rx=0,rz=0,s=1){
  child.makeRotationFromEuler(rotation.set(rx,0,rz,'YXZ')).scale(v.setScalar(s)).setPosition(x,y,z);
  mesh.setMatrixAt(mesh.count++,final.multiplyMatrices(root,child))
 }
 const creatures=[],homes=[];
 const walls=[...(world.obstacles||[]),...(field?.blocks||[])];
 const postList=field?.posts||[];
 // Spatial hash shared by path tests and the herds. Distances are measured
 // from the real road edges, including the two extra mountain passes.
 const buckets=new Map();
 const key=(x,z)=>Math.floor(x/10)*128+Math.floor(z/10);
 function mark(x,z,r,obstacle){
  const minX=Math.floor((x-r)/10),maxX=Math.floor((x+r)/10);
  const minZ=Math.floor((z-r)/10),maxZ=Math.floor((z+r)/10);
  for(let u=minX;u<=maxX;u++)for(let v=minZ;v<=maxZ;v++){
   let k=u*128+v;if(!buckets.has(k))buckets.set(k,[]);buckets.get(k).push(obstacle)
  }
 }
 for(let w of walls)mark(w.x,w.z,w.r+1.03,{x:w.x,z:w.z,limit:w.r+.66});
 for(let p of postList)mark(p.x,p.z,58,{x:p.x,z:p.z,limit:57.5});
 for(let r of world.roads||[]){
  const {line,width}=r;
  for(let i=1;i<line.length;i++){
   const [x,z]=line[i-1],[u,v]=line[i];
   let dx=u-x,dz=v-z,d=hypot(dx,dz);
   mark(x,z,d+width*.5+1.33,{x,z,dx,dz,f:1/(d*d+.0001),limit:width*.5+.66})
  }
 }
 const nil=[];
 function valid(x,z,pad=0){
  let d=x*x+z*z;if(d<29*29||d>605*605||abs(x)<13&&z<-113)return false;
  for(let b of buckets.get(key(x,z))||nil){
   let dx=x-b.x,dz=z-b.z;
   if(b.f){
    const t=clamp((dx*b.dx+dz*b.dz)*b.f);dx-=b.dx*t;dz-=b.dz*t
   }
   if(dx*dx+dz*dz<(b.limit+pad)**2)return false
  }
  let y=ground(x,z);
  if(y<-.225)return false;
  return abs(ground(x+.55,z)-ground(x-.55,z))+abs(ground(x,z+.55)-ground(x,z-.55))<.826
 }
 // Place a few families by the river, then find more isolated clearings on
 // the far side of each village. No animation involves the village entrance.
 for(let i=0;i<75;i++){
  const outer=i>=12;
  let home,score=-Infinity;
  for(let n=0;n<79;n++){
   let a=(outer?(i-12)*2.39996:i*TAU/12)+.062*level+(random()-.5)*.62+PI;
   let r=outer?104+random()*481:36+random()*82;
   let x=r*sin(a),z=r*cos(a);
   if(!valid(x,z,.76)||homes.some(o=>(o.x-x)**2+(o.z-z)**2<38**2))continue;
   let grade=0;
   for(let j=0;j<8;j++){
    const u=x+cos(j*TAU/8)*3.1,v=z+sin(j*TAU/8)*3.1;
    if(valid(u,v))grade+=1.076;
    if(ground(u,v)<-.36)grade+=.242
   }
   grade+=random()*1.234+(!outer?.881-abs(r-47)*.053:0);
   if(grade>score){score=grade;home={x,z}}
  }
  if(!home)continue;
  homes.push(home);
  const species=i%3,count=species===0?3:4;
  for(let j=0;j<count;j++){
   let x=home.x,z=home.z,ready=j===0;
   for(let n=0;j&&n<36;n++){
    let a=random()*TAU,r=1.64+random()*2.11;
    x=home.x+sin(a)*r;z=home.z+cos(a)*r;
    if(valid(x,z)&&creatures.every(o=>(o.x-x)**2+(o.z-z)**2>1.263)){ready=true;break}
   }
   if(!ready)continue;
   let y=ground(x,z);
   creatures.push({x,z,y,groundY:y,birth:home,species,angle:random()*TAU,pace:0,flight:0,hop:0,
    scale:(j===0?1.079:.711+.249*random())*[1.03,1.51,1.392][species],
    seek:0,dx:0,dz:0,cooldown:random()*2,fright:0,phase:random()*TAU,step:random()*TAU})
  }
 }
 function choose(a,panic,px,pz){
  const hx=a.birth.x-a.x,hz=a.birth.z-a.z,home=hypot(hx,hz);
  const retreat=home>(panic?8.95:6.735);
  let goal=panic?atan2(a.x-px,a.z-pz):retreat?atan2(hx,hz):a.angle+(random()-.5)*4;
  let best=-Infinity,targetX=0,targetZ=0;
  const far=a.species===2?panic?7:2.9:panic?4.49:2.442;
  for(let i=0;i<14;i++){
   let angle=goal+(.388*(i%2?i:-i))+.214*(random()-.5),dx=sin(angle),dz=cos(angle);
   let gain=0;
   for(let d=.561;d<far+.49;d+=.567){
    let x=a.x+dx*d,z=a.z+dz*d;
    if(!valid(x,z)||(x-a.birth.x)**2+(z-a.birth.z)**2>116)break;
    gain=d
   }
   if(gain<.7)continue;
   let align=dx*hx+dz*hz;
   let weight=cos(angle-goal)*(panic?2.217:.734)+gain*.629+(retreat?.527:.068)*align;
   if(weight>best){
    best=weight;let d=gain*(panic?.96:.47+.475*random());
    targetX=dx*d;targetZ=dz*d
   }
   if(i>3&&gain>far*.87&&!retreat)break
  }
  a.dx=targetX;a.dz=targetZ;a.seek=hypot(targetX,targetZ);
  a.cooldown=panic?.16:.71+2.922*random()
 }
 function move(a,dt,time,p){
  const {species,scale}=a;
  const d=(a.x-p.x)**2+(a.z-p.z)**2+(a.y-(p.y||0))**2;
  if(d>58**2)return;
  const before=a.fright>0;
  if(d<(species===0?31:species===1?24:32))a.fright=1.49+.39*cos(a.phase);
  a.fright=max(0,a.fright-dt);
  let panic=a.fright>0;
  a.cooldown-=dt;
  if((panic&&!before)||a.seek<.075&&a.cooldown<=0)choose(a,panic,p.x,p.z);
  const active=a.seek>.074,bird=species===2;
  const target=active?(panic?bird?5.79:species===0?4.81:4.216:bird?1.192:.83):0;
  a.pace+=(target-a.pace)*(1-Math.exp(-dt*13));
  if(active){
   const vx=a.dx/a.seek,vz=a.dz/a.seek;
   const dir=atan2(vx,vz)-a.angle;
   a.angle+=atan2(sin(dir),cos(dir))*(1-Math.exp(-dt*(panic?19:9)));
   let amount=min(a.seek,dt*a.pace);
   const x=a.x+vx*amount,z=a.z+vz*amount;
   if(valid(x,z)){
    a.x=x;a.z=z;a.seek-=amount;a.dx-=vx*amount;a.dz-=vz*amount;
    a.groundY=ground(x,z);
    if(a.seek<.076)a.cooldown=panic?.04:1.631+random()*2.974
   }else{a.seek=0;a.cooldown=panic?.039:.66}
  }
  const stride=clamp(a.pace*.36);
  a.step+=dt*(8+a.pace*3.13+species*3);
  const t=time+a.phase,swing=sin(a.step),bob=max(0,swing);
  const graze=(.5+.5*sin(t*1.341))**2*(1-stride);
  let up=0,tilt=0;
  if(bird){
   const altitude=panic?3.886+.38*sin(t*2):active?.874+.442*cos(t*1.7):0;
   a.flight+=(altitude-a.flight)*(1-Math.exp(-dt*(panic?4:2.86)));
   up=a.flight;tilt=clamp(up)*.087*sin(4*t)
  }else{
   up=(species===1?.395*max(bob,.061):.147*abs(swing))*stride;
   const dx=.298*sin(a.angle),dz=.298*cos(a.angle);
   tilt=-atan2(ground(a.x+dx,a.z+dz)-ground(a.x-dx,a.z-dz),.596)
  }
  a.y=a.groundY+up;
  const high=(species===0?.731:species===1?.235:.195)+.009*sin(3*t);
  root.makeRotationFromEuler(rotation.set(tilt,a.angle,0,'YXZ')).scale(v.setScalar(scale)).setPosition(a.x,a.y+high*scale,a.z);
  if(species===0){
   emit(deerBody);emit(deerHead,0,.485-.143*graze,.485+.166*graze,.831*graze-.067+.079*sin(t*3.27));
   for(let j of sides)for(let i of sides)emit(hoof,.171*j,-.059,.351*i-.013,.723*stride*swing*j*i)
  }else if(species===1){
   emit(bunnyBody);emit(bunnyHead,0,.199-.066*graze,.192,.441*graze-.096+.125*sin(t*2.712),.067*sin(t*1.414));
   for(let j of sides)for(let i of sides)emit(rabbitLeg,.123*j,-.011,.148*i-.028,.929*stride*cos(a.step)*i,0,i>0?.819:1.078)
  }else{
   emit(bluebird);
   const lift=clamp(up*2),flutter=lift*.984*sin(t*25.634)-(1-lift)*1.179;
   emit(wings[0],-.119,.065,0,.057,-flutter);
   emit(wings[1],.119,.065,0,.057,flutter)
  }
  const r=scale*(species===0?.483:species===1?.246:.18)/(1+up*.367);
  const sx=atan2(ground(a.x+.28,a.z)-ground(a.x-.28,a.z),.56);
  const sz=-atan2(ground(a.x,a.z+.28)-ground(a.x,a.z-.28),.56);
  root.makeRotationFromEuler(rotation.set(sz,0,sx)).setPosition(a.x,a.groundY+.025,a.z);
  child.makeRotationY(a.angle).scale(v.set(r,1,r*1.533));
  shade.setMatrixAt(shade.count++,final.multiplyMatrices(root,child))
 }
 // Each firefly's entire movement is a vertex displacement. A single additive
 // pass draws the bright abdomen and a soft halo, including at twilight.
 const dots=[],seeds=[];
 for(let p of homes)for(let j=0;j<18;j++){
   let a=random()*TAU,d=random()*9,x=p.x+sin(a)*d,z=p.z+cos(a)*d;
   dots.push(x,max(ground(x,z),-.2)+.43+random()*2.117,z);seeds.push(random()*TAU)
 }
 const flashes=new T.BufferGeometry();
 flashes.setAttribute('position',new T.Float32BufferAttribute(dots,3));
 flashes.setAttribute('seed',new T.Float32BufferAttribute(seeds,1));
 const glow=new T.ShaderMaterial({
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  uniforms:{time:{value:0},glow:{value:0},light:{value:new T.Color(level===4||level===6?'#75fcff':'#fff270')}},
  vertexShader:`uniform float time;attribute float seed;varying float pulse;
   void main(){
    float t=time*.71+seed;
    vec3 p=position+vec3(.76*sin(t),.324*sin(1.93*t),.91*cos(t*.69+seed));
    vec4 eye=modelViewMatrix*vec4(p,1.);
    pulse=(.18+.82*pow(.5+.5*sin(seed+time*(2.+.091*seed)),3.))*(1.-smoothstep(12.,38.,-eye.z));
    gl_Position=projectionMatrix*eye;
    gl_PointSize=clamp(185./max(1.,-eye.z),2.,49.);
   }`,
  fragmentShader:`uniform vec3 light;uniform float glow;varying float pulse;
   void main(){
    float d=length(gl_PointCoord-.5)*2.;
    float a=1.-smoothstep(.07,.251,d)+.486*(1.-smoothstep(0.,1.,d));
    gl_FragColor=vec4(light,glow*pulse*a);
    #include <colorspace_fragment>
   }`
 });
 const fireflies=new T.Points(flashes,glow);fireflies.name='Evening fireflies';group.add(fireflies);
 function update(dt,time,p,hour=12){
  if(!p)return;
  dt=max(0,min(.097,dt));
  for(let o of batches)o.count=0;
  for(let a of creatures)move(a,dt,time,p);
  for(let o of batches){
   o.visible=o.count>0;
   if(o.visible)o.instanceMatrix.needsUpdate=true
  }
  const night=clamp(.53-sin((hour-6)*PI/12)*1.931);
  glow.uniforms.time.value=time;
  glow.uniforms.glow.value=night;
  fireflies.visible=night>.033
 }
 let done=false;
 return {update,dispose(){
  if(done)return;done=true;group.removeFromParent();
  for(let o of batches){o.geometry.dispose();o.dispose()}
  mat.dispose();shadowMat.dispose();flashes.dispose();glow.dispose();
  buckets.clear();homes.length=0;creatures.length=0
 }}
}

