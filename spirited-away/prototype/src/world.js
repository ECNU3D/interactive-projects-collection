import * as T from '../lib/three.module.js'
import {V,PI,rng,mix,group,box,oval,cyl,line,plane,paint,batch,halo,patina,shadow,mat,obj} from './art.js'
const random=rng(343)
const cut=(x,a,b)=>Math.max(a,Math.min(b,x))
export const deck=z=>z<0&&z>-22?1.02*Math.sin(-z*PI/22):0
export function bank(z){return -1.14*cut(Math.min((z-44)/3,(59-z)/3),0,1)}
function plaster(){
 return paint(256,256,c=>{
  c.fillStyle='#746875';c.fillRect(0,0,256,256)
  for(let k=-256;k<513;k+=64){
    for(let s of [-1,1]){
     c.beginPath();c.moveTo(k,0);c.lineTo(k+s*256,256)
     for(const [sc,w] of [['#453744',22],['#aea4af',17],['#f7ecfa',14]]){
      c.strokeStyle=sc;c.lineWidth=w;c.stroke()
     }
    }
  }
 })
}

// Long, thin grain follows the timber, with dry-brush streaks and dark knots.
function brushedBoard(base,seed,painted=false){
 const r=rng(seed)
 const map=paint(2048,128,(c,w,h)=>{
  c.fillStyle=base;c.fillRect(0,0,w,h)
  const g=c.createLinearGradient(0,0,0,h)
  for(const [f,col] of [[0,'#ffd5b88a'],[.14,'#ffb49c2f'],[.53,'#ffe8ad13'],[1,'#52202d36']])g.addColorStop(f,col)
  c.fillStyle=g;c.fillRect(0,0,w,h)
  for(let n=0;n<4900;n++){
   const x=r()*w,y=r()*h,a=1+r()**3*179,b=r()*3.7
   c.fillStyle=r()<.44?'#ffd8a712':'#57172b14'
   c.beginPath();c.moveTo(x,y)
   c.lineTo(x+a*.681,y+b);c.lineTo(x+a,y+.7*b);c.lineTo(x+.671*a,y+.243*b);c.fill()
  }
  for(let j=0;j<47;j++){
   const x=r()*w,y=8+r()*(h-16),a=11+r()**2*191
   c.strokeStyle=j%4?(painted?'#64203289':'#67392da0'):'#ffc99088'
   c.lineWidth=.43+r()*(painted?2.1:1.19)
   c.beginPath();c.moveTo(x,y)
   c.bezierCurveTo(x+a*.29,y+r()*9-5,x+a*.58,y+r()*8-5,x+a,y+1)
   c.stroke()
  }
  for(let j=0;j<3;j++){
   const x=r()*w,y=17+r()*(h-34)
   c.fillStyle=painted?'#44152890':'#6a352889'
   c.beginPath();c.ellipse(x,y,4+r()*13,1+r()*3,0,0,PI*2);c.fill()
   for(let k=0;k<7;k++){
    c.strokeStyle=painted?'#6416278c':'#63372e72'
    c.lineWidth=r()*1.65+.41
    c.beginPath();c.moveTo(x-14-r()*58,y+.29*k)
    c.bezierCurveTo(x-4,y-13+4*k,x+12,y-18+k*5,x+34+r()*84,y+r()*7)
    c.stroke()
   }
  }
  if(!painted){
   c.fillStyle='#371c23b2';c.fillRect(0,0,w,2.8);c.fillRect(0,h-1.5,w,1.5)
   c.fillStyle='#ffe1b6c4';c.fillRect(0,3,w,1.93)
  }
 })
 map.wrapS=T.RepeatWrapping
 return map
}

// One bevelled strip runs the full arc of each handrail, with no coplanar joins.
function railArc(g,paint,x,y,w,h,steps){
 const pos=[],uv=[],rgb=[],indices=[]
 const rim=[[-.50,-.49],[-.50,.419],[-.431,.50],[.431,.50],[.50,.419],[.50,-.49],[-.50,-.49]]
 for(let side=0;side<rim.length-1;side++){
  const offset=pos.length/3
  for(let j=0;j<=steps;j++){
   const z=-j*22/steps
   for(let k=0;k<2;k++){
    const [a,b]=rim[side+k]
    const shade=[.91,1.56,1.17,1.56,.91,.61][side]*(.964+b*.24)
    pos.push(x+w*a,deck(z)+y+h*b,z)
    uv.push(j/steps*3+y*2,(side===2||side===5?a:b)+.5)
    rgb.push(shade,shade,shade)
   }
   const q=offset+j*2
   if(j<steps)indices.push(q,q+1,q+3,q+3,q+2,q)
  }
 }
 const shape=new T.BufferGeometry()
 shape.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 shape.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 shape.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 shape.setIndex(indices);shape.computeVertexNormals()
 obj(g,shape,paint)
}
function walkway(world,emitters,back){
 const reds=['#df3946','#d43346','#ec4253'].map((v,i)=>brushedBoard(v,32+i,true))
 const rail=new T.MeshLambertMaterial({map:reds[0],vertexColors:true})
 const wood=['#c9a675','#c8a177','#caa982','#d1ad7e'].map((s,i)=>brushedBoard(s,i+2))
 const upright=reds[1].clone()
 upright.rotation=PI*.5;upright.center.set(.5,.5);upright.repeat.set(.211,1)
 const bridge=group(world),entry=group(back)
 let g=bridge
 const post=(x,z,short)=>{
  const h=short?.435:.918,y=deck(z)
  box(g,upright,x,y+.074+h/2,z,.128,h,.131)
  box(g,'#8a2639',x,y+.042+h,z,.131,.044,.133)
  box(g,'#ff6c71',x-Math.sign(x)*.064,y+.068+h*.49,z-.056,.008,h*.904,.012)
 }
 const lamp=new T.MeshLambertMaterial({color:0xffe1ab,emissive:0xffb141,emissiveIntensity:0})
 const lights=[]
 function lantern(x,z){
  const y=deck(z)
  cyl(g,'#93252c',x,y+.91,z,.075,1.82)
  box(g,lamp,x,y+1.91,z,.38,.58,.38)
  for(const u of [-.21,.21])for(const v of [-.21,.21])box(g,'#892433',x+u,y+1.91,z+v,.048,.65,.048)
  for(const h of [1.61,2.21])box(g,'#862b31',x,y+h,z,.54,.07,.54)
  cyl(g,'#324943',x,y+2.35,z,.05,.27,.48,4).rotation.y=PI/4
  cyl(g,'#c89b45',x,y+2.54,z,.045,.14)
  lights.push(halo(world,x,y+1.94,z+.25,2.7,'#ffbb4c'))
 }
 // The upper rail measures about 1.25 post widths in 005 and 012.
 // Eight post widths per full bay, with the shorter infill below the lower rail.
 const cnt=42
 for(let i=0;i<cnt;i++){
  const z0=-i*22/cnt,z1=-(i+1)*22/cnt,h=deck(z0),h1=deck(z1),angle=Math.atan((h1-h)/(z0-z1))
  const z=(z0+z1)*.5,y=(h+h1)*.5
  const plank=box(g,wood[(random()*4)|0],0,y-.105,z,6.96,.21,Math.hypot(z1-z0,h1-h)-.006)
  plank.geometry=plank.geometry.clone()
  const uv=plank.geometry.attributes.uv
  for(let v=0;v<uv.count;v++)uv.setX(v,uv.getX(v)+.383*i)
  plank.rotation.x=angle
  for(let s of [-1,1]){
   cyl(g,'#795443',s*3.046,y+.003,z,.013,.006,.013,6)
   if(i>0)post(s*3.23,z0,i%2!==0)
  }
 }
 // Preserve the existing grove layout when the deck is resampled.
 for(let i=cnt;i<54;i++)random()
 box(g,'#5c3227',0,-.6,-11,6.76,.4,22)
 for(const s of [-1,1]){
  g=bridge
  railArc(g,rail,s*3.23,.075,.216,.097,cnt)
  railArc(g,rail,s*3.23,.534,.124,.107,cnt)
  railArc(g,rail,s*3.23,1.013,.208,.165,cnt)
  for(const z of [0,-22]){
   const x=s*3.21;
   cyl(g,upright,x,.613,z,.167,1.239,.167,20)
   cyl(g,'#493a31',x,1.278,z,.139,.176,.145,20)
   for(const h of [1.217,1.349]){
    cyl(g,'#45342c',x,h,z,.158,.045,.158,20)
    cyl(g,'#b18348',x,h+.027,z,.151,.012,.151,20)
    for(let j=0;j<14;j++){
     const angle=j*PI/7
     obj(g,new T.IcosahedronGeometry(.011),0xcf9450,x+.157*Math.sin(angle),h,z+.157*Math.cos(angle))
    }
   }
   const finial=[[.133,1.365],[.083,1.408],[.138,1.469],[.143,1.518],[.107,1.562],[.067,1.598],[.023,1.635],[0,1.679]]
   obj(g,new T.LatheGeometry(finial.map(v=>new T.Vector2(...v)),18),'#5e4837',x,0,z)
  }
  for(let z of [-4.6,-16.4]){
   box(g,'#50312b',s*2.72,-3.75,z,.63,8.36,.69)
   line(g,'#553329',[s*2.73,-2,z],[s*2.73,-.16,z+3],.25)
   line(g,'#553329',[s*2.73,-2,z],[s*2.73,-.16,z-3],.25)
  }
  g=entry
  lantern(s*2.86,-23.4)
  const trim=plaster();trim.wrapS=T.RepeatWrapping;trim.repeat.set(2.5,1)
  const frontX=s*7.9
  box(g,trim,frontX,.816,-22.4,8.35,1.632,.49)
  box(g,'#9f2b39',frontX,2.128,-22.4,8.35,.983,.45)
  for(let n=0;n<46;n++)box(g,reds[1],s*(3.85+n*.18),2.125,-22.13,.115,.96,.12)
  box(g,trim,s*3.946,.816,-24.58,.296,1.632,3.936)
  box(g,'#a72c39',s*3.946,2.122,-24.58,.296,.981,3.936)
  box(g,'#4b6355',s*3.946,2.662,-24.58,.566,.127,4.03)
  box(g,'#4b6355',frontX,2.66,-22.4,8.62,.13,.93)
  box(g,'#428271',frontX,2.744,-22.388,8.623,.071,1.023).rotation.x=.252
  for(let n=0;n<43;n++){
   const x=s*(3.73+n*.2)
   box(g,'#ffcb73',x,2.576,-21.941,.074,.078,.103)
   if(n%2===0)line(g,'#7bb59a',[x,2.909,-22.854],[x,2.644,-21.882],.029,.029,6)
  }
  box(g,'#305344',frontX,2.862,-22.853,8.53,.109,.17)
  box(g,'#67444a',frontX,1.641,-22.076,8.427,.068,.128)
  for(let x of [3.84,11.98])box(g,'#5b2d2b',x*s,1.33,-22.4,.16,2.67,.68)
 }
 box(g,'#aa946d',0,-.12,-24,30,.24,4.02)
 batch(bridge);batch(entry)
 emitters.push((t,night)=>{lamp.emissiveIntensity=night*2.6;for(let h of lights)h.material.opacity=night*.78})
}
function crown(pine,seed){
 let r=rng(seed),W=512
 const map=paint(W,W,c=>{
  c.scale(2,2)
  function dab(x,y,radius,color){
   c.fillStyle=color;c.beginPath();c.ellipse(x,y,radius,radius*(pine?.59:.85),r()*.7-.35,0,PI*2);c.fill()
  }
  const pal=pine?['#172a2a','#1a4235','#1c6048','#37815c','#579459','#8dbb48','#bccc5f']:
    ['#224f4a','#32715b','#518f63','#7ba952','#9bc966','#bdd978','#f5e694']
  let lumps=[]
  for(let i=0;i<44;i++){
   let a=r()*PI*2,rho=Math.sqrt(r())*85, x=128+Math.cos(a)*rho,y=132+Math.sin(a)*rho
   lumps.push([x,y,18+r()*18])
  }
  lumps.sort((a,b)=>b[1]-a[1])
  for(let [x,y,k] of lumps){
   let b=cut(Math.floor((242-y)/49+(r()-.5)*1.8),0,4)
   dab(x,y,k,pal[b])
   for(let j=0;j<164;j++){
    let a=r()*PI*2,R=k*Math.sqrt(r()),dx=R*Math.cos(a),dy=R*Math.sin(a)
    const l=cut(b+Math.floor(r()*1.83-dy/k*.83),0,6)
    const X=x+dx,Y=y+dy*(pine?.59:.875),s=.5+r()*(pine?3.25:5.5)
    c.fillStyle=pal[l];c.globalAlpha=.55+.43*r()
    c.beginPath();c.moveTo(X,Y)
    c.lineTo(X+s*.8,Y-s*1.35);c.lineTo(X+s*1.29,Y-s*1.03);c.lineTo(X+s,Y+s*.17);c.lineTo(X+s*.74,Y+s*.08);c.lineTo(X+s*.61,Y+s*.56)
    c.fill()
    if(j%3===0||pine){
     c.strokeStyle=pal[cut(l+1,0,6)]
     c.lineWidth=.26+r()*.64
     c.beginPath();c.moveTo(X,Y);c.lineTo(X-.2*s+dx*.21,Y-2*s);c.stroke()
    }
    c.globalAlpha=1
   }
  }
 })
 return new T.MeshLambertMaterial({map,emissiveMap:pine?map:null,alphaTest:.39,side:T.DoubleSide})
}
// The wooded bluff and the small tiled roof beyond the rail in frame 020.
function woodedBluff(g,leaf){
 const r=rng(7136)
 const face=paint(512,512,(c,w,h)=>{
  const grad=c.createLinearGradient(0,0,0,h)
  grad.addColorStop(0,'#958f79');grad.addColorStop(.074,'#efe2c9');grad.addColorStop(.37,'#cebdab');grad.addColorStop(1,'#645964')
  c.fillStyle=grad;c.fillRect(0,0,w,h)
  for(let i=0;i<2250;i++){
   const x=r()*w,y=r()*h,l=4+r()**4*151
   c.fillStyle=r()>.5?'#fff0c921':'#69556816'
   c.beginPath();c.moveTo(x,y);c.lineTo(x+8*r(),y-7);c.lineTo(x+l*.062+8*r(),y+l);c.lineTo(x+2,y+l*.51);c.fill()
  }
  for(let i=0;i<11;i++){
   const x=r()*w,l=r()*200
   c.fillStyle='#66546461';c.beginPath();c.moveTo(x,1)
   c.lineTo(x+14,0);c.lineTo(x+9,l*.43);c.lineTo(x+13,l*.71);c.lineTo(x+8,l*.54);c.lineTo(x+5,l);c.fill()
  }
 })
 face.wrapS=T.RepeatWrapping;face.repeat.set(3,1)
 const wall=new T.PlaneGeometry(1,1,42,3)
 const p=wall.attributes.position
 const rim=[]
 for(let i=0;i<=42;i++){
  const a=i*PI/42,x=30-Math.cos(a)*11,z=-23.2+12.1*Math.sin(a),h=-1.23+r()*.33
  rim.push([x,h,z])
  p.setXYZ(i,x+Math.cos(a)*.88,h+.082,z-.75*Math.sin(a))
  p.setXYZ(i+43,x,h,z)
  p.setXYZ(i+86,x-.28*Math.cos(a),h-.517,z+.396*Math.sin(a))
  p.setXYZ(i+129,x-.67*Math.cos(a),-7.38,z+r()*.67)
 }
 wall.computeVertexNormals()
 obj(g,wall,new T.MeshLambertMaterial({map:face,side:T.DoubleSide}))
 box(g,'#797f53',30,-2.09,-19.6,15.28,1,8)
 const flowers=paint(256,128,c=>{
  for(let j=0;j<23;j++){
   const x=15+226*r(),y=12+r()*91
   const col=['#f099a4','#fee081','#bcce7c','#a6c8db','#ffe2b4'][Math.floor(r()*5)]
   for(let k=0;k<14;k++){
    c.fillStyle=col
    c.beginPath();c.ellipse(x+r()*21-12,y+16*r()-8,1+r()*4,2+r()*2,.51,0,PI*2);c.fill()
   }
  }
 })
 const blossom=new T.MeshLambertMaterial({map:flowers,alphaTest:.4,side:T.DoubleSide})
 for(let i=0;i<rim.length;i++){
  const [x,h,z]=rim[i]
  const bush=plane(g,leaf[2+i%3],x,h+.536,z,2.57+r(),1.67+r()*.83)
  bush.rotation.y=-.45-.75*r()
  if(i%2===0)plane(g,blossom,x-.441,h+.484,z+.51,1.866+r(),.944).rotation.y=-.93
  const tree=plane(g,leaf[2+i%3],x+2.18,h+1.77+r()*2.101,z-2.51,5.89+r()*3,5.13+r()*2.4)
  tree.rotation.y=-.51-r()
 }
 const lodge=group(g,30.3,3.76,-17.94)
 lodge.rotation.y=-1.094
 box(lodge,'#a59477',0,.036,0,5.468,2.588,3.25)
 for(let j=0;j<3;j++){
  const x=(j-1)*1.63
  box(lodge,'#d6d59a',x,.17,1.65,1.43,1.54,.053)
  for(let i=-2;i<=2;i++)box(lodge,'#534d43',x+i*.331,.17,1.71,.073,1.62,.074)
  for(let y of [-.59,.18,.91])box(lodge,'#534d43',x,y,1.71,1.46,.073,.074)
 }
 for(let s of [-1,1]){
  box(lodge,'#627079',0,1.828,.966*s,6.16,.134,2.37).rotation.x=.57*s
  for(let i=-9;i<=9;i++)line(lodge,'#859494',[i*.32,2.55,0],[i*.32,1.286,1.97*s],.046,.046,5)
 }
 line(lodge,'#374c57',[-3.21,2.536,0],[3.21,2.536,0],.148)
}
function nature(world,actions,bluff){
 const g=group(world)
 const leaf=[crown(true,412),crown(true,36),crown(false,31),crown(false,4568),crown(false,478)]
 woodedBluff(bluff,leaf);batch(bluff,false)
 actions.push((t,d)=>{for(let i=0;i<2;i++)leaf[i].emissive.setRGB(.112*d,.094*d,.007*d)})
 function fan(x,y,z,w,h,pine=false){
  const col=leaf[pine?(random()*2)|0:2+((random()*3)|0)]
  const a=plane(g,col,x,y,z,w,h)
  a.rotation.y=random()*.65-.325;a.rotation.z=random()*.38-.19
  let b=plane(g,col,x,y,z-(pine?.31:0),w*(pine?.694:.83),h*(pine?.672:.96))
  b.rotation.y=PI*(pine?.456:.48);b.rotation.x=random()*.32-.16
 }
 function tree(x,y,z,h){
  // Leave a sightline to the oil pennant across the western ravine.
  if(x<-17&&z<-23)h*=.41
  line(g,'#533d30',[x,y,z],[x+.24,y+.7*h,z],h*.04,.078)
  fan(x,y+h*.74,z,h*.9,h*.76)
  fan(x-h*.23,y+h*.60,z,h*.63,h*.6)
  fan(x+h*.23,y+h*.55,z+.38,h*.65,h*.51)
 }
 for(const sign of [-1,1]){
  for(let i=0;i<38;i++)tree(sign*(13+random()*5),-.28,random()*44,2.8+random()*7.5)
  for(let i=0;i<21;i++){
   tree(sign*(3.9+random()*9),-.3,60+random()*15,5.5+random()*9)
   tree(sign*(5.5+random()*12),-.45,random()*5,2.2+random()*5)
  }
  for(let i=0;i<23;i++)tree(sign*(14+random()*12),-.4,-27-random()*20,3.6+random()*9)
  for(let i=0;i<50;i++){
   fan(sign*(12.5+random()*29),.31+random()*.8,-26-random()*3,5,3.9)
   fan(sign*(5.3+random()*13),.46+random()*.75,2+random(),3.6,2.5)
  }
  // Preserve the path and the follow-camera corridor at the first stall.
  // The two side fans of a crown reach roughly .56 of the tree height.
  for(let i=0;i<13;i++){
   const x=3+random()*20,z=41+random()*3,h=2.1+random()*4.5
   tree(sign*Math.max(x,4.48+.59*h),-.05,z,h)
  }
 }
 // The clipped pine stands to the right of the porch.
 const bark=paint(256,256,c=>{
  const r=rng(421)
  c.fillStyle='#503c35';c.fillRect(0,0,256,256)
  for(let i=0;i<800;i++){
   const x=r()*256,y=r()*256
   c.strokeStyle=r()<.5?'#b68b6748':'#311e2784'
   c.lineWidth=1+r()*4
   c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x-7,y-22,x+1,y-39-r()*46);c.stroke()
  }
 })
 const pts=[[9,0,-24.6],[9.37,2.7,-24.3],[8.67,4.4,-24.8],[9.34,6.4,-24.7],[8.46,8.5,-24.4],[9.02,10.5,-24.35],[9.30,12.4,-24.5]]
 for(let j=1;j<pts.length;j++){
   let thick=.56-j*.057
   line(g,bark,pts[j-1],pts[j],thick+.07,thick,12)
   for(let s of [-1,1]){
    const tip=[pts[j][0]+s*(2.3+random()*2.3)*(1-j*.066),pts[j][1]+(j===1?1.982:1),pts[j][2]+random()*1.2]
    let mid=[mix(pts[j][0],tip[0],.55),tip[1]-.54,tip[2]]
    line(g,bark,pts[j],mid,thick*.8,thick*.53)
    line(g,bark,mid,tip,thick*.56,.07)
    const twig=[mid[0]+s*.697,mid[1]-.133,mid[2]+.297]
    line(g,bark,mid,twig,thick*.32,thick*.21)
    line(g,bark,twig,[tip[0]+s*.824,tip[1]-.081,tip[2]+.12],thick*.21,.042)
    for(let k=0;k<5;k++)fan(tip[0]+random()*3-1.5,tip[1]+random()*.66,tip[2]+random()*.7,2.8+random()*1.5,1.3+random()*.7,true)
   }
 }
 for(let i=0;i<9;i++)fan(9+random()*3-1.5,13+random(),-24+random(),3.6,1.9,true)
 const lichen=paint(256,256,(c,w,h)=>{
  const r=rng(7140)
  c.fillStyle='#878458';c.fillRect(0,0,w,h)
  for(let i=0;i<5900;i++){
   const x=r()*w,y=r()*h,s=.35+r()**3*7
   c.fillStyle=['#475337','#9fb339','#483e36','#fff1ca'][i%4];c.globalAlpha=.086+r()*.34
   c.beginPath();c.ellipse(x,y,s*1.42,s,r(),0,2*PI);c.fill()
  }
 })
 for(const x of [1.3,-1.8]){
  const stump=oval(g,lichen,x,.5,60,.47,.78,.45)
  stump.rotation.z=x*.08
  for(let s of [-1,1])oval(g,'#3b4638',x+s*.16,.8,59.596,.05,.035,.04)
  for(let j=-3;j<=3;j++)oval(g,'#424d42',x+j*.052,.58+j*j*.008,59.562,.035,.025,.03)
 }
 batch(g,false)
}

// Both banks share a rock surface, including the lip that meets the bridge.
// The edge profile supplies the same anchor for the overhangs and trailing ivy.
function ravine(world,profiles){
 const r=rng(23047),g=group(world)
 const granite=paint(512,512,c=>{
  c.fillStyle='#e4dccb';c.fillRect(0,0,512,512)
  for(let i=0;i<7500;i++){
   const x=r()*512,y=r()*512,h=1+r()**4*21,w=h*(1+r()*3)
   c.fillStyle=r()<.49?'#f6efd936':'#19343e15'
   c.beginPath();c.ellipse(x,y,w,h,.085-r()*.28,0,PI*2);c.fill()
  }
  for(let i=0;i<170;i++){
   let x=r()*512,y=r()*512,dx=6+r()*34
   c.strokeStyle=i%4?'#23333752':'#fff8cad1';c.lineWidth=.5+r()*2
   c.beginPath();c.moveTo(x,y)
   for(let j=0;j<4;j++){
    x+=r()*dx;y+=r()*8-5
    if(r()<.13)y+=r()*29
    c.lineTo(x,y)
   }
   c.stroke()
  }
 })
 granite.wrapS=granite.wrapT=T.RepeatWrapping
 const stone=new T.MeshLambertMaterial({map:granite,vertexColors:true,flatShading:true,side:T.DoubleSide})
 const ivy=[0,1,2].map(id=>{
  const map=paint(256,512,c=>{
   const shades=['#193c38','#285f43','#428245','#679845','#8cac48','#bad35e','#dae882']
   for(let j=0;j<20;j++){
    let x=32+r()*192,y=r()*31,len=116+r()**2*346
    const phase=r()*6,amp=6+r()*11
    const at=t=>x+amp*Math.sin(t*.04+phase)
    c.beginPath();c.moveTo(x,0)
    for(let k=0;k<len;k+=8)c.lineTo(at(k),k)
    c.strokeStyle='#32432b';c.lineWidth=2.6;c.stroke()
    for(let k=y;k<len;k+=5+r()*11){
     const a=at(k),s=(k%2>1?1:-1),b=(12+18*r())*(1-k/850)
     const l=cut(Math.floor(1+r()*3+1.5*Math.cos(k*.065)-k/184),0,5)
     c.save();c.translate(a,k);c.rotate((.45+r()*.84)*s)
     c.beginPath();c.moveTo(0,0);c.bezierCurveTo(-b*.74,0,-b*.49,b*.69,0,b)
     c.bezierCurveTo(b*.48,b*.57,b*.47,-b*.22,0,0)
     c.fillStyle=shades[l];c.fill()
     c.fillStyle=shades[l+1];c.beginPath();c.moveTo(0,0)
     c.bezierCurveTo(b*.47,-b*.12,b*.42,b*.61,0,b);c.fill()
     c.restore()
    }
   }
   for(let j=0;j<850;j++){
    const x=12+r()*232,y=14+r()*94
    c.beginPath();c.ellipse(x,y,3+r()*10,3+r()*6,r()*PI,0,2*PI)
    c.fillStyle=shades[cut(Math.floor(4.9+r()*2-y/25),0,6)]
    if(id===1&&r()<.041)c.fillStyle=j%2?'#d36558':'#ffcd96'
    c.fill()
   }
  })
  return new T.MeshLambertMaterial({map,alphaTest:.39,side:T.DoubleSide})
 })
 const shrub=crown(false,8273)
 function rock(x,y,z,w,h,d){
  const geo=new T.IcosahedronGeometry(1,0)
  const vert=geo.attributes.position,col=[],base=new T.Color(0xa39689).lerp(new T.Color(0x647980),r())
  for(let n=0;n<vert.count;n++){
   const u=vert.getX(n),v=vert.getY(n),q=vert.getZ(n)
   vert.setXYZ(n,u+.16*v+.12*v*q,v+.11*u-.054*q,q+.14*u*v)
   const tint=base.clone().lerp(new T.Color(0x98a450),v>.5?.43:0).multiplyScalar(1+v*.45)
   col.push(tint.r,tint.g,tint.b)
  }
  geo.setAttribute('color',new T.Float32BufferAttribute(col,3))
  const b=obj(g,geo,stone,x,y,z)
  b.scale.set(w,h,d);b.rotation.y=r()*.93-.46;b.rotation.z=.39*Math.cos(x*2.3+y)
 }
 for(const dir of [-1,1]){
  const cliff=dir===1?profiles.far:profiles.near
  cliff.sort((a,b)=>dir*(a[0]-b[0]))
  const count=cliff.length
  const heights=[0,0,.06,-.26,-.53,-1.08,-1.91,-2.76,-3.56,-4.884,-5.55,-6.43,-8]
  const geo=new T.PlaneGeometry(1,1,count-1,heights.length-1)
  const pos=geo.attributes.position,uv=geo.attributes.uv,colors=[]
  for(let j=0;j<heights.length;j++){
   for(let i=0;i<count;i++){
    const index=j*count+i,[x,z,h]=cliff[i],free=Math.abs(x)>3.64
    const relief=j<3?0:Math.sin(x*1.54+j*.8)*.15+r()*.39
    const u=x+(j<3?0:.31*r()-.155)
    let y=heights[j]+(j<4?h:r()*.378)
    let v=z+dir*(relief+.043*j+.022*j*j*.49)
    if(j===0){
     v=dir===1?-50:1
     y=free&&Math.abs(x)>14.99&&dir===1?.077:-.127
    }
    if(j===1){v=z-dir*.57;y=dir===1&&Math.abs(x)>15?h:-.082}
    if(!free&&j<=2)y=-.14
    pos.setXYZ(index,u,y,v)
    uv.setXY(index,x*.27,(j<2?v:y)*.23)
    const tint=new T.Color(j<3?0x8f9a54:j===3?0x677545:0x978a76)
    if(j>=4)tint.lerp(new T.Color(0x344857),cut(-y*.106+r()*.42,0,1))
    tint.multiplyScalar(.76+r()*.31)
    colors.push(tint.r,tint.g,tint.b)
   }
  }
  geo.computeVertexNormals()
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  obj(g,geo,stone)
  for(const [x,z,h] of cliff){
   if(Math.abs(x)<3.64)continue
   const outer=Math.abs(x)>18.5
   for(let k=0;k<4;k++){
    const depth=.58+1.53*k+r()*1.01
    const reach=.038*k*k+.254*k+.312+r()*.28
    rock(x+r()*.5,-depth,z+dir*reach,.59+r()*(outer?1.4:.86),.47+r()*.83,.412+r()*.637)
   }
   if(outer||r()<.72){
    const w=(outer?2.78:.92)+r()*2.5
    const tuft=plane(g,shrub,x,h+.092,z+dir*(outer?.72:.08),w,w*(.32+r()*.26))
    tuft.rotation.y=r()*.59-.294
   }
   const len=1.73+r()**1.52*3.21
   // Curl the ivy around the rim, so it stays attached when viewed from the side.
   const mat=ivy[Math.floor(3*r())],width=1+r()*1.9,fall=.234+r()*.145
   const lean=r()*.366-.183,slope=r()*.38-.19
   const sheet=new T.PlaneGeometry(1,1,4,5),p=sheet.attributes.position
   for(let i=0;i<p.count;i++){
    const u=p.getX(i),v=.5-p.getY(i)
    const a=u*width+v*lean*len
    const b=.154+(v===0?.076:-v*len)-.083*Math.sin(4*u+2*x+v)
    const d=v===0?.587:1.206+v*len*fall+.13*Math.cos(u*4+x)+a*slope
    p.setXYZ(i,a,b,d*dir)
   }
   sheet.computeVertexNormals()
   obj(g,sheet,mat,x,h,z)
  }
 }
 batch(g,false)
}
// The four pieces share the collision profile and a continuous painting.
// Keeping the banks connected also removes the step where the old boxes met.
function riverbed(g,rocks){
 const r=rng(3354)
 const sand=paint(1024,1024,(c,w,h)=>{
  const strip=c.createLinearGradient(0,0,0,h)
  for(const [z,color] of [[44,'#c0b277'],[46.5,'#ada271'],[47,'#9d9475'],[49,'#a49e80'],[52,'#868b72'],[56,'#b8aa83'],[59,'#c9ad71'],[61,'#a69660'],[68,'#717c42'],[81,'#5b7336']]){
   strip.addColorStop((z-44)/37,color)
  }
  c.fillStyle=strip;c.fillRect(0,0,w,h)
  function brush(x,y,rx,ry,a,col,alpha){
   c.globalAlpha=alpha;c.fillStyle=col;c.beginPath();c.ellipse(x,y,rx,ry,a,0,2*PI);c.fill()
  }
  for(let j=0;j<4200;j++){
   const x=r()*w,y=r()*h,q=.26+4*r()**3
   brush(x,y,4+q*6,q,.27*Math.sin(x*.012+y*.009),j%2?'#3b554e':'#ffefd0',.03+r()*.089)
  }
  for(let j=0;j<680;j++){
   const x=w*r(),y=19+r()*379
   for(let i=0;i<29;i++){
    const a=r()*2*PI,t=2+r()*22,q=.43+r()**3*2.65
    const u=x+Math.sin(a)*t,v=y+.38*Math.cos(a)*t
    brush(u,v,q*1.19,q*.68,a*.125,'#433745',.23)
    brush(u-.31,v-.63,q,.44*q,a*.125,i%2?'#ffe0b6':'#777a74',.26+r()*.47)
   }
  }
  for(const {x,z,w:size} of rocks){
   const u=(x/36+.5)*w,v=(z-44)*h/37,q=size*33
   brush(u+q*.39,v-.12*q,q*1.35,.98*q,0,'#403738',.43)
   brush(u+.24*q,v,q*1.27,q*.86,.06,'#372e32',.26)
  }
  // A darker, mossy strip follows the shade of the trees on the far bank.
  for(let i=0;i<5800;i++){
   const x=r()*w,y=419+r()*83
   if(Math.abs(x-508)<28)continue
   brush(x,y,2+r()*15,.5+r()*4,.37*Math.sin(.05*x),i%2?'#69772d':'#354737',.09)
  }
  for(let i=0;i<45000;i++){
   const x=w*r(),y=h*r()
   brush(x,y,.48+r()**3*3,.34+r()*.76,.31*r(),i%2?'#ffefa9':'#493f38',.22*r())
  }
 })
 const geom=new T.BufferGeometry(),p=[],uv=[],idx=[]
 for(const z of [44,47,56,59,81]){
  const j=p.length/3
  for(const x of [-18,18]){
   p.push(x,bank(z),z);uv.push(x/36+.5,1-(z-44)/37)
  }
  if(j)idx.push(j-2,j,j+1,j-2,j+1,j-1)
 }
 geom.setIndex(idx)
 geom.setAttribute('position',new T.Float32BufferAttribute(p,3))
 geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geom.computeVertexNormals()
 obj(g,geom,sand)
 const grass=[],tints=[]
 for(let i=0;i<510;i++){
  const z=i<290?43.9+r()*2.1:57.59+r()*3.47,x=(i%2?1:-1)*(1.42+15.6*r()**2)
  if(z<47&&Math.abs(x)<3.86)continue
  const base=bank(z)-.038,h=.128+r()**2*.37
  for(let j=0;j<6;j++){
   const dx=(r()-.5)*.29,X=x+dx,dy=r()*.25,w=.009+r()*.025
   const color=new T.Color([0x637936,0x7c9133,0xa4a843,0x637645][j%4])
   grass.push(X-w,base,z+dy,X+w,base,z+dy,X+.83*dx+.08,base+h*(.54+r()*.58),z+dy-.11)
   for(const f of [.44,.68,1.68])tints.push(color.r*f,color.g*f,color.b*f)
  }
 }
 const blades=new T.BufferGeometry()
 blades.setAttribute('position',new T.Float32BufferAttribute(grass,3))
 blades.setAttribute('color',new T.Float32BufferAttribute(tints,3))
 blades.computeVertexNormals()
 obj(g,blades,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}))
}

function highWater(world,emitters){
 const r=rng(292),pixels=new Uint8Array(128*128)
 for(let i=0;i<pixels.length;i++)pixels[i]=r()*256
 const grain=new T.DataTexture(pixels,128,128,T.RedFormat)
 grain.magFilter=grain.minFilter=T.LinearFilter
 grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.needsUpdate=true
 const uniforms={time:{value:0},dusk:{value:0},current:{value:grain}}
 const surface=new T.ShaderMaterial({
  uniforms,transparent:true,depthWrite:true,
  vertexShader:`
   varying vec3 wp;
   void main(){
    wp=(modelMatrix*vec4(position,1.)).xyz;
    gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
   }`,
  fragmentShader:`
   uniform float time,dusk;
   uniform sampler2D current;
   varying vec3 wp;
   void main(){
    vec3 dir=normalize(cameraPosition-wp);
    vec2 p=wp.xz*vec2(.008,.061);
    float tide=texture2D(current,p*.47+vec2(-.001,.009)*time).r;
    float ripple=texture2D(current,p*1.31+vec2(.006,-.016)*time+.009*tide).r;
    float brush=texture2D(current,p*vec2(2.68,2.64)-vec2(.026,-.032)*time+.014*ripple).r;
    float crest=tide*.36+ripple*.42+brush*.22;
    float sky=pow(1.-abs(dir.y),2.);
    vec3 water=mix(vec3(.029,.242,.254),vec3(.011,.039,.088),dusk);
    vec3 mirror=mix(vec3(.59,.849,.845),vec3(.116,.212,.389),dusk);
    vec3 color=mix(water,mirror,sky*(.62+.34*ripple));
    color*=.73+.57*crest;
    float trail=dir.x+(brush-.5)*.35;
    float reflection=exp(-21.*trail*trail)*max(0.,dir.z)*dusk;
    color+=vec3(1.,.49,.128)*reflection*smoothstep(.45,.88,crest)*.71;
    float edge=min(wp.z-44.,59.-wp.z)+wp.y/.38;
    float foam=1.-smoothstep(.02,.12,abs(edge-.074-.091*ripple));
    color+=vec3(.69,.91,.95)*(foam*ripple*.54+.82*smoothstep(.738,.869,crest))*(1.-.52*dusk);
    gl_FragColor=vec4(color,.83+.17*sky);
    #include <colorspace_fragment>
   }`
 })
 const pool=plane(world,surface,0,-2,51.5,37,15)
 pool.rotation.x=-PI/2
 emitters.push((t,d,tide)=>{
  pool.position.y=-1.48+1.34*tide+Math.sin(t*1.55)*.01
  pool.visible=pool.position.y>-1.14
  uniforms.time.value=t;uniforms.dusk.value=d
 })
}
function soil(world,emitters){
 const g=group(world),wall=mat(patina('#a58b72','stone')),sidewalk=patina('#988377','stone')
 const ground=patina('#d6b585','dust');ground.wrapT=T.RepeatWrapping;ground.wrapS=T.RepeatWrapping;ground.repeat.set(6,9)
 box(g,ground,0,-.168,22,37,.335,44)
 const profiles={near:[],far:[]}
 for(let s of [-1,1]){
  for(let j=0;j<52;j++)box(g,sidewalk,4.8*s,.015,j*.735+5,1.65,.07,.71)
  for(let j=0;j<23;j++){
    const x=(j+.5)*.8
    profiles.near.push([s*x,-.081-random()*.33,.004])
    profiles.far.push([s*x,-21.97+random()*.491,.089*Math.sin(s*x)])
    box(g,wall,s*x,-4,43,.8,7.86,1.96)
  }
  box(g,wall,s*18,-4,21,.85,7.87,43)
  for(let j=0;j<20;j++){
   const x=19.45+j*1.4
   profiles.far.push([s*x,-23.11+random()*1.2-1.22*Math.sin(j*.7),.12+random()*.61])
  }
  for(let x=4;x<18;x+=2)box(g,'#776b59',s*x,.18,.29,1.96,.36,.56)
 }
 const rocks=[]
 for(let j=0;j<230;j++){
  let x=18*(random()*2-1),z=44.6+random()*13.4
  let w=.07+random()*.16
  rocks.push({x,z,w})
  oval(g,j%2?'#7b7764':'#988978',x,bank(z),z,w,w*.55,w)
 }
 riverbed(g,rocks)
 for(let j=0;j<32;j++){
  const a=j*PI/16,dist=108+random()*36
  let c=['#5a8981','#708e80','#61907e','#689788'][j%4]
  let m=obj(g,new T.SphereGeometry(1,24,10,0,2*PI,0,PI/2),c,Math.cos(a)*dist,-8,Math.sin(a)*dist)
  m.scale.set(22+random()*23,11+random()*12,21+random()*21)
  const verts=m.geometry.attributes.position
  for(let i=0;i<verts.count;i++)verts.setY(i,verts.getY(i)+.042*Math.sin(15*verts.getX(i))+.056*Math.cos(8*verts.getZ(i)))
 }
 batch(g,false)
 ravine(world,profiles)
 highWater(world,emitters)
}
export function outside(){
 const root=group(),actions=[]
 const stone=group(root)
 const bankSet=group(root),bluff=group(root)
 soil(bankSet,actions);walkway(root,actions,bankSet);nature(bankSet,actions,bluff)
 // The side view in still 020 faces open cliffs. Recompose the distant bank
 // for that camera only. The deck, posts and silhouette of the arch stay put.
 const east=bluff.clone()
 root.add(east)
 east.position.set(3.655,-2.035,-3.436)
 east.scale.set(.957,.613,.836);east.rotation.y=.341;east.visible=false
 function bridgeSide(active){
  east.visible=active
  bankSet.visible=!active
  bluff.rotation.y=active?.664:0
  bluff.position.set(active?3.823:0,active?-1.27:0,active?-1.072:0)
  bluff.scale.set(1,active?.747:1,1)
 }
 const chimney=[]
 const vapor=paint(128,128,c=>{
 const a=c.createRadialGradient(64,64,1,64,64,60)
 a.addColorStop(0,'#fff');a.addColorStop(.55,'#fffd');a.addColorStop(1,'#fff0');c.fillStyle=a;c.fillRect(0,0,128,128)})
 for(let j=0;j<18;j++){
  let p=new T.Sprite(new T.SpriteMaterial({map:vapor,color:0x63726d,transparent:true,depthWrite:false}))
  root.add(p);chimney.push(p)
 }
 const insideLight=new T.PointLight('#ffb954',0,11,1.2)
 insideLight.position.set(0,2.4,-22.5);root.add(insideLight)
 return {root,bridgeSide,update(t,night,rain){
  for(let f of actions)f(t,night,rain)
  for(let i=0;i<chimney.length;i++){
   const u=(t*.111+i/18)%1,p=chimney[i]
   p.scale.setScalar(.96+u*6)
   p.position.set(-11.835-14*u,25.2+4.6*u+Math.sin(6*u)*.6,-35.921+u)
   p.material.opacity=.53*(1-u)
  }
  insideLight.intensity=night*12
 }}
}
