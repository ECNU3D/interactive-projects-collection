import * as T from '../lib/three.module.js'
import {group,box,oval,cyl,line,obj,plaque,batch,rng,V,clamp,PI} from './art.js'

const {sin,cos}=Math,TAU=2*PI
const sights=[
 {key:'house',name:'孤岛小屋',at:6,height:2.8,detail:'红屋顶下晾着白床单。院子尽头就是海。'},
 {key:'egrets',name:'掠水白鹭',at:16,height:4.45,detail:'白鹭追了电车一程，又朝云里飞去。'},
 {key:'station',name:'无名小站',at:26,height:2.93,detail:'灯亮了，长椅旁还有人在等下一班车。'}
]
const glide=u=>{u=clamp(u);return u*u*(3-2*u)}
const lamplight=new T.MeshBasicMaterial({color:0xffe2a3})
const white=new T.MeshBasicMaterial({color:0xfffbea})
const feather=new T.MeshBasicMaterial({color:0xd5e1ed})
const wood=0x634135,ink=0x343744,leaf=0x40634c,plaster=0xfce5ba

// Broken strokes at the waterline keep the scenery anchored on the moving sea.
function wake(g,width,seed){
 const r=rng(seed)
 for(let i=0;i<70;i++){
  const x=(r()-.5)*width
  box(g,i%5?0x86afbc:0xffdc9c,x,.028,1.28+r()*4.22,.06+.83*r()**2,.008,.017+r()*.043)
 }
}
function gable(g,x,y,z,w,d,rise,color){
 // Ridge parallel to the tracks, with a raised tile at either end.
 for(const side of [-1,1]){
  const slope=Math.atan2(rise,d/2)
  box(g,color,x,y+rise/2,z+side*d*.25,w,.133,Math.hypot(d*.5,rise)+.08).rotation.x=side*slope
  box(g,wood,x,y-.025,z+side*(d/2-.07),w,.151,.163)
  for(let i=0;i<=10;i++){
   line(g,color,[x+w*(i/10-.5),y+rise+.058,z],[x+w*(i/10-.5),y+.071,z+side*d*.5],.039,.045,6)
  }
 }
 line(g,wood,[x-w*.522,y+rise+.066,z],[x+w*.522,y+rise+.066,z],.085)
}
function island(){
 const root=group(),g=group(root),r=rng(23)
 oval(g,0x655448,-.81,-.316,0,6.41,1.12,2.65)
 oval(g,0x84935b,-.81,.36,-.1,6.21,.573,2.57)
 for(let j=0;j<22;j++){
  const a=j*TAU/22
  oval(g,j%2?0x57634d:0x68634f,-.81+5.95*sin(a),.083,2.34*cos(a),.61+r()*.4,.182+r()*.29,.41+r()*.41)
 }
 for(const [x,h] of [[-4.15,4.73],[-5.6,3.09],[3.54,2.81]]){
  cyl(g,wood,x,h*.46,-.39,.068,h*.89,.194,8)
  for(let j=0;j<9;j++){
   const a=j*2.4,mx=x+cos(a)*h*.16,mz=-.39+sin(a)*.662,my=h*(.75+.22*r())
   line(g,wood,[x,h*.53,-.39],[mx,my,mz],.077,.033,6)
   oval(g,[leaf,0x648353,0x92a452][j%3],mx,my,mz,h*.215,h*(.14+.07*r()),h*.203)
  }
 }
 box(g,plaster,-.72,2.01,0,4.21,2.49,2.64)
 for(const y of [1.13,2.92,3.21])box(g,wood,-.72,y,1.324,4.23,.063,.053)
 for(const x of [-2.76,-1.51,-.05,1.28])box(g,wood,x,1.99,1.34,.091,2.42,.115)
 for(const x of [-2.13,.616]){
  box(g,wood,x,2.174,1.342,.96,1.213,.084)
  box(g,lamplight,x,2.16,1.39,.83,1.05,.054)
  for(const a of [-1,1])box(g,wood,x+a*.127,2.145,1.43,.03,1.09,.051)
  box(g,wood,x,2.39,1.44,.871,.041,.044)
 }
 box(g,0x437477,-.783,1.84,1.36,.942,1.95,.052)
 box(g,lamplight,-.783,2.21,1.4,.609,.524,.052)
 gable(g,-.719,3.265,0,5.14,3.54,1.127,0xb04532)
 box(g,0x713836,.64,4.28,-.39,.513,1.69,.49)
 box(g,0x5f4041,.64,5.13,-.39,.667,.166,.609)
 // Narrow pier, landing steps, laundry and a red iron mooring ring.
 for(let j=0;j<16;j++)box(g,j%2?0x956943:0xbc8750,-.79,.88,1.57+j*.171,1.36,.104,.158)
 for(const s of [-1,1])for(const z of [2.68,4.17])cyl(g,wood,-.79+.67*s,.645,z,.07,1.31,.084,7)
 obj(g,new T.TorusGeometry(.279,.074,6,18),0xd15336,-1.46,.893,4.261)
 for(const x of [1.94,4.98])cyl(g,wood,x,1.62,1.044,.037,2.21,.05,6)
 line(g,wood,[1.92,2.55,1.044],[5,2.55,1.044],.013)
 for(let j=0;j<3;j++)box(g,j===2?0x96cde1:0xfffae5,2.57+j*.911,2.019,1.1,.779,1.045,.047).rotation.x=-.112-.129*sin(j)
 wake(g,14,19);batch(g,false)
 const puffs=group(root)
 for(let j=0;j<4;j++)oval(puffs,0xe4dbcd,0,0,0,.26,.22,.25)
 return {root,move(t){
  puffs.children.forEach((m,j)=>{
   const u=(t*.28+j/4)%1
   m.position.set(.655+.68*u,5.14+u*1.24,-.4)
   m.scale.setScalar(.18*sin(u*PI))
  })
 }}
}

function station(){
 const root=group(),g=group(root),roof=0x34515b
 box(g,0x71534b,0,.407,0,14.17,.26,2.34)
 for(let j=-17;j<=17;j++)box(g,j%2?0xa67c57:0xab805c,j*.405,.572,0,.393,.124,2.38)
 for(let j=-6;j<=6;j++){
  for(const s of [-1,1])cyl(g,wood,j,.116,s,.13,.627,.14,7)
  box(g,0xffd781,j,.638,1.104,.794,.022,.069)
 }
 for(const x of [-4.97,.91])for(const s of [-1,1]){
  box(g,wood,x,2.02,s*.74,.142,3.44,.146)
  for(const k of [-1,1])line(g,wood,[x,2.92,s*.74],[x+k*.68,3.73,s*.74],.043,.062)
 }
 box(g,0xb49d76,-2.02,2.07,-.95,5.96,2.99,.098)
 for(let i=-6;i<=6;i++)box(g,wood,-2.02+i*.48,2.07,-.87,.043,2.99,.053)
 gable(g,-2.02,3.72,0,7.39,3.17,.58,roof)
 box(g,wood,-2.01,3.58,.73,7.17,.14,.165)
 for(const x of [-3.97,-.39]){
  box(g,wood,x,3.31,.54,.026,.478,.044)
  oval(g,lamplight,x,3.17,.54,.236,.183,.236)
 }
 box(g,0x527579,-2.04,1.109,-.116,3.07,.108,.54)
 for(const x of [-3.14,-.94])box(g,wood,x,.868,-.027,.107,.556,.435)
 box(g,0x4e7171,-2.04,1.548,-.448,3.07,.476,.124)
 for(const x of [1.88,4.69])box(g,wood,x,1.81,0,.086,2.61,.087)
 plaque(g,'しずく',3.285,2.56,.064,3.17,1.11,'#fff2cc','#264744',.63)
 box(g,roof,3.285,2.21,.1,3.13,.149,.042)
 for(const x of [-6.11,6.2]){
  cyl(g,ink,x,2.62,0,.061,4.79,.114)
  box(g,ink,x,5.02,0,.695,.095,.691)
  cyl(g,lamplight,x,5.394,0,.258,.673,.21,7)
  cyl(g,roof,x,5.87,0,.041,.295,.547,7)
  for(const side of [-1,1])line(g,ink,[x+side*.171,5.06,.177],[x+side*.195,5.722,.191],.029)
 }
 // A lone passenger holding an umbrella on the seaward side.
 const x=1.62,z=.842
 for(const s of [-1,1])cyl(g,ink,x+.106*s,1.017,z,.059,.812,.06,7)
 cyl(g,0x32263b,x,1.69,z,.195,.87,.385,10)
 oval(g,ink,x,2.306,z,.23,.265,.257)
 line(g,ink,[x-.279,1.71,z],[x-.172,2.898,z],.026)
 cyl(g,0xa32f31,x-.17,2.838,z,.059,.381,.927,10)
 box(g,wood,x+.603,.911,z,.536,.54,.324)
 wake(g,16,827);batch(g,false)
 return {root}
}

function flock(){
 const root=group(),birds=[]
 for(let j=0;j<5;j++){
  const g=group(root),body=group(g),wings=[]
  oval(body,white,0,0,0,.48,.131,.15)
  line(body,white,[.21,.003,0],[.562,.109,0],.124,.064)
  line(body,white,[.537,.104,0],[.713,.251,0],.061,.057)
  oval(body,white,.745,.257,0,.147,.082,.086)
  line(body,0xd89539,[.832,.231,0],[1.116,.178,0],.046,.004)
  for(const s of [-1,1]){
   oval(body,ink,.78,.262,.079*s,.018,.022,.013)
   line(body,ink,[-.221,-.054,.062*s],[-.866,-.152,.118*s],.019,.01)
   const wing=group(g,-.022,.061,.046*s)
   oval(wing,white,-.033,.071,.342*s,.319,.056,.436)
   for(let i=0;i<6;i++){
    const quill=oval(wing,i%2?white:feather,-.349+.09*i,.026,(.71+.044*i)*s,.063,.035,.39)
    quill.rotation.y=-s*(.47-i*.074)
   }
   batch(wing,false);wings.push(wing)
  }
  batch(body,false);birds.push({g,wings})
 }
 return {root,move(t){
  birds.forEach(({g,wings},i)=>{
   const side=i%2?1:-1
   g.position.set(side*(i+1)*1.152,.22*i+.331*sin(2.08*t+i),1.47*cos(i*3.6))
   g.rotation.set(-.243+.29*cos(t*2+i),-.44+.21*sin(t*.83+.38*i),.069*sin(2*t+.62*i))
   for(let k=0;k<2;k++)wings[k].rotation.x=(k===0?1:-1)*(.12+.85*sin(t*4.19+i*2.41))
  })
 }}
}

// Small illustrated journal plates. Only the three identifiers are saved,
// so the gallery can be reconstructed before the train world exists.
const inks=[
 '<path fill="#375d4e" d="M27 86q13-10 22-8q-10-16 4-17q-2-20 14-14q14-5 13 14q14-2 13 13l55 10q-5-15 12-16q5-16 16-5q16 6 7 18l14 7-63 5Z"/>'+
 '<path fill="#81985e" d="M24 86q27-14 83-9q42-5 93 10l-33 6-91-2Z"/>'+
 '<path fill="#594238" d="M65 78l1-22 4 21m62-23V31h11v29Z"/>'+
 '<path fill="#ffe1b2" d="M82 55h68v28H82z"/><path fill="#b0503a" d="M74 58l14-19 51 1 19 20z"/>'+
 '<path fill="#633d39" d="M73 57l85 1-4 4-78-1zM87 71v-6h12v9H87zm42-6h14v9h-14z"/>'+
 '<path fill="#538288" d="M107 64h10v19h-10z"/><path stroke="#a57855" stroke-width="3" d="M112 83l-15 18m30-18-18 19"/>'+
 '<path fill="#ebefe7" d="M125 25q-3-4 4-4q4-6 12 1q10-2 9 9l-6 2-6-6Z"/>',
 [ [64,56,.77],[100,69,.66],[128,41,1],[174,66,.44],[39,42,.35] ].map(([x,y,k],j)=>
 '<g transform="translate('+x+' '+y+') scale('+k+') rotate('+(j%2?14:-6)+')"><path fill="#dddbdc" d="M-20 1Q-2 -7 9 -28Q12 -10 5 -1L24 -4Z"/><path fill="#fff8e9" d="M-24 3L-13 -3L-23 -9Q-18-14 -38 -24Q-12 -21 3-3Q22 -14 26-6L36 -5L24 -3Q15 -7 7 1Q-4 7-24 3Z"/></g>').join(''),
 '<path fill="#3d4050" d="M13 91l4-8h184l9 7zM34 84V43h4v42zm81 1V44h4v41zM171 87V29h3v56zM166 30l6-8 8 8Z"/>'+
 '<path fill="#314858" d="M17 50l15-14h83l18 14Z"/><path fill="#664747" d="M23 51h105v6H23zM48 76h49v7H48zM139 83v-28h3v29Z"/>'+
 '<path fill="#ffe7a6" d="M129 53h22v11h-22zM168 30h9v9h-9zM51 60h8v6h-8zm47 0h9v6h-9z"/>'+
 '<circle cx="111" cy="68" r="4" fill="#29273d"/><path fill="#29273d" d="M106 84l3-14h5l4 14Z"/><path fill="#a3454c" d="M94 62q13-17 25 0Z"/>'
]
const art=sights.map((s,i)=>{
 const [top,low,sea]=[['#64b5d0','#ebebe1','#5798ad'],['#676da1','#f9bb84','#756d93'],['#54567f','#f8b986','#736783']][i]
 const r=rng(287+i),dabs=[]
 for(let j=0;j<63;j++){
  const a=j<20
  dabs.push('<ellipse fill="'+(j%5?'#fff3d4':'#9b7891')+'" opacity="'+(.13+r()*.26).toFixed(2)+'" cx="'+Math.round(217*r())+'" cy="'+Math.round(a?30+r()*21:83+r()*42)+'" rx="'+Math.round(a?21+r()*23:1+r()*14)+'" ry="'+(a?3+Math.round(r()*6):'.6')+'"/>')
 }
 const src='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 124"><defs><linearGradient id="air" x2="0" y2="1"><stop stop-color="'+top+'"/><stop offset="1" stop-color="'+low+'"/></linearGradient></defs>'+
 '<path fill="url(#air)" d="M0 0h220v83H0z"/><path fill="'+sea+'" d="M0 82h220v42H0z"/>'+dabs.join('')+
 (i?'<circle fill="#fff3cc" opacity=".89" cx="174" cy="45" r="13"/>':'')+inks[i]+'</svg>'
 return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(src)
})
function keys(data){
 return sights.filter(s=>Array.isArray(data?.shots)&&data.shots.includes(s.key)).map(s=>s.key)
}
function gallery(data){
 const found=keys(data)
 return '<h4 id="albumTitle" tabindex="-1">电车窗景　'+found.length+' / 3</h4><div class="watch-prints">'+sights.map(({key,name,detail},i)=>
  found.includes(key)?'<figure><img alt="'+name+'" src="'+art[i]+'"><figcaption>'+name+'<small>'+detail+'</small></figcaption></figure>':
   '<figure class="empty"><i>0'+(i+1)+'</i><figcaption>'+name+'</figcaption></figure>').join('')+'</div>'
}

// A new cut reframes the same landmark against the appropriate window. Its
// speed relative to the carriage is derived from the rail clock, not wall time.
export function createWatch(api){
 const hud=document.getElementById('hud'),screen=V()
 let views,attached=false,boxUI,aim,button,label,sub,card,meter,found=[]
 let candidate=-1,atEnd=false,seen=-1,flash=0
 const onTrain=s=>s.area==='ride'&&(s.mode==='seat'||s.mode==='side')
 const modal=()=>api.popup?.open||hud.classList.contains('inspecting')||hud.classList.contains('portrait')
 function enter(id,restore){
  if(id!=='train'){dispose();return}
  if(attached)return
  found=keys(api.load?.())
  views??=[island(),flock(),station()]
  for(const m of views)m.root.visible=false
  boxUI=document.createElement('div')
  boxUI.className='train-watch'
  boxUI.innerHTML='<div class="tw-aim" hidden><i></i><i></i><i></i><i></i></div>'+
   '<button type="button" data-watch="shutter" aria-keyshortcuts="Space"><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M3 10H9L12 6H20L23 10H29V26H3Z"/><circle cx="16" cy="17.5" r="6"/></svg>'+
   '<span><strong>记忆快门</strong><small></small></span><em></em></button>'+
   '<div class="tw-print" role="status" hidden></div>'
  hud.append(boxUI)
  aim=boxUI.firstElementChild;button=boxUI.querySelector('button');card=boxUI.lastElementChild
  label=button.querySelector('strong');sub=button.querySelector('small');meter=button.querySelector('em')
  attached=true
  button.onclick=()=>{
   if(modal()||!onTrain(api.state()))return
   if(found.length===sights.length){api.openAlbum();return}
   if(atEnd&&found.length<3){
    if(api.replayTrain){
     api.replayTrain()
     api.toast?.('电车重新出发。已拍下的窗景还在手记里。',2.2)
     tick('train',0)
    }
   }else shoot()
  }
  window.addEventListener('keydown',space,true)
  tick(id,0)
 }
 function space(e){
  if(hud.hidden||!document.getElementById('travelTools').hidden)return
  if(e.code!=='Space'||e.isComposing||e.ctrlKey||e.altKey||e.metaKey||e.shiftKey||e.defaultPrevented)return
  if(!attached||modal()||!onTrain(api.state())||e.target?.isContentEditable||e.target?.matches?.('input,textarea,select'))return
  // A click on the view/action control may have left it focused. Suppress
  // Space's native click before it can switch cars or advance the story.
  e.preventDefault();e.stopImmediatePropagation()
  if(e.repeat)return
  if(found.length===sights.length)api.openAlbum()
  else if(!atEnd)shoot()
 }
 function shoot(){
  if(!attached||atEnd||modal()||!onTrain(api.state()))return
  if(candidate<0){
   api.toast?.(seen>=0?'景物在画面外。拖动视角，或双击复位。':'等窗外亮起金色取景框，再按快门。',1.45);return
  }
  const shot=sights[candidate]
  if(found.includes(shot.key)){api.toast?.(shot.name+'已经收进手记。',1.35);return}
  found.push(shot.key)
  api.save?.({...api.load?.(),shots:[...found]})
  api.sfx?.('ok',found.length/3)
  flash=2.1
  card.innerHTML='<img src="'+art[candidate]+'" alt=""><span>已收进手记 · '+shot.name+'</span>'
  card.hidden=false
  tick('train',0)
 }
 function tick(id,dt=0){
  if(!attached)return
  const ctx=api.state()
  if(id!=='train'||!onTrain(ctx)){
   boxUI.hidden=true
   for(const m of views)m.root.visible=false
   return
  }
  const {world,mode,cam,elapsed,railTime,railLength}=ctx
  const clock=railTime*32/railLength,side=mode==='side'
  const onScreen=!modal(),narrow=clamp((1.28-cam.aspect)/.75)
  const train=111*glide(clock/32)
  boxUI.hidden=!onScreen
  atEnd=clock>=32
  flash=Math.max(0,flash-dt);card.hidden=flash<=0
  seen=candidate=-1
  cam.updateMatrixWorld()
  for(let j=0;j<3;j++){
   const model=views[j],s=sights[j],d=clock-s.at
   const g=model.root
   if(g.parent!==world.root)world.root.add(g)
   const bird=j===1
   // The buildings stay full-size and pass out of view naturally. Birds
   // climb clear of the frame before being culled.
   g.visible=!bird||Math.abs(d)<9.7
   if(!g.visible)continue
   const sx=side?(bird?-10:(j===2?1:-1)*(27.94-18.2*narrow)):-6.72-(bird?5.61:6.28)+narrow*2.39
   const depth=side?(bird?-18:-13.5):bird?-21:-26
   const factor=side?(bird?1.58:1.26+.34*narrow):1
   const cross=111*glide(s.at/32)
   // Slow the pan slightly on narrow screens and let the birds pace the train.
   const pan=bird?.53:1-.28*narrow
   const x=train+sx+(cross-train)*pan
   const y=bird?(side?8.86:4.34)+.42*sin(elapsed*1.53)+Math.max(0,Math.abs(d)-4)**2*2:0
   g.position.set(x,y,depth)
   g.scale.setScalar(factor)
   model.move?.(elapsed)
   if(Math.abs(d)>3.65)continue
   seen=j
   // Keep the brackets off the mullions and the passenger's mask. When
   // the middle is hidden, frame the nearest visible part of the landmark.
   const sy=bird?y+.43:s.height*factor
   let focus=x
   if(!side){
    for(const offset of [0,-1.9,1.9,-3.7,3.7,-5.1,5.1]){
     const xp=x+offset
     const wx=-6.72+(xp-cam.position.x)*2.78/(cam.position.z-depth)
     const pillar=(wx+14.746)/1.15
     if(Math.abs(pillar-Math.round(pillar))<.085||wx>-6.87&&wx<-6.05)continue
     const v=screen.set(xp,sy,depth).project(cam)
     if(Math.abs(v.x)<.91){focus=xp;break}
    }
   }
   screen.set(focus,sy,depth).project(cam)
   if(Math.abs(screen.x)<.992&&Math.abs(screen.y)<.974&&screen.z>-1&&screen.z<1){
    candidate=j
    aim.style.left=(clamp(.5+.5*screen.x,.079,.921)*100)+'%'
    aim.style.top=(clamp(.5-.5*screen.y,.084,.916)*100)+'%'
   }
  }
  const captured=candidate>=0&&found.includes(sights[candidate].key)
  const ready=candidate>=0&&!captured
  aim.hidden=!ready
  const all=found.length===3,canReplay=atEnd&&!all&&!!api.replayTrain
  button.dataset.watch=all?'album':canReplay?'replay':'shutter'
  button.classList.toggle('ready',ready||canReplay)
  button.classList.toggle('complete',all)
  button.disabled=!all&&atEnd&&!canReplay
  const next=sights.find(s=>s.at+3.65>=clock&&!found.includes(s.key))
  const title=all?'窗景已集齐':canReplay?'再看一次':ready?sights[candidate].name:'记忆快门'
  const hint=all?'空格或点此回看':atEnd?'也可直接下车':ready?'空格或点此拍下':
   captured||seen>=0&&found.includes(sights[seen].key)?'已收进手记':seen>=0?'双击画面复位':next?'等候 · '+next.name:'到站后可以重看'
  if(title!==label.textContent)label.textContent=title
  if(hint!==sub.textContent)sub.textContent=hint
  const count=found.length+' / 3'
  if(meter.textContent!==count)meter.textContent=count
 }
 function dispose(){
  if(!attached)return
  attached=false
  for(const m of views)m.root.removeFromParent()
  window.removeEventListener('keydown',space,true)
  boxUI.remove();boxUI=aim=button=label=sub=card=meter=null
  candidate=seen=-1;flash=0;atEnd=false
 }
 return {enter,tick,dispose,gallery}
}

