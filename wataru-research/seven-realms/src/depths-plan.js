// The letters label rooms, never pixels. Orthogonal neighbours share a walkable passage.
// S is the entrance, F the locked vault, X the hidden chamber, K the side cache.
const layouts=[
  [['..F.','KMBX','.AS.'], ['...F..','.AKMCX','.U.BV.','.WYS..']],
  [['..X.','FAMB','.KS.'], ['..X..','FKUAC','..M.V','.WBYZ','.S...']],
  [['.K.F','XAMU','..SB'], ['..F..','.CAMK','.U.VZ','XBWSY']],
  [['F..X','ABMK','.US.'], ['.X..F','AK.BM','UVWC.','.Y.Z.','.S...']],
  [['.F..','KAMB','..SU','...X'], ['X.K.F','CUMVA','..B.Y','.WSZ.']],
  [['.X..','FBAM','.KUS'], ['.F...','VMK.X','B.CAU','YW.Z.','.S...']],
  [['..F..','XAUBK','.MS..'], ['...F..','XK.CVA','.BMY.U','..WSZ.']]
]
export const depthNames=[null,
  {cave:'光狮岩窟',dungeon:'倾斜天秤殿'},
  {cave:'萤火根穴',dungeon:'凤凰熔心炉'},
  {cave:'圣林沙窟',dungeon:'万年剑冢'},
  {cave:'月影冰洞',dungeon:'遗忘镜宫'},
  {cave:'锈脉矿坑',dungeon:'死亡塔地轴'},
  {cave:'鲸歌海蚀洞',dungeon:'沉没星祠'},
  {cave:'勾玉幽穴',dungeon:'善心封印殿'}
]
// Dark stone, bevel, paving, gilding, glow, accent, distance fog.
export const palette=[
 [0x594042,0x90614a,0xb38a62,0xf9c049,0xffdd8a,0xc74337,0x302032],
 [0x423246,0x86503c,0xac7854,0xff9945,0xffed74,0x60b777,0x301627],
 [0x484154,0xab7760,0xc5a177,0xeca94d,0x76edef,0x227897,0x37253c],
 [0x3e4f86,0x708cbe,0x83a7cb,0xb3e7ff,0xd3ffff,0x6768bd,0x192858],
 [0x263549,0x546278,0x667888,0xdb934b,0x65f2db,0x05778a,0x132539],
 [0x234360,0x3e7288,0x63979d,0xf5b27a,0x86fefb,0xe05d69,0x0f274b],
 [0x412843,0x835061,0x957177,0xeeb451,0xffebab,0xbd2f39,0x2b142f]
]
export function seeded(value){
 let seed=value>>>0
 return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
}
export const pitch=2
const hash=(i,j)=>i*4096+j
const abs=Math.abs, round=Math.round
export function makePlan(level,large){
 const rows=layouts[level-1][large?1:0]
 const rand=seeded(13513*level+(large?193:71)),stride=large?28:22
 const nodes={},cells=new Map(),walls=[],edges=[]
 const codeOf=(x,z)=>hash(round(x/pitch),round(z/pitch))
 const fill=(x,z,node,hidden=false)=>{
   const k=codeOf(x,z)
   if(!cells.has(k))cells.set(k,{x,z,node,hidden})
 }
 for(const [j,line] of rows.entries())for(let i=0;i<line.length;i++){
   const name=line[i];if(name==='.')continue
   nodes[name]={name,x:i*stride,z:j*stride,links:[]}
 }
 const sx=nodes.S.x,sz=nodes.S.z
 for(const q of Object.values(nodes)){
   q.x-=sx;q.z-=sz
   const big=q.name==='F',r=large?big?5:4:3
   const rx=r+(large&&!big&&rand()>.6?1:0)
   const rz=r+(large&&!big&&rand()>.6?1:0)
   // Faceted cave walls and buttressed chambers. The room axes stay clear for crossings.
   for(let i=-rx;i<=rx;i++)for(let j=-rz;j<=rz;j++){
     if(abs(i)>1&&abs(j)>1){
       if(!large&&(i*i+j*j>16||rand()<.22&&abs(i)+abs(j)>4))continue
       if(large&&abs(i)+abs(j)>=rx+rz-((level+q.name.charCodeAt(0))%3))continue
     }
     fill(q.x+i*pitch,q.z+j*pitch,q.name,q.name==='X')
   }
   q.w=(rx*2+1)*pitch;q.d=(rz*2+1)*pitch
 }
 for(const a of Object.values(nodes))for(const b of Object.values(nodes)){
   let dx=b.x-a.x,dz=b.z-a.z
   if(!(dx===stride&&dz===0||dz===stride&&dx===0))continue
   const key=a.name+b.name,gate=key.includes('F'),secret=key.includes('X')
   if((gate&&nodes.F.links.length)||(secret&&nodes.X.links.length))continue
   dx/=stride;dz/=stride
   const x=(a.x+b.x)*.5,z=(a.z+b.z)*.5
   const edge={a,b,x,z,dx,dz,gate,secret}
   edges.push(edge);a.links.push(b);b.links.push(a)
   for(let t=0;t<=stride;t+=pitch)for(let p=-1;p<=1;p++){
     const hidden=secret&&(a.name==='X'?t<stride/2:t>stride/2)
     fill(a.x+t*dx+p*pitch*dz,a.z+t*dz-p*pitch*dx,null,hidden)
   }
 }
 // Each occupied tile contributes only external edges, so corners and diagonal
 // approaches are handled identically by rendering, minimap and collision.
 const bins=new Map()
 function register(o){
   const pad=1.5
   for(let i=Math.floor((o.x-o.w*.5-pad)/6);i<=Math.floor((o.x+o.w*.5+pad)/6);i++){
     for(let j=Math.floor((o.z-o.d*.5-pad)/6);j<=Math.floor((o.z+o.d*.5+pad)/6);j++){
        const k=hash(i,j);if(!bins.has(k))bins.set(k,[]);bins.get(k).push(o)
     }
   }
 }
 const wallAt=(p)=>bins.get(hash(Math.floor(p.x/6),Math.floor(p.z/6)))||[]
 for(let c of cells.values()){
   const {x,z,hidden}=c
   for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
     if(cells.has(codeOf(x+pitch*dx,z+pitch*dz)))continue
     const o={x:x+dx,z:z+dz,w:dx?.032:2,d:dz?.032:2,dx,dz,hidden}
     walls.push(o)
     const block={x:x+2*dx,z:z+2*dz,w:2,d:2}
     register(block)
   }
 }
 const gate=edges.find(e=>e.gate),secret=edges.find(e=>e.secret)
 for(let e of [gate,secret]){
   e.w=e.dx?.9:6.08;e.d=e.dx?6.08:.9
   register(e)
 }
 const xs=Object.values(nodes).map(q=>q.x),zs=Object.values(nodes).map(q=>q.z)
 const bounds={minX:Math.min(...xs)-14,minZ:Math.min(...zs)-14,maxX:Math.max(...xs)+14,maxZ:Math.max(...zs)+14}
 function confine(p,r=.48){
   for(let k=0;k<3;k++){
     let moved=false
     for(const o of wallAt(p)){
       if(o.open)continue
       const hw=o.w*.5,hd=o.d*.5,x=p.x-o.x,z=p.z-o.z
       if(abs(x)>hw+r||abs(z)>hd+r)continue
       const a=x-Math.max(-hw,Math.min(hw,x)),b=z-Math.max(-hd,Math.min(hd,z)),d2=a*a+b*b
       if(d2>=r*r)continue
       if(d2<1e-9){
         if(hw-abs(x)<hd-abs(z))p.x=o.x+(x<0?-1:1)*(hw+r)
         else p.z=o.z+(z<0?-1:1)*(hd+r)
       }else {
         const k=r/Math.sqrt(d2)-1
         p.x+=k*a;p.z+=k*b
       }
       moved=true
     }
     if(!moved)break
   }
   return p
 }
 // Run-length rows preserve the chipped edges of the floor without exposing
 // the hidden wing. Map generation is required only on a seal change.
 function chart(broken,solved){
    const grouped=new Map(),rooms=[]
    for(const c of cells.values()){
      if(!broken&&c.hidden)continue
      if(!grouped.has(c.z))grouped.set(c.z,[])
      grouped.get(c.z).push(c.x)
    }
    for(const [z,line] of grouped){
      line.sort((a,b)=>a-b)
      let a=line[0]
      for(let i=0;i<line.length;i++)if(line[i+1]!==line[i]+2){
        rooms.push({x:(a+line[i])*.5,z,w:line[i]-a+2,d:2});a=line[i+1]
      }
    }
    const marks=walls.filter(w=>broken||!w.hidden)
    for(const e of [gate,secret])if(e.secret?!broken:!solved)marks.push({x:e.x,z:e.z,w:e.w,d:e.d})
    return {...bounds,rooms,walls:marks}
 }
 return {level,large,nodes,cells,walls,gate,secret,edges,confine,register,chart,wallAt,bounds,
    cell(x,z){return cells.get(codeOf(x,z))}}
}
