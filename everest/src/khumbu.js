import * as T from 'three'
import panels from '../assets/ice-relief.json' with {type:'json'}

// Cut one sheet of ice into neighbouring cells before opening the joints.
// In map space +d runs uphill. Oblique seams follow the local flow.
export function cut(sheet,x,d,u,v){
 const side=([a,b])=>(a-(u+x)/2)*(u-x)+(b-(v+d)/2)*(v-d)
 const out=[]
 for(let i=0;i<sheet.length;i++){
   const a=sheet[i],b=sheet[(i+1)%sheet.length],s=side(a),t=side(b)
   if(s<=0)out.push(a)
   if((s<0&&t>0)||(s>0&&t<0))out.push([a[0]+(b[0]-a[0])*s/(s-t),a[1]+(b[1]-a[1])*s/(s-t)])
 }
 return out
}

// open(x,d): ground that stays free of ice, such as a side pocket.
export function icefall(rng,height,len,open=()=>false){
 const {abs,sin,cos,max,min,PI}=Math,mid=len*.5
 const positions=[],color=[],index=[]
 function vertex(x,y,d,snow,exposure,thickness){
   positions.push(x,y,-d);color.push(snow,exposure,thickness)
   return positions.length/3-1
 }
 for(const sign of [-1,1]){
   const sites=[]
   for(let row=0;row<5;row++){
     const step=[2.5,3.6,4.8,5.2,7][row]
     for(let j=-10;j<len+14;j+=step)sites.push([sign*([2.77,5.32,8.3,12.7,18][row]+rng(-.75,.75)),j+rng(-.4,.4)*step,row])
   }
   const a=sign<0?-21:1.45,b=sign<0?-1.45:21
   for(const [cx,cd,row] of sites){
     let sheet=[[a,-14],[b,-14],[b,len+19],[a,len+19]]
     for(const [x,d] of sites)if((cx-x)**2+(cd-d)**2<340)sheet=cut(sheet,cx,cd,x,d)
     if(sheet.length<3)continue
     const vacant=open(cx,cd),made=positions.length
     const fault=abs(cd-mid)<6.8
     const low=row===0,near=row<2
     const rift=low&&fault
     const phase=rng(0,2*PI),pitch=rng(-.62,.62),tilt=rng(-.73,.73)
     const lip=height(cd),base=lip-(fault?15:2.3)
     const relief=panels[Math.floor(rng(0,4))]
     const peak=lip+(rift?rng(-2.9,1.4):low?.13+rng(0,1)**2*3.3:1.25+row*1.05+rng(-1.5,3.5)+1.62*sin(cd*.42+row+sign)+sign*1.3*cos(.19*cd))
     const shear=rng(-1,1)*(low?.64:1.74)
     const opening=rng(.06,.24)
     // Change the strike with height so the walls converge under the snow lip.
     const strike=phase*2+cd*.17
     const fissure=(f,t)=>Math.exp(-((Math.sin(f*2+strike+.63*t+.11*sin(15*t))/.14)**2))
     const contour=[]
     for(let j=0;j<sheet.length;j++){
       const [x,d]=sheet[j],[u,v]=sheet[(j+1)%sheet.length]
       const n=max(1,Math.ceil(Math.hypot(u-x,v-d)/(near?.23:.82)))
       for(let m=0;m<n;m++)contour.push([x+(u-x)*m/n,d+(v-d)*m/n])
     }
     const crown=(x,d)=>peak+pitch*(x-cx)+tilt*(d-cd)+.17*sin(2.3*x+phase+1.1*d)+.11*cos(d*5.8-x*.9)
     // Displaced fractures, a recessed weathering band, then a snow cornice.
     const rings=near?[0,.14,.22,.34,.4,.48,.55,.62,.68,.72,.76,.8,.86,.89,.92,.951,.962,.978,.989,1,1.012]:[0,.38,.7,.92,.98,1,1.012]
     const n=contour.length
     let first
     for(const t of rings){
       const start=positions.length/3
       contour.forEach(([x,d],j)=>{
         const f=j/n*2*PI
         const scan=relief[Math.round(t*39)*41+Math.round(20+19*cos(f))]
         const split=fissure(f,t)*t*t
         const groove=.113*Math.exp(-((t-.52+.034*cos(4*f+phase))**2)/.0027)+split*.19
         const breakage=scan*.19+.063*sin(12*f+t*8+phase)+.047*sin(f*7+phase+t*19)
         const lipWidth=.117*cos(3*f+strike)+.029*sin(15*f)+.052*sin(5*d+1.7*x)
         const k=(t>1?.62:t===1?.88:t>.978?1+lipWidth:t>.95?.9:1)-opening*t-groove+breakage
            +.026*sin(f*(near?21:7)+sin(7*t+phase))
         let u=cx+(x-cx)*k+shear*t+.24*sin(.9*cd+3*t)+.29*sin(d*.56)
         let v=cd+(d-cd)*k+.38*(x-cx)+.49*t*sin(phase)
         if(low)u=sign*max(1.25+.145*cos(3*v)+.1*sin(v*7+t),sign*u)
         else u=sign*max(1.54,sign*u)
         const y=base+(max(crown(x,d),lip+.08*(rift?-75:1))-base)*t+.14*breakage+(t>=1?.17:0)-split*(rift?.42:.78)
         vertex(u,y,v,t>=1?1:t>.96?.38:0,(.34+.66*t)*(1-.55*split),.22+.65*(1-t))
       })
       if(first!==undefined){
         for(let j=0;j<n;j++){
           const m=(j+1)%n
           index.push(first+j,first+m,start+m,first+j,start+m,start+j)
           // Extrude spalled plates from a facet with a light chipped edge.
           if(near&&t>.34&&t<.99&&sin(j*73.42+strike*7+t*51)>.903){
             const A=first+j,B=first+m,C=start+m,E=start+j
             const v=id=>new T.Vector3().fromArray(positions,id*3)
             const h=v(A),u=v(B),l=v(C),top=v(E)
             const out=u.clone().sub(h).cross(top.clone().sub(h)).normalize()
             const width=u.distanceTo(h)
             if(width>.08&&width<1.4&&h.distanceTo(top)<1.6&&abs(h.x)>1.53){
               const len=min(.22,width*.52)
               const spike=(pt,r,w)=>vertex(sign*max(1.08,sign*(pt.x+out.x*r)),pt.y+out.y*r,-pt.z-out.z*r,w,.64+.33*t,.016+r)
               const P=spike(h.clone().lerp(l,.36),len*.78,.06)
               const Q=spike(u.clone().lerp(l,.71),len,.12)
               const R=spike(top.clone().lerp(l,.23),len*.43,.65)
               index.push(A,B,P,B,Q,P,B,C,Q,C,R,Q,C,E,R,E,A,R,A,P,R,P,Q,R)
             }
           }
         }
       }
       first=start
     }
     const cap=vertex(sign*max(1.42,sign*(cx+shear+.24*sin(.9*cd+3)+.29*sin(cd*.56))),peak+.42,cd+.49*sin(phase),1,1,.12)
     for(let j=0;j<n;j++)index.push(first+j,first+(j+1)%n,cap)
     // The baked light counts every vertex, so a missing block is buried, not left out.
     if(vacant)for(let i=made+1;i<positions.length;i+=3)positions[i]-=90
   }
 }
 const bankStart=index.length
 // Wind-packed shelves cantilever over much darker, coarse-grained ice.
 // Shape both banks in cross section. Keep the lip below the ladder rails.
 for(const side of [-1,1]){
   let last
   for(let j=0;j<=240;j++){
     const x=(j-120)*.0575
     const echo=mid+side*6
     const h=height(mid)
     const ripple=.32*sin(2.3*x+echo)+.12*cos(6.2*x+side)+.045*sin(23*x)+.018*sin(j*37)
     const brittle=.066*sin(4.5*x)+.054*sin(8.4*x+echo)+.019*cos(j*1.7)
     const overhang=.64+.19*sin(2.8*x+echo)+.08*cos(13*x)+.21*abs(sin(4.7*x))
     const notch=.18*abs(sin(1.66*x+side))+.096*cos(9*x)
     const low=-.55-notch-.12*sin(3.6*x)
     const rows=[
       [1.18,-.11,1,1],[.24,.08,1,1],[-overhang*.46,.072,1,1],
       [-overhang*.9,-.036,1,.98],[-overhang,-.16,.76,.86],
       [-overhang+.036,low*.67,.26,.72],[-overhang+.09,low,.11,.61],
       [-overhang*.32,low-.086,.06,.34],[.25,low-.29,0,.135],
       [.14,low-.84,0,.16],[-.26,low-1.13,.03,.28],
       [-.52,low-1.55,.09,.34],[-.24,-3.3,.04,.25],[-.12,-7,0,.12]]
     const row=rows.map(([z,y,c,v],k)=>{
       const b=k<4?brittle*.48:brittle
       const d=echo+side*(z+ripple+.047*cos(k*2+j*.8))
       return vertex(x,h+min(abs(x)<.53?.043:.28,y+b),d,c,v,k<7?.18:.77)
     })
     if(last)for(let k=1;k<row.length;k++){
       const a=last[k-1],b=row[k-1],c=row[k],d=last[k]
       if(side===-1)index.push(a,b,c,a,c,d)
       else index.push(c,b,a,d,c,a)
     }
     last=row
   }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 g.setAttribute('color',new T.Float32BufferAttribute(color,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(positions.length/3*2),2))
 g.userData.bankStart=bankStart
 g.setIndex(index);g.computeVertexNormals()
 return g
}
