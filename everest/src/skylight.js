// At load time, rasterize the large masses to a half-metre height field.
// For each ground vertex trace 8 horizons. Approximate the missing skylight
// and the diffuse light returned by the surrounding ice or rock.
export function skyBake(positions,width,batches,terrain,indices,ice){
 const W=109,H=410,N=W*H
 const index=(x,z)=>Math.round(x*2+54)+W*Math.round(104-z*2)
 const heights=new Float32Array(N).fill(-1000)
 for(let k=0;k<positions.length;k+=3){
 const i=index(positions[k],positions[k+2])
 if(i>=0&&i<N)heights[i]=Math.max(heights[i],positions[k+1])
 }
 for(const [name,instances] of Object.entries(batches)){
 if(!/Boulder|Calf|Serac|Ledge|Dome/.test(name))continue
 for(const {elements:m} of instances){
 const r=Math.hypot(m[0],m[1],m[2]),h=Math.hypot(m[4],m[5],m[6])
 if(r<.44||Math.abs(m[12])>23)continue
 const center=index(m[12],m[14])
 for(let x=Math.ceil(-1.7*r);x<=1.7*r;x++)for(let z=Math.ceil(-1.7*r);z<=1.7*r;z++){
 const a=1-(x*x+z*z)/(3*r*r),i=center+x+W*z
 if(a>0&&i>=0&&i<N)heights[i]=Math.max(heights[i],m[13]+h*Math.sqrt(a))
 }
 }
 }
 const shade=new Float32Array(positions.length/3)
 for(let k=0;k<shade.length;k++){
 const x=positions[k*3],z=positions[k*3+2]
 if(Math.abs(x)>15||k<width*9||k>=shade.length-width*9)continue
 const i=index(x,z),h=positions[k*3+1]
 for(const dir of [1,-1,W,-W,W+1,-W+1,W-1,-W-1]){
 let slope=0
 for(const j of [1,2,4,7,11,17]){
 const dy=heights[i+j*dir]-h-.22
 slope=Math.max(slope,dy/((Math.abs(dir)===1||Math.abs(dir)===W?.5:.707)*j))
 }
 shade[k]+=slope*slope/(1+slope*slope)*.125
 }
 }
 const c=terrain.attributes.color
 for(let i=0;i<c.count;i++){
 const a=.53*shade[terrain.index?i:indices[i]]
 c.setXYZ(i,c.getX(i)*(1-.74*a),c.getY(i)*(1-(ice?.55:.73)*a),c.getZ(i)*(1-(ice?.38:.71)*a))
 }
}
