import * as T from '../lib/three.module.js'
import {cels} from './paint.js'
import {createTraveler} from './people.js'
import {mergeGeometries} from '../lib/BufferGeometryUtils.js'
import {V,PI,rng,group,box,oval,cyl,line,plane,paint,batch,halo,patina,shadow,obj} from './art.js'

const wood=0x75433c, dark=0x392433, trim=0xab6550, gild=0xd69a45, gold=0xffd365
const ivory=0xffedca, skin=0xeeba91, crease=0x7c4d42, ink=0x342431
const sides=[-1,1], TAU=2*PI
const flat=new T.MeshLambertMaterial({vertexColors:true})
// Bake all the small, solid-colour ornaments into one draw per joint.
function bake(g){
  batch(g)
  const pieces=[]
  for(const m of [...g.children]){
    const mat=m.material
    if(mat.map || !mat.isMeshLambertMaterial || mat.emissive.getHex())continue
    const geo=m.geometry,n=geo.attributes.position.count,colors=new Float32Array(n*3)
    for(let i=0;i<n;i++)mat.color.toArray(colors,3*i)
    geo.setAttribute('color',new T.BufferAttribute(colors,3))
    pieces.push(geo)
    g.remove(m)
  }
  if(pieces.length)obj(g,mergeGeometries(pieces),flat)
  for(const geo of pieces)geo.dispose()
}
function curve(g,c,r,points,n=10){
  return obj(g,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>V(...p))),n,r,5),c)
}
function disk(c,x,y,rx,ry,color,angle=0){
  c.beginPath();c.ellipse(x,y,rx,ry,angle,0,TAU);c.fillStyle=color;c.fill()
}
function repeat(texture,x,y){
  texture.wrapS=texture.wrapT=T.RepeatWrapping
  texture.repeat.set(x,y)
  return texture
}
function rosette(c,x,y,size){
  c.save();c.translate(x,y);c.scale(size,size)
  for(let i=0;i<10;i++){
    c.rotate(PI/5)
    disk(c,0,-.5,.169,.49,'#c88746');disk(c,0,-.53,.124,.34,'#96392d')
    disk(c,0,-.45,.074,.2,'#e5b75d')
  }
  disk(c,0,0,.38,.38,'#174b51');disk(c,0,0,.26,.26,'#e8b161');disk(c,0,0,.17,.17,'#9a2c28')
  c.restore()
}
function damask(){
  return repeat(paint(256,384,c=>{
    c.fillStyle='#9e2436';c.fillRect(0,0,256,384)
    for(const x of [0,128,256])for(const y of x===128?[192]:[0,384]){
      c.save();c.translate(x,y)
      for(const s of sides){
        c.scale(-1,1)
        c.strokeStyle='#c4743a';c.lineWidth=2.4;c.beginPath();c.moveTo(0,-192)
        c.bezierCurveTo(32,-85,122,-161,95,-59);c.bezierCurveTo(84,-24,32,-35,55,-73)
        c.bezierCurveTo(70,-104,97,-61,69,-58);c.stroke()
        c.beginPath();c.moveTo(0,192)
        c.bezierCurveTo(40,74,127,140,97,44);c.bezierCurveTo(80,-11,11,29,51,61)
        c.bezierCurveTo(65,75,81,44,63,40);c.stroke()
        for(let i=0;i<4;i++)disk(c,14+i*13,100-i*13,6,18,'#ba6134',i*.41)
        for(let i=0;i<4;i++)disk(c,10+i*9,-50-i*12,5,15,'#d17c3d',-.33)
      }
      rosette(c,0,0,34);c.restore()
    }
  }),16,5)
}
function rug(){
  return paint(1024,1536,(c,w,h)=>{
    for(const [pad,color] of [[0,'#562333'],[7,'#d49a4c'],[19,'#2e4947'],[75,'#e1a354'],[83,'#822633'],[94,'#d09049'],[99,'#a5323b']]){
      c.fillStyle=color;c.fillRect(pad,pad,w-2*pad,h-2*pad)
    }
    for(let x=46;x<w;x+=58)for(const y of [46,h-46])rosette(c,x,y,25)
    for(let y=106;y<h-75;y+=58)for(const x of [46,w-46])rosette(c,x,y,25)
    for(let x=160;x<w-100;x+=118)for(let y=160;y<h-100;y+=122){
      c.save();c.translate(x,y);c.rotate(PI/4)
      c.strokeStyle='#b94e37';c.lineWidth=4;c.strokeRect(-40,-40,80,80)
      c.restore();rosette(c,x,y,16)
    }
    for(const y of [290,768,1246]){
      for(const r of [200,174,155,88]){
        c.save();c.translate(512,y);c.rotate(PI/4)
        c.fillStyle=({200:'#dea258',174:'#15454d',155:'#993037',88:'#254d4b'})[r]
        c.fillRect(-r*.707,-r*.707,r*1.414,r*1.414)
        c.restore()
      }
      rosette(c,512,y,91)
      for(let i=0;i<4;i++)rosette(c,512+116*Math.cos(i*PI/2),y+116*Math.sin(i*PI/2),24)
      for(const s of sides)rosette(c,512+284*s,y,70)
    }
  })
}
function ceiling(){
  return repeat(paint(256,256,c=>{
    c.fillStyle='#4a2530';c.fillRect(0,0,256,256)
    for(const [i,color] of [[4,'#bd7358'],[9,'#67343c'],[17,'#301a27']]){
      c.strokeStyle=color;c.lineWidth=3;c.strokeRect(i,i,256-i*2,256-i*2)
    }
    for(const [r,color] of [[110,'#ae6451'],[106,'#361928'],[96,'#6e3137'],[88,'#a3584a'],[83,'#31182a'],[76,'#603039']])disk(c,128,128,r,r,color)
  }),7,8)
}
function glass(){
  const texture=paint(512,768,(c,w,h)=>{
    const grad=c.createLinearGradient(0,0,0,h)
    grad.addColorStop(0,'#314775');grad.addColorStop(.5,'#7b9fa9');grad.addColorStop(1,'#ffd79a')
    c.fillStyle=grad;c.fillRect(0,0,w,h)
    c.lineWidth=5;c.strokeStyle='#825839'
    for(let y=24;y<h;y+=62)for(let x=36;x<w;x+=55)c.strokeRect(x,y,55,62)
    for(let r=205;r>160;r-=19){
      c.beginPath();c.arc(256,252,r,PI,TAU);c.stroke()
    }
    c.fillStyle='#4b2932';c.beginPath();c.moveTo(0,252);c.lineTo(0,0);c.lineTo(w,0)
    c.lineTo(w,252);c.arc(256,252,228,0,-PI,true);c.fill()
    for(let x=30;x<=482;x+=450){c.fillStyle='#573033';c.fillRect(x-31,252,59,516)}
    for(let i=0;i<12;i++)rosette(c,256+209*Math.cos(i*PI/11),252-209*Math.sin(i*PI/11),16)
  })
  return new T.MeshBasicMaterial({map:texture})
}
function bookshelf(g,rnd){
  box(g,dark,0,2.37,0,2.75,4.74,.45)
  for(let i=0;i<8;i++){
    const y=.22+i*.55
    box(g,wood,0,y,.25,2.75,.08,.41)
    box(g,trim,0,y+.022,.46,2.75,.019,.03)
    for(let x=-1.25;x<1.16;){
      const w=.075+rnd()*.093,h=.31+rnd()*.15,z=.366+rnd()*.042
      const color=[0x793335,0x3d5350,0x572937,0x834334,0x3a3544,0x664331][Math.floor(rnd()*6)]
      box(g,color,x+w/2,y+.04+h/2,z,w-.006,h,.077)
      for(const v of [.1,h-.04])box(g,gild,x+w/2,y+.04+v,z+.041,w-.021,.01,.007)
      x+=w
    }
  }
  for(const s of sides){
    box(g,wood,s*1.34,2.37,.32,.13,4.74,.39)
    box(g,gild,s*1.34,2.37,.522,.026,4.69,.012)
  }
  box(g,wood,0,4.79,.16,2.96,.20,.80)
  box(g,gold,0,4.83,.57,2.98,.029,.02)
}

export function yubaba(root){
  const chair=group(root,0,0,-4.28)
  box(chair,wood,0,1.49,-.58,1.6,2.46,.24)
  box(chair,0x8c2939,0,1.56,-.43,1.46,2.14,.2)
  for(const s of sides){
    cyl(chair,gild,.78*s,1.42,-.57,.059,2.84)
    oval(chair,gold,.78*s,2.83,-.57,.114,.15,.114)
  }
  const blue=0x4562a7, navy=0x253768, hair=0xd0c6ab, pearl=0xfff6db
  oval(chair,blue,0,.86,0,.99,.85,.67)
  oval(chair,navy,0,1.28,.15,.82,.48,.55)
  for(const s of sides){
    oval(chair,blue,s*.75,1.27,.06,.36,.41,.40)
    oval(chair,navy,s*.88,1.15,.36,.257,.23,.42)
    for(let k=0;k<5;k++)oval(chair,ink,s*(.84+.13*Math.sin(k*1.25)),1.17+.115*Math.cos(k*1.25),.69,.097,.115,.114)
    oval(chair,skin,s*.82,1.13,.84,.147,.096,.206)
    for(let i=0;i<4;i++){
      const x=s*(.686+.078*i),z=1.0+(i===1?.055:0)
      line(chair,skin,[x,1.16,z-.125],[x,1.102,z+.08],.045,.029)
      oval(chair,0xdf3542,x,1.12,z+.077,.023,.018,.06)
      oval(chair,gold,x,1.146,z,.048,.053,.042)
      oval(chair,[0x33ca9a,0xe43e52,0x72ddd3,0xf76aad][i],x,1.19,z,.047,.043,.041)
    }
    line(chair,gold,[s*.36,1.53,.56],[0,1.18,.734],.024)
  }
  box(chair,gold,0,1.21,.736,.166,.166,.035).rotation.z=PI/4
  box(chair,0xd83248,0,1.21,.765,.126,.126,.025).rotation.z=PI/4
  bake(chair)

  const head=group(root,0,1.985,-4.06)
  root.userData.portrait=head
  const ell=(c,x,y,z,a,b,d,r=0)=>{
    const m=obj(head,new T.SphereGeometry(1,22,14),c,x,y,z)
    m.scale.set(a,b,d);m.rotation.z=r;return m
  }
  // A swept, folded roll runs from ear to ear. Comb strokes are sampled
  // on the very same surface, so they stay attached when she turns.
  ell(hair,0,.408,-.305,1.071,.804,.856)
  function hairPoint(t,b,push=0){
    const x=Math.sin(t),y=Math.cos(t),ridge=.024*Math.sin(10*t+.6*b)+.012*Math.cos(t*19-b)
    const h=.347+ridge+.075*y+.092*Math.exp(-t*t*10)
    const u=Math.cos(b)*(h+push)
    return V(x*(.968+u)+.038*Math.sin(2*b)*y,.111+y*(.807+u)-.087*Math.exp(-t*t*28),
      .114+.598*Math.sin(b)+.025*Math.cos(7*t+b)+push)
  }
  const hairMesh=new T.PlaneGeometry(1,1,88,36)
  const hv=hairMesh.attributes.position
  for(let j=0;j<=36;j++)for(let i=0;i<=88;i++){
    const p=hairPoint((i/44-1)*1.902,2*PI*j/36)
    hv.setXYZ(j*89+i,p.x,p.y,p.z)
  }
  hairMesh.computeVertexNormals()
  const hairTone=new T.MeshLambertMaterial({color:hair,side:T.DoubleSide})
  obj(head,hairMesh,hairTone)
  for(let i=-30;i<=30;i++){
    const a=i*.059+.012*Math.sin(5*i),k=(i+30)%6
    const from=k===0?.36:.95+.55*Math.cos(3*i)
    const to=2.92-.067*Math.abs(i%4)
    const p=[]
    for(let j=0;j<=14;j++){
      const b=from+(to-from)*j/14
      const t=a+.128*(b-1.6)*Math.sin(2.61*a)+.035*Math.sin(b*3+a*4)
      p.push(hairPoint(t,b,.0041).toArray())
    }
    if(k!==4)curve(head,k===2?0x675344:k===0?0x413834:0x92816a,k===0?.0056:.0024,p,17)
    if(i<0&&k>1)curve(head,pearl,.009,p.slice(3,8),6)
  }
  for(const s of sides)ell(hair,s*.911,.027,.146,.331,.316,.419,s*.42)
  ell(skin,0,0,.126,.771,.76,.651)
  ell(skin,0,-.333,.27,.677,.408,.519)
  ell(skin,0,-.525,.504,.427,.213,.274)
  const eyes=group(root)
  for(const s of sides){
    const arc=(color,r,points)=>curve(head,color,r,points.map(([x,y,z])=>[x*s,y,z]))
    ell(skin,s*.692,-.107,.087,.144,.228,.106)
    ell(gold,s*.751,-.329,.179,.143,.155,.145)
    oval(head,0xffffc4,s*.705,-.267,.295,.047,.053,.016)
    ell(skin,s*.403,-.163,.489,.331,.177,.251,s*.175)
    ell(0x796db0,s*.382,.082,.582,.276,.166,.163,s*.27)
    ell(0xb8bcec,s*.367,.093,.626,.216,.125,.131,s*.25)
    const socket=group(eyes,s*.371,-.006,.723)
    socket.rotation.y=s*.39;socket.rotation.z=s*.12
    oval(socket,ink,0,.01,0,.237,.085,.079)
    oval(socket,0xfffbf1,0,-.008,.012,.221,.071,.083)
    oval(socket,0x513728,-s*.018,-.002,.091,.055,.058,.025)
    oval(socket,ink,-s*.018,-.002,.111,.036,.044,.012)
    oval(socket,0xffffed,-s*.046,.022,.125,.016,.016,.007)
    for(let j=0;j<8;j++)curve(socket,ink,.0048,[[s*(.022+j*.025),.079-.006*j,.044],[s*(.034+j*.029),.109-.007*j,.046],[s*(.043+j*.028),.134-.008*j,.067]],5)
    curve(socket,ink,.0062,[[-s*.205,-.025,.054],[-s*.088,.055,.082],[s*.062,.082,.079],[s*.184,.046,.043],[s*.248,.028,.015]])
    curve(socket,crease,.004,[[-s*.164,-.071,.058],[s*.021,-.084,.06],[s*.133,-.076,.05],[s*.22,-.052,.018]])
    for(let j=0;j<3;j++)arc(crease,.0041,[[.519,-.046-.008*j,.674],[.599,-.033-.041*j,.657],[.664,-.051-.059*j,.608]])
    for(let j=0;j<4;j++)arc(ink,.0039,[[.089+.02*j,.134+.021*j,.806-.009*j],[.12+.02*j,.208+.02*j,.773-.015*j],[.162+.023*j,.235+.016*j,.751-.013*j]])
    arc(crease,.008,[[.07,-.467,.787],[.156,-.467,.803],[.245,-.439,.749],[.289,-.4,.721]])
    arc(crease,.007,[[.013,.307,.738],[.096,.311,.742],[.198,.37,.695],[.305,.401,.639]])
    arc(crease,.005,[[0,.417,.683],[.076,.397,.69],[.17,.43,.667],[.241,.468,.627]])
    arc(crease,.01,[[.207,-.246,.79],[.262,-.303,.748],[.308,-.381,.739],[.284,-.448,.712]])
    arc(crease,.006,[[.06,-.606,.768],[.154,-.572,.761],[.218,-.556,.74],[.271,-.52,.719]])
    for(let j=0;j<4;j++)arc(crease,.004,[[.117+j*.035,-.404-j*.001,.793-j*.011],[.114+j*.036,-.435,.796-j*.011],[.142+j*.032,-.463,.782-j*.012]])
    arc(crease,.009,[[.206,-.054,.746],[.324,-.069,.744],[.461,-.066,.709],[.584,-.055,.627]])
    arc(crease,.009,[[.364,-.089,.73],[.455,-.121,.736],[.534,-.104,.701]])
    arc(crease,.009,[[.263,-.237,.737],[.365,-.294,.723],[.489,-.322,.671],[.588,-.284,.644]])
    arc(crease,.014,[[.105,.113,.786],[.198,.218,.744],[.294,.252,.689],[.412,.254,.619]])
    arc(hair,.02,[[.099,.132,.785],[.213,.246,.735],[.304,.273,.683],[.405,.259,.616]])
    arc(crease,.004,[[0,.292,.731],[.119,.306,.714],[.227,.348,.669],[.354,.338,.638]])
    arc(crease,.01,[[.361,-.316,.684],[.327,-.393,.702],[.315,-.478,.666]])
    arc(crease,.008,[[.221,-.378,.755],[.238,-.429,.755],[.234,-.468,.729]])
    arc(ink,.009,[[0,-.423,.786],[.119,-.445,.776],[.221,-.426,.754],[.298,-.41,.716]])
    arc(crease,.008,[[.042,-.602,.753],[.117,-.622,.742],[.238,-.622,.693]])
  }
  // Hooked bridge and the point of the nose project in front of the chin.
  ell(0xbe7359,0,.121,.775,.085,.088,.069)
  ell(0xffb38f,-.024,.146,.837,.032,.028,.009)
  for(const s of sides)ell(skin,s*.136,-.236,.761,.109,.107,.143)
  const nose=ell(skin,0,-.263,.851,.181,.301,.205)
  const pos=nose.geometry.attributes.position
  for(let i=0;i<pos.count;i++){
    const y=pos.getY(i)
    pos.setX(i,pos.getX(i)*(1+.39*y))
    pos.setZ(i,pos.getZ(i)-.70*y-.12*y*y)
  }
  nose.geometry.computeVertexNormals()
  for(const s of sides)curve(head,crease,.008,[[.175*s,-.253,.893],[.143*s,-.309,.914],[.123*s,-.393,.954]])
  for(const s of sides){
   const attached=(v,u)=>{
    const x=.181*u*(1+.39*v),y=-.263+.301*v
    const z=.851+.205*(Math.sqrt(Math.max(0,1-v*v-u*u))-.70*v-.12*v*v)
    return [x*s,y,z+.001]
   }
   curve(head,0xad6849,.0021,[attached(.11,.25),attached(-.12,.25),attached(-.42,.18),attached(-.74,.14),attached(-.904,.111)],12)
   curve(head,0xc98662,.0015,[attached(-.31,.088),attached(-.49,.065),attached(-.84,.047)],8)
   curve(head,crease,.004,[[.184*s,-.302,.879],[.214*s,-.25,.846],[.193*s,-.17,.865]])
  }
  bake(head);bake(eyes);head.add(eyes)
  const flesh=flat.clone();head.traverse(o=>{if(o.material===flat)o.material=flesh});cels(head)
  return t=>{
    head.rotation.y=.059*Math.sin(t*.88)+.031*Math.sin(t*1.87)
    head.rotation.x=.052+.036*Math.cos(t*1.2)
    head.position.y=1.985+.011*Math.sin(t*2)
    eyes.scale.y=Math.min(1,.055+Math.abs((t+.29)%4.43-2.66)*10)
  }
}

function desk(g,root,glow){
  const surface=patina('#794138','wood',42)
  box(g,wood,0,.54,-3,4.67,.99,1.37)
  for(const y of [.065,.855,.964,1.025]){
    box(g,y===.964?gild:dark,0,y,-3,4.88,.058,1.49)
  }
  box(g,surface,0,1.052,-3,4.89,.037,1.51)
  for(let i=-2;i<=2;i++){
    const x=.913*i
    for(const [d,w,h,c] of [[0,.881,.71,trim],[.01,.84,.674,dark],[.025,.784,.61,gild],[.04,.749,.577,wood]]){
      box(g,c,x,.478,-2.311+d,w,h,.026)
    }
    oval(g,gild,x,.51,-2.23,.082,.071,.048)
    for(const s of sides){
      curve(g,gild,.015,[[x+s*.045,.5,-2.227],[x+s*.21,.38,-2.227],[x+s*.287,.513,-2.227],[x+s*.175,.623,-2.227],[x+s*.171,.557,-2.227]])
      oval(g,gold,x+s*.163,.53,-2.211,.038,.046,.023)
    }
  }
  shadow(root,0,0,-3,9.35,4.95)
  // Work contract, split across a leather blotter.
  box(g,0x205550,0,1.076,-2.874,1.2,.013,.909)
  const contract=paint(512,768,c=>{
    c.fillStyle='#ffe5ac';c.fillRect(0,0,512,768)
    c.lineWidth=4;c.strokeStyle='#a33827';c.strokeRect(18,18,476,732)
    c.fillStyle='#53281f';c.font='bold 56px KaiTi, serif';c.fillText('契　約　書',112,108)
    c.font='32px KaiTi, serif'
    const words=['今より油屋にて働きます','決まりを必ず守ります','名前　荻野千尋','　　　　　湯婆婆']
    for(const [idx,row] of words.entries())for(const [j,ch] of [...row].entries())c.fillText(ch,391-94*idx,192+j*44)
    c.lineWidth=8;c.strokeRect(76,590,101,111);c.fillStyle='#bc2a21';c.font='72px serif';c.fillText('油',89,669)
  })
  plane(g,contract,0,1.086,-2.84,.528,.796).rotation.x=-PI/2
  for(const [x,z,n] of [[1.78,-3.236,7],[1.07,-2.784,2],[-2.036,-2.938,3]]){
    for(let i=0;i<n;i++){
      const book=group(g,x,1.119+i*.098,z)
      book.rotation.y=.212*Math.sin(i*2.01+x)
      const cover=[0x633139,0x284d40,0x995334,0x254050][i%4]
      box(book,ivory,0,0,0,.678,.079,.465)
      for(const s of sides)box(book,cover,0,.041*s,0,.718,.018,.502)
      box(book,cover,0,0,.243,.72,.098,.034)
      for(const s of [-.319,-.278,.279,.321])box(book,gild,s,0,.26,.014,.095,.012)
      box(book,gild,0,0,.26,.107,.045,.014)
    }
  }
  for(const [x,z,col] of [[-1.128,-2.624,0x319481],[-.864,-2.643,0xc78c31],[1.915,-2.574,0x315453]]){
    const bottle=group(g,x,1.071,z)
    cyl(bottle,col,0,.127,0,.106,.24,.101,8)
    cyl(bottle,col,0,.295,0,.04,.107,.107,8)
    cyl(bottle,gild,0,.353,0,.06,.029,.06,8)
    cyl(bottle,col,0,.411,0,.089,.089,.039,8)
    line(bottle,ivory,[-.033,.061,.09],[-.034,.222,.09],.005)
  }
  box(g,dark,-.55,1.184,-2.545,.436,.226,.365)
  for(const y of [1.127,1.241])box(g,gild,-.55,y,-2.545,.443,.017,.371)
  oval(g,gold,-.55,1.19,-2.359,.038,.031,.023)
  for(const x of [1.027]){
    cyl(g,gild,x,1.457,-3.128,.013,.653).rotation.z=-.406
    const feather=group(g,x+.24,1.943,-3.128)
    feather.rotation.z=-.538
    oval(feather,ivory,0,0,0,.104,.426,.022)
    for(let i=-5;i<=5;i++)for(const s of sides)line(feather,0xd5b16b,[0,i*.049-.049,.025],[s*(.074-.004*i*i/2),i*.05+.036,.013],.005,.003)
    line(feather,gild,[0,-.367,.028],[0,.365,.028],.005)
    cyl(g,0x30574c,x-.1,1.156,-3.128,.103,.166,.134,8)
    cyl(g,gild,x-.1,1.243,-3.128,.105,.037,.1,8)
  }
  for(const side of sides){
    const x=side<0?-1.293:1.992
    line(g,0x705129,[x,2.628,-3.071],[x,5.74,-3.071],.012)
    cyl(g,gild,x,2.708,-3.071,.064,.178,.116)
    cyl(g,glow,x,2.47,-3.071,.101,.376,.313,28)
    cyl(g,gold,x,2.278,-3.071,.32,.026,.32,28)
    cyl(g,gild,x,2.323,-3.071,.282,.009,.293,28)
    for(let i=0;i<22;i++){
      const a=i*TAU/22,s=Math.sin(a),c=Math.cos(a)
      line(g,gild,[x+.31*s,2.289,-3.071+.31*c],[x+.279*s,2.35,-3.071+.279*c],.004,.006)
    }
    oval(g,glow,x,2.268,-3.071,.201,.058,.201)
    halo(root,x,2.347,-2.771,1.72,'#ffba50',.49)
  }
}
function lift(g){
  box(g,dark,0,1.655,7.888,3.16,3.31,.283)
  for(const s of sides){
    const x=.658*s
    box(g,trim,x,1.476,7.715,1.286,2.95,.075)
    for(const y of [.741,2.107]){
      box(g,gild,x,y,7.66,1.111,1.299,.055)
      box(g,wood,x,y,7.635,1.046,1.232,.049)
      box(g,gild,x,y,7.602,.454,.454,.045).rotation.z=PI/4
      box(g,dark,x,y,7.576,.391,.391,.042).rotation.z=PI/4
    }
    box(g,gild,s*1.417,1.528,7.646,.085,3.05,.15)
    cyl(g,gold,s*.17,1.25,7.551,.024,.505)
  }
  box(g,gild,0,3.027,7.651,3.02,.115,.224)
  box(g,gold,0,.02,7.55,3.02,.04,.685)
  oval(g,gild,0,3.43,7.631,.461,.418,.118)
  oval(g,ivory,0,3.43,7.575,.404,.358,.118)
  for(let i=-4;i<=4;i++){
    const angle=i*.336
    line(g,ink,[.235*Math.sin(angle),3.43+.242*Math.cos(angle),7.443],[.291*Math.sin(angle),3.43+.29*Math.cos(angle),7.443],.01,.014)
  }
  oval(g,gild,0,3.33,7.43,.048,.048,.03)
  line(g,ink,[0,3.33,7.443],[.211,3.617,7.443],.021,.009)
}

function shell(g,blocks,rnd){
  const ambient=new T.MeshBasicMaterial({
    map:paint(128,128,c=>{
      const gr=c.createLinearGradient(0,0,0,128)
      gr.addColorStop(0,'#200c1be0');gr.addColorStop(.36,'#15091465');gr.addColorStop(1,'#13061300')
      c.fillStyle=gr;c.fillRect(0,0,128,128)
    }),
    transparent:true,depthWrite:false
  })
  plane(g,ceiling(),0,5.7,0,14.08,16.04).rotation.x=PI/2
  box(g,dark,0,-.106,0,14.05,.19,16.06)
  const planks=['#9a5942','#864438','#90503e'].map((v,i)=>patina(v,'wood',57+i))
  for(let i=0;i<46;i++){
    const offset=i%2?1.67:0
    for(let x=-8.75+offset;x<7.01;x+=3.5)box(g,planks[Math.floor(rnd()*3)],x,-.017,-8+(i+.5)*16/46,3.486,.034,16/46-.01)
  }
  plane(g,rug(),0,.007,.451,7.05,12.796).rotation.x=-PI/2
  const wall=damask(),windowMat=glass()
  for(const s of sides){
    for(const side of [false,true]){
      const panel=side?group(g,7*s,0,0):group(g,0,0,8*s)
      panel.rotation.y=side?-s*PI/2:s<0?0:PI
      const w=side?16:14
      plane(panel,ambient,0,.013,.906,w,1.824).rotation.x=-PI/2
      plane(panel,ambient,0,4.898,.038,w,1.223)
      plane(panel,wall,0,2.865,0,w,5.73)
      for(const [y,h,d,c] of [[.503,1.006,.106,dark],[.063,.126,.217,wood],[1.025,.109,.255,wood],[1.104,.042,.294,gild],[5.24,.104,.173,trim],[5.304,.045,.24,gild],[5.406,.145,.274,wood],[5.566,.196,.449,dark]]){
        box(panel,c,0,y,.012,w,h,d)
      }
      for(let x=-w/2+.5;x<w/2;x++){
        box(panel,wood,x,.556,.061,.92,.774,.04)
        box(panel,dark,x,.556,.078,.81,.674,.037)
      }
      for(const x of side?[-6.18,-2.15,2.15,6.18]:[-6.083,-2.618,2.618,6.083]){
        cyl(panel,0x735157,x,2.684,.189,.146,5.368,.172)
        for(let i=0;i<7;i++){
          const a=i*PI/6
          cyl(panel,0x916769,x+.149*Math.cos(a),2.69,.189+.149*Math.sin(a),.023,4.72,.028,6)
        }
        for(const [y,r,h,c] of [[.201,.229,.402,dark],[.436,.221,.07,gild],[4.929,.191,.064,gild],[5.057,.225,.131,wood],[5.223,.288,.17,gild]]){
          cyl(panel,c,x,y,.189,r,h,r*.89)
        }
      }
      if(side){
        for(const x of [-4.19,4.19]){
          plane(panel,windowMat,x,3.011,.027,3.63,4.32)
          box(panel,gild,x,1.074,.237,3.7,.106,.426)
          for(const sign of sides)for(let i=0;i<4;i++){
            const u=x+sign*(1.529+i*.093)
            cyl(panel,i%2===0?0xbc782d:0x8b4f27,u,3.13,.269+.03*(i%2),.112,4.144,.098,10)
          }
        }
        bookshelf(group(panel,0,0,.184),rnd)
        blocks.push(s<0?[-7,-6.16,-1.59,1.59]:[6.16,7,-1.59,1.59])
      }
    }
    for(const z of [-7.61,7.683]){
      const book=group(g,4.357*s,0,z)
      if(z>0)book.rotation.y=PI
      bookshelf(book,rnd)
      blocks.push([book.position.x-1.5,book.position.x+1.5,z-.684,z+.684])
    }
  }
  box(g,wood,0,2.719,-7.86,4.895,4.75,.224)
  box(g,gild,0,2.864,-7.718,4.63,4.166,.066)
  box(g,dark,0,2.864,-7.65,4.535,4.072,.107)
  for(const s of sides){
    for(let i=0;i<7;i++)cyl(g,i%2===0?0xc38737:0x975829,s*(1.519+.149*i),2.731,-7.345+.065*(i%2),.124,5.12,.127,12)
  }
  oval(g,gild,0,3.68,-7.551,.849,.849,.095)
  oval(g,0x7d2831,0,3.68,-7.509,.754,.754,.095)
  const seal=paint(256,256,c=>{
    c.fillStyle='#f6ca68';c.font='bold 199px KaiTi, serif';c.textAlign='center';c.fillText('油',128,195)
  })
  plane(g,new T.MeshBasicMaterial({map:seal,transparent:true,alphaTest:.45}),0,3.68,-7.395,1.234,1.234)
  lift(g)
}
export function createOffice(){
  const root=group(),room=group(root),blocks=[[-2.46,2.46,-5.5,-2.25]]
  root.name='湯婆婆 · office'
  root.userData.blocks=blocks
  const lampshade=new T.MeshBasicMaterial({color:0xffe4a1})
  shell(room,blocks,rng(195))
  desk(room,root,lampshade)
  bake(room)
  const animate=yubaba(root)
  const key=new T.PointLight(0xffefda,13,11,1.68)
  key.position.set(-2.21,3.56,-2.469)
  const fill=new T.PointLight(0xffd5a1,18,12,1.64)
  fill.position.set(1.25,3.36,3.16)
  root.add(key,fill)
  function update(t,night=0){
    animate(t)
    key.intensity=13+.16*Math.sin(t*3.56)+night*1.7
    fill.intensity=11+night*2
  }
  let shot
  function confront(active,t){
    if(!active){if(shot)shot.visible=false;return}
    if(!shot)shot=negotiation(root)
    shot.visible=true;shot.userData.animate(t)
  }
  update(0)
  return {root,update,confront}
}

// 017 is staged in the clear space before the desk. The portrait shares the
// sculpt of 016, with a separate open jaw and lifted, recoiling traveller.
function negotiation(root){
 const stage=group(root,0,0,1.03),head=root.userData.portrait.clone()
 stage.add(head)
 const eyes=head.children.at(-1)
 eyes.scale.set(1,1.16,1.014)
 head.position.set(0,1.984,0)
 const mouth=group(head,-.16,-.502,.664)
 const throat=group(mouth)
 throat.rotation.y=-1.002;throat.rotation.x=-.13
 oval(throat,skin,0,-.047,-.049,.417,.315,.174)
 oval(throat,0x562528,0,0,.01,.306,.239,.154)
 oval(throat,0x301720,0,0,.035,.277,.213,.16)
 oval(throat,0xb55356,0,-.12,.157,.198,.053,.042)
 for(const s of sides)for(let i=-3;i<=3;i++){
  const x=i*.059
  oval(throat,ivory,x,s*(.172-x*x*.79),.159-x*x*.83,.037,.032,.023)
 }
 curve(throat,crease,.009,[[-.319,.075,-.02],[-.277,-.136,.041],[-.168,-.233,.045],[0,-.257,.022]])
 bake(throat)
 const cloth=group(stage)
 oval(cloth,0x223861,0,1.015,-.465,.847,1.034,.878)
 oval(cloth,0x264573,0,.494,-.61,.934,.941,.978)
 oval(cloth,0x293865,0,1.243,.188,.619,.461,.429)
 for(const s of sides){
  const arm=group(cloth,s*.794,1.41,-.179)
  oval(arm,0x355690,0,.083,0,.395,.463,.469)
  oval(arm,0x254079,s*.086,.031,.247,.23,.279,.27)
  for(let k=0;k<7;k++)oval(arm,0x18233c,s*.157+.166*Math.cos(k*.893),.032+.163*Math.sin(k*.893),.435,.086,.097,.115)
  line(arm,skin,[s*.167,.05,.455],[s*.166,-.197,.55],.099,.069,15)
  for(let j=0;j<4;j++){
   const pt=s*.158+.066*Math.cos(j*.96)
   line(arm,skin,[pt,-.179,.54+j*.019],[pt,-.29-.039*Math.sin(j+.4),.561+j*.029],.032,.023)
   oval(arm,0xb81f32,pt,-.281-.038*Math.sin(j+.4),.58+j*.028,.014,.029,.015)
   oval(arm,gold,pt-.015,-.233,.56+j*.026,.037,.028,.031)
   oval(arm,[0x53bfa9,0xc82c5d,0x33df86,0xeea3da][j],pt-.038,-.225,.579+j*.031,.021,.022,.022)
  }
  line(cloth,0xd8aa54,[.41*s,1.51,.329],[0,1.077,.684],.026)
 }
 box(cloth,gold,0,1.086,.696,.166,.166,.04).rotation.z=PI/4
 box(cloth,0xc22831,0,1.086,.722,.12,.12,.035).rotation.z=PI/4
 bake(cloth);cels(stage)
 // A low stool supports the split stance even when the inspection
 // camera is pulled back far enough to see below the original framing.
 const riser=group(stage,.057,0,1.063)
 for(const [h,r,c] of [[.046,.409,dark],[.091,.396,gild],[.119,.369,wood],[.388,.378,gild],[.42,.412,wood],[.457,.42,0x8d2935]])cyl(riser,c,0,h,0,r,.084,r,36)
 cyl(riser,wood,0,.25,0,.339,.275,.357,36)
 bake(riser)
 const girl=createTraveler()
 stage.add(girl.root);cels(girl.root)
 girl.root.userData.setExpression?.('surprised',1)
 girl.root.position.set(.057,.502,1.063)
 girl.root.scale.setScalar(1.122)
 stage.userData.animate=t=>{
   const pulse=Math.sin(t*3.4),voice=Math.sin(t*9.3)
   head.rotation.set(.177+.028*pulse,-.046,.035)
   head.position.y=1.972+.013*Math.sin(t*3)
   mouth.scale.y=.968+.087*voice
   girl.update(t)
   eyes.scale.y=1.15+.039*voice
   girl.root.rotation.y=PI+.318+.017*Math.sin(t*2.35)
   girl.root.userData.recoil(t)
 }
 return stage
}
