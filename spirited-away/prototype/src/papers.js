import * as T from '../lib/three.module.js'
import {PI,V,group,paint,obj,box,oval,cyl,line,plane,batch,halo,clamp} from './art.js'

// A hand fan steers the red-sealed shikigami. Walking across a runner
// changes the whole trajectory, including its crossing point at the hoop.
const trace=[-.64,1.884],lift=[4.98,-7.92]
const rows=[
  {z:.816,x:1.653,gate:-2.838,sign:1},
  {z:-2.492,x:-1.647,gate:-6.154,sign:-1},
]
const radius=.515,scale=1.19
const tau=2*PI
const smooth=t=>t*t*(3-2*t)
const nearMat=(f,row)=>Math.abs(f.z-row.z)<.932&&Math.abs(f.x)<2.413
const aim=(f,row,help)=>help?row.x:clamp(f.x,-2.25,2.25)*scale

// Creased, single-sheet figures with a separate leg, arm and fold on each side.
function cutPaper(){
  const g=new T.BufferGeometry(),verts=[],colors=[]
  function tri(a,b,c,tone){
    const rgb=new T.Color(tone)
    for(const p of [a,b,c]){
      verts.push(...p);colors.push(rgb.r,rgb.g,rgb.b)
    }
  }
  for(const s of [-1,1]){
    const side=s===1?0xfffdf2:0xd5e5ed,light=s===1?0xfffced:0xe6edf4
    const a=[0,.526,.017],b=[s*.124,.492,0],c=[s*.133,.324,-.008],d=[0,.238,.039]
    const e=[s*.092,.249,.004],f=[s*.431,.279,-.086],h=[s*.51,.098,-.129]
    const i=[s*.162,.071,-.025],j=[s*.175,-.191,-.014],k=[0,-.073,.049]
    const toe=[s*.294,-.473,-.086],heel=[s*.061,-.46,-.039]
    tri(a,b,c,light);tri(a,c,d,side);tri(c,e,d,side)
    tri(d,e,i,side);tri(e,f,i,light);tri(f,h,i,side)
    tri(i,j,k,side);tri(d,i,k,light);tri(k,j,toe,side);tri(k,toe,heel,light)
  }
  g.setAttribute('position',new T.Float32BufferAttribute(verts,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  return g
}
function runner(){
  const map=paint(1024,256,(c,w,h)=>{
    c.fillStyle='#204651';c.fillRect(0,0,w,h)
    c.fillStyle='#2e797a';c.fillRect(11,10,w-22,h-20)
    for(let j=0;j<4;j++){
      for(let k=-1;k<16;k++){
        c.lineWidth=2;c.strokeStyle='#99cfc655'
        const x=k*68+(j%2)*34,y=j*53+59
        for(let r=10;r<38;r+=7){c.beginPath();c.arc(x,y,r,PI,tau);c.stroke()}
      }
    }
    for(let d of [5,13,30]){
      c.lineWidth=d===13?5:2;c.strokeStyle='#f2ce83';c.strokeRect(d,d,w-d*2,h-d*2)
    }
    c.fillStyle='#225056';c.fillRect(39,93,946,70)
    for(let i=-5;i<=5;i++){
      c.save();c.translate(512+79*i,128)
      c.fillStyle='#fae8ac'
      if(i===0){
        c.beginPath();c.arc(0,0,23,0,tau);c.fill()
        c.fillStyle='#ae3e32';c.beginPath();c.arc(0,0,15,0,tau);c.fill()
      }else{
        c.scale(Math.sign(i),1)
        c.beginPath();c.moveTo(-19,-16);c.lineTo(4,-16);c.lineTo(23,0);c.lineTo(4,16)
        c.lineTo(-19,16);c.lineTo(0,0);c.closePath();c.fill()
      }
      c.restore()
    }
    for(let j=0;j<256;j+=3){
      c.fillStyle=j%2?'#fffcce15':'#10172f1e';c.fillRect(0,j,w,1)
    }
  })
  return new T.MeshLambertMaterial({map,emissiveMap:map,emissive:0x93cfdf,emissiveIntensity:.41})
}
function scenery(world,hero){
  const root=group(world.root),paper=cutPaper()
  root.name='追迹 · 带红印的纸人'
  const white=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true})
  const red=new T.MeshBasicMaterial({color:0xb32f22,side:T.DoubleSide})
  const brass=new T.MeshLambertMaterial({color:0xdda04d})
  const rope=new T.MeshLambertMaterial({color:0x8b3a2d})
  const jade=new T.MeshLambertMaterial({color:0x207061})
  const lit=new T.MeshBasicMaterial({color:0xffca65})
  const mat=runner()
  const lead=group(root)
  obj(lead,paper,white,0,0,0,false)
  for(const s of [-1,1]){
    const mark=obj(lead,new T.CircleGeometry(.091,14),red,0,.062,s===1?.059:-.032,false)
    mark.scale.x=.879
    const strip=obj(lead,new T.PlaneGeometry(.029,.096),red,.266*s,.181,s===1?-.026:-.099,false)
    strip.rotation.z=-.23*s
  }
  const shine=halo(root,0,0,0,1.193,0xff9c4e,.761)
  const flock=new T.InstancedMesh(paper,white,76)
  flock.frustumCulled=false
  flock.instanceMatrix.setUsage(T.DynamicDrawUsage)
  root.add(flock)
  const hoops=[]
  for(const row of rows){
    const screen=group(root,row.x,2.071,row.gate),a=group(screen)
    // Threaded bamboo hoop and a pair of streaming paper tassels.
    obj(a,new T.TorusGeometry(.61,.037,8,48),brass)
    obj(a,new T.TorusGeometry(.668,.015,6,48),rope)
    for(let i=0;i<12;i++){
      const angle=i*PI/6
      box(a,i%3===0?jade:rope,.633*Math.sin(angle),.633*Math.cos(angle),0,.067,.099,.081).rotation.z=-angle
    }
    for(const s of [-1,1]){
      line(a,rope,[s*.397,.481,0],[s*.397,2.771,0],.009,.012,6)
      const x=s*.588
      line(a,rope,[x,-.311,0],[x,-.599,0],.013,.01,5)
      oval(a,brass,x,-.646,0,.057,.061,.057)
      cyl(a,rope,x,-.793,0,.022,.255,.069,8)
      line(a,brass,[x,-.848,.01],[x,-.951,.009],.018,.006,5)
    }
    batch(a,false)
    const inner=obj(screen,new T.TorusGeometry(.553,.018,5,45),lit,0,0,.044,false)
    const haloRing=halo(screen,0,0,0,1.885,0x7affd3,.38)
    const carpet=group(root,0,.026,row.z)
    plane(carpet,mat,0,0,0,4.698,1.746).rotation.x=-PI/2
    for(let j=0;j<44;j++){
      const x=j*.106-2.28
      for(const s of [-1,1])line(carpet,brass,[x,0,s*.859],[x+.014,0,s*.921],.012,.007,4)
    }
    batch(carpet,false)
    hoops.push({screen,inner,haloRing,carpet})
  }
  // Pivot the fan at the palm on the right forearm. The hand, handle and
  // paper folds now share the same transform through a sideways step.
  const arm=hero.root.getObjectByName('上身').children.find(o=>o.name==='肩'&&o.position.x<0)
  const elbow=arm.getObjectByName('肘')
  const fan=group(elbow,-.006,-.181,.012),leaf=group(fan)
  fan.name='折扇握点'
  fan.visible=false
  for(let i=-6;i<=6;i++){
    const stick=group(leaf)
    stick.rotation.z=i*.148
    line(stick,brass,[0,-.068,0],[0,.399,0],.006,.004,5)
    const sheet=box(stick,i%2?rope:red,0,.296,.002,.063,.192,.009)
    sheet.rotation.y=(i%2?1:-1)*.339
    box(stick,brass,0,.334,.016,.062,.014,.014)
  }
  oval(leaf,jade,0,0,0,.038,.043,.034)
  line(leaf,rope,[0,0,0],[.025,-.161,0],.011)
  cyl(leaf,red,.025,-.169,0,.019,.107,.041,6)
  batch(leaf,false)
  // A dotted gust passes through the centre of the possible landing spot.
  const dots=new T.InstancedMesh(new T.OctahedronGeometry(.044),lit,17)
  dots.frustumCulled=false;dots.instanceMatrix.setUsage(T.DynamicDrawUsage);root.add(dots)
  const foot=group(root)
  obj(foot,new T.TorusGeometry(.272,.019,5,40),lit,0,0,0,false).rotation.x=PI*.5
  const at=new T.Object3D(),pos=V(),start=V(),end=V()
  function gust(u,d=pos){
    d.lerpVectors(start,end,u)
    d.y+=.512*Math.sin(PI*u)
    d.x+=.139*Math.sin(tau*u)
    return d
  }
  function holdFan(t,play,feet){
    const row=rows[play.step-1],shot=play.shot
    fan.visible=!!(row&&nearMat(feet,row)&&root.visible)
    if(!fan.visible)return
    const u=shot?clamp(shot.age/.68):0
    const sweep=Math.sin(u*PI),flick=Math.sin(2*u*PI)
    arm.rotation.set(-.32-.51*sweep+.033*Math.sin(3*t),-.12,-.55-.12*sweep)
    elbow.rotation.set(-1.16+.59*sweep,.09,.25)
    fan.rotation.set(1.68+.75*sweep-.25*flick,.12+.18*flick,.45+.046*Math.cos(3*t))
  }
  function draw(t,play,feet){
    const {step,shot,assisted}=play
    const index=step-1,row=rows[index]
    const near=row&&nearMat(feet,row),aimX=row?aim(feet,row,assisted):0
    const aligned=near&&Math.abs(aimX-row.x)<=radius
    lit.color.setHex(aligned?0x66ffce:0xffc96a)
    dots.visible=!!near&&!shot
    foot.visible=!!row&&(!near||assisted)
    if(row){
      const fx=clamp(feet.x,-2.31,2.31)
      const ahead=fx*.429-(.57*row.sign)
      start.set(ahead,1.598,row.z-.882)
      end.set(aimX,2.071,row.gate)
      foot.position.set(assisted?row.x/scale:0,.064,row.z)
      if(near)for(let i=0;i<17;i++){
        const u=(i/17+t*.724)%1
        gust(u,at.position)
        at.scale.setScalar(.646+u)
        at.rotation.set(t*1.3,u*tau,0);at.updateMatrix();dots.setMatrixAt(i,at.matrix)
      }
      dots.instanceMatrix.needsUpdate=true
    }
    let n=0
    for(const [j,r] of rows.entries()){
      const {screen,inner,haloRing,carpet}=hoops[j]
      const here=index===j
      const passed=index>j
      carpet.visible=here
      inner.visible=here
      haloRing.visible=here&&aligned
      screen.rotation.z=.021*Math.sin(t*2.1+j)
      for(let i=0;i<30;i++){
        const angle=t*(1.305+i%6*.208)+i*2.41
        const distance=(here?.889:1.06)+.082*(i%6)
        const hx=r.x+distance*Math.cos(angle),hz=r.gate+.41*Math.sin(angle*2.01+i)
        const y=2.039+distance*.721*Math.sin(angle)
        at.position.set(hx,passed?y+1.77:y,hz)
        at.rotation.set(.52*Math.cos(t*5.2+i),.59*Math.sin(t*4.2+i),angle)
        at.scale.setScalar((.114+.018*(i%8))*(passed?.637:1))
        at.updateMatrix();flock.setMatrixAt(n++,at.matrix)
      }
    }
    if(step===0){
      lead.position.set(trace[0]+.146*Math.sin(t*1.78),.594+.076*Math.cos(t*2.284),trace[1])
      lead.rotation.set(.21*Math.sin(t*2.5),.372*Math.cos(t),.226*Math.sin(t*2.01))
    }else if(shot){
      const u=clamp(shot.age/.787)
      start.copy(shot.start);end.copy(shot.end)
      if(shot.ok)gust(smooth(u),lead.position)
      else{
        const v=shot.age/.971
        gust(Math.sin(PI*clamp(v)),lead.position)
        lead.position.y+=.214*Math.sin(v*tau)
      }
      lead.rotation.set(-.19,t*.997,shot.age*3.76)
    }else if(row){
      const u=smooth(clamp(play.time/.654))
      if(!near)start.x=-.454*row.sign
      lead.position.lerpVectors(play.from,start,u)
      lead.position.y+=.091*Math.sin(t*5.16)+.412*Math.sin(PI*u)
      lead.rotation.set(.219*Math.sin(t*4.6),-.082,.185*Math.cos(t*2.8))
    }else{
      const u=smooth(clamp(play.time/2.294))
      lead.position.set(-1.647+6.627*u,2.07+.571*Math.sin(PI*u)+.092*Math.sin(t*4),-6.154-1.766*u)
      lead.rotation.set(.393*Math.cos(t*3.6),-.32,.459*Math.sin(t*3.179))
      for(let i=0;i<16;i++){
        const v=clamp(u-(i+1)*.023)
        at.position.set(-1.647+6.627*v,2.07+.57*Math.sin(PI*v)+.37*Math.cos(t*3.8+i),-6.154-1.766*v+.226*Math.sin(t*2.11+i))
        at.rotation.set(t*2.4+i,.75*Math.cos(i+t),.631*i+t)
        at.scale.setScalar(.157);at.updateMatrix();flock.setMatrixAt(n++,at.matrix)
      }
    }
    lead.scale.setScalar(.542+.076*Math.sin(t*1.7))
    shine.position.copy(lead.position)
    shine.material.opacity=.519+.099*Math.sin(t*3)
    flock.count=n;flock.instanceMatrix.needsUpdate=true
  }
  function destroy(){
    root.add(fan)
    root.removeFromParent()
    const parts=new Set([mat.map])
    root.traverse(o=>{
      if(o.isInstancedMesh)parts.add(o)
      if(!o.isSprite&&o.geometry)parts.add(o.geometry)
      if(o.material)parts.add(o.material)
    })
    for(const part of parts)part.dispose()
  }
  return {draw,destroy,lead,root,holdFan}
}

export function createPapers(api){
  const {feet,state,panel,popup,openPanel,toast,sfx}=api
  let scene,world,play
  const active=id=>id==='paper'&&scene&&state().world===world
  const near=([x,z],r)=>Math.hypot(feet.x-x,feet.z-z)<=r
  function save(){api.save({step:play.step,assisted:play.assisted,manual:play.manual})}
  function dispose(){
    scene?.destroy();world=null;scene=null;play=null
  }
  function enter(id,restore){
    dispose()
    if(id!=='paper'||state().area!=='hall')return
    world=state().world;scene=scenery(world,api.hero)
    const old=restore&&api.load()
    play={step:clamp(old?.step|0,0,3),assisted:!!old?.assisted,manual:old?.manual??!(old?.step>=2),from:V(trace[0],.59,trace[1]),
      time:restore?4:0,shot:null,misses:0}
    tick(id,0)
  }
  function tick(id,dt){
    if(!active(id))return
    play.time+=dt
    const shot=play.shot
    if(shot){
      shot.age+=dt
      if(shot.age>=(shot.ok?.787:.971)){
        play.shot=null
        if(shot.ok){
          play.step++;play.time=0;if(play.assisted)play.manual=false
          play.from.copy(shot.end)
          play.misses=0;save()
          sfx('ok',play.step===2?1.122:1.415)
          toast(play.step===2?'纸人穿过了竹环。跟上它，去下一条风毯。':'纸人向右飞了。跟它去「上階」电梯。',2.32)
        }else{
          play.misses++
          sfx('miss')
          toast('风吹偏了。'+(shot.end.x<rows[play.step-1].x?'向右':'向左')+'挪几步，等风线变青再挥扇。',2.39)
        }
      }
    }
    scene.draw(state().elapsed,play,feet)
  }
  function take(){
    play.step=1;play.time=0
    play.from.copy(scene.lead.position);save();sfx('bell')
    toast('走到蓝毯上，左右移步控制风向。',2.13)
  }
  function blow(){
    const row=rows[play.step-1]
    if(!row||play.shot||!nearMat(feet,row))return
    const x=aim(feet,row,play.assisted)
    play.shot={start:scene.lead.position.clone(),end:V(x,2.071,row.gate),age:.001,ok:Math.abs(x-row.x)<=radius}
    sfx('bell',.824)
  }
  function guide(){
    const row=rows[play.step-1]
    const help=row?'蓝毯就像一把尺子。站在毯上横着移动，风线的尽头也会左右移动。等它穿过竹环，纸群露出缺口，再按 E 或点「挥扇」。':'宴席边有一张带红印的纸人。接住它，跟它去蓝色风毯。'
    openPanel('顺着纸人的去向','<div class="eventBody"><p>'+help+'</p><div id="gamepad">'+
      '<p class="reply">'+(row?'这一次试试站到蓝毯'+(row.sign>0?'右':'左')+'半边。':'拖动视角观察地面，找那张有红印的纸人。')+'</p>'+
      '<div class="choices"><button data-paper="help">'+(play.assisted?'关闭自动校准':'请纸人帮忙校准风向')+'</button>'+
      '<button data-paper="reset">重新从宴席旁追踪</button></div>'+
      '<button data-continue class="accept" data-paper="back">回到浴场</button></div></div>')
    popup.classList.add('event')
    const bind=(id,run)=>panel.querySelector('[data-paper="'+id+'"]').onclick=()=>{
      if(!active('paper'))return
      popup.close();run();save();tick('paper',0)
    }
    bind('help',()=>{
      play.assisted=!play.assisted
      toast(play.assisted?'风向会自动对准竹环。到蓝毯上挥扇即可。':'已恢复手动控制风向。',2.16)
    })
    bind('back',()=>{})
    bind('reset',()=>{
      play.manual=true;play.step=0;play.time=0;play.misses=0;play.shot=null
      api.relocate(.08,2.24,0)
    })
  }
  function focus(id){
    if(!active(id))return null
    if(play.step===0)return [...trace,'纸人上的红印',1.26]
    if(play.step===3)return [...lift,'上階',1.583]
    const row=rows[play.step-1]
    if(play.shot||nearMat(feet,row))return null
    return [0,row.z,'蓝色风毯',.998]
  }
  function describe(id){
    if(!active(id))return null
    const {step,shot,assisted}=play
    if(step===0){
      const close=near(trace,1.664)
      return {title:'寻找宴席旁的纸人',note:'白龙从窗外飞过，一张带红印的纸人落了下来',
        action:close?'接住带红印的纸人':'追踪提示与援助',run:close?take:guide}
    }
    if(step===3)return {title:'跟着纸人去顶层',note:'纸人向右拐了，去「上階」电梯',
      action:near(lift,1.84)?'追上白龙':'',run:()=>{if(active(id)&&near(lift,1.84))api.complete()}}
    const row=rows[step-1],on=nearMat(feet,row)
    const left=aim(feet,row,assisted)-row.x
    const through=Math.abs(left)<=radius
    const title='把纸人送过竹环　'+step+' / 2'
    if(shot)return {title,note:'看看纸人飞向哪里',action:'',run:()=>{}}
    const note=on?(through?'风线穿过了竹环，挥扇送纸人过去':
      (left>0?'往左':'往右')+'移步，等风线对准竹环 · 退到毯外可求助'):
      assisted?'风向已自动校准，走到蓝色风毯上挥扇':'登上蓝色风毯，左右移步调整风向'
    return {title,note,action:on?'挥扇送出纸人':'追踪提示与援助',run:on?blow:guide}
  }
  const beforeDraw=()=>scene?.holdFan(state().elapsed,play,feet)
  return {enter,tick,describe,focus,dispose,beforeDraw,setVisible(v){if(scene){scene.root.visible=v;beforeDraw()}}}
}
