import * as T from 'three'
// Cloth is fixed to the top cord. The bottom seam has greater freedom and
// individual threads lag behind as gusts move along the line.
export function clothLine(parent,material,n,a,b,color){
 const g=new T.PlaneGeometry(1,1,14,10)
 const p=g.attributes.position
 const rgb=[],tint=new T.Color(color)
 for(let j=0;j<=10;j++)for(let i=0;i<=14;i++){
 const edge=j===10||i===0||i===14||j===0
 const light=(edge?.58:1.3)*(.9+.11*Math.cos(n*34+i+j))
 rgb.push(tint.r*light,tint.g*light,tint.b*light)
 }
 g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 const cloth=new T.Mesh(g,material)
 cloth.position.copy(a);cloth.receiveShadow=cloth.castShadow=true;parent.add(cloth)
 const line=b.clone().sub(a)
 const len=.29+.054*Math.sin(n*8)
 return (time,wind)=>{
 const phase=time*(2.2+2*wind)+n*.81
 for(let j=0;j<=10;j++)for(let i=0;i<=14;i++){
 const k=j*15+i,x=i/14,y=j/10
 const fold=Math.sin(x*13+n+.81*y+phase*.4)
 const l=len*y*(1+.024*Math.cos(18*i+n))
 const angle=.52+.44*wind+.32*Math.sin(phase-2.5*y)+fold*.11
 p.setXYZ(k,x*line.x+l*.23,x*line.y-l*Math.cos(angle),l*Math.sin(angle)+fold*.012*y)
 }
 p.needsUpdate=true;g.computeVertexNormals()
 }
}
// Many small flags as one mesh. Each frame moves a third of them: they are far
// away and thin, and the eye only follows the wave along the line.
export function bunting(parent,material,list){
 const U=8,W=5,per=(U+1)*(W+1),pos=new Float32Array(list.length*per*3),rgb=new Float32Array(pos.length),index=[],tint=new T.Color()
 list.forEach(({n,color},f)=>{
  tint.set(color)
  for(let j=0;j<=W;j++)for(let i=0;i<=U;i++){const k=(f*per+j*(U+1)+i)*3,light=(j===W||!j||i===0||i===U?.72:1.3)*(.9+.11*Math.cos(n*34+i+j));rgb[k]=tint.r*light;rgb[k+1]=tint.g*light;rgb[k+2]=tint.b*light
   if(j<W&&i<U){const a=f*per+j*(U+1)+i,b=a+1,c=a+U+1,d=c+1;index.push(a,c,b,c,d,b)}}
 })
 const g=new T.BufferGeometry(),p=new T.BufferAttribute(pos,3),q=new T.BufferAttribute(new Float32Array(pos.length),3);p.setUsage(T.DynamicDrawUsage);q.setUsage(T.DynamicDrawUsage)
 g.setAttribute('position',p);g.setAttribute('normal',q);g.setAttribute('color',new T.BufferAttribute(rgb,3));g.setAttribute('uv',new T.BufferAttribute(new Float32Array(list.length*per*2),2));g.setIndex(index)
 const mesh=new T.Mesh(g,material);mesh.castShadow=mesh.receiveShadow=true;mesh.frustumCulled=false;parent.add(mesh)
 const at=(f,time,wind,i,j,o)=>{
  const {n,a,b}=list[f],x=i/U,y=j/W,phase=time*(2.2+2*wind)+n*.81,fold=Math.sin(x*13+n+.81*y+phase*.4),l=(.29+.054*Math.sin(n*8))*y*(1+.024*Math.cos(23*i+n)),angle=.52+.44*wind+.32*Math.sin(phase-2.5*y)+fold*.11
  o[0]=a.x+x*(b.x-a.x)+l*.23;o[1]=a.y+x*(b.y-a.y)-l*Math.cos(angle);o[2]=a.z+x*(b.z-a.z)+l*Math.sin(angle)+fold*.012*y
 }
 const o=[0,0,0],N=q.array;let turn=-1
 return (time,wind)=>{
  const first=turn<0;turn=(turn+1)%3
  for(let f=0;f<list.length;f++){
   if(!first&&f%3!==turn)continue
   const s=f*per;for(let j=0;j<=W;j++)for(let i=0;i<=U;i++){at(f,time,wind,i,j,o);const k=(s+j*(U+1)+i)*3;pos[k]=o[0];pos[k+1]=o[1];pos[k+2]=o[2]}
   for(let j=0;j<=W;j++)for(let i=0;i<=U;i++){
    const k=(s+j*(U+1)+i)*3,l=(s+j*(U+1)+Math.max(0,i-1))*3,r=(s+j*(U+1)+Math.min(U,i+1))*3,u=(s+Math.max(0,j-1)*(U+1)+i)*3,d=(s+Math.min(W,j+1)*(U+1)+i)*3
    const ax=pos[r]-pos[l],ay=pos[r+1]-pos[l+1],az=pos[r+2]-pos[l+2],bx=pos[u]-pos[d],by=pos[u+1]-pos[d+1],bz=pos[u+2]-pos[d+2]
    const nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx,m=1/(Math.hypot(nx,ny,nz)||1);N[k]=nx*m;N[k+1]=ny*m;N[k+2]=nz*m
   }
  }
  p.needsUpdate=q.needsUpdate=true
 }
}
