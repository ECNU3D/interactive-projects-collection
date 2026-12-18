import * as T from '../lib/three.module.js'
import {mergeGeometries} from '../lib/BufferGeometryUtils.js'

// Shoulder origin. Forward is -Z. The anatomy and palette follow the supplied
// stills 032, 038 and 045. All parts are drawn in their own local coordinates.
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const PI=Math.PI,TAU=2*PI,{sin,cos,sqrt,max,min}=Math
const sides=[-1,1],mix=(a,b,k)=>a+(b-a)*k
const smooth=u=>{u=min(1,max(0,u));return u*u*(3-2*u)}
const pearl=0xf4fcff,white=0xeaf5fb,blue=0xc4dce8,scale=0xc9ccdb
const jade=0x489487,deep=0x276760,leaf=0x72b79f
const line=0x34434d,horn=0xe7caa0,paw=0xd1998f
const pigment=new T.MeshLambertMaterial({vertexColors:true})

function node(parent,name,x=0,y=0,z=0){
  const p=new T.Group()
  p.name=name;p.position.set(x,y,z)
  if(parent)parent.add(p)
  return p
}

// Accumulate indexed geometry per moving part. A ring can be round, flattened
// like a tuft of mane, or tapered to a single fine point.
class Brush {
  constructor(){this.parts=[]}
  add(g,c){
    g.deleteAttribute('uv')
    if(c!==null){
      const count=g.attributes.position.count,col=new T.Color(c),data=new Float32Array(count*3)
      for(let i=0;i<count;i++)col.toArray(data,3*i)
      g.setAttribute('color',new T.BufferAttribute(data,3))
    }
    this.parts.push(g)
    return g
  }
  egg(c,x,y,z,rx,ry,rz,n=12){
    return this.add(new T.SphereGeometry(1,n,max(6,Math.ceil(n/2))).scale(rx,ry,rz).translate(x,y,z),c)
  }
  patch(rows,columns,wrap,point,reverse=false){
    const p=[],rgb=[],tri=[],color=new T.Color()
    for(let j=0;j<rows;j++)for(let i=0;i<columns;i++){
      const v=point(j,i,color)
      p.push(v.x,v.y,v.z)
      rgb.push(color.r,color.g,color.b)
      if(!j||!wrap&&i===columns-1)continue
      const a=(j-1)*columns+i,b=(j-1)*columns+(i+1)%columns
      if(reverse)tri.push(a,a+columns,b,b,a+columns,b+columns)
      else tri.push(a,b,a+columns,b,b+columns,a+columns)
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(p,3))
    g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
    g.setIndex(tri);g.computeVertexNormals()
    return this.add(g,null)
  }
  // Each row: centre x y z, half widths, optional local colour.
  sweep(c,rows,n=8){
    const pts=rows.map(r=>V(...r)),u=V(),v=V(),t=V()
    const up=V(0,1,0),across=V(1,0,0)
    return this.patch(rows.length,n,true,(j,i,rgb)=>{
      if(!i){
        t.subVectors(pts[min(j+1,rows.length-1)],pts[max(0,j-1)]).normalize()
        if(!j)u.crossVectors(Math.abs(t.y)>.91?across:up,t).normalize()
        else u.addScaledVector(t,-u.dot(t)).normalize()
        v.crossVectors(t,u)
      }
      const a=TAU*i/n,[,,,w,h=w,tint=c]=rows[j]
      rgb.set(tint)
      return pts[j].clone().addScaledVector(u,w*cos(a)).addScaledVector(v,h*sin(a))
    })
  }
  stroke(c,width,points,n=9){
    const curve=new T.CatmullRomCurve3(points.map(p=>V(...p)))
    this.sweep(c,curve.getPoints(n).map((p,j)=>[p.x,p.y,p.z,width*(j===0||j===n?.18:1)]),5)
  }
  finish(parent,name){
    const mesh=new T.Mesh(mergeGeometries(this.parts),pigment)
    mesh.castShadow=true;mesh.receiveShadow=true;mesh.name=name;parent.add(mesh)
    for(const geo of this.parts)geo.dispose()
    this.parts=[]
    return mesh
  }
}

function section(keys,x){
  let i=1
  while(i<keys.length-1&&keys[i][0]<x)i++
  const a=keys[i-1],b=keys[i],f=min(1,max(0,(x-a[0])/(b[0]-a[0])))
  return [mix(a[1],b[1],f),mix(a[2],b[2],f),mix(a[3],b[3],f)]
}

// Muzzle, rising bridge, eye socket and the swept jawline.
const muzzle=[
  [-.896,.005,.004,-.145],[-.876,.068,.069,-.147],[-.828,.105,.102,-.142],
  [-.739,.126,.114,-.126],[-.588,.139,.119,-.083],[-.447,.148,.133,-.047],
  [-.388,.159,.162,-.014],[-.326,.172,.191,.013],[-.244,.193,.215,.027],
  [-.134,.209,.233,.046],[-.015,.232,.24,.055],[.116,.249,.237,.055],
  [.218,.242,.212,.033],[.325,.211,.182,.014],[.394,.147,.135,.006],[.437,.004,.004,0]
]
function facePoint(s,z,y,offset=0){
  const [w,h,cy]=section(muzzle,z)
  return [s*(w*sqrt(max(.005,1-((y-cy)/h)**2))+offset),y,z]
}
function dragonHead(root){
  const head=node(root,'白龙 · 头骨'),b=new Brush()
  b.patch(muzzle.length,32,true,(j,i,c)=>{
    const [z,w,h,y]=muzzle[j],a=i*TAU/32
    c.set(sin(a)<-.53?blue:sin(a)>.3?pearl:white)
    return V(w*cos(a),y+h*sin(a),z)
  })
  b.egg(0xb48691,0,-.114,-.879,.073,.046,.034,18)
  b.egg(0xeabfbe,.009,-.1,-.903,.027,.013,.01)
  b.stroke(line,.0034,[[0,-.126,-.911],[0,-.15,-.905],[0,-.185,-.874]],7)
  b.sweep(white,[[0,-.208,-.824,.033,.019],[0,-.218,-.753,.099,.037],
    [0,-.197,-.574,.137,.054],[0,-.167,-.373,.161,.071],[0,-.119,-.109,.194,.093],[0,-.076,.185,.129,.103]],18)
  const eyes=node(head,'凝视')
  for(const s of sides){
    const mirror=pts=>pts.map(([x,y,z,...rest])=>[s*x,y,z,...rest])
    b.egg(0x694e58,s*.045,-.114,-.899,.014,.009,.009)
    b.stroke(0x546572,.0039,mirror([[.018,-.181,-.876],[.057,-.181,-.867],[.091,-.182,-.84],[.116,-.17,-.796],[.122,-.16,-.737],
      [.14,-.123,-.554],[.149,-.123,-.434],[.152,-.131,-.362]]),14)
    b.stroke(0x8ca8b6,.0028,mirror([[.025,.006,-.63],[.039,.064,-.461],[.05,.14,-.382],[.109,.161,-.25]]))
    // Pointed cheek ruffs and the short white tufts under the chin.
    for(let i=0;i<6;i++){
      const h=-.131+i*.047
      b.sweep(i%3===0?0xdcecf5:white,mirror([
        [.13,h,-.287+i*.019,.016,.024],
        [.199,h,-.144+i*.018,.042,.063],
        [.225,h+.029,-.009+i*.015,.048,.044],
        [.237,h+.06,.082+i*.015,.024,.031],
        [.255+.041*sin(i),h+.095,.212+.061*cos(3*i),.001,.001]
      ]))
      if(i%2===0)b.stroke(0x90a8b5,.0029,mirror([[.209,h+.016,-.125],[.235,h+.032,-.048],[.254,h+.074,.091]]))
    }
    for(let i=0;i<4;i++){
      b.sweep(i%2?pearl:0xd5e6ee,mirror([[.022+i*.02,-.184,-.69,.016,.018],
        [.045+i*.025,-.229,-.606,.037,.031],[.048+i*.028,-.241,-.49+i*.034,.023,.02],
        [.067+i*.028,-.274,-.439+i*.038,.001,.001]]))
    }
    // Cream horns swept back above pink-lined, pointed ears.
    b.sweep(horn,mirror([[.105,.18,.022,.06],[.123,.296,.136,.051],
      [.148,.393,.302,.037],[.176,.473,.498,.027],[.193,.56,.673,.014],[.201,.634,.776,.0006]]),13)
    b.stroke(0xab865f,.0044,mirror([[.168,.315,.16],[.182,.398,.317],[.205,.489,.535],[.211,.608,.731]]))
    b.sweep(white,mirror([[.168,.101,.018,.063,.081],[.229,.169,.147,.084,.108],
      [.313,.245,.307,.046,.078],[.354,.343,.467,.001,.001]]),12)
    b.sweep(0xb77f87,mirror([[.228,.156,.077,.001,.001],[.294,.166,.149,.024,.068],
      [.35,.249,.294,.02,.052],[.351,.319,.411,.001,.001]]),10)
    b.stroke(0x625660,.003,mirror([[.311,.168,.144],[.329,.172,.215],[.358,.26,.294],[.357,.302,.375]]))
    b.sweep(white,mirror([[.117,.162,-.329,.011,.015],[.139,.203,-.185,.027,.052],
      [.156,.232,-.027,.046,.063],[.19,.25,.083,.034,.051],[.244,.34,.208,.001,.001]]))
    const brow=pts=>pts.map(([z,y,d])=>facePoint(s,z,y,d))
    b.stroke(0x8296a1,.003,brow([[-.351,.121,.003],[-.284,.142,.009],[-.126,.202,.019],[.014,.239,.009]]))
    b.stroke(0x52636b,.0034,brow([[-.303,.024,.007],[-.228,.021,.012],[-.129,.052,.024],[-.04,.117,.04]]))
    const eye=new Brush()
    const lid=(u,upper)=>{
      const z=-.339+.303*u
      const h=.05+.102*u
      return [z,h+(upper?.038:-.047)*Math.pow(max(0,sin(PI*u)),.9)]
    }
    // The pupil and catchlight wrap around the sloping side of the skull.
    const eyePt=(z,y,depth=0)=>facePoint(s,z,y,.009+.041*smooth((z+.307)/.228)+depth)
    eye.patch(4,23,false,(j,i,c)=>{
      const u=i/22,[z,h]=lid(u,true),l=lid(u,false)[1]
      c.set(j===3?0xacc2ce:0xfffce9)
      return V(...eyePt(z,mix(l,h,j/3)))
    },s>0)
    for(const [color,w,h,push] of [[line,.048,.035,.002],[0x8b9b4c,.041,.032,.004],[0x253330,.022,.028,.006]]){
      eye.patch(2,19,true,(j,i,c)=>{
        const a=i*TAU/19,z=-.213+w*j*cos(a),y=.093+h*j*sin(a)+.19*w*j*cos(a)
        c.set(color);return V(...eyePt(z,y,push))
      },s<0)
    }
    eye.egg(0xfffee9,...eyePt(-.23,.105,.01),.005,.009,.009,8)
    for(const upper of [true,false]){
      const p=Array.from({length:10},(_,k)=>eyePt(...lid(k/9,upper),.008))
      eye.stroke(upper?0x263136:0x4f636a,upper?.0057:.0034,p,15)
    }
    eye.finish(eyes,'青玉眼')
  }
  b.finish(head,'银白鬃颊')
  return head
}

const trunk=[
  [-1.56,.146,.157,0],[-1.34,.224,.224,0],[-.934,.187,.206,0],
  [-.56,.196,.238,0],[-.2,.247,.318,0],[0,.278,.358,0],
  [.24,.278,.336,0],[.62,.238,.277,0],[1.18,.218,.237,0],[1.93,.197,.21,0],
  [2.59,.204,.217,0],[3.06,.244,.225,0],[3.542,.164,.181,0],
  [4.32,.127,.139,0],[5.36,.086,.091,0],[6.06,.053,.053,0],[6.42,.001,.001,0]
]
function bodySculpt(root){
  const b=new Brush()
  b.patch(109,32,true,(j,i,color)=>{
    const z=mix(-1.56,6.42,j/108),[w,h]=section(trunk,z),a=i*TAU/32
    const belly=sin(a)<-.63
    color.set(belly?scale:sin(a)<-.35?blue:sin(a)>.28?pearl:white)
    return V(cos(a)*w,sin(a)*h,z)
  })
  // Ventral shields narrow progressively; their boundaries bow tailwards.
  for(let z=-1.28;z<6.11;){
    const [w,h]=section(trunk,z)
    const pts=[]
    for(let i=-5;i<=5;i++){
      const angle=.157*i
      pts.push([(w+.002)*sin(angle),-(h+.002)*cos(angle),z+.037*(1-i*i/25)])
    }
    b.stroke(0x889aa8,.002+w*.006,pts,11)
    z+=.075+w*.267
  }
  for(const s of sides){
    const pts=[]
    for(let i=0;i<70;i++){
      const z=-1.28+.109*i,[w,h]=section(trunk,z)
      pts.push([s*w*.72,-h*.701,z])
    }
    b.stroke(0x90a5b0,.0036,pts,80)
    for(let i=0;i<46;i++){
      const z=-.942+.154*i,a=.46+.12*sin(2.4*i),[w,h]=section(trunk,z)
      b.egg(0xffffff,s*w*cos(a),h*sin(a),z,w*.034,w*.059,.074*w+.022,7)
    }
  }
  // The crest has a low saddle at the shoulders; it rises again immediately
  // behind the rider. Each lock has a darker underside and an irregular tip.
  for(let i=0;i<=53;i++){
    const z=-1.798+.135*i
    const [w,h]=section(trunk,z)
    const length=(.74+.25*cos(i*2.78))*min(1,h/.22)
    const gap=smooth((Math.abs(z)-.23)/.21)
    if(gap===0)continue
    const neck=smooth((-z-.18)/.45),height=gap*(.22+.09*neck)*length
    const dz=.47*length*(1-.79*smooth((z+.93)/.73)*(z<0?1:0))
    const end=section(trunk,z+dz)[1]
    for(let s=-1;s<=1;s++){
      const x=w*.44*s
      b.sweep(s<0?jade:deep,[
        [x*.63,h*.62,z-.08,w*.29,w*.33,deep],
        [x,h*.938,z,w*.34,w*.31,jade],
        [x*1.16,h+height*.598-.028*Math.abs(s),z+dz*.38,w*.3,height*.347,s?jade:leaf],
        [x*1.63,end+height*.88-.047*Math.abs(s),z+dz*.76,w*.19,height*.226,s?deep:jade],
        [x*2.27+.036*sin(i*2.43),end+height*(1.23-.241*Math.abs(s)),z+dz,.0008,.0008,s?jade:leaf]
      ],7)
    }
  }
  for(let i=-4;i<=4;i++){
    const a=i*.38
    b.sweep(i%2?jade:deep,[
      [0,.014,5.851,.047,.032],[.07*sin(a),.032*cos(a),6.043,.061,.072],
      [.139*sin(a),.125*cos(a),6.273,.069,.11,i%2?leaf:jade],
      [.17*sin(a),.161*cos(a),6.504,.039,.057],
      [.201*sin(a),.24*cos(a),6.84-.24*Math.abs(sin(a))+.066*cos(i*3),.001,.001]
    ])
  }
  return b.finish(root,'白鳞与青鬃')
}

// Articulate the spine by arc length. The rest-space Z coordinate is a
// station along the spine; contraction in Z compensates lateral displacement.
const spacing=.06,origin=35,count=154
function backbone(mesh){
  const geo=mesh.geometry,p=geo.attributes.position,n=geo.attributes.normal
  p.setUsage(T.DynamicDrawUsage);n.setUsage(T.DynamicDrawUsage)
  const pos=p.array.slice(),normal=n.array.slice()
  const frames=Array.from({length:count},(_,i)=>({
    z:(i-origin)*spacing,h:section(trunk,(i-origin)*spacing)[1],
    centre:V(),u:V(),v:V(),w:V()
  }))
  const across=V(0,1,0),vector=V()
  geo.boundingSphere=new T.Sphere(V(0,.12,2),5.51)
  const index=new Uint16Array(p.count),mixing=new Float32Array(p.count)
  for(let i=0;i<p.count;i++){
    const j=origin+p.getZ(i)/spacing
    index[i]=Math.trunc(j);mixing[i]=j-index[i]
  }
  function wave(time,wind){
    for(const {z,h,centre} of frames){
      if(z<0){
        const f=smooth(-z/1.68)
        centre.x=f*mix(-.22,.163*sin(time*1.453+.65*z),wind)
        centre.y=f*mix(-.068,.405+.10*sin(time*1.92+z*.97),wind)
      }else{
        const a=smooth(z/1.3),w=z*.973-time*2.18
        centre.x=a*mix(.17*z+.319*sin(.99*z),(.36+z*.065)*sin(w),wind)
        centre.y=a*mix(h-.357+.009*sin(1.96*time-z),(.129+.051*z)*sin(w*1.31-.13)-.055*z,wind)
        centre.y+=smooth((z-6.04)/.53)*.09*(1-wind)
      }
      centre.z=z
    }
    for(const s of sides){
      for(let i=origin+s;i>=0&&i<count;i+=s){
        const a=frames[i-s].centre,b=frames[i].centre
        b.z=a.z+s*sqrt(max(.00078,spacing*spacing-(a.x-b.x)**2-(a.y-b.y)**2))
      }
    }
    for(let i=0;i<count;i++){
      const f=frames[i]
      f.w.subVectors(frames[min(i+1,count-1)].centre,frames[max(i-1,0)].centre).normalize()
      f.u.crossVectors(across,f.w).normalize()
      f.v.crossVectors(f.w,f.u)
    }
    for(let i=0,j=0;i<p.count;i++,j+=3){
      const a=frames[index[i]],b=frames[index[i]+1],f=mixing[i]
      const x=pos[j],y=pos[j+1],nx=normal[j],ny=normal[j+1],nz=normal[j+2]
      p.setXYZ(i,
        mix(a.centre.x,b.centre.x,f)+x*mix(a.u.x,b.u.x,f)+y*mix(a.v.x,b.v.x,f),
        mix(a.centre.y,b.centre.y,f)+y*mix(a.v.y,b.v.y,f),
        mix(a.centre.z,b.centre.z,f)+x*mix(a.u.z,b.u.z,f)+y*mix(a.v.z,b.v.z,f))
      vector.copy(a.u).multiplyScalar(nx).addScaledVector(a.v,ny).addScaledVector(a.w,nz)
      n.setXYZ(i,vector.x,vector.y,vector.z)
    }
    p.needsUpdate=true;n.needsUpdate=true
  }
  return {wave,at:z=>frames[origin+Math.round(z/spacing)]}
}

function whiskers(head){
  const ribbons=[]
  for(const s of sides){
    const geo=new T.BufferGeometry()
    const rings=68,cols=7,tri=[]
    for(let j=0;j<rings-1;j++)for(let i=0;i<cols;i++){
      const a=j*cols+i,b=j*cols+(i+1)%cols
      tri.push(a,b,a+cols,b,b+cols,a+cols)
    }
    geo.setIndex(tri)
    const p=new T.BufferAttribute(new Float32Array(rings*cols*3),3).setUsage(T.DynamicDrawUsage)
    const n=new T.BufferAttribute(new Float32Array(rings*cols*3),3).setUsage(T.DynamicDrawUsage)
    geo.setAttribute('position',p);geo.setAttribute('normal',n)
    geo.boundingSphere=new T.Sphere(V(0,0,.73),3.44)
    const ribbon=new T.Mesh(geo,new T.MeshLambertMaterial({color:0xd4e6f1}))
    ribbon.name='流须';head.add(ribbon)
    const path=Array.from({length:rings},()=>V()),tangent=V(),u=V(),v=V(),normal=V()
    ribbons.push((t,wind)=>{
      for(let j=0;j<rings;j++){
        const f=j/(rings-1),wave=f*PI*3.6-t*2.36+s*1.09
        const out=smooth(f/.32)
        path[j].set(
          s*(.095+.76*out+f*(.53+.24*sin(wave*.74))),
          -.10+.066*out+wind*(sin(wave)*(.097+.319*f)*smooth((f-.21)/.25)
            +.22*f-.096*smooth(f/.16)*(1-smooth((f-.24)/.29)))-.12*(1-wind)*f,
          -.716+f*(3.096-.188*cos(PI*2*f))*mix(.759,1,wind))
      }
      u.set(0,1,0)
      for(let j=0;j<rings;j++){
        tangent.subVectors(path[min(j+1,rings-1)],path[max(j-1,0)]).normalize()
        u.addScaledVector(tangent,-u.dot(tangent)).normalize()
        v.crossVectors(tangent,u)
        const r=.026*(1-j/rings)**.73
        for(let k=0;k<cols;k++){
          const a=TAU*k/cols,i=j*cols+k
          normal.copy(u).multiplyScalar(cos(a)).addScaledVector(v,sin(a))
          n.setXYZ(i,normal.x,normal.y,normal.z)
          normal.multiplyScalar(r).add(path[j]);p.setXYZ(i,normal.x,normal.y,normal.z)
        }
      }
      p.needsUpdate=true;n.needsUpdate=true
    })
  }
  return (t,wind)=>{for(const update of ribbons)update(t,wind)}
}

function leg(root,spine,s,hind){
  const socket=node(root,hind?'后足':'前足')
  const arm=node(socket,'肩'),b=new Brush()
  b.sweep(white,[[0,0,0,.126],[.088*s,.012,.028,.154],[.191*s,-.017,.063,.121],
    [.267*s,-.032,.11,.103],[.318*s,-.054,.121,.078],[.353*s,-.061,.122,.004]],12)
  for(let i=0;i<4;i++){
    const x=.121+i*.061
    b.sweep(i%2?pearl:blue,[[x*s,.024,.067,.047],[x*s,.021,.148,.067],
      [(x+.035)*s,.036,.204,.041],[(x+.053)*s,.064,.287+.06*sin(i*3),.001]])
  }
  b.finish(arm,'肩毛')
  const foot=node(arm,'爪',s*.314,-.054,.121)
  b.sweep(paw,[[0,0,0,.061],[s*.045,-.064,-.052,.068],
    [s*.091,-.119,-.105,.043],[s*.131,-.167,-.154,.042],[s*.15,-.194,-.185,.047]],12)
  for(let j=0;j<5;j++){
    const x=s*(.06+j*.018),y=-.082-.022*j,z=-.067-.025*j
    b.egg(j%2?0xbc807b:0xe3aca0,x,y,z,.052-j*.002,.039,.042,9)
  }
  b.egg(paw,.149*s,-.198,-.211,.08,.045,.071)
  for(let k=-1;k<=1;k++){
    const x=.146+k*.042,z=-.327+.02*Math.abs(k)
    b.sweep(paw,[[x*s,-.197,-.213,.027],[(x+k*.018)*s,-.208,-.271,.026],
      [(x+k*.039)*s,-.207,z,.021],[(x+k*.046)*s,-.22,z-.028,.017]],9)
    b.sweep(horn,[[(x+k*.042)*s,-.214,z-.018,.018],[(x+k*.05)*s,-.223,z-.045,.015],
      [(x+k*.054)*s,-.248,z-.069,.0005]],8)
  }
  b.sweep(paw,[[s*.089,-.182,-.184,.023],[s*.046,-.189,-.161,.021],[s*.033,-.216,-.134,.006]])
  b.finish(foot,'分趾')
  const station=hind?3.06:.12,mat=new T.Matrix4()
  return (t,wind)=>{
    const f=spine.at(station),flap=sin(t*2.3+s*.57-(hind?2.77:0))
    socket.position.copy(f.centre)
    socket.quaternion.setFromRotationMatrix(mat.makeBasis(f.u,f.v,f.w))
    arm.position.set(s*(hind?.121:.164),hind?.11:-.044,0)
    arm.position.y+=(hind?-.142:-.037)*wind
    arm.rotation.set(.062*flap*wind,-s*wind*(.656+.12*flap),-s*wind*(.64+.081*flap),'YXZ')
    foot.rotation.set(-wind*(1.52+.21*flap),-.074*s,-s*.072*wind)
  }
}

export function createDragon(){
  const root=node(null,'白龙 · 琥珀川')
  const spine=backbone(bodySculpt(root)),head=dragonHead(root),beard=whiskers(head)
  const paws=sides.flatMap(s=>[leg(root,spine,s,false),leg(root,spine,s,true)])
  const nose=node(head,'鼻尖',0,-.116,-.896)
  root.userData.head=head;root.userData.nose=nose
  const eyes=head.getObjectByName('凝视')
  function update(t,wind=1){
    wind=min(1,max(0,wind))
    spine.wave(t,wind)
    head.position.copy(spine.at(-1.56).centre)
    head.rotation.set(.01+.021*sin(t*1.36)-wind*(.115+.087*sin(t*1.88)),
      mix(.27,.123*sin(t*1.453-.373),wind),.055*wind*sin(t*1.345))
    eyes.visible=wind>.06
    beard(t,wind)
    for(const updatePaw of paws)updatePaw(t,wind)
  }
  update(0)
  return {root,update}
}
