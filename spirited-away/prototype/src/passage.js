import * as T from '../lib/three.module.js'
import {PI,V,clamp,rng,mix,group,paint,obj,box,oval,cyl,plane,line,batch,patina,shadow,halo} from './art.js'

// Approaching the tunnel is -Z. Both ends are traversable and keep a flat
// floor. The foliage, vehicle and guardian are based on 002 and 050.
const sides=[-1,1],tau=PI*2,ink=0x292830,brass=0xc4914d
const tint=new T.MeshLambertMaterial({vertexColors:true})
function bake(g,casts=true){
  g.traverse(m=>{
    if(!m.isMesh||m.material.map||m.material.transparent||m.material.vertexColors||!m.material.isMeshLambertMaterial)return
    m.geometry=m.geometry.clone()
    const normal=m.geometry.attributes.normal,c=m.material.color,col=new Float32Array(normal.count*3)
    for(let j=0;j<normal.count;j++){
      const f=.96+.095*normal.getY(j)-.08*normal.getX(j)
      col.set([c.r*f,c.g*f,c.b*f],3*j)
    }
    m.geometry.setAttribute('color',new T.BufferAttribute(col,3));m.material=tint
  })
  batch(g,casts)
  for(const mesh of g.children)if(mesh.material.transparent)mesh.castShadow=false
  return g
}
function grid(o,mat,M,N,point){
  const v=[],u=[],i=[],colors=[]
  for(let j=0;j<=N;j++)for(let k=0;k<=M;k++){
    const a=k/M,b=j/N,[x,y,z,s=a,t=b,c]=point(a,b)
    v.push(x,y,z);u.push(s,t)
    if(c)colors.push(c.r,c.g,c.b)
    if(j&&k){
      const p=j*(M+1)+k
      i.push(p-M-2,p-M-1,p,p-M-2,p,p-1)
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(v,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(u,2))
  if(colors.length)geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.setIndex(i);geo.computeVertexNormals()
  return obj(o,geo,mat)
}
function curve(g,c,r,points,n=9,s=6){
  return obj(g,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(a=>V(...a))),n,r,s,false),c)
}
function pebble(o,c,x,y,z,rx,ry,rz,n=8){
  const m=obj(o,new T.SphereGeometry(1,n,Math.max(4,n>>1)),c,x,y,z)
  m.scale.set(rx,ry,rz);return m
}
function arch(o,c,x,y,z,r,t){
  return obj(o,new T.TorusGeometry(r,t,8,36,PI),c,x,y,z)
}
function dab(c,x,y,w,h,r,color,alpha=1){
  c.fillStyle=color;c.globalAlpha=alpha;c.beginPath();c.ellipse(x,y,w,h,r,0,tau);c.fill()
}
function mottled(base,colors,seed=231,n=12500){
  const rnd=rng(seed)
  return paint(512,512,(c,w,h)=>{
    c.fillStyle=base;c.fillRect(0,0,w,h)
    for(let j=0;j<n;j++){
      const x=rnd()*w,y=rnd()*h,s=1+rnd()**3*13
      c.fillStyle=colors[j%colors.length];c.globalAlpha=.035+.156*rnd()
      c.beginPath();c.moveTo(x,y);c.lineTo(x+.63*s,y-s);c.lineTo(x+1.17*s,y-.67*s);c.lineTo(x+.82*s,y+.21*s);c.fill()
    }
  })
}
function ground(g,pen=false){
  const r=rng(pen?447:502),w=24,h=pen?26:54
  const map=paint(1024,pen?1024:2048,(c,W,H)=>{
    const wash=c.createLinearGradient(0,0,W,0)
    const palette=pen?['#786342','#c8a276','#e1bd89','#e4c591','#caaa79','#76684c']:['#263e2c','#445530','#9c9a70','#96916b','#40512d','#223d2d']
    palette.forEach((color,i)=>wash.addColorStop(i/5,color))
    c.fillStyle=wash;c.fillRect(0,0,W,H)
    if(!pen){
      for(let j=0;j<84;j++){
        const y=j*24.5,offset=413+r()*20
        for(let x=offset;x<600;){
          const size=29+r()*39,dy=r()*4
          c.globalAlpha=.6
          c.fillStyle=['#a7a48d','#a8aa96','#cec5ac','#b0ac90','#b0aca1'][Math.floor(r()*5)]
          c.beginPath();c.moveTo(x+1,y+2+dy);c.lineTo(x+size-4,y+1);c.lineTo(x+size-2,y+22+dy)
          c.lineTo(x+6,y+24);c.lineTo(x,y+17);c.fill()
          x+=size
        }
      }
    }
    for(let i=0;i<51000;i++){
      const x=W*r(),y=H*r(),s=.4+r()**3*9
      dab(c,x,y,s,.24*s+r(),r()*.8-.4,i%2?'#332a2b':'#fff4d4',r()*.17)
    }
    if(!pen){
      for(let i=0;i<151;i++){
        const x=335+r()*375,y=H*r()
        for(let j=0;j<66;j++){
          const v=r()*tau,L=r()*46
          dab(c,x+Math.cos(v)*L,y+Math.sin(v)*L,8+r()*12,3+r()*6,r()*2,'#102b33',.063)
        }
      }
      const meadow=c.createLinearGradient(0,0,0,H*.32)
      meadow.addColorStop(0,'#81b340');meadow.addColorStop(.52,'#aac65a');meadow.addColorStop(.95,'#c5c77400')
      c.globalAlpha=.82;c.fillStyle=meadow;c.fillRect(0,0,W,H*.32)
      for(let j=0;j<11000;j++){
        const x=r()*w*43,y=r()*H*.284
        if(Math.abs(x-W*.5)<72&&y>367)continue
        dab(c,x,y,1+r()*5,.7+r()*2,r()*tau,j%2?'#dcdf80':'#718b32',r()*.63)
      }
      const z=c.createLinearGradient(0,0,0,H)
      for(const [p,a] of [[0,0],[.311,0],[.345,.49],[.409,.93],[.516,.93],[.584,.52],[.613,0],[1,0]])
        z.addColorStop(p,'rgba(27,19,32,'+a+')')
      c.fillStyle=z;c.globalAlpha=1;c.fillRect(0,0,W,H)
    }
  })
  plane(g,map,0,0,0,w,h).rotation.x=-PI*.5
}
function foliage(seed,wind){
  const r=rng(seed)
  const branches=['#0e302b','#1d4338','#2e5942','#407452','#486f42','#719756','#95b363','#bed07b']
  // Separate leaf sprays on overlapping planes keep the edges of the canopy
  // legible even when the player is very close to a tree.
  return [0,1,2].map(k=>{
    const map=paint(512,384,(c,w,h)=>{
      for(let i=0;i<89;i++){
        const a=r()*tau,b=r()**.52,u=Math.cos(a)*b,v=Math.sin(a)*b
        const x=255+193*u,y=196+136*v
        const base=clamp(Math.round(1.6+k*.84-v*1.8-u*.52+r()-.8),0,5)
        dab(c,x,y,26+r()*27,19+r()*17,r()-.52,branches[base],.9)
        for(let l=0;l<51;l++){
          const t=r()*tau,rad=9+38*r()
          const dx=Math.cos(t)*rad,dy=Math.sin(t)*rad*.77
          const d=branches[clamp(base+Math.round(1-dy*.066+r()-.5),0,7)]
          const size=2+r()*6
          dab(c,x+dx,y+dy,size,size*.48,t,d,.5+r()*.5)
          if(l%4===0)dab(c,x+dx-.5,y+dy-1,size*.64,.8,t,'#d9ed9c',.33)
        }
      }
    })
    return rustle(new T.MeshLambertMaterial({map,side:T.DoubleSide,alphaTest:.39,emissiveMap:map,emissive:0xffffff,emissiveIntensity:.27}),wind)
  })
}
function groves(g,pen=false,wind){
  const r=rng(pen?380:29),leaves=foliage(511,wind)
  const bark=paint(256,512,(c,w,h)=>{
    c.fillStyle='#574e41';c.fillRect(0,0,w,h)
    for(let i=0;i<4100;i++){
      c.globalAlpha=.06+r()*.31;c.fillStyle=['#1c2526','#aaa480','#719050','#4a3939','#123330'][i%5]
      const x=r()*w,y=r()*h,l=r()**3*47+2
      c.beginPath();c.moveTo(x,y);c.lineTo(x+6,y-l);c.lineTo(x+2+r()*7,y-l*.45);c.lineTo(x+4,y+l*.4);c.fill()
    }
  })
  function spray(x,y,z,radius,light){
    for(let i=0;i<2;i++){
      const m=plane(g,leaves[clamp(light+(i===0?0:-1),0,2)],x,y,z,radius*2,radius*(1.15+.48*r()))
      m.rotation.y=PI*.5*i+.47+r()*.78;m.rotation.x=.24-r()*.55;m.rotation.z=(r()-.49)*.51
    }
  }
  function tree(x,z,size,reach){
    const b=group(g,x,0,z),h=(5.39+2.64*r())*size,q=.33*size
    const a=r()*tau,ox=Math.cos(a),oz=Math.sin(a),mx=reach||ox*size,mz=oz*size
    grid(b,bark,9,7,(u,v)=>{
      const radius=q*(.52+.5*(1-v)+.76*Math.exp(-v*47))*(1+.123*Math.cos(tau*u*3))
      return [radius*Math.sin(tau*u)+mx*v**1.3+.31*Math.sin(v*7),v*h,radius*Math.cos(tau*u)+mz*v+.26*Math.cos(v*5)]
    })
    for(let i=0;i<5;i++){
      const t=i*2.4+.16*r(),dx=Math.cos(t),dz=Math.sin(t)
      line(b,bark,[dx*.88*size,-.02,dz*.83*size+.23],[.21,.56,.18],.066,.147,7)
      const x=mx*.41+.19,y=h*(.41+i*.083),z=mz*.45-.18
      const X=x+dx*(1.1+r()*1.6),Y=y+.78+r()*.91,Z=z+dz*2
      line(b,bark,[x,y,z],[X,Y,Z],.144,.057,7)
      spray(X+b.position.x,Y,Z+b.position.z,1.41+size*r(),i%2+1)
    }
    spray(x+mx,h,z+mz,3*size,2)
    for(let i=0;i<4;i++)spray(x+ox*r(),.19+r()*.82,z+oz*r(),1+r()*.83,Math.floor(r()*3))
    if(!pen)shadow(g,x,.01,z,3.79,3.76)
  }
  for(let s of sides){
    for(let i=0;i<(pen?7:17);i++){
      const z=pen?-13+i*4.08:-11+i*2.48
      tree(s*((pen?11.68:7.4)+r()*2.84),z,.87+.46*r(),-2*s)
    }
    if(!pen){
      tree(s*3.66,12.8,1.24,-1.8*s)
      tree(s*3.91,6.4,1.3,-1.27*s)
      tree(s*4.8,3.17,1.21,-.65*s)
      for(let i=0;i<12;i++)spray(s*(3.2+r()*.95),r()*.74,2.14+i*1.31,.92+r()*.61,i%3)
      for(let i=0;i<6;i++)spray(s*(1.4+r()*2.27),5.33+r()*1.61,6.7+i*2.25,2.21+r(),i%3)
    }
  }
  if(!pen){
    for(let j=0;j<11;j++)tree((j-5)*1.96,17.27+r()*5.3,.78+r()*.55)
    const backdrop=mottled('#385a39',['#708832','#8baf5e','#29553a','#103e32'])
    box(g,backdrop,0,4.2,24.5,29,9,1)
    for(let j=0;j<42;j++){
      const x=r()*18-9,y=1.37+r()*3.7,z=16.9+3*r()
      spray(x,y,z,1.74+r()*1.36,x<-.3?2:1)
    }
    for(let d of sides){
      for(let j=0;j<6;j++)spray(d*(3.56+r()*.85),1.75+r()*.93,9.3+r()*7.5,.9+r()*.67,j%3)
      for(let j=0;j<8;j++)spray(d*(3.29+r()*3.3),.87+r()*.9,-19-r()*6,1.97+r(),2)
      tree(d*2.48,16.34,1.133,1.3*d)
    }
  }
  const v=[],u=[],colors=[],idx=[]
  function blade(x,y,z,h,a,w,bend,c){
    const dx=Math.sin(a),dz=Math.cos(a),b=v.length/3,base=new T.Color(c)
    for(let j=0;j<4;j++){
      const t=j/3,f=t*t*bend,size=w*[.49,1,.71,.016][j]
      for(let s of sides){
        v.push(x+dx*f+dz*size*s,y+h*t,z+dz*f-dx*size*s)
        u.push(0,0)
        const factor=.5+.61*t+(s>0?.16:0)
        colors.push(base.r*factor,base.g*factor,base.b*factor)
      }
      if(j){const k=b+2*j;idx.push(k-2,k-1,k,k,k-1,k+1)}
    }
  }
  if(!pen)for(let k=0;k<650;k++){
    const s=r()<.5?-1:1,isMeadow=k>320
    const x=s*((isMeadow?1.36:2.12)+r()*(isMeadow?12:2.3))
    const z=isMeadow?-11-r()*16:2+r()*17
    const y=isMeadow?Math.max(.008,3.418*Math.sqrt(Math.max(0,1-((Math.abs(x)-11)/9.21)**2-((z+18)/13.77)**2))-1.25):.006
    const h=.092+r()**2*.46
    const c=(isMeadow?[0x93b328,0x839e2c,0xc4ca55,0xb1cb42]:[0x4b722c,0x758738,0x37633b,0x708d3c])[k%4]
    for(let j=0;j<8;j++)blade(x+r()*.19,y-.032,z+r()*.19,h*(.43+r()*.72),j*2.4,h*.066,.11+2*h*r()*.4,c)
    if(k%7===0)for(let j=0;j<4;j++)pebble(g,j%2?0xffde66:0xf5edbe,x+r()*.144,y+h*.83+r()*.041,z+r()*.1,.023,.021,.03,5)
  }
  if(v.length){
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(v,3))
    geo.setAttribute('uv',new T.Float32BufferAttribute(u,2))
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    geo.setIndex(idx);geo.computeVertexNormals()
    obj(g,geo,new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true}))
  }
}
function guardian(g){
  const r=rng(2280),center=group(g,.37,0,6.55)
  const profile=v=>(.366+.043*Math.sin(v*7)-.025*Math.cos(v*12))*Math.sqrt(1-Math.pow(clamp((v-.45)/.55),2.36))
  const moss=paint(1024,1024,(c,w,h)=>{
    c.fillStyle='#a7b477';c.fillRect(0,0,w,h)
    for(let j=0;j<3;j++)for(let i=0;i<1000*6**j;i++){
      const x=w*r(),y=h*r(),size=(1+r()**2*17)*[1.35,.64,.32][j]
      const a=r()*tau
      c.globalAlpha=.15+r()*.57;c.fillStyle=['#dbd2b2','#495321','#70834a','#b3bf6a','#d9e9cb','#535953','#8b6b55'][i%7]
      c.beginPath();c.moveTo(x,y+size);c.lineTo(x+size*Math.cos(a),y+size*Math.sin(a));c.lineTo(x+size*.56,y-size*.82);c.lineTo(x+size*.82,y+size*.36);c.fill()
    }
    // Pitted ink and lichen follow the UVs of the carved lids and lips on
    // both faces of the stone. Marks stay in place as the camera orbits it.
    for(const face of [0,.5,1]){
      const coord=(x,y)=>[(face+Math.asin(clamp(x/profile(y/1.132),-.998,.998))/tau)*w,(1-y/1.132)*h]
      function brush(color,width,alpha,x0,x1,yOfX){
        c.lineCap='round';c.lineJoin='round'
        const count=62
        for(let i=0;i<count;i++){
          const x=mix(x0,x1,i/count),y=yOfX(x)
          const [a,b]=coord(x,y)
          c.strokeStyle=color;c.lineWidth=width*(.52+r()*.67)*(.43+.63*Math.sin(i*PI/count))
          c.globalAlpha=alpha*(.56+r()*.63)
          c.beginPath();c.moveTo(a-.4,b+2*r()-1)
          const q=mix(x0,x1,(i+1)/count)
          c.lineTo(...coord(q,yOfX(q)+r()*.004-.002));c.stroke()
          dab(c,a+6*r()-3,b+(r()-.5)*width*1.6,width*r()*.46,1+r()*2,r()*tau,color,r()*alpha*.7)
        }
      }
      brush('#393513',18,.63,-.175,.175,x=>1.026-1.82*x*x)
      for(const d of sides){
        const brow=x=>.863-5.38*(x-.128*d)**2
        brush('#59521c',24,.83,d*.05,d*.21,brow)
        brush('#262212',8,.87,d*.051,d*.21,brow)
        brush('#ebdfb4',13,.82,d*.081,d*.173,x=>brow(x)-.026)
        brush('#231907',9,.91,d*.057,d*.19,x=>.809-1.42*(x-.13*d)**2)
        brush('#e5e0c4',12,.72,d*.054,d*.21,x=>.792-.068*d*x)
        brush('#50411d',8,.86,0,d*.077,x=>.747+.16*x*d)
        brush('#45351d',13,.72,d*.042,d*.227,x=>.397+.741*x*x)
        brush('#7b4829',14,.89,d*.056,d*.124,x=>.402+.657*x*x)
      }
      brush('#efe6be',12,.87,-.054,.054,x=>.781-1.13*x*x)
      const mouth=x=>.644+.77*x*x+6*x**4
      brush('#271a0c',26,.91,-.205,.205,mouth)
      brush('#1a140c',10,.92,-.2,.2,x=>mouth(x)+.008)
      brush('#f0e2c4',12,.77,-.169,.169,x=>mouth(x)-.033)
      brush('#71422f',8,.9,-.085,.092,x=>mouth(x)-.015)
    }
  })
  const m=new T.MeshBasicMaterial({map:moss,vertexColors:true})
  const gauss=(x,y,w,h)=>Math.exp(-((x*x)/(w*w)+(y*y)/(h*h)))
  // Sculpt both sides of the stone continuously. Brow ridges, eyelids,
  // smile and folded hands cut into the same tessellated surface.
  grid(center,m,160,127,(u,v)=>{
    let a=u*tau,sa=Math.sin(a),ca=Math.cos(a)
    const h=v*1.132,belly=profile(v)
    const x=sa*belly,side=Math.abs(x),edge=clamp((Math.abs(ca)-.29)*2.28)
    let d=0,b=.91
    const form=(cx,cy,w,h,depth,tone)=>{
      const mark=gauss(side-cx,cy,w,h)
      d+=mark*depth;b+=tone*mark*edge
    }
    form(.01,h-.764,.258,.236,.077,.46)
    form(.019,h-(1.069-1.81*x*x),.236,.04,.045,.53)
    form(.017,h-(1.026-1.82*x*x),.25,.036,-.028,-.89)
    form(.128,h-(.86-5.25*(side-.128)**2),.091,.021,-.026,-1.12)
    form(.132,h-.83,.071,.034,.033,.83)
    form(.13,h-(.811-1.42*(side-.13)**2),.064,.01,-.029,-1.48)
    form(0,h-.799,.041,.059,.034,.33)
    form(0,h-.776,.066,.027,.043,.38)
    form(0,h-.75,.067,.012,-.016,-1.36)
    form(.136,h-.706,.131,.071,.025,.31)
    const lips=.645+.77*x*x+6*x**4
    form(.034,h-lips,.165,.017,-.04,-2.43)
    form(.152,h-lips,.05,.017,-.032,-1.86)
    form(.04,h-lips+.039,.174,.023,.032,.47)
    form(.055,h-lips-.031,.137,.025,.032,.39)
    form(0,h-.555,.244,.029,-.019,-.31)
    form(.142,h-(.45+.622*x*x),.157,.085,.069,.07)
    form(.023,h-.467,.019,.061,-.034,-.61)
    form(.14,h-(.387+.472*x*x),.196,.019,-.017,-.7)
    const weather=.0045*Math.sin(27*x+37*h)+.0029*Math.cos(x*51-21*h)+r()*.0027
    const light=clamp((b+weather*17)*(.53+.42*v-Math.sign(ca)*x+.17*Math.sin(5*v)+.112*r()),.091,2.26)
    const col=new T.Color(light,light*.97,light*(.65+light*.31))
    return [x*(1+weather*2),h,ca*(.86*belly+weather)+Math.sign(ca)*d*edge,u,v,col]
  })
  for(let k=0;k<39;k++){
    const a=r()*tau,rad=.325+r()*.265
    pebble(center,[0x67772c,0x7d8835,0x9c763e,0x47642d][k%4],Math.sin(a)*rad,.009,Math.cos(a)*rad,.068,.012,.052,6)
  }
  shadow(g,.37,0,6.55,1.82,1.67)
}
function car(g){
  const base=group(g,0,0,12);base.rotation.y=PI
  base.scale.set(1.301,1.263,1)
  const panel=0x7689a4,low=0x45536b,steel=0x9ba9bb,silver=0xcacdd5,rubber=0x242635
  const glass=new T.MeshLambertMaterial({color:0x5d8b9d,transparent:true,opacity:.226,depthWrite:false,side:T.DoubleSide})
  const shine=new T.MeshLambertMaterial({color:0xcee6ff,transparent:true,opacity:.39,side:T.DoubleSide,depthWrite:false})
  // Horizontal superellipse cross sections preserve the broad bumper and
  // rounded corners, with trapezoid windows above the bonnet.
  function shell(c,rows,power=.22){
    const signed=t=>Math.sign(t)*Math.pow(Math.abs(t),power)
    grid(base,c,48,rows.length-1,(u,v)=>{
      const [y,w,back,front,rise=0]=rows[Math.round(v*(rows.length-1))]
      return [w*signed(Math.sin(tau*u)),y+rise*Math.sin(tau*u)**2,(front+back)*.5+(front-back)*.5*signed(Math.cos(tau*u))]
    })
  }
  shell(low,[[.173,0,-.12,-.1],[.193,.782,-2.064,2.07],[.269,.912,-2.18,2.184],[.487,.969,-2.26,2.25],[.553,.968,-2.26,2.256]])
  shell(panel,[[.54,.964,-2.26,2.25],[.595,.977,-2.23,2.223],[.641,.924,-2.19,2.15],[.79,.902,-2.17,2.071],[.857,.862,-2.01,1.962],[.91,.858,-1.875,1.183],[.954,.819,-1.79,1.047],[.957,.001,-.24,-.24]])
  shell(glass,[[.913,.873,-1.72,1.186],[1.147,.814,-1.555,.821],[1.421,.715,-1.362,.286]])
  shell(panel,[[1.402,.733,-1.391,.331],[1.456,.699,-1.338,.228],[1.494,.58,-1.272,.143],[1.51,.01,-.53,-.525]],.34)
  for(let s of sides){
    for(let z of [-1.422,1.446]){
      const hub=group(base,s*.885,.343,z)
      hub.rotation.z=-s*PI/2
      cyl(hub,rubber,0,0,0,.341,.19,.341,24)
      cyl(hub,steel,0,.101,0,.251,.016,.249,20)
      cyl(hub,low,0,.117,0,.2,.02,.2,20)
      cyl(hub,silver,0,.136,0,.094,.018,.094,16)
      for(let k=0;k<12;k++){
        const a=k*tau/12
        box(hub,steel,Math.sin(a)*.155,.132,Math.cos(a)*.155,.031,.016,.146).rotation.y=a
      }
      for(let k=0;k<20;k++){
        const a=k*tau/20
        box(hub,0x303342,Math.sin(a)*.341,0,Math.cos(a)*.341,.036,.18,.006).rotation.y=a
      }
      shadow(base,s*.91,0,z,.66,.69)
    }
    for(let q of [-1,1]){
      const z=q===1?1.149:-1.706,t=q===1?.323:-1.38
      curve(base,panel,.039,[[s*.832,.893,z],[s*.783,1.167,(z+t)/2],[s*.687,1.419,t]],8)
      const door=q===1?.98:-.281
      curve(base,low,.007,[[s*.866,.907,door],[s*.938,.717,door],[s*.959,.534,door],[s*.929,.296,door]])
      box(base,low,s*.933,.809,door-.955,.032,.046,.19)
      box(base,steel,s*.946,.815,door-.951,.011,.016,.16)
    }
    box(base,low,s*.802,1.172,-.309,.048,.523,.139).rotation.z=s*.28
    curve(base,low,.013,[[s*.853,.924,1.095],[s*.862,.923,-.21],[s*.849,.928,-1.629]])
    line(base,ink,[s*.794,.928,1.17],[s*.963,.971,1.204],.023,.032)
    oval(base,panel,s*.965,1.014,1.171,.126,.076,.072)
    oval(base,steel,s*.963,1.022,1.222,.098,.045,.023)
    oval(base,low,s*.417,.968,-.232,.332,.272,.154)
    oval(base,low,s*.417,1.162,-.264,.161,.137,.09)
    box(base,0xb3403d,s*.761,.708,-2.148,.263,.127,.065)
    // Lamp housing, split lens and indicator.
    box(base,rubber,s*.658,.721,2.144,.352,.191,.088).rotation.y=s*.135
    box(base,0xebe9e6,s*.661,.725,2.167,.321,.166,.08).rotation.y=s*.135
    oval(base,silver,s*.63,.721,2.225,.074,.063,.013)
    box(base,steel,s*.712,.714,2.22,.007,.161,.015)
    box(base,0xfff7ce,s*.768,.679,2.197,.09,.024,.016)
    line(base,low,[s*.491,.865,1.874],[s*.653,.94,1.168],.008)
    line(base,low,[s*.708,.965,1.131],[s*.101,.969,1.104],.015)
  }
  box(base,low,0,.714,2.189,1.012,.295,.084)
  box(base,silver,0,.707,2.241,.91,.246,.034)
  box(base,ink,0,.707,2.263,.87,.206,.031)
  for(let j=0;j<5;j++)box(base,steel,0,.619+j*.042,2.284,.81+.012*j,.015,.027)
  box(base,ink,0,.36,2.218,1.55,.113,.04)
  for(let j=0;j<3;j++)box(base,low,0,.32+j*.038,2.251,1.467,.013,.017)
  box(base,silver,0,.366,2.274,.429,.132,.024)
  box(base,silver,0,.595,-2.265,.462,.131,.023)
  box(base,low,0,1.313,.343,.242,.071,.029)
  box(base,ink,0,1.382,.343,.02,.085,.018)
  box(base,0xb48c65,-.364,1.054,-1.134,.427,.321,.371)
  box(base,0xbd5441,.369,1.104,-1.292,.35,.299,.27)
  grid(base,shine,1,1,(a,b)=>[-.706+.216*a+.211*b,.958+.425*b,1.137-.735*b])
  grid(base,shine,1,1,(a,b)=>[.12+.092*a+.226*b,.961+.418*b,1.135-.735*b])
  shadow(base,0,.001,0,3.11,6.54)
}
function masonry(base,hue,wash){
  const r=rng(772)
  return paint(768,512,(c,w,h)=>{
    c.fillStyle=base;c.fillRect(0,0,w,h)
    for(let j=0;j<16;j++)for(let k=-1;k<12;k++){
      const x=64*k+(j%2)*32,y=32*j
      c.globalAlpha=.52+r()*.29;c.fillStyle=hue[Math.floor(r()*hue.length)]
      c.fillRect(x+1,y+1,62,30)
      c.globalAlpha=.37;c.fillStyle=wash;c.fillRect(x+4,y+1,57,2)
    }
    for(let i=0;i<24014;i++)dab(c,w*r(),h*r(),r()**2*5+.53,.35+r(),r()-.5,i%2?wash:'#241725',.12*r())
  })
}
function tunnel(g,root){
  const front=mottled('#b95844',['#e3845f','#6b3f3b','#f49565','#743c58'])
  const stone=masonry('#6f564c',['#a9795e','#bd8866','#ac765c','#c18164'],'#f3c78c')
  const aged=mottled('#d3ad87',['#fff1b9','#774b39','#896950','#e9c5a2'])
  const roof=patina('#48745c','stone',84)
  const walls=masonry('#211f28',['#58404a','#4a3741','#443642','#554042'],'#af7565')
  const dark=0x443038,green=0x386558,sand=0xd3b37e
  const radius=2.38,h=1.989
  const barrel=new T.MeshLambertMaterial({map:walls,side:T.DoubleSide})
  const mid=-4.5
  for(let s of sides){
    box(g,front,s*6.869,3.31,mid,8.969,6.62,10.96)
    box(g,walls,s*2.39,.995,mid,.04,2,11)
    box(g,dark,s*2.259,.21,mid,.222,.42,11)
    box(g,dark,s*2.245,h,mid,.243,.16,11)
    for(let j=0;j<5;j++){
      const z=.8-j*2.65
      box(g,walls,s*2.275,1,z,.18,2,.31)
      box(g,0x806150,s*2.248,1.88,z,.204,.203,.48)
    }
    for(let j=0;j<3;j++){
      const win=group(g,s*2.349,0,-1.784-j*2.718);win.rotation.y=-s*PI/2
      const pane=new T.MeshBasicMaterial({color:j===1?0x765647:0xd49558})
      box(win,dark,0,1.22,0,1.11,1.32,.103)
      plane(win,pane,0,1.212,.061,.93,1.15)
      for(let k=-2;k<=2;k++)box(win,dark,k*.177,1.21,.082,.034,1.19,.042)
      for(let k=-1;k<=1;k++)box(win,dark,0,1.21+.314*k,.083,.97,.044,.036)
      if(j!==1)halo(root,s*1.95,1.18,-1.784-j*2.718,1.6,'#ff9d55',.154)
    }
  }
  grid(g,barrel,40,8,(a,b)=>[Math.cos(PI*a)*radius,h+Math.sin(PI*a)*radius,1-11*b,2*a,b])
  for(let j=0;j<5;j++)arch(g,dark,0,h,.8-j*2.65,radius-.105,.13)
  for(let s of sides){
    const face=group(g,0,0,mid+s*5.5)
    if(s<0)face.rotation.y=PI
    grid(face,front,48,1,(a,b)=>{
      const x=radius*(2*a-1)
      return [x,mix(h+Math.sqrt(Math.max(0,radius*radius-x*x)),6.618,b),0]
    })
    for(let d of sides){
      box(face,aged,d*2.642,h/2,.027,.516,h,.172)
      box(face,aged,d*2.639,h,.055,.756,.23,.322)
      box(face,stone,d*7.097,.63,.02,8.374,1.26,.1)
      box(face,aged,d*7.1,1.302,.09,8.396,.106,.153)
      for(let k=0;k<4;k++){
        const x=d*(4.273+k*1.89)
        box(face,aged,x,2.74,.064,1.16,1.925,.136)
        arch(face,aged,x,3.69,.074,.484,.104)
        box(face,ink,x,2.757,.155,.934,1.747,.108)
        obj(face,new T.CircleGeometry(.467,18),dark,x,3.613,.156)
        for(let q of [-1,0,1])box(face,0x774734,x+.231*q,2.931,.224,.036,2.045,.075)
        for(let q of [-1,0,1])box(face,0x906042,x,2.812+.478*q,.224,.944,.045,.077)
        box(face,aged,x,1.823,.192,1.33,.138,.287)
      }
    }
    for(let j=0;j<25;j++){
      const a=(j+.5)*PI/25
      box(face,j===12?0xe5c89a:aged,Math.cos(a)*2.644,h+Math.sin(a)*2.644,.063,j===12?.761:.537,.334,j===12?.304:.175).rotation.z=a
    }
    arch(face,sand,0,h,.128,2.36,.055)
    arch(face,0xa57559,0,h,.111,2.935,.064)
    // Chipped exposed brickwork along the limewashed walls.
    for(let i=0;i<106;i++){
      const x=Math.sin(2.412*i)*10.55,y=4.52+(i*13%37)*.041
      box(face,i%3?0xc27656:0x934536,x,y,.011,.084+.013*(i%12),.082,.009)
    }
    box(face,aged,0,5.48,.08,22.793,.152,.32)
    box(face,dark,0,6.494,.12,23.2,.42,.437)
    for(let j=-42;j<=42;j++)box(face,0x7e503a,j*.266,6.213,.227,.089,.191,.403)
    box(face,roof,0,7.296,-2.53,23.84,.209,6.773).rotation.x=.304
    for(let j=-39;j<=39;j++)line(face,green,[j*.3,6.391,.721],[j*.3,8.42,-5.75],.059)
    box(face,green,0,6.293,.702,23.93,.21,.16)
    box(face,front,0,7.854,-1.398,4.29,4.623,3.1)
    box(face,aged,0,6.165,.211,4.62,.236,.38)
    box(face,aged,0,9.87,-1.366,4.769,.296,3.69)
    obj(face,new T.ConeGeometry(3.714,1.682,4),roof,0,10.809,-1.366).rotation.y=PI*.25
    line(face,green,[0,11.48,-1.366],[0,12.52,-1.366],.054)
    pebble(face,brass,0,11.76,-1.366,.127,.127,.127)
    const clock=group(face,0,7.961,.232)
    for(let [r,z,c] of [[1.358,0,dark],[1.265,.053,sand],[1.155,.104,0xf1dbac]]){
      cyl(clock,c,0,0,z,r,.099,r,36).rotation.x=PI*.5
    }
    for(let j=0;j<12;j++){
      const a=j*PI/6
      box(clock,ink,1.027*Math.sin(a),1.027*Math.cos(a),.165,.05,.143,.028).rotation.z=-a
    }
    line(clock,ink,[0,0,.19],[-.612,.612,.19],.052,.022)
    line(clock,ink,[0,0,.19],[.435,.288,.19],.062,.021)
    pebble(clock,brass,0,0,.217,.098,.098,.043)
  }
  const key=new T.PointLight(0xffab58,1.8,7,1.88)
  key.position.set(.9,2.585,-4.76);root.add(key)
}
// The two distant banks are painted independently. Their parallax against
// the tiled roofs and near grasses gives the exit a long view into the valley.
function valley(g){
 const r=rng(7370)
 const backdrop=paint(2048,512,(c,w,h)=>{
  function ridge(y,s,base,ground){
   const gr=c.createLinearGradient(0,y-s,0,y+s)
   gr.addColorStop(0,base);gr.addColorStop(1,ground)
   c.fillStyle=gr;c.globalAlpha=1;c.beginPath();c.moveTo(0,h)
   for(let x=0;x<w+1;x+=2){
    const z=y+s*(.46*Math.sin(.013*x)+.36*Math.sin(.021*x+y)+.172*Math.sin(.074*x)+.039*Math.sin(.177*x)+.028*r())
    c.lineTo(x,z)
   }
   c.lineTo(w,h);c.closePath();c.fill()
  }
  ridge(296,85,'#84afc9','#c4e5d8')
  ridge(345,53,'#618eab','#b3dacf')
  ridge(397,69,'#4b8795','#95bbae')
  for(let i=0;i<2300;i++){
   const x=w*r(),y=346+83*r()+13*Math.sin(.017*x)
   dab(c,x,y,1+r()**4*66,.24+r()*1.34,.019,'#d5eee5',.08)
  }
  ridge(438,29,'#3d7780','#71ac95')
 })
 const panel=map=>new T.MeshLambertMaterial({map,alphaTest:.38})
 plane(g,panel(backdrop),0,11,-94,132,33)
 const trees=paint(1536,320,(c,w,h)=>{
  for(let layer=0;layer<3;layer++){
   const base=layer===0?'#62937d':layer===1?'#407762':'#306252'
   for(let x=0;x<w;x+=3){
    const y=175+layer*42-84*Math.abs((x/w-.5)*2)+19*Math.sin(x*.014+layer*5)+8*Math.sin(x*.056)+r()*9
    const a=3+r()**3*18
    c.globalAlpha=1;c.fillStyle=base;c.fillRect(x-3,y,8,h-y)
    dab(c,x,y+2,a,a*(.87+.68*r()),0,base)
    for(let j=0;j<9;j++){
     const u=x+(r()-.5)*1.88*a,v=y-a*r()
     dab(c,u,v,1+.37*a*r(),.6+r()*a*.33,-r()*.52,r()<.46?'#acbe6e':'#184457',r()*.57)
    }
   }
  }
 })
 plane(g,panel(trees),0,4.68,-58,91,19)
 for(let j=0;j<23;j++){
  const x=(j-11)*1.96,z=-42+r()*4+Math.sin(j)*1.8
  const house=group(g,x,-.47,z),w=1.56+r()*1.18,h=1.26+r()*1.39
  house.rotation.y=(r()-.54)*.74
  house.scale.set(1,.88+.4*r(),1)
  box(house,j%3?0xd5b47a:0xe7c797,0,h*.5,0,w,h,1.94)
  for(const s of sides){
   box(house,j%3?0x42625c:0x526278,0,h+.23,.57*s,w+.48,.13,1.43).rotation.x=s*.467
   box(house,0x50443b,0,h-.157,s*1.181,w+.48,.093,.094)
  }
  box(house,0x495355,0,h+.589,0,w+.438,.107,.154)
  box(house,0x664934,0,h-.49,1,.84*w,.57,.071)
  box(house,0x604f45,0,h-1.03,1.044,.89*w,.154,.148)
  for(let s of sides)box(house,0x755438,s*.471*w,h*.5,1,.079,h,.063)
  for(let i=-1;i<=1;i++)box(house,j%2?0xf1c078:0xb2b8a2,i*w*.26,h-.49,1.046,w*.229,.39,.04)
  if(j%4===2)box(house,0x745040,-.48,h+.517,-.51,.25,.94,.28)
 }
 for(let i=0;i<98;i++){
  const x=r()*42-21,z=-36.5+r()*8.13
  const height=.36+r()*.7+Math.min(1,Math.abs(x)*.29)*r()**2*2.3
  pebble(g,[0x6c9333,0x7aa74a,0x3b7b53,0x4e8b41][i%4],x,-.022,z,.61+.8*r(),height,.88,8)
 }
 const rill=mottled('#a3b948',['#e2d95f','#7da846','#a4c049'],438,3400)
 plane(g,rill,0,-.035,-36,45,23).rotation.x=-PI/2
}

function wildflowers(g,wind){
 const r=rng(936)
 function page(colors,blades){
  const map=paint(512,256,(c,w,h)=>{
   c.lineCap='round'
   for(let j=0;j<350;j++){
    const x=40+(w-80)*r(),bend=r()*98-42,y=h-(30+r()**2*152)*Math.sin(PI*x/w)
    c.fillStyle=blades[j%blades.length];c.globalAlpha=.84
    c.beginPath();c.moveTo(x-5,h);c.quadraticCurveTo(x+3,h-58,x+bend,y)
    c.quadraticCurveTo(x+11,h-42,x+4,h);c.fill()
   }
   for(let i=0;i<40;i++){
    const x=41+(w-82)*r(),y=(86+105*r())-50*Math.sin(PI*x/w)
    const a=(r()-.44)*74,size=2.8+6*r()
    c.strokeStyle=blades[i%blades.length];c.lineWidth=2.78
    c.beginPath();c.moveTo(x+a,h);c.quadraticCurveTo(x+a*.89,y+63,x,y);c.stroke()
    for(let j=0;j<5;j++){
     const t=j*tau/5
     dab(c,x+Math.sin(t)*size,y+Math.cos(t)*size*.79,size,size*.68,-t+1.41,colors[i%colors.length])
    }
    dab(c,x,y,size*.78,size*.63,0,i%2?'#fbba32':'#f28e2a')
   }
  })
  return rustle(new T.MeshLambertMaterial({map,alphaTest:.43,side:T.DoubleSide}),wind)
 }
 const daisies=page(['#f9f4d5','#ffde4d','#fff4ce'],['#6b8b2e','#b5c74b','#9fba35','#4f8539'])
 const woods=page(['#ffc284','#fff5da','#fa9571','#fee593'],['#38613f','#669436','#497431','#1b5235'])
 for(const s of sides){
  for(let j=0;j<59;j++){
   const meadow=j<40,z=meadow?-11-r()*15:1.95+r()*14
   const x=meadow?1.29+r()**2*5.38:2.53+r()*.53
   // Follow the curved verge under each spray. A single flat quad can
   // otherwise float by its lower corner on the steeper hillsides.
   const h=.28+r()*.346,a=(r()-.5)*1.98,lean=(r()-.5)*.27
   grid(g,meadow?daisies:woods,7,1,(u,v)=>{
    const d=(u-.5)*h*1.86
    const X=x+s*d*Math.cos(a),Z=z+d*Math.sin(a)+.13*Math.sin(PI*u)
    const y=meadow?Math.max(0,3.386*Math.sqrt(Math.max(0,1-((X-11)/9.21)**2-((Z+18)/13.77)**2))-1.28):0
    return [s*X,y+h*(v-.14),Z+v*lean]
   })
  }
 }
}

function rustle(material,wind){
 if(!wind)return material
 material.onBeforeCompile=shader=>{
  shader.uniforms.breeze=wind
  shader.vertexShader='uniform float breeze;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   float flutter=sin(1.4*breeze+position.z*2.34)+.42*sin(3.06*breeze+position.x*4.39);
   transformed.x+=.031*uv.y*flutter;
   transformed.z+=.012*uv.y*flutter;
  `)
 }
 return material
}
function hangingIvy(g){
 const r=rng(505)
 const ivy=paint(768,384,(c,w,h)=>{
  for(let i=0;i<76;i++){
   const base=22+r()*(w-44),length=68+r()**2*(h-114),angle=r()*tau
   const x=y=>base+14*Math.cos(y*.019+angle)+6*Math.sin(y*.06)
   c.globalAlpha=.92;c.strokeStyle='#3d5128';c.lineWidth=2.34
   c.beginPath();c.moveTo(base,0)
   for(let j=0;j<length;j+=6)c.lineTo(x(j),j)
   c.stroke()
   for(let j=0;j<length;j+=7+r()*8){
    const d=r()<.5?1:-1,a=x(j),t=.48*d+r()*.32,s=4+r()*8
    const colors=['#244830','#396032','#5b772f','#88a547','#a8bc58']
    const k=clamp(Math.floor(2.4*(1-j/length)+r()*2),0,3)
    dab(c,a+d*s,j,s*1.48,s*.85,t,colors[k])
    dab(c,a+d*s-1,j-2,s*1.23,s*.36,t,colors[k+1],.86)
   }
  }
 })
 const material=new T.MeshLambertMaterial({map:ivy,alphaTest:.48})
 for(let s of sides){
  plane(g,material,s*4.46,4.745,1.174,4.437,1.72)
  plane(g,material,s*7.63,5.02,1.174,2.01,1.27)
 }
}
function meadow(g){
  const r=rng(230)
  const turf=mottled('#9bb944',['#f9f476','#3c943c','#bed456','#668f28'],786,64000)
  for(let i=0;i<14;i++){
    const a=i/13*Math.PI
    if(Math.abs(Math.cos(a))>.65)pebble(g,i%3?0x559451:0x7da74d,28*Math.cos(a),-2.1,-17-29*Math.sin(a),7+r()*7,3+r()*5,9,18)
  }
  for(let s of sides){
    pebble(g,turf,s*11,-1.25,-18,9.21,3.418,13.77,32)
    for(let j=0;j<12;j++)pebble(g,0x4d813d,s*(3.34+r()*6),.71,-19-r()*11,1.69,.677+r()*.63,1.93)
  }
  const m=patina('#938275','stone',81)
  for(let j=-6;j<=6;j++)if(Math.abs(j)>1){
    const x=j*.851,y=.277+r()*.338
    box(g,m,x,y*.5,-17.97,.835,y,.66).rotation.z=.1*r()-.05
    box(g,0x8b9b59,x,y,-17.94,.83,.069,.61)
  }
}
export function createPassage(){
  const root=group(),g=group(root)
  root.name='森のトンネル'
  root.userData.blocks=[
    [-.199,.936,5.993,7.113],[-1.357,1.357,9.51,14.52],
    [-9,-2.145,-10.34,1.331],[2.145,9,-10.34,1.331],
    [-9,-2.94,1.33,16],[2.94,9,1.33,16],[-9,-1.34,-19,-17.36],[1.34,9,-19,-17.36]
  ]
  const wind={value:0}
  ground(g);groves(g,false,wind);guardian(g);tunnel(g,root);meadow(g)
  valley(g);wildflowers(g,wind);hangingIvy(g)
  bake(g)
  // Keep the bonnet and roof out of the way when a short orbit passes
  // through the parked car. The car and its shadow return together.
  const parked=new T.LOD(),vehicle=group()
  car(vehicle);bake(vehicle)
  parked.position.set(0,1.05,12)
  vehicle.position.copy(parked.position).negate()
  parked.addLevel(group(),0)
  parked.addLevel(vehicle,2.49,.04)
  root.add(parked)
  return {root,update(t){wind.value=t}}
}

// The final courtyard borrows its cladding, copper coping, eaves, sign
// and spectators from 047/048. Three clear lanes frame the animal groups.
function courtyard(g){
  const r=rng(438)
  const wood=patina('#934c3e','wood',34),red=patina('#cc3544','wood',33),dark=0x432b34,gold=0xefbb57
  const copper=mottled('#5ba97c',['#acc868','#c3e477','#538898','#137260'])
  const wall=mottled('#df6857',['#f9957f','#a53949','#ae543e','#ffc997'])
  const plaster=paint(1024,256,(c,w,h)=>{
    c.fillStyle='#746572';c.fillRect(0,0,w,h)
    for(const s of sides)for(let j=-4;j<21;j++){
      for(const [o,col,d] of [[8,'#494652',24],[0,'#e9e1dc',22],[-7,'#ffefdb',4]]){
        c.strokeStyle=col;c.lineWidth=d
        c.beginPath();c.moveTo(j*83+o,0);c.lineTo(j*83+o+256*s,h);c.stroke()
      }
    }
    for(let j=0;j<8300;j++)dab(c,w*r(),r()*h,1+5*r(),.3+2*r(),r()*tau,j%2?'#996866':'#362d44',.11*r())
  })
  for(const [x,z,a] of [[0,-9.9,0],[9.77,0,-PI/2],[-9.77,0,PI/2],[0,12.5,PI]]){
    const b=group(g,x,0,z);b.rotation.y=a
    box(b,dark,0,1.67,-.17,26,3.4,.35)
    for(let j=-2;j<2;j++)plane(b,plaster,(j+.5)*6.43,1,.019,6.43,1.866)
    for(let j=-53;j<54;j++)box(b,j%2===1?red:0xb62c3b,j*.239,2.66,.036,.227,1.33,.093)
    for(let j=-7;j<=7;j++)box(b,dark,j*1.671,2.642,.083,.076,1.44,.098)
    for(let [h,t] of [[.08,.18],[1.959,.13],[3.313,.25]])box(b,wood,0,h,.068,25.9,t,.171)
    box(b,copper,0,3.6,.004,25.82,.144,1.56).rotation.x=.257
    box(b,0x6eac6b,0,3.389,.741,25.88,.124,.121)
    for(let j=-32;j<=32;j++){
      const x=j*.397
      box(b,0x3e8068,x,3.692,.009,.039,.049,1.544).rotation.x=.257
      box(b,wood,x,3.351,.35,.123,.145,.703).rotation.x=.227
      box(b,gold,x,3.291,.671,.13,.139,.092).rotation.x=.227
    }
  }
  box(g,wall,-1.83,4.9,-14.87,10,9.8,6.73)
  box(g,wall,3.38,3.7,-15.3,6.29,7.4,4.8)
  for(const [x,z,y,w,b] of [[-2.79,-11.4,7.25,6.72,1.98],[3.65,-12.83,5.9,5.62,1.44]]){
    box(g,dark,x,y,z,w,b,.16)
    for(let h of sides)box(g,brass,x,y+h*b*.49,z+.151,w+.31,.16,.216)
    for(let i=-12;i<=12;i++)box(g,i%12===0?wood:0x76564c,x+i*w/24,y,z+.098,.084,b,.11)
    box(g,dark,x,y+.56*b+.27,z+.276,w+1.12,.246,1.105)
    box(g,copper,x,y+.56*b+.52,z+.24,w+1.38,.205,1.65).rotation.x=.248
    for(let i=-11;i<=11;i++){
      box(g,gold,x+i*w/20,y+.56*b+.183,z+.871,.124,.143,.18)
      line(g,0x477970,[x+i*w/20,y+.56*b+.913,z-.532],[x+i*w/20,y+.56*b+.47,z+1.115],.052)
    }
  }
  const sign=paint(768,264,(c,w,h)=>{
    const gr=c.createLinearGradient(106,34,635,281)
    gr.addColorStop(0,'#ab6633');gr.addColorStop(.53,'#cb8b4e');gr.addColorStop(1,'#85442e')
    c.fillStyle=gr;c.fillRect(0,0,w,h)
    for(let j=0;j<2200;j++)dab(c,r()*w,r()*h,3+r()**3*46,r()*3,.01,j%2?'#4c2033':'#ffe2a1',r()*.2)
    c.globalAlpha=1;c.fillStyle='#48252a';c.textAlign='center';c.textBaseline='middle'
    c.font='bold 194px KaiTi, STKaiti, SimSun, serif';c.shadowColor='#f5cc86';c.shadowOffsetY=4
    c.fillText('屋',173,144);c.fillText('油',591,144)
    c.font='bold 43px KaiTi, STKaiti, SimSun, serif';c.fillText('命',388,61)
  })
  box(g,dark,-2.73,5.094,-10.909,5.33,1.807,.34)
  plane(g,sign,-2.73,5.096,-10.717,5.12,1.665)
  for(let i=-7;i<=7;i++){
    if(i>=-4&&i<0)continue
    const x=i*1.13+.18*r(),z=-10.59-.19*r(),y=4.112+r()*.235
    const skin=i%3?0xb7a178:0xd19970
    const uniform=[0xf6dfb5,0xd4ac51,0x86b4b0][Math.abs(i)%3]
    pebble(g,uniform,x,y-.445,z,.445,.452,.297,10)
    pebble(g,skin,x,y,z,.361,.276,.303,12)
    obj(g,new T.ConeGeometry(.252,.416,10),i%2?0x313049:0x4e3849,x,y+.377,z).rotation.z=.38
    pebble(g,ink,x,y-.048,z+.294,.199,.074,.02)
    pebble(g,0xffecce,x,y-.018,z+.318,.17,.026,.01)
    for(let d of sides){
      pebble(g,0xffefd7,x+.176*d,y+.075,z+.24,.068,.061,.037)
      pebble(g,ink,x+.176*d,y+.073,z+.276,.028,.028,.011)
      const rise=r()*.43,hand=[x+d*.53,y+.097+rise,z]
      line(g,uniform,[x+d*.26,y-.325,z],[x+d*.493,y+.333*rise,z],.129,.085)
      line(g,skin,[x+d*.493,y+.333*rise,z],hand,.082,.055)
      pebble(g,skin,...hand,.1,.105,.077)
    }
  }
}
export function pig(g,root,x,z,a,size,k,parent=''){
  const skin=[0xf4b59d,0xe5a58e,0xffc9aa,0xe9a892,0xf1b49f][k%5]
  const ridge=0xcf826f,rose=0xdb806f,blush=0xf39783
  const base=group(g,x,0,z),pivot=group(root,x,0,z)
  for(const p of [base,pivot]){p.rotation.y=a;p.scale.setScalar(size)}
  shadow(base,0,.018,.013,1.78,2.73)
  pebble(base,skin,0,.674,-.113,.525,.48,.827,18)
  pebble(base,skin,0,.672,.365,.481,.451,.409,12)
  if(parent){
    const dad=parent==='dad',top=dad?0xaec8f4:0xf2868c,seam=dad?0x7898be:0xc4535c
    const coat=(u,v)=>{
      const a=u*tau,z=.537-1.027*v+.015*Math.cos(4*a+v*3)
      const c=Math.sqrt(Math.max(.02,1-((z+.113)/.827)**2))
      const n=Math.sqrt(Math.max(.01,1-((z-.365)/.409)**2))
      const fold=.031+.012*Math.sin(a*7+v*3)+.011*Math.cos(a*4)
      return [Math.sin(a)*(Math.max(.525*c,.481*n)+fold),.674+Math.cos(a)*(Math.max(.48*c,.451*n)+fold),z]
    }
    grid(base,top,36,18,coat)
    for(const j of [0,.037,.98])curve(base,seam,j===0?.023:.009,Array.from({length:25},(_,i)=>coat(i/24,j)),36)
    for(const s of sides){
      const sx=.321*s
      line(base,top,[sx,.613,.358],[sx,.316,.369],.226,.182,14)
      cyl(base,seam,sx,.323,.369,.186,.026,.184,12)
      if(dad){
        curve(base,0xdce7fb,.04,[coat(.048*s,0),coat(.128*s,.109),coat(.212*s,.081)])
      }else{
        curve(base,0xffb2a6,.019,[coat(.084*s,.066),coat(.149*s,.18),coat(.181*s,.36)])
      }
    }
    if(dad){
      cyl(base,0x3b3031,-.301,.203,.354,.115,.083,.11,12)
      cyl(base,0xd7b881,-.319,.207,.466,.067,.028,.067,14).rotation.x=PI/2
      cyl(base,0x233646,-.319,.207,.485,.05,.009,.05,14).rotation.x=PI/2
      line(base,0xffe9ce,[-.346,.199,.492],[-.312,.23,.492],.006)
    }
  }
  const head=group(pivot,0,.713,.534)
  if(parent==='mom')for(const d of sides)pebble(head,0xf6bf62,d*.361,.208,.17,.032,.034,.031)
  pebble(head,skin,0,0,.11,.418,.378,.398,18)
  pebble(head,skin,0,-.069,.286,.329,.246,.294,14)
  pebble(head,ridge,0,-.017,.474,.208,.156,.161,12)
  pebble(head,blush,0,-.012,.49,.201,.151,.162,14)
  curve(head,0x8b473e,.009,[[-.131,-.187,.481],[0,-.207,.528],[.131,-.182,.481]])
  for(const d of sides){
    for(const j of sides){
      const v=d*.304,l=j*.48-.108
      pebble(base,skin,v,.425,l,.164,.279,.213,10)
      line(base,skin,[v,.437,l],[v,.071,l-.02],.136,.069,9)
      for(let h of sides)pebble(base,0x79423b,v+h*.039,.056,l+.004,.047,.064,.098,7)
    }
    pebble(head,0x814442,d*.085,-.013,.637,.032,.062,.014).rotation.z=-.23*d
    pebble(head,0xffc0ab,d*.056,.091,.594,.023,.013,.017)
    const ear=group(head,.238*d,.22,.027)
    ear.rotation.z=-d*(.595+.17*Math.sin(k));ear.rotation.x=.146
    grid(ear,tint,12,7,(u,v)=>{
      const s=Math.sin(tau*u),c=Math.cos(tau*u),w=.177*(.56+.46*Math.sin(v*PI))*(1-v**3)
      const col=new T.Color(c>.22&&v<.82?rose:skin)
      return [s*w,v*.351-v**4*.126,c*w*.42+.217*v**3,u,v,col]
    })
    pebble(head,blush,d*.292,-.04,.377,.08,.04,.021).rotation.y=d*.72
    const eye=group(head,.239*d,.073,.422)
    eye.rotation.y=d*.632
    pebble(eye,0xa8574e,0,.003,.004,.061,.053,.021)
    pebble(eye,0xfff0dc,0,.001,.016,.054,.043,.015)
    pebble(eye,0x321d26,-d*.011,.003,.025,.034,.036,.026)
    pebble(eye,0xffefd9,-d*.015,.019,.052,.01,.01,.005,6)
    curve(eye,0x9c5448,.008,[[-.063,.029,.003],[0,.061,.018],[.059,.034,.002]],5,4)
  }
  curve(base,ridge,.021,[[.013,.795,-.892],[.021,.797,-1.001],[.068,.919,-1.054],[-.03,.94,-1.041],[-.064,.845,-1.053],[.072,.803,-1.094],[.109,.748,-1.117]],15,6)
  bake(head)
  return (t)=>{
    const phase=k*1.969
    head.rotation.x=.128+.138*Math.sin(2.51*t+phase)+Math.max(0,Math.sin(1.07*t+phase))**5*.629
    head.rotation.y=.287*Math.sin(1.372*t+phase)+.093*Math.sin(2.23*t+k)
    head.rotation.z=.06*Math.sin(1.64*t-k)
    head.position.y=.707+.029*Math.sin(3.72*t+phase)
  }
}
export function createParentsPigs(){
  const root=group(),g=group(root)
  root.name='両親'
  const dad=pig(g,root,-.62,0,-.07,1.085,2,'dad')
  const mom=pig(g,root,.62,0,.063,.953,0,'mom')
  bake(g)
  return {root,update(t){dad(t);mom(t)}}
}
export function createPen(){
  const root=group(),g=group(root),moves=[],r=rng(470)
  root.name='油屋の中庭'
  root.userData.blocks=[[-7.239,7.239,-5.032,-.195]]
  ground(g,true);groves(g,true);courtyard(g)
  const wood=patina('#91553a','wood',28),end=0xb17e52,iron=0x4b3936
  const hay=paint(1024,512,(c,w,h)=>{
    c.fillStyle='#ac7544';c.fillRect(0,0,w,h)
    for(let j=0;j<32900;j++){
      const a=tau*r(),L=r()**2*48+4,x=w*r(),y=h*r()
      c.strokeStyle=['#724526','#ecc57f','#ffe09e','#9e653e','#6a402c'][j%5]
      c.globalAlpha=r()*.71;c.lineWidth=.4+r()*2.73
      c.beginPath();c.moveTo(x,y);c.lineTo(x+Math.cos(a)*L,y+Math.sin(a)*L*.62);c.stroke()
    }
  })
  for(const x of [-7.05,-2.35,2.35,7.05]){
    for(const z of [-.42,-2.61,-4.8]){
      box(g,wood,x,.697,z,.21,1.394,.241)
      box(g,end,x,1.396,z,.213,.033,.241)
      for(const h of [.172,1.245]){
        box(g,iron,x,h,z,.234,.092,.252)
        pebble(g,brass,x,h,z+.125,.031,.033,.014)
      }
    }
    for(let h of [.255,.714,1.142])box(g,wood,x,h,-2.61,.12,.129,4.387)
  }
  for(const x of [-4.7,0,4.7]){
    plane(g,hay,x,.012,-2.608,4.661,4.418).rotation.x=-PI/2
    for(let h of [.254,.773,1.125])box(g,wood,x,h,-4.8,4.677,.112,.112)
    for(let d of sides){
      box(g,wood,x+d*1.179,.548,-.42,.142,1.096,.151)
      box(g,end,x+d*1.179,1.099,-.42,.139,.031,.149)
      box(g,iron,x+d*1.179,1.032,-.42,.148,.042,.166)
    }
    for(const y of [.224,.441]){
      box(g,wood,x,y,-.334,4.622,.146,.086)
      box(g,end,x,y+.073,-.334,4.627,.018,.094)
      for(const i of [-1,1])pebble(g,iron,x+1.179*i,y,-.281,.031,.031,.014)
    }
    line(g,0xd0a46b,[x-2.36,1.021,-.419],[x+2.36,1.021,-.419],.022)
    for(let j=0;j<3;j++)moves.push(pig(g,root,x+(j-1)*1.475,-1.732-.17*r(),(r()-.45)*.82,.915+.129*r(),moves.length))
    moves.push(pig(g,root,x+(r()-.44),-3.705,x===0?-1.41:1.34,1.002,moves.length))
    for(let j=0;j<106;j++){
      const X=x+r()*4.53-2.265,Z=(j%3?-.524:-4.3)+r()*.539
      box(g,j%3?0xe8c473:0xa47849,X,.022+r()*.018,Z,.128+r()*.21,.013,.017).rotation.y=r()*PI
    }
  }
  bake(g)
  return {root,update(t,n){for(const move of moves)move(t)}}
}

