import * as T from '../lib/three.module.js'
import {PI,clamp,group,oval,line,rng,batch} from './art.js'

// Wheel-local coordinates match the bath prop. Both the hall and close-up
// read this rig. The near view projects its clay, spokes and grips onto a
// painted backdrop, so opening the puzzle needs no additional WebGL context.
const V=(...a)=>new T.Vector3(...a),W=760,H=424,TAU=PI*2
const views=['左侧','正面','右侧'],aims=[.95,.155,-.74]
const patches=[
 // lateral offset, height, depth, radius, reachable angle
 [.095,.645,.315,.181,0],[.38,.116,.047,.197,0],
 [.102,.637,0,.184,1],[.046,.179,.028,.206,1],
 [.095,.635,-.31,.186,2],[-.221,.338,-.038,.195,2]
]
const grips=[V(.095,.64,.29),V(.095,.64,-.29)]
const tone=[0x826031,0x9c6f33,0x634731,0xa1753c,0x726033]
function rig(){
 const root=group(),wheel=group(root,1.185,1.48,.075),r=rng(2701)
 root.position.set(-4.45,0,3.1)
 wheel.rotation.set(-.58,0,-.38)
 const fittings=group(wheel)
 for(const s of [-1,1]){
  line(fittings,0x493433,[.095,.64,s*.166],[.095,.64,s*.353],.053,.059,14)
  for(let j=0;j<4;j++){
   const z=s*(.169+j*.057)
   line(fittings,j===0||j===3?0xc8a868:0x604237,[.095,.64,z],[.095,.64,z+s*.012],.061,.061,12)
  }
 }
 line(fittings,0x829a91,[.095,.64,-.161],[.095,.64,.161],.039)
 line(fittings,0xd9ab58,[.081,.567,0],[.108,.687,0],.048)
 batch(fittings,false)
 const spots=patches.map(([x,y,z,d])=>{
  const node=group(wheel,x,y,z)
  const clods=[]
  for(let i=0;i<19;i++){
   const a=i*2.39996,h=2*i/19-1,j=d*Math.sqrt(1-h*h)*.76
   const f=i===0?d:d*(.36+r()*.32)
   const dx=i===0?0:Math.cos(a)*j,dy=i===0?0:d*h*.72,dz=i===0?0:Math.sin(a)*j
   const color=tone[Math.floor(r()*tone.length)]
   oval(node,color,dx,dy,dz,f,f*.995,f*.965)
   clods.push({center:V(dx,dy,dz),r:f,color:'#'+color.toString(16)})
  }
  batch(node,false)
  return {node,clods,d}
 })
 root.updateMatrixWorld(true)
 return {root,wheel,spots,refresh(level){
  spots.forEach(({node},k)=>{
   node.visible=level[k]<100
   node.scale.setScalar(.34+.66*Math.sqrt(1-level[k]/100))
  })
  root.updateMatrixWorld(true)
 }}
}
function ellipse(c,x,y,rx,ry,color,rotation=0){
 c.beginPath();c.ellipse(x,y,rx,ry,rotation,0,TAU);c.fillStyle=color;c.fill()
}
function path(c,points,color,width){
 c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y))
 c.lineCap='round';c.lineJoin='round';c.strokeStyle=color;c.lineWidth=width;c.stroke()
}
function clod(c,x,y,f,color,lit,seed){
 // Vary the lumpy silhouette and drag the wet pigment down its shaded edge.
 const a=seed*1.764,fall=f*(.11+.36*Math.sin(a)**2)
 c.save();c.translate(x,y);c.rotate(.24*Math.sin(a))
 c.beginPath();c.moveTo(-f,0)
 c.bezierCurveTo(-f*.88,-f*1.35,0,-f*1.03,.43*f,-.91*f)
 c.bezierCurveTo(1.12*f,-.65*f,1.04*f,.17*f,.88*f,.58*f)
 c.bezierCurveTo(.65*f,.93*f,.5*f,.72*f,.45*f,1.03*f+fall)
 c.bezierCurveTo(.26*f,1.4*f+fall,.105*f,.82*f,-.13*f,.94*f)
 c.bezierCurveTo(-.64*f,1.17*f,-1.1*f,.59*f,-f,0)
 c.fillStyle=color;c.fill()
 c.strokeStyle='#493124a6';c.lineWidth=1.5;c.stroke()
 c.clip()
 const wash=c.createLinearGradient(-f*.46,-f,f*.51,.92*f)
 wash.addColorStop(0,lit?'#ffd59366':'#dbac673c')
 wash.addColorStop(.37,'#f2a76108');wash.addColorStop(1,'#38232389')
 c.fillStyle=wash;c.fillRect(-f*1.1,-f*1.2,2.3*f,3.1*f)
 ellipse(c,-f*.29,-f*.729,f*.34,f*.069,lit?'#fff5af85':'#ead69d67',-.42)
 ellipse(c,-f*.64,-f*.44,f*.091,f*.058,'#ffe8a56c',-.44)
 ellipse(c,.17*f,-.69*f,.074*f,.033*f,'#edd48a65')
 if(seed%4===0)path(c,[[.11*f,.31*f],[.276*f,.76*f],[.283*f,.97*f+fall]],'#f3cc9045',f*.077)
 c.restore()
}
function clearWater(c,p){
 if(p===0)return
 const r=rng(729),y=H-24-p*37
 c.save();c.globalAlpha=.25+.75*p
 const wash=c.createLinearGradient(0,y,0,H)
 wash.addColorStop(0,'#c1dbbd');wash.addColorStop(.3,'#87b7a8');wash.addColorStop(1,'#548f8b')
 c.fillStyle=wash;c.beginPath();c.moveTo(0,H)
 for(let x=0;x<=W+8;x+=6)c.lineTo(x,y+8*Math.sin(x*.043)+4*Math.cos(x*.083))
 c.lineTo(W,H);c.fill()
 for(let j=0;j<96;j++){
  const x=r()*W
  const h=y+8*Math.sin(x*.043)+4*Math.cos(x*.083)
  ellipse(c,x,h+2*r(),3+r()*11,1+r()*5,'#f7f4d6a5')
  ellipse(c,x,h+r()*77,2+r()*28,.5+r()*2,j%3?'#ddf6ee80':'#1e797b6c')
 }
 c.restore()
}
function background(){
 const canvas=document.createElement('canvas')
 canvas.width=W;canvas.height=H
 const c=canvas.getContext('2d'),r=rng(270)
 const wash=c.createLinearGradient(0,0,0,H)
 wash.addColorStop(0,'#63332b');wash.addColorStop(.48,'#c79558');wash.addColorStop(1,'#97703b')
 c.fillStyle=wash;c.fillRect(0,0,W,H)
 for(let j=0;j<18;j++){
  const x=j*48-15
  c.fillStyle=j%3?'#edc68641':'#793d2b3b';c.fillRect(x,0,46,290)
  c.fillStyle='#431d236b';c.fillRect(x+45,0,2,254)
  for(let i=0;i<18;i++){
   const h=r()*171,t=x+r()*46
   path(c,[[t,h],[t+2,h+35],[t-1,h+92]],i%2?'#41262a1a':'#fff6bd21',r()*3+.5)
  }
 }
 for(const x of [65,640]){
  path(c,[[x,0],[x,212]],'#703c28',22)
  path(c,[[x,0],[x,212]],'#b13c2d',15)
  for(const y of [44,65])path(c,[[x-12,y],[x+12,y]],'#e0ae56',6)
 }
 const water=c.createLinearGradient(0,219,0,H)
 water.addColorStop(0,'#9e8850');water.addColorStop(1,'#728278')
 c.fillStyle=water;c.fillRect(0,236,W,H-236)
 for(let j=0;j<740;j++)ellipse(c,r()*W,232+r()*(H-232),r()*31,.5+2*r(),j%2?'#ffefa42c':'#35293324')
 for(let j=0;j<93;j++){
  const x=26+r()*679,d=(x-W*.5)/(W*.44),y=130+d*d*192+r()*100
  const f=20+r()*51
  ellipse(c,x,y,f,1.1*f,'#4e342c')
  ellipse(c,x,y-3,f*.982,1.07*f,['#8c6b3b','#725530','#685533','#92723e'][j%4])
  ellipse(c,x-f*.3,y-f*.747,f*.257,f*.068,'#e0b66f63',-.42)
  if(j%3===1)ellipse(c,x,y+f*.5,f*.386,f*1.22,'#684c30',.09)
 }
 for(let j=0;j<88;j++){
  const x=r()*W
  ellipse(c,x,H-37+r()*58,22+r()*69,14+r()*24,'#947642')
 }
 for(let i=0;i<4600;i++)ellipse(c,r()*W,r()*H,.4+r()**3*7,r()+.28,i%2?'#271e1916':'#fdf5c417',r()-.5)
 return canvas
}
function painting(scene){
 const back=background(),span=2.14,unit=W/span
 const camera=new T.OrthographicCamera(-span/2,span/2,H/(2*unit),-H/(2*unit),.01,20)
 const center=V(.103,.328,0).applyMatrix4(scene.wheel.matrixWorld)
 function project(v,node=scene.wheel){
  const p=v.clone().applyMatrix4(node.matrixWorld).project(camera)
  return [(p.x+1)*W/2,(1-p.y)*H/2,p.z]
 }
 function look(index){
  const theta=aims[index]
  camera.position.copy(center).add(V(4*Math.cos(theta),1.53,4*Math.sin(theta)))
  camera.lookAt(center);camera.updateMatrixWorld()
  const targets=scene.spots.map(({node})=>project(V(),node))
  const handles=grips.map(p=>project(p))
  return {targets,handles}
 }
 function machine(c){
  const p=(x,y,z=0)=>project(V(x,y,z))
  const rim=f=>Array.from({length:65},(_,i)=>p(Math.cos(i*TAU/64)*f,Math.sin(i*TAU/64)*f))
  path(c,rim(.395),'#422d2a',31)
  path(c,rim(.397),'#574439',24)
  path(c,rim(.359),'#c3b47d',7)
  path(c,rim(.373),'#896847',3)
  for(let i=0;i<9;i++){
   const x=.357*Math.cos(i*PI/9),y=.357*Math.sin(i*PI/9)
   path(c,[p(x,y),p(-x,-y)],'#614933',4)
   path(c,[p(x,y),p(-x,-y)],'#c9ae70',2)
  }
  const hub=p(0,0)
  ellipse(c,hub[0],hub[1],19,19,'#4b2e28')
  ellipse(c,hub[0]-2,hub[1]-3,13,13,'#ab9561')
  const pole=[hub,p(.095,.64)],bar=[p(.095,.64,-.34),p(.095,.64,.34)]
  for(const pts of [pole,bar]){
   path(c,pts,'#362831',26);path(c,pts,'#658380',20)
   path(c,pts.map(([x,y])=>[x-4,y-4]),'#c6ddd2',6)
  }
  for(const s of [-1,1]){
   const ends=[p(.095,.64,s*.173),p(.095,.64,s*.354)]
   path(c,ends,'#311f25',41);path(c,ends,'#724437',33)
   path(c,ends.map(([x,y])=>[x,y-8]),'#aa6446',5)
   for(let j=0;j<7;j++){
    const [x,y]=p(.095,.64,s*(.164+j*.031))
    const dx=ends[1][0]-ends[0][0],dy=ends[1][1]-ends[0][1],d=Math.hypot(dx,dy)||1
    const a=dy*15/d,b=-dx*15/d
    path(c,[[x+a,y+b],[x-a,y-b]],j%6?'#4c302b':'#ebc668',j%6?2:5)
   }
  }
  const n=p(.095,.64)
  ellipse(c,n[0],n[1],17,16,'#4c302d');ellipse(c,n[0],n[1],14,13,'#deb976')
  ellipse(c,n[0],n[1],5,5,'#885633')
 }
 function draw(c,aim,level,angle){
  c.drawImage(back,0,0)
  machine(c)
  const list=[]
  scene.spots.forEach(({node,clods},k)=>{
   if(level[k]===100)return
   for(const {center,r,color} of clods){
    const [x,y,z]=project(center,node)
    list.push({x,y,z,size:r*node.scale.x*unit,color,k})
   }
  })
  list.sort((a,b)=>b.z-a.z)
  for(const {x,y,size:f,color,k} of list)clod(c,x,y,f,color,patches[k][4]===angle,Math.floor(3*x+7*y))
  clearWater(c,level.reduce((a,b)=>a+b,0)/(100*level.length))
  aim.targets.forEach(([x,y],k)=>{
   if(level[k]>=100||patches[k][4]!==angle)return
   c.lineWidth=2;c.strokeStyle='#ffe6a6';c.beginPath();c.arc(x,y,24,0,TAU);c.stroke()
   c.strokeStyle='#a2fff2';c.lineWidth=5;c.beginPath();c.arc(x,y,24,-PI/2,level[k]*TAU/100-PI/2);c.stroke()
   c.fillStyle='#fff2ba';c.beginPath();c.moveTo(x,y-12);c.bezierCurveTo(x-25,y+19,x+25,y+19,x,y-12);c.fill()
  })
 }
 return {look,draw}
}
function stream(c,x,y,t,r,on){
 c.lineWidth=2;c.strokeStyle=on?'#befaf6':'#fff4d4'
 c.beginPath();c.arc(x,y,r,0,TAU);c.stroke()
 if(!on){
  for(const d of [-1,1]){
   path(c,[[x+d*(r+7),y],[x+d*(r-7),y]],'#fff7d7',3)
   path(c,[[x,y+d*(r+7)],[x,y+d*(r-7)]],'#fff7d7',3)
  }
  return
 }
 for(let j=0;j<8;j++){
  c.beginPath();c.moveTo(80+j*2,H+18)
  c.quadraticCurveTo(92+.38*x+4*Math.sin(t*12+j),y-98+8*Math.sin(t*15+j),x+Math.cos(t*17+j)*11,y+6*Math.sin(t*11+j))
  c.strokeStyle=j%3?'#8adceb9c':'#eaffffd9';c.lineWidth=j%3?10:3;c.stroke()
 }
 for(let i=0;i<29;i++){
  const p=(t*1.86+i*.3819)%1,a=i*2.4,d=p*91
  ellipse(c,x+d*Math.cos(a),y+d*Math.sin(a)*.66-143*p*(1-p),5-3*p,9-5*p,i%2?'#ecffffd4':'#8acdecdd',a-.61)
 }
}

export function createRiver(api){
 const {state,feet,panel,popup,openPanel,sfx}=api
 let scene,world,level,angle,assist=false,held=false,stop=null
 const progress=()=>Math.floor(level.reduce((s,v)=>s+v,0)/level.length)
 const persist=()=>api.save({clay:[...level],angle,assist,held})
 const inScene=id=>id==='thorn'&&world&&world===state().world
 const nearby=()=>Math.hypot(feet.x+1.96,feet.z-3.13)<1.84
 function dispose(){
  stop?.();stop=null
  scene?.root.removeFromParent();world=null
 }
 function enter(id,restore){
  dispose()
  if(id!=='thorn'||state().area!=='hall')return
  const data=restore?api.load():null
  world=state().world
  if(!scene)scene=rig()
  world.root.add(scene.root);scene.root.visible=true
  level=patches.map((_,i)=>clamp(Number(data?.clay?.[i])||0,0,100))
  angle=[0,1,2].includes(data?.angle)?data.angle:1
  assist=!!data?.assist;held=!!data?.held&&progress()===100
  scene.refresh(level)
 }
 function tick(id){
  if(inScene(id))scene.root.position.y=.015*Math.sin(state().elapsed*2)
 }
 function focus(id){
  if(!inScene(id))return null
  return [-1.96,3.13,held?'系上绳子':progress()===100?'握住异物':'用药汤冲洗',1.65]
 }
 function describe(id){
  if(!inScene(id))return null
  const ready=nearby(),p=progress()
  return {
   title:'帮河神洗去淤泥　'+p+'%',
   note:ready?(held?'把绳子系在刚才握住的地方。':'在桶边换个角度，看看泥里到底藏着什么。'):'沿左边走到泥水翻涌的大浴桶旁。',
   action:ready?(held?'系上引绳':p===100?'抓住硬物':p?'继续冲洗':'接过水管'):'',
   run:()=>{if(inScene(id)&&nearby()&&!popup.open)held?api.complete():openBath()}
  }
 }
 function openBath(){
  stop?.()
  openPanel('大浴桶 · 淤泥下的秘密',
   '<div class="riverStep"><div class="riverMeter"><strong>冲洗进度</strong><progress max="100"></progress><output></output></div>'+
   '<div class="riverViewport"><canvas id="riverAim" tabindex="0" width="'+W+'" height="'+H+'" aria-label="在发亮的水滴上按住冲水。方向键瞄准，空格冲洗，数字键换角度。"></canvas></div>'+
   '<div class="riverControls">'+views.map((v,k)=>'<button data-angle="'+k+'"><kbd>'+(k+1)+'</kbd>'+v+'<span></span></button>').join('')+'<button id="riverGuide">小玲指路</button></div>'+
   '<p role="status"></p><small>拖动或点按冲水　·　方向键瞄准，空格冲水或抓取</small></div>')
  popup.classList.add('event','riverBath')
  const q=s=>panel.querySelector(s),canvas=q('canvas'),c=canvas.getContext('2d')
  const art=painting(scene),progressBar=q('progress'),score=q('output'),help=q('#riverGuide')
  const directions=Array.from(panel.querySelectorAll('[data-angle]')),label=q('[role=status]')
  let aim=art.look(angle),cursor=[W/2,H*.49],timer,last=0,lastBell=0,miss=0,show=false,down=null
  const live=()=>popup.open&&canvas.isConnected&&!!world&&!held
  const incomplete=k=>patches.map((p,i)=>p[4]===k&&level[i]!==100?i:null).filter(i=>i!==null)
  const done=()=>level.every(v=>v>=100)
  function suggest(){
   if(done())return '露出来的是车轮。找出车把两端的棕色握把，点一下抓住它。'
   if(!incomplete(angle).length)return '这一面洗净了。换到'+views[views.findIndex((_,i)=>incomplete(i).length)]+'，看看背后的泥。'
   return assist?'小玲帮忙加大了水流，瞄准亮起的水滴。':'按住水滴标记冲掉泥块。每个角度都有两处能冲到的地方。'
  }
  function redraw(){
   if(!live())return
   const pct=progress()
   progressBar.value=pct;score.textContent=pct+'%'
   directions.forEach((el,k)=>{
    el.setAttribute('aria-pressed',String(k===angle))
    const left=incomplete(k).length
    el.querySelector('span').textContent=left?String(left):'✓'
   })
   art.draw(c,aim,level,angle)
   if(show&&done())for(const [x,y] of aim.handles){
    c.strokeStyle='#fff2ad';c.lineWidth=3;c.beginPath();c.arc(x,y,32,0,TAU);c.stroke()
   }
   stream(c,...cursor,performance.now()/1000,assist?48:29,down!==null)
  }
  function pause(){
   clearTimeout(timer);down=null
   if(live())redraw()
  }
  stop=pause
  function change(k){
   pause();angle=k;show=false;aim=art.look(angle)
   label.textContent=suggest();cursor=[W/2,H*.49]
   sfx('bell');persist();redraw();canvas.focus({preventScroll:true})
  }
  directions.forEach((el,k)=>el.onclick=()=>change(k))
  help.onclick=()=>{
   if(!live())return
   pause()
   assist=true
   if(done()){
    cursor=aim.handles[angle===2?1:0].slice(0,2)
    show=true
   }else{
    if(!incomplete(angle).length)change(views.findIndex((_,k)=>incomplete(k).length))
    cursor=aim.targets[incomplete(angle)[0]].slice(0,2)
   }
   persist();redraw()
   label.textContent=done()?'握住亮圈里的棕色手柄。':'水管对准了。按住空格，或按住亮圈冲洗。'
   canvas.focus({preventScroll:true})
  }
  const distance=([x,y])=>Math.hypot(cursor[0]-x,cursor[1]-y)
  function rescue(){
   if(aim.handles.some(p=>distance(p)<(assist?69:48))){
    held=true;persist();sfx('ok');pause()
    api.complete()
   }else{
    show=true;sfx('miss');redraw()
    label.textContent='轮子太滑了，抓住横杆两端深褐色的握把。'
   }
  }
  function spray(strength){
   if(!live()||done()||down===null)return
   const work=incomplete(angle).sort((a,b)=>distance(aim.targets[a])-distance(aim.targets[b]))
   const k=work[0]
   if(k===undefined){pause();return}
   const dist=distance(aim.targets[k]), reach=assist?103:72
   if(dist<reach){
    const old=level[k]
    level[k]=Math.min(100,old+strength*(assist?1.58:1)*(1-.43*dist/reach))
    scene.refresh(level)
    if(Math.floor(level[k]/20)>Math.floor(old/20)||strength>=20)persist()
    if(level[k]>=100){
     sfx('ok')
     if(!incomplete(angle).length)pause()
    }
    label.textContent=suggest()
   }else if(strength>=20){
    if(++miss>=2)assist=true
    label.textContent='冲偏了，移向亮水滴。也可以请小玲指路。'
    if(performance.now()-lastBell>240){sfx('miss');lastBell=performance.now()}
   }
   redraw()
  }
  function flow(){
   if(!live()||down===null||document.hidden||done()){pause();return}
   const now=performance.now(),dt=Math.min(.08,(now-last)/1000)
   last=now;spray(122*dt)
   if(down!==null)timer=setTimeout(flow,35)
  }
  function start(source){
   if(!live()||down!==null)return
   if(done()){rescue();return}
   if(!incomplete(angle).length){label.textContent=suggest();return}
   down=source;last=performance.now()
   spray(26)
   if(down!==null)timer=setTimeout(flow,35)
  }
  function locate(e){
   const r=canvas.getBoundingClientRect()
   cursor=[clamp((e.clientX-r.left)/r.width)*W,clamp((e.clientY-r.top)/r.height)*H]
  }
  canvas.onpointerdown=e=>{
   if(!e.isPrimary||e.button!==0)return
   canvas.focus({preventScroll:true})
   locate(e)
   if(canvas.hasPointerCapture(e.pointerId)===false&&e.isTrusted)canvas.setPointerCapture(e.pointerId)
   start(e.pointerId)
  }
  canvas.onpointermove=e=>{
   if(!e.isPrimary||down!==null&&down!==e.pointerId)return
   locate(e);redraw()
  }
  canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{
   if(down===e.pointerId){pause();persist()}
  }
  canvas.onblur=pause
  canvas.onkeydown=e=>{
   const k='123'.indexOf(e.key)
   if(k>=0){e.preventDefault();change(k);return}
   if(e.code==='Space'||e.code==='Enter'){
    e.preventDefault();if(!e.repeat)start('keys')
    return
   }
   if(!e.code.startsWith('Arrow'))return
   e.preventDefault()
   const d=e.shiftKey?42:18
   cursor[0]=clamp(cursor[0]+d*((e.code==='ArrowRight')-(e.code==='ArrowLeft')),0,W)
   cursor[1]=clamp(cursor[1]+d*((e.code==='ArrowDown')-(e.code==='ArrowUp')),0,H)
   redraw()
  }
  canvas.onkeyup=e=>{if(down==='keys'&&(e.code==='Space'||e.code==='Enter')){pause();persist()}}
  label.textContent=suggest();redraw()
  canvas.focus({preventScroll:true})
 }
 return {enter,dispose,tick,focus,describe,setVisible(on){if(scene)scene.root.visible=!!on}}
}

