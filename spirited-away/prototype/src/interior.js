import * as T from '../lib/three.module.js'
import {cels} from './paint.js'
import {PI,group,obj,box,cyl,line,plane,shadow,paint,patina,fadeTex,rng,batch,plaque} from './art.js'

// The bath floor, pine screens and round tubs use the supplied frames 015, 025, 027 and 028.
const ink=0x361626, dark=0x552128, red=0xbf2920, scarlet=0xf44325,
      teal=0x265955, bronze=0xae6231, gold=0xffbd4c, cream=0xffdf96, black=0x251b21
const basic=(color,map=null)=>new T.MeshBasicMaterial({color,map})
const tau=PI*2
function pineScreen(){
  const rand=rng(331)
  return paint(1536,900,(c,w,h)=>{
    const ellipse=(x,y,a,b,color,rot=0)=>{
      c.fillStyle=color
      c.beginPath();c.ellipse(x,y,a,b,rot,0,tau);c.fill()
    }
    const grad=c.createLinearGradient(0,0,0,h)
    grad.addColorStop(0,'#c9844e');grad.addColorStop(.24,'#ffdb90')
    grad.addColorStop(.7,'#ffce81');grad.addColorStop(1,'#b26548')
    c.fillStyle=grad;c.fillRect(0,0,w,h)
    for(let i=0;i<1300;i++){
      const s=rand()**3
      ellipse(rand()*w,rand()*h,15+s*115,1+6*s,rand()>.54?'#fff4b718':'#d25e3514')
    }
    function canopy(x,y,size,rot){
      c.save();c.translate(x,y);c.rotate(rot);c.scale(size,size)
      // A scalloped crown outlined with fine, tapered groups of needles.
      for(let i=0;i<12;i++){
        const ox=(i-6)*19,oy=10-Math.cos(ox*.012)*40
        ellipse(ox,oy,32+rand()*24,24+rand()*25,'#355441',rand()*.45-.15)
      }
      for(let i=0;i<80;i++){
        const xx=rand()*240-120,yy=-52*Math.cos(xx*.012)+rand()*41-16
        const shade=['#486039','#647f42','#738d49','#8faa4b','#a5b85c'][Math.min(4,Math.floor(rand()*1.8+(-yy-22)*.062+1))]||'#506943'
        ellipse(xx,yy,14+rand()*21,11+rand()*15,shade,rand()*.45-.23)
        for(let j=0;j<13;j++){
          const ox=xx+rand()*30-14,oy=yy+rand()*20-12
          ellipse(ox,oy,rand()*7+.5,1+rand(),j%2?'#e5ee8055':'#2f4e3755',rand()*2-.95)
        }
      }
      c.restore()
    }
    function branch(x,y,u,v,diameter,taper){
      const len=Math.hypot(u-x,v-y)
      c.save();c.translate(x,y);c.rotate(Math.atan2(v-y,u-x))
      const offsets=[0,.06,.09,.05,.01,-.045,-.04,.025,0]
      const pt=(i,f)=>[i*len/8,(diameter+(taper-diameter)*i/8)*(f+offsets[i])]
      c.beginPath()
      for(let i=0;i<=8;i++)c.lineTo(...pt(i,-.5))
      for(let i=8;i>=0;i--)c.lineTo(...pt(i,.5))
      const b=c.createLinearGradient(0,-diameter*.5,0,diameter*.5)
      b.addColorStop(0,'#c79454');b.addColorStop(.44,'#916044');b.addColorStop(1,'#513222')
      c.fillStyle=b;c.fill()
      for(let l=0;l<diameter*.21;l++){
        const f=rand()-.5
        c.strokeStyle=['#eed09670','#31161488','#562f2890','#a27245'][l%4]
        c.lineWidth=.5+rand()*diameter*.021;c.beginPath()
        const a=Math.floor(rand()*7)
        for(let i=a;i<Math.min(a+2+rand()*7,9);i++)c.lineTo(...pt(i,f+rand()*.05))
        c.stroke()
      }
      c.restore()
    }
    function pine(x,y,s,flip){
      c.save();c.translate(x,y);c.scale(s*flip,s)
      branch(-144,5,-45,-215,244,157);branch(-65,-173,18,-397,168,110)
      branch(2,-370,-22,-606,121,76);branch(-29,-598,86,-760,77,40)
      for(const [a,b,d,e,size,rot] of [
        [-30,-216,-310,-320,1.44,-.16],[15,-338,443,-440,1.53,.05],[-4,-420,-167,-491,1.26,-.06],
        [-12,-524,-385,-562,1.47,-.05],[-23,-563,132,-641,1.26,.08],[57,-715,-110,-698,1.36,-.1],
        [51,-711,327,-708,1.26,.12],[71,-740,62,-766,1.4,-.03]
      ]){
        const mx=a+(d-a)*.48
        branch(a,b,mx,b-87,size*43,25);branch(mx,b-87,d,e,25,9)
        branch(mx,b-87,d+(a-d)*.25,e-27,15,7)
        canopy(d,e,size,rot)
      }
      for(const [x,y] of [[-115,-160],[-62,-263],[9,-329],[-31,-465],[-9,-572]]){
        ellipse(x,y,13,41,'#e6c693',.23);ellipse(x+2,y,9,34,'#7d915a',.23)
      }
      c.restore()
    }
    pine(1350,936,.66,-1);pine(602,908,1.03,1)
    for(let i=0;i<35000;i++){
      c.fillStyle=rand()>.5?'#fffbc31b':'#33163812'
      c.fillRect(rand()*w,rand()*h,1+rand()*3,rand()*8)
    }
    for(let x=0;x<w;x+=32){
      c.fillStyle='rgba(131,56,28,'+rand()*.1+')';c.fillRect(x,0,32,h)
      c.fillStyle='#64371e80';c.fillRect(x,0,1.5,h)
      c.fillStyle='#ffe6a1bb';c.fillRect(x+2,0,1.5,h)
    }
  })
}

function cedarFloor(){
  const rand=rng(745)
  return paint(2048,2048,(c,w,h)=>{
    for(let i=0;i<40;i++){
      const y=i*h/40
      c.fillStyle=['#be693e','#ce7a49','#ce8653','#da8350','#c37348','#da905d'][Math.floor(rand()*6)]
      c.fillRect(0,y,w,h/40+1)
      const seam=rand()*w
      c.fillStyle='#5c2f23';c.fillRect(0,y,w,2);c.fillRect(seam,y,2,h/40)
      c.fillStyle='#ffdd9d';c.fillRect(0,y+2,w,1.5);c.fillRect(seam+2,y,1,h/40)
      for(let j=0;j<530;j++){
        const x=rand()*w,z=y+rand()*h/40,s=1+rand()**2*270
        c.fillStyle=rand()>.4?'#ffe2a61b':'#5b161818'
        c.beginPath();c.moveTo(x,z);c.quadraticCurveTo(x+s*.5,z+6*rand()-3,x+s,z);c.lineTo(x+s*.55,z+rand()*3);c.fill()
      }
    }
    const v=c.createRadialGradient(w/2,h/2,280,w/2,h/2,w*.61)
    v.addColorStop(0,'#ffda8a38');v.addColorStop(1,'#3a1321ac')
    c.fillStyle=v;c.fillRect(0,0,w,h)
    for(let x of [440,794,1254,1608]){
      const g=c.createLinearGradient(x-85,0,x+85,0)
      g.addColorStop(0,'#ffc97400');g.addColorStop(.5,'#ffefa979');g.addColorStop(1,'#ffc97400')
      c.fillStyle=g
      for(let i=0;i<380;i++)c.fillRect(x-rand()*100,rand()*h,rand()*240,rand()*10)
    }
    for(let x of [792,1256]){
      c.fillStyle='#612826';c.fillRect(x-8,0,16,h)
      c.fillStyle='#fac279';c.fillRect(x-6,0,12,h)
      c.fillStyle='#8b4f35';c.fillRect(x-4,0,8,h)
    }
  })
}

function joinery(){
  // Backlit timber lattice with a frieze of brass florets.
  const pane=paint(512,512,(c,w,h)=>{
    const g=c.createLinearGradient(0,0,0,h)
    for(const [i,col] of [[0,'#bb5422'],[.24,'#ffc149'],[.56,'#fff2ac'],[1,'#d65c25']])g.addColorStop(i,col)
    c.fillStyle=g;c.fillRect(0,0,w,h)
    c.fillStyle='#601f17'
    for(let j=0;j<=12;j++)c.fillRect(j*w/12-4,0,8,h)
    for(let j=0;j<=7;j++)c.fillRect(0,j*h/7-3,w,6)
    for(let j=0;j<=3;j++)c.fillRect(j*w/3-9,0,18,h)
    for(let y of [30,65,447,482])c.fillRect(0,y,w,5)
    for(let k=0;k<4;k++)for(let j=0;j<4;j++)c.fillRect(k*128+j*21,0,4,70)
  })
  const frieze=paint(1024,128,(c,w,h)=>{
    c.fillStyle='#64152b';c.fillRect(0,0,w,h)
    for(let y of [8,116]){
      c.fillStyle='#ffcc52';c.fillRect(0,y,w,5)
      c.fillStyle='#eb5930';c.fillRect(0,y+5,w,3)
    }
    for(let x=0;x<w;x+=128){
      c.strokeStyle='#ffbc4c';c.lineWidth=4
      c.beginPath();c.moveTo(x-95,64);c.bezierCurveTo(x,8,x,120,x+95,64);c.stroke()
      c.save();c.translate(x,64)
      for(let i=0;i<6;i++){
        c.rotate(PI/3);c.fillStyle=i%2?'#7bcc9a':'#32a484'
        c.beginPath();c.ellipse(0,26,10,19,0,0,tau);c.fill();c.stroke()
      }
      c.fillStyle='#ff923c';c.beginPath();c.arc(0,0,15,0,tau);c.fill();c.stroke()
      c.restore()
    }
  })
  const tile=paint(128,128,(c,w,h)=>{
    c.fillStyle='#55302c';c.fillRect(0,0,w,h)
    c.strokeStyle='#ca8445';c.lineWidth=3;c.strokeRect(9,9,110,110)
    c.fillStyle='#1e383b';c.fillRect(14,14,100,100);c.translate(64,64)
    for(let i=0;i<8;i++){
      c.rotate(PI/4);c.beginPath();c.ellipse(0,24,9,19,0,0,tau);c.stroke()
    }
  })
  tile.wrapS=tile.wrapT=T.RepeatWrapping;tile.repeat.set(9,10)
  return {pane:basic(0xffe6c0,pane),frieze,tile}
}

function lathe(g,material,x,y,z,profile,n=28){
  const mesh=new T.LatheGeometry(profile.map(v=>new T.Vector2(...v)),n)
  return obj(g,mesh,material,x,y,z)
}
function egg(g,c,x,y,z,w,h,d,n=10,m=6){
  const a=obj(g,new T.SphereGeometry(1,n,m),c,x,y,z)
  a.scale.set(w,h,d);return a
}

function bathGuest(g,x,y,z,angle,size,towel,standing=false){
  const f=group(g,x,y,z)
  f.rotation.y=angle;f.scale.setScalar(size)
  const yolk=0xf6da87
  lathe(f,yolk,0,0,0,[
    [0,-.61],[.46,-.56],[.594,-.427],[.61,-.22],[.548,.14],[.49,.336],
    [.421,.46],[.326,.558],[.19,.626],[.082,.65],[0,.651]
  ],28)
  for(const s of [-1,1]){
    const e=group(f,.247*s,.334,.417)
    e.rotation.y=.52*s;e.rotation.x=-.29
    egg(e,black,0,0,0,.091,.093,.021,20,10)
    egg(e,0xfff9ea,0,0,.004,.086,.087,.024,20,10)
    egg(e,black,.006*s,.007,.026,.022,.023,.008,12,8)
    egg(f,yolk,.529*s,-.09,.117,.095,.34,.2).rotation.z=s*(standing?.53:.22)
    if(standing)egg(f,0xfda346,s*.24,-.59,.19,.21,.047,.31)
  }
  const happy=(towel&&size<1)||standing&&angle>0
  egg(f,0xd88248,0,happy?.132:.174,.549,.198,.071,.149)
  egg(f,0x7b3b2a,0,happy?.191:.209,.586,.222,happy?.074:.027,.146)
  if(happy)egg(f,0xf89583,0,.16,.707,.114,.027,.021,9,5)
  egg(f,0xe9a264,0,.236,.565,.249,.055,.178)
  egg(f,0xe9a264,0,.267,.576,.105,.053,.102)
  for(const s of [-1,1])egg(f,0x693623,s*.039,.291,.646,.009,.017,.011,6,3)
  if(towel){
    // Drape both the hem and the fine seam over the crown.
    const a=group(f,.043,.628,0)
    a.rotation.z=-.093;a.rotation.y=.31
    function cloth(u,v,h){
      const x=u*.202+.012*Math.sin(v*3+.34)
      return new T.Vector3(x,.04+h-.92*x*x-.064*v*v+.007*Math.cos(u*8+v),.223*v+.021*Math.cos(u*2.4))
    }
    const towelGeo=new T.PlaneGeometry(1,1,12,9)
    for(let j=0;j<=9;j++)for(let i=0;i<=12;i++){
      const p=cloth(i/6-1,j/4.5-1,0)
      towelGeo.attributes.position.setXYZ(13*j+i,p.x,p.y,p.z)
    }
    towelGeo.computeVertexNormals()
    obj(a,towelGeo,towelMat)
    for(const v of [-1,1]){
      const rim=Array.from({length:13},(_,i)=>cloth(i/6-1,v,0))
      obj(a,new T.TubeGeometry(new T.CatmullRomCurve3(rim),13,.022,6),0xfdfbf3)
    }
  }
}

const towelMat=new T.MeshLambertMaterial({color:0xeae9de,side:T.DoubleSide})

const tubCedar=patina('#aa5e34','wood',179)
function tub(g,x,z,r,height,lightWood=false){
  const p=group(g,x,0,z)
  const n=lightWood?14:36
  const wall=lightWood?cream:tubCedar
  const rim=r*.08
  const hs=height*.04
  shadow(p,0,0,0,5.4*r,5.4*r)
  lathe(p,wall,0,0,0,[
    [r*.92,.004],[r,.09*height],[r,height-hs],
    [r-rim*.21,height],[r-rim*.82,height],[r-rim,height-hs],[r-rim,height*.4]
  ],n)
  for(const h of [.17,.78]){
    const y=h*height
    lathe(p,lightWood?bronze:dark,0,0,0,[[r,y-hs],[1.022*r,y-hs],[1.022*r,y+hs],[r,y+hs]],n)
    lathe(p,lightWood?gold:0xd4995b,0,0,0,[[r*1.024,y-hs*.4],[r*1.024,y+hs*.4]],n)
  }
  for(let i=0;i<n;i++){
    const a=tau*i/n,d=group(p)
    d.rotation.y=a
    box(d,lightWood?bronze:dark,0,height*.525,r,.009,height*.882,.008)
    box(d,lightWood?bronze:dark,0,height,r-rim*.5,.008,.006,rim*.7)
  }
  if(!lightWood){
    // Wound rope, with two strands twisting around the tub.
    const rope=[]
    for(let i=0;i<=180;i++){
      const t=i/180*tau,d=r*1.025
      rope.push(new T.Vector3(Math.sin(t)*d,.642,Math.cos(t)*d))
    }
    obj(p,new T.TubeGeometry(new T.CatmullRomCurve3(rope),180,.036,6),0xb49860)
    for(let i=0;i<158;i++){
      const t=(i+.5)/158*tau,d=r*1.044
      line(p,0x73532d,[Math.sin(t-.012)*d,.617,Math.cos(t-.012)*d],[Math.sin(t+.012)*d,.667,Math.cos(t+.012)*d],.0055,.007,4)
    }
    lathe(p,0xc68e67,0,0,0,[[r*.98,0],[r*1.067,.05],[r*1.091,.159],[r*1.067,.222],[r,.271]],n)
  }
  return p
}

function overflow(tub,angle,width,flow){
  const water=group(tub)
  water.rotation.y=angle
  const foam=0xbbe8da,wash=0x6fa385
  const contour=[[1.59,.775,1.36],[1.73,.854,1.19],[1.84,.879,1.11],[1.89,.822,1],
    [1.91,.742,.92],[1.936,.32,.85],[2.033,.211,.81],[2.051,.074,.94],[2.121,.046,1.47]]
  const section=new T.PlaneGeometry(1,1,6,contour.length-1)
  const pos=section.attributes.position
  contour.forEach(([z,y,s],i)=>{
    for(let j=0;j<=6;j++){
      const k=i*7+j,t=j/6-.5
      pos.setXYZ(k,t*s*width+.013*Math.sin(k*.78),y+.006*Math.sin(k+.4),z-.081*t*t+.017*Math.cos(j*2.67))
    }
  })
  section.computeVertexNormals()
  obj(water,section,flow)
  for(const sign of [-1,1]){
    const x=sign*width*.45
    line(water,foam,[x,.843,1.882],[x+.01,.643,1.909],.018,.001,6)
    egg(water,foam,x,.057,2.137,.073,.028,.127,8,4)
    egg(water,foam,x*.82,.158,2.139,.019,.032,.022,8,4)
    egg(water,wash,x,.027,2.104,width*.69,.03,.284,9,4)
    line(water,foam,[x,.046,2.373],[x+.062,.045,2.357],.012,.006,5)
  }
}

export function createHall(){
  const root=group(),g=group(root),guests=group(root)
  const blocks=root.userData.blocks=[]
  const rand=rng(1936)
  const mural=pineScreen(),{pane,frieze,tile}=joinery()
  const vermilion=patina('#e53727'),beams=patina('#823224'),lamp=basic(0xfff3bf)
  const luminous=new T.MeshLambertMaterial({color:0xffd489,emissive:0xff7333,emissiveIntensity:.56})
  const glows=[]
  const walls=[group(g,0,0,-10),group(g,9,0,0),group(g,0,0,10),group(g,-9,0,0)]
  plane(g,cedarFloor(),0,0,0,18.1,20.1).rotation.x=-PI/2
  plane(g,tile,0,14.21,0,18.1,20.1).rotation.x=PI/2
  for(let i=-4;i<=4;i++)box(g,dark,2*i,14.14,0,.093,.12,20)
  for(let i=-5;i<=5;i++)box(g,dark,0,14.14,2*i,18,.12,.093)

  function globe(o,x,y,z,scale=1){
    const p=group(o,x,y,z)
    p.scale.setScalar(scale)
    egg(p,lamp,0,0,0,.19,.19,.19)
    cyl(p,gold,0,-.179,0,.132,.067,.067,10)
    line(p,bronze,[0,-.216,0],[0,-.372,-.29],.023)
    line(p,bronze,[0,-.372,-.29],[0,-.372,-.59],.028)
    glows.push(p)
  }
  function lift(o,x,text){
    const a=group(o,x,0,0)
    box(a,ink,0,2.12,.16,3.64,4.24,.32)
    for(const s of [-1,1]){
      const d=group(a,.653*s,1.545,.375)
      box(d,teal,0,0,0,1.294,3.07,.105)
      box(d,dark,0,0,.071,1.165,2.93,.073)
      box(d,pane,0,.376,.11,.96,1.9,.055)
      for(let j=-2;j<=2;j++)box(d,red,j*.22,.38,.16,.042,2,.05)
      for(let yy of [-1.36,-.636,1.381])box(d,gold,0,yy,.135,1.08,.037,.04)
      box(d,red,0,-.995,.14,.971,.6,.067)
      box(d,gold,0,-.995,.184,.332,.332,.025).rotation.z=PI/4
      box(d,teal,0,-.995,.201,.245,.245,.022).rotation.z=PI/4
      egg(d,gold,0,-.995,.244,.105,.105,.04)
      line(d,gold,[-.47*s,-.34,.208],[-.47*s,.019,.208],.034)
      box(a,vermilion,s*1.507,1.68,.39,.294,3.36,.41)
      for(let h of [.172,2.965,3.194])box(a,gold,s*1.507,h,.39,.378,.096,.479)
      globe(a,s*1.52,2.389,1.124,1.05)
    }
    box(a,red,0,3.255,.442,3.78,.201,.526)
    box(a,gold,0,3.126,.683,3.65,.049,.063)
    box(a,teal,0,3.707,.545,3.51,.687,.22)
    plane(a,frieze,0,3.7,.66,3.46,.509)
    box(a,gold,0,3.704,.78,1.85,.801,.23)
    plaque(a,text,0,3.704,.904,1.786,.748,'#371725','#ffdf86',.8)
    for(let i=-9;i<=9;i++){
      const dx=i*.212,h=4.21+.16*(i/9)**4
      const e=box(a,teal,dx,h,.642,.225,.157,1.07)
      e.rotation.x=.29
      const cap=cyl(a,bronze,dx,h-.092,.65,.084,1.19,.084,9)
      cap.rotation.x=PI/2+.29
      egg(a,gold,dx,h-.241,1.201,.066,.067,.032,7,4)
    }
    box(a,bronze,0,.024,.44,3.267,.048,.682)
  }

  walls.forEach((wall,index)=>{
    wall.rotation.y=-index*PI/2
    const w=index%2?20:18
    box(wall,dark,0,7,-.15,w+.22,14.62,.29)
    box(wall,beams,0,.25,.034,w,.5,.091)
    box(wall,gold,0,.488,.088,w,.033,.05)
    if(index===0){
      plane(wall,mural,0,2.327,.043,7.36,4.638)
      lift(wall,-5,'釜場');lift(wall,5,'上階')
      for(const s of [-1,1])plane(wall,pane,7.94*s,2.465,.031,2.166,3.968)
      blocks.push([-6.86,-3.14,-10,-9.28],[3.14,6.86,-10,-9.28])
    }else{
      for(const s of [-1,1]){
        const screen=plane(wall,mural,s*w*.25,2.499,.027,w*.5,4.077)
        if(s<0){
          // Flip UVs so geometry batching preserves front-facing normals.
          screen.geometry=screen.geometry.clone()
          const uv=screen.geometry.attributes.uv
          for(let i=0;i<uv.count;i++)uv.setX(i,1-uv.getX(i))
        }
      }
      if(index===2){
        lift(wall,0,'大橋')
        blocks.push([-1.84,1.84,9.28,10])
      }
    }
    for(const s of [-1,1]){
      const x=(w*.5-.217)*s
      box(wall,vermilion,x,2.29,.169,.503,4.58,.374)
    }
    const positions=index%2?[-7.1,-.1,7.1]:index===0?[-7.24,7.24]:[-6.52,6.52]
    for(const x of positions){
      cyl(wall,vermilion,x,2.155,.412,.267,4.31,.32)
      for(const [y,r,h,c] of [
        [.099,.408,.198,ink],[.347,.372,.324,teal],[.537,.374,.056,gold],
        [3.643,.309,.09,gold],[3.916,.353,.371,red],[4.115,.425,.085,gold]
      ])cyl(wall,c,x,y,.412,r,h)
      for(const s of [-1,1])globe(wall,x+s*.227,2.81,1.044,1.23)
      if(index%2){
        const z=index===1?x:-x,a=index===1?8.57:-8.57
        blocks.push([a-.4,a+.4,z-.4,z+.4])
      }
    }
    for(let story=0;story<3;story++){
      const y=4.518+3.217*story,p=group(wall,0,y,0)
      box(p,beams,0,-.124,.837,w,.29,1.694)
      box(p,red,0,-.155,1.62,w,.349,.243)
      box(p,gold,0,.048,1.703,w,.047,.113)
      box(p,teal,0,-.376,1.51,w,.09,.21)
      for(let j=0;j<8;j++){
        const a=-w/2+(j+.5)*w/8
        plane(p,pane,a,1.54,.016,w/8-.12,2.546)
        box(p,vermilion,a-w/16,1.4,.079,.127,2.99,.145)
        if(j%2===0)plane(p,frieze,a+w/16,-.167,1.745,w/4,.293)
        for(const s of [-1,1]){
          const b=a+s*w/32
          box(p,dark,b,-.338,.822,.122,.226,1.31)
          box(p,scarlet,b,-.437,1.17,.161,.16,.469)
          box(p,gold,b,-.443,1.429,.102,.078,.044)
        }
      }
      for(let h of [.191,.63,1.039]){
        box(p,scarlet,0,h,1.524,w,.079,.123)
        box(p,gold,0,h+.043,1.571,w,.024,.063)
      }
      for(let j=-23;j<24;j++)box(p,red,j*w/48,.597,1.523,.062,.927,.073)
      for(let j=-2;j<=2;j++){
        const x=j*(w-3.05)/4
        box(p,red,x,1.471,1.179,.245,2.997,.245)
        for(let h of [.137,2.584]){
          box(p,teal,x,h,1.183,.339,.193,.323)
          box(p,gold,x,h+.087,1.183,.386,.063,.387)
        }
        box(p,scarlet,x,2.724,1.18,.616,.134,.426)
        if(j%2===0){
          egg(p,lamp,x,1.768,1.533,.17,.174,.17)
          cyl(p,gold,x,1.572,1.533,.121,.08,.068,10)
        }
      }
    }
  })

  // Lacquered hanging lamps in the well between the two galleries.
  for(let s of [-1,1])for(let z of [-6,0,6]){
    const a=group(g,3.808*s,5.07+(z===0?.947:0),z)
    cyl(a,ink,0,4.8,0,.026,8.61,.026,6)
    lathe(a,luminous,0,0,0,[[.167,-.476],[.363,-.345],[.461,0],[.363,.345],[.167,.476]],16)
    for(let i=0;i<8;i++){
      const p=group(a);p.rotation.y=i*PI/4
      for(let sign of [-1,1])line(p,red,[0,0,.464],[0,.359*sign,.374],.014,.014,5)
    }
    for(let sign of [-1,1]){
      cyl(a,red,0,.422*sign,0,.325,.11)
      cyl(a,gold,0,.492*sign,0,.264,.061)
    }
    egg(a,gold,0,-.586,0,.073,.08,.073)
    cyl(a,scarlet,0,-.808,0,.045,.316,.096,9)
    glows.push(a)
  }

  const water=basic(0xffffff,paint(512,512,(c,w,h)=>{
    const grad=c.createRadialGradient(256,256,0,256,256,256)
    grad.addColorStop(0,'#c0c977');grad.addColorStop(.7,'#a4bc69');grad.addColorStop(.98,'#75a98e')
    grad.addColorStop(1,'#c4e6c9');c.fillStyle=grad;c.fillRect(0,0,w,h)
    for(let i=0;i<320;i++){
      c.beginPath()
      c.strokeStyle=i%3?'#efffdd95':'#4e927744';c.lineWidth=rand()*4
      const a=rand()*tau,r=rand()*255
      c.arc(256,256,r,a,a+rand()*.43);c.stroke()
    }
  }))
  const flowMap=paint(128,256,(c,w,h)=>{
    c.fillStyle='#79ae89';c.fillRect(0,0,w,h)
    for(let i=0;i<132;i++){
      c.fillStyle=i%5?'#50695245':'#d6fff9a5'
      c.fillRect(rand()*w,rand()*h,1+rand()*7,5+rand()*29)
    }
  })
  flowMap.wrapT=T.RepeatWrapping
  const flow=new T.MeshLambertMaterial({map:flowMap,side:T.DoubleSide})
  const steam=[]
  for(let s of [-1,1])for(let z of [-2.4,3.1]){
    const x=s*4.45,r=1.83
    const a=tub(g,x,z,r,.84)
    overflow(a,-s*.57,.349,flow)
    overflow(a,-s*.865,.115,flow)
    overflow(a,s*.855,.279,flow);overflow(a,-s*.185,.095,flow)
    const floating=group(s<0&&z>0?root:guests,x,0,z)
    if(s<0&&z>0)root.userData.lowerBath=floating
    const pool=obj(floating,new T.CircleGeometry(r*.927,40),water,0,.796,0)
    pool.rotation.x=-PI/2
    for(let i=0;i<6;i++){
      const theta=(i+.14*s)*tau/6,xx=Math.sin(theta)*1.055,zz=Math.cos(theta)*1.055
      const face=[-.36,.912,1.88,-2.94,-1.98,-.364][i]
      const h=[.656,.743,.691,.885,.714,.813][i]
      bathGuest(floating,xx,h+rand()*.044,zz,face*s,.835+rand()*.13,i===2||i===5)
      for(let j=0;j<4;j++){
        const t0=.71+j*1.58+rand()*.25
        const arc=Array.from({length:7},(_,k)=>new T.Vector3(xx+.551*Math.sin(t0+k*.126),.802,zz+.552*Math.cos(t0+k*.126)))
        obj(floating,new T.TubeGeometry(new T.CatmullRomCurve3(arc),7,.008,4),j%2?0xdce8b6:0x6b9c68)
      }
      steam.push([x+xx,z+zz,rand()*9])
    }
    bathGuest(floating,0,.835,0,s*.727,1.015,true)
    cels(floating)
    if(s<0&&z>0)batch(floating,false)
    for(let j=0;j<3;j++){
      const x2=s*(6.83+(j%2)*.424),z2=z+(j-1)*.721
      const bucket=tub(g,x2,z2,.307,.315,true)
      cyl(bucket,water,0,.263,0,.28,.024)
      if(j===0)box(bucket,0xf7a690,.081,.321,.055,.19,.083,.226).rotation.y=.58
      if(j===1)for(let k=0;k<37;k++){
       const a=k*2.4,d=.225*Math.sqrt(k/36)
       egg(bucket,0xf1f9ec,Math.cos(a)*d,.51-d+.067*Math.sin(a*3),Math.sin(a)*d,.076,.081,.079,7,5)
      }
    }
    if(z>0){
      bathGuest(a,-1.685*s,.584,1.596,-1.1*s,.978,false,true)
      bathGuest(a,1.73*s,.602,.956,-.5*s,.96,false,true)
      shadow(a,1.73*s,0,.956,1.48,1.19)
      blocks.push([x+1.73*s-.57,x+1.73*s+.57,z+.39,z+1.56])
      shadow(a,-1.685*s,0,1.596,1.514,1.253)
      blocks.push([x-1.685*s-.469,x-1.685*s+.469,z+1.096,z+2.121])
    }
    blocks.push([x-1.453,x+1.453,z-1.921,z+1.921],[x-1.921,x+1.921,z-1.461,z+1.461],
      [6.938*s-.612,6.938*s+.612,z-1.054,z+1.054])
  }
  batch(g,false)
  batch(guests,false)
  // One draw call each for the halos and the slowly rising bath vapour.
  function points(map,color,size,opacity,array){
    const geometry=new T.BufferGeometry()
    geometry.setAttribute('position',new T.Float32BufferAttribute(array,3))
    const m=new T.PointsMaterial({map,color,size,opacity,transparent:true,depthWrite:false,blending:T.AdditiveBlending})
    const a=new T.Points(geometry,m);a.frustumCulled=false;root.add(a)
    return a
  }
  const lights=points(fadeTex,0xffac41,2.42,.59,glows.flatMap(p=>p.matrixWorld.elements.slice(12,15)))
  const mist=paint(128,128,c=>{
    for(let i=0;i<50;i++){
      const x=30+rand()*68,y=30+rand()*68,r=16+rand()*14
      const v=c.createRadialGradient(x,y,0,x,y,r)
      v.addColorStop(0,'#ffffec64');v.addColorStop(1,'#ffffec00')
      c.fillStyle=v;c.fillRect(x-r,y-r,r*2,r*2)
    }
  })
  const clouds=points(mist,0xfffdf1,2.73,.29,new Float32Array(steam.length*6))
  clouds.material.blending=T.NormalBlending
  clouds.material.vertexColors=true
  const p=clouds.geometry.attributes.position
  const rgba=new T.Float32BufferAttribute(new Float32Array(p.count*4),4)
  clouds.geometry.setAttribute('color',rgba)
  for(let z of [-5,4]){
    const light=new T.PointLight(0xffeedc,38.5,15,1.74)
    light.position.set(0,4.68,z);root.add(light)
  }
  function update(t,night=0){
    flowMap.offset.y=-t*.36
    guests.position.y=.023*Math.sin(t*1.71)
    flowMap.offset.y=t*.7
    lights.material.opacity=.56+.06*night+.02*Math.sin(t*2.2)
    for(let i=0;i<p.count;i++){
      const [x,z,a]=steam[i%steam.length]
      const f=(t*(.154+.02*Math.sin(a))+a+(i>=steam.length?.5:0))%1
      p.setXYZ(i,x+Math.cos(f*4+a)*.486,.673+f*2.166,z+.28*Math.sin(a+f*4))
      rgba.setXYZW(i,1,1,1,Math.sin(f*PI))
    }
    p.needsUpdate=true;rgba.needsUpdate=true
  }
  update(0,0)
  return {root,update}
}
