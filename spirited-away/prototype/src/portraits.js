import * as T from '../lib/three.module.js'
import {PI,V,group,box,oval,line,cyl,plane,paint,patina,plaque,rng,batch} from './art.js'
import {createTraveler,createResident} from './people.js'
import {cels} from './paint.js'

// A separate, unscaled local frame for each of the four portrait lenses.
// The same character rig, costume geometry and face atlas are used in play.
const skin=0xffd1ad,light=0xffdab7,ink=0x8b5447
function stroke(g,c,r,points){
 const curve=new T.CatmullRomCurve3(points.map(p=>V(...p)))
 const m=new T.Mesh(new T.TubeGeometry(curve,14,r,5),new T.MeshLambertMaterial({color:c}))
 g.add(m);return m
}
function elbowPose(root,side,hinge,wrist){
 const arm=root.getObjectByName('上身').children.find(p=>p.name==='肩'&&Math.sign(p.position.x)===side)
 const forearm=arm.getObjectByName('肘')
 const hingePoint=arm.parent.worldToLocal(V(...hinge)).sub(arm.position)
 arm.scale.y=1
 arm.quaternion.setFromUnitVectors(V(0,-1,0),hingePoint.clone().normalize())
 arm.scale.y=hingePoint.length()/.21
 forearm.position.y=-.21
 const direction=arm.worldToLocal(V(...wrist)).sub(forearm.position)
 forearm.quaternion.setFromUnitVectors(V(0,-1,0),direction.clone().normalize())
 forearm.scale.y=direction.length()/.18
 return forearm
}
// Different hand shapes for each contact. Knuckles are a continuation of
// the palm, and finger tips follow the arc of the knuckles.
function palm(g,x,y,z){
 const p=group(g,x,y,z)
 oval(p,light,0,.03,0,.035,.045,.017)
 for(let i=0;i<4;i++){
  const u=(i-1.5),d=[.103,.128,.136,.127][i]
  const a=[u*.016,.05,0],b=[u*.021,d*.74,.002],c=[u*.024,d,.008]
  line(p,light,a,b,.0098,.0077);oval(p,light,...b,.0077,.009,.0077)
  line(p,light,b,c,.0077,.0061);oval(p,light,...c,.006,.007,.006)
 }
 line(p,light,[.019,.017,0],[.053,.044,.014],.015,.009)
 line(p,light,[.053,.044,.014],[.066,.061,.023], .009,.007)
 oval(p,light,.066,.061,.023,.007,.008,.007)
 stroke(p,ink,.00092,[[.026,.048,.011],[.011,.033,.017],[.009,.018,.016]])
 stroke(p,ink,.00078,[[-.021,.051,.009],[-.004,.049,.016],[.008,.046,.016]])
 p.rotation.z=.137;p.scale.set(.876,.946,.93)
}
// Open bell-shaped sleeve seen end-on, with a dark stitched return inside.
function wideSleeve(g){
 const points=[],indices=[],colors=[],N=36
 const rings=[
  [-.081,.97,.041,.041,.04,0xe06770],[-.109,.956,.095,.061,.084,0xee747e],
  [-.126,.902,.158,.075,.134,0xe56b72],[-.134,.862,.187,.083,.123,0xd65e69],
  [-.177,.871,.225,.057,.111,0xe96873],[-.178,.871,.226,.051,.103,0xa23a47],
  [-.167,.88,.178,.055,.096,0x872e40],[-.131,.891,.13,.01,.015,0x7a2736]
 ]
 for(const [k,[x,y,z,w,h,col]] of rings.entries()){
  for(let i=0;i<N;i++){
   const a=i*PI*2/N,m=Math.cos(a),s=Math.sin(a),fold=Math.cos(5*a)*.003
   const u=points.length/3
   points.push(x+m*(w+fold)-s*.008,y+s*h,z+m*(k>=4?.018:.006)-s*(k>=3?.018:.006))
   const c=new T.Color(col).multiplyScalar(.956+fold*5.3)
   colors.push(c.r,c.g,c.b)
   if(k){
    const v=k*N+(i+1)%N
    indices.push(u-N,v-N,v,u-N,v,u)
   }
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geo.setIndex(indices);geo.computeVertexNormals()
 g.add(new T.Mesh(geo,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})))
 stroke(g,0x9c454d,.0013,[[-.071,.969,.143],[-.063,.926,.172],[-.071,.882,.205],[-.098,.852,.211]])
 stroke(g,0xa7444e,.0012,[[-.202,.967,.207],[-.166,.955,.23],[-.142,.925,.242]])
 stroke(g,0xb04251,.0012,[[-.142,.95,.231],[-.119,.923,.228],[-.113,.886,.221]])
}
function door(g,root){
 root.userData.setExpression('smile',.43)
 root.rotation.y=.722
 root.position.set(.01,-.042,0)
 root.getObjectByName('马尾').rotation.set(.098,.613,-.05)
 root.getObjectByName('头部').rotation.set(.085,-.454,-.006)
 const arm=elbowPose(root,-1,[-.183,.839,.244],[-.191,1.025,.296])
 arm.children.find(m=>m.isMesh).visible=false
 arm.parent.children.find(m=>m.isMesh).visible=false
 wideSleeve(g)
 const gesture=group(g)
 line(gesture,skin,[-.183,.839,.244],[-.191,1.025,.296],.032,.019,18)
 oval(gesture,skin,-.183,.839,.244,.032,.036,.033)
 palm(gesture,-.191,1.019,.296)
 const reach=elbowPose(root,1,[.214,.938,-.095],[.354,.956,-.125])
 reach.parent.scale.x=.91
 reach.parent.scale.z=.94
 const latch=group(g,.363,.951,-.177)
 const metal=0xd5d7ce
 oval(latch,light,-.01,.009,.044,.039,.029,.024)
 box(latch,0x4e6063,0,-.047,-.022,.054,.149,.009)
 cyl(latch,metal,0,0,0,.039,.022,.04,24).rotation.x=PI/2
 line(latch,metal,[0,.001,.01],[.033,-.023,.05],.017,.021)
 oval(latch,metal,.035,-.022,.048,.034,.024,.023).rotation.z=.76
 oval(latch,0x273133,0,-.058,-.016,.008,.009,.004)
 box(latch,0x333635,0,-.071,-.016,.009,.02,.004)
 for(let i=0;i<4;i++){
  const x=.008*i
  line(latch,light,[-.026+x,.024-i*.006,.054],[.008+x,.016-i*.009,.06],.007,.007)
 }
 const set=group(g)
 box(set,patina('#748c89','plaster',18),0,1,-.229,.861,2.21,.048)
 box(set,patina('#50545a','plaster',19),0,1,-.324,5,3.4,.115)
 for(const s of [-1,1]){
  box(set,0x343b40,.426*s,1,-.205,.031,2.21,.025)
  box(set,0x798989,.427*s,1,-.184,.012,2.21,.023)
  box(set,0x596469,.462*s,1,-.178,.042,2.21,.043)
  box(set,0x8e9593,.438*s,1,-.157,.004,2.21,.004)
 }
 box(set,0x373d41,0,1.56,-.198,.298,.32,.023)
 box(set,0xb8d2ce,0,1.56,-.18,.267,.286,.023)
 const r=rng(19)
 for(let i=0;i<163;i++){
  const x=(r()-.5)*.827,y=.56+r()*1.05
  line(set,i%3?0x43575f:0x748184,[x,y,-.204],[x+.007*r(),y+r()*.032,-.204],.00034,.00005,4)
 }
 batch(set,false)
}
// Project the unoccupied left portion of each supplied still onto the
// surrounding hedge. Keep the people, hands, hair and near leaves in 3D.
const gardens={}
for(const id of [23,50]){
 const tex=new T.TextureLoader().load(GARDEN_STILLS[id])
 tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
 gardens[id]=tex
}
function garden(g,dim){
 const r=rng(dim?50:23),plants=group(g)
 const hedge=new T.MeshBasicMaterial({map:gardens[dim?50:23],side:T.DoubleSide})
 hedge.onBeforeCompile=s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
   // Mirror within the foliage strip only, never the figures to its right.
   vec2 st=vMapUv;
   float offset=st.x+.011*sin(st.y*13.4)+.006*cos(st.y*25.);
   st.x=.004+.391*(1.-abs(mod(offset/.391,2.)-1.));
   st.y+=.119*smoothstep(.389,.51,st.x)-.143*smoothstep(.63,.71,st.x);
   st.y=.005+.99*(1.-abs(mod(st.y,2.)-1.));
   diffuseColor *= texture2D(map,st);
  `)
 }
 const geo=new T.CylinderGeometry(1.52,1.52,2.75,92,1,true,PI*.297,1.406*PI)
 const tex=geo.attributes.uv
 for(let i=0;i<tex.count;i++){
  const th=(tex.getX(i)-.5)*1.406*PI
  tex.setXY(i,(dim?.44:.408)-th*(dim?.713:.727),.5+(tex.getY(i)-.5)*(dim?3:2.94))
 }
 const mesh=new T.Mesh(geo,hedge)
 mesh.position.set(0,1.168,0);g.add(mesh)
 for(let i=0;i<45;i++){
  const x=r()*3.7-1.85,y=.42+r()*1.48,z=-.53-r()*.53
  if(Math.abs(x)<.32&&y>1.01)continue
  const bush=group(plants,x,y,z)
  bush.scale.setScalar(.35+r()*.54)
  bush.rotation.z=r()*.83-.43
  const stem=dim?0x465b31:0x80a94a
  line(bush,stem,[0,0,0],[.009,.123,.025],.0014,.0004,4)
  for(let j=0;j<7;j++){
   const s=j%2?1:-1
   const col=(dim?[0x879151,0x385433,0x566439]:[0xbad475,0x80ac55,0xe3e998,0x90b65b])[j%(dim?3:4)]
   const leaf=oval(bush,col,.016*s,.033+j*.014,.012,.009,.021,.003)
   leaf.rotation.set(r()-.5,r()-.5,s*.97)
  }
  if(!dim&&r()<.44){
   for(let j=0;j<5;j++){
    const a=j*2*PI/5
    oval(bush,j%2?0xec9aca:0xd476af,.009+Math.cos(a)*.01,.124+Math.sin(a)*.01,.03,.011,.013,.009)
   }
  }
 }
 batch(plants,false)
}
function rice(g,root){
 root.rotation.y=-1.012
 root.position.set(.051,-.020,0)
 root.getObjectByName('马尾').rotation.x=-.26
 root.getObjectByName('马尾').scale.set(1,.925,.81)
 root.getObjectByName('头部').rotation.set(.053,-.566,.01)
 root.userData.setExpression('sad',1)
 const food=group(g,-.176,.961,.044)
 oval(food,0xf3eed5,0,0,0,.046,.043,.041)
 const r=rng(232)
 for(let i=0;i<115;i++){
  const a=r()*6.283,b=r()*2-1,d=Math.sqrt(1-b*b)
  oval(food,i%3?0xfff7db:0xece7d6,.046*Math.sin(a)*d,.042*b,.041*Math.cos(a)*d,.005,.006,.004).rotation.z=r()*3
 }
 batch(food,false)
 for(const s of [-1,1]){
  elbowPose(root,s,[-.062,.781,s*.113],[-.162,.925,.044+s*.039])
  const hand=group(g,-.16,.95,.049+s*.044)
  hand.rotation.z=.39
  oval(hand,skin,0,.004,0,.034,.063,.024)
  for(let i=0;i<4;i++){
   const x=.014*(i-1.5),y=.068-Math.abs(i-1.8)*.006
   line(hand,light,[x,.021,0],[x,y,-s*.008],.009,.007)
   oval(hand,light,x,y,-s*.008,.007,.008,.008)
  }
 }
 const head=root.getObjectByName('头部')
 for(const s of [-1,1])for(const [x,y,z,w,h] of [[.057,-.035,.119,.007,.014],[.056,-.077,.116,.005,.008],[.05,-.113,.103,.008,.013],[.026,-.143,.093,.006,.015]]){
  const drop=group(head,x*s,y,z+.001)
  drop.scale.setScalar(1.19)
  drop.rotation.z=-.138
  const water=new T.MeshBasicMaterial({color:0xc0dae0,transparent:true,opacity:.61,depthWrite:false})
  oval(drop,water,0,0,0,w,h,w)
  oval(drop,new T.MeshBasicMaterial({color:0xfffff6}),w*.69*s,h*.37,.002,w*.32,h*.31,.0026)
 }
 garden(g,false)
}
function summerSky(g){
 const brush=paint(1536,740,(c,w,h)=>{
  const r=rng(1994)
  const blue=c.createLinearGradient(0,0,0,h)
  blue.addColorStop(0,'#007eb9');blue.addColorStop(.43,'#009edc');blue.addColorStop(1,'#aededd')
  c.fillStyle=blue;c.fillRect(0,0,w,h)
  // Scumble along the lit side of the cloud, leaving the lower edge blue.
  for(const [x,y,a,b] of [[1110,215,267,169],[933,278,130,111],[1302,261,163,117],[863,365,138,46],[1045,351,214,56]]){
   for(let j=0;j<780;j++){
    const t=2*PI*r(),f=Math.sqrt(r())
    const dx=x+a*f*Math.cos(t),dy=y+b*f*Math.sin(t)
    const light=.5-(dy-y)/b*.46
    c.fillStyle=light>.49?'#fffcf0':light>.24?'#dcebf0':'#adc9dc'
    c.globalAlpha=.1+r()*.26
    c.beginPath();c.ellipse(dx,dy,11+r()*19,5+r()*14,0,0,PI*2);c.fill()
   }
  }
  c.globalAlpha=.42
  for(let i=0;i<2800;i++){
   const x=300+r()*1176,y=465+Math.sin(x*.018)*31+r()*48
   c.fillStyle=['#64865d','#42845f','#286b55','#849f6e'][i%4]
   c.beginPath();c.ellipse(x,y,3+r()*11,4+r()*16,0,0,PI*2);c.fill()
  }
 })
 brush.wrapS=brush.wrapT=T.MirroredRepeatWrapping
 brush.repeat.set(3,3);brush.offset.set(-1,-1)
 plane(g,new T.MeshBasicMaterial({map:brush,fog:false}),0,2.13,-7.7,34.92,16.41)
}
// Plaster gables, the fired-clay tea sign and the repeating wave of pantiles.
function pediment(g,a,h,z,plaster){
 const groupRoof=group(g,a,h,z)
 const front=new T.Shape()
 front.moveTo(-.563,0);front.lineTo(.563,0);front.lineTo(0,.306);front.closePath()
 const face=new T.Mesh(new T.ShapeGeometry(front),new T.MeshLambertMaterial({color:plaster}))
 groupRoof.add(face)
 for(const s of [-1,1]){
  line(groupRoof,0x45484c,[0,.314,.005],[s*.596,-.017,.005],.026)
  line(groupRoof,0xa2aa97,[0,.343,.004],[s*.62,-.006,.004],.016)
  for(let j=0;j<15;j++){
   const x=(j+.23)/15
   line(groupRoof,j%3?0x616562:0x83827b,[s*x*.58,.34-x*.326,.026],[s*x*.58,.34-x*.326,-.632],.017,.017,6)
   oval(groupRoof,0x47484b,s*x*.58,.34-x*.326,.026,.013,.013,.012)
  }
 }
 for(let j=0;j<3;j++)oval(groupRoof,0x53585a,.027*(j-1),.346+(j===1?.019:0),.022,.022,.024,.024)
}
function goodbye(g,root){
 summerSky(g)
 const friend=createResident(1).root
 g.add(friend)
 friend.position.set(.316,-.117,0);friend.rotation.y=-.991
 friend.getObjectByName('头部').rotation.set(.236,-.388,.012)
 root.position.set(-.203,-.036,0);root.rotation.y=1.04
 root.getObjectByName('上身').rotation.x=.047
 root.getObjectByName('头部').rotation.set(-.172,.414,.034)
 root.userData.setExpression('surprised',.398)
 const grip=[-.05,.692,.017]
 root.getObjectByName('马尾').rotation.x=.053
 elbowPose(root,1,[-.106,.796,-.096],grip)
 elbowPose(friend,-1,[.134,.739,-.063],grip)
 elbowPose(friend,1,[.453,.759,.118],[.45,.575,.15])
 elbowPose(root,-1,[-.333,.756,.17],[-.271,.59,.178])
 oval(g,skin,...grip,.052,.043,.049)
 for(let i=0;i<4;i++){
  line(g,light,[-.082+i*.014,.711,.056],[-.073+i*.014,.676,.063],.009,.008)
 }
 const town=group(g),r=rng(49)
 town.rotation.y=-.295;town.position.x=-.724
 for(let i=0;i<18;i++){
  const x=(i-8)*.914,h=.81+r()*.43-(i===8?.187:0),z=-2.41-r()*.94
  box(town,[0xc9a387,0xeeceaf,0xe0cca5,0xf2dad4][i%4],x,h/2-.51,z,.936,h+1.02,.511)
  for(let j=-1;j<=1;j++){
   box(town,0x69584b,x+j*.27,h-.237,z+.263,.182,.252,.016)
   box(town,0xb8ccc8,x+j*.27,h-.237,z+.274,.146,.227,.007)
   box(town,0x88785a,x+j*.27,h-.237,z+.282,.011,.229,.01)
   box(town,0x665847,x+j*.27,h-.371,z+.283,.207,.023,.046)
  }
  pediment(town,x,h-.03,z+.391,0xe2c292)
  for(const s of [-1,1]){
   box(town,0x565454,x+s*.264,h+.11,z,.611,.055,.741).rotation.z=-s*.396
   line(town,0xafa693,[x,h+.236,z+.368],[x+s*.544,h+.007,z+.368],.022)
  }
 }
 for(let i=0;i<43;i++)oval(town,[0x678759,0x789664,0x729269][i%3],(r()-.5)*12,.914,-4.11,.45,.24+r()*.38,.31)
 box(town,0x89825c,0,-.092,-2.63,16,.156,4.41)
 const tea=group(town,-.505,-.062,-1.811)
 box(tea,patina('#be815e','stone',49),0,.39,0,1.01,.826,.71)
 for(const s of [-1,1]){
  box(tea,0x626955,.271*s,.88,.005,.647,.06,.794).rotation.z=-s*.493
  line(tea,0x595b50,[0,1.045,.397],[.563*s,.746,.397],.026)
 }
 pediment(tea,0,.794,.403,0xbd805d)
 plaque(tea,'茶',0,.677,.425,.385,.34,'#b67b59','#51322c',.89)
 const white=group(g,1.146,.049,-1.887)
 white.rotation.y=-.35
 box(white,patina('#f6e7c9','plaster',218),0,.085,-.339,1.12,2.175,.68)
 pediment(white,0,1.171,.008,0xf4e5cc)
 for(let i=0;i<3;i++){
  box(white,0x6f6353,.247*i-.344,.865,.011,.156,.263,.034)
  for(let j=-1;j<=1;j++)box(white,0x949681,.247*i-.344+.044*j,.87,.032,.036,.217,.016)
 }
 batch(white,false)
 batch(town,false)
}
export function portrait(id){
 const groupRoot=group(),root=createTraveler().root
 groupRoot.add(root)
 root.userData.setUniform(id===19||id===23)
 if(id===19)door(groupRoot,root)
 if(id===23)rice(groupRoot,root)
 if(id===49)goodbye(groupRoot,root)
 if(id===50){
  root.rotation.y=-.894
  root.position.set(.032,-.011,0)
  root.getObjectByName('头部').position.y=.622
  root.getObjectByName('马尾').rotation.x=-.136
  root.getObjectByName('头部').rotation.set(-.036,-.728,.021)
  root.userData.setExpression('pensive',.91)
  garden(groupRoot,true)
 }
 cels(groupRoot)
 return groupRoot
}
