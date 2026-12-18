import * as T from '../lib/three.module.js'
import {mergeGeometries} from '../lib/BufferGeometryUtils.js'
import {PI,V,group,cyl,oval,obj,line,batch,halo,fadeTex,plane,rng,clamp} from './art.js'

// The sweets tin is the meeting point on the right. The actual iron grate
// belongs to the rotated cylindrical boiler on the left in boiler.js.
const origin=[-3.42,2.31],tin=[4.36,.21],hearth=[-3.31,.83]
const grate=V(-4.97+Math.sin(.39)*2.657,1.72,-3.44+Math.cos(.39)*2.657)
const soot=0x13111c,fur=0x242336,black=0x090810,ivory=0xfffeee
const accents=[0xff9d96,0xfdd663,0x93ecc4]
const smooth=u=>u*u*(3-2*u)

function models(world,hero){
  const root=group(world.root),rand=rng(309)
  root.name='锅炉房 · 同行的小伙伴'
  const head=hero.root.getObjectByName('头部')
  const material=new T.MeshLambertMaterial({vertexColors:true})
  // Keep each animated part to one draw. batch clones shared art primitives
  // before we add vertex colours and release the temporary geometries.
  function bake(g){
    batch(g,false)
    const pieces=g.children.map(m=>{
      const mesh=m.geometry,n=mesh.attributes.position.count
      const color=new Float32Array(n*3)
      for(let i=0;i<n;i++)m.material.color.toArray(color,i*3)
      mesh.setAttribute('color',new T.BufferAttribute(color,3));return mesh
    })
    g.clear()
    obj(g,mergeGeometries(pieces),material,0,0,0,false)
    for(const p of pieces)p.dispose()
  }
  const dim=new T.MeshBasicMaterial({color:0x130d17,transparent:true,map:fadeTex,depthWrite:false,opacity:.81})
  function shadow(x,z,size){
    const flat=group(root,x,.022,z)
    plane(flat,dim,0,0,0,size,size*.72).rotation.x=-PI/2
    batch(flat,false);return flat
  }
  function friend(i){
    const anchor=group(root),body=group(anchor),eyes=group(anchor,0,.024,.181)
    const feet=[],arms=[]
    oval(body,fur,0,0,0,.193,.189,.191)
    // Irregular tufts flecked with a violet rim, two lanky hands and stubby toes.
    for(let j=0;j<124;j++){
      const a=j*2.4,y=(j/123)*2-1,d=Math.sqrt(1-y*y)
      const ux=Math.sin(a)*d,uz=Math.cos(a)*d,len=.218+rand()*.062
      if(uz>.71&&Math.abs(y)<.418)continue
      line(body,rand()>.8?0x333047:soot,[ux*.133,y*.133,uz*.133],[ux*len,y*len,uz*len],.015,.001,3)
    }
    for(const s of [-1,1]){
      oval(eyes,ivory,.066*s,.008,0,.064,.076,.024)
      oval(eyes,black,.062*s,-.002,.024,.022,.031,.007)
      oval(eyes,ivory,.062*s-.009,.011,.03,.006,.008,.004)
      const arm=group(anchor,s*.141,-.014,.038)
      line(arm,soot,[0,0,0],[.112*s,-.068,.05],.011,.009,5)
      line(arm,soot,[.112*s,-.068,.05],[.134*s,-.193,.146],.009,.008,5)
      for(let k=-1;k<=1;k++)line(arm,soot,[.134*s,-.193,.146],[(.124+k*.025)*s,-.204,.175],.007,.003,4)
      bake(arm);arms.push(arm)
      const foot=group(anchor,s*.063,-.119,0)
      line(foot,soot,[0,0,0],[.035*s,-.168,.013],.012,.009,5)
      line(foot,soot,[.035*s,-.168,.013],[.089*s,-.179,.067],.009,.006,5)
      for(let j=-1;j<=1;j++)line(foot,soot,[.086*s,-.179,.067],[(.091+j*.022)*s,-.182,.104],.006,.003,4)
      bake(foot);feet.push(foot)
    }
    bake(body);bake(eyes)
    const mark=group(root)
    // A small konpeito with six rounded sugar points per side.
    obj(mark,new T.IcosahedronGeometry(.062,0),accents[i])
    for(let k=0;k<6;k++){
      const a=k*PI/3
      oval(mark,accents[i],Math.sin(a)*.065,Math.cos(a)*.065,0,.029,.03,.029)
    }
    bake(mark)
    const spark=halo(root,0,0,0,.497,accents[i],.79)
    const flat=shadow(0,0,.79)
    anchor.name='煤灰精灵 '+(i+1)
    anchor.position.set(i?tin[0]+(i===1?-.563:.582):origin[0],.31,i?tin[1]+.323:origin[1])
    function move(t,dt,target,pace,mood,yaw,rest){
      const p=anchor.position
      let dx=target.x-p.x,dz=target.z-p.z
      const d=Math.hypot(dx,dz),step=Math.min(d,Math.max(1.5,pace*.96+d*3.68)*dt)
      if(d>.0001){
        const u=step/d,x=p.x+dx*u,z=p.z+dz*u
        let canX=true,canZ=true
        for(const [a,b,c,e] of world.root.userData.blocks){
          if(x>=a&&x<=b&&p.z>=c&&p.z<=e)canX=false
          if((canX?x:p.x)>=a&&(canX?x:p.x)<=b&&z>=c&&z<=e)canZ=false
        }
        if(canX)p.x=x
        if(canZ)p.z=z
      }
      const run=clamp(d/.32),a=t*(9.37+i*.64)+i*1.76
      p.y=.303+(.037+.111*run)*Math.abs(Math.sin(a))+.197*mood
      anchor.rotation.y=yaw+.11*Math.sin(t*2.59+i)+.41*clamp(dx,-1,1)
      anchor.rotation.z=.147*Math.sin(a)*run+.137*rest
      anchor.scale.y=1+.053*Math.sin(a*2)-.162*rest
      eyes.scale.y=clamp(6.7*Math.abs((t+i*.733)%2.528-1.23),.069,1)
      eyes.rotation.z=.07*Math.sin(a)
      for(let n=0;n<2;n++){
        const s=n?1:-1
        feet[n].rotation.x=.894*s*run*Math.cos(a)
        arms[n].rotation.x=-.629*s*run*Math.sin(a)
        arms[n].rotation.z=s*(.373+.245*Math.cos(a)+mood*1.806)
      }
      flat.position.set(p.x,.019,p.z)
      mark.position.set(p.x,p.y+.423+.046*Math.cos(a*.54),p.z)
      mark.rotation.set(.213*Math.sin(t),yaw,.618*t+i)
      spark.position.copy(mark.position)
      spark.material.opacity=.56+.15*Math.sin(t*4.31)+mood*.217
    }
    return {anchor,move}
  }

  const friends=[0,1,2].map(friend)
  const coal=group(root),pad=group(coal)
  const rock=group(coal)
  const main=obj(rock,new T.DodecahedronGeometry(.233),0x1d1c29)
  main.scale.set(1.146,.891,.995);main.rotation.set(-.32,.52,.663)
  for(let i=0;i<16;i++){
    const a=i*2.3996
    const lump=obj(rock,new T.DodecahedronGeometry(.045+rand()*.062),[0x343245,0x292339,0x2e2e3e,0x1b1a23][i%4],
      Math.sin(a)*.166,.023+rand()*.064,Math.cos(a)*.166)
    lump.rotation.set(a,.323*i,rand()*1.1)
  }
  bake(rock)
  // A plaited straw cushion sits on top of her hair. Its centre follows the
  // animated head in world space, without changing the character's pose.
  cyl(pad,0x9c603b,0,-.206,0,.211,.054,.163,24)
  for(let i=0;i<28;i++){
    const a=i*PI/14
    oval(pad,i%2?0xe9bc76:0xce854b,Math.sin(a)*.2,-.204,Math.cos(a)*.2,.027,.027,.027)
  }
  bake(pad)
  const coalShadow=shadow(0,0,.87)
  const arch=group(root)
  for(let j=0;j<3;j++){
    const r=.71-.069*j
    const m=obj(arch,new T.TorusGeometry(r,.008,4,64),0xe7a453,0,.026,0,false)
    m.rotation.x=PI/2
  }
  for(let j=0;j<12;j++){
    const a=j*PI/6
    oval(arch,0xffd77e,.77*Math.sin(a),.026,.77*Math.cos(a),.029,.017,.029)
  }
  bake(arch)
  const glow=halo(root,0,0,0,1.34,0xffc05b,.43)
  const flame=halo(root,grate.x,grate.y,grate.z,2.33,0xffac28,.57)
  const at=V(),target=V(),tail=V()
  function draw(t,dt,play,yaw){
    const {count,trail,speed,risk,from,lift,drop,release,rest,joy}=play
    const span=clamp(speed/2.5)
    const here=hero.root.position
    if(head)head.getWorldPosition(at)
    else at.copy(here).add(V(0,1.24,0))
    at.y+=.376
    const tilt=(.017+.173*risk)*Math.sin(t*9.27)
    coal.position.copy(at)
    coal.rotation.set(.041*Math.sin(t*7.4)*span,hero.root.rotation.y,tilt)
    pad.visible=!drop&&release<=0
    if(drop){
      const u=smooth(drop.fall)
      coal.position.lerp(drop.where,u)
      coal.rotation.z=-u*2.73
    }else if(lift<1){
      coal.position.lerp(from,1-smooth(lift))
      coal.position.y+=.32*Math.sin(PI*lift)
    }else if(release>0){
      coal.position.lerpVectors(from,grate,release)
      coal.position.y+=.73*Math.sin(PI*release)
      coal.rotation.x+=release*4.37
    }
    coal.visible=release<1&&(hero.root.visible||drop||release>0)
    coal.scale.setScalar(1-.83*clamp((release-.812)/.188))
    coalShadow.visible=coal.visible
    coalShadow.position.set(coal.position.x,.021,coal.position.z)
    flame.visible=release>0
    flame.material.opacity=.337+.66*Math.sin(release*PI*.73)
    arch.visible=!drop&&release===0
    const mark=count<3?tin:hearth
    arch.position.set(mark[0],0,mark[1]);arch.rotation.y=t*.41
    glow.visible=arch.visible
    glow.position.set(mark[0],.069,mark[1]);glow.material.opacity=.46+.126*Math.sin(t*5.774)
    for(let i=0;i<3;i++){
      if(i>=count){
        target.set(tin[0]+(i===1?-.563:.582),0,tin[1]+.323)
      }else{
        let remaining=.547+i*.448
        tail.copy(here)
        for(let j=trail.length-1;j>=0&&remaining>0;j--){
          const p=trail[j],d=tail.distanceTo(p)
          if(d>0)tail.lerp(p,Math.min(remaining/d,1))
          remaining-=d
        }
        const side=[-.588,.624,-.033][i]
        const back=[.212,.03,.775][i]
        const x=side*Math.cos(yaw)+back*Math.sin(yaw)
        const z=back*Math.cos(yaw)-side*Math.sin(yaw)
        target.copy(tail)
        target.x+=x*.42;target.z+=z*.42
        at.set(here.x+x,0,here.z+z)
        target.lerp(at,rest)
      }
      friends[i].move(t,dt,target,i<count?speed:0,joy,yaw,risk*.69)
    }
  }
  function destroy(){
    root.removeFromParent()
    const used=new Set()
    root.traverse(o=>{
      if(!o.isSprite&&o.geometry)used.add(o.geometry)
      if(o.material)used.add(o.material)
    })
    for(const o of used)o.dispose()
  }
  return {draw,destroy,coal,root}
}

export function createSoot(api){
  const {state,feet,hero,toast,popup,panel,openPanel,sfx}=api
  let world,scene,p
  const active=id=>id==='furnace'&&scene&&world===state().world
  const near=([x,z],radius)=>Math.hypot(x-feet.x,z-feet.z)<radius
  const delivered=()=>p.release>=1
  const save=()=>api.save({count:p.count,mode:p.mode,origin:p.origin,delivered:delivered()})
  function dispose(){
    scene?.destroy()
    scene=world=p=null
  }
  function begin(mode,start,count=1,finished=false){
    p={mode,origin:start,count,previous:feet.clone(),trail:[],speed:0,risk:0,still:0,rest:0,
      from:V(origin[0],.245,origin[1]),lift:count===1?0:1,drop:null,release:finished?1:0,joy:0}
    if(count>1)p.from.set(feet.x,1.58,feet.z)
  }
  function enter(id,restore){
    dispose()
    if(id!=='furnace'||state().area!=='boiler')return
    world=state().world
    scene=models(world,hero)
    const prior=restore&&api.load()
    const mode=['normal','steady','together'].includes(prior?.mode)?prior.mode:'normal'
    begin(mode,prior?.origin||[feet.x,feet.z,state().yaw],clamp(prior?.count|0,1,3),prior?.delivered)
    tick(id,0)
  }

  function tick(id,dt){
    if(!active(id))return
    const {elapsed:t,yaw}=state(),d=feet.distanceTo(p.previous)
    const pace=dt>0?d/dt:0
    p.speed=pace
    if(d>.0001&&(!p.trail.length||p.previous.distanceTo(p.trail.at(-1))>.081)){
      p.trail.push(p.previous.clone())
      if(p.trail.length>48)p.trail.shift()
    }
    p.previous.copy(feet)
    p.rest=clamp(p.rest+(pace>.18?-6:2.72)*dt)
    p.joy=Math.max(0,p.joy-2.26*dt)
    if(p.release>0){
      if(!delivered()){
        p.release=clamp(p.release+dt/.699)
        if(delivered()){
          p.joy=1;save();sfx('ok',1.16)
          toast('煤送进了炉膛，三只小家伙都跟上了。',2.12)
        }
      }
    }else if(p.drop){
      p.drop.fall=clamp(p.drop.fall+dt/.365)
    }else{
      p.lift=clamp(p.lift+dt/.57)
      const hard=p.mode==='steady',oldRisk=p.risk
      const strain=d*(pace>3.05?(hard?.331:.13):(hard?.173:.052))
      p.risk=p.mode==='together'?0:clamp(p.risk+(pace<.24?-.91*dt:strain),0,hard?1:.987)
      if(oldRisk<.71&&p.risk>=.71){
        sfx('bell',.71);toast('煤块晃得厉害。停一会儿，等小伙伴跟上来。',1.86)
      }
      if(p.risk===1){
        p.drop={where:V(feet.x,.211,feet.z),fall:0}
        p.still=0;sfx('miss')
        toast('煤块滑下来了。回到它身边再捡一次。',2.13)
      }else{
        const gather=p.count<3
        const inPlace=gather?near(tin,1.61):near(hearth,1.265)
        const settled=inPlace&&pace<.17&&p.risk<.462&&p.lift===1
        p.still=settled?p.still+dt:0
        const delay=p.mode==='together'?.2:gather?.56:.619
        if(p.still>=delay){
          p.still=0;p.joy=1
          if(gather){
            p.count++;sfx('bell',.635+p.count*.19);save()
            if(p.count===3)toast('小伙伴到齐了。一起去工作台左侧的炉口！',2.47)
          }else{
            p.from.copy(scene.coal.position)
            p.release=.001;sfx('bell')
          }
        }
      }
    }
    scene.draw(t,dt,p,yaw)
  }
  function pickUp(){
    if(!p.drop)return
    p.from.copy(p.drop.where)
    p.drop=null;p.lift=p.still=p.risk=0
    sfx('bell');toast('煤块又稳住了。小步走，累了就停一停。',2)
  }
  function guide(){
    if(!active('furnace'))return
    const challenge=p.mode==='steady'
    const rules='先去右边的金平糖罐，停稳等两只精灵跟上。再回到工作台左边的炉火前，站在金圈里等一等。松开方向键或摇杆，就能恢复平衡。'
    const hard='快跑更容易失衡。稳当程度降到零，煤就会落地。走回去捡起，已经跟上的伙伴会等你。'
    openPanel('陪煤灰精灵送煤','<div class="eventBody"><p>'+rules+'</p><div id="gamepad">'+
      '<p class="reply">'+(challenge?'稳煤挑战已开启。'+hard:'可选挑战 · '+hard)+'</p>'+
      '<div class="choices">'+
      '<button data-soot="mode">'+(challenge?'退出挑战，继续普通送煤':'开启稳煤挑战')+'</button>'+
      '<button data-soot="aid">请伙伴搭把手，稳住煤块</button>'+
      '<button data-soot="restart">回到煤堆重试</button></div>'+
      '<button class="accept" data-continue data-soot="back">继续送煤</button></div></div>')
    popup.classList.add('event')
    function bind(name,run){
      panel.querySelector('[data-soot="'+name+'"]').onclick=()=>{
        if(!active('furnace'))return
        popup.close();run();save();tick('furnace',0)
      }
    }
    bind('back',()=>{})
    bind('mode',()=>{
      p.mode=challenge?'normal':'steady';p.risk=0
      if(p.drop)pickUp()
      toast(challenge?'已切换到普通送煤。':'稳煤挑战 · 走上几步，停下恢复。',2)
    })
    bind('aid',()=>{
      p.mode='together';p.risk=0
      if(p.drop)pickUp()
      toast('伙伴们帮你扶好了煤块。跟着路标走吧。',2)
    })
    bind('restart',()=>{
      const {origin:start,mode}=p
      api.relocate(...start)
      begin(mode,start)
      toast('重新从煤堆出发，先去找糖罐旁的伙伴。',2.23)
    })
  }
  function focus(id){
    if(!active(id))return null
    if(p.drop)return [p.drop.where.x,p.drop.where.z,'掉落的煤块',.87]
    if(p.count<3)return [...tin,'糖罐旁的伙伴',1.21]
    if(p.release>0)return null
    return [...hearth,'左侧炉口',1.286]
  }
  function describe(id){
    if(!active(id))return null
    if(delivered())return {title:'炉火烧起来了',note:'分给煤灰精灵每只一颗金平糖',
      action:'放下煤块，分金平糖',run:()=>{if(active(id)&&delivered())api.complete()}}
    if(p.release>0)return {title:'煤块送进炉膛',note:'等小伙伴们跳过来',action:'',run:()=>{}}
    if(p.drop){
      const {x,z}=p.drop.where,ready=near([x,z],1.43)
      return {title:'煤块滑落了',note:'走回落点可以重新捡起，伙伴们会等你',
        action:ready?'捡起煤块':'送煤援助',run:ready?pickUp:guide}
    }
    const gather=p.count<3,close=gather?near(tin,1.61):near(hearth,1.265)
    const mode=p.mode==='steady'?'挑战':p.mode==='together'?'合力':'送煤'
    const label=mode+' · 伙伴 '+p.count+'/3　平衡 '+Math.round(100*(1-p.risk))+'%'
    const note=close?(gather?'松开方向键或摇杆，等伙伴靠过来':'松开方向键或摇杆，站稳后自动送煤'):
      p.risk>.68?'先停一下，恢复平衡再走':
      gather?'顶好煤块，到右边的糖罐旁等伙伴':'回工作台左边，停在炉口前的金圈里'
    return {title:label,note,action:'送煤提示与挑战',run:guide}
  }
  return {enter,tick,describe,focus,dispose,setVisible(v){if(scene)scene.root.visible=v}}
}
