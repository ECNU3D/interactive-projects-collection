// The guide lends its fire to three pairs of matching garden lanterns.
// This module owns only the outdoor portion of the tea-table objective.
import * as T from '../lib/three.module.js'
import {group, paint, rng, batch, box, cyl, line, plane, obj, halo, fadeTex, clamp, PI} from './art.js'

const tau=2*PI
const motifs=[
  {name:'月牙',paper:'#ffe8aa',dye:'#7b462c',light:0xffc76c,pitch:1},
  {name:'梅花',paper:'#ffd7c3',dye:'#9e3337',light:0xff9166,pitch:1.25},
  {name:'枫叶',paper:'#c7f6dc',dye:'#265850',light:0x80efaf,pitch:1.5},
]
// Coordinate the pauses with full footfalls of the marsh's jumping lamp.
const rows=[
  {at:'木门前',hop:2,z:9.72,x:2.54,symbols:[0,2]},
  {at:'花篱旁',hop:8,z:3.32,x:2.38,symbols:[0,1]},
  {at:'屋檐下',hop:11,z:-.12,x:2.56,symbols:[2,1]},
]
const last=rows.length
const tea=[-.85,-6.85,'茶桌',1.42]
const stop=k=>rows[k]?.hop??14
const side=k=>rows[k].symbols[0]===k?'左':'右'

// Paper, brushwork, and the tiny brass pins are drawn once. The same seal
// appears on the wooden token, each corresponding lamp and its ground image.
function seal(which,coin=false){
  const {paper,dye}=motifs[which],rand=rng(719+which)
  return paint(256,256,c=>{
    const circle=(x,y,r,fill)=>{
      c.fillStyle=fill
      c.beginPath();c.arc(x,y,r,0,tau);c.fill()
    }
    if(coin){
      circle(128,128,127,'#4e2b23')
      circle(128,128,121,'#edb361')
      circle(128,128,113,dye)
      circle(128,128,108,paper)
      for(let j=0;j<5;j++){
        const a=tau*j/5
        circle(128+116*Math.sin(a),128+116*Math.cos(a),4,'#fff4ad')
      }
      c.beginPath();c.arc(128,128,107,0,tau);c.clip()
    }else{
      const g=c.createLinearGradient(0,0,256,0)
      g.addColorStop(0,'#a55a38');g.addColorStop(.095,paper)
      g.addColorStop(.51,'#fffad9');g.addColorStop(.91,paper);g.addColorStop(1,'#ae6039')
      c.fillStyle=g;c.fillRect(0,0,256,256)
      for(let y=0;y<256;y+=16){
        c.fillStyle='#7c381936';c.fillRect(0,y,256,1.5)
        c.fillStyle='#fff4c575';c.fillRect(0,y+1.5,256,2)
      }
      for(const y of [12,20,235,243]){
        c.fillStyle=dye;c.fillRect(0,y,256,2)
      }
    }
    for(let i=0;i<1050;i++){
      c.fillStyle=i%2?'#fffcdb42':'#87462211'
      c.fillRect(rand()*256,rand()*256,1+rand()*18,.5+rand()*2)
    }
    c.translate(128,128)
    c.fillStyle=dye
    if(which===0){
      c.rotate(-.29)
      c.beginPath()
      c.moveTo(14,-77)
      c.bezierCurveTo(-84,-104,-122,51,-24,76)
      c.bezierCurveTo(8,86,62,76,74,22)
      c.bezierCurveTo(11,77,-67,-29,14,-77)
      c.fill()
      const star=(x,y,s)=>{
        c.beginPath();c.moveTo(x,y-s);c.lineTo(x+s*.3,y-s*.28);c.lineTo(x+s,y)
        c.lineTo(x+s*.3,y+s*.26);c.lineTo(x,y+s);c.lineTo(x-s*.3,y+s*.26)
        c.lineTo(x-s,y);c.lineTo(x-s*.3,y-s*.28);c.closePath();c.fill()
      }
      star(37,-33,28);star(70,-58,10)
    }else if(which===1){
      for(let i=0;i<5;i++){
        c.beginPath();c.moveTo(0,4)
        c.bezierCurveTo(-93,-78,1,-101,0,-75)
        c.bezierCurveTo(15,-107,88,-72,0,4);c.fill()
        c.rotate(tau/5)
      }
      circle(0,0,17,paper)
      for(let i=0;i<10;i++){
        const a=tau*i/10
        circle(Math.sin(a)*26,Math.cos(a)*26,4,paper)
      }
    }else{
      c.rotate(.22)
      for(let i=-2;i<=2;i++){
        const r=i*.661
        c.save();c.rotate(r);c.scale(1,1-Math.abs(i)*.089)
        c.beginPath();c.moveTo(0,37)
        for(const [x,y] of [[-17,-23],[-8,-15],[-21,-52],[-11,-43],[0,-94],[12,-45],[22,-50],[9,-17],[19,-21]])c.lineTo(x,y)
        c.closePath();c.fill();c.restore()
      }
      c.strokeStyle=dye;c.lineWidth=9
      c.beginPath();c.moveTo(0,22);c.quadraticCurveTo(-6,59,-28,79);c.stroke()
    }
  })
}

function makeGarden(world){
  const parent=world.root,g=group(parent),frame=group(g)
  g.name='沼底 · 寻纹引灯'
  const wood=new T.MeshLambertMaterial({color:0x733b29})
  const eaves=new T.MeshLambertMaterial({color:0x224242})
  const brass=new T.MeshLambertMaterial({color:0xd59854})
  const stone=new T.MeshLambertMaterial({color:0x686254})
  const paper=motifs.map((_,i)=>seal(i)),tokens=motifs.map((_,i)=>seal(i,true))
  const blocks=parent.userData.blocks,owned=[]
  const panels=[],lights=[]
  const litFloor=new T.MeshBasicMaterial({map:fadeTex,color:0xffc362,
    transparent:true,opacity:.61,depthWrite:false,blending:T.AdditiveBlending})
  for(const [k,row] of rows.entries())for(const [j,which] of row.symbols.entries()){
    const sign=j===0?-1:1,x=row.x*sign,z=row.z
    const bounds=[x-.43,x+.43,z-.43,z+.43]
    owned.push(bounds);blocks.push(bounds)
    const post=group(frame,x,0,z)
    cyl(post,stone,0,.086,0,.296,.18,.373,8)
    cyl(post,wood,0,.488,0,.079,.774,.116,8)
    for(const y of [.181,.236,.714,.79])cyl(post,brass,0,y,0,.117,.042,.122,10)
    for(const s of [-1,1]){
      line(post,wood,[0,.58,0],[s*.269,.901,0],.036)
      line(post,wood,[0,.58,0],[0,.901,s*.269],.036)
    }
    box(post,wood,0,.901,0,.687,.105,.687)
    box(post,brass,0,.957,0,.643,.042,.643)
    for(const a of [-1,1])for(const b of [-1,1]){
      box(post,wood,a*.285,1.282,b*.285,.052,.65,.052)
      box(post,brass,a*.285,1.011,b*.285,.067,.074,.067)
    }
    box(post,wood,0,1.611,0,.751,.081,.751)
    for(const [y,a,b,h,m] of [[1.67,.594,.659,.059,brass],[1.771,.144,.643,.179,eaves],[1.874,.092,.144,.082,brass]]){
      cyl(post,m,0,y,0,a,h,b,4).rotation.y=PI/4
    }
    cyl(post,eaves,0,1.939,0,.034,.088,.068,8)
    for(const s of [-1,1]){
      line(post,eaves,[s*.444,1.682,-.444],[s*.514,1.759,-.514],.041,.019)
      line(post,eaves,[s*.444,1.682,.444],[s*.514,1.759,.514],.041,.019)
    }
    const face=new T.MeshBasicMaterial({map:paper[which]})
    const shell=group(g,x,1.286,z)
    for(let i=0;i<4;i++){
      const a=i*PI/2
      plane(shell,face,.286*Math.sin(a),0,.286*Math.cos(a),.549,.604).rotation.y=a
    }
    batch(shell,false)
    const pool=group(g,x,.032,z)
    plane(pool,litFloor,0,0,0,3.18,3.18).rotation.x=-PI/2
    batch(pool,false)
    const gleam=halo(g,x,1.301,z+.188,2.432,motifs[which].light,.58)
    const spark=halo(g,x,1.941,z,.707,0xffdf7d,.788)
    panels.push({x,z,k,which,face,pool,gleam,spark,miss:0,wave:0})
    if(which===k)lights.push(panels.at(-1))
  }
  batch(frame,false)
  const holder=group(g),wire=group(holder)
  const sealMat=new T.MeshBasicMaterial({map:tokens[0],alphaTest:.38,side:T.DoubleSide})
  // A hanging, two-sided enamel token over the original hopping lamp.
  obj(holder,new T.PlaneGeometry(.68,.68),sealMat,0,0,.027,false)
  cyl(wire,brass,0,0,0,.328,.039,.328,32).rotation.x=PI/2
  plane(wire,sealMat,0,0,-.024,.68,.68).rotation.y=PI
  line(wire,brass,[0,-.41,0],[0,-.317,0],.02)
  for(let s of [-1,1]){
    line(wire,wood,[s*.273,-.157,0],[s*.294,-.415,0],.009)
    cyl(wire,brass,s*.294,-.422,0,.018,.057,.041,6)
  }
  batch(wire,false)
  const keyLight=halo(holder,0,0,0,1.314,0xffad5b,.483)
  const fireflies=new T.BufferGeometry()
  const trail=new Float32Array(36*3)
  fireflies.setAttribute('position',new T.BufferAttribute(trail,3).setUsage(T.DynamicDrawUsage))
  const points=new T.Points(fireflies,new T.PointsMaterial({map:fadeTex,transparent:true,
    depthWrite:false,size:.194,color:0xffde73,blending:T.AdditiveBlending}))
  points.frustumCulled=false;g.add(points)
  function draw(t,k,hops,hint){
    const d=hops/14,air=Math.sin(PI*(hops%1))
    const x=-.92+.867*Math.sin(PI*d)-.76*d**4,z=11.8-14.56*d
    holder.position.set(x,2.184+.257*air+.038*Math.sin(t*2),z)
    holder.rotation.set(.033*Math.sin(t*3),.147*Math.cos(t*1.91),.055*Math.sin(t*2.5))
    holder.visible=k<last
    sealMat.map=tokens[k]||tokens[2]
    keyLight.material.opacity=.47+.127*Math.sin(t*3.14)
    for(const p of panels){
      const active=p.k===k,lit=p.k<k&&p.which===p.k
      const pulse=.5+.5*Math.sin(t*3+.12*p.x)
      const level=lit?1.27:active?.72+.092*pulse:.236
      p.face.color.setRGB(level,level,level)
      if(t<p.miss)p.face.color.setRGB(.99,.207,.136)
      p.pool.visible=lit
      p.gleam.material.opacity=lit?.75+.091*pulse:active?.153:.038
      p.spark.visible=active||lit
      p.spark.material.opacity=lit?.438:active?.46+.45*pulse:0
      if(p.wave>t)p.gleam.scale.setScalar(2.541+(p.wave-t)*1.716)
    }
    points.visible=k===last||hint>=2
    if(!points.visible)return
    const target=lights[k]||{x:0,z:-4.71}
    points.material.color.setHex(k<last?motifs[k].light:0xffcc71)
    for(let i=0;i<36;i++){
      const u=(t*.56+i/36)%1,arc=Math.sin(u*PI),a=t*2.42+i*2.4
      trail[i*3]=x+(target.x-x)*u+.126*arc*Math.cos(a)
      trail[i*3+1]=1.391+.75*arc+.141*Math.sin(a)+.183*u
      trail[i*3+2]=z+(target.z-z)*u+.112*arc*Math.sin(a)
    }
    fireflies.attributes.position.needsUpdate=true
  }
  function destroy(){
    g.removeFromParent()
    for(const b of owned){
      const index=blocks.indexOf(b)
      if(index!==-1)blocks.splice(index,1)
    }
    const used=new Set()
    g.traverse(o=>{
      if(!o.isSprite&&o.geometry)used.add(o.geometry)
      if(o.material)used.add(o.material)
    })
    for(const obj of [...used,...tokens,...paper])obj.dispose()
  }
  return {panels,lights,draw,destroy,root:g}
}

export function createLanterns(api){
  const {state,feet,toast,popup,panel,sfx,openPanel}=api
  let scene,world,stage=0,hint=0,hops=0
  const active=id=>id==='tea'&&scene&&state().world===world
  const save=()=>api.save({lit:stage,hint})
  const near=(x,z,d)=>Math.hypot(x-feet.x,z-feet.z)<=d
  const candidate=()=>scene.panels.find(p=>p.k===stage&&near(p.x,p.z,1.53))
  const guidePos=()=>{
    const d=hops/14
    return [-.92+.867*Math.sin(PI*d)-.76*d**4,11.8-d*14.56]
  }
  function dispose(){
    if(scene){
      scene.destroy()
      world.startGuide?.(state().elapsed-30)
      scene=null;world=null
    }
  }
  function enter(id,restore){
    dispose()
    if(id!=='tea'||state().area!=='marsh')return
    world=state().world
    const progress=restore?api.load():null
    stage=clamp(Number(progress?.lit)|0,0,last)
    hint=clamp(Number(progress?.hint)|0,0,2)
    hops=restore?stop(stage):0
    scene=makeGarden(world)
    tick(id,0)
  }
  function tick(id,dt){
    if(!active(id))return
    const t=state().elapsed
    // Wait on the near side of the gate for a trailing player. When the
    // player runs ahead the lamp catches up, without a time limit.
    const step=11.8-feet.z
    const next=stage===last?14:Math.min(stop(stage),Math.ceil((step+2.8)/1.04))
    const speed=clamp(2.02+(step-hops*1.04)*.68,1.66,5.92)
    const before=hops
    hops=Math.max(hops,Math.min(next,hops+dt*speed))
    world.startGuide(t-hops*9.48/14)
    if(stage<last&&before<stop(stage)&&hops===stop(stage))sfx('bell',motifs[stage].pitch)
    scene.draw(t,stage,hops,hint)
  }
  function kindle(p){
    if(!active('tea')||p.k!==stage)return
    const now=state().elapsed
    if(p.which!==stage){
      p.miss=now+.55
      sfx('miss')
      toast('灯芯又暗了。看看引路灯顶上的木牌，找相同的花纹。',2.7)
      return
    }
    p.wave=now+.965
    sfx('ok',motifs[p.which].pitch)
    stage++;hint=0;save()
    toast(stage===last?'三盏庭灯都亮了。跟着萤火走进小屋。':motifs[p.which].name+'灯亮了。跟紧引路灯，木牌换了花纹。',2.4)
    tick('tea',0)
  }
  function restart(){
    popup.close()
    stage=hint=hops=0
    api.relocate(.02,11.661,0)
    save();tick('tea',0)
    toast('回到小路起点。引路灯正在等你。',2)
  }
  function ask(){
    if(!active('tea')||stage===last)return
    const row=rows[stage],symbol=motifs[stage]
    const text=[
      '引路灯把木牌举了起来。它停下时，看看哪一边的庭灯上也画着同样的花纹。走近那盏灯，按 E 或点互动按钮。',
      '木牌上是'+symbol.name+'。去'+row.at+'找画着'+symbol.name+'的灯。如果看不清图案，可以靠近读灯名。',
      '面向小屋，走到'+row.at+side(stage)+'边的'+symbol.name+'灯旁。跟着金色路标和萤火也能找到它。'
    ]
    openPanel('引路灯的木牌　'+(stage+1)+' / 3',
      '<div class="eventBody"><p>'+text[hint]+'</p><div id="gamepad">'+
      '<div class="choices">'+
      (hint===0?'<button data-lamp="next">再看清一点</button>':
      hint===1?'<button data-lamp="next">请它指路</button>':
      '<button data-lamp="assist">请伙伴代点这一盏</button>')+
      '<button data-lamp="reset">重新点灯</button></div>'+
      '<button class="accept" data-continue data-lamp="back">继续找灯</button></div></div>')
    popup.classList.add('event')
    function bind(id,run){
      const b=panel.querySelector('[data-lamp="'+id+'"]')
      if(b)b.onclick=()=>{if(active('tea'))run()}
    }
    bind('back',()=>popup.close())
    bind('next',()=>{
      hint=Math.min(2,hint+1);save();sfx('bell',symbol.pitch);ask()
    })
    bind('assist',()=>{popup.close();kindle(scene.lights[stage])})
    bind('reset',()=>{
      openPanel('从第一盏灯重来？','<div class="eventBody"><p>只重置庭灯。已经夹进手记的拾遗会保留。</p><div id="gamepad">'+
        '<button data-lamp="confirm">回到小路起点</button><button class="accept" data-continue data-lamp="cancel">保留进度</button></div></div>')
      popup.classList.add('event')
      bind('confirm',restart);bind('cancel',()=>popup.close())
    })
  }
  function focus(id){
    if(!active(id))return null
    if(stage===last)return tea
    const p=scene.lights[stage]
    if(hint===2)return [p.x,p.z,motifs[stage].name+'灯',2.16]
    if(candidate())return null
    const [x,z]=guidePos()
    return near(x,z,3.58)?null:[x,z,'看引路灯的木牌',2.78]
  }
  function describe(id){
    if(!active(id))return null
    if(stage===last){
      const ready=near(tea[0],tea[1],1.84)
      return {title:'把印章亲自还给钱婆婆',note:'沿着萤火进屋，走到左手边的茶桌前',
        action:ready?'还印章，替白龙道歉':'',
        run:()=>{if(ready&&active(id))api.complete()}}
    }
    const p=candidate(),row=rows[stage]
    const target=motifs[stage].name,far=feet.z<row.z-1.85
    const note=p?'与木牌比对，退回小路可请引路灯帮忙':hint===2?'跟着萤火到'+row.at+'的'+target+'灯旁':
      hint===1?'找'+row.at+'的'+target+'灯，靠近可读出灯名':
      far?'走过头了，回到'+row.at+'找引路灯':
      '看木牌花纹，走近'+row.at+'同纹的庭灯点亮它'
    return {title:'陪引路灯穿过庭院　'+stage+' / 3',note,
      action:p?'点亮'+motifs[p.which].name+'灯':'请引路灯帮忙',
      run:()=>{if(active(id)){if(p)kindle(p);else ask()}}}
  }
  return {enter,tick,describe,focus,dispose,setVisible(v){if(scene)scene.root.visible=v}}
}
