import {meadow} from './terrain-meadow.js'
import * as T from 'three'
const {sin,cos,PI,sqrt,abs,hypot,floor,max,min,atan2}=Math
// Wilderness links the larger settlements. Tree and landmark footprints are
// reserved while the route atlas is still writable so casting shadows, the
// collision grid and the minimap all use the same world-space coordinates.
export function hinterland({land,L,pal,obstacles,PRNG,swayFrom=()=>{},batch,tri,box,cone,beam,ball,gem,at,palm,crystals,bloom,balloon,root,objs,breeze}){
 const {ground:g,road,townNear,shadow,roads,peaks,stream,canal}=land
 const [,,,grass,shade,light,sand,soil,rock,teal,red,gold,cream]=pal
 const rng=PRNG(42913+6431*L),pick=a=>a[floor(rng()*a.length)]
 const ink='#42344c',wood='#86512f',ice='#ecfeff',coral='#ff736c'
 const chunks=new Map(),patches=[],strip=[]
 const trailInk=L===5?'#375375':wood
 const flight=peaks[3],length=hypot(flight.x,flight.z),ax=flight.x/length,az=flight.z/length
 const underWing=(x,z)=>{
   const u=flight.x-x,v=flight.z-z,d=ax*u+az*v
   return d>-12&&d<137&&abs(u*az-v*ax)<25
 }
 function free(x,z,r){
   const d=x*x+z*z
   if(d<(54+r)**2||d>(609-r)**2||z<-504&&abs(x)<23+r||underWing(x,z))return false
   if(townNear(x,z)[0]<58+r||road(x,z).d<r+1.21||peaks.some(p=>(p.x-x)**2+(p.z-z)**2<(14+r)**2))return false
   return true
 }
 function chunk(x,z,fn){
   let a=floor(x/149),b=floor(z/149),key=a*32+b
   if(!chunks.has(key))chunks.set(key,{x:(a+.5)*149,z:(b+.5)*149,forms:[]})
   chunks.get(key).forms.push(fn)
 }
 function protect(x,z,r,h){
   let p={x,z,r,y:g(x,z),h}
   obstacles.push(p);return p
 }
 function gradient(x,z,y=g(x,z)){return max(abs(g(x+1,z)-y),abs(g(x,z-1)-y))}
 // White stone mileposts, red streamers and grouped river crossings.
 batch('Trade routes',0,0,0,()=>{
  for(const {line,width,style} of roads){
   let bridge=0
   const v=width*.5
   for(let i=1;i<line.length;i++){
     const [x,z]=line[i],[a,b]=line[i-1],dx=x-a,dz=z-b
     if(x*x+z*z<55*55||townNear(x,z)[0]<62||z<-579&&abs(x)<31)continue
     let len=hypot(dx,dz),dir=atan2(dx,dz),c=cos(dir),s=sin(dir)
     let crossed=stream(x,z)<canal*1.5+5
     if(crossed){
       bridge++
       for(let side of [-1,1]){
         const ux=side*c*(v+.23),uz=-side*s*(v+.23),u=x+ux,w=z+uz
         const h=g(u,w)
         if(road(x+1.6*ux,z+1.6*uz).d<.49)continue
         if(i%2===1){
            box(u,h+.37,w,.31,1.77,.31,trailInk,0,dir)
            box(u,h+1.3,w,.49,.177,.49,L===7?gold:cream,0,dir)
            if(i%4===3)gem(u,h+1.622,w,.304,.38,.304,L===4?'#a3f5ff':gold)
         }
         const ah=g(a+ux,b+uz)
         for(let amt of [.33,.95])beam([u,h+amt,w],[a+ux,ah+amt,b+uz],.082,amt===.95?red:trailInk,5)
       }
       if(i%2===0){
          const y=g(x,z)
          for(let a=-3;a<=3;a++){
            const xx=x+c*a*.88,zz=z-s*a*.88
            const yy=g(xx,zz)
            if(abs(yy-y)>.4)continue
            box(xx,yy-.067,zz,.816,.182,.279,a%2?soil:trailInk,0,dir)
          }
       }
     }else if(i%17===5){
       const side=i%2?1:-1,u=x+c*(v+1.12)*side,w=z-s*(v+1.12)*side
       if(!free(u,w,0)&&road(u,w).d<.4)continue
       const h=g(u,w),height=style==='spoke'?3.61:2.56
       box(u,h+.43,w,.633,1.04,.633,rock,0,dir)
       box(u,h+height*.5,w,.153,height,.157,ink,0,dir)
       gem(u,h+height,w,.282,.36,.282,gold)
       const top=[u,h+height-.28,w],fly=[u+c*1.36*side,h+height-.83,w-s*1.36*side]
       tri(top,fly,[u,h+height-1.43,w],style==='spoke'?red:teal)
       tri([u,h+height-.64,w],[u+c*.78*side,h+height-.837,w-s*.78*side],[u,h+height-1.04,w],cream)
     }
   }
  }
 })
 // An interrupted procession of old viaducts, eroded mesas, fractured ice
 // needles and fallen shrines makes the mountain passes readable from afar.
 function stacks(x,z,k,choice){
   const h=g(x,z)
   let height=7+choice*4
   const pad=L===2?2.6:L===3||L===1?4.5:2.8
   protect(x,z,pad*k,height*k);shadow(x,z,(pad+2)*k)
   chunk(x,z,()=>at(x,h,z,k,()=>{
     if(L===2){
       cone(0,3.7,0,2.23,10,.94,wood,8)
       for(let i=0;i<7;i++){
          const a=6.28*i/7
          ball(2.53*sin(a),7.6+sin(a*3),2.53*cos(a),3.81,2.71,3.91,i%2?'#2d9476':'#86c342',a)
       }
       ball(0,9,0,5.55,4.23,5.33,'#a7df4f')
       if(choice>0)bloom(0,12.55,0,2.41)
     }else if(L===5){
       cone(0,1,0,3.14,5.19,2.74,ink,7)
       cone(0,height/2,0,2.14,height,1.65,rock,8)
       for(let a of [3.3,height-.5,height-2]){
          cone(0,a,0,2.13,.32,2.14,a===3.3?gold:'#20e7e2',8)
       }
       box(.66,height/2,1.89,1.4,.74*height,.33,ink)
       for(let i=0;i<6;i++)box(.65,4.3+.58*i,2.09,.84,.195,.142,gold)
     }else if(L===4||L===6){
       crystals(0,0,3.1+choice,L===4)
       ball(0,0,0,3.3,2.31,3.42,L===4?ice:'#f88381')
     }else if(L===7){
       for(let i=0;i<7;i++){
         const w=3.25-i*.186
         cone(.26*sin(i*2),i*1.53-.75,0,w,1.63,w*.91,i%3===1?gold:rock,8,.046*sin(i*1.6))
       }
       gem(0,9.772,0,1.39,2.9,1.48,'#35e9e3')
     }else{
       for(let i=0;i<5;i++){
          let y=i*height*.24,w=4.726-.31*i
          cone(.45*sin(i),y-.21,0,w,height*.266,w*.926,i%2?rock:'#dd784f',7,.06*sin(i*5),.336)
          cone(.42*sin(i),y+1,0,w+.13,.624,w*.973,i%2?gold:'#f2a264',7,0,.336)
       }
       cone(0,height*1.086,0,3.61,.38,3.727,L===1?grass:sand,7)
     }
   }))
 }
 const copses=[]
 for(let i=0;i<185;i++){
    const x=rng()*1198-599,z=rng()*1198-599
    if(!free(x,z,11)||g(x,z)<-.25||gradient(x,z)>.52)continue
    if(copses.some(o=>(o.x-x)**2+(o.z-z)**2<39*39))continue
    copses.push({x,z})
    if(i%4!==0)continue
    stacks(x,z,1.41+rng()*.88,i%3)
 }
 const thickets=[]
 function sapling(x,z,k){
   const y=g(x,z)
   if(!free(x,z,1.38*k)||y<-.29||gradient(x,z,y)>.6)return
   if(thickets.some(o=>(o.x-x)**2+(o.z-z)**2<3.05*3.05))return
   thickets.push({x,z})
   const c=rng(),dry=L===3&&c<.66
   const r=L===4?.63:dry?.42:.38
   const trunk=protect(x,z,r*k,k*(L===5?4.22:L===6?4.2:5.2));trunk.tree=k;shadow(x,z,k*(dry?1.42:2.64))
   chunk(x,z,()=>{swayFrom(y,k*5.2,x,z);at(x,y,z,k,()=>{
     if(L===6||L===3&&!dry)palm(0,0,1.21)
     else if(dry){
       box(0,1.364,0,.64,3.34,.656,'#51a673')
       for(let s of [-1,1]){
         box(.616*s,1.615+.32*s,0,.818,.381,.471,'#51a673')
         box(.786*s,1.949+.32*s,0,.41,1.055,.441,'#6fb95a')
       }
       ball(0,3.1,0,.43,.33,.41,c<.34?red:'#eb78a6')
     }else if(L===4||L===2&&c<.245){
       cone(0,1.01,0,.224,2.69,.15,wood,5)
       for(let j=0;j<3;j++){
         const w=1.776-.31*j
         cone(0,2.247+1.29*j,0,w,2.61,.04,j%2?teal:'#3b8271',6)
         if(L===4)cone(0,2.447+1.29*j,0,w*.935,2.349,.042,ice,6)
       }
     }else if(L===5){
       cone(0,1.02,0,1.171,3.1,.739,rock,7)
       cone(0,2.321,0,.77,.624,.772,'#394f71',7)
       gem(0,3.46,0,.59,1.34,.54,c<.5?'#70e6fb':gold)
     }else{
       cone(0,1.19,0,.308,3.321,.123,wood,6,.048)
       const leaves=L===7?['#ad477c','#d84675','#ffc8b8','#fb7894']:L===2?['#1e877b','#66b047','#94d93e','#53c699']:['#3f863c','#75b843','#a2d93c','#75bc35']
       ball(0,2.811,0,2.028,1.524,1.911,leaves[0])
       for(let i=0;i<3;i++){
          const a=2.094*i+c*5
          ball(.99*sin(a),3.281+i*.46,.983*cos(a),1.33,1.225,1.617,leaves[1+i],-.138+i*.121)
       }
     }
   },c*6.28);swayFrom(null)})
 }
 for(let n=0;n<1200;n++){
   const {x,z}=copses[n%copses.length],k=1.17+1.48*rng()
   sapling(x+(rng()-.5)*66,z+(rng()-.5)*66,k)
 }
 // Smaller clumps along the roads break the skyline from foot level.
 for(let {line,width} of roads)for(let i=3;i<line.length;i+=3){
   let [x,z]=line[i],[a,b]=line[i-1],d=hypot(x-a,z-b),s=(rng()<.5?1:-1)*(5+width*.5+rng()*15)
   sapling(x+s*(z-b)/d,z-s*(x-a)/d,.96+rng()*1.1)
 }
 const rocks=[]
 for(let i=0;i<1540;i++){
   const x=rng()*1200-600,z=rng()*1200-600,s=.31+rng()**3*2.1
   if(!free(x,z,1.3*s)||g(x,z)<-.41)continue
   const y=g(x,z),shore=stream(x,z)<canal*1.85+5
   if(s>1.49)protect(x,z,s*.927,s)
   const c=shore?(L===6?coral:rock):s<.91?shade:rock
   if(s>1)shadow(x,z,s*1.56)
   chunk(x,z,()=>{
      ball(x,y+.33*s,z,1.16*s,.872*s,1.086*s,c,(s-1)*.23)
      gem(x+.72*s,y+.378*s,z-.596*s,.736*s,.776*s,.522*s,s>1?soil:light)
   })
 }
 for(let {x,z,forms} of chunks.values()){
   let mesh=batch('Forest',0,0,0,()=>{for(let draw of forms)draw()})
   patches.push({x,z,mesh})
 }
 const grassland=meadow({L,root,objs,land,breeze,PRNG})
 function update(t,p){
   const x=p?.x||0,z=p?.z||0
   grassland.update(x,z)
   for(let a of patches)a.mesh.visible=(x-a.x)**2+(z-a.z)**2<661*661
 }
 return {update}
}
