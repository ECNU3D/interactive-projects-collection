import * as T from '../lib/three.module.js'
import {createRegattaSea} from './regattaSea.js'
import {PI,group,paint,fadeTex,clamp,mix,rng} from './art.js'
import {boats} from './regattaRules.js'

const {sin,cos}=Math
// Coloured paper facets share a single draw call. The paper models are
// deliberately unlit, like small cutouts against the painted sea.
function paperModel(){
 const p=[],c=[]
 function face(color,...corners){
  const rgb=new T.Color(color)
  for(let j=2;j<corners.length;j++){
   p.push(...corners[0],...corners[j-1],...corners[j])
   for(let i=0;i<3;i++)c.push(rgb.r,rgb.g,rgb.b)
  }
 }
 function ring(color,x,y,z,r,h,top=r,sides=12){
  const pt=(i,a,b)=>[x+sin(i*PI*2/sides)*a,y+b,z+cos(i*PI*2/sides)*a]
  for(let i=0;i<sides;i++){
   face(Array.isArray(color)?color[i%color.length]:color,pt(i,r,0),pt(i+1,r,0),pt(i+1,top,h),pt(i,top,h))
   face(Array.isArray(color)?color[0]:color,[x,y+h,z],pt(i,top,h),pt(i+1,top,h))
  }
 }
 function mesh(){
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(c,3))
  return new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}))
 }
 return {face,ring,mesh}
}
function boatModel(index,ghost=false){
 const g=group(),{face,ring,mesh}=paperModel()
 const ink=ghost?'#3aa2ba':boats[index].color
 const deep=new T.Color(ink).multiplyScalar(.51)
 const gold='#ffc35f',paper='#fff7d9'
 // Keel and folds, rolled over the painted paper's white reverse.
 for(const s of [-1,1]){
  const a=[0,.58,-1.48],b=[s*.72,.47,.32],c=[0,.6,1.25],d=[s*.49,.04,.44],e=[0,.04,.88],f=[0,.05,-.85]
  face(s>0?ink:deep,a,b,d,f)
  face(s>0?deep:ink,b,c,e,d)
  face(paper,a,b,[0,.16,.12])
  face('#dca575',b,c,[0,.16,.12])
  face('#ffedd0',b,c,[s*.23,.51,.13])
  face(ink,a,[s*.48,.57,.12],[0,.31,.48])
  face(gold,b,c,[s*.68,.39,.34])
  face(gold,a,b,[s*.68,.39,.34])
  // A darker folded hem and a double row of glints on the hull.
  face(deep,[0,.52,-1.43],[s*.70,.409,.31],[s*.68,.34,.30],[0,.435,-1.35])
  face(deep,[s*.675,.36,.36],[0,.477,1.185],[0,.412,1.145],[s*.638,.306,.356])
  for(let j=0;j<4;j++){
   const z=-.41+j*.24,x=s*(.44+.4*z)
   face(gold,[x,.22,z],[x+s*.038,.28,z+.06],[x+s*.049,.22,z+.12],[x+s*.014,.16,z+.06])
  }
  face('#fff4ce',[0,.72,-.67],[s*.52,.59,.26],[0,.47,.75])
 }
 ring('#653c42',0,.23,0,.035,1.71,.028,7)
 ring(gold,0,1.93,0,.052,.1,.025)
 // A curved, pleated fan sail and gold insignia.
 function pt(u,v){
  const x=(u-.5)*(1.48-v*.52)
  return [x,.65+v*1.12+.15*(u-.5)*(v+.4),.08-.26*sin(u*PI)-.08*sin(v*PI)+x*.22]
 }
 for(let i=0;i<8;i++)for(let j=0;j<6;j++){
  const u=i/8,v=j/6,U=u+.125,w=v+1/6
  const color=j===0||i===0||i===7?i%2?ink:deep:i%2?paper:'#f9dfac'
  face(color,pt(u,v),pt(U,v),pt(U,w),pt(u,w))
  const p=pt(u,v),q=pt(U,v);p[2]+=.005;q[2]+=.005
  face('#bc8953',p,q,pt(U,v+.01),pt(u,v+.01))
 }
 for(let i=0;i<32;i++){
  const disc=(j,r)=>[sin(j*PI/16)*r,1.30+cos(j*PI/16)*r,-.113+sin(j*PI/16)*r*.22]
  face(ink,[0,1.30,-.113],disc(i,.234),disc(i+1,.234))
 }
 for(let i=0;i<5;i++){
  const leaf=(j,r)=>[sin(j*PI*.4)*r,1.3+cos(j*PI*.4)*r,-.092+sin(j*PI*.4)*r*.22]
  face(gold,leaf(i-.48,.045),leaf(i-.2,.14),leaf(i,.175),leaf(i+.2,.14),leaf(i+.48,.045))
 }
 face(ink,[0,2,0],[0,1.8,0],[-.69,1.86,.2],[-.51,1.96,.11],[-.66,2.07,.14])
 const hull=mesh();g.add(hull)
 if(ghost){hull.material.transparent=true;hull.material.opacity=.36;hull.material.depthWrite=false}
 return g
}
function reflection(){
 const mat=new T.ShaderMaterial({
  uniforms:{time:{value:0}},side:T.DoubleSide,transparent:true,depthWrite:false,
  vertexShader:`
   uniform float time;
   attribute vec3 color;
   varying vec3 paint;
   varying float depth;
   void main(){
    vec4 p=modelMatrix*vec4(position,1.);
    depth=p.y; paint=sqrt(color);
    p.y=-p.y;
    p.x+=sin(time*2.1+p.y*13.)*.032;
    gl_Position=projectionMatrix*viewMatrix*p;
   }`,
  fragmentShader:`
   uniform float time;
   varying vec3 paint;
   varying float depth;
   void main(){
    float streak=sin(gl_FragCoord.y*1.36+sin(gl_FragCoord.x*.08)+time*2.);
    float a=(.26+.15*streak)*(1.-smoothstep(.0,1.89,depth));
    gl_FragColor=vec4(mix(paint,vec3(.16,.3,.51),.48),a);
   }`
 })
 mat.forceSinglePass=true
 return mat
}
function buoy(kind){
 const g=group(),{face,ring,mesh}=paperModel()
 const rock=kind==='rock',gold=kind==='gold'
 if(rock){
  const tones=['#49304d','#322842','#552e47','#1f2138','#694056']
  for(const [x,z,y,r] of [[.54,.14,.8,.59],[-.13,-.3,1.52,.95],[-.78,.28,.56,.52]]){
   ring(tones,x,.01,z,r,y*.79,r*.66,5)
   ring(['#78455c','#653847','#964150','#5e334e'],x,.01+y*.79,z,r*.66,y*.21,.21,5)
  }
  for(const s of [-1,1])face('#ff6651',[-.56*s,1.1,.92],[-.44*s,1.26,.92],[.56*s,.38,.92],[.44*s,.22,.92])
 }else{
  const dark=gold?'#8a4224':'#15487f',edge=gold?'#ff8a1d':'#039ad2'
  const light=gold?'#fff494':'#8fffff'
  ring(dark,0,.32,0,.36,.13,.36)
  const parts=gold?[[.43,.34],[.57,.53],[.78,.61],[1.18,.61],[1.4,.51],[1.53,.34]]:[[.4,.2],[.96,.74],[1.62,.21]]
  for(let i=1;i<parts.length;i++){
   const [y,r]=parts[i-1],[h,R]=parts[i]
   ring([light,light,edge,light,light,edge],0,y,0,r,h-y,R,12)
   if(gold)ring('#ffb340',0,y,0,r+.012,.024,r+.012)
  }
  ring(dark,0,1.54,0,.34,.12,.3);ring(edge,0,1.66,0,.28,.09,.04)
  for(let i=0;i<4;i++){
   const pt=(a,r)=>[r*sin(a*PI/2),.975+r*cos(a*PI/2),.7]
   face(dark,pt(i-.5,.105),pt(i,.31),pt(i+.5,.105),[0,.975,.7])
  }
  const glow=new T.Sprite(new T.SpriteMaterial({map:fadeTex,color:gold?'#ff9a12':'#0bf6ff',opacity:.78,blending:T.AdditiveBlending,depthWrite:false}))
  glow.scale.setScalar(3.7);glow.position.set(0,1,-.32);g.add(glow)
 }
 // A reflection and concentric ripples anchor the marker to its lane.
 const color=rock?'#ff4b48':gold?'#ffda66':'#51fcff'
 for(let i=0;i<2;i++){
  const r=(rock?1.36:1.08)+i*.18
  const m=new T.Mesh(new T.RingGeometry(r-.078+i*.05,r,36),new T.MeshBasicMaterial({color,transparent:true,opacity:i?.45:.94,depthWrite:false}))
  m.rotation.x=-PI/2;m.position.y=.04;g.add(m)
 }
 const patch=new T.Mesh(new T.PlaneGeometry(2.7,4.2),new T.MeshBasicMaterial({map:fadeTex,color,transparent:true,opacity:.68,depthWrite:false}))
 patch.rotation.x=-PI/2;patch.position.set(0,.027,.92);g.add(patch)
 g.add(mesh())
 return g
}
function wakeMap(){
 return paint(512,512,c=>{
  const r=rng(833)
  for(const sign of [-1,1])for(let j=0;j<280;j++){
   const x=sign*(23+r()*31),a=r()*506,b=a+r()*74,t=x*3+sign*r()*45
   c.beginPath()
   for(let i=a;i<=b;i+=2){
    const k=i/512
    c.lineTo(256+x+k*t+sin(k*65+x)*3+r()*6,i)
   }
   c.strokeStyle='rgba(255,255,255,'+(.035+r()*.57)*(1-a/512)+')'
   c.lineWidth=1+r()*4;c.stroke()
  }
 })
}
function finishGate(){
 const g=group(),{ring,mesh,face}=paperModel()
 for(const s of [-1,1]){
  ring('#ac3930',s*6.1,0,0,.28,6.45,.18)
  ring('#522e32',s*6.1,0,0,.35,1.42,.31)
  ring('#ffd383',s*6.1,5.2,0,.26,.25,.26)
 }
 for(let i=-10;i<10;i++){
  const y=x=>5.25+x*x*.008
  const a=i*.61,b=a+.61
  face(i%2?'#ffe6a1':'#d03033',[a,y(i),0],[b,y(i+1),0],[(a+b)/2,y(i)-.86,0])
 }
 g.add(mesh())
 const tex=paint(512,128,c=>{
  c.fillStyle='#833329';c.fillRect(0,0,512,128);c.fillStyle='#ffedbe'
  c.textAlign='center';c.font='bold 89px KaiTi,serif';c.fillText('终   点',256,97)
 })
 const title=new T.Mesh(new T.PlaneGeometry(4,1),new T.MeshBasicMaterial({map:tex}))
 title.position.set(0,5.95,.1);g.add(title)
 return g
}

export function regattaView(renderer){
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(52,1,.1,420)
 const sea=createRegattaSea(scene),boats3D=boats.map((_,i)=>boatModel(i)),ghost=boatModel(0,true)
 const mirror=new T.Mesh(boats3D[0].children[0].geometry,reflection())
 scene.add(mirror)
 const gate=finishGate(),pool={},wake=new T.Mesh(new T.PlaneGeometry(5.6,6),new T.MeshBasicMaterial({map:wakeMap(),transparent:true,depthWrite:false,opacity:.86}))
 wake.rotation.x=-PI/2
 const shade=new T.Mesh(new T.PlaneGeometry(2.5,4),new T.MeshBasicMaterial({map:fadeTex,color:'#152338',transparent:true,opacity:.8,depthWrite:false}))
 shade.rotation.x=-PI/2
 const ripples=new T.Mesh(new T.RingGeometry(1.16,1.18,60),new T.MeshBasicMaterial({color:0xfff4ca,transparent:true,opacity:.5,depthWrite:false,side:T.DoubleSide}))
 ripples.rotation.x=-PI/2
 scene.add(...boats3D,gate,ghost,wake,shade,ripples)
 for(const type of ['blue','gold','rock'])pool[type]=[buoy(type)]
 const {face,mesh}=paperModel()
 for(const x of [-6,-2,2,6])for(let i=0;i<20;i++){
  const z=8-i*4,d=Math.abs(x)===6?.06:.035
  face('#fffae6',[x-d,.024,z],[x+d,.024,z],[x+d,.024,z-2.3],[x-d,.024,z-2.3])
 }
 const lanes=mesh();lanes.material.transparent=true;lanes.material.opacity=.44;lanes.material.depthWrite=false
 scene.add(lanes)
 const stars=Array.from({length:32},(_,i)=>{
  const dot=new T.Sprite(new T.SpriteMaterial({map:fadeTex,depthWrite:false,blending:T.AdditiveBlending}))
  scene.add(dot);return dot
 })
 let burst=null,accel=0,bank=0,lastX=0
 function flash(kind,x,time){
  if(!['gold','blue','guard','boost','hit'].includes(kind))return
  burst={x,time,color:{gold:0xffd052,blue:0x73faff,boost:0xc7feff,guard:0xa7ffe0,hit:0xff7766}[kind]}
 }
 function draw({track,v,other,time,dt,boat,preview,reduced}){
  const aspect=innerWidth/innerHeight,narrow=aspect<1.12
  const distance=preview?time*.77:v.distance,boost=!preview&&v.boost>0
  const wide=aspect>=1.24&&(innerWidth>=760||innerHeight<=510)
  cam.aspect=aspect
  sea.update({time,distance,theme:track.theme,aspect})
  const x=preview?wide?1.44:0:v.x,y=.074+.038*sin(time*3.3)
  const hull=boats3D[boat]
  boats3D.forEach(b=>b.visible=b===hull)
  if(preview||!v?.ticks){bank=accel=0;burst=null}
  const ease=1-Math.exp(-dt*11)
  bank=mix(bank,clamp((lastX-x)/Math.max(.01,dt)*.02,-.235,.235),ease)
  accel=mix(accel,boost?1:0,ease*.54)
  lastX=x
  hull.position.set(x,y,0)
  hull.rotation.set(.024*sin(time*2.1)+accel*.07,preview?-.86+.14*sin(time*.36):bank,bank*.81+.046*sin(time*2.36))
  const scale=preview&&wide?1.23:1
  hull.scale.setScalar(scale)
  mirror.visible=preview
  mirror.geometry=hull.children[0].geometry
  mirror.position.copy(hull.position);mirror.rotation.copy(hull.rotation);mirror.scale.copy(hull.scale)
  mirror.material.uniforms.time.value=time
  shade.position.set(x,.024,0)
  ripples.visible=preview
  ripples.position.set(x,.045,0)
  ripples.scale.setScalar((1.13+time*.34%1)*scale)
  ripples.material.opacity=(1-time*.34%1)*.65
  ghost.visible=!preview&&other&&!other.done
  if(ghost.visible){
   const lead=other.distance-v.distance
   ghost.visible=lead<66&&lead> -4
   ghost.position.set(other.x,.13,-lead)
   ghost.children[0].material.opacity=clamp((Math.hypot(lead,x-other.x)-.37)*.19,.04,.43)
  }
  lanes.visible=!preview;lanes.position.z=distance%4
  wake.visible=!preview&&v.speed>.5
  wake.position.set(x+bank*1.15,.055,2.58)
  wake.rotation.set(-PI/2,0,-bank*.9,'ZXY')
  wake.scale.set(1+sin(time*18)*.04+accel*.33,1+.085*sin(time*15),1)
  wake.material.color.set(boost?'#87fbff':'#fff9df')
  const used={gold:0,blue:0,rock:0}
  function item(type,lane,z){
   const i=used[type]++
   const arr=pool[type],obj=arr[i]??(arr[i]=arr[0].clone())
   if(!obj.parent)scene.add(obj)
   obj.visible=true;obj.position.set(lane*4,0,z)
   if(type!=='rock')obj.children.at(-1).position.y=.14*sin(time*2.56+lane+z*.084)
   obj.scale.setScalar((preview?.82:1)*clamp((z+71)/15,0,1))
  }
  if(!preview){
   for(let j=v.row;j<track.count;j++){
    const row=track.rows[j],z=distance-row.at
    if(z< -71)break
    row.cells.forEach((type,i)=>{if(type)item(type,i-1,z)})
   }
  }else{
   for(let i=0;i<12;i++)item(i%4===0?'blue':'gold',(i%2?-1:1)*(1.32+.19*sin(4*i)),1-3.52*i)
  }
  for(const type in pool)for(let i=used[type];i<pool[type].length;i++)pool[type][i].visible=false
  gate.visible=!preview&&track.length-distance<87
  gate.position.z=distance-track.length
  for(let i=0;i<stars.length;i++){
   const s=stars[i],a=i*2.4,age=burst?(time-burst.time)/.69:2
   const collect=i<20&&age<1
   s.visible=!preview&&!reduced&&(collect||boost)
   if(!s.visible)continue
   const t=collect?age:(time*1.45+i*.247)%1
   s.material.color.set(collect?burst.color:0xbafffe)
   s.material.opacity=1-t
   s.scale.setScalar((.22+i%4*.11)*(1-.44*t))
   if(collect)s.position.set(burst.x+cos(a)*(1+t*2),.34+(1-t)*t*(4+i%5),sin(a)*(1+t*2)+t)
   else s.position.set(x+cos(a)*(.92+t*2),.12+sin(t*PI)*(.37+i%4*.13),4*t)
  }
  const zoom=Math.max(1,.96/aspect)
  if(preview&&wide){
   cam.position.set(0,2.14,5.82);cam.lookAt(-.58,1,-1);cam.fov=50
  }else if(preview){
   const rise=clamp((790-innerHeight)/250)
   cam.position.set(0,2.05,8.35+rise*3);cam.lookAt(0,-1.12-2.27*rise,-1);cam.fov=57
  }else{
   const h=5.3*zoom,z=9*zoom
   const short=clamp((590-innerHeight)/238)
   cam.position.set(x*(narrow?.19:.077),h,z)
   cam.lookAt(x*.04,h-(.231+.058*short)*(z+10),-10)
   cam.fov=52+(narrow?7:0)+(reduced?0:accel*4)
  }
  cam.updateProjectionMatrix()
  renderer.shadowMap.enabled=false
  renderer.render(scene,cam)
 }
 function dispose(){
  sea.dispose()
  const resources=new Set()
  scene.traverse(o=>{
   if(o.geometry&&!o.isSprite)resources.add(o.geometry)
   if(o.material){
    resources.add(o.material)
    if(o.material.map&&o.material.map!==fadeTex)resources.add(o.material.map)
   }
  })
  resources.forEach(r=>r.dispose())
 }
 return {draw,flash,dispose}
}
