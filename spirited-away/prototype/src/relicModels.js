import * as T from '../lib/three.module.js'
import {mergeGeometries} from '../lib/BufferGeometryUtils.js'
import {PI,V,group,oval,box,cyl,obj,line} from './art.js'

const {sin,cos}=Math, gold=0xf4bd55, straw=0xffe6a0, brass=0xb5652c, red=0xdc3a26, wine=0x932335, cream=0xfff4d2
function ring(g,c,x,y,z,r,w,flat=false,n=24){
 const m=obj(g,new T.TorusGeometry(r,w,5,n),c,x,y,z)
 if(flat)m.rotation.x=PI/2
 return m
}
function cord(g,c,w,points,steps=points.length*3){
 const path=new T.CatmullRomCurve3(points.map(p=>V(...p)))
 return obj(g,new T.TubeGeometry(path,steps,w,5),c)
}
function cut(g,c,path,d,z=0,b=.009){
 const shape=Array.isArray(path)?new T.Shape(path.map(p=>new T.Vector2(...p))):path
 return obj(g,new T.ExtrudeGeometry(shape,{depth:d,curveSegments:6,bevelSegments:1,
  bevelEnabled:b>0,bevelThickness:b,bevelSize:b}),c,0,0,z-d/2)
}
function blossom(g,c,x,y,z,r){
 const flower=group(g,x,y,z)
 const petal=new T.SphereGeometry(1,8,5)
 for(let i=0;i<5;i++){
  const a=i*2*PI/5
  const m=obj(flower,petal,c,-sin(a)*r*.55,cos(a)*r*.55,0)
  m.scale.set(r*.34,r*.48,r*.11)
  m.rotation.z=a
 }
 obj(flower,petal,brass,0,0,r*.1).scale.set(r*.22,r*.22,r*.13)
}
function bell(g){
 // Pierced-looking sound slots on a round shrine bell, with an interlaced cord.
 oval(g,0xe9a23a,0,-.13,0,.35,.34,.35)
 ring(g,brass,0,-.125,0,.343,.026,true)
 ring(g,gold,0,-.102,0,.348,.022,true)
 ring(g,straw,0,-.096,0,.363,.007,true)
 ring(g,brass,0,.243,0,.069,.029)
 cyl(g,brass,0,.20,0,.086,.051,.105)
 ring(g,gold,0,.211,0,.091,.011,true)
 for(const side of [-1,1]){
  const face=group(g);face.rotation.y=side===1?0:PI
  cord(face,0x522532,.015,[[-.175,-.251,.269],[0,-.263,.32],[.175,-.251,.269]])
  for(const sign of [-1,1]){
   oval(face,0x4d2b32,sign*.178,-.251,.271,.045,.048,.02).rotation.set(.35,sign*.56,0)
  }
  cord(face,straw,.013,[[-.243,.02,.196],[-.212,.065,.192],[-.158,.1,.199]])
  oval(face,cream,-.127,.111,.209,.02,.013,.014)
  cord(face,red,.023,[[0,.276,.06],[.145,.386,.028],[.231,.344,.019],[.177,.276,.008],[.019,.298,.038]])
  cord(face,wine,.02,[[0,.29,0],[.111,.246,.067],[.219,.147,.121],[.292,.157,.152]])
  line(face,red,[.263,.151,.144],[.326,.161,.162],.026,.035)
 }
 oval(g,red,0,.304,0,.06,.053,.082)
 cord(g,0xf8582f,.02,[[0,.323,.04],[-.04,.441,.028],[.006,.53,0],[.04,.441,-.028],[0,.323,-.04]])
 g.rotation.z=-.11
}
function clover(g){
 cord(g,0x508344,.021,[[0,.07,0],[.02,-.16,.012],[-.051,-.411,.057],[-.174,-.498,.09]])
 for(let i=0;i<4;i++){
  const blade=group(g,0,.067,0);blade.rotation.z=i*PI/2+.13
  blade.rotation.x=.045*(i%2?1:-1)
  const s=new T.Shape()
  s.moveTo(0,0);s.bezierCurveTo(-.11,.071,-.27,.215,-.18,.34)
  s.bezierCurveTo(-.135,.407,-.04,.395,0,.327)
  s.bezierCurveTo(.053,.407,.151,.405,.193,.325)
  s.bezierCurveTo(.259,.21,.095,.056,0,0)
  cut(blade,[0x6db348,0x36945a,0x4eac59,0x70ad47][i],s,.015,0,.006)
  for(const k of [-1,1]){
   cord(blade,0xb9d966,.011,[[0,.161,.013],[k*.046,.214,.013],[k*.127,.252,.013]])
   line(blade,0x337748,[0,.061,-.016],[k*.11,.229,-.016],.007,.002)
  }
  line(blade,0xbfd976,[0,.01,.016],[0,.307,.016],.011,.002)
 }
 oval(g,0xd9d755,0,.067,.027,.038,.038,.021)
 g.rotation.z=.21
}
function shell(g){
 for(const top of [true,false]){
  const valve=group(g,0,-.18,-.22)
  valve.rotation.x=top?.15:1.59
  const verts=[],indices=[],colors=[]
  // Radiating flutes swell from a common hinge and end in a scalloped lip.
  const point=(i,t)=>{
   const a=(i/54-.5)*2.49, r=t*(.62+.16*cos(a*2)+.023*sin(i*PI/6)**2)
   return [r*sin(a),r*cos(a),(top?-.165:.135)*sin(PI*t)*cos(a)+.023*cos(i*PI/3)*t]
  }
  const rim=[]
  for(let i=0;i<=54;i++){
   rim.push(point(i,1))
   for(let j=0;j<=7;j++){
    const k=i*8+j
    verts.push(...point(i,j/7))
    colors.push(...new T.Color(0xffac98).lerp(new T.Color(0xffefd5),.35+.25*cos(PI*i/3)+.032*j).toArray())
    if(i*j)indices.push(k-9,k-8,k,k-9,k,k-1)
   }
   if(!(i%6))cord(valve,0xe78a77,.008,[point(i,.06),point(i,.5),point(i,.88),point(i,1)],8)
  }
  const geo=new T.BufferGeometry()
  geo.setIndex(indices)
  geo.setAttribute('position',new T.Float32BufferAttribute(verts,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.computeVertexNormals()
  obj(valve,geo,0xffffff)
  cord(valve,0xffb79b,.014,rim,54)
 }
 oval(g,0xfff9eb,.003,-.089,.182,.192,.192,.192)
 oval(g,0xffffff,-.055,-.009,.347,.044,.033,.01)
 g.rotation.x=.29
}
function fish(g){
 const body=group(g,0,.176,0);body.rotation.z=.09
 ring(body,brass,-.049,.188,0,.034,.011)
 cord(g,0x404c61,.008,[[-.065,.4,0],[-.08,.492,0],[-.037,.52,0],[-.027,.428,0],[-.055,.392,0]])
 oval(body,0x4da8c4,-.065,0,0,.27,.18,.173)
 oval(body,0xb0ece0,-.079,-.068,.006,.224,.118,.155)
 const tail=new T.Shape()
 tail.moveTo(.12,0);tail.quadraticCurveTo(.257,.153,.407,.16)
 tail.quadraticCurveTo(.305,.031,.353,0)
 tail.quadraticCurveTo(.316,-.047,.416,-.162)
 tail.quadraticCurveTo(.258,-.157,.12,0)
 cut(body,0x2681b0,tail,.055,0,.015)
 cut(body,0x227799,[[-.123,.11],[.03,.232],[.133,.201],[.095,.104]],.024)
 for(const k of [-1,1]){
  const eye=group(body,-.213,.045,k*.14)
  oval(eye,cream,0,0,0,.049,.051,.023)
  oval(eye,0x173052,-.006,0,k*.018,.033,.036,.018)
  oval(eye,0xffffff,-.016,.012,k*.035,.011,.011,.006)
  oval(body,0xff9975,-.177,-.027,k*.158,.031,.015,.009)
  oval(body,0x287da1,.048,-.057,k*.171,.093,.038,.021).rotation.z=-.37
  cord(body,0xa5f4ed,.011,[[-.114,.116,k*.132],[-.063,.13,k*.122],[.015,.125,k*.107]])
  for(const s of [-1,1])line(body,0x75cfdd,[.18,0,k*.043],[.346,s*.119,k*.043],.008,.003)
 }
 ring(body,brass,-.055,-.182,0,.079,.014,true)
 oval(g,gold,-.037,-.037,0,.044,.041,.044)
 line(g,0x284669,[-.037,-.055,0],[-.033,-.164,0],.006)
 const paper=group(g,-.01,-.297,0);paper.rotation.z=.14
 box(paper,cream,0,0,0,.152,.34,.011)
 for(const sign of [-1,1]){
  const side=group(paper);if(sign<0)side.rotation.y=PI
  for(let i=0;i<3;i++)cord(side,0x529bba,.007,[[-.076,-.09-.03*i,.008],[-.022,-.06-.03*i,.008],[.023,-.087-.03*i,.008],[.076,-.065-.03*i,.008]],7)
  oval(side,red,0,.059,.008,.034,.034,.006)
 }
}
function lantern(g){
 const lathe=[[-.31,.17],[-.28,.21],[-.22,.257],[-.131,.293],[0,.311],[.131,.293],[.22,.257],[.28,.21],[.31,.17]]
 obj(g,new T.LatheGeometry(lathe.map(([y,x])=>new T.Vector2(x,y)),24),0xe8492c)
 for(let i=1;i<lathe.length;i++){
  const [a,x]=lathe[i-1],[b,y]=lathe[i]
  ring(g,0x9d2621,0,b,0,y,.006,true)
  ring(g,0xbb301e,0,(a+b)/2,0,(x+y)/2,.005,true)
 }
 for(const k of [-1,1]){
  cyl(g,0x482a2e,0,k*.324,0,.181,.072)
  ring(g,gold,0,k*.344,0,.181,.009,true)
  ring(g,0xffaa3d,0,k*.25,0,.237,.015,true)
  const face=group(g);if(k<0)face.rotation.y=PI
  oval(face,cream,0,0,.295,.151,.174,.029)
  blossom(face,red,0,0,.325,.11)
 }
 cord(g,0x422933,.013,[[-.156,.33,0],[-.13,.455,0],[0,.511,0],[.13,.455,0],[.156,.33,0]])
 oval(g,gold,0,-.391,0,.043,.044,.043)
 cyl(g,red,0,-.469,0,.027,.095,.057)
}
function coal(g){
 const sack=[[0,-.31],[.24,-.286],[.341,-.21],[.395,-.079],[.37,.061],[.281,.184],[.308,.244],[.347,.269],[.276,.241],[.25,.113],[0,.1]]
 const cloth=new T.LatheGeometry(sack.map(p=>new T.Vector2(...p)),32)
 const pos=cloth.attributes.position
 for(let i=0;i<pos.count;i++){
  const a=2*PI*Math.floor(i/sack.length)/32, f=1+.08*cos(8*a)*Math.max(0,pos.getY(i)*4)
  pos.setXYZ(i,pos.getX(i)*f,pos.getY(i)+.019*sin(4*a),pos.getZ(i)*f)
 }
 cloth.computeVertexNormals()
 obj(g,cloth,0x343443)
 ring(g,brass,0,.166,0,.307,.019,true)
 ring(g,straw,0,.175,0,.304,.009,true)
 for(const k of [-1,1]){
  cord(g,gold,.014,[[0,.16,.298],[.122*k,.207,.311],[.163*k,.153,.318],[.078*k,.135,.33],[0,.16,.298]])
  cord(g,brass,.012,[[0,.16,.305],[.044*k,.095,.357],[.091*k,.059,.373]])
  oval(g,straw,.09*k,.059,.373,.02,.024,.02)
 }
 for(const [x,y,z,r,c,a] of [[-.141,.331,-.08,.136,0x7ecfcc,.3],[.074,.378,-.076,.137,0xff988b,-.32],[.19,.264,.045,.094,0xfff7cc,.47],[-.175,.246,.084,.088,0xe6b0e2,-.126],[.019,.278,.143,.128,0xffd453,.155]]){
  const candy=group(g,x,y,z)
  candy.rotation.z=a
  cut(candy,c,Array.from({length:10},(_,i)=>{
   const t=PI*i/5,w=i%2?r*.56:r
   return [sin(t)*w,cos(t)*w]
  }),.052,0,.011)
  oval(candy,cream,-r*.186,r*.257,.04,r*.14,r*.11,.006)
 }
 g.rotation.x=.2
}
function tag(g){
 const contour=(w,h)=>{
  const shape=new T.Shape([[-w,-h],[w,-h],[w,h-.087],[w-.092,h],[-w+.092,h],[-w,h-.087]].map(p=>new T.Vector2(...p)))
  const hole=new T.Path();hole.absarc(0,.271,.049,0,2*PI);shape.holes.push(hole)
  return shape
 }
 cut(g,0x74c8a2,contour(.245,.38),.076)
 cut(g,0xeab671,contour(.212,.344),.09)
 for(const k of [-1,1]){
  const side=group(g);if(k<0)side.rotation.y=PI
  ring(side,brass,0,.271,.052,.049,.009)
  for(const [x,y,h] of [[.179,-.29,.23],[-.178,-.284,.119],[-.155,.123,.18],[.159,.163,.142],[.152,-.208,.089]]){
   line(side,0xbf8047,[x,y,.055],[x+.005,y+h,.055],.004,.0018)
  }
  // Brush strokes for 湯 on both faces of the plaque.
  const ink=0x376655
  const brush=(x,y,u,v,r=.012,d=.012)=>line(side,ink,[x,y,.058],[u,v,.058],r,d,6)
  brush(-.146,.116,-.084,.072,.006,.018)
  brush(-.167,.013,-.101,-.014,.008,.018)
  brush(-.146,-.20,-.077,-.08,.018,.004)
  for(const y of [.123,.066,.009])brush(-.04,y,.123,y+.006)
  for(const x of [-.039,.121])brush(x,.132,x,.002)
  brush(-.067,-.046,.156,-.037,.008,.013)
  brush(.004,-.05,-.071,-.152,.017,.004)
  brush(-.032,-.1,.135,-.091)
  brush(.133,-.086,.112,-.233,.014,.012)
  brush(.115,-.233,.062,-.217,.012,.004)
  for(const x of [.021,.077])brush(x,-.108,x-.083,-.218,.013,.004)
  oval(side,wine,.108,.216,.055,.032,.033,.007)
  line(side,straw,[.094,.216,.062],[.121,.216,.062],.004)
 }
 cord(g,0x37785f,.021,[[0,.251,.02],[-.052,.398,.08],[-.082,.521,.071],[0,.605,0],[.082,.521,-.071],[.052,.398,-.08],[0,.251,-.02],[0,.251,.02]])
 oval(g,gold,0,.429,0,.064,.045,.114)
 g.rotation.z=-.14
}
function key(g){
 ring(g,0xd39947,0,.263,0,.162,.041)
 ring(g,straw,0,.263,.035,.164,.008)
 for(const sign of [-1,1]){
  ring(g,brass,.152*sign,.164,0,.057,.018)
  oval(g,straw,.152*sign,.164,0,.031,.031,.023)
  cord(g,gold,.018,[[0,.109,0],[.1*sign,.253,0],[.047*sign,.321,0],[0,.276,0]])
 }
 ring(g,gold,0,.47,0,.047,.016)
 cyl(g,0xcb803b,0,-.18,0,.047,.565)
 line(g,straw,[-.018,.1,.044],[-.018,-.417,.044],.009)
 for(const y of [.099,.045,-.241,-.433]){
  cyl(g,brass,0,y,0,.07,.038)
  ring(g,gold,0,y+.009,0,.068,.009,true)
 }
 cut(g,gold,[[0,-.275],[.187,-.275],[.187,-.319],[.129,-.319],[.129,-.37],[.206,-.37],[.206,-.4],[0,-.4]],.047)
 oval(g,0x389780,0,.074,.067,.039,.035,.017)
 g.rotation.z=-.44
}
function comb(g){
 const s=new T.Shape()
 s.moveTo(-.485,-.025);s.lineTo(.485,-.025);s.bezierCurveTo(.48,.296,-.48,.296,-.485,-.025)
 cut(g,0xb32421,s,.088,0,.015)
 for(let i=0;i<23;i++){
  const x=(i-11)*.0425
  const tip=-.227+.062*x*x
  cut(g,0xb52421,[[x-.013,0],[x+.013,0],[x+.007,tip],[x-.007,tip]],.047,0,.003)
 }
 for(const k of [-1,1]){
  const side=group(g);if(k<0)side.rotation.y=PI
  box(side,straw,0,-.002,.058,.969,.013,.008)
  cord(side,0xf6a64c,.005,[[-.436,.009,.058],[-.344,.101,.058],[0,.18,.058],[.344,.101,.058],[.436,.009,.058]])
  cord(side,gold,.009,[[-.303,.033,.059],[-.134,.056,.059],[0,.112,.059],[.128,.09,.059],[.278,.051,.059]])
  blossom(side,straw,-.133,.071,.065,.057)
  blossom(side,gold,.025,.112,.064,.061)
  blossom(side,cream,.179,.071,.064,.049)
  oval(side,straw,-.213,.085,.059,.04,.014,.008).rotation.z=-.48
  oval(side,straw,.217,.041,.059,.023,.009,.008).rotation.z=-.22
 }
 g.rotation.z=.17
}
function leaf(g){
 cord(g,0x9d4931,.014,[[0,.04,.011],[0,-.181,0],[.047,-.341,.04],[.169,-.432,.096]])
 // Cut each serrated maple lobe separately to preserve the folds between veins.
 for(let i=-3;i<=3;i++){
  const lobe=group(g,0,-.043,0)
  lobe.rotation.set(i*.026,.052,i*.718,'ZXY')
  const len=[.56,.466,.353,.21][Math.abs(i)],w=len*.197
  const teeth=[[.18,.46],[.32,1],[.329,.73],[.498,1],[.495,.74],[.678,.84],[.665,.569],[.805,.529],[.805,.336]]
  cut(lobe,[0xe6542c,0xf68332,0xcc3d22,0xec6327][Math.abs(i)],[[0,0],...teeth.map(([y,x])=>[w*x,len*y]),[0,len],...teeth.reverse().map(([y,x])=>[-w*x,len*y])],.008,0,.002)
  line(lobe,0xffbf52,[0,0,.009],[0,.913*len,.008],.009,.001)
  for(const k of [-1,1])for(const t of [.218,.367,.519]){
   line(lobe,0xfca045,[0,len*t,.007],[k*w*.72,len*(t+.123),.007],.005,.001)
  }
 }
 g.rotation.z=.244
}
function spool(g){
 for(const k of [-1,1]){
  const y=k*.323
  cyl(g,0x965030,0,y,0,.303,.083)
  ring(g,0xedac66,0,y+.025,0,.3,.017,true)
  ring(g,0x6a342a,0,y-.027,0,.303,.011,true)
  cyl(g,0xf8ca86,0,y*1.135,0,.259,.012)
  cyl(g,0x502e2e,0,y*1.165,0,.078,.011)
  ring(g,brass,0,y*1.18,0,.084,.011,true)
 }
 cyl(g,0x6d4488,0,0,0,.251,.57)
 for(let i=0;i<17;i++){
  ring(g,[0x9a67aa,0x8858a2,0xb780bf,0x804ba0][i%4],0,(i-8)*.032,0,.248,.022,true).rotation.x+=.027*sin(i*.98)
 }
 cord(g,0xcfa0da,.009,[[-.249,.213,.113],[-.142,.112,.231],[.077,-.076,.266],[.243,-.163,.127]])
 cord(g,0x9262b5,.014,[[.152,.136,.222],[.332,.115,.126],[.418,-.122,.092],[.437,-.292,.166],[.337,-.42,.269],[.221,-.441,.257]])
 g.rotation.set(.33,.13,.36)
}
function shoe(g){
 // Stacked, rounded sole, soft leather upper, open collar and an instep strap.
 const contour=new T.Shape()
 contour.moveTo(-.443,-.158);contour.bezierCurveTo(-.563,.234,-.112,.263,.004,.21)
 contour.bezierCurveTo(.201,.165,.482,.263,.475,.003)
 contour.bezierCurveTo(.492,-.254,.235,-.178,.023,-.216)
 contour.quadraticCurveTo(-.35,-.288,-.443,-.158)
 for(const [y,c,d] of [[-.129,0x994134,.036],[-.071,cream,.054],[-.019,0xdb5048,.033]]){
  const sole=cut(g,c,contour,d)
  sole.rotation.x=PI/2
  sole.position.y=y
 }
 oval(g,0xf27668,-.205,.036,0,.272,.146,.226)
 oval(g,0xda554d,.138,.06,0,.337,.139,.194)
 oval(g,0xa2393b,.186,.157,0,.239,.057,.131)
 const trim=ring(g,0xff9a85,.19,.169,0,.173,.032,true)
 trim.scale.set(1.41,.831,1)
 const strap=cord(g,0xf04947,.041,[[.018,.055,-.202],[.07,.186,-.153],[.079,.227,0],[.07,.186,.159],[.009,.047,.207]])
 strap.scale.x=1.34
 oval(g,cream,.056,.11,.194,.047,.047,.021)
 oval(g,brass,.056,.11,.214,.023,.023,.006)
 for(let i=0;i<9;i++)oval(g,0xffdeae,-.373+i*.083,-.014,.219-.047*i/9,.018,.007,.006)
 cord(g,0xffc5a6,.009,[[-.403,.101,.11],[-.319,.141,.106],[-.26,.157,.108]])
 g.rotation.set(.461,.501,.093)
}

const makers={bell,clover,shell,fish,lantern,coal,tag,key,comb,leaf,spool,shoe}

// Bake the small painted details into one mesh. Never mutate shared art.js primitives.
export function makeRelic(id){
 if(!Object.hasOwn(makers,id))throw new Error('Unknown relic '+id)
 const model=group(),parts=[]
 makers[id](model)
 model.updateMatrixWorld(true)
 model.traverse(m=>{
  if(!m.isMesh)return
  const geo=m.geometry.clone().applyMatrix4(m.matrixWorld)
  geo.deleteAttribute('uv')
  const {position,color}=geo.attributes
  if(!geo.index)geo.setIndex(Array.from({length:position.count},(_,i)=>i))
  if(!color){
   const tint=m.material.color,colors=new Float32Array(position.count*3)
   for(let i=0;i<position.count;i++){
    const x=position.getX(i),y=position.getY(i)
    const light=1+y*.19-x*.06+.026*sin(52*x+24*y)
    colors.set([tint.r*light,tint.g*light,tint.b*(light-.101*y)],3*i)
   }
   geo.setAttribute('color',new T.BufferAttribute(colors,3))
  }
  parts.push(geo)
 })
 const geo=mergeGeometries(parts,false).center()
 const s=.5/Math.max(...geo.boundingBox.getSize(V()).toArray())
 geo.scale(s,s,s)
 const root=group()
 root.name='relic-'+id
 root.add(new T.Mesh(geo,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})))
 return root
}

