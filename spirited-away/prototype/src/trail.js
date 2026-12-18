import * as T from '../lib/three.module.js'
import {PI,clamp,group,obj,oval,cyl,line,paint,plane,shadow,halo,batch} from './art.js'
import {createResident} from './people.js'
import {deck} from './world.js'

// A photograph is both the observation surface and the source of the tokens.
// Coordinates are normalized to the frames supplied with the project.
const clues=[
 {x:-3.2,z:39.35,name:'花束',still:1,u:.558,v:.329,rx:.099,ry:.18,zoom:4,
  prompt:'搬家那天，朋友送的花一直在车里。找到粉色的花束。',tip:'看看后座上那双手抱着的东西。',memory:'车门关上了，朋友送的花还在我怀里。'},
 {x:3.2,z:31.5,name:'烤鸡',still:4,u:.222,v:.669,rx:.082,ry:.112,zoom:6,
  prompt:'好香！谁已经等不及用筷子了？找到用双手拿着的烤鸡。',tip:'往左看，粉色衣服前有一对焦红的翅膀。',memory:'妈妈平时总说，先等大家坐下再吃。今天她先动手了。'},
 {x:-3.2,z:26.65,name:'陶杯',still:4,u:.792,v:.667,rx:.06,ry:.102,zoom:8,
  prompt:'摊上摆了好多盘子，只有一只褐色的小陶杯。找出它。',tip:'银手表旁边，手指握住了杯身。',memory:'爸爸一手拿着筷子，戴表的那只手捧着杯子。'}
]
const counter={x:3.12,z:22.6,name:'父母的摊位'}
const portraits=[['妈妈',.235,.323,4.25],['千寻',.438,.144,8.88],['爸爸',.726,.254,4.27]]
const assignment=[1,0,2]
const lanes=[-4.2,-10.23,-16.1],starts=[.58,-6.65,-12.75,-17.83]
const end=-18.88
const colors={wait:0xff6647,warn:0xffbd55,open:0x7dffd6}
const near=(a,b,r)=>Math.hypot(a.x-b.x,a.z-b.z)<r

// Consolidate the small, opaque decorative meshes. Leave the wisps and
// glints independent, so the player can see which objects remain to inspect.
function enamel(g){
 const material=new T.MeshLambertMaterial({vertexColors:true})
 g.traverse(m=>{
  if(!m.isMesh)return
  m.geometry=m.geometry.clone()
  const n=m.geometry.attributes.normal,col=m.material.color,data=new Float32Array(n.count*3)
  for(let i=0;i<n.count;i++){
   const f=1+.114*n.getY(i)
   data.set([col.r*f,col.g*f,col.b*f],i*3)
  }
  m.geometry.setAttribute('color',new T.BufferAttribute(data,3));m.material=material
 })
 return batch(g,false)
}
function display(root,clue,i){
 const x=Math.sign(clue.x)*4.066,g=group(root,x,0,clue.z),table=group(g)
 const gold=0xe2ae5c,dark=0x4b302d,red=0xab382b,cream=0xffffdd
 g.rotation.y=-Math.sign(x)*.674
 for(let j=0;j<4;j++){
  const a=j*PI/2+.6,dx=Math.sin(a),dz=Math.cos(a)
  line(table,dark,[.244*dx,0,.244*dz],[.177*dx,.75,.177*dz],.027,.037)
  line(table,gold,[.21*dx,.318,.21*dz],[.21*dz,.318,-.21*dx],.011)
 }
 cyl(table,dark,0,.756,0,.322,.077,.312,24)
 cyl(table,gold,0,.79,0,.321,.021,.321,24)
 cyl(table,red,0,.824,0,.329,.052,.328,24)
 cyl(table,cream,0,.88,0,.255,.057,.197,20)
 if(i===0){
  const flowers=group(table,0,.96,0);flowers.rotation.z=-.36
  for(let j=0;j<11;j++){
   const a=2.399*j,rad=.205*Math.sqrt(j/11)
   const dx=Math.sin(a)*rad,dz=Math.cos(a)*rad,y=.392-.65*rad+.035*Math.sin(j)
   line(flowers,0x326344,[0,-.031,0],[dx,y,dz],.011,.007,5)
   oval(flowers,0x679e47,dx*.82,y*.65,dz*.82,.046,.096,.03).rotation.z=Math.cos(j)
   for(let q=0;q<5;q++){
    const b=q*PI*.4
    oval(flowers,[0xff8b9d,0xf6b2c2,0xf3758c][j%3],dx+.035*Math.sin(b),y,dz+.035*Math.cos(b),.045,.054,.042)
   }
   oval(flowers,cream,dx,y+.05,dz,.021,.015,.021)
  }
  cyl(flowers,0xc4c2ea,0,.032,0,.058,.156,.03,12)
  for(let s of [-1,1])oval(flowers,0xffdb65,s*.057,.05,.047,.073,.044,.034).rotation.z=.49*s
 }else if(i===1){
  oval(table,0xc35222,0,1.042,0,.214,.146,.149)
  oval(table,0xe38336,-.036,1.141,.012,.157,.071,.116)
  for(let s of [-1,1]){
   oval(table,0x973a1e,s*.145,1.01,.067,.076,.082,.184).rotation.y=.49*s
   line(table,cream,[s*.183,1.014,.164],[s*.242,1.042,.216],.019,.015)
   oval(table,cream,s*.248,1.044,.217,.033,.025,.022)
   oval(table,0x598449,s*.162,.923,.147,.085,.018,.037).rotation.y=-s*.653
  }
 }else{
  oval(table,0x97542d,0,1.06,0,.174,.197,.174)
  cyl(table,0x6b3724,0,1.214,0,.162,.065,.131,20)
  cyl(table,gold,0,1.248,0,.171,.022,.161,20)
  cyl(table,0x4f2a22,0,1.261,0,.14,.004,.14,20)
  oval(table,0xffd68c,-.067,1.087,.156,.022,.062,.009).rotation.z=-.38
  for(let j=0;j<2;j++)line(table,0xe6bb64,[-.251,.93,.142+j*.025],[.196,.986,.232+j*.025],.01)
 }
 enamel(table);shadow(g,0,0,0,1.2,1)
 const shine=group(g)
 halo(shine,0,1.21,0,1.57,'#ffd978',.46)
 const glint=new T.MeshBasicMaterial({color:0xffe79c})
 for(let j=0;j<9;j++){
  const m=obj(shine,new T.OctahedronGeometry(.019+(j%3)*.005),glint)
  m.scale.y=1.73
 }
 return (t,found)=>{
  shine.visible=!found
  if(found)return
  shine.children.forEach((m,k)=>{
   if(k===0)return
   const p=(.24*t+k*.419)%1
   m.position.set(.27*Math.cos(t*.7+k*3),1+p*.83,.24*Math.sin(k*2.51+t))
   m.rotation.y=t;m.scale.y=2.6*Math.sin(PI*p)
  })
 }
}
function market(root){
 const move=clues.map((c,i)=>display(root,c,i))
 const recall=group(root,4.057,0,counter.z)
 for(const s of [-1,1])halo(recall,.067,.95,s*.58,1.83,'#ffc767',.43)
 const thread=new T.MeshBasicMaterial({color:0xffec9e,transparent:true,opacity:.82,depthWrite:false})
 for(let i=0;i<16;i++)obj(recall,new T.OctahedronGeometry(.026),thread)
 return (t,seen)=>{
  move.forEach((fn,k)=>fn(t,seen.includes(k)))
  recall.visible=seen.length===3
  if(recall.visible)recall.children.slice(2).forEach((m,i)=>{
   const p=(t*.26+i*.132)%1
   m.position.set(.25*Math.sin(t+i),.9+p*.93,(i%2?.58:-.58)+.25*Math.cos(t+i))
   m.scale.y=1.9*Math.sin(p*PI)
  })
 }
}
function crop(api,still,u,v,zoom){
 // Percentage positioning uses the spare area of the image box.
 const w=zoom,h=zoom*1038/1920
 return '<span class="trailCrop"><img src="'+api.photo(still)+'" alt="" draggable="false" style="width:'+w*100+'%;height:'+h*100+'%;left:'+(50-u*w*100)+'%;top:'+(50-v*h*100)+'%"></span>'
}
function exhibit(api,k,onFound){
 const c=clues[k],{panel,popup}=api
 api.openPanel('循香 · '+c.name,
  '<div class="trailStudy"><p>'+c.prompt+'</p>'+
  '<button class="trailFrame" aria-label="在画面中找出'+c.name+'，方向键移动，回车确认"><img draggable="false" src="'+api.photo(c.still)+'" alt="原片画面"><i></i><b hidden></b></button>'+
  '<div class="trailRow"><span role="status">点画面中的物品，或用方向键和回车。</span><button data-glimpse>提示</button></div></div>')
 popup.classList.add('event')
 const q=s=>panel.querySelector(s),frame=q('.trailFrame'),dot=q('.trailFrame i'),ring=q('.trailFrame b')
 const feedback=q('[role=status]'),help=q('[data-glimpse]')
 let x=.5,y=.5,miss=0,done=false
 function place(el,x,y){el.style.left=x*100+'%';el.style.top=y*100+'%'}
 function hint(){
  if(done)return
  ring.hidden=false;place(ring,c.u,c.v)
  ring.style.width=c.rx*196+'%';ring.style.height=c.ry*196+'%'
  feedback.textContent=c.tip
 }
 help.onclick=hint
 function seek(){
  if(done)return
  place(dot,x,y)
  if(Math.hypot((x-c.u)/c.rx,(y-c.v)/c.ry)>1.08){
   feedback.textContent=c.tip;api.sfx('miss')
   if(++miss>=2)hint()
   return
  }
  hint();done=true;onFound()
  dot.hidden=true;frame.disabled=true
  feedback.textContent=c.memory
  help.textContent='记住了';help.dataset.continue='';help.classList.add('picked')
  help.onclick=()=>popup.close();help.focus({preventScroll:true})
 }
 frame.onclick=e=>{
  if(e.detail){
   const b=frame.getBoundingClientRect()
   x=(e.clientX-b.left)/b.width;y=(e.clientY-b.top)/b.height
  }
  seek()
 }
 frame.onkeydown=e=>{
  if(!e.code.startsWith('Arrow'))return
  e.preventDefault()
  const d=e.shiftKey?.08:.031
  x=clamp(x+d*((e.code==='ArrowRight')-(e.code==='ArrowLeft')),.01,.99)
  y=clamp(y+d*((e.code==='ArrowDown')-(e.code==='ArrowUp')),.01,.99)
  place(dot,x,y)
 }
 place(dot,x,y);frame.focus({preventScroll:true})
}
function recallTable(api,memory,persist){
 const {popup,panel}=api
 api.openPanel('把记忆放回原位',
  '<div class="trailStudy"><p>从车里到小摊，谁拿着什么？先选手里的物品，再点拿着它的人。</p>'+
  '<div class="trailGrid">'+portraits.map(([name,x,y,zoom],k)=>
   '<button data-seat="'+k+'">'+crop(api,4,x,y,zoom)+'<span>'+name+'</span><b></b></button>').join('')+
  '</div><div class="trailTray">'+[2,1,0].map(i=>'<button data-token="'+i+'">'+crop(api,clues[i].still,clues[i].u,clues[i].v,clues[i].zoom)+'<span>'+clues[i].name+'</span></button>').join('')+
  '</div><div class="trailRow"><span role="status">也可按数字 1、2、3，先选物品，再选人物。</span><button data-recall data-continue><kbd>E</kbd>对照记忆</button></div></div>')
 popup.classList.add('event')
 const seats=[...panel.querySelectorAll('[data-seat]')],tokens=[...panel.querySelectorAll('[data-token]')]
 const feedback=panel.querySelector('[role=status]'),check=panel.querySelector('[data-recall]')
 const items=memory.seats
 let chosen=-1
 function draw(){
  for(const [k,button] of seats.entries()){
   const c=clues[items[k]]
   button.querySelector('b').innerHTML=c?crop(api,c.still,c.u,c.v,c.zoom)+'<small>'+c.name+'</small>':'＋'
   button.classList.toggle('complete',!!c)
  }
  for(const button of tokens){
   const k=Number(button.dataset.token)
   button.setAttribute('aria-pressed',String(chosen===k))
   button.classList.toggle('placed',items.includes(k))
  }
 }
 for(const el of tokens)el.onclick=()=>{
  const k=Number(el.dataset.token)
  chosen=chosen===k?-1:k
  feedback.textContent=chosen<0?'选一件物品。':'把'+clues[k].name+'放到谁面前？'
  draw()
 }
 seats.forEach((button,k)=>button.onclick=()=>{
  if(chosen<0&&items[k]<0){feedback.textContent='先在下面选一件物品。';return}
  const old=items.indexOf(chosen)
  if(chosen>=0&&old>=0)items[old]=items[k]
  items[k]=chosen;chosen=-1
  api.sfx('bell');draw();persist()
  feedback.textContent=items.includes(-1)?'点已放好的物品可收回。':'都放好了。按 E 或点「对照记忆」检查。'
 })
 check.onclick=()=>{
  if(items.includes(-1)){feedback.textContent='还有人两手空空。';return}
  const error=assignment.findIndex((v,k)=>v!==items[k])
  if(error>=0){
   memory.attempts++;persist();api.sfx('miss')
   feedback.textContent=memory.attempts===1?'想一想，车里那束花是送给谁的？':clues[assignment[error]].memory
   seats[error].focus({preventScroll:true});return
  }
  memory.solved=true;persist();api.sfx('ok')
  popup.close();api.complete()
 }
 panel.querySelector('.trailStudy').onkeydown=e=>{
  const digit=Number(e.key)-1
  if(digit>=0&&digit<=2&&Number.isInteger(digit)){
   e.preventDefault();(chosen>=0?seats:tokens)[digit].click()
  }
 }
 draw();tokens[0].focus({preventScroll:true})
}

// The guests pause by each rail, walk toward the opposite rail, then wait
// again. The moving pool is the detection zone, not the entire red stripe.
// The still interval always leaves time to cross on foot. One frame may span
// several tenths of a metre, so test relative motion, not just end positions.
function markings(){
 return paint(1024,192,(c,w,h)=>{
  c.translate(w/2,h/2)
  const band=c.createLinearGradient(0,-94,0,94)
  band.addColorStop(0,'#ffffff00');band.addColorStop(.48,'#ffffff53');band.addColorStop(1,'#ffffff00')
  c.fillStyle=band;c.fillRect(-w/2,-95,w,190)
  c.strokeStyle='#fff';c.lineWidth=6;c.lineCap='round';c.lineJoin='round'
  for(const s of [-1,1]){
   for(let j=0;j<3;j++){
    c.beginPath();c.moveTo(s*(458-110*j),-25);c.lineTo(s*(421-110*j),0);c.lineTo(s*(458-110*j),25);c.stroke()
   }
   c.beginPath();c.moveTo(s*452,63);c.lineTo(s*113,63);c.stroke()
  }
  for(let j=0;j<2;j++){
   const x=(2*j-1)*26,y=(2*j-1)*21
   c.fillStyle='#fff';c.beginPath();c.ellipse(x,y,15,31,.11*(2*j-1),0,PI*2);c.fill()
   c.fillRect(x-11,y+34,20,14)
  }
 })
}
function bridge(root){
 const strip=markings()
 const ring=paint(256,256,(c,w,h)=>{
  const fill=c.createRadialGradient(128,128,8,128,128,127)
  fill.addColorStop(0,'#ffffff12');fill.addColorStop(.8,'#ffffff70');fill.addColorStop(.91,'#ffffffab');fill.addColorStop(1,'#ffffff00')
  c.fillStyle=fill;c.fillRect(0,0,w,h)
  c.strokeStyle='#fff';c.lineWidth=5;c.setLineDash([26,7]);c.beginPath();c.arc(128,128,119,0,2*PI);c.stroke()
 })
 return lanes.map((z,i)=>{
  const g=group(root,0,deck(z),z)
  const slope=Math.atan((deck(z-.05)-deck(z+.05))/.1)
  const guest=createResident(3)
  g.add(guest.root)
  const light=new T.MeshBasicMaterial({transparent:true,map:strip,depthWrite:false,opacity:.96})
  const pool=new T.MeshBasicMaterial({transparent:true,map:ring,depthWrite:false,color:colors.wait})
  const footprint=plane(g,light,0,.027,0,5.83,1.08)
  const zone=plane(g,pool,0,.051,0,2,2)
  footprint.rotation.x=zone.rotation.x=-PI/2+slope
  const flares=[]
  for(const s of [-1,1]){
   const lamp=halo(g,s*2.996,1.23,0,1.66,'#ffd079',.65)
   const bead=obj(g,new T.OctahedronGeometry(.108),new T.MeshBasicMaterial(),s*2.998,1.23,0)
   flares.push([lamp,bead])
  }
  const pace=[5.4,5.84,5.31][i],offset=[.029,4.375,2.173][i],span=[2.63,2.71,2.45][i]
  let poolX=0,prev=0,range=1,signal='wait',delay=0
  function move(t,help,escort,passed){
   const linger=help?1.87:0,cycle=pace+linger
   const c=t+offset,phase=c%cycle,s=(Math.floor(c/cycle)%2===0?1:-1)*(i===1?-1:1)
   const walk=clamp(phase/span),cross=phase<span&&!passed
   const x=s*(walk*2-1)*2.39
   guest.root.position.x=x
   guest.root.rotation.y=s*PI*.5+(walk===1?s*PI*clamp((phase-span)/.67):0)
   guest.update(t+i,cross?1:0)
   range=help?.82:1.055
   const depth=help?.645:.819
   prev=poolX;poolX=x
   const clear=passed||escort
   signal=clear||!cross&&phase<cycle-1.075?'open':cross?'wait':'warn'
   delay=signal==='open'?cycle-phase:signal==='wait'?span-phase:cycle-phase
   const color=colors[signal]
   for(const [lamp,bead] of flares){
    bead.material.color.setHex(color);lamp.material.color.copy(bead.material.color)
    const scale=signal==='warn'?1.15+.335*Math.cos(t*12):1
    bead.rotation.y=t;bead.scale.set(scale,1.44*scale,scale)
   }
   light.color.setHex(color);zone.position.x=x
   zone.scale.set(range*2.1,depth*2.1,1)
   zone.visible=!clear;footprint.visible=!passed
   guest.root.visible=!passed
   g.visible=!passed
   return {prev,x,range,depth,signal,delay,clear}
  }
  return {move}
 })
}
function crossed(a,b,lane,z){
 if(lane.clear)return false
 const x=(a.x-lane.prev)/lane.range,y=(a.z-z)/lane.depth
 const dx=(b.x-lane.x)/lane.range-x,dz=(b.z-z)/lane.depth-y
 const r=clamp(-(x*dx+y*dz)/(dx*dx+dz*dz||1))
 return (x+dx*r)**2+(y+dz*r)**2<1
}

export function createTrail(api){
 const {state,feet,popup,save,load,sfx,toast}=api
 // Reuse the same meshes across restarts instead of accumulating new
 // geometries or image textures on every visit to the chapter menu.
 const scenes={}
 let id='',active=null,memory,clock=0,remaining=0,escort=0,prior=null,current=[],ended=false
 function persist(){
  save(id==='stall'?{seen:[...memory.seen],seats:[...memory.seats],attempts:memory.attempts,solved:memory.solved,x:feet.x,z:feet.z}
   :{cleared:memory.cleared,misses:memory.misses})
 }
 function dispose(){
  active?.root.removeFromParent()
  active=null;id='';remaining=0;ended=false
 }
 function enter(next,restore=false){
  dispose()
  if(next!=='stall'&&next!=='sneak')return false
  if(state().area!=='town')return false
  id=next;clock=0;escort=0
  const data=restore&&load()||{}
  if(!scenes[id]){
   const root=group()
   root.name=id==='stall'?'香りの記憶':'息を止めて'
   scenes[id]={root,move:id==='stall'?market(root):bridge(root)}
  }
  active=scenes[id];state().world.root.add(active.root);active.root.visible=true
  if(id==='stall'){
   const seen=clues.map((c,k)=>k).filter(k=>Array.isArray(data.seen)&&data.seen.includes(k))
   const seats=assignment.map((_,k)=>[0,1,2].includes(data.seats?.[k])?data.seats[k]:-1)
   memory={seen,seats,attempts:data.attempts||0,solved:seen.length===3&&data.solved===true}
   if(seen.length&&Math.abs(data.x)<=3.67&&data.z>20&&data.z<42)api.relocate(data.x,data.z,0)
   active.move(0,seen)
  }else{
   memory={cleared:clamp(Math.floor(data.cleared)||0,0,3),misses:data.misses||0}
   restart()
   if(restore&&memory.cleared)toast('从第 '+memory.cleared+' 道客人身后继续。')
  }
  return true
 }
 function restart(){
  clock=0;escort=0
  remaining=memory.misses>=2?24:17
  const z=starts[memory.cleared]
  api.relocate(0,z,0);prior={x:0,z}
  current=active.move.map(({move},i)=>move(0,memory.misses>=2,false,i<memory.cleared))
 }
 function retry(expired){
  memory.misses++;persist();restart();sfx('miss')
  toast(memory.misses>=2?'客人的间隔变长了。按 E 或点按钮，白龙会帮你。':
   expired?'气息散了，从刚才的空隙再来。':'惊动了客人。停在红圈外，等脚印变青再走。',3)
 }
 function tick(next,dt){
  if(id!==next||!active||ended||popup.open)return false
  clock+=dt
  if(id==='stall'){active.move(clock,memory.seen);return true}
  const i=memory.cleared,help=memory.misses>=2
  const previous=current[i]?.signal
  escort=Math.max(0,escort-dt)
  const paused=feet.z>=starts[i]-.095&&Math.abs(feet.x)<.68
  if(!paused)remaining=Math.max(0,remaining-dt)
  current=active.move.map(({move},k)=>move(clock,help,escort>0,k<i))
  if(i<3){
   const lane=current[i]
   if(crossed(prior,feet,lane,lanes[i])){retry(false);return true}
   if(feet.z<=lanes[i]-.99){
    memory.cleared++;persist();sfx('ok')
   }else if(previous!=='open'&&lane.signal==='open')sfx('bell')
  }
  if(feet.z<=end&&memory.cleared===3){
   ended=true;remaining=0;api.complete();return true
  }
  if(remaining<=0){retry(true);return true}
  prior.x=feet.x;prior.z=feet.z
  return true
 }
 function find(){
  const local=clues.findIndex((c,k)=>near(feet,c,1.78)&&!memory.seen.includes(k))
  if(local>=0)return local
  if(memory.seen.length===3)return 3
  return clues.findIndex((_,k)=>!memory.seen.includes(k))
 }
 function handle(k){
  if(id!=='stall'||popup.open)return
  if(k===3){
   if(memory.solved)api.complete()
   else recallTable(api,memory,persist)
   return
  }
  exhibit(api,k,()=>{
   if(!memory.seen.includes(k))memory.seen.push(k)
   persist();sfx('ok')
  })
 }
 function describe(next){
  if(!active||id!==next)return null
  if(id==='stall'){
   const n=memory.seen.length,k=find(),c=clues[k]||counter
   const ready=near(feet,c,k===3?1.84:1.78)
   const action=ready?(k===3?(memory.solved?'叫住爸爸妈妈':'整理三段记忆'):'看看'+c.name):''
   const note=k===3?'过街，到彩窗摊前想想每个人手上有什么。':
    ready?'按 E 或轻触按钮，在画面中找出同样的物品。':
    (n?'沿街找下一张发亮的小桌。':'过河后找发亮的小桌。')+'面向红桥看'+(c.x>0?'右':'左')+'边。'
   return {title:k===3?'哪一桌是爸爸妈妈的？':'循着香味找家人　'+n+' / 3',note,action,run:()=>{if(action)handle(k)}}
  }
  const i=memory.cleared,signal=current[i]?.signal
  const aid=memory.misses>=2&&escort<=0&&i<3
  const title=i===3?'跑过最后的桥板':'屏息过桥　'+i+' / 3'
  const note=i===3?'前面没有客人了，直走到桥尾。':escort>0?'白龙挡住了气息，趁现在直走！':
    signal==='wait'?'停在红圈外。等青色脚印亮起，或绕到客人身后。':
    signal==='warn'?'金灯亮了，客人马上折返。先停在圈外。':'青灯亮了，沿桥心直走，穿过这道脚印。'
  return {title,note,action:aid?'请白龙掩护':'',run:()=>{
   if(aid&&id==='sneak'){escort=6.25;sfx('bell');toast('接下来 6 秒，穿过客人身边也很安全。')}
  }}
 }
 function focus(next){
  if(next!==id||!active)return null
  if(id==='stall'){
   const k=find(),c=clues[k]||counter
   return [c.x,c.z,k===3?'回到摊前':'观察'+c.name,1.67]
  }
  const i=memory.cleared,lane=current[i]
  if(!lane)return [0,end,'到桥尾',1.07]
  if(escort>0)return [0,end,'掩护 '+Math.ceil(escort)+' 秒',1.07]
  const tag=lane.signal==='open'?'走 · 青灯':lane.signal==='warn'?'停 · 即将折返':'等 '+lane.delay.toFixed(1)+' 秒'
  return [0,lanes[i],tag,1.5]
 }
 return {enter,tick,focus,describe,dispose,get timer(){return remaining},setVisible(on){if(active)active.root.visible=!!on}}
}

