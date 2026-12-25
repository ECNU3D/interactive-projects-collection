import {Mesh,BufferGeometry,BufferAttribute,Float32BufferAttribute,DynamicDrawUsage,Vector3,Matrix4,MathUtils} from 'three'
// Ropes that hands really hold. A rope hangs between fixed knots; whoever takes
// it lifts that point, and the two neighbouring stretches follow the hand.
const {clamp,lerp}=MathUtils,{abs,min,max,PI,sin,cos,round}=Math
const ease=t=>t*t*(3-2*t),X=new Vector3(1,0,0)

// knots: [{d,p}] in order of d, the distance along the route.
export function ropeLine(parent,material,knots,{radius=.011,color=[.77,.045,.003],sag=.05,step=.5}={}){
 const from=knots[0].d,to=knots[knots.length-1].d,n=round((to-from)/step)+1,R=8,pos=new Float32Array(n*R*3),nor=new Float32Array(n*R*3),uv=[],col=[],tri=[]
 for(let i=0;i<n;i++)for(let k=0;k<R;k++){uv.push(k/(R-1),i*step);col.push(...color);if(i&&k){const a=i*R+k;tri.push(a-R-1,a-R,a,a,a-1,a-R-1)}}
 const g=new BufferGeometry(),P=new BufferAttribute(pos,3),N=new BufferAttribute(nor,3)
 P.setUsage(DynamicDrawUsage);N.setUsage(DynamicDrawUsage)
 g.setAttribute('position',P);g.setAttribute('normal',N);g.setAttribute('uv',new Float32BufferAttribute(uv,2));g.setAttribute('color',new Float32BufferAttribute(col,3));g.setIndex(tri)
 const mesh=new Mesh(g,material);mesh.castShadow=mesh.receiveShadow=true;mesh.frustumCulled=false;parent.add(mesh)
 const ds=new Float32Array(n),pts=Array.from({length:n},()=>new Vector3()),t=new Vector3(),a=new Vector3(),b=new Vector3(),v=new Vector3()
 let marks=knots.map(k=>({d:k.d,v:new Vector3()}))
 const line={from,to,mesh,
  // The rope at rest.
  at(d,out){
   let i=0;while(i<knots.length-2&&knots[i+1].d<d)i++
   const p=knots[i],q=knots[i+1],u=clamp((d-p.d)/(q.d-p.d),0,1);out.lerpVectors(p.p,q.p,u);out.y-=sag*min(1,(q.d-p.d)/6)*4*u*(1-u);return out
  },
  // The rope with everybody's hands on it.
  point(d,out){
   let i=0;while(i<marks.length-2&&marks[i+1].d<d)i++
   const p=marks[i],q=marks[i+1],u=clamp((d-p.d)/max(1e-4,q.d-p.d),0,1);return line.at(d,out).add(v.lerpVectors(p.v,q.v,u))
  },
  // Distance to the nearest knot, negative when the knot lies further along.
  knot(d){let best=1e9;for(const k of knots)if(abs(d-k.d)<abs(best))best=d-k.d;return best},
  // holds: [{d,p,axis}]. Inside a fist the rope follows the fist.
  draw(holds=[]){
   marks=knots.map(k=>({d:k.d,v:new Vector3()}))
   const pins=[]
   for(const h of holds)for(const e of [-1,1]){
    const d=h.d+e*.045;if(d<=from+.02||d>=to-.02)continue
    const p=h.p.clone();if(h.axis)p.addScaledVector(h.axis,e*.058)
    pins.push(d);marks.push({d,v:p.sub(line.at(d,a))})
   }
   // Behind a fist held high the rope hangs clear of the forearm.
   for(const h of holds)if(h.tail){const d=h.d-h.dir*.32;if(abs(line.knot(d))>.12&&d>from+.1&&d<to-.1){pins.push(d);marks.push({d,v:h.tail.clone().sub(line.at(d,a))})}}
   marks.sort((p,q)=>p.d-q.d)
   for(let i=0;i<n;i++)ds[i]=from+i*step
   pins.sort((p,q)=>p-q);let last=0
   for(const d of pins){let i=round((d-from)/step);if(i<=last)i=last+1;if(i>=n-1)break;ds[i]=d;last=i}
   for(let i=1;i<n;i++)if(ds[i]<ds[i-1])ds[i]=ds[i-1]+.001
   for(let i=0;i<n;i++)line.point(ds[i],pts[i])
   for(let i=0,o=0;i<n;i++){
    t.subVectors(pts[min(n-1,i+1)],pts[max(0,i-1)]).normalize()
    a.copy(X).addScaledVector(t,-t.x).normalize();b.crossVectors(t,a)
    for(let k=0;k<R;k++,o+=3){
     const c=cos(k/(R-1)*2*PI),s=sin(k/(R-1)*2*PI),x=a.x*c+b.x*s,y=a.y*c+b.y*s,z=a.z*c+b.z*s,p=pts[i]
     nor[o]=x;nor[o+1]=y;nor[o+2]=z;pos[o]=p.x+x*radius;pos[o+1]=p.y+y*radius;pos[o+2]=p.z+z*radius
    }
   }
   P.needsUpdate=N.needsUpdate=true
  }}
 line.draw();return line
}

// One hand on a rope. It keeps its place on the rope while the body moves on,
// then loosens, slides ahead along the rope and closes again. It never lets go.
export function ropeHand(){
 const h={on:false,d:0,p:new Vector3(),axis:new Vector3(0,0,-1),u:1,start:0,loose:0},off=new Vector3(),w=new Vector3(),q=new Vector3()
 h.drop=()=>{h.on=false;h.u=1;h.loose=0}
 // d: where the body is. The hand works between lo and hi metres ahead of it.
 // wish(d,out): where this body would like to have the rope at d.
 h.move=(dt,line,{d,dir,lo,hi,time=.34,wish,follow=0})=>{
  const site=x=>{const k=line.knot(x);return clamp(abs(k)<.2?x-k+dir*.21:x,line.from+.1,line.to-.1)}
  const lead=(h.d-d)*dir
  if(!h.on||abs(lead)>1.7){h.on=true;h.u=1;h.d=site(d+dir*(lo+hi)/2);wish(h.d,h.p)}
  else if(h.u>=1&&(lead<lo||lead>hi+.5)){const to=site(d+dir*hi);if((to-h.d)*dir>.12||lead>hi+.5){h.u=0;h.start=h.d;off.copy(h.p).sub(wish(h.d,w))}}
  if(h.u<1){
   h.u=min(1,h.u+dt/time);const k=ease(h.u);h.d=lerp(h.start,site(d+dir*hi),k)
   wish(h.d,h.p).addScaledVector(off,1-k)
  }else if(follow)h.p.lerp(wish(h.d,w),1-Math.exp(-dt*follow))
  h.loose=sin(PI*h.u);line.at(h.d+.5,w).sub(line.at(h.d-.5,q));h.axis.copy(w).normalize();return h
 }
 return h
}

// Turn a fist around a bar. bar: thumb end of the bar, arm: from the fist to the elbow.
const m=new Matrix4(),ex=new Vector3(),ez=new Vector3()
export function wrap(hand,bar,arm){
 ez.copy(arm).addScaledVector(bar,-arm.dot(bar)).normalize();ex.crossVectors(bar,ez);hand.quaternion.setFromRotationMatrix(m.makeBasis(ex,bar,ez))
}
// The open fingers of the pole hand, for the empty mitten as well: both come from the same model.
export function sameFingers(pole,mitten){
 const p=pole.attributes.position,q=mitten.attributes.position,key=(a,i)=>round(a.getX(i)*5000)+','+round(a.getY(i)*5000)+','+round(a.getZ(i)*5000),at=new Map()
 for(let i=0;i<p.count;i++)at.set(key(p,i),i)
 mitten.morphTargetsRelative=pole.morphTargetsRelative
 for(const [name,list] of Object.entries(pole.morphAttributes))mitten.morphAttributes[name]=list.map(a=>{
  const own=mitten.attributes[name],out=new Float32Array(q.count*3)
  for(let i=0;i<q.count;i++){const j=at.get(key(q,i));for(let k=0;k<3;k++)out[3*i+k]=j===undefined?(pole.morphTargetsRelative?0:own.getComponent(i,k)):a.getComponent(j,k)}
  return new Float32BufferAttribute(out,3)
 })
}
const OPEN=[.39,.55,.84,.97,.68]
export function fingers(hand,loose,dt){const w=hand.morphTargetInfluences;if(w)for(let i=0;i<5;i++)w[i]+=(max(.03,loose*OPEN[i])-w[i])*(1-Math.exp(-dt*26))}
