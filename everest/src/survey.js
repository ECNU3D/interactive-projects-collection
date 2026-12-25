import * as T from 'three'
import panels from '../assets/ice-relief.json' with {type:'json'}

// Wrap local survey relief around a game-sized, rounded fracture block.
// Adjacent faces share the exact same displacement at their border.
export function iceScan(index){
 const g=new T.BoxGeometry(2,2,2,14,20,14),p=g.attributes.position
 const samples=panels[index]
 const relief=(a,b)=>samples[Math.round((a+1)*20)*41+Math.round((b+1)*20)]
 const col=[]
 for(let i=0;i<p.count;i++){
 const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
 const wx=x**4,wy=y**4,wz=z**4
 const h=(wx*relief(y,z)+wy*relief(z,x)+wz*relief(x,y))/(wx+wy+wz)
 const f=1-.37*(Math.hypot(x,y,z)-1)+h*.245
 const tilt=[.16,-.25,.1,-.15][index]
 p.setXYZ(i,x*f+tilt*y,y*f-.21*x+tilt*z,z*f+.11*y)
 col.push(1,1,1)
 }
 g.setAttribute('color',new T.Float32BufferAttribute(col,3))
 g.computeVertexNormals()
 return g
}
