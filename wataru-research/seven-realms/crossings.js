import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {depthNames} from './depths-plan.js'
const dist=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z),PI=Math.PI
const paint=[0,0xffa549,0x91df68,0xf6c358,0x8df7ff,0xfa7d4e,0x3adaca,0xfb5a70]
export function crossings(scene,field,api,locals){
 const {world,ground,rec,posts,level,bag}=field
 const {player,P,save,sound,project,say,announce,enter,label}=api
 const doors=world.doors||[],paths=world.roads.filter(q=>q.style==='spoke')
 const at=(x,z)=>new T.Vector3(x,ground(x,z),z)
 const routes=[],outposts=[],entrances=[...doors],marks=[]
 const root=new T.Group();scene.add(root)
 for(const s of posts){
    const a=doors.filter(q=>q.town===s.i)
    const suite=a.find(q=>q.kind==='archive')||a.find(q=>q.kind==='temple')||a[1]||a[0]
    if(suite)suite.hiddenSuite=true
 }
 function marker(q,txt,h,r){
    const el=label('<span>'+txt+'</span>','host');el.hidden=true
    marks.push({q,el,h,r})
 }
 function point(path,f){
    const [x,z]=path.line[Math.min(path.line.length-1,Math.floor(path.line.length*f))];return at(x,z)
 }
 function site(path,frac,i){
   let best=-Infinity,spot
   for(let j=0;j<96;j++){
     const p=point(path,frac+Math.sin(j*1.394)*.143),sign=j%2?1:-1
     const a=Math.atan2(p.x,p.z)+PI*.5*sign+.57*Math.sin(j*.73)
     const rad=16+(j*2.271)%23
     const x=p.x+rad*Math.sin(a),z=p.z+rad*Math.cos(a),v=at(x,z)
     if(v.y<0||posts.some(q=>dist(q,v)<62)||routes.some(q=>dist(q,v)<76)||Math.abs(x)<16)continue
     let clear=17,slope=0
     for(const o of world.obstacles)if(Math.abs(o.x-x)<21+o.r)clear=Math.min(clear,dist(o,v)-o.r)
     if(clear<4.5)continue
     for(const p of world.roads)for(const [u,w]of p.line)if(Math.abs(u-x)<19)clear=Math.min(clear,Math.hypot(u-x,w-z)-p.width/2)
     let angle=Math.atan2(p.x-x,p.z-z)
     for(let k of [-1,0,1]){
       let u=x+k*4*Math.cos(angle),w=z-k*4*Math.sin(angle)
       slope+=Math.abs(v.y-ground(u+2*Math.sin(angle),w+2*Math.cos(angle)))
     }
     const lift=ground(x-9*Math.sin(angle),z-9*Math.cos(angle))-v.y
     const score=Math.min(11,clear)-slope*2+Math.min(5,lift)*.72
     if(score>best){best=score;spot={...v,a:angle}}
   }
   if(spot)return spot
   let v=point(path,frac)
   return {...at(v.x+13,v.z),a:-PI/2}
 }
 function build(q,type){
    const cave=type===0,keep=type===1,geo=[],gold=0xf7cc72,t=paint[level],jade=0x215566,rock=level===4?0x6889a7:level===3?0x986238:0x534959
    function mesh(g,col,x,y,z,rz=0,ry=0){
       let a=g.index?g.toNonIndexed():g;if(a!==g)g.dispose()
       a.deleteAttribute('uv');a.rotateZ(rz);a.rotateY(ry);a.translate(x,y,z)
       let colors=new Float32Array(a.attributes.position.count*3),c=new T.Color(col)
       for(let i=0;i<colors.length;i+=3)c.toArray(colors,i)
       a.setAttribute('color',new T.BufferAttribute(colors,3));geo.push(a)
    }
    const b=(x,y,z,w,h,d,col,rz=0)=>mesh(new T.BoxGeometry(w,h,d),col,x,y,z,rz)
    const gem=(x,y,z,r,h,c)=>mesh(new T.OctahedronGeometry(1).scale(r,h,r),c,x,y,z)
    if(cave){
       for(let i=-3;i<=3;i++){
         const a=i*.476
         mesh(new T.DodecahedronGeometry(1).scale(2.7,3.46+.68*Math.cos(i*9),3.6),i%2?rock:0x83736b,5.7*Math.sin(a),5.86*Math.cos(a)-.31,-5.32,-a,.243*i)
       }
       mesh(new T.DodecahedronGeometry(1).scale(8.5,7.42,6.75),rock,0,.34,-9)
       for(let j of [-1,1])for(let i=0;i<4;i++)gem((3.13+.76*i)*j,.65,-1.77+i*.18,.55,1.19+i*.47,i%2?0x9ceafb:t)
    }else if(keep){
       b(0,2.4,-6.2,13,7.7,7,rock);b(0,6.8,-6,14.7,.88,8.42,jade)
       for(let k=0;k<3;k++){b(0,7.57+k*.89,-6,12-2.52*k,.97,7.34-k*1.51,rock);b(0,7.83+k*.89,-6,12.45-2.52*k,.16,7.62-k*1.51,gold)}
       gem(0,11.21,-6,1.28,2.14,t)
       for(let j of [-1,1])for(let k of [3.36,5.59]){
         b(j*k,2.76,-2.65,1.27,8.75,1.32,jade)
         for(let y of [.34,5.66,6.11])b(j*k,y,-2.65,1.53,.28,1.64,gold)
         b(j*k,3.16,-1.962,.721,4.27,.16,t)
       }
    }
    if(cave||keep){
       b(0,2,-2.114,5.04,6.66,.28,0x101524)
       for(let i=-3;i<=3;i++){const a=i*PI/6;b(2.4*Math.sin(a),3.47+2.18*Math.cos(a),-1.93,1.32,.684,.72,i%2?t:gold,-a)}
       b(0,5.71,-1.44,.784,.784,.21,gold,.785)
       for(let j of [-1,1]){
          b(j*2.4,1.27,-1.93,.69,4.39,.74,rock);b(j*2.41,1.16,-1.49,.18,4.63,.124,t)
          b(j*2.68,.271,-.52,.749,2.1,.75,jade);b(j*2.68,1.39,-.52,.97,.22,.97,gold);gem(j*2.68,1.94,-.52,.364,.59,0xffcf66)
       }
       for(let i=0;i<3;i++)b(0,-.75+i*.136,.61-i*.91,5.1,1.48,1.12,i%2?rock:jade)
       const o={x:q.x-5.13*Math.sin(q.a),z:q.z-5.13*Math.cos(q.a),y:q.y,h:keep?11:8,r:9,halfW:6.93,halfD:3.95,a:q.a}
       world.obstacles.push(o)
    }else{
       for(let k=0;k<4;k++)mesh(new T.CylinderGeometry(1.61-.153*k,1.68-.16*k,.24,8),k%2?jade:gold,0,k*.21-.21,0)
       gem(0,2.061,0,.81,1.42,t)
       for(let j=0;j<6;j++)gem(1.92*Math.cos(j*PI/3),1.39,1.92*Math.sin(j*PI/3),.19,.526,gold)
       field.blocks.push({...q,r:1.27})
    }
    const obj=new T.Mesh(mergeGeometries(geo,false),new T.MeshLambertMaterial({vertexColors:true,flatShading:true}));geo.forEach(q=>q.dispose())
    obj.position.set(q.x,q.y,q.z);obj.rotation.y=q.a;obj.castShadow=true;root.add(obj)
    const light=new T.Mesh(new T.OctahedronGeometry(.22),new T.MeshBasicMaterial({color:0xfff6a5}))
    root.add(light);light.position.copy(obj.position)
    q.light=light;q.model=obj
 }
 for(let i=0;i<5;i++){
   const path=paths[([0,3,2,4,5][i]+level-1)%6]
   const q=site(path,[.38,.65,.44,.64,.38][i],i)
   q.id=['cave','dungeon','fern','flame','mist'][i];q.kind=i===0?'cave':i===1?'dungeon':'secret'
   q.name=i===0?depthNames[level].cave:i===1?depthNames[level].dungeon:['林间石碑','晚霞观景台','雾隐石坛'][i-2]
   q.clue='在中央广场的'+['东','东南','南','西南','西','西北','北','东北'][(Math.round(Math.atan2(q.z,q.x)*4/PI)+8)%8]+'面，沿路约 '+Math.round(Math.hypot(q.x,q.z)/10)*10+' 米处有一座'+q.name+'。'
   routes.push(q)
   if(i<2)entrances.push(q);else outposts.push(q)
   build(q,i);marker(q,q.name,3.92,i<2?57:21)
 }
 for(const path of paths){
   for(const f of [.25,.76]){
      const v=point(path,f)
      const a=Math.atan2(v.z,v.x)
      let p=at(v.x+Math.sin(a)*3.4,v.z-Math.cos(a)*3.4)
      if(routes.every(q=>dist(q,p)>10)&&field.camps.every(q=>dist(q.pos,p)>8))locals.current(p)
   }
 }
 function near(add){
    if(P().y-ground(P().x,P().z)>1.6)return
    for(let q of entrances)if(Math.abs(q.x-P().x)<4&&Math.abs(q.z-P().z)<4)add(q,'进入 · '+q.name,()=>enter(q),q.town!=null?2.44:3.26)
    for(const q of outposts)if(!rec.shrines.includes(q.id))add(q,'唤醒 · '+q.name,()=>{
       rec.shrines.push(q.id);bag.meal++;bag.wind++;player.st=100;player.hp=player.cap;save()
       sound.sfx('win');announce('发现秘境 · '+q.name,'风之羽 +1　饭团 +1　生命恢复')
    },3.58)
 }
 let nearest=null
 const entryEl=label('<span></span>','town-person')
 function update(dt,t){
    let best=13;nearest=null
    for(const q of doors){const d=dist(P(),q);if(d<best){best=d;nearest=q}}
    for(const q of routes){
      q.model.visible=dist(q,P())<285;q.light.visible=dist(q,P())<106&&!rec.shrines.includes(q.id)
      q.light.position.y=q.y+3.1+.24*Math.sin(t*2.8);q.light.rotation.y=t*2.65
    }
 }
 function paint(){
   for(const m of marks)project(m.el,m.q,m.h,m.r)
   entryEl.hidden=true
   if(nearest){entryEl.firstChild.textContent=(rec.entered.includes(nearest.id)?'✓ ':'')+nearest.name;project(entryEl,nearest,2.9,13)}
 }
 function hide(){entryEl.hidden=true;for(let m of marks)m.el.hidden=true}
 function dispose(){hide();root.traverse(o=>{o.material?.dispose();o.geometry?.dispose()});root.removeFromParent()}
 return {entrances,routes,near,update,paint,hide,dispose}
}
