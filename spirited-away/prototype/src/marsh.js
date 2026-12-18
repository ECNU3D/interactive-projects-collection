import * as T from '../lib/three.module.js'
import {mergeGeometries} from '../lib/BufferGeometryUtils.js'
import {PI,V,group,box,cyl,line,plane,paint,patina,shadow,halo,obj,batch,rng,clamp} from './art.js'
import {cels} from './paint.js'
import {createTraveler,createResident} from './people.js'
import {yubaba} from './office.js'

const sides=[-1,1], tau=2*PI
const umber=0x4b302d, walnut=0x714035, oak=0xa15c39, ink=0x261f2c, pine=0x234d40,
      cream=0xffebc1, china=0xfff9dc, rose=0xe77b6b, brass=0xe7ac52, gold=0xffd468
const baked=new T.MeshLambertMaterial({vertexColors:true})
function bake(g){
  batch(g,false)
  const pieces=[]
  for(const o of [...g.children]){
    const m=o.material
    if(m.map||!m.isMeshLambertMaterial||m.emissive.getHex()||m.transparent)continue
    const a=o.geometry,n=a.attributes.position.count,rgb=new Float32Array(n*3)
    for(let i=0;i<n;i++)m.color.toArray(rgb,i*3)
    a.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.remove(o);pieces.push(a)
  }
  if(pieces.length)obj(g,mergeGeometries(pieces),baked,0,0,0,false)
  for(const p of pieces)p.dispose()
}
function bead(g,c,x,y,z,w,h,d,n=10){
  const m=obj(g,new T.SphereGeometry(1,n,Math.ceil(n*.6)),c,x,y,z)
  m.scale.set(w,h,d)
  return m
}
function spin(g,c,x,y,z,profile,n=22){
  return obj(g,new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),n),c,x,y,z)
}
function arc(g,c,r,points,n=10){
  const path=new T.CatmullRomCurve3(points.map(p=>V(...p)))
  return obj(g,new T.TubeGeometry(path,n,r,6),c)
}
function ring(g,c,x,y,z,r,t,n=26){
  return obj(g,new T.TorusGeometry(r,t,6,n),c,x,y,z)
}
function rim(g,c,x,y,z,r,t,n=26){
  const m=ring(g,c,x,y,z,r,t,n);m.rotation.x=-PI/2;return m
}
function repeat(map,a,b){
  map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(a,b);return map
}
function blot(c,x,y,w,h,col,angle=0){
  c.fillStyle=col;c.beginPath();c.ellipse(x,y,w,h,angle,0,tau);c.fill()
}
function glaze(col,emission,strength=1){
  return new T.MeshLambertMaterial({color:col,emissive:emission,emissiveIntensity:strength})
}
function planks(base,r,n){
  return paint(1024,1024,(c,w,h)=>{
    c.fillStyle=base;c.fillRect(0,0,w,h)
    for(let i=0;i<n;i++){
      const y=i*h/n
      c.fillStyle=i%3===0?'#fad59524':'#2214211a';c.fillRect(0,y,w,h/n)
      c.fillStyle='#402233';c.fillRect(0,y,w,2)
      c.fillStyle='#fbd59880';c.fillRect(0,y+2,w,1.5)
    }
    for(let i=0;i<6500;i++){
      const x=r()*w,y=r()*h,len=2+177*r()**2
      c.fillStyle=i%2?'#fff2c720':'#26122f20'
      c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+len*.6,y+r()*7,x+len,y);c.lineTo(x+len*.3,y-r()*2);c.fill()
    }
  })
}
function tileRoof(r){
  return repeat(paint(512,512,(c,w,h)=>{
    c.fillStyle='#263c48';c.fillRect(0,0,w,h)
    for(let row=0;row<10;row++){
      for(let j=-1;j<9;j++){
        const x=64*j+row%2*32,y=row*51.2
        c.fillStyle=['#41605b','#4a6659','#546353','#375256','#536a63'][Math.floor(r()*5)]
        c.beginPath();c.moveTo(x,y);c.lineTo(x+62,y);c.lineTo(x+62,y+42)
        c.quadraticCurveTo(x+49,y+56,x+1,y+49);c.closePath();c.fill()
        c.fillStyle='#b9c27a55';c.fillRect(x+4,y+4,49,2)
        for(let k=0;k<46;k++)blot(c,x+30*r()*2,y+r()*51,1+r()*3,r()*6+.2,k%2?'#ced58935':'#19364236')
      }
    }
  }),4,1.8)
}
function vines(r,flowers=true){
  const map=paint(384,256,(c,w,h)=>{
    for(let i=0;i<23;i++){
      const x=25+r()*330,y=24+r()*93,len=41+113*r(),s=r()-.5
      for(let j=0;j<len;j+=3){
        const u=x+(Math.sin(i+j*.041)*8)+s*j,v=y+j
        blot(c,u,v,4+r()*8,2+r()*7,['#23432f','#34643e','#679247','#809c50'][Math.floor(r()*3.8)],(j%2?1:-1)*.74)
      }
    }
    for(let i=0;i<130;i++){
      const x=r()*330+27,y=36+r()*87
      const p=['#2e5d39','#4a7f45','#729943','#90ad5f'][Math.floor(r()*4)]
      for(let j=0;j<14;j++)blot(c,x+r()*38-19,y+r()*34-17,2+r()*7,3+r()*4,p,r()*PI)
      if(!flowers||i%3)continue
      const col=['#f5a0b5','#fcd372','#d34d56','#fff1cb','#c49ccd'][i%5]
      for(let j=0;j<6;j++)blot(c,x+6*Math.sin(j),y+6*Math.cos(j),4+r()*4,4+r()*4,col)
      blot(c,x,y,4,4,'#ffc95d')
    }
  })
  return new T.MeshLambertMaterial({map,alphaTest:.42,side:T.DoubleSide})
}
function welcomeSign(r){
  return paint(768,312,(c,w,h)=>{
    c.fillStyle='#f6e8ba';c.fillRect(0,0,w,h)
    c.fillStyle='#275041';c.fillRect(9,9,w-18,h-18)
    c.fillStyle='#fff2d8';c.fillRect(15,15,w-30,h-30)
    c.fillStyle='#487165';c.fillRect(16,222,w-32,72)
    c.fillStyle='#302f33';c.textBaseline='middle';c.textAlign='center'
    c.font='bold 142px "Yu Mincho","SimSun",serif';c.fillText('沼　底',384,124)
    c.fillStyle='#fffbd9';c.font='46px "Yu Mincho","SimSun",serif';c.fillText('ぬ ま そ こ',384,263)
    for(let i=0;i<430;i++)blot(c,w*r(),h*r(),3+r()*18,1+r()*2,i%2?'#cab37a23':'#3a311b16')
  })
}

function garden(root,props){
  const {r,wood,rail,illuminated,flowers,ivy,blocks}=props
  const g=group(root),deck=planks('#a56849',r,20)
  // The boardwalk ends at the wooded shore. Water remains visible in the inlet
  // and between the stilts of the station, matching the distance in still 043.
  box(g,deck,0,-.14,17,17.84,.279,5.651)
  box(g,wood,0,-.195,13,4.69,.384,2.43)
  for(let j=0;j<9;j++)box(g,rail,0,-.039,11.91+j*.266,4.58,.082,.253)
  for(let s of sides){
    blocks.push(s<0?[-9,-2.08,11.7,14.32]:[2.08,9,11.7,14.32])
    for(let j=0;j<4;j++)cyl(g,umber,s*2.257,-.131,11.86+j*.754,.068,1.89)
    for(let h of [.351,.794])box(g,oak,s*2.257,h,13,.082,.064,2.55)
    for(let j=0;j<8;j++)box(g,rail,s*(2.54+j*.879),.43,14.362,.124,.86,.128)
    for(let y of [.335,.695])box(g,wood,s*5.621,y,14.362,6.26,.102,.079)
    for(let z of [14.84,16.03,17.22,18.41,19.56]){
      box(g,rail,s*8.71,.407,z,.096,.842,.096)
      cyl(g,umber,s*8.71,-.667,z,.144,1.36)
    }
    for(let y of [.426,.768])box(g,rail,s*8.71,y,17,.085,.096,5.633)
    for(let z of [20.23,21.59])box(g,ink,s*21,-.34,z,42,.146,.09)
  }
  for(let j=0;j<79;j++)box(g,umber,j*.652-25,-.475,20.916,.181,.154,2.39)
  for(let x of [-3.734,-1.981]){
    box(g,umber,x,1.241,15.084,.114,2.481,.116)
    box(g,brass,x,2.479,15.084,.21,.067,.213)
  }
  box(g,wood,-2.857,1.864,15.104,2.314,.969,.116)
  plane(g,welcomeSign(r),-2.857,1.869,15.179,2.203,.906)
  blocks.push([-4.027,-1.698,14.906,15.361])
  for(let x of [3.429,5.873]){
    box(g,umber,x,.44,15.008,.09,.88,.117)
    box(g,walnut,x,.211,15.377,.113,.425,.11)
  }
  for(let j=0;j<3;j++){
    box(g,wood,4.651,.435,15.054+j*.165,3.02,.067,.157)
    box(g,wood,4.651,.559+j*.158,15.021,3.02,.14,.055)
  }
  blocks.push([3.08,6.23,14.73,15.526])
  for(let x of [-7.591,6.958]){
    cyl(g,rail,x,1.851,15.442,.053,3.702,.084,10)
    line(g,rail,[x,3.65,15.442],[x,3.88,16.363],.057)
    line(g,ink,[x,3.887,16.348],[x,3.64,16.348],.021)
    cyl(g,ink,x,3.59,16.35,.068,.129,.244,12)
    bead(g,illuminated,x,3.467,16.35,.109,.146,.109)
    halo(root,x,3.485,16.35,2.2,'#ffbc59',.69)
    blocks.push([x-.073,x+.073,15.31,15.56])
  }

  const grass=patina('#587346','stone',417)
  const shape=new T.Shape()
  shape.moveTo(-12,-18);shape.lineTo(12,-18);shape.lineTo(12,12.035);shape.lineTo(-12,12.035);shape.lineTo(-12,9.157)
  shape.bezierCurveTo(-4.84,9.338,-4.04,8.653,-4.554,5.221)
  shape.bezierCurveTo(-4.858,2.852,-6.91,2.153,-12,2.622);shape.closePath()
  const ground=obj(g,new T.ExtrudeGeometry(shape,{depth:.816,bevelEnabled:false}),grass)
  ground.rotation.x=PI/2;ground.position.y=-.035
  blocks.push([-8.7,-4.39,3.1,9.15])
  for(let j=0;j<47;j++){
    const z=-3.77+j*.335
    const x=.537*Math.sin((z+4)*.4)
    const sand=bead(g,0xb79366,x,-.058,z,1.43+r()*.39,.068,.774,12)
    sand.rotation.y=.12*Math.cos(z*.45)
    for(let s of sides){
      const u=x+s*(.84+r()*.9)
      const m=obj(g,new T.IcosahedronGeometry(1),j%2?0x92916e:0xb5a982,u,.009,z)
      m.scale.set(.049+.135*r(),.031,.027+r()*.14)
    }
  }
  for(let i=0;i<71;i++){
    const z=2.94+r()*6.07,x=-4.593-.205*(z-6)**2+r()*.55
    for(let j=0;j<3;j++)line(g,j===0?0x6c914d:0x345e4e,[x,-.461,z],[x+(r()-.5)*.513,.15+r()*.766,z+.16],.023,.001,4)
    if(i%5===0)bead(g,0xbd7536,x,.306,z,.045,.181,.049)
  }
  for(let i=0;i<24;i++){
    const x=-5.331-r()*3.874,z=4.45+r()*3.51
    cyl(g,0x367557,x,-.504,z,.097+r()*.274,.019)
    if(i%2===0)bead(g,0xfcb3b3,x,-.449,z,.104,.065,.083)
  }
  // Dappled forest floor and two tracks beside the gate.
  const groundCover=paint(512,512,c=>{
    for(let i=0;i<8700;i++){
      const x=r()*512,y=r()*512,d=(Math.abs(x-256)+Math.abs(y-256))
      if(d>391)continue
      blot(c,x,y,.3+r()*3,.3+r()*1.4,['#66543c','#b49160','#866544','#877346','#dab486'][i%5],r()*3)
    }
  })
  const motes=new T.MeshLambertMaterial({map:groundCover,alphaTest:.42})
  for(let k=0;k<5;k++){
    const z=-2.37+k*3.218
    plane(g,motes,.537*Math.sin((z+4)*.4),.012,z,3.136,3.17).rotation.x=-PI/2
  }
  for(let i=0;i<16;i++){
    let x=-3.291+.21*i,z=5.561-.297*i
    for(const y of [-.181,.126]){
      const u=x+y+(i%2)*.091
      bead(g,0x725938,u,.018,z,y<0?.048:.06,.006,y<0?.09:.051,6).rotation.y=-.543
    }
  }
  for(const s of sides)for(let i=0;i<240;i++){
    const z=-3.187+r()*14.479,x=s*(2.011+r()*3.818)+.45*Math.sin((z+4)*.4)
    if(s<0&&x<-4.021&&z>2.81&&z<9.111)continue
    const col=[0x4c6039,0x78934d,0x67863d,0x526231,0x92a448][i%5]
    for(let j=-1;j<=1;j++){
      line(g,col,[x,-.039,z],[x+j*(.052+r()*.083),.035+.121*r(),z-.031*r()],.023,.001,3)
    }
    if(i%7===0){
      line(g,pine,[x,0,z],[x,.211,z],.009,.006,4)
      for(let j=0;j<5;j++)bead(g,i%2?cream:rose,x+.04*Math.sin(j*1.256),.211+.023*Math.cos(j*1.256),z+.023*Math.cos(j*1.256),.026,.021,.026,5)
      bead(g,brass,x,.215,z+.012,.021,.022,.019,5)
    }
  }
  // The lit gate seen in the lower left of frame 045.
  for(const s of sides){
    for(let j=0;j<8;j++){
      const x=s*(1.927+j*1.29)
      cyl(g,rail,x,.456,6.42,.061,.936,.077,7)
      if(j===0){
        line(g,wood,[x,0,6.42],[x+s*.157,3.561,6.452],.113,.076)
        line(g,walnut,[x,2.7,6.42],[s*.985,3.46,6.445],.059)
      }
    }
    for(let y of [.321,.612,.82])box(g,rail,s*6.468,y,6.42,9.147,.064,.058)
    blocks.push(s<0?[-9,-1.84,6.32,6.53]:[1.84,9,6.32,6.53])
    line(g,wood,[s*2.468,3.119,6.42],[0,3.693,6.44],.077)
    for(let i=0;i<18;i++){
      const x=s*(2.279+r()*7.88)
      const z=s>0?6.05+r()*.56:6.81
      if(s>0||x>-4.3)plane(g,flowers,x,.214,z,1.471,1.099).rotation.y=(r()-.5)*.95
    }
  }
  cyl(g,ink,0,3.474,6.445,.051,.403,.061)
  cyl(g,rail,0,3.247,6.445,.086,.115,.324)
  bead(g,illuminated,0,3.091,6.445,.129,.172,.128)
  halo(root,0,3.096,6.445,2.21,'#ffb341',.76)
  bake(g)
}

function grove(root,{r,ivy,flowers,blocks}){
  const g=group(root)
  const leaves=[0,1,2].map(k=>{
    const palette=[['#152e37','#20454a','#326551','#41805a','#689453'],['#142b40','#233d4e','#354f59','#486d70','#589a8b'],['#203345','#2c5055','#457966','#679563','#92b464']][k]
    const map=paint(384,384,(c,w,h)=>{
      const clumps=[]
      for(let i=0;i<54;i++){
        const a=r()*tau,d=Math.sqrt(r())*127
        clumps.push([192+Math.sin(a)*d,192+Math.cos(a)*d,22+r()*34])
      }
      clumps.sort((a,b)=>b[1]-a[1])
      for(const [x,y,size] of clumps){
        const v=Math.floor(clamp((325-y)/72+r()*.361,0,4))
        blot(c,x,y,size,size*.891,palette[v])
        for(let j=0;j<146;j++){
          const a=r()*tau,d=Math.sqrt(r())*size,dy=d*Math.cos(a)
          const l=Math.floor(clamp(v+(-dy/size)*1.13+r()*.96,0,4))
          blot(c,x+Math.sin(a)*d,y+dy,1+r()*7,1+r()*4,palette[l],r()-.5)
        }
      }
    })
    return new T.MeshLambertMaterial({map,alphaTest:.42,side:T.DoubleSide})
  })
  for(let i=0;i<86;i++){
    const s=i%2?1:-1,x=s*(8.1+r()*9.21),z=-21+r()*33
    const height=2.9+r()*7.22
    const a=x+s*(.2+r()*.826)
    line(g,umber,[x,-1,z],[a,height*.81,z],.227+height*.025,.093,7)
    for(let j=0;j<3;j++){
      const u=a+(j-1)*height*.244,y=height*(j===1?.99:.66)
      if(j!==1)line(g,ink,[x,height*.369,z],[u,y,z+.094],.154,.041,6)
      const m=leaves[(i+j)%3],size=height*(.579+r()*.592)
      plane(g,m,u,y,z,size,size*.926).rotation.y=r()-.5
      plane(g,m,u,y,z,size*.966,size*.896).rotation.y=PI/2+r()-.5
    }
  }
  for(let i=0;i<26;i++)plane(g,leaves[i%3],r()*42-21,3+r()*3,-17-r()*6,9,8)
  for(const s of sides){
    for(const z of [-1.7,4.36,9.76]){
      const x=s*6.96
      if(s<0&&z===4.36)continue
      blocks.push([x-.435,x+.435,z-.435,z+.435])
      const trunk=patina('#583d32','wood',23)
      arc(g,trunk,.297,[[x,0,z],[x+.13*s,1.54,z],[x-.167*s,2.886,z],[x-.611*s,4.32,z]])
      for(let j=0;j<6;j++){
        const a=j/6*tau
        line(g,umber,[x,.41,z],[x+Math.sin(a)*.81,0,z+Math.cos(a)*.81],.13,.047,6)
        line(g,umber,[x,2.3+j*.15,z],[x+Math.sin(a)*2,4+j*.31,z+Math.cos(a)],.149,.049)
        plane(g,leaves[j%3],x+Math.sin(a)*1.95,5.1+r()*1.95,z+Math.cos(a)*1.321,4.6,4.4).rotation.y=j*1.076
      }
    }
    for(let j=0;j<51;j++){
      const x=s*(6.71+r()*4.6),z=11.8-r()*24.3
      if(s<0&&z>2.42&&z<9.51)continue
      plane(g,r()<.34?flowers:ivy,x,.356+r()*.45,z,1.7+r()*1.7,1.227+r()*1.28).rotation.y=r()*PI
    }
  }
  bake(g)
}

function cabin(root,props){
  const {r,wood,rail,plaster,flowers,ivy,illuminated,blocks}=props
  const g=group(root),roof=tileRoof(r)
  const brick=repeat(paint(512,512,c=>{
    c.fillStyle='#b19b84';c.fillRect(0,0,512,512)
    for(let j=0;j<12;j++)for(let i=-1;i<6;i++){
      c.fillStyle=['#894438','#693636','#7c4037','#9e5143','#693c32'][Math.floor(r()*5)]
      c.fillRect(i*102.4+(j%2)*51.2,j*42.66,99,39.9)
    }
    for(let i=0;i<4500;i++)blot(c,r()*512,r()*512,r()*14,1+r()*3,i%2?'#f5ba9717':'#43132325')
  }),2,3)
  const pane=paint(512,512,(c,w,h)=>{
    const fill=c.createLinearGradient(0,0,0,h)
    fill.addColorStop(0,'#c26133');fill.addColorStop(.55,'#ffe6a2');fill.addColorStop(1,'#f99347')
    c.fillStyle=fill;c.fillRect(0,0,w,h)
    for(const s of [0,1]){
      c.save();c.translate(s*w,0);c.scale(1-2*s,1)
      c.fillStyle='#b33d2cc2';c.beginPath();c.moveTo(0,0);c.lineTo(206,0)
      c.bezierCurveTo(161,202,96,231,49,294);c.lineTo(120,h);c.lineTo(0,h);c.fill()
      c.strokeStyle='#ffdb9267';c.lineWidth=5
      for(let j=0;j<6;j++){
        c.beginPath();c.moveTo(32*j,0);c.quadraticCurveTo(26*j,213,6*j,288);c.lineTo(15*j,h);c.stroke()
      }
      c.restore()
    }
    for(let i=0;i<1300;i++)blot(c,r()*512,r()*512,1+r()*13,r()*5,i%2?'#fff3dc16':'#ba482412')
  })
  const window=new T.MeshLambertMaterial({map:pane,emissiveMap:pane,emissive:0xffd7ac,emissiveIntensity:1.32})
  function casement(a,x,y,z,w,h){
    box(a,umber,x,y,z,w+.31,h+.311,.292)
    box(a,window,x,y,z+.063,w,h,.333)
    for(let i=-2;i<=2;i++)box(a,walnut,x+i*w/4,y,z+.239,i===0?.071:.041,h+.054,.043)
    for(let j=-2;j<=2;j++)box(a,walnut,x,y+j*h/4,z+.242,w+.065,.042,.05)
    box(a,oak,x,y-h*.5-.085,z+.108,w+.418,.154,.487)
  }
  const floor=planks('#9b5e40',r,23)
  box(g,floor,0,-.057,-8.737,11.76,.113,9.636)
  box(g,plaster,0,2.11,-13.483,11.87,4.222,.268)
  blocks.push([-5.976,5.976,-13.73,-13.301],[-5.96,-1.46,-4.168,-3.845],[1.46,5.96,-4.168,-3.845])
  for(const s of sides){
    box(g,plaster,s*5.826,2.11,-8.736,.277,4.221,9.57)
    blocks.push([s*5.826-.139,s*5.826+.139,-13.57,-3.83])
    box(g,plaster,s*3.69,2.11,-4.001,4.47,4.221,.279)
    for(let j=0;j<3;j++)box(g,wood,s*(1.444+j*2.192),2.081,-4.001,.194,4.162,.422)
    for(const y of [.196,3.724,4.073])box(g,wood,s*3.667,y,-4.005,4.5,.175,.427)
    for(let j=0;j<5;j++)box(g,rail,s*3.657,.129+j*.163,-3.838,4.347,.158,.096)
    casement(g,s*3.656,2.071,-3.761,2.218,1.822)
    box(g,walnut,s*3.656,.964,-3.533,2.561,.262,.411)
    for(let i=0;i<3;i++)plane(g,flowers,s*3.656-.775+i*.775,1.169,-3.236,1.275,.944).rotation.z=(r()-.5)*.169
    blocks.push([s*3.656-1.31,s*3.656+1.31,-4.201,-3.17])
    const side=group(g,s*5.826,0,-8.7)
    side.rotation.y=-s*PI/2
    for(let j=-2;j<=2;j++)box(side,wood,j*2.243,2.14,0,.173,4.28,.401)
    for(let y of [.207,.974,3.721])box(side,wood,0,y,0,9.25,.151,.421)
    for(const j of [-1,1])casement(side,j*2.3,2.206,.047,1.947,1.699)
    for(let j=0;j<4;j++)box(side,rail,0,.118+j*.206,.196,9.38,.196,.095)
    const tile=box(g,roof,0,5.693,-8.71+s*2.729,12.911,.181,6.546)
    tile.rotation.x=.581*s
    box(g,wood,0,3.891,-8.711+s*5.479,13.029,.25,.186)
    for(let j=-9;j<=9;j++)box(g,oak,j*.689,3.801,-8.71+s*5.275,.101,.135,.46).rotation.x=.581*s
    const attic=new T.Shape()
    attic.moveTo(-5.5,0);attic.lineTo(5.5,0);attic.lineTo(0,3.645);attic.closePath()
    obj(side,new T.ExtrudeGeometry(attic,{depth:.119,bevelEnabled:false}),plaster,0,3.853,0)
    for(const t of sides){
      line(side,wood,[t*5.693,3.821,.17],[0,7.578,.17],.131)
      line(g,wood,[s*6.479,3.827,-8.706+t*5.588],[s*6.479,7.583,-8.706],.124)
    }
  }
  box(g,rail,0,4.013,-8.71,11.68,.101,9.474)
  for(let i=-3;i<=3;i++)box(g,walnut,0,3.878,-8.71+i*1.386,11.655,.207,.183)
  box(g,brick,3.883,6.119,-8.228,1.052,4.628,.904)
  for(let y of [8.079,8.431])box(g,brick,3.883,y,-8.228,1.237,.182,1.171)
  cyl(g,umber,0,7.53,-8.71,.137,13.297).rotation.z=PI/2
  box(g,plaster,0,3.736,-4.013,3.031,.776,.275)
  box(g,wood,0,3.403,-4.001,3.309,.181,.643)
  // Small half-timbered gable over the open doorway.
  const front=new T.Shape()
  front.moveTo(-2.136,0);front.lineTo(2.136,0);front.lineTo(0,2.084);front.closePath()
  obj(g,new T.ExtrudeGeometry(front,{depth:1.84,bevelEnabled:false}),plaster,0,3.824,-4.91)
  for(let s of sides){
    box(g,roof,1.074*s,4.909,-4.713,3.364,.146,3.602).rotation.z=-s*.767
    line(g,wood,[s*2.297,3.732,-2.951],[0,6.029,-2.951],.122)
    line(g,oak,[s*2.137,3.811,-2.923],[s*.741,3.811,-2.923],.091)
    box(g,wood,s*1.652,1.887,-3.167,.169,3.771,.172)
    line(g,wood,[s*1.649,2.894,-3.174],[s*.842,3.794,-3.174],.085)
    for(let i=0;i<8;i++)plane(g,ivy,s*(1.801+i*.611),3.672,-3.102,1.147,1.192+r()*.912).rotation.z=i*.116
    blocks.push([s*1.652-.092,s*1.652+.092,-3.275,-3.058])
  }
  box(g,wood,0,3.875,-3.019,4.567,.161,.282)
  cyl(g,window,0,4.746,-2.96,.427,.121,.427,28).rotation.x=PI/2
  ring(g,umber,0,4.746,-2.864,.439,.074)
  box(g,wood,0,4.746,-2.829,.056,.821,.074)
  box(g,wood,0,4.746,-2.829,.821,.056,.074)
  cyl(g,ink,0,3.632,-3.105,.054,.419)
  cyl(g,brass,0,3.444,-3.11,.053,.144,.314)
  bead(g,illuminated,0,3.291,-3.119,.165,.186,.165)
  halo(root,0,3.29,-2.888,2.341,'#ffaa4d',.68)
  for(const x of [-3.657,3.657])halo(root,x,2.034,-3.31,3.81,'#ffad4b',.267)
  bake(g)
  props.brick=brick
}

function teaService(root,{r,wood,blocks}){
  const g=group(root)
  const floral=paint(512,256,c=>{
    c.fillStyle='#fffbe4';c.fillRect(0,0,512,256)
    for(let k=0;k<4;k++){
      const x=k*128+64
      for(let i=0;i<8;i++)blot(c,x+Math.cos(i*.785)*29,119+Math.sin(i*.785)*26,18,21,'#ff976c')
      blot(c,x,119,29,25,'#e8be42')
      for(let i=0;i<6;i++)blot(c,x-55,119,11,5,'#7aaa75',i)
    }
    for(let y of [38,44,207,213]){c.fillStyle='#eb7e62';c.fillRect(0,y,512,3)}
  })
  const surface=patina('#c48450','wood')
  box(g,wood,-.85,.672,-9,1.596,.154,2.476)
  box(g,surface,-.85,.751,-9,1.72,.061,2.58)
  for(const x of [-1.525,-.174])for(const z of [-10.1,-7.893]){
    spin(g,wood,x,0,z,[[.065,0],[.078,.06],[.048,.109],[.081,.19],[.039,.332],[.062,.497],[.087,.531],[.077,.653]],10)
    shadow(g,x,0,z,.34,.32)
  }
  shadow(g,-.85,.001,-9,2.74,3.87)
  box(g,wood,-2.039,.423,-9.03,.536,.067,2.82)
  for(const z of [-10.336,-7.714])for(const x of [-2.235,-1.863])cyl(g,walnut,x,.199,z,.045,.41,.062,8)
  for(let i=0;i<16;i++)line(g,walnut,[-2.38,.45,-10.343+i*.174],[-2.48,.968,-10.343+i*.174],.022)
  box(g,surface,-2.48,.949,-9.04,.084,.172,2.792)
  blocks.push([-2.53,.024,-10.451,-7.658],[-1.82,.16,-11.523,-10.443])
  function plate(x,z,d,y=.79){
    cyl(g,china,x,y+.017,z,d,.022,d*.77,25)
    rim(g,rose,x,y+.029,z,d*.885,.0027,24)
    rim(g,cream,x,y+.031,z,d,.006)
    shadow(g,x,.771,z,d*2.64,d*2.795)
  }
  for(const [x,z] of [[-1.475,-8.387],[-1.493,-9.556],[-1.05,-10.122]]){
    plate(x,z,.137)
    spin(g,china,x,.82,z,[[0,0],[.041,0],[.046,.02],[.067,.044],[.077,.081],[.078,.098],[.071,.098],[.069,.06],[0,.052]])
    for(const [y,d] of [[.88,.072],[.896,.076],[.916,.078]])rim(g,rose,x,y,z,d,.0022)
    cyl(g,0xb43519,x,.9,z,.071,.006)
    ring(g,china,x-.084,.87,z,.033,.008,14)
    line(g,brass,[x-.116,.828,z+.069],[x+.013,.829,z+.08],.005)
    bead(g,brass,x+.031,.829,z+.08,.031,.005,.017)
  }
  const x=-.771,z=-8.324
  cyl(g,0xb35544,x,.811,z,.172,.058,.19)
  cyl(g,0xede5bb,x,.849,z,.306,.035,.284,38)
  rim(g,cream,x,.872,z,.303,.012)
  shadow(g,x,.769,z,.841,.725)
  for(const [y,h,c] of [[ .956,.15,0xfbc275],[1.036,.011,0xffde91],[.88,.013,0xbb6038]]){
    obj(g,new T.CylinderGeometry(.216,.216,h,38,1,false,1.852,tau-.813),c,x,y,z)
  }
  for(const a of [1.039,1.852]){
    box(g,0xffdfaf,x+.108*Math.sin(a),.955,z+.108*Math.cos(a),.004,.167,.216).rotation.y=a
  }
  for(let i=0;i<14;i++){
    const a=1.159+r()*.56,d=.043+r()*.22
    bead(g,0xc88144,x+d*Math.sin(a),.873,z+d*Math.cos(a),.008,.005,.007,5)
  }
  plate(-1.422,-8.845,.186)
  line(g,0xc64538,[-1.569,.829,-8.832],[-1.394,.829,-8.81],.009)
  for(let j=-1;j<=1;j++)line(g,0xc4c8cb,[-1.394,.829,-8.81],[-1.331,.833,-8.81+j*.021],.005)
  plate(-.745,-8.989,.28)
  for(let j=-2;j<=2;j++){
    const a=-.796+j*.081,b=-8.838-j*j*.014
    const cookie=box(g,0xf7b851,a,.845,b,.077,.045,.135)
    cookie.rotation.y=.34+(j%2)*.245
    for(let i=-1;i<=1;i++)line(g,oak,[a-.038,.87,b+i*.031],[a+.031,.87,b+i*.031-.028],.0021)
    line(g,oak,[a-.01,.87,b-.048],[a+.022,.87,b+.053],.0023)
    bead(g,0x6d3731,a+.05,.845,b-.116,.044,.031,.073)
    bead(g,0xc42837,a+.05,.873,b-.113,.015,.011,.016)
  }
  for(let i=0;i<4;i++)cyl(g,i%2?0xb82241:0x73cd60,-.841+i*.074,.853,-9.127,.041,.071,.05,7)
  plate(-.501,-9.646,.29)
  function pot(x,z,sz,spout){
    const u=group(g,x,spout?.82:.788,z)
    u.scale.setScalar(sz)
    spin(u,floral,0,0,0,[[0,0],[.111,0],[.091,.029],[.141,.066],[.16,.13],[.142,.188],[.107,.226],[.1,.245],[.095,.245],[.097,.19],[0,.171]])
    if(spout){
      arc(u,china,.029,[[-.109,.08,0],[-.169,.116,0],[-.233,.237,0],[-.27,.243,0]])
      arc(u,china,.015,[[.077,.031,0],[.236,.102,0],[.215,.237,0],[.103,.202,0]])
      bead(u,china,0,.244,0,.105,.032,.105)
      rim(u,brass,0,.261,0,.083,.006)
      bead(u,brass,0,.286,0,.024,.021,.024)
    }else{
      for(let i=0;i<19;i++){
        box(u,china,r()*.133-.065,.21+r()*.065,r()*.13-.065,.039,.04,.039).rotation.set(r(),r(),r())
      }
    }
    shadow(g,x,.771,z,.483,.41)
  }
  pot(-.497,-9.644,1,true)
  pot(-1.14,-9.513,.921,false)
  bake(g)
}
function teatime(root){
  const mask=createResident(0),child=createTraveler()
  for(const who of [child,mask]){
    cels(who.root);root.add(who.root)
  }
  mask.root.position.set(-2.026,.104,-8.867);mask.root.rotation.y=1.314
  child.root.position.set(-1.953,.008,-9.601);child.root.rotation.y=1.891
  child.root.visible=false
  const zen=group(root,-1.029,0,-10.831)
  const tmp=group(),animate=yubaba(tmp),head=tmp.userData.portrait,chair=tmp.children[0]
  zen.rotation.y=-.382
  zen.add(chair);chair.position.set(0,.121,0);chair.scale.setScalar(.636)
  const joint=group(zen,0,1.337,.163)
  joint.add(head);head.scale.setScalar(.542)
  cels(zen)
  shadow(root,-.713,.003,-10.94,2.81,1.79)
  return {
    setTeaPose(on){child.root.visible=!!on},
    update(t){
      animate(t)
      head.position.set(0,.012*Math.sin(t),0)
      head.rotation.y+=.045;head.rotation.x+=.038
      mask.update(t,0,'sit')
      if(child.root.visible)child.update(t,0,'sit')
    }
  }
}

function workshop(root,{wood,rail,brick,r,blocks,flowers,illuminated}){
  const g=group(root),spinner=group(root,3.463,1.264,-9.816)
  const threads=[0xee5970,0x9454b4,0xfda5d3,0x739992,0xfde3ae]
  for(const s of sides){
    for(const t of sides){
      line(g,wood,[3.64+s*.77,.489,-9.802+t*.201],[3.64+s*.856,.015,-9.802+t*.318],.052,.078)
      line(g,wood,[3.63+s*.684,.743,-6.782+t*.29],[3.63+s*.733,0,-6.782+t*.31],.054,.042)
    }
    box(g,wood,3.462,.89,-9.816+s*.144,.095,.951,.091)
    box(g,wood,4.26,.977,-9.816+s*.13,.061,.997,.051)
    bead(g,oak,4.26,1.516,-9.816+s*.13,.059,.076,.059)
  }
  box(g,rail,3.64,.49,-9.811,1.741,.137,.578)
  box(g,oak,3.568,.125,-9.512,.197,.045,.766).rotation.x=.181
  line(g,walnut,[3.479,1.26,-9.58],[3.565,.208,-9.691],.017)
  line(g,brass,[3.463,1.264,-10.1],[3.463,1.264,-9.551],.042)
  for(const [rad,k,col] of [[.617,.047,oak],[.561,.014,walnut],[.643,.009,brass]])ring(spinner,col,0,0,0,rad,k,54)
  for(let i=0;i<14;i++){
    const a=i*PI/7
    line(spinner,oak,[0,0,0],[.589*Math.sin(a),.589*Math.cos(a),0],.026,.012)
    for(const d of [.153,.472])bead(spinner,walnut,d*Math.sin(a),d*Math.cos(a),0,.033,.033,.033,7)
  }
  cyl(spinner,walnut,0,0,0,.097,.211,.099).rotation.x=PI/2
  bake(spinner)
  for(const s of sides){
    line(g,cream,[3.08,1.27+s*.469,-9.807],[4.24,1.262+s*.105,-9.807],.008)
    cyl(g,oak,4.26,1.271,-9.813+s*.093,.114,.027).rotation.x=PI/2
  }
  cyl(g,threads[0],4.26,1.271,-9.808,.073,.172).rotation.x=PI/2
  arc(g,threads[0],.007,[[4.26,1.302,-9.774],[4.45,1.181,-9.642],[4.566,.476,-9.621],[4.614,.315,-9.341]])
  blocks.push([2.696,4.76,-10.173,-9.331],[2.73,4.579,-7.231,-6.346])
  shadow(g,3.41,.002,-9.82,2.721,1.86)
  shadow(g,3.67,.001,-6.821,2.561,1.696)
  box(g,wood,3.65,.763,-6.782,1.847,.099,.871)
  box(g,rail,3.65,.649,-6.782,1.621,.153,.747)
  const lace=paint(512,512,c=>{
    c.fillStyle='#fff3c9';c.fillRect(0,0,512,512)
    for(let off of [4,7,26,32]){
      c.strokeStyle='#b65555';c.lineWidth=2;c.strokeRect(off,off,512-2*off,512-2*off)
    }
    for(let j=0;j<68;j++){
      const a=j*tau/68
      blot(c,256+182*Math.sin(a),256+182*Math.cos(a),4,9,'#d16675',-a)
    }
  })
  plane(g,lace,3.642,.821,-6.723,.693,.677).rotation.x=-PI/2
  for(let i=0;i<3;i++){
    const pts=[]
    for(let j=0;j<151;j++){
      const a=j/150*tau,b=a*18+i*tau/3,d=.151+.011*Math.sin(b)
      pts.push([3.651+Math.sin(a)*d,.848+.011*Math.cos(b),-6.713+Math.cos(a)*d])
    }
    arc(g,threads[i],.009,pts,152)
  }
  for(const i of [-1,0,1]){
    bead(g,0xf271bd,3.661+i*.036,.873,-6.561,.025,.025,.018)
    bead(g,glaze(0xffe4f2,0xff99ad,1.62),3.654+i*.036,.893,-6.554,.007,.006,.007)
  }
  const ray=halo(root,3.642,.882,-6.712,.48,'#fc6d98',.225)
  for(let i=0;i<5;i++){
    const x=3.17+i*.206,z=-7.056
    for(const y of [.834,1.046])cyl(g,oak,x,y,z,.085,.026,.085,9)
    cyl(g,threads[i],x,.937,z,.069,.183)
    for(let j=0;j<6;j++)rim(g,threads[i],x,.862+j*.029,z,.069,.005,12)
  }
  function wool(x,y,z,d,col){
    bead(g,col,x,y,z,d,d*.93,d)
    for(let i=0;i<6;i++){
      const a=i*1.06
      const m=ring(g,col,x,y,z,d*.989,d*.051,11)
      m.rotation.set(a*.8,.39*a,.489*a)
    }
  }
  for(let i=0;i<3;i++)wool(3.007+1.208*(i%2),.927,-6.551-.214*(i===2),.119,threads[i])
  for(const [x,z] of [[4.74,-9.214],[4.841,-7.511]]){
    cyl(g,oak,x,.208,z,.317,.412,.235)
    for(let j=0;j<10;j++)rim(g,j%2?oak:walnut,x,.038+j*.041,z,.245+j*.008,.02,16)
    for(let i=0;i<7;i++){
      const a=i*1.046
      wool(x+(i===6?0:.172)*Math.sin(a),i===6?.554:.423,z+(i===6?0:.172)*Math.cos(a),.115,threads[(i+1)%5])
    }
    for(const s of sides)line(g,brass,[x,.322,z],[x+.183*s,.811,z-.196],.011)
    blocks.push([x-.306,x+.306,z-.308,z+.308])
  }
  const tapestry=repeat(paint(512,512,c=>{
    c.fillStyle='#803339';c.fillRect(0,0,512,512)
    for(let j=0;j<7;j++){
      for(let i=0;i<11;i++){
        const u=i*51.2,v=j*74
        c.save();c.translate(u,v);c.rotate(PI/4)
        c.fillStyle=j%3?'#374656':'#d7a056'
        c.fillRect(-14,-14,28,28)
        c.fillStyle='#ab5841';c.fillRect(-9,-9,18,18);c.restore()
      }
    }
    for(let j=0;j<3400;j++)blot(c,r()*512,r()*512,r()*17,r()*2,j%2?'#fae9bd22':'#33122025')
  }),1,1)
  // Hanging woven cloth, china press and range behind the table in still 044.
  plane(g,tapestry,-4.997,1.884,-13.18,1.459,1.821)
  const left=group(g,-5.406,0,-10.491);left.rotation.y=PI/2
  plane(left,tapestry,0,1.93,0,2.34,1.69)
  for(const y of [1.075,2.791])box(left,brass,0,y,.037,2.46,.047,.043)
  for(let i=0;i<32;i++)cyl(left,brass,-1.134+i*.073,1.001,.036,.014,.109,.006,5)
  // Bentwood rocking chair in the corner.
  const rocker=group(g,-4.22,0,-10.841);rocker.rotation.y=.894
  box(rocker,rail,0,.439,0,.706,.104,.674)
  for(const s of sides){
    arc(rocker,wood,.04,[[s*.31,.145,-.649],[s*.31,.039,0],[s*.31,.145,.661]])
    for(const t of sides)line(rocker,walnut,[s*.312,.078,t*.284],[s*.296,.454,t*.255],.034)
    line(rocker,wood,[s*.3,.52,.231],[s*.3,.706,.231],.032)
    arc(rocker,wood,.038,[[s*.31,.689,.317],[s*.31,.742,.017],[s*.31,.686,-.366]])
  }
  for(let i=-4;i<=4;i++)line(rocker,wood,[i*.075,.454,-.298],[i*.089,1.307-.008*i*i,-.597],i%4?.018:.036)
  arc(rocker,wood,.052,[[-.362,1.177,-.597],[0,1.334,-.61],[.362,1.177,-.597]])
  blocks.push([-4.91,-3.64,-11.477,-10.158])
  shadow(g,-4.227,.006,-10.855,1.699,1.532)
  const cabinet=group(g,-3.337,0,-12.951)
  box(cabinet,rail,0,1.457,-.138,1.756,2.912,.473)
  box(cabinet,ink,0,1.947,.111,1.612,1.851,.071)
  for(const x of [-.856,0,.856]){
    box(cabinet,wood,x,1.94,.236,.103,1.937,.241)
    box(cabinet,oak,x,1.94,.364,.036,1.898,.034)
  }
  for(const y of [.142,.748,.909,2.784,2.871])box(cabinet,wood,0,y,.067,1.898,.087,.719)
  for(const s of sides){
    box(cabinet,wood,s*.427,.441,.199,.809,.531,.296)
    bead(cabinet,brass,.172*s,.477,.363,.032,.032,.036)
    for(const y of [1.009,2.688]){
      const h=y>2?-1:1
      arc(cabinet,oak,.021,[[s*.067,y+h*.169,.339],[s*.166,y,.339],[s*.69,y,.339],[s*.792,y+h*.169,.339]])
    }
    line(cabinet,brass,[s*.114,1.677,.367],[s*.114,1.952,.367],.017)
    const glass=new T.MeshLambertMaterial({color:0x282733,transparent:true,opacity:.65})
    plane(cabinet,glass,.435*s,1.867,.345,.741,1.789)
  }
  for(let j=0;j<4;j++){
    const y=.986+j*.403
    box(cabinet,umber,0,y,.214,1.776,.039,.274)
    for(let i=0;i<5;i++){
      const x=-.673+i*.332
      cyl(cabinet,i%2?0xeec697:china,x,y+.109,.242,.086,.176,.064,10)
      rim(cabinet,rose,x,y+.174,.242,.083,.009,10)
      ring(cabinet,cream,x+.091,y+.114,.246,.049,.012,10)
    }
  }
  const oven=group(g,-.456,0,-12.913)
  box(oven,brick,0,2.258,-.071,2.241,3.446,.654)
  box(oven,pine,0,.598,.126,2.386,1.196,.969)
  for(const y of [.123,.969,1.146,2.438])box(oven,0x4c6851,0,y,.158,2.492,.076,1.103)
  for(let j=-1;j<=1;j++){
    const x=j*.701
    box(oven,ink,x,.545,.634,.655,.734,.086)
    box(oven,0x365643,x,.545,.681,.617,.693,.029)
    line(oven,brass,[x-.221,.684,.703],[x+.217,.684,.703],.021)
    bead(oven,brass,x,1.057,.634,.057,.061,.042)
  }
  cyl(oven,ink,-.671,1.306,.351,.253,.223)
  cyl(oven,walnut,-.671,1.451,.351,.076,.081,.267)
  bead(oven,brass,-.671,1.51,.351,.047,.035,.047)
  for(let j=0;j<6;j++){
    const x=-.919+j*.36
    line(oven,brass,[x,2.374,.315],[x,2.019,.338],.021)
    bead(oven,j%2?0xb47646:oak,x,1.934,.344,.103,.118,.036)
  }
  for(const x of [-4.545,1.224]){
    cyl(g,oak,x,1.071,-12.936,.217,.491,.139)
    for(let j=0;j<4;j++)rim(g,walnut,x,.921+j*.103,-12.936,.16+j*.019,.013)
    plane(g,flowers,x,1.473,-12.739,.977,1.133)
    box(g,wood,x,.803,-12.98,.602,.061,.616)
    for(const s of sides)box(g,rail,x+s*.186,.412,-12.976,.061,.807,.114)
  }
  const rack=group(g,3.573,0,-12.982)
  for(const x of [-1.491,1.491])box(rack,rail,x,1.455,0,.113,2.91,.581)
  for(let j=0;j<5;j++){
    const y=.227+j*.664
    box(rack,wood,0,y,0,3.293,.127,.711)
    if(j<4)for(let k=0;k<12;k++){
      const x=-1.261+.229*k
      const h=.094+r()*.139
      cyl(rack,threads[(k*2+j)%5],x,y+h+.057,0,.096,h*2,.096,9)
      for(const t of [0,1])cyl(rack,oak,x,y+.074+t*h*2,0,.114,.039,.114,9)
    }
  }
  blocks.push([-5.41,1.64,-13.58,-12.141],[1.921,5.249,-13.45,-12.558])
  line(g,ink,[-.63,3.937,-8.991],[-.63,3.101,-8.991],.016)
  cyl(g,0x9f4931,-.63,3.063,-8.991,.088,.291,.419)
  rim(g,brass,-.63,2.919,-8.991,.423,.024)
  bead(g,illuminated,-.63,2.877,-8.991,.147,.202,.147)
  halo(root,-.63,2.895,-8.991,1.685,'#ffbd51',.47)
  bake(g)
  return t=>{spinner.rotation.z=.29*t-.114*Math.sin(1.71*t);ray.material.opacity=.317+.084*Math.sin(3.16*t)}
}

function guide(root,{illuminated}){
  const body=group(root),g=group(body)
  bead(g,0x442b33,0,.087,.052,.091,.084,.184)
  bead(g,0x9c5537,0,.116,.169,.084,.066,.082)
  cyl(g,umber,0,.62,0,.039,.994,.048,9)
  for(const y of [.258,.482,.946,1.117])cyl(g,brass,0,y,0,.059,.043,.066)
  cyl(g,ink,0,1.184,0,.198,.114,.083,8)
  cyl(g,illuminated,0,1.431,0,.184,.386,.153,8)
  cyl(g,0x315644,0,1.672,0,.058,.118,.252,8)
  ring(g,ink,0,1.757,0,.071,.014,12)
  for(let i=0;i<4;i++){
    const a=i*PI*.5+.785
    line(g,ink,[.16*Math.sin(a),1.232,.16*Math.cos(a)],[.2*Math.sin(a),1.633,.2*Math.cos(a)],.015)
  }
  bake(g)
  const light=new T.PointLight(0xffaa45,4.4,4.8,1.72)
  body.add(light);light.position.y=1.413
  const glow=halo(body,0,1.431,0,2.76,'#ffad43',.83)
  const base=shadow(root,-.92,.002,11.8,.713,.543)
  let start=null
  function update(t){
    const elapsed=start==null?0:t-start,d=clamp(elapsed/9.48),jump=Math.sin(PI*(d*14%1))
    const z=11.8-d*14.56,x=-.92+.867*Math.sin(PI*d)-.76*d**4
    body.position.set(x,.257*jump,z)
    body.rotation.set(-.087*jump+.039*Math.cos(t*2.853),PI*d,-.071*Math.sin(d*14*PI))
    base.position.set(x,.02,z)
    glow.material.opacity=.751+.084*Math.sin(t*7)
  }
  update(0)
  return {update,startGuide(t){start=t}}
}
export function createMarsh(){
  const root=group(),r=rng(237),blocks=root.userData.blocks=[]
  const props={r,blocks,wood:patina('#875035'),rail:patina('#603531'),plaster:patina('#d4b892','stone'),
    flowers:vines(r),ivy:vines(r,false),illuminated:glaze(cream,0xffaf44,2)}
  garden(root,props);grove(root,props);cabin(root,props);teaService(root,props)
  const family=teatime(root),lamp=guide(root,props),work=workshop(root,props)
  for(const [x,y,z,intensity,d] of [[-.683,2.71,-8.494,10.64,5.81],[0,2.79,-2.718,11.23,6.11]]){
    const l=new T.PointLight(0xffbc7f,intensity,d,1.78)
    root.add(l);l.position.set(x,y,z)
  }
  function update(t,n){family.update(t);lamp.update(t);work(t)}
  // Inflate solid objects by the radius of the traveller. The central corridor
  // remains clear from the pier, through the arch and up to the tea table.
  blocks.push([-8.2,-5.657,-13.002,-3.943],[5.657,8.2,-13.002,-3.943])
  for(const block of blocks){
    block[0]-=.156;block[1]+=.156;block[2]-=.156;block[3]+=.156
  }
  update(0,0)
  return {root,update,startGuide:lamp.startGuide,setTeaPose:family.setTeaPose}
}
