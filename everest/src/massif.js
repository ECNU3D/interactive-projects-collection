import Martini from '@mapbox/martini'
// The massif: a 30 m survey (600 x 800 cells), refined to 7.5 m by blender/massif.py.
export const W=600,H=800,K=4,CELL=30/K,LEFT=W*K,DOWN=H*K
// Smooth surface through the survey, the same uniform cubic B-spline as in massif.py.
export function smooth(raw){
 const row=raw.map(v=>v)// Two survey tiles meet between rows 568 and 569; massif.py evens out the step.
 const a=Float32Array.from(row,v=>4000+.1*v),g=[];for(let i=-7;i<=7;i++)g.push(Math.exp(-i*i/(2*2.2*2.2)));const sum=g.reduce((p,q)=>p+q)
 const soft=new Float32Array(W*20)
 for(let y=0;y<20;y++)for(let x=0;x<W;x++){let v=0;for(let i=-7;i<=7;i++)v+=g[i+7]*(4000+.1*raw[(559+y+i)*W+x]);soft[y*W+x]=v/sum}
 for(let y=0;y<20;y++){const f=Math.exp(-((((559+y)-568.5)/2.2)**4));for(let x=0;x<W;x++){const k=(559+y)*W+x;a[k]=a[k]*(1-f)+soft[y*W+x]*f}}
 const B=[0,1,2,3].map(i=>{const u=(i+.5)/K-.5,o=u>=0?0:-1,v=u-o;return [o,(1-v)**3/6,(3*v**3-6*v*v+4)/6,(-3*v**3+3*v*v+3*v+1)/6,v**3/6]})
 const mid=new Float32Array(LEFT*H),out=new Float32Array(LEFT*DOWN)
 for(let y=0;y<H;y++)for(let x=0;x<W;x++)for(let i=0;i<K;i++){
  const [o,p,q,r,s]=B[i],at=j=>a[y*W+Math.max(0,Math.min(W-1,x+o+j))]
  mid[y*LEFT+x*K+i]=p*at(-1)+q*at(0)+r*at(1)+s*at(2)
 }
 for(let y=0;y<H;y++)for(let i=0;i<K;i++){
  const [o,p,q,r,s]=B[i],at=j=>Math.max(0,Math.min(H-1,y+o+j))*LEFT,k0=at(-1),k1=at(0),k2=at(1),k3=at(2),n=(y*K+i)*LEFT
  for(let x=0;x<LEFT;x++)out[n+x]=p*mid[k0+x]+q*mid[k1+x]+r*mid[k2+x]+s*mid[k3+x]
 }
 return out
}
export const SIDE=256,across=Math.ceil(LEFT/SIDE),deep=Math.ceil(DOWN/SIDE)
const martini=new Martini(SIDE+1)
// One square of the surface as triangles, with a skirt that hides the seam to
// neighbours of a different fineness.
export function tileOf(height,i,j){
 const n=SIDE+1,grid=new Float32Array(n*n)
 for(let y=0;y<n;y++){const row=Math.min(DOWN-1,j*SIDE+y)*LEFT;for(let x=0;x<n;x++)grid[y*n+x]=height[row+Math.min(LEFT-1,i*SIDE+x)]}
 const tile=martini.createTile(grid)
 return error=>{
  const {vertices:v,triangles:f}=tile.getMesh(error),count=v.length/2,edge=[[],[],[],[]],pos=[],faces=[]
  const put=(x,y,drop)=>pos.push((Math.min(LEFT-1,i*SIDE+x)+.5)*CELL,grid[y*n+x]-drop,(Math.min(DOWN-1,j*SIDE+y)+.5)*CELL)
  for(let k=0;k<count;k++){const x=v[2*k],y=v[2*k+1];put(x,y,0);if(!x)edge[0].push([y,k]);if(x===SIDE)edge[1].push([y,k]);if(!y)edge[2].push([x,k]);if(y===SIDE)edge[3].push([x,k])}
  for(const q of f)faces.push(q)
  for(const e of edge){e.sort((a,b)=>a[0]-b[0]);e.forEach(([,k],m)=>{put(v[2*k],v[2*k+1],error*2.5+6);const b=pos.length/3-1;if(m){const l=e[m-1][1];faces.push(l,k,b,l,b,b-1)}})}
  return {points:new Float32Array(pos),faces:new Uint32Array(faces),own:f.length}
 }
}
