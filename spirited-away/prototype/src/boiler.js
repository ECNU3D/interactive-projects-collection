import * as T from '../lib/three.module.js'
import {PI,V,rng,group,paint,obj,box,oval,cyl,plane,line,batch,patina,halo,shadow,plaque} from './art.js'

// Chihiro 013, 014 and 037–038. Everything uses local room coordinates.
const iron=0x473d4a, bronze=0x8b5848, gold=0xe3aa57, dark=0x2d2330
const skin=0xffc7a4, shade=0xcb8868, plum=0x575770, ink=0x211c2d
const candy=[0xff8585,0xffec66,0x68ff93,0xffffe3]
const colors=new T.MeshLambertMaterial({vertexColors:true})
function pack(g){
  g.traverse(m=>{
    if(!m.isMesh||m.material.map||!m.material.isMeshLambertMaterial)return
    m.geometry=m.geometry.clone()
    const p=m.geometry.attributes.position, n=m.geometry.attributes.normal
    const data=new Float32Array(p.count*3), c=m.material.color
    for(let i=0;i<p.count;i++){
      const a=.94+.16*n.getY(i)-.11*n.getX(i)
      data[i*3]=a*c.r;data[i*3+1]=a*c.g;data[i*3+2]=a*c.b
    }
    m.geometry.setAttribute('color',new T.BufferAttribute(data,3));m.material=colors
  })
  return batch(g,false)
}
function bead(g,c,x,y,z,w,h=w,d=w,n=7){
  const m=obj(g,new T.SphereGeometry(1,n,Math.ceil(n*.6)),c,x,y,z)
  m.scale.set(w,h,d);return m
}
function pipe(g,c,r,p,n=12,s=8){
  return obj(g,new T.TubeGeometry(new T.CatmullRomCurve3(p.map(a=>V(...a))),n,r,s,false),c)
}
function ring(g,c,x,y,z,r,t,n=28){
  return obj(g,new T.TorusGeometry(r,t,6,n),c,x,y,z)
}
function disc(g,c,x,y,z,r,d,n=24){
  const m=cyl(g,c,x,y,z,r,d,r,n);m.rotation.x=PI/2;return m
}
function taps(g,r,x,y,z){
  line(g,dark,[x,y,z-.34],[x,y,z],.09)
  ring(g,0xa03e31,x,y,z,r,.037,20)
  for(let i=0;i<5;i++){
    let a=2*PI*i/5
    line(g,bronze,[x,y,z],[x+r*Math.cos(a),y+r*Math.sin(a),z],.025)
  }
  disc(g,gold,x,y,z,.065,.09,6)
}
function room(g,rand,wood,metal){
  const floor=patina('#705c56','stone',12)
  floor.wrapS=floor.wrapT=T.RepeatWrapping;floor.repeat.set(4,4)
  const face=plane(g,floor,0,0,0,16,16);face.rotation.x=-PI/2
  const soot=paint(256,256,(c,w,h)=>{
    const fade=c.createRadialGradient(128,138,38,128,138,153)
    fade.addColorStop(0,'#1b102206');fade.addColorStop(.6,'#220f2066');fade.addColorStop(1,'#100921ce')
    c.fillStyle=fade;c.fillRect(0,0,w,h)
  })
  plane(g,new T.MeshBasicMaterial({map:soot,transparent:true,depthWrite:false}),0,.001,0,16,16).rotation.x=-PI/2
  for(let i=0;i<500;i++){
    let x=rand()*16-8,z=rand()*16-8,r=.004+rand()**3*.028
    box(g,[0x7c554e,0xac7759,0x513d40][i%3],x,.002,z,r*2,.001,r).rotation.y=rand()*6
  }
  // Apothecary drawers, worn horizontal wood grain and recessed finger pulls.
  const drawers=paint(1536,1536,(c,w,h)=>{
    c.fillStyle='#21141c';c.fillRect(0,0,w,h)
    for(let i=0;i<8;i++)for(let j=0;j<12;j++){
      c.save();c.translate(192*i+2,128*j+2)
      let f=c.createLinearGradient(0,0,43,131)
      let a=rand()*18+13
      f.addColorStop(0,'hsl(12,37%,'+(a+8)+'%)');f.addColorStop(.14,'hsl(9,33%,'+a+'%)');f.addColorStop(.9,'hsl(12,36%,'+(a+5)+'%)')
      c.fillStyle=f;c.fillRect(0,0,188,124)
      c.fillStyle='#fbc48a77';c.fillRect(0,0,188,2);c.fillRect(0,1,2,120)
      c.beginPath();c.rect(0,0,188,124);c.clip()
      for(let k=0;k<190;k++){
        c.fillStyle=k%2?'#ffeca915':'#190c1e21'
        const x=rand()*260-75,y=rand()*135
        c.beginPath();c.moveTo(x,y);c.lineTo(x+138*rand(),y-7*rand());c.lineTo(x+32,y+rand()*3);c.fill()
      }
      c.fillStyle='#eb975655';c.fillRect(57,2,74,10)
      c.fillStyle='#20151a';c.beginPath();c.moveTo(47,0);c.lineTo(63,14);c.lineTo(125,14);c.lineTo(141,0);c.fill()
      if(rand()>.81){
        c.fillStyle='#ddbe8b88';c.fillRect(67,45,54,29)
        c.fillStyle='#342029';c.font='22px KaiTi,serif';c.fillText(['芍薬','桂皮','菖蒲','甘草','当帰','薄荷','陳皮'][Math.floor(rand()*7)],71,67)
      }
      c.restore()
    }
    const fade=c.createLinearGradient(0,0,0,h)
    fade.addColorStop(0,'#170f1ccb');fade.addColorStop(.62,'#250f2b15');fade.addColorStop(1,'#0e0c1baf')
    c.fillStyle=fade;c.fillRect(0,0,w,h)
  })
  for(let i=0;i<4;i++){
    const wall=group(g);wall.rotation.y=i*PI/2
    box(wall,metal,0,4,-8.11,16.3,8,.2)
    for(let s of [-1,1]){
      if(i!==1){
        plane(wall,drawers,s*3.94,4.25,-7.97,7.88,7.7)
        for(let x of [0,3.94,7.88])box(wall,wood,x*s,4.05,-7.89,.14,8,.21)
        for(let y of [.28,2.94,5.53])box(wall,wood,s*3.94,y,-7.9,7.88,.11,.16)
        for(let j=0;j<4;j++){
          let x=(.5+Math.floor(rand()*7))*.985*s,y=.4+(.5+Math.floor(rand()*7))*.642,d=.12+rand()*.32
          box(wall,wood,x,y-.26,-7.98+d/2,.94,.09,d)
          box(wall,wood,x,y,-7.98+d,.94,.58,.06)
          for(let k of [-1,1])box(wall,wood,x+k*.45,y-.05,-7.98+d/2,.04,.42,d)
          box(wall,dark,x,y+.24,-7.94+d,.3,.07,.02)
        }
      }
    }
    box(wall,wood,0,.19,-7.86,16,.38,.3)
    for(let j=0;j<3;j++){
      let y=6.25+.45*j
      line(wall,j===1?bronze:iron,[-8,y,-7.41],[8,y,-7.41],.115+j*.04,.115+j*.04,10)
      for(let x=-7;x<8;x+=3.5)line(wall,iron,[x,y,-7.41],[x+.13,y,-7.41],.2+j*.04,.2+j*.04,10)
    }
  }
  box(g,dark,0,8.1,0,16,.2,16)
  for(let z=-6;z<8;z+=3)box(g,wood,0,7.73,z,16,.43,.3)
  // Lift gates at the foot of the shaft.
  const lift=group(g,0,0,7.48);lift.rotation.y=PI
  box(lift,iron,0,1.95,0,3.7,3.9,.38)
  for(let i=0;i<14;i++)box(lift,wood,(i-6.5)*.21,1.6,.21,.204,3.2,.08)
  for(let s of [-1,1]){
    box(lift,bronze,s*1.56,1.72,.25,.18,3.44,.22)
    box(lift,bronze,s*.05,1.63,.29,.09,3.26,.13)
    for(let y of [.24,1.1,2.92])box(lift,bronze,s*.77,y,.28,1.45,.09,.1)
    box(lift,gold,s*.21,1.53,.36,.07,.48,.06)
  }
  plaque(lift,'油　屋',0,3.56,.23,2.16,.55,'#5a251d','#f8d786')
  for(let x of [-2,0,2])shadow(g,x,0,-3.35,4.4,5.4)
  shadow(g,-4.94,0,-3.2,8,8)
  for(let s of [-1,1]){
    shadow(g,s*7.93,0,0,3,23)
    shadow(g,0,0,s*7.93,23,3)
  }
}
function plumbing(g,metal){
  for(let i=0;i<5;i++){
    const z=1.25*i+.3,r=.22+i*.08,x=-7+r
    cyl(g,metal,x,3.85,z,r,7.7,r,14)
    for(let y of [.28,2.4,5.6,7.3]){
      cyl(g,iron,x,y,z,r+.07,.16,r+.07,14)
      cyl(g,bronze,x,y+.087,z,r+.05,.025,r+.05,14)
    }
    pipe(g,i%2?iron:bronze,r*.51,[[x,3.3,z],[x+1.05,3.3,z],[x+1.44,3.57,z],[x+1.44,6.05,z],[x+1.83,7.26,z],[1,7.32,z]])
  }
  for(let j=0;j<4;j++){
    let x=3.5+.92*j,r=.21+(j%2)*.16
    cyl(g,metal,x,3.93,-6.66,r,7.86,r,14)
    for(let y of [.32,1.7+j*.38,5.76,7.1]){
      cyl(g,iron,x,y,-6.66,r+.1,.2,r+.1,14)
      cyl(g,bronze,x,y+.09,-6.66,r+.12,.026,r+.12,14)
    }
    if(j%2)taps(g,.35,x,2.68,-6)
    pipe(g,j%2?iron:bronze,r*.8,[[x,5.16+j*.32,-6.63],[x,5.16+j*.32,-5.92+j*.36],[x-.55,5.12+j*.32,-5.3+j*.36],[-1,5.12+j*.32,-5.3+j*.36],[-2.54,5+j*.32,-5.3+j*.36],[-3.8,4.76,-5.3+j*.36]],16)
  }
  const tanks=group(g)
  for(let j=0;j<3;j++){
    let x=4.16+j*1.29,h=1.77+j*.33
    cyl(tanks,metal,x,h*.5,-4.24,.52,h,.57)
    bead(tanks,bronze,x,h,-4.24,.515,.32,.515,12)
    for(let y of [.16,h-.12])cyl(tanks,iron,x,y,-4.24,.59,.1)
    cyl(tanks,bronze,x,h+.34,-4.24,.11,.3)
    pipe(tanks,gold,.037,[[x,h+.35,-4.24],[x,h+.91,-4.24],[x,h+1.04,-4.46],[x,h+1.04,-6.63]])
    taps(tanks,.19,x,1.24,-3.49)
  }
}
function furnace(g,root,metal,rand){
  const x=-4.97,z=-3.44
  const boiler=group(g,x,0,z);boiler.rotation.y=.39
  cyl(boiler,metal,0,3.92,0,2.24,7.84,2.24,48)
  for(let y of [.33,2.76,5.41,7.52]){
    cyl(boiler,iron,0,y,0,2.31,.2,2.31,48)
    cyl(boiler,bronze,0,y+.1,0,2.32,.035,2.32,48)
    for(let j=-12;j<=12;j++){
      let a=j*.173
      bead(boiler,0xb37253,2.3*Math.sin(a),y,2.3*Math.cos(a),.06,.06,.06,6)
    }
  }
  for(let j=-2;j<=2;j++){
    let a=j*.84+.43
    for(let i=0;i<22;i++){
      bead(boiler,bronze,2.233*Math.sin(a),.44+i*.32,2.233*Math.cos(a),.04,.04,.04,5)
    }
  }
  for(let j of [-1,1]){
    pipe(boiler,metal,.26,[[j*1.19,3.98,1.31],[j*1.19,3.98,2.36],[j*1.22,4.72,2.64],[j*1.43,6.45,2.64],[j*1.64,6.9,2.64],[j*3.16,6.9,2.64]],18,12)
    disc(boiler,iron,j*1.19,3.98,2.01,.36,.18)
    taps(boiler,.285,j*1.19,3.98,2.83)
    pipe(boiler,gold,.048,[[j*.74,2.86,2.09],[j*.74,3.25,2.4],[j*.65,3.55,2.4],[j*.16,3.7,2.4]])
  }
  disc(boiler,bronze,0,3.93,2.37,.55,.3)
  disc(boiler,0xfbe0af,0,3.93,2.535,.48,.04)
  ring(boiler,gold,0,3.93,2.55,.495,.042)
  for(let i=0;i<=24;i++){
    const a=i*PI/16-.75*PI
    let m=box(boiler,i>20?0xae312c:dark,.39*Math.sin(a),3.93+.39*Math.cos(a),2.56,.02,i%4?.06:.13,.013)
    m.rotation.z=-a
  }
  line(boiler,0xb53528,[0,3.93,2.58],[.27,4.22,2.58],.034,.007)
  disc(boiler,iron,0,3.93,2.58,.062,.062)
  disc(boiler,iron,0,1.4,2.18,1.33,.57,48)
  disc(boiler,bronze,0,1.4,2.49,1.26,.13,48)
  ring(boiler,0x663533,0,1.4,2.58,1.11,.12,48)
  for(let i=0;i<20;i++){
    const a=i*PI/10
    disc(boiler,0xf8964c,1.224*Math.cos(a),1.4+1.224*Math.sin(a),2.59,.06,.06,6)
  }
  const flames=paint(512,512,(c,w,h)=>{
    const grad=c.createRadialGradient(256,365,56,256,270,264)
    grad.addColorStop(0,'#ffdf6a');grad.addColorStop(.5,'#fa5f1d');grad.addColorStop(1,'#7f140f')
    c.fillStyle=grad;c.fillRect(0,0,w,h)
    for(let j=0;j<3;j++){
      c.fillStyle=['#ff8523','#ffdb50','#fff5be'][j]
      for(let i=-1;i<=9;i++){
        let a=i*61,b=rand()*155+j*92+14
        c.beginPath();c.moveTo(a-52,520)
        c.bezierCurveTo(a-83,296,a+35,b+93,a-10,b)
        c.bezierCurveTo(a+66,b+120,a+51,375,a+67,520);c.fill()
      }
    }
    for(let i=0;i<120;i++){
      c.fillStyle='#ffea82';c.fillRect(rand()*512,rand()*380,2+rand()*4,2+rand()*11)
    }
  })
  const heat=new T.MeshBasicMaterial({map:flames})
  const clock={value:0}
  heat.onBeforeCompile=shader=>{
    shader.uniforms.flicker=clock
    shader.fragmentShader='uniform float flicker;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
      vec2 st=vMapUv;
      float a=sin(st.x*29.0+flicker*2.9)+cos(17.0*st.x-flicker*4.0);
      st.x+=sin(st.y*11.0-flicker*5.2+st.x*5.0)*0.029*st.y;
      st.y+=a*0.21*st.y*(1.0-st.y);
      diffuseColor*=texture2D(map,st);
    `)
  }
  obj(boiler,new T.CircleGeometry(1.065,48),heat,0,1.4,2.582)
  for(let j=-3;j<=3;j++){
    const h=Math.sqrt(1.12-((j*.28)**2))
    line(boiler,0x733329,[j*.28,1.4-h,2.62],[j*.28,1.34+h*.21,2.62],.043,.032)
  }
  box(boiler,iron,0,.18,2.76,2.65,.35,1.31)
  for(let i=0;i<56;i++)obj(boiler,new T.DodecahedronGeometry(.072+rand()*.125),i%3?dark:0xa6442a,(rand()-.5)*2.31,.35+rand()*.14,2.63+rand()*.7)
  const fx=group(root,x,0,z);fx.rotation.y=.39
  const glow=halo(fx,0,1.41,2.83,4.83,'#ff6519',.59)
  const fire=new T.PointLight('#ff7839',13,8,1.7);fire.position.set(0,1.51,3.56);fx.add(fire)
  const dust=new Float32Array(54*3),geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.BufferAttribute(dust,3))
  const sparks=new T.Points(geometry,new T.PointsMaterial({size:.033,color:'#ffcb68',transparent:true,blending:T.AdditiveBlending}))
  fx.add(sparks)
  return t=>{
    const v=1+Math.sin(t*8)*.048+Math.sin(t*17.1)*.03+Math.sin(t*5.6)*.038
    glow.material.opacity=v*.57;fire.intensity=13*v;heat.color.setScalar(v);clock.value=t
    for(let i=0;i<54;i++){
      const u=(t*(.3+.085*(i%4))+i*.31281)%1
      dust[i*3]=Math.sin(i*5)*.68+u*.21*Math.sin(t+i)
      dust[i*3+1]=.45+u*(1.25+.47*(i%7))
      dust[i*3+2]=2.75+.3*Math.sin(i*2+t)+u*.4
    }
    geometry.attributes.position.needsUpdate=true
  }
}
function desk(g,wood,rand){
  const d=group(g,0,0,-3.5)
  box(d,wood,0,.57,0,5.42,1.13,2.63)
  box(d,0xbf7b49,0,1.16,0,5.62,.18,2.75)
  box(d,wood,0,1.24,0,5.69,.07,2.82)
  for(let x of [-2.53,-1.59,1.59,2.53])box(d,0x46242b,x,.58,1.33,.19,1.15,.09)
  for(let x of [-1.1,0,1.1]){
    for(let i=0;i<3;i++){
      box(d,0x814032,x,.29+i*.31,1.34,1.04,.286,.09)
      ring(d,bronze,x,.26+i*.31,1.45,.067,.013,10)
      disc(d,gold,x,.34+i*.31,1.42,.046,.07,8)
    }
  }
  for(let s of [-1,1]){
    const tag=paint(192,384,(c,w,h)=>{
      c.fillStyle='#522e29';c.fillRect(0,0,w,h)
      c.strokeStyle='#d5a361';c.lineWidth=6;c.strokeRect(8,8,w-16,h-16)
      c.font='bold 135px KaiTi, STKaiti, SimSun, serif'
      c.textAlign='center';c.fillStyle='#d5a361'
      c.fillText(s>0?'整':'清',96,153);c.fillText(s>0?'頓':'潔',96,326)
    })
    plane(d,tag,s*2.06,.57,1.404,.46,.92)
  }
  const mat=patina('#af924f','wood',99)
  box(d,mat,0,1.294,-.31,2.66,.046,2.1)
  for(let x of [-1.36,1.36])box(d,0x483637,x,1.29,-.31,.076,.047,2.1)
  oval(d,0x8d527d,0,1.388,-.43,1.18,.15,.79)
  // The three jars of medicinal powders, brass kettle, and wrapped tablets.
  for(let j=0;j<3;j++){
    const z=.88-.93*j,x=-2.25
    oval(d,[0x564848,0x443a55,0x536150][j],x,1.71,z,.42,.51,.42)
    cyl(d,0x8b6043,x,2.07,z,.3,.12,.27)
    cyl(d,gold,x,2.16,z,.18,.12,.32)
    cyl(d,bronze,x,2.26,z,.08,.12)
    box(d,0xd0a15c,x,1.71,z+.41,.16,.28,.016)
    for(let i=0;i<3;i++)box(d,0x663a38,x,1.77-i*.06,z+.42,rand()*.1+.04,.025,.007)
  }
  oval(d,gold,1.68,1.54,.64,.39,.29,.39)
  cyl(d,bronze,1.68,1.77,.64,.24,.07)
  cyl(d,gold,1.68,1.82,.64,.17,.06,.29)
  bead(d,dark,1.68,1.89,.64,.067)
  ring(d,dark,1.68,1.81,.64,.34,.036)
  pipe(d,gold,.075,[[1.87,1.47,.64],[2.05,1.51,.64],[2.17,1.68,.64],[2.25,1.7,.64]],7)
  for(let i=0;i<4;i++){
    const p=group(d,.92+rand()*.52,1.34,rand()*.25+.97);p.rotation.y=rand()*3
    box(p,0x96cd64,0,0,0,.15,.1,.27)
    box(p,0xffefc4,0,0,0,.155,.107,.095)
  }
  for(let j=0;j<3;j++){
    const p=group(d,1.69+.39*j,1.32,-.51+j*.32)
    for(let i=0;i<7-j;i++){
      const f=group(p,0,.076*i,0);f.rotation.y=rand()*.35-.17
      box(f,0xd7b98c,0,0,0,.47,.055,.48)
      box(f,[iron,0x395052,0x724646][i%3],0,.035,0,.5,.016,.51)
    }
  }
  const bowl=group(d,-.66,1.28,.93)
  cyl(bowl,0xa05940,0,.16,0,.4,.289,.19)
  cyl(bowl,0x412930,0,.304,0,.35,.026)
  for(let j=0;j<19;j++)bead(bowl,0x857332,rand()*.4-.2,.33+rand()*.06,rand()*.4-.2,.057,.043,.078,5)
  for(let j=0;j<3;j++){
    cyl(d,0xe8d9b5,.17+j*.25,1.386,1.15,.099,.23,.08)
    cyl(d,0x643929,.17+j*.25,1.504,1.15,.08,.008)
  }
  for(let j=0;j<3;j++){
    const x=2.9+j*.57
    for(let i=0;i<6+j*2;i++){
      let book=group(d,x,i*.099+.04,2+j*.14);book.rotation.y=rand()*.35-.1
      box(book,0xd5ac79,0,0,0,.58,.065,.49)
      box(book,j%2?0x725455:0x44534d,0,.046,0,.61,.027,.51)
    }
  }
}
// The moustache in 013 has a broad, unbroken centre, charcoal underneath,
// and thin overlapping tufts flowing out over the shoulders.
function whiskers(head){
  const rnd=rng(13137)
  bead(head,0x65574e,0,-.262,.427,.67,.19,.132,24)
  bead(head,0x887568,0,-.224,.456,.631,.155,.136,24)
  for(let s of [-1,1]){
    function tuft(x,y,z,tx,ty,tz,r,c){
      const verts=[],uv=[],idx=[]
      const len=Math.hypot(tx-x,ty-y),nx=(y-ty)/len,ny=(tx-x)/len
      for(let row=0;row<=4;row++){
        const t=row*.25,w=Math.max(.0001,r*(1-t)*(.91+.61*Math.sin(t*PI)))
        const px=x+(tx-x)*t,py=y+(ty-y)*t+.022*Math.sin(t*PI)
        const pz=z+(tz-z)*t+.024*Math.sin(t*PI)
        for(let j=0;j<8;j++){
          const a=j*PI/4,offset=Math.cos(a)*w
          verts.push(s*(px+nx*offset),py+ny*offset,pz+Math.sin(a)*w*.55)
          uv.push(j/8,t)
          if(row){
            const a=(row-1)*8+j,b=(row-1)*8+(j+1)%8
            if(s>0)idx.push(a,b,b+8,a,b+8,a+8)
            else idx.push(a,b+8,b,a,a+8,b+8)
          }
        }
      }
      const geom=new T.BufferGeometry()
      geom.setAttribute('position',new T.Float32BufferAttribute(verts,3))
      geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
      geom.setIndex(idx);geom.computeVertexNormals();obj(head,geom,c)
    }
    for(let i=0;i<14;i++){
      const u=i/13
      const x=.02+u*.48,y=-.27+.025*u
      const tx=x+.058+.24*u+rnd()*.076,ty=-.43+.058*u-rnd()*.057
      tuft(x,y,.512-u*.079,tx,ty,.48-.19*u,.074,i%3?0x66554d:0x56483f)
    }
    for(let i=0;i<16;i++){
      const u=i/15
      const x=.15+.21*u,y=-.283+.153*u
      const tx=.741+.11*rnd(),ty=-.376+.364*u+.04*rnd()
      tuft(x,y,.517-u*.042,tx,ty,.34+rnd()*.109,.092,u<.38?0x66574e:i%3?0x847468:0x8f7d6e)
    }
    for(let i=0;i<14;i++){
      const u=i/13
      const x=.006+.21*u,y=-.22+.063*u
      const tx=x+.102+u*.36+rnd()*.102,ty=-.431+.427*u+rnd()*.067
      tuft(x,y,.548,tx,ty,.531-u*.074,.064,i<3?0x766356:i%2?0x89776b:0x8b796c)
    }
    for(let i=0;i<8;i++){
      const u=i/7
      const x=.136+.25*u,y=-.237+.111*u
      line(head,0x605147,[s*x,y,.594-u*.057],[s*(x+.16),y+.098*u-.028,.568-u*.085],.004,.001,4)
    }
  }
}
function kamaji(root,rand){
  const o=group(root,0,1.43,-3.73),body=group(o)
  oval(body,0x434055,0,.5,-.14,.67,.61,.49)
  oval(body,plum,0,.85,-.14,.72,.57,.46)
  bead(body,0x88668a,0,1.04,-.17,.821,.447,.51,16)
  bead(body,0x454358,0,.72,.02,.709,.57,.49,18)
  for(let s of [-1,1]){
    bead(body,0x709254,.59*s,.17,.04,.36,.2,.39,12)
    bead(body,plum,s*.53,.841,-.099,.285,.393,.318,16).rotation.z=-s*.31
    pipe(body,0x46425a,.118,[[.45*s,.19,0],[.9*s,.33,.08],[1.12*s,.73,.06],[1.23*s,.79,.16],[1.15*s,.39,.48],[.72*s,.08,.74]])
    bead(body,skin,.66*s,.052,.78,.132,.077,.165)
    for(let j=0;j<3;j++){
      let x=s*(.58+j*.074)
      line(body,skin,[x,.06,.83],[x-.035*s,.013,.98],.041,.031)
      line(body,ink,[x-.035*s,.013,.98],[x-.045*s,-.01,1.034],.031,.003)
    }
  }
  pack(body)
  const head=group(o,0,1.115,.468)
  bead(head,skin,0,.045,-.01,.455,.431,.387,28)
  for(let s of [-1,1]){
    bead(head,skin,s*.435,.044,.077,.083,.173,.067,14).rotation.z=-s*.36
    bead(head,shade,s*.445,.061,.114,.051,.112,.037,12).rotation.z=-s*.36
    pipe(head,0xb57a5f,.008,[[s*.44,.119,.14],[s*.466,.134,.141],[s*.478,.088,.145],[s*.45,.027,.146]],8)
    bead(head,skin,s*.296,-.059,.251,.194,.164,.147,18)
    // Separate rim, glass, arms of spectacles, and a plum-coloured glint.
    const eye=group(head,s*.223,.081,.372);eye.rotation.y=s*.23
    bead(eye,0x242338,0,0,.01,.138,.142,.046,22)
    ring(eye,0x211e30,0,0,.01,.139,.009,32)
    pipe(eye,0xc2b2eb,.014,[[-.098,-.015,.044],[-.097,.033,.042],[-.078,.074,.04],[-.042,.107,.035]],10)
    bead(eye,0xc4b9e8,-.079,.058,.044,.017,.054,.006,14).rotation.z=-.46
    pipe(head,0x625863,.012,[[s*.332,.087,.364],[s*.391,.097,.312],[s*.452,.113,.123]],6)
    pipe(head,0x725047,.009,[[s*.09,.249,.328],[s*.149,.286,.289],[s*.226,.274,.257]],7)
    pipe(head,0xaa6c51,.003,[[s*.112,.296,.294],[s*.163,.313,.264],[s*.217,.297,.241]],6)
    for(let j=0;j<3;j++){
      const y=.03-j*.026
      pipe(head,0x905745,.003,[[s*.329,y-.018,.382],[s*.362,y,.373],[s*.404,y+.003,.351]],5,5)
    }
    bead(head,skin,s*.134,-.064,.461,.092,.081,.082,14)
  }
  whiskers(head)
  const nose=bead(head,skin,0,-.04,.472,.148,.152,.159,24)
  const v=nose.geometry.attributes.position
  for(let j=0;j<v.count;j++){
    const y=v.getY(j)
    v.setX(j,v.getX(j)*(1-.17*y))
    v.setZ(j,v.getZ(j)-.21*y)
  }
  nose.geometry.computeVertexNormals()
  for(let s of [-1,1]){
    pipe(head,0x93533d,.005,[[s*.146,-.04,.541],[s*.131,-.056,.557],[s*.121,-.069,.569]],6,5)
  }
  pipe(head,0x716b74,.014,[[-.098,.069,.397],[0,.117,.436],[.098,.069,.397]],7)
  pack(head)
  const arms=[]
  for(let s of [-1,1])for(let j=0;j<3;j++){
    const arm=group(o,s*.43,.83-j*.13,-.13)
    const mid=[[1.12,.42,-.47],[1.21,-.11,.33],[.94,-.21,.72]][j]
    const end=[[1.69,1.01,-.67],[1.42,-.05,1.06],[.54,-.13,1.25]][j]
    if(j===0&&s<0){mid[1]=.13;end[1]=.52;end[2]=-.04}
    if(j===1&&s>0){mid[1]=.06;end[0]=1.57;end[1]=.28;end[2]=.79}
    mid[0]*=s;end[0]*=s
    const cloth=j===2?0x655e76:plum
    line(arm,cloth,[0,0,0],mid,.15,.1,12)
    bead(arm,cloth,...mid,.106,.106,.106,10)
    line(arm,cloth,mid,end,.103,.078,12)
    const cuff=end.map((v,k)=>v*.91+mid[k]*.09)
    line(arm,0x71677c,cuff,end,.084,.081,10)
    const hand=group(arm,...end)
    if(j===0)hand.rotation.z=-s*2.47
    if(j===1)hand.rotation.z=s*.56
    bead(hand,skin,0,-.068,.031,.106,.126,.08,10)
    for(let k=0;k<4;k++){
      let x=(k-1.5)*.046,y=-.228+.026*Math.abs(k-1.5)
      pipe(hand,skin,.024,[[x,-.115,.048],[x*1.25,y+.035,.116],[x*.96,y,.042]],5,5)
    }
    line(hand,skin,[s*.071,-.047,.087],[s*.092,-.175,.09],.039,.026)
    if(j===2&&s<0)line(hand,0xb58b5a,[.252,-.448,-.115],[-.081,.189,.103],.052,.041)
    if(j===0&&s>0){
      line(hand,bronze,[0,-.47,.035],[0,.27,.035],.034)
      line(hand,0x986134,[-.24,-.47,.035],[.24,-.47,.035],.102)
    }
    if(j===1&&s>0){
      box(hand,0xe3c16c,0,-.201,.04,.046,.483,.17)
      for(let k=0;k<4;k++)box(hand,bronze,0,-.246-.03*k,.04,.056,.013,.177)
    }
    pack(arm);arms.push(arm)
  }
  return t=>{
    head.rotation.y=.29*Math.sin(t*.74)
    head.rotation.z=.105*Math.sin(t*.48)-.071
    head.rotation.x=.098*Math.cos(t*.85)+.06
    head.position.y=1.116+.013*Math.sin(t*2.6)
    arms.forEach((a,i)=>{
      a.rotation.z=(i%3===0?.143:.05)*Math.sin(t*(i%3===0?1.44:2.77)+i*3.74)
      a.rotation.x=.072*Math.sin(t*2.3+i*1.4)
    })
  }
}
function sugar(g,c,x,y,z,r){
  const star=group(g,x,y,z)
  const shape=new T.Shape()
  for(let i=0;i<48;i++){
    const a=i*PI/24,rad=r*(.867+.138*Math.cos(a*6))
    if(!i)shape.moveTo(rad,0)
    else shape.lineTo(rad*Math.cos(a),rad*Math.sin(a))
  }
  shape.closePath()
  obj(star,new T.ExtrudeGeometry(shape,{depth:.38*r,bevelEnabled:false}),c,0,0,-r*.19)
  return star
}
function sprites(g,root,rand){
  const motes=[]
  for(let i=0;i<15;i++){
    const coal=i>=8
    const x=coal?i*.89-10.6:(i-4)*.77+rand()*.3
    const z=coal?.17+rand()*.76:1.13+rand()*1.7
    const sprite=group(root,x,.26,z),s=.85+rand()*.52
    sprite.scale.setScalar(s)
    bead(sprite,0x242435,0,0,0,.141,.136,.135,13)
    for(let j=0;j<46;j++){
      const a=j*PI*2/46,r=.16+rand()*.051
      line(sprite,0x100f19,[Math.sin(a)*.076,Math.cos(a)*.076,.089],[r*Math.sin(a),r*Math.cos(a),rand()*.153-.059],.005,.0002,3)
    }
    for(let k of [-1,1]){
      bead(sprite,0xfffdf2,k*.051,.011,.135,.041,.05,.016,10).rotation.z=.26*Math.sin(i)
      bead(sprite,0x0b0a18,k*.053+.009*Math.cos(i),.01,.153,.011,.013,.005,8)
      pipe(sprite,ink,.008,[[.051*k,-.085,0],[.066*k,-.19,0],[.111*k,-.24,.012],[.154*k,-.24,.017]],6,4)
      const paw=coal?[[.097*k,.02,0],[.226*k,.23,.01],[.141*k,.306,.064]]
        :[[.102*k,-.008,.032],[.198*k,-.117,.096],[.099*k,-.14,.165],[.053*k,-.147,.189]]
      pipe(sprite,ink,.008,paw,9,4)
      const [x,y,z]=paw[paw.length-1]
      for(let j=-1;j<=1;j++){
        line(sprite,ink,[x,y,z],[x-.017*k,y+.009*j,z+.011],.0027,.001,4)
        line(sprite,ink,[.154*k,-.24,.017],[(.166+j*.009)*k,-.251,.036],.0027,.001,4)
      }
    }
    if(coal){
      const rock=obj(sprite,new T.DodecahedronGeometry(.173),0x443746,0,.335,.023)
      rock.scale.set(1.13,.82,1)
    }else sugar(sprite,candy[i%4],0,-.115,.167,.087).rotation.z=i
    const touch=shadow(coal?root:g,x,0,z,.63,.39)
    pack(sprite)
    motes.push({sprite,s,x,z,coal,touch})
  }
  for(let i=0;i<23;i++){
    const m=sugar(g,candy[i%4],rand()*7-3.5,.038,rand()*2.8+.85,.071+rand()*.024)
    m.rotation.x=-PI*.5+rand()*.21;m.rotation.z=rand()*6
  }
  return t=>{
    motes.forEach(({sprite,x,s,coal,touch},i)=>{
      const a=t*7.8+i*2.74
      if(coal){
        const u=(i/7+t*.053)%1
        const progress=Math.min(1,u*16,(1-u)*16)
        sprite.position.x=touch.position.x=4.37-8.5*u
        sprite.scale.setScalar(progress*s)
        touch.scale.x=.63*progress
      }
      sprite.position.y=.24*s+Math.abs(Math.sin(a))*(coal?.046:.068)
      sprite.rotation.z=.16*Math.sin(a)
      sprite.rotation.y=coal?-.67:-x*.24+.44*Math.sin(t*1.5+i)
    })
  }
}
export function createBoiler(){
  const root=group(),g=group(root),rand=rng(73113)
  const wood=patina('#6b403c','wood',16)
  // Cool riveted iron, with a copper rim where the fire catches a rolled seam.
  const metal=paint(768,768,(c,w,h)=>{
    const n=rng(3141)
    const base=c.createLinearGradient(0,128,w,64)
    const p=['#473943','#5f4850','#443844','#805151','#4a3d49','#473943']
    p.forEach((k,i)=>base.addColorStop(i/5,k))
    c.fillStyle=base;c.fillRect(0,0,w,h)
    for(let i=0;i<23000;i++){
      const x=n()*w,y=n()*h,z=1+n()**4*14
      c.fillStyle=['#b57c69','#271d33','#d2ae8d','#4b3643'][i%4]
      c.globalAlpha=n()*.19
      c.beginPath();c.moveTo(x,y);c.lineTo(x+z,y-z*.63);c.lineTo(x+z*.67,y+z*.74);c.lineTo(x+1,y+z);c.fill()
    }
    c.globalAlpha=1
    for(let j=0;j<5;j++){
      const x=11+153*j
      c.fillStyle='#311d329c';c.fillRect(x,0,2,h)
      c.fillStyle='#cc79595e';c.fillRect(x+2,0,1.6,h)
      for(let k=0;k<37;k++){
        const y=8+k*21
        c.fillStyle='#2b1c2c';c.fillRect(x+8,y,4.72,5)
        c.fillStyle='#b76a4d';c.fillRect(x+8,y,3,2.6)
        c.fillStyle='#412536a3';c.fillRect(x+8,y+5,1,n()*18)
      }
    }
  })
  root.name='釜爺の仕事場'
  root.userData.blocks=[
    [-7.99,-2.39,-7.98,-.82],[-5.31,-2.75,-1.26,.41],
    [-2.88,2.88,-4.94,-2.04],[2.52,4.57,-1.94,-.80],
    [3.21,7.39,-7.23,-3.42],[-7.99,-5.52,-.83,6.12],[-2,2,7.06,8]
  ]
  room(g,rand,wood,metal)
  plumbing(g,metal)
  desk(g,wood,rand)
  const fire=furnace(g,root,metal,rand)
  const animate=kamaji(root,rand),jump=sprites(g,root,rand)
  const bulb=new T.MeshBasicMaterial({color:0xffe294})
  line(g,dark,[.55,7.88,-2.2],[.55,4.53,-2.2],.022)
  cyl(g,bronze,.55,4.5,-2.2,.102,.28,.48)
  cyl(g,gold,.55,4.37,-2.2,.49,.037)
  oval(g,bulb,.55,4.34,-2.2,.143,.171,.143)
  halo(root,.55,4.21,-2.2,1.65,'#ffbf5b',.43)
  const lamp=new T.PointLight('#ffe4c9',6.5,7,1.64)
  lamp.position.set(-.44,4.08,-1.98);root.add(lamp)
  pack(g)
  return {root,update(t,night){fire(t);animate(t);jump(t)}}
}

