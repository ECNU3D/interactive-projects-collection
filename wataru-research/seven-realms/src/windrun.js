import * as T from 'three'
const patterns=[
  [0,9,16,6,-10],
  [0,-14,-23,-5,13],
  [-6,9,23,7,-12],
  [0,17,-7,-23,1],
  [0,-19,6,23,0],
  [7,-12,14,25,-3],
  [-6,17,-11,15,-13]
]
function flightPlan(field){
  const level=field.level,peak=field.world.peaks[3]
  const start=new T.Vector3(peak.x,field.ground(peak.x,peak.z),peak.z)
  const bearing=Math.atan2(-start.x,-start.z),launch=start.clone()
  launch.y+=16
  const span=21.8+.44*level,ringSize=5.85-.14*level
  let last=launch.clone()
  const gates=patterns[level-1].map((deg,i)=>{
    const angle=bearing+deg*Math.PI/180
    const normal=new T.Vector3(Math.sin(angle),0,Math.cos(angle))
    const pos=last.clone().addScaledVector(normal,span)
    pos.y=launch.y+1.02-2.05*span*(i+1)/13.8
    last=pos
    return {pos,normal,angle,r:ringSize+(i===4?.28:0)}
  })
  return {start,launch,gates,yaw:gates[0].angle+Math.PI}
}

const gold=0xffbd2e,cream=0xfff6ba,ruby=0xec3237,dark=0x991336
const names=['晴空初飞','萤火回旋','沙海折线','雪岭掠影','塔间疾风','逐浪云帆','天穹之冠']
const seconds=n=>n.toFixed(2)+' 秒'

// Rigid ornament is batched by ring. The two split tails share a deforming mesh.
function model(build){
  const coords=[],rgb=[]
  function put(g,c,x=0,y=0,z=0,angle=0){
    g.rotateZ(angle).translate(x,y,z)
    const p=g.attributes.position,col=new T.Color(c)
    for(let i=0;i<(g.index?.count??p.count);i++){
      const n=g.index?g.index.getX(i):i
      coords.push(p.getX(n),p.getY(n),p.getZ(n))
      rgb.push(col.r,col.g,col.b)
    }
    g.dispose()
  }
  build(put)
  const geom=new T.BufferGeometry()
  geom.setAttribute('position',new T.Float32BufferAttribute(coords,3))
  geom.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  return new T.Mesh(geom,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}))
}
function tails(parent,width,h){
  const seg=12,xyz=[],colors=[],indices=[]
  for(const s of [-1,1]){
    const offset=xyz.length/3
    for(let j=0;j<=seg;j++)for(let i=0;i<4;i++){
      xyz.push(0,0,0)
      const col=new T.Color(i===0||i===3||j===seg-2?gold:ruby)
      colors.push(col.r,col.g,col.b)
      if(j<seg&&i<3){
        const a=offset+j*4+i
        indices.push(a,a+4,a+1,a+4,a+5,a+1)
      }
    }
  }
  const geo=new T.BufferGeometry()
  const p=new T.Float32BufferAttribute(xyz,3).setUsage(T.DynamicDrawUsage)
  geo.setAttribute('position',p);geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setIndex(indices)
  const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true}))
  mesh.frustumCulled=false;parent.add(mesh)
  return time=>{
    let n=0
    for(const s of [-1,1])for(let j=0;j<=seg;j++)for(let i=0;i<4;i++){
      const u=j/seg,t=time*4-u*6+s
      const length=width>3?1.61:1
      const v=(i-1.5)*.17*(1-u*.4)*length
      p.setXYZ(n++,s*(width+u*(2.25+.19*Math.sin(t))*length)+s*v*.45,h-u*(1.14+.36*Math.sin(t))*length+v+.19*Math.sin(u*Math.PI),u*(1.9+.43*Math.cos(t))+(j===seg&&(i===1||i===2)?-.38:0))
    }
    p.needsUpdate=true
  }
}
function pennant(){
  const g=model(add=>{
    add(new T.TorusGeometry(1.86,.052,6,48).rotateX(Math.PI/2),gold,0,.071)
    for(const d of [-1,1]){
      const x=d*1.93
      add(new T.CylinderGeometry(.11,.14,3.98,8),dark,x,1.98)
      for(const h of [.41,2.9,3.17,3.84])add(new T.CylinderGeometry(.177,.177,.12,8),gold,x,h)
      add(new T.CylinderGeometry(.25,.44,.38,8),gold,x,.19)
      add(new T.OctahedronGeometry(.27).scale(1,2.35,1),gold,x,4.29)
      add(new T.BoxGeometry(.68,.21,.21),gold,x+d*.2,3.46,0,d*.22)
      add(new T.BoxGeometry(.47,1.54,.07),ruby,x+d*.29,2.67)
      add(new T.OctahedronGeometry(.23).scale(1,1.55,.56),cream,x+d*.29,2.71,-.063)
    }
  })
  g.name='风试炼 · 峰顶旗门'
  return g
}
function arch(r,finish){
  const g=model(add=>{
    add(new T.TorusGeometry(r,.207,8,80),dark)
    add(new T.TorusGeometry(r-.034,.157,8,80),gold,0,0,-.109)
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6
      add(new T.TorusGeometry(r,.17,6,5,.22),ruby,0,0,-.126,a+.148)
      const wide=i%3===0
      const radius=r+(wide?.15:.04)
      const x=-Math.sin(a)*radius,y=Math.cos(a)*radius
      add(new T.OctahedronGeometry(wide?.44:.23).scale(1,1.59,.86),gold,x,y,-.17,a)
      if(wide)add(new T.OctahedronGeometry(.258).scale(1,1.4,.66),finish?0x69ffff:cream,x,y,-.403,a)
    }
    for(const d of [-1,1])for(let i=0;i<3;i++){
      const w=1.15-i*.22,h=.63-i*.38
      add(new T.OctahedronGeometry(1).scale(w,.258,.173),i===1?ruby:gold,d*(r+w*.78),h,0,d*(.473-.132*i))
    }
    if(finish)for(let d of [-1,1])add(new T.TorusGeometry(r+.52,.063,6,28,1.32),cream,0,0,0,d===1?.09:Math.PI-1.41)
  })
  const halo=new T.Mesh(new T.TorusGeometry(r-.23,.067,6,80),new T.MeshBasicMaterial({color:cream,transparent:true}))
  const aura=new T.Mesh(new T.RingGeometry(r-.46,r+.38,80),new T.MeshBasicMaterial({color:gold,transparent:true,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending}))
  g.add(halo,aura)
  const flap=tails(g,r+.15,-.27)
  return {g,animate(t,selected){
    g.material.transparent=!selected;g.material.opacity=selected?1:.55
    halo.material.opacity=selected?.86+.14*Math.sin(t*9):.23
    aura.material.opacity=selected?.34+.21*Math.sin(t*7):.056
    aura.scale.setScalar(1+.027*Math.sin(t*5));flap(t)
  }}
}

import {TOY,touch} from './files.js'
import {showRanks,autoSubmit,BOARDS} from './ranks.js'

export function windRun(scene,field,api){
  const {start,launch,gates,yaw}=flightPlan(field)
  const {rec,bag,level}=field,{P,player,say,save,sound,resume,modal}=api
  const name=names[level-1],banner=pennant(),flutter=tails(banner,1.93,3.76)
  banner.position.copy(start);banner.rotation.y=gates[0].angle;scene.add(banner)
  const course=new T.Group()
  course.name='逐风试炼 · '+name;course.visible=false;scene.add(course)
  gates.forEach((q,i)=>{
    const {g,animate}=arch(q.r,i===4)
    g.position.copy(q.pos);g.rotation.y=q.angle
    course.add(g)
    q.model=g;q.animate=animate
  })
  const marker=api.label('<span></span>'),timer=api.label('<span></span>')
  marker.hidden=timer.hidden=true
  if(timer.style)Object.assign(timer.style,{left:'50%',top:'16%',transform:'translateX(-50%)',pointerEvents:'none',color:'#fff2ba'})
  let active=false,index=0,elapsed=0,dead=false,pendingDt=null
  const prev=new T.Vector3(),hit=new T.Vector3(),limit=13.5
  const best=()=>rec.windBest?'个人最佳　'+seconds(rec.windBest):'首次完成　风之羽 ×1　饭团 ×2'
  function reset(){
    active=false;course.visible=false
    marker.hidden=timer.hidden=true
  }
  function begin(){
    if(dead)return
    elapsed=index=0;active=course.visible=true;pendingDt=null
    for(const q of gates)q.model.visible=true
    prev.copy(launch)
    api.launch(launch.clone(),yaw)
    resume();sound.sfx('switch')
    say(touch?'自动向前滑翔　·　拖动画面转向　·　点“跃”中止':'自动向前滑翔　·　← → 转向　·　Shift 加速　·　R 中止',2.15)
  }
  function offer(){
    modal('<small>逐风试炼　/　第 '+level+' 界层</small><h2>'+name+'</h2><p>从峰顶起飞，在 '+limit+' 秒内依次穿过五座金环。第五环就是终点。</p><p>松开移动键，自动前飞。'+(touch?'拖动画面瞄准亮环，把摇杆向前推到底可以加速。点“跃”收翼可中止。':'轻点 ← → 或拖动画面瞄准亮环，按住 Shift 加速。按 R 收翼可中止。')+'</p><p class="golden">'+best()+'</p>',[['迎风起飞',begin,true],['离开',resume]],resume)
  }
  function near(add){
    if(!active&&!dead&&Math.abs(P().y-start.y)<2.7)add(start,'逐风试炼 · '+name,offer,3.66)
  }
  const leave=()=>{api.land(start.clone());resume()}
  function stop(reason){
    reset();sound.sfx('bad')
    modal('<small>'+name+'　/　已穿过 '+index+' 座环</small><h2>'+reason+'</h2><p>只需轻转视角。过环后对准下一座亮环，飞行时保持展开滑翔翼。</p><p class="golden">'+best()+'</p>',[['重新起飞',begin,true],['返回峰顶',leave],['就地离开',resume]],leave)
  }
  function finish(){
    reset()
    const first=!rec.windBest,record=first||elapsed<rec.windBest
    if(first){bag.wind=(bag.wind||0)+1;bag.meal=(bag.meal||0)+2}
    if(record){rec.windBest=elapsed;save();if(TOY)autoSubmit(field.data)}
    sound.sfx('win')
    const free=()=>{resume();api.announce(name+' · 完成',first?'风之羽 +1　饭团 +2':best(),1.85)}
    modal('<small>逐风试炼　/　五环全过</small><h2>'+seconds(elapsed)+(record?'　新纪录':'')+'</h2><p>'+best()+'</p><p class="golden">'+(first?'首次奖励已放入行囊　·　风之羽 ×1　饭团 ×2':'试着在弯道内侧切过金环，缩短路线。')+'</p>',[['继续滑翔',free,true],['再飞一次',begin],...(TOY&&level===1?[['全站排行榜',()=>showRanks({modal,data:field.data,back:free,board:BOARDS[1]})]]:[]),['返回峰顶',leave]],free)
  }
  function update(dt,t){
    if(dead)return
    const p=P()
    if(p.distanceToSquared(start)<85*85)flutter(t)
    if(!active)return
    // Expedition ticks before player movement. Pair the segment with the step
    // which actually moved it, excluding the stationary launch frame.
    if(pendingDt!==null||(!elapsed&&p.equals(launch))){
      const segmentDt=pendingDt??0
      pendingDt=dt;dt=segmentDt
    }
    if(p.distanceTo(prev)>Math.max(3,dt*23)||api.canTravel?.()===false){
      reset();say('已离开逐风试炼');return
    }
    if(!player.glide)return stop('已收翼或落地')
    for(let j=index;j<gates.length;j++){
      const q=gates[j]
      q.model.visible=j<=index+2
      if(q.model.visible)q.animate(t+j,j===index)
    }
    const q=gates[index]
    // Intersect the swept torso segment with the vertical gate plane. Shortcuts
    // count only in the forward direction. Interpolate the last split for timing.
    const before=hit.subVectors(prev,q.pos).dot(q.normal)
    const after=hit.subVectors(p,q.pos).dot(q.normal)
    if(before<=0&&after>=0&&after>before){
      const fraction=-before/(after-before)
      if(elapsed+dt*fraction>limit)return stop('时间到了')
      hit.lerpVectors(prev,p,fraction);hit.y+=1.02
      if(hit.distanceTo(q.pos)>q.r)return stop('错过第 '+(index+1)+' 环')
      q.model.visible=false
      api.fx?.burst(hit.clone(),0xffdb65,16)
      if(++index===gates.length){
        elapsed+=dt*fraction;finish();return
      }
      sound.sfx('ok')
      const next=gates[index]
      next.animate(t+index,true)
    }
    prev.copy(p);elapsed+=dt
    if(elapsed>=limit)return stop('时间到了')
    if(p.distanceTo(gates[index].pos)>44)stop('已偏离航线')
  }
  function paint(){
    if(dead)return
    if(active){
      const q=gates[index]
      timer.hidden=false
      const clock=elapsed.toFixed(1)+' / '+limit+' 秒'
      const p=P(),dx=p.x-q.pos.x,dz=p.z-q.pos.z
      const delta=Math.atan2(dx,dz)-(api.yaw?.()??yaw)
      const steer=Math.atan2(Math.sin(delta),Math.cos(delta))
      const cue=Math.hypot(dx,dz)<4?'穿环':Math.abs(steer)<.105?'直飞':steer>0?'← 左转':'右转 →'
      timer.firstChild.textContent=cue+'　'+index+' / 5　·　'+clock
      marker.firstChild.textContent=(index===4?'终点':'第 '+(index+1)+' 环')+'　'+Math.ceil(p.distanceTo(q.pos))+' m'
      api.project(marker,q.pos,-q.r-2.35,52)
    }else{
      timer.hidden=true
      marker.firstChild.textContent='逐风试炼 · '+name
      api.project(marker,start,4.95,49)
    }
  }
  function hide(){reset()}
  function dispose(){
    if(dead)return
    dead=true;reset()
    marker.remove();timer.remove()
    for(const group of [banner,course]){
      group.removeFromParent()
      group.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}})
    }
  }
  return {near,update,paint,hide,dispose,get active(){return active},
    get target(){return active?{pos:gates[index].pos,text:index===4?'逐风 · 终点':'逐风 · 第 '+(index+1)+' 环'}:{pos:start,text:'逐风试炼 · '+name}}}
}

