// Broad phase for field actors. A building uses its rotated footprint, not its bounding circle.
export function indexObstacles(items){
 const bins=new Map(),cell=24,bin=(i,j)=>i*256+j
 for(let q of items){
    q.s=Math.sin(q.a||0);q.c=Math.cos(q.a||0)
    let r=q.r+13
    for(let x=Math.floor((q.x-r)/cell);x<=Math.floor((q.x+r)/cell);x++)
     for(let z=Math.floor((q.z-r)/cell);z<=Math.floor((q.z+r)/cell);z++){
       let id=bin(x,z)
       if(!bins.has(id))bins.set(id,[])
       bins.get(id).push(q)
     }
 }
 return p=>bins.get(bin(Math.floor(p.x/cell),Math.floor(p.z/cell)))||[]
}
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x))
export function pushOut(p,o,r=.5){
 let dx=p.x-o.x,dz=p.z-o.z
 if(o.halfW){
    const c=o.c,s=o.s,x=dx*c-dz*s,z=dx*s+dz*c,w=o.halfW,d=o.halfD
    let a=x-clamp(x,-w,w),b=z-clamp(z,-d,d),gap=Math.hypot(a,b)
    if(gap>=r)return
    if(gap>.00001){let k=r/gap-1;a*=k;b*=k}
    else if(w-Math.abs(x)<d-Math.abs(z))a=(x<0?-1:1)*(w+r)-x
    else b=(z<0?-1:1)*(d+r)-z
    p.x+=c*a+s*b;p.z+=c*b-s*a
 }else{
    let len=Math.hypot(dx,dz)
    if(len<r+o.r){if(len<.00001){p.z+=r+o.r;return}
       let k=(r+o.r)/len-1;p.x+=k*dx;p.z+=k*dz}
 }
}
// Stop the chase camera before it enters an opaque facade.
export function wallHit(p,d,o){
 const ox=p.x-o.x,oz=p.z-o.z,vx=d.x-p.x,vz=d.z-p.z,c=o.c,s=o.s
 const x=ox*c-oz*s,z=ox*s+oz*c,u=vx*c-vz*s||1e-6,v=vx*s+vz*c||1e-6
 const a=(-o.halfW-.26-x)/u,b=(o.halfW+.26-x)/u,l=(-o.halfD-.26-z)/v,h=(o.halfD+.26-z)/v
 let near=Math.max(Math.min(a,b),Math.min(l,h)),far=Math.min(Math.max(a,b),Math.max(l,h))
 if(near>=0&&near<1&&near<=far&&p.y+(d.y-p.y)*near<(o.y||0)+o.h+.17)return near
 return 1
}
