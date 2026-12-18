import * as T from '../lib/three.module.js'
import {mergeGeometries} from '../lib/BufferGeometryUtils.js'
import {createTraveler} from './people.js'
import {group,shadow} from './art.js'

// The street outfits and hairstyles are modelled from 003 (back and profile)
// and 004 (front). Each articulated section is baked as a single mesh.
const tau=2*Math.PI, material=new T.MeshLambertMaterial({vertexColors:true})
const white=0xfffcef, ink=0x35262c, leather=0x624338
const sections=new WeakMap()
function solid(part,c,geometry){
  geometry.deleteAttribute('uv')
  const count=geometry.attributes.position.count
  const colors=new Float32Array(count*3), base=new T.Color(c)
  for(let i=0;i<count;i++)base.toArray(colors,i*3)
  geometry.setAttribute('color',new T.BufferAttribute(colors,3))
  if(!sections.has(part))sections.set(part,[])
  sections.get(part).push(geometry)
  return geometry
}
function bake(o){
  for(const child of o.children)bake(child)
  const list=sections.get(o)
  if(!list)return
  const m=new T.Mesh(mergeGeometries(list),material)
  m.castShadow=m.receiveShadow=true
  o.add(m);sections.delete(o)
}
function bead(o,c,x,y,z,w,h,d,a=0,n=10){
  return solid(o,c,new T.SphereGeometry(1,n,Math.max(5,n>>1)).scale(w,h,d).rotateZ(a).translate(x,y,z))
}
function line(o,c,r,pts,n=7){
  const curve=new T.CatmullRomCurve3(pts.map(a=>new T.Vector3(...a)))
  return solid(o,c,new T.TubeGeometry(curve,n,r,5,false))
}
// Cross-sections from hem to collar. The seam is on the front.
function form(o,c,rows,n=20,sculpt){
  const verts=[],indices=[]
  for(let i=0;i<rows.length;i++){
    const [y,rx,rz,cx=0,cz=0]=rows[i]
    for(let j=0;j<n;j++){
      const a=j*tau/n,v=new T.Vector3(cx+rx*Math.sin(a),y,cz+rz*Math.cos(a))
      if(sculpt)sculpt(v,a,i)
      verts.push(v.x,v.y,v.z)
      if(i){
        const k=(i-1)*n+j,l=(i-1)*n+(j+1)%n
        indices.push(k,l,k+n,l,l+n,k+n)
      }
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(verts,3))
  g.setIndex(indices);g.computeVertexNormals()
  return solid(o,c,g)
}
function portrait(o,dad,skin){
  const hair=dad?0x30282b:0x70473b, shadow=dad?0x1f1c22:0x4d312c
  form(o,skin,[
    [-.162,.006,.01,0,.091],[-.15,dad?.071:.036,.069,0,.07],
    [-.119,dad?.118:.079,.109,0,.034],[-.076,dad?.136:.103,.134,0,.012],
    [-.032,dad?.139:.112,.147],[.021,.122,.142],
    [.079,.116,.126,0,-.008],[.133,.084,.093,0,-.012],[.152,.003,.006]
  ],28)
  for(const s of [-1,1]){
    const ear=dad?.128:.11
    bead(o,skin,s*ear,-.033,0,.026,.049,.028,-s*.17)
    bead(o,0xc18062,s*(ear+.013),-.03,.012,.012,.025,.018)
    if(!dad)bead(o,0xe9be65,s*(ear+.007),-.064,.025,.011,.012,.008)
    const x=.059*s
    const eye=(c,dx,y,z,w,h,d)=>bead(o,c,0,0,0,w,h,d,s*(dad?-.04:.13),12).rotateY(s*.47).translate(x+dx,y,z)
    eye(white,0,-.017,.128,.026,dad?.007:.011,.006)
    eye(0x442d2d,0,-.016,.135,.009,dad?.007:.01,.003)
    eye(ink,0,-.016,.137,.006,.006,.003)
    eye(white,-.003,-.014,.14,.002,.002,.001)
    line(o,ink,.002,[[s*.035,-.016,.141],[s*.055,-.008,.137],[s*.085,dad?-.018:-.009,.115]])
    line(o,hair,dad?.0055:.0038,[[s*.029,dad?.009:.017,.141],[s*.066,.022,.122],[s*.095,.011,.092]])
    line(o,0xac765a,.0012,[[s*.036,-.003,.14],[s*.052,.001,.134],[s*.071,-.002,.123]])
    if(dad){
      line(o,0xad745a,.0013,[[s*.079,-.065,.121],[s*.083,-.08,.118],[s*.08,-.09,.119]])
      for(let j=0;j<3;j++){
        const x=s*(.016+.005*j)
        line(o,0x744d41,.001,[[x,-.074,.145],[x+s*.003,-.078,.145]],2)
      }
    }
  }
  bead(o,skin,0,-.044,.142,dad?.021:.012,.027,dad?.026:.014,0,14)
  line(o,0xaf745c,.0014,[[-.005,-.01,.145],[-.014,-.056,.156],[.002,-.065,.16]])
  if(!dad)bead(o,0xd85b60,0,-.094,.145,.027,.008,.003)
  line(o,dad?0x673b39:0xa33342,.0022,[[-.032,-.087,.14],[0,-.093,.146],[.032,-.087,.14]])
  line(o,0xb37860,.0011,[[-.011,-.113,.145],[0,-.115,.146],[.011,-.113,.145]],4)
  const cap=Array.from({length:13},()=>[0,0,0])
  form(o,hair,cap,36,(v,a,k)=>{
    const front=Math.max(0,Math.min(1,(Math.cos(a)-.18)*2.26))
    const angle=(1-k/12)*((dad?2.16:2.54)-front*(dad?.94:1.45)+front*.086*Math.cos(4*a+.17))
    const w=Math.sin(angle)
    v.set((dad?.133:.146)*w*Math.sin(a),.022+(dad?.154:.178)*Math.cos(angle),-.011+.161*w*Math.cos(a))
  })
  if(dad){
    bead(o,hair,0,.031,-.058,.131,.142,.113,0,18)
    bead(o,hair,0,.104,.024,.117,.076,.117,0,18)
    for(let s of [-1,1]){
      bead(o,hair,s*.113,.041,.021,.021,.066,.042,s*.22)
      line(o,shadow,.002,[[s*.132,.028,-.024],[s*.12,.077,-.055],[s*.078,.098,-.127]])
    }
    for(let j=-4;j<=4;j++){
      const x=j*.022
      bead(o,hair,x,.138-2.4*x*x,.042,.027,.035,.074,.16,10)
    }
  }else{
    bead(o,hair,0,-.011,-.103,.15,.164,.118,0,18)
    for(let j=-3;j<=3;j++){
      const x=j*.039
      bead(o,j%2?hair:shadow,x,-.077+.035*Math.cos(j*.4),-.131+.004*j*j,.047,.129,.078,.109*j,14)
    }
    for(let s of [-1,1]){
      bead(o,hair,s*.114,.028,.006,.048,.089,.093,-s*.19,14)
      bead(o,hair,s*.079,.128,.053,.069,.058,.087,-s*.61,14)
      line(o,0x956052,.004,[[s*.022,.17,.084],[s*.081,.176,.054],[s*.117,.141,.007]],8)
      line(o,shadow,.0027,[[s*.137,.075,.049],[s*.15,.017,-.014],[s*.125,-.043,-.119]],8)
    }
  }
}
function parent(root,dad){
  const skin=dad?0xd7a584:0xf2bd97, top=dad?0xcad8f4:0xf2868c
  const seam=dad?0x93a5c3:0xcb575e, pants=dad?0x657b8f:0xf3e7ce
  const width=dad?.21:.153
  const model=group(root,dad?-2.02:.72,0,dad?20.43:21.14)
  model.name=dad?'荻野明夫':'荻野悠子'
  model.rotation.y=Math.PI+(dad?.11:-.024)
  const hip=group(model,0,.881),torso=group(hip)
  const head=group(torso,0,.814,.014)
  portrait(head,dad,skin)
  const grain=(v,a,k)=>{if(k<5){v.z+=.004*Math.cos(a*7+k*.22);v.y+=.004*Math.sin(3*a)}}
  bead(hip,pants,0,.021,-.005,dad?.205:.184,.131,dad?.144:.134,0,16)
  form(torso,top,dad?[
    [.059,.181,.133],[.101,.222,.168],[.14,.25,.176,0,.01],
    [.203,.264,.185,0,.023],[.34,.255,.168,0,.023],
    [.487,.253,.161,0,.014],[.557,.242,.139],[.602,.207,.124],
    [.626,.117,.093],[.629,.059,.056]
  ]:[
    [.057,.19,.14],[.084,.195,.145],[.138,.149,.112],[.247,.14,.108],
    [.359,.163,.129,0,.019],[.445,.188,.137,0,.02],[.518,.186,.106],
    [.567,.163,.087],[.598,.071,.071]
  ],24,grain)
  form(torso,skin,[[.533,.069,.069],[.636,.074,.074],[.749,.08,.076]])
  if(dad){
    form(torso,0xacc3e6,[[.593,.118,.11],[.629,.106,.098],[.656,.084,.081]],20)
    for(let s of [-1,1]){
      const collar=new T.BufferGeometry()
      collar.setAttribute('position',new T.Float32BufferAttribute([
        s*.018,.551,.163,s*.056,.647,.086,s*.133,.586,.12,
        s*.103,.516,.166,s*.073,.572,.158
      ],3))
      collar.setIndex(s>0?[0,4,1,1,4,2,2,4,3,3,4,0]:[0,1,4,1,2,4,2,3,4,3,0,4])
      collar.computeVertexNormals();solid(torso,0xdee7fa,collar)
      line(torso,seam,.0035,[[s*.018,.551,.163],[s*.104,.517,.166],[s*.133,.586,.119]],4)
    }
    form(torso,leather,[[.041,.206,.143],[.087,.21,.148]])
    bead(torso,0xb19870,0,.06,.145,.046,.029,.007)
    for(let i=0;i<4;i++)bead(torso,white,0,.534-.092*i,.167+.013*i,.005,.006,.005)
    line(torso,seam,.002,[[-.007,.569,.14],[-.007,.459,.183],[-.007,.29,.208],[-.007,.175,.212]])
    line(torso,seam,.002,[[-.114,.479,-.145],[0,.469,-.151],[.114,.479,-.145]])
  }
  for(let s of [-1,1]){
    if(!dad){
      line(torso,seam,.009,[[0,.487,.164],[s*.065,.538,.127],[s*.091,.594,.08],[s*.063,.617,-.074],[0,.619,-.083]],12)
      line(torso,top,.018,[[s*.018,.512,.14],[s*.091,.545,.13],[s*.096,.595,.074],[s*.059,.633,-.068],[0,.634,-.084]],12)
    }
  }
  if(!dad){
    line(torso,0x474f3f,.018,[[.159,.198,.058],[.167,.41,.081],[.137,.572,.051],[.128,.574,-.039],[.161,.321,-.099],[.179,.144,-.059]],16)
    bead(torso,0x4e6146,.197,.109,-.048,.079,.144,.154,.014,16)
    bead(torso,0x677054,.21,.143,-.049,.077,.106,.16,.014,16)
    bead(torso,0xcbae66,.213,.109,-.202,.019,.016,.013)
  }
  const limbs=[]
  for(let s of [-1,1]){
    const arm=group(torso,width*s,dad?.548:.514,0),elbow=group(arm,0,-.294,.002)
    const sleeve=dad?.091:.071
    form(arm,top,[[-.23,sleeve,sleeve],[-.213,sleeve*1.08,sleeve*1.08],
      [-.167,sleeve,sleeve],[-.067,sleeve*.97,sleeve],[.009,sleeve*.8,sleeve*.91],[.043,.041,.053],[.051,.001,.001]],16,grain)
    form(arm,seam,[[-.234,sleeve,sleeve],[-.222,sleeve*1.04,sleeve*1.04]])
    bead(arm,skin,0,-.249,0,.055,.098,.055)
    form(elbow,skin,[[-.251,.034,.03],[-.147,.042,.039],[-.056,.054,.049],[.003,.05,.049],[.034,.025,.034]],14)
    if(dad&&s>0){
      form(elbow,0x434652,[[-.245,.04,.04],[-.218,.04,.04]])
      bead(elbow,0xb7ac97,s*.036,-.232,0,.009,.023,.024)
      bead(elbow,0x233646,s*.043,-.232,0,.006,.018,.018)
    }
    bead(elbow,skin,0,-.277,.004,.033,.052,.044)
    bead(elbow,skin,-s*.021,-.286,.035,.017,.042,.017,.1*s)
    for(let j=0;j<4;j++)bead(elbow,skin,0,-.315,.032-.018*j,.015,.026,.013)
    const thigh=group(hip,s*(dad?.095:.079),0),shin=group(thigh,0,-.401,0)
    const foot=group(shin,0,-.398,0),r=dad?.103:.088
    form(thigh,pants,[[-.388,r*.94,r*1.05],[-.378,r,r*1.08],[-.285,r,r*1.08],[-.153,r*1.02,r*1.22],[-.04,r*1.11,r*1.32],[.052,r*.93,r*1.18]],16,grain)
    if(dad){
      form(thigh,0x566878,[[-.39,r*.95,r*1.07],[-.373,r*1.01,r*1.09]])
      bead(thigh,skin,0,-.386,0,.064,.087,.071)
      form(shin,skin,[[-.369,.04,.043],[-.258,.046,.05],[-.139,.066,.08,0,-.009],[-.079,.064,.076],[.021,.06,.066]],14)
      form(shin,white,[[-.404,.052,.051],[-.309,.049,.053],[-.29,.051,.053]])
    }else{
      form(shin,pants,[[-.414,.072,.077],[-.396,.081,.09],[-.314,.07,.078],[-.114,.082,.091],[-.053,.088,.092],[.023,.088,.102],[.069,.076,.078]],16,grain)
    }
    const shoe=dad?leather:0xe7b950
    form(foot,dad?ink:0x9b7343,[[-.082,.061,.127,0,.048],[-.066,.07,.138,0,.048]])
    form(foot,shoe,[[-.068,.069,.137,0,.048],[-.045,.072,.138,0,.048],[-.01,.063,.099,0,.017],[.012,.058,.072,0,.006],[.021,.041,.055]],16)
    for(let j=0;j<2;j++)line(foot,dad?0xb69570:0xffdb98,.004,[[-.042,-.018-j*.012,.1+j*.022],[0,-.008-j*.012,.101+j*.022],[.042,-.018-j*.012,.1+j*.022]])
    limbs.push({s,arm,elbow,thigh,shin,foot})
  }
  bake(model)
  model.scale.setScalar(dad?1.014:.925)
  shadow(model,0,0,0,.84,.65)
  return t=>{
    const phase=t*(dad?5.42:5.94)+(dad?1:.2)
    const wave=Math.cos(phase),lift=Math.sin(phase)
    hip.position.y=.863-.013*lift*lift
    hip.rotation.y=.075*wave;torso.rotation.y=-.132*wave
    torso.rotation.z=lift*.023
    head.rotation.y=(dad?.45:-.18)+.27*Math.sin(t*.87)
    head.rotation.x=(dad?-.13:.033)+.045*Math.cos(t*1.87)
    for(const {s,arm,elbow,thigh,shin,foot} of limbs){
      const recover=Math.max(0,-s*lift)
      const z=.176*s*wave,y=hip.position.y-.082-.093*recover**1.55
      const angle=Math.acos(T.MathUtils.clamp((y*y+z*z-.401**2-.398**2)/(.802*.398),-1,1))
      thigh.rotation.x=-Math.atan2(z,y)-Math.atan2(.398*Math.sin(angle),.401+.398*Math.cos(angle))
      shin.rotation.x=angle;foot.rotation.x=-thigh.rotation.x-angle+.15*recover
      arm.rotation.z=s*(dad?.165:s===1?.196:.102)
      arm.rotation.x=.24*wave*s+.083
      elbow.rotation.x=-.16-.11*wave*s
    }
  }
}
export function family(){
  const root=group(),dad=parent(root,true),mom=parent(root,false)
  root.name='荻野家・飲食街'
  const child=group(root,-.86,0,21.26),girl=createTraveler()
  child.name='千尋・私服'
  child.rotation.y=Math.PI+.14
  child.add(girl.root)
  shadow(child,0,0,0,.64,.52)
  function update(t){
    dad(t);mom(t)
    if(child.visible)girl.update(t,.29)
  }
  update(0)
  return {root,child,update}
}

