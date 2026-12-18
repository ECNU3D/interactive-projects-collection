import * as T from 'three'
import {palette,seeded} from './depths-plan.js'
const {sin,cos,atan2,PI}=Math,Tau=PI*2
const cream=0xfff0bc,ink=0x141634,ruby=0xf14949,mint=0x65ffff
const shapes={
  box:new T.BoxGeometry(),rock:new T.DodecahedronGeometry(1),tip:new T.OctahedronGeometry(1),
  drum:new T.CylinderGeometry(1,1,1,10),
  cone:new T.ConeGeometry(1,1,7),rim:new T.TorusGeometry(1,.057,4,28),
  gem:new T.SphereGeometry(1,8,6)
}
export const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
function group(parent,x=0,y=0,z=0,angle=0){
 const o=new T.Group()
 o.position.set(x,y,z);o.rotation.y=angle;parent.add(o);return o
}
// One static mesh per material per spatial section. Interactables keep independent pivots.
function workshop(root){
 const pile=new Map(),resources=new Set(),eye=V(),focus=V()
 const mat=new T.MeshLambertMaterial({vertexColors:true})
 const lit=new T.MeshBasicMaterial({vertexColors:true})
 const wall=mat.clone(),inlay=lit.clone()
 // Cut away only the camera-side stones. Columns further down the hall remain solid.
 for(const m of [wall,inlay])m.onBeforeCompile=sh=>{
   sh.uniforms.heroFocus={value:focus}
   sh.uniforms.eyeFrom={value:eye}
   sh.vertexShader='varying vec3 caveCoord;\n'+sh.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\ncaveCoord=(modelMatrix*vec4(transformed,1.)).xyz;')
   sh.fragmentShader='varying vec3 caveCoord; uniform vec3 heroFocus; uniform vec3 eyeFrom;\n'+sh.fragmentShader.replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
     vec2 dir=eyeFrom.xz-heroFocus.xz;float l=max(.01,length(dir));dir/=l;
     vec2 q=caveCoord.xz-heroFocus.xz;
     float dep=dot(dir,q);
     float ht=mix(heroFocus.y,eyeFrom.y,clamp(dep/l,0.,1.));
     float across=abs(dot(q,vec2(-dir.y,dir.x)));
     if(dep>.17 && dep<l+1.5 && caveCoord.y>max(.12,ht-2.6)
       && across<2.3+.27*dep)discard;
   `)
 }
 for(let m of [mat,lit,wall,inlay])resources.add(m)
 const tr=new T.Matrix4(),normal=new T.Matrix3(),quat=new T.Quaternion(),eul=new T.Euler(),v=V(),n=V(),c=new T.Color(),scale=V()
 function part(parent,id,col,x,y,z,sx,sy=sx,sz=sx,rx=0,ry=0,rz=0,glow=false){
    let bins=pile.get(parent)
    if(!bins){bins=[null,null];pile.set(parent,bins)}
    const slot=glow?1:0
    const b=bins[slot]??={pos:[],normals:[],colors:[],index:[]}
    const base=b.pos.length/3,g=shapes[id],a=g.attributes,idx=g.index
    tr.compose(v.set(x,y,z),quat.setFromEuler(eul.set(rx,ry,rz,'YXZ')),scale.set(sx,sy,sz))
    normal.getNormalMatrix(tr)
    if(typeof col==='number')c.setHex(col);else c.copy(col)
    for(let i=0;i<a.position.count;i++){
      v.fromBufferAttribute(a.position,i).applyMatrix4(tr)
      n.fromBufferAttribute(a.normal,i).applyNormalMatrix(normal)
      const shade=glow?1:.88+.12*n.y
      b.pos.push(v.x,v.y,v.z);b.normals.push(n.x,n.y,n.z)
      b.colors.push(c.r*shade,c.g*shade,c.b*shade)
    }
    if(idx)for(let i=0;i<idx.count;i++)b.index.push(base+idx.getX(i))
    else for(let i=0;i<a.position.count;i++)b.index.push(base+i)
 }
 const box=(p,col,x,y,z,w,h,d,angle=0,tilt=0,glow=false)=>part(p,'box',col,x,y,z,w,h,d,0,angle,tilt,glow)
 const pillar=(p,col,x,y,z,r,h,glow=false)=>part(p,'drum',col,x,y,z,r,h,r,0,0,0,glow)
 const ring=(p,col,x,y,z,r,up=false,glow=false)=>part(p,'rim',col,x,y,z,r,r,r,up?0:PI/2,0,0,glow)
 const jewel=(p,col,x,y,z,r=1,h=r,tilt=0,glow=false)=>part(p,'tip',col,x,y,z,r,h,r,0,0,tilt,glow)
 function bake(){
   for(const [owner,bins] of pile){
     bins.forEach((b,i)=>{
       if(!b)return
       const geo=new T.BufferGeometry()
       for(let [k,attr] of [['position',b.pos],['normal',b.normals],['color',b.colors]])geo.setAttribute(k,new T.Float32BufferAttribute(attr,3))
       geo.setIndex(b.index);geo.computeBoundingSphere();resources.add(geo)
       const mesh=new T.Mesh(geo,owner.userData.wall?(i?inlay:wall):(i?lit:mat))
       owner.add(mesh)
     })
   }
   pile.clear()
 }
 function camera(look,dest){
   focus.copy(look);eye.copy(dest)
 }
 function dispose(){
   for(const r of resources)r.dispose()
   resources.clear();root.removeFromParent();root.clear()
 }
 return {part,box,pillar,ring,jewel,bake,camera,dispose,resources}
}
export function grotto(scene,plan){
 const {level:L,large,nodes,edges,cells,walls}=plan
 const [shade,trim,floor,gold,glow,tint,sky]=palette[L-1]
 const root=group(scene);root.name=large?'封锁殿堂':'暗流岩窟'
 const kit=workshop(root)
 const {part,box,pillar,ring,jewel,bake,camera,resources}=kit
 const rnd=seeded(25561*L+(large?676:115)),col=new T.Color()
 const tone=(v,k)=>col.setHex(v).multiplyScalar(k)
 const chunks=new Map()
 function chunk(x,z,away=false){
   let id=Math.round(x/18)+'-'+Math.round(z/18)+'-'+away
   if(!chunks.has(id)){
     const q=group(root);q.userData.wall=away;chunks.set(id,q)
   }
   return chunks.get(id)
 }
 function floorMark(p,x,z,code){
   // Stone seals cut into intact paving, decorated with the number of the chamber.
   const radius=code==='S'?3.6:2.66
   pillar(p,shade,x,.012,z,radius,.035)
   pillar(p,tint,x,.033,z,radius*.889,.026)
   pillar(p,shade,x,.055,z,radius*.749,.021)
   if(code==='S'){
      const a=group(root,x,.088,z)
      // The threshold seal repeats the chapter's physical puzzle in miniature.
      function line(x1,z1,x2,z2,w=.092,color=cream){
        box(a,color,(x1+x2)*.5,.018,(z1+z2)*.5,w,.019,Math.hypot(x2-x1,z2-z1),atan2(x2-x1,z2-z1),0,true)
      }
      if(L===1){
         line(0,-1.272,0,1.232,.166,gold);line(-.71,1.187,.71,1.187,.25)
         line(-1.231,-.772,1.231,-.772,.124,gold)
         for(let s of [-1,1]){
           for(let j of [-1,1])line(s*1.111,-.77,s*1.111+j*.445,.339,.081)
           line(s*.608,.396,s*1.613,.396,.203,gold)
         }
      }else if(L===2||L===4){
        for(let j=0;j<6;j++){
           const b=j*Tau/6
           if(L===2)box(a,j%2?tint:gold,.845*sin(b),.016,.845*cos(b),.676,.067,.676,b+PI/4)
           else{
             line(0,0,1.476*sin(b),1.476*cos(b),.122,glow)
             for(let s of [-1,1])line(.85*sin(b),.85*cos(b),1.366*sin(b+s*.292),1.366*cos(b+s*.292))
           }
        }
        if(L===2)pillar(a,glow,0,.015,0,.366,.143,true)
      }else if(L===3){
        for(let s of [-1,1]){
           line(s*.818,-1.216,-s*.873,1.261,.171,glow)
           line(-s*.982,.373,-s*.168,.957,.173,gold)
        }
      }else if(L===5){
        ring(a,gold,0,.015,0,1.008);ring(a,mint,0,.016,0,.352)
        for(let j=0;j<8;j++){
           const b=j*Tau/8
           box(a,gold,1.183*sin(b),.043,1.183*cos(b),.293,.061,.388,b)
        }
      }else if(L===6){
         for(let j=0;j<5;j++){
            const a=j*Tau/5,b=a+Tau*.4
            line(1.49*sin(a),-1.49*cos(a),1.49*sin(b),-1.49*cos(b),.139,mint)
         }
      }else{
         for(let s of [-1,1]){
            pillar(a,gold,s*.62,.033,0,.614,.077)
            pillar(a,shade,s*.62,.077,0,.185,.038)
            for(let k=0;k<10;k++)pillar(a,gold,s*(.61-k*.041),.022,s*k*.128,.539-k*.049,.067)
         }
      }
   }
   const m=[10,8,4,6,12,5,8][L-1]
   for(let i=0;i<m;i++){
     const a=i*Tau/m,r=radius*.818
     box(p,i%2?gold:cream,x+r*sin(a),.056,z+r*cos(a),.35,.012,.35,a+PI/4)
     box(p,gold,x+radius*.584*sin(a),.076,z+radius*.584*cos(a),.126,.017,radius*.27,a)
   }
 }
 for(const {x,z,node} of cells.values()){
   const p=chunk(x,z),rocky=!large
   const c=tone(floor,.78+rnd()*.31)
   box(p,c,x,-.211,z,rocky?2.005:1.967,.42,rocky?2.005:1.967)
   if(!rocky)box(p,shade,x,-.327,z,2,.49,2)
   if(!node){
     const side=!plan.cell(x+2,z)||!plan.cell(x-2,z)
     const off=!plan.cell(x,z+2)||!plan.cell(x,z-2)
     if(side||off)box(p,side?tint:gold,x,.004,z,side?.1:1.968,.015,side?1.968:.1)
   }
   if(rnd()<.15){
     const a=rnd()*PI
     for(let i=0;i<3;i++)box(p,tone(trim,.62+rnd()*.35),x+rnd()*.8-.4,.017,z+rnd()*.7-.35,.08+rnd()*.19,.036,.06+rnd()*.175,a)
   }
 }
 for(const w of walls){
   const {x,z,dx,dz}=w,p=chunk(x,z,true)
   const u=x+dx*.489,v=z+dz*.489,theta=atan2(-dx,-dz)
   const at=(i,y,b,width,h,d,c,gl=false,angle=0)=>box(p,c,u-dz*i-dx*b,y,v+dx*i-dz*b,width,h,d,theta,angle,gl)
   const height=(large?6.54:6.8)+rnd()*1.73
   at(0,height*.5-.18,-.65,2.16,height,2,shade)
   if(large){
     const bands=L===5?3:5
     for(let i=0;i<bands;i++)at(0,.5+i*1.055,0,1.956,1.019,1.163,tone(trim,.67+rnd()*.36))
     at(0,.366,.356,2.02,.77,1.073,shade)
     at(0,.765,.334,2.019,.115,1.158,gold)
     at(0,4.78,.323,2,.459,.934,shade)
     at(0,4.61,.382,2,.083,.972,tint)
     if(rnd()<.24){
       at(0,2.52,.459,.809,3.635,.899,shade)
       at(0,2.8,.898,.245,2.58,.07,tint)
       at(0,2.8,.972,.35,.35,.076,glow,true,.785)
       at(0,4.325,.45,1.221,.414,1.054,gold)
       if(L===5)for(let s of [-1,1])at(s*.55,2.65,.81,.22,4,.25,trim)
       if(L===7)at(0,3.78,.953,.75,.111,.4,gold)
     }
   }else{
     // Split basalt rims and fluted geodes.
     part(p,'rock',tone(trim,.69+rnd()*.5),u+dx*.43,2.76,v+dz*.43,1.76,3.74,1.76,.06,rnd(),.09)
     part(p,'rock',tone(shade,.89+rnd()*.53),u,.24,v,.999,.535+rnd()*.91,.947,.16,rnd()*3,.11)
     if(rnd()<.31){
        const h=.4+rnd()*1.6
        jewel(p,tint,u-dx*.72,.77,v-dz*.72,.43,h,.17)
        jewel(p,glow,u-dx*.798-dz*.25,.68,v-dz*.798+dx*.25,.147,h*.76,-.247,true)
     }
   }
   // Ambient contact strips overlap the first slab, not the paths.
   at(0,.003,.573,2,.01,.83,tone(shade,.94))
   if(rnd()<.16){
      const r=.13+rnd()*.18
      jewel(p,glow,u-dx*.97,3,v-dz*.97,r,r*1.9,.01,true)
   }
 }
 function lintel(edge){
   const p=group(root,edge.x,0,edge.z,atan2(edge.dx,edge.dz))
   p.userData.wall=true
   for(let s of [-1,1]){
     const x=s*2.98
     pillar(p,shade,x,2.38,0,.51,4.97)
     for(let [y,r,h,c] of [[.21,.681,.48,trim],[.52,.59,.14,gold],[3.844,.568,.23,gold],[4.273,.743,.62,shade]])pillar(p,c,x,y,0,r,h)
     if(L===7)box(p,ruby,x,2.2,0,.811,3.11,.811)
     if(L===2||L===6)for(let k=0;k<3;k++){
       jewel(p,k===0?glow:tint,x,.68,s*.336,.249,.8+k*.24,k*.27*s,k===0)
     }
     for(let z of [-1,1])jewel(p,glow,s*2.625,2.648,z*.376,.161,.338,0,true)
     box(p,shade,s*2.43,4.238,0,1.812,.855,.861,0,s*.602)
   }
   box(p,shade,0,4.964,0,7.62,.963,1.56)
   box(p,gold,0,4.605,0,7.55,.172,1.75)
   box(p,trim,0,5.521,0,7.75,.413,1.88)
   if(L===7||L===3){
     box(p,shade,0,5.85,0,8.31,.389,2.069)
     for(let s of [-1,1])box(p,tint,s*3.53,6,0,1.862,.342,2.241,0,s*.319)
   }
   for(let z of [-1,1]){
     box(p,gold,0,4.852,z*.907,1.049,1.049,.25,0,PI/4)
     box(p,tint,0,4.852,z*1.055,.799,.799,.24,0,PI/4)
     jewel(p,glow,0,4.861,z*1.232,.177,.279,0,true)
   }
 }
 for(const e of edges)if(!e.secret&&(large||e.gate))lintel(e)
 const gate=group(root,plan.gate.x,0,plan.gate.z,atan2(plan.gate.dx,plan.gate.dz))
 gate.userData.wall=true
 for(let j=-3;j<=3;j++){
    const x=j*.81
    box(gate,shade,x,2.26,0,.711,4.51,.614)
    for(let s of [-1,1]){
       box(gate,trim,x,2.22,s*.323,.564,4.1,.09)
       box(gate,gold,x,2.22,s*.387,.099,4.34,.051)
       for(let y of [.6,3.84])box(gate,cream,x,y,s*.423,.262,.262,.127,0,.785)
    }
 }
 for(let s of [-1,1]){
    box(gate,tint,0,2.1,s*.447,1.99,1.99,.165,0,PI/4)
    box(gate,gold,0,2.1,s*.537,1.68,1.68,.126,0,PI/4)
    box(gate,ink,0,2.1,s*.633,1.48,1.48,.133,0,PI/4)
    ring(gate,glow,0,2.1,s*.731,.57,true,true)
    jewel(gate,glow,0,2.1,s*.739,.214,.381,0,true)
 }
 const seal=group(root,plan.secret.x,0,plan.secret.z,atan2(plan.secret.dx,plan.secret.dz))
 seal.userData.wall=true
 box(seal,shade,0,3,0,6.1,6.11,.741)
 for(let i=0;i<4;i++)for(let j=-2;j<=2;j++)part(seal,'rock',tone(trim,.64+rnd()*.51),j*1.32,.6+i*1.34,0,1.02,1.27,.843,rnd(),0,rnd()*.363)
 for(let s of [-1,1]){
   for(let j=0;j<7;j++){
      let a=j%2?1:-1
      box(seal,glow,a*.114,.42+j*.674,s*.942,.077,.932,.071,0,.68*a,true)
      if(j===2||j===5)box(seal,glow,.817*a,.68+j*.674,s*.948,1.067,.077,.069,0,.33*a,true)
   }
 }
 const rotors=[]
 const shrine=group(root,0,0,5.671,PI)
 shrine.userData.wall=true
 // A double-sided glow and radial cap mark the way back to daylight.
 for(let i=0;i<7;i++){
    const ang=(i-3)*.43
    box(shrine,i%2?trim:shade,2.295*sin(ang),1.568+2.29*cos(ang),0,1.119,.764,1.327,0,-ang)
 }
 for(let s of [-1,1]){
    pillar(shrine,shade,s*2.35,.948,0,.457,2.118)
    for(let h of [.26,1.49])pillar(shrine,gold,s*2.35,h,0,.517,.237)
    box(shrine,glow,s*2.1,1.193,.384,.126,2.3,.13,0,0,true)
 }
 part(shrine,'gem',glow,0,1.1,0,1.928,2.677,.245,0,0,0,true)
 for(let j=0;j<3;j++)for(let s of [-1,1])
   box(shrine,ink,s*.346,1.23+j*.495,.344,.85,.139,.109,0,s*-.533)
 const note=group(root,-3.34,0,-2.77,.432)
 pillar(note,shade,0,.18,0,1,.347)
 box(note,gold,0,1.447,0,1.26,2.404,.353)
 box(note,tint,0,1.447,.207,1.039,2.203,.102)
 for(let i=0;i<5;i++)box(note,cream,0,.904+i*.249,.272,.529+(i%3)*.11,.072,.038,0,0,true)
 jewel(note,glow,0,2.277,.315,.148,.201,0,true)
 for(const q of Object.values(nodes)){
   const {x,z,name}=q
   const p=chunk(x,z)
   if('SABCXFK'.includes(name))floorMark(p,x,z,name)
   else{
      const b=group(root,x,0,z)
      ring(b,tint,0,.031,0,1.373);ring(b,gold,0,.046,0,.944)
      for(let k=0;k<4;k++)box(b,gold,.777*sin(k*PI/2),.088,.777*cos(k*PI/2),.435,.061,.435,k*PI/2+.785)
   }
   for(let e of edges){
     if(e.a!==q&&e.b!==q||e.secret)continue
     const other=e.a===q?e.b:e.a
     const a=atan2(other.x-x,other.z-z)
     // The line stops at each junction instead of running through the relief.
     for(let s of [-1,1]){
       const r=(Math.abs(e.x-x)+Math.abs(e.z-z)-3.9)/2,m=3.9+r
       box(p,e.gate?gold:shade,x+m*sin(a)+s*1.67*cos(a),.019,z+m*cos(a)-s*1.67*sin(a),.122,.029,r*2,a)
       if('ABCFK'.includes(other.name)){
         const color=other.name==='F'?gold:other.name==='K'?cream:mint
         for(let i=0;i<2;i++)box(p,color,x+(4.6+.75*i)*sin(a)+s*.268*cos(a),.036,z+(4.6+.75*i)*cos(a)-s*.268*sin(a),.188,.041,.759,a-s*.966,0,true)
       }
     }
   }
   const columns=large?4:2
   for(let j=0;j<columns;j++){
     const sx=j%2?1:-1,sz=j<2?-1:1
     const xx=x+sx*(q.w/2-3.25),zz=z+sz*(q.d/2-3.25)
     if(!plan.cell(xx,zz))continue
     if(!large&&name==='S'&&j===0)continue
     const o=group(root,xx,0,zz);o.userData.wall=true
     const h=large?2.676:.915
     const idx=(L+q.name.charCodeAt(0)+j)%2
     pillar(o,shade,0,.242,0,.89,.52)
     pillar(o,gold,0,.568,0,.763,.12)
     pillar(o,tint,0,.68+h*.45,0,.512,h*.92)
     pillar(o,shade,0,h+.525,0,.756,.38)
     pillar(o,gold,0,h+.726,0,.716,.152)
     plan.register({x:xx,z:zz,w:1.413,d:1.413})
     if(L===1||L===5){
       const disc=group(o,0,h+1.492,0,Math.atan2(-sx,-sz))
       ring(disc,gold,0,0,0,.612,true)
       for(let k=0;k<8;k++){
         const a=k*PI/4
         box(disc,tint,.68*sin(a),.68*cos(a),0,.255,.351,.257,0,-a)
       }
       for(let k=0;k<3;k++)box(disc,trim,0,0,0,1.167,.119,.151,0,k*PI/3)
       jewel(disc,glow,0,0,0,.296,.297,0,true);rotors.push([disc,idx?.39:-.39])
     }else if(L===2||L===6){
       for(let k=0;k<6;k++){
          const a=k*Tau/6
          part(o,'tip',k%2?tint:gold,.537*sin(a),h+1.064,.537*cos(a),.309,.826,.338,.842,a,0)
       }
       part(o,'gem',glow,0,h+1.273,0,.398,.583,.398,0,0,0,true)
     }else if(L===3){
       box(o,glow,0,h+1.68,0,.28,1.594,.263,PI/4,0,true)
       box(o,gold,0,h+1.051,0,1.147,.236,.268,PI/4)
       jewel(o,gold,0,h+2.611,0,.263,.469)
     }else if(L===4){
       for(let k=-1;k<=1;k++)jewel(o,k?glow:cream,k*.268,h+1.46,0,.279,k?.819:1.594,-k*.315,true)
     }else {
       part(o,'gem',ruby,0,h+1.42,0,.823,.823,.823,0,0,0,true)
       for(let y of [.932,1.91])pillar(o,gold,0,h+y,0,.658,.104)
       part(o,'cone',ink,0,h+2.5,0,1.307,.848,1.307)
       jewel(o,gold,0,h+3.011,0,.205,.397)
     }
   }
 }
 const sparks=[]
 for(const q of Object.values(nodes))for(let k=0;k<17;k++){
   sparks.push(q.x+(rnd()-.5)*q.w,rnd()*5,q.z+(rnd()-.5)*q.d)
 }
 const motes=new T.BufferGeometry()
 motes.setAttribute('position',new T.Float32BufferAttribute(sparks,3))
 const dust=new T.PointsMaterial({color:glow,transparent:true,depthWrite:false,opacity:.8,size:L===2?.135:.097})
 const flecks=new T.Points(motes,dust);root.add(flecks);resources.add(motes);resources.add(dust)
 const fog=scene.fog,bg=scene.background
 scene.background=new T.Color(sky)
 scene.fog=new T.FogExp2(sky,large?.024:.033)
 // Warm bounce for the character in the neutral indoor light.
 const lamp=new T.PointLight(glow,5.25,9,1.39)
 root.add(lamp)
 function pedestal(q,i){
   const o=group(root,q.x,0,q.z)
   const sigil=group(o,0,1.63,0),active=group(o),rest=group(o)
   pillar(o,ink,0,.281,0,1.21,.529)
   pillar(o,gold,0,.565,0,1.076,.119)
   pillar(o,tint,0,.734,0,.917,.244)
   for(let a=0;a<=i;a++){
     const u=(a-i*.5)*.417
     for(let k=0;k<4;k++){
       const b=k*PI/2
       box(o,cream,1.103*sin(b)+u*cos(b),.295,1.103*cos(b)-u*sin(b),.221,.22,.247,b,.785,true)
     }
   }
   for(let k=0;k<4;k++){
      const a=k*PI/2
      jewel(o,gold,.781*sin(a),.948,.781*cos(a),.169,.352)
      jewel(sigil,cream,.342*sin(a),.021,.342*cos(a),.089,.427,0,true)
   }
   for(let [p,c] of [[active,mint],[rest,gold]]){
     ring(p,c,0,.112,0,1.57,false,true)
     jewel(p,c,0,1.666,0,.387,.772,0,true)
     ring(p,c,0,1.619,0,.691,true,true)
     if(p===active){
       ring(p,glow,0,.119,0,2.1,false,true)
       for(let k=0;k<4;k++)box(p,c,.553*sin(k*PI/2),2.547,.553*cos(k*PI/2),.116,.457,.118,0,0,true)
     }
   }
   plan.register({x:q.x,z:q.z,w:1.473,d:1.473})
   // Each pedestal has a silhouette that matches its rule, visible without a menu.
   const crown=group(o,0,0,0)
   if(L===1){
     for(let k=0;k<1<<i;k++){
       const a=Tau*k/(1<<i)
       jewel(crown,cream,.71*sin(a),2.456,.71*cos(a),.137,.235,0,true)
     }
   }
   if(L===2){
     for(let k=0;k<6;k++){
       const a=Tau*k/6
       part(crown,'tip',k%2?ruby:gold,.72*sin(a),1.422,.72*cos(a),.248,.698,.231,.65,a,0)
     }
   }
   if(L===3){
      box(crown,ink,0,.154,-1.936,.312,.165,2.49)
      box(crown,glow,0,.245,-1.936,.145,.035,2.38,0,0,true)
      for(let s of [-1,1])box(crown,glow,s*.254,.248,-2.945,.128,.039,.738,-s*.77,0,true)
      box(crown,gold,0,.255,-1.07,1.265,.135,.237)
   }
   if(L===4){
     for(let k=0;k<6;k++){
       const a=Tau*k/6
       part(crown,'tip',glow,.977*sin(a),1.479,.977*cos(a),.123,.61,.143,.48,a,0)
     }
   }
   if(L===5){
     for(let k=0;k<12;k++){
       const a=Tau*k/12
       box(crown,tint,1.215*sin(a),.32,1.215*cos(a),.318,.293,.363,a)
     }
     box(crown,glow,0,.171,-1.74,.363,.106,1.556,0,0,true)
     jewel(crown,ruby,0,.265,-2.375,.327,.231,0,true)
   }
   if(L===6)for(let k=0;k<5;k++){
      const a=Tau*k/5
      jewel(crown,mint,1.85*sin(a),.38,1.85*cos(a),.161,.267,0,true)
   }
   if(L===7){
     for(let s of [-1,1]){
       pillar(crown,ruby,s*1.13,1.167,0,.097,2.371)
       box(crown,gold,s*1.242,2.467,0,.89,.128,.274,0,s*.286)
     }
     box(crown,shade,0,2.391,0,2.267,.236,.368)
     box(crown,gold,0,2.486,0,2.267,.076,.38)
   }
   function sync(on,t,v){
     active.visible=on;rest.visible=!on
     rest.rotation.y=active.rotation.y=t*.75+i
     rest.position.y=active.position.y=.04*sin(t*2.3)
     sigil.rotation.y=-t
     crown.rotation.y=L===3?-v*PI/2:L===5?Tau*v/3:L===7?0:t*.433
   }
   return {sync}
 }
 function guardian(q){
   const shell=group(root,q.x,0,q.z)
   const body=group(shell),fists=[]
   pillar(shell,ink,0,.093,0,1.39,.115)
   ring(shell,gold,0,.188,0,1.457)
   part(body,'rock',trim,0,1.807,0,1.007,1.142,.735)
   part(body,'rock',shade,0,3.08,.086,.862,.667,.787)
   box(body,ink,0,3,.733,1.132,.32,.17)
   jewel(body,glow,0,1.861,.784,.343,.48,0,true)
   for(let s of [-1,1]){
      box(body,ruby,s*.275,3.021,.839,.383,.111,.117,0,s*.257,true)
      jewel(body,gold,s*.691,3.686,.183,.249,.757,-s*.428)
      part(body,'rock',tint,s*1.037,2.26,0,.727,.737,.777)
      const fist=group(body,s*1.178,1.468,.424)
      part(fist,'rock',shade,0,0,0,.547,.639,.534)
      pillar(fist,gold,0,.309,0,.571,.169)
      for(let j=-1;j<2;j++)box(fist,trim,j*.291,-.075,.434,.249,.441,.22)
      fists.push(fist)
      part(body,'rock',shade,s*.54,.692,0,.489,.512,.623)
   }
   for(let i=-2;i<=2;i++){
      const a=i*.433
      jewel(body,tint,1.85*sin(a),2.766+1.356*cos(a),-.622,.184,.47,-a)
   }
   const danger=group(shell)
   ring(danger,ruby,0,.155,0,5.835,false,true)
   for(let i=0;i<24;i++)box(danger,ruby,4.751*sin(i*Tau/24),.159,4.751*cos(i*Tau/24),.281,.054,.899,i*Tau/24,0,true)
   return {shell,body,danger,fists}
 }
 function update(dt,t,p,open,broken,burst){
   lamp.position.copy(p);lamp.position.y+=2.897
   for(let [r,k] of rotors)r.rotation.z=t*k
   flecks.position.y=.76*sin(t*.44);flecks.position.x=.74*cos(t*.36)
   flecks.position.z=.751*sin(t*.427)
   gate.position.y=Math.max(-5.01,gate.position.y-(open?dt*6.9:0))
   gate.visible=gate.position.y> -4.74
   seal.visible=!broken
   if(burst>0)seal.position.y=.043*sin(t*37)
   for(let q of chunks.values()){
     for(let o of q.children)if(o.geometry){
       const center=o.geometry.boundingSphere.center
       o.visible=Math.hypot(center.x-p.x,center.z-p.z)<58
     }
   }
 }
 function safeCamera(look,dest){
   camera(look,dest)
   // The sunlit mouth is behind the starting camera. Hide its interior face
   // while it lies between the hero and the eye, leave other perspectives intact.
   shrine.visible=!(look.z<5.7&&dest.z>4.7&&Math.abs(dest.x)<4.4)
 }
 function preload(solved){if(solved)gate.position.y=-5.01}
 function dispose(){scene.background=bg;scene.fog=fog;kit.dispose()}
 return {root,bake,preload,pedestal,guardian,update,camera:safeCamera,dispose}
}
