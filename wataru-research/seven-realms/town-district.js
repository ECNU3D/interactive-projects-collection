import {blueprint} from './town-plans.js'
import {paintDistrict,stage} from './town-venues.js'

const {sin,cos,hypot,max,min,PI,abs}=Math
const tau=PI*2
const civic=['ghost','shop','phone','ancient','castle','tower','factory','palace','railway','train']
const room=(name,n)=>{
 if(/殿|庭|祠|祭|庙|神|道场/.test(name))return 'temple'
 if(/旅|舍|宿|食堂|茶|汤铺|驿馆|客栈|餐厅|饭|膳|浴场/.test(name))return 'inn'
 if(/档|保管|观测|记事|书|录|卷|研究|典藏|旧影|修养|收藏/.test(name))return 'archive'
 if(/馆|站|堂|会|局|台|社|守备|钟楼|宫|机构/.test(name))return 'hall'
 if(/商|铺|店|市集|售|柜|场|行/.test(name))return 'shop'
 if(/修|工|厂|机械|坊|铸|制作|机房|塔/.test(name))return 'workshop'
 return 'home'
}
function seg(x,z,[u,v],[p,q]){
 let dx=p-u,dz=q-v
 let t=max(0,min(1,((x-u)*dx+(z-v)*dz)/max(.0001,dx*dx+dz*dz)))
 return hypot(x-u-dx*t,z-v-dz*t)
}
export function buildDistrict(g,s,kit){
 const {L,land,box,at,beam,batch,ball,cone,obstacles,PRNG,gem,torch}=g
 const {road,roads}=land
 const {shop,monument,cart,sapling,color,section,doors,townPlans,block}=kit
 const rand=PRNG(1960+L*119+s.i*51)
 const plan=blueprint(s),houses=[],reserves=[],stalls=[],trees=[],lights=[],gardens=[]
 const incoming=[]
 for(let r of roads){
   let [first,last]=[r.line[0],r.line[r.line.length-1]]
   let near=p=>hypot(p[0]-s.x,p[1]-s.z)<.1
   let p=near(first)?r.line[13]:near(last)?r.line.at(-14):null
   if(!p)continue
   incoming.push({a:Math.atan2(p[0]-s.x,p[1]-s.z),w:r.width,spoke:r.style==='spoke'})
 }
 // Place the largest set piece on the side where it won't block any pass.
 const enter=incoming.find(q=>q.spoke)?.a||0
 let rot=enter,score=-1e4
 for(let k=-40;k<41;k++){
   const a=enter+k*PI/40
   const d=min(...incoming.map(r=>seg(0,-28,[0,0],[50*sin(r.a-a),50*cos(r.a-a)])-r.w*.5))
   const v=min(22,d)-abs(k)*.25
   if(v>score){score=v;rot=a}
 }
 const on=(x,z)=>[s.x+x*cos(rot)+z*sin(rot),s.z+z*cos(rot)-x*sin(rot)]
 const world=line=>line.map(([x,z])=>on(x,z))
 const drives=incoming.map(q=>[[0,0],[44*sin(q.a-rot),44*cos(q.a-rot)]])
 const nodes=plan.lines.flatMap((line,j)=>line.slice(1).map((b,n)=>[line[n],b,j]))
 const pavement=(x,z)=>min(...nodes.map(([a,b,j])=>seg(x,z,a,b)-(j===0?3.1:2.1)))
 const free=(x,z,r,pad=.25)=>{
    if(hypot(x,z)>52-r||hypot(x,z)<10.87+r||hypot(x,(z+28)*1.08)<13+r)return false
    const [u,v]=on(x,z)
    if(road(u,v).d<r+pad||pavement(x,z)<r+pad)return false
    return !reserves.some(o=>hypot(x-o.x,z-o.z)<r+o.r+pad)
 }
 const [mx,mz]=on(0,-28)
 const hasDoor=civic.includes(s.theme)
 const radius=['castle','ancient','palace','tower','ghost'].includes(s.theme)?1.64:1.21
 const reach=['ghost','shop','phone','railway','train'].includes(s.theme)?2.14:3.42
 let top
 const main=batch('Monument • '+s.name,mx,s.y,mz,()=>{
   at(0,0,0,radius,()=>{top=monument(s,color)})
   if(hasDoor){
     let z=reach*radius+.15
     box(0,1.664,z,2.407,3.316,.66,'#1b2339')
     for(let i of [-1,1]){
       box(i*1.175,1.646,z+.35,.29,3.325,.264,'#f3b34e')
       box(i*.559,1.49,z+.379,1.024,2.987,.16,color)
       box(i*.556,2.045,z+.503,.821,1.023,.125,'#ffdf8c')
       gem(i*.215,1.205,z+.539,.114,.261,.15,'#fffddd')
     }
     box(0,3.308,z+.24,3.41,.289,.972,'#ffecae')
     box(0,.112,z+.256,3.171,.28,1.718,'#956e66')
   }
 })
 main.rotation.y=rot
 const front=reach*radius+1
 const venueId='t'+s.i+'v'
 obstacles.push({x:mx,y:s.y,z:mz,r:hypot(3.75*radius,front),a:rot,h:top*radius,halfW:3.75*radius,halfD:front,mesh:main,doorId:hasDoor?venueId:null})
 if(hasDoor){
    const [x,z]=on(0,-28+front+1.97)
    const name=({ghost:'幽灵钟楼',shop:'雪原便利店',phone:'公共电话馆',castle:'唐纳卡米内殿',ancient:'永昼古塔',palace:'海底正殿',tower:'死亡之塔',factory:'魔神总厂',railway:'天马列车',train:'暗黑机车'})[s.theme]
    doors.push({id:venueId,town:s.i,name,kind:room(name,0),x,y:s.y,z,a:rot,houseX:mx,houseZ:mz,width:7.5*radius,depth:front*2})
 }
 // Assemble each neighbourhood from parallel terraces, branching alleys,
 // winding shore paths and individual houses set back from the carriageway.
 const candidates=[]
 for(let [p,q,j] of nodes){
   let dx=q[0]-p[0],dz=q[1]-p[1],len=hypot(dx,dz)
   if(len<1)continue
   let a=Math.atan2(dx,dz)
   for(let sign of [-1,1]){
     const az=a+sign*PI/2
     for(let d=2;d<=len+1;d+=1.31){
       const k=1.23+.41*rand()
       let gap=(j?2.1:3.1)+4.08*k+rand()*2.2
       let x=p[0]+d*dx/len-gap*sin(az),z=p[1]+d*dz/len-gap*cos(az)
       const w=rand()+(j?0:.6)+.018*(48-hypot(x,z))
       candidates.push({x,z,k,a:az,w})
     }
   }
 }
 candidates.sort((a,b)=>b.w-a.w)
 const reserve=(x,z,r)=>reserves.push({x,z,r})
 const names=plan.names.concat(['巷口小铺','匠人之家','远行客店','灯匠工坊','街边食铺','行会会馆','行脚人家','古物藏室','拾遗小楼','镇外民居'])
 for(let pass=0;pass<3;pass++){
   for(let c of candidates){
     if(houses.length>=plan.count)break
     let {x,z,a}=c,k=pass===0?c.k:pass===1?1.19:1.083
     const r=3.022*k
     if(!free(x,z,r,pass===2?.055:.41))continue
     const dx=x-.993*k*cos(a)+(2.16*k+1.83)*sin(a),dz=z+.993*k*sin(a)+(2.16*k+1.83)*cos(a)
     if(reserves.some(o=>hypot(dx-o.x,dz-o.z)<o.r+1.83)||hypot(dx,dz+28)<13)continue
     const [X,Z]=on(x,z),[u,v]=on(dx,dz)
     const n=houses.length,name=names[n],kind=room(name,n),id='t'+s.i+'h'+n,A=rot+a
     const width=4.63*k,depth=4.32*k,h=(6.148+2.34*kit.floors(s,n,kind))*k
     reserve(x,z,r+.15);reserve(dx,dz,1.86)
     houses.push({x,z,a,k,dx,dz,n,kind})
     const mesh=batch('Roofs • '+name,X,s.y,Z,()=>at(0,0,0,k,()=>shop(s,n,k,false,kind)))
     const trim=batch('Detail • '+name,X,s.y,Z,()=>at(0,0,0,k,()=>shop(s,n,k,true,kind)))
     mesh.rotation.y=trim.rotation.y=A
     kit.chunks.push({mesh:trim,x:X,z:Z,limit:79},{mesh,x:X,z:Z,limit:246})
     obstacles.push({x:X,y:s.y,z:Z,r:hypot(width,depth)*.5,h,a:A,halfW:width/2,halfD:depth/2,doorId:id,mesh,trim})
     doors.push({id,town:s.i,name:s.name+' · '+name,kind,x:u,y:s.y,z:v,a:A,houseX:X,houseZ:Z,width,depth})
   }
   if(houses.length>=plan.count)break
 }
 for(let c of candidates){
   let {x,z,a}=c
   if(stalls.length<min(5,plan.count/3)&&free(x,z,2.08)){
     reserve(x,z,2.16);stalls.push({x,z,a});continue
   }
   if(lights.length<14&&free(x,z,.52,.47)&&rand()<.28){
     reserve(x,z,1.34);lights.push({x,z})
   }
 }
 const sparse=L===3||L===5||L===7
 for(let i=0;i<230&&trees.length<(sparse?18:L===2||s.theme==='ice'?46:29);i++){
   const x=rand()*99-49.5,z=rand()*99-49.5,k=.94+rand()*1.049
   if(!free(x,z,1.35*k))continue
   reserve(x,z,1.58*k);trees.push({x,z,k})
 }
 for(let i=0;i<126&&gardens.length<32;i++){
   const x=rand()*88-44,z=rand()*88-44
   if(free(x,z,.924))gardens.push({x,z})
 }
 const data={...plan,s,rot,on,world,mx,mz,radius,houses,trees,lights,stalls,gardens,drives,incoming,color}
 const pavementMap=paintDistrict(g,data)
 stage(g,data,kit)
 const scene=(name,limit,fn)=>section(name+' • '+s.name,s.x,s.z,limit,()=>at(s.x,s.y,s.z,1,fn,rot))
 scene('Orchards',201,()=>{
   for(let [i,t] of trees.entries()){
      at(t.x,0,t.z,t.k,()=>sapling(s.i),rand()*tau)
      const [x,z]=on(t.x,t.z)
      obstacles.push({x,y:s.y,z,h:4.93*t.k,r:.49*t.k})
   }
 })
 scene('Streetlife',102,()=>{
   let j=0
   for(let t of stalls){
      at(t.x,0,t.z,1,()=>cart(j++,color),t.a)
      const [x,z]=on(t.x,t.z)
      obstacles.push({x,y:s.y,z,h:2.7,r:1.754,a:rot+t.a,halfW:1.5,halfD:.86})
   }
   for(let t of lights){
      torch(t.x,0,t.z,1.18)
      const [x,z]=on(t.x,t.z)
      obstacles.push({x,y:s.y,z,h:3.57,r:.396})
   }
   for(let t of gardens){
      for(let i=0;i<3;i++)ball(t.x+.35*sin(i*2.12),.37,t.z+.37*cos(i*2.12),.497,.49,.51,i===0?color:i===1?'#9fb737':'#42844b')
      for(let i=0;i<4;i++)gem(t.x+.53*sin(i*1.67),.684,t.z+.49*cos(i*1.67),.169,.197,.146,i%2?'#ffce79':'#ffefbf')
   }
 })
 townPlans[s.i]={streets:[...plan.lines,...drives].map(world),name:plan.street,rot,venue:hasDoor?null:[mx,mz],pavementMap,
    trees:trees.map(o=>[...on(o.x,o.z),o.k]),stalls:stalls.map(o=>[...on(o.x,o.z),o.a+rot])}
}

