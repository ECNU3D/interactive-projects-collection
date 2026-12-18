import * as T from '../lib/three.module.js'
import {PI,V,clamp,group,mix,shadow} from './art.js'
import {choreography} from './animate.js'
import {portrait} from './portraits.js'
import {atmosphere} from './weather.js'
import {outside,deck,bank} from './world.js'
import {createBath} from './bath.js'
import {createMarket} from './market.js'
import {createTraveler,createResident} from './people.js'
import {createHall} from './interior.js'
import {createBoiler} from './boiler.js'
import {createOffice} from './office.js'
import {createJourney} from './train.js'
import {createMarsh} from './marsh.js'
import {createPassage,createPen} from './passage.js'
import {createFlight} from './flight.js'
import {railCamera} from './railCamera.js'
import {createSound} from './sound.js'
import {createStory} from './story.js'
import {ribbon} from './ribbon.js'
import {props} from './storyProps.js'
import {family} from './family.js'
import {createPainter,cels} from './paint.js'
import {createRegatta,icon} from './regatta.js'
import {displayControls} from './display.js'
import {createNightShift} from './nightShift.js'

const $=id=>document.getElementById(id), popup=document.querySelector('dialog'), panel=popup.querySelector('section')
const placeName={passage:'林间隧道',marsh:'沼底 · 钱婆婆家',get flight(){return story.active&&story.id==='remember'?'夜空 · 琥珀川':'白龙 · 河上夜空'},pen:'油屋 · 最后的考验',bridge:'红桥 · 油屋',market:'饮食街',bank:'河床',hall:'油屋 · 大浴场',office:'汤婆婆的书房',boiler:'锅炉房',boat:'油屋水道',seat:'海原电铁 · 车厢',side:'海上铁路'}
const refs={passage:[2,1,50],marsh:[44,45,43],pen:[47,48,6],flight:[45,46,36,32],bridge:[48,11,20,5,12,49,19,23,50],market:[3,7,8,4,6],bank:[9,10,8],hall:[15,25,24,19,23,27,31,33,39],office:[16,17,35],boiler:[13,14,37,38],boat:[40,41],seat:[42,43],side:[43,42]}
const pad=i=>String(i).padStart(3,'0')
const photo=i=>window.__stills?.[i]||'assets/chihiro'+pad(i)+'.jpg'
let renderer
try{renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'})}
catch(err){$('load').querySelector('span').textContent='无法开启 WebGL，请在 Chrome 或 Edge 启用图形加速后重新打开。';throw err}
$('view').appendChild(renderer.domElement)
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFSoftShadowMap
const painter=createPainter(renderer)
const scene=new T.Scene(), cam=new T.PerspectiveCamera(54,1,.042,370), sky=atmosphere(scene)
const display=displayControls({$,renderer,painter,cam,toast})
const outdoors=()=>{
 const root=group(),town=outside(),bath=createBath(),market=createMarket()
 bath.root.position.z=-26
 root.add(town.root,bath.root,market.root)
 const parents=family()
 parents.child.visible=false;cels(parents.root)
 root.add(parents.root)
 return {root,parents,bridgeSide(active){
   bath.root.visible=market.root.visible=!active
   town.bridgeSide(active)
  },update(t,n,r){town.update(t,n,r);bath.update(t,n);market.update(t,n)}}
}
const factories={passage:createPassage,marsh:createMarsh,pen:createPen,flight:createFlight,town:outdoors,hall:createHall,office:createOffice,boiler:createBoiler,ride:createJourney}
const worlds={},rail=railCamera()
const hero=createTraveler(),mask=createResident(0),haku=createResident(1),lin=createResident(2)
const braid=ribbon(hero)
const guests=Array.from({length:4},()=>createResident(3))
const actors=[hero,mask,haku,lin,...guests], feet=hero.root.position
for(const a of actors){
 cels(a.root);scene.add(a.root)
 a.shade=shadow(a.root,0,0,0,1.03,.78)
}
const clock=['白昼','夕照','夜晚'],sunSigns=['☀','◒','☾']
const keys=new Set()
let mode,area,world,day=0,gold=0,night=0,flood=false,tide=0,signed=false,ticket=false
let yaw=0,tilt=.041,distance=5.95,lookDrag=null,stick=null,stickX=0,stickZ=0,dash=false
let elapsed=0,boatTime=0,railTime=0,speed=0,doAction=null,prevTime,toastTimer,rainAmount=0
let storyDay=0,streetTime=0
let followMark=null
const touchScreen=matchMedia('(pointer: coarse)')
const boatLength=12,railLength=32
const isRoom=()=>['office','hall','boiler'].includes(area)
const riding=()=>area==='ride'||mode==='flight'
const isRail=()=>mode==='seat'||mode==='side'
const ground=z=>area==='town'?deck(z)+bank(z):0
const motion=choreography(hero,ground)
let closeFace=false,expression='',orbit=0,chin=0,dolly=1
const faces=['','neutral','worried','surprised','sad','smile','determined']
const labels=['自动','平静','担心','惊讶','难过','微笑','坚定']
const studies=[19,23,49,50],stages={}
function selectFace(i){
 expression=faces[i]
 Array.from($('moods').children).forEach((b,k)=>{b.classList.toggle('current',k===i);b.setAttribute('aria-pressed',k===i?'true':'false')})
}
labels.forEach((s,i)=>{
 const button=document.createElement('button')
 button.textContent=s;button.title=s+' '+i
 button.onclick=()=>selectFace(i);$('moods').append(button)
})
function focusFace(on){
 if(on&&riding())return
 closeFace=on;closeup=0;orbit=chin=0;dolly=1;selectFace(0)
 $('hud').classList.toggle('portrait',on)
 $('hud').hidden=false;$('toast').hidden=true
}
$('face').onclick=()=>focusFace(true)
$('returnWalk').onclick=()=>focusFace(false)
for(const b of document.querySelectorAll('[data-shot]'))b.onclick=()=>startLens(Number(b.dataset.shot),studies)
function subject(){
 if(story.active){
  if(story.id==='heal')return [-1.63,1.19,.36,'worried']
  if(story.id==='pigs'&&nearby(3.12,22.6,5))return [2.74,22.6,.71,'surprised']
  if(story.id==='cheer'||story.id==='bye')return [-2.17,1.2,1.41,'smile']
  if(story.id==='release'||story.id==='banquet')return [0,.72,2.02,'determined']
 }
 if(area==='town'){
  if(nearby(2.64,-9,3.7))return [2.64,-9,1.62,'surprised']
  if(nearby(-2.17,1.2,3.45))return [-2.17,1.2,1.41,'smile']
  if(feet.z<-19)return [0,-26,3.3,'worried']
  if(feet.z>43&&flood)return [0,50,0,'worried']
 }else if(area==='hall'&&nearby(1.04,-4.92,3.21))return [1.04,-4.92,1.5,'smile']
 else if(area==='office')return [0,-3.5,2.18,signed?'sad':'worried']
 else if(area==='boiler')return [0,-3.2,2.39,ticket?'smile':'determined']
}
const nearby=(x,z,r)=>Math.hypot(feet.x-x,feet.z-z)<r
const spot=()=>area==='town'?(feet.z<6?'bridge':feet.z<43?'market':'bank'):mode
const smooth=x=>(x=clamp(x),x*x*(3-2*x))
const damp=(a,b,s,dt)=>mix(a,b,1-Math.exp(-s*dt))
const updateText=(el,s)=>{if(el.textContent!==s)el.textContent=s}
function toast(text,seconds=2.8){
 clearTimeout(toastTimer);$('toast').hidden=false;$('toast').textContent=text
 toastTimer=setTimeout(()=>$('toast').hidden=true,seconds*1000)
}
function syncTime(){
 $('time').innerHTML='<b>'+sunSigns[day]+'</b> '+clock[day]
 $('time').hidden=isRoom()||story.active||mode==='flight'
 $('rain').hidden=area!=='town'||story.active;$('rain').textContent=flood?'涨水':'浅滩'
}
function setTime(d,instant=false){
 day=d
 if(area==='town')storyDay=d
 if(instant){gold=Number(d===1);night=Number(d===2)}
 syncTime()
}
function release(){
 followMark=null
 keys.clear();dash=false;lookDrag=stick=null;stickX=stickZ=0
 touches.clear();pinch=0
 $('joystick').firstElementChild.style.transform=''
}
function go(where,from='',direct=false){
 release();motion.reset();focusFace(false);closeup=0;$('toast').hidden=true
 const swap=isRail()&&(where==='seat'||where==='side')
 if(swap)rail.remember(yaw,tilt,distance)
 mode=where
 area=['market','bridge','bank'].includes(where)?'town':['boat','seat','side'].includes(where)?'ride':where
 if(!worlds[area]){
  worlds[area]=factories[area]()
  worlds[area].storyProps=props(area,worlds[area].root)
  scene.add(worlds[area].root)
 }
 world=worlds[area]
 for(const data of Object.values(worlds))data.root.visible=data===world
 const p={
  passage:[-1.16,8.15,0,-.039,3.18],pen:[0,7.21,0,-.08,4.39],marsh:[0,17.1,0,-.011,4.36],flight:[0,0,0,0,5.18],
  market:[0,31,.08,-.037,5.12],bridge:[0,3.05,0,.041,5.95],bank:[0,60.6,0,-.081,4.35],
  hall:[0,6.32,0,-.046,3.21],office:[0,4.14,0,-.1,3.03],boiler:[0,3.74,0,-.046,3.14],
  boat:[0,43,0,0,4.33],seat:[0,0,0,0,2.32],side:[0,0,0,0,36]
 }
 if(from==='hall'&&where==='bridge')p.bridge=[0,-21.9,PI,-.045,3.64]
 if(where==='hall'&&from==='office')p.hall=[4.98,-6.31,PI/2,-.081,3.16]
 if(where==='hall'&&from==='boiler')p.hall=[-4.98,-6.31,-PI/2,-.081,3.16]
 if(isRail())p[where]=[0,0,...rail.enter(where,!swap||direct)]
 if(where==='flight'){world.reset();world.sound=sound.sfx}
 if(!story.active)sound.tour(where)
 const [x,z,a,b,d]=p[where]
 feet.set(x,ground(z),z);yaw=a;tilt=b;distance=d;speed=0;hero.root.rotation.y=PI+yaw
 hero.root.userData.setUniform(story.active?story.uniform:isRoom()&&(signed||area!=='office'))
 if(where==='boat')boatTime=0
 if(where==='market'||where==='bank')streetTime=0
 if(isRail()&&(!swap||direct))railTime=(direct&&where==='side')?railLength*.42:0
 if(!swap||direct)setTime(area==='town'?storyDay:where==='side'||where==='marsh'?1:where==='flight'?2:0,true)
 sky.water.position.y=area==='ride'?0:area==='marsh'?-.52:area==='flight'?-20:-6.5
 sky.water.material.depthWrite=true
 sky.water.renderOrder=-5
 $('joystick').hidden=$('mobileRun').hidden=area==='ride'
 $('mobileRun').textContent=mode==='flight'?'飞':'跑'
 $('hud').classList.toggle('ride',riding())
 $('hud').classList.toggle('skyward',mode==='flight')
 $('rideMeter').hidden=true;$('waypoint').hidden=true
 prevTime=undefined
 hints()
}
function openPanel(name,html){
 display.close()
 sound.panelChanged()
 // Pause now. The browser may dispatch the dialog close event several
 // frames after play resumes, dropping part of a timed input.
 prevTime=undefined
 release()
 popup.className=''
 popup.querySelector('h2').textContent=name;panel.innerHTML=html
 if(!popup.open)popup.showModal()
 popup.scrollTop=0
}
function sceneMenu(){
 openPanel('场景选览','<div class="cards">'+['passage','bank','market','bridge','hall','office','boiler','boat','seat','side','marsh','flight','pen'].map(m=>
  '<button data-place="'+m+'"><img src="'+photo(refs[m][0])+'" alt=""><span>'+placeName[m]+'</span></button>'
 ).join('')+'</div><p class="small">点击缩略图进入自由漫游。剧情进度单独保存，按 J 可回到旅途。图片取自所附剧照。</p>')
 panel.querySelectorAll('button').forEach(b=>b.onclick=()=>{popup.close();story.tour();go(b.dataset.place,'',true)})
}
import {lenses} from './lenses.js'
import {farewell} from './farewell.js'
let finalShot
const inspectionCamera=new T.PerspectiveCamera(48,1,.042,370)
let inspection=null
function hideSet(){
 world.bridgeSide?.(false)
 world.setTeaPose?.(false)
 story.setVisible(true)
 world.storyProps?.show(story.active?story.id:'',elapsed)
 mask.root.getObjectByName('面具').scale.setScalar(1)
 mask.root.scale.set(1,1,1)
 for(const s of Object.values(stages))s.visible=false
 world.root.visible=true
}
function leaveLens(){
 if(!inspection)return
 const fromFace=inspection.fromFace
 hideSet()
 if(finalShot)finalShot.visible=false
 world.confront?.(false,elapsed)
 release()
 inspection=null;prevTime=undefined
 $('hud').classList.remove('inspecting')
 if(fromFace)focusFace(true)
 $('hud').hidden=false
}
const available=i=>!!lenses[i]&&(i!==48||area==='town')&&(i!==44||area==='marsh')
function startLens(n,sequence){
 const choices=sequence||refs[spot()].filter(available)
 if(!choices.length){toast(area==='ride'?'乘坐中可拖动查看，车内外用 C 切换':'到饮食街或红桥后可查看原片机位');return}
 release()
 if(popup.open)popup.close()
 const id=choices.includes(n)?n:choices[0]
 const fromFace=inspection?.fromFace||closeFace
 if(closeFace)focusFace(false)
 inspection={id,choices,offset:0,lift:0,zoom:1,fromFace}
 $('backLens').textContent=fromFace?'返回近景':'返回漫游'
 $('hud').classList.add('inspecting')
 $('waypoint').hidden=$('rideMeter').hidden=true
 $('lensLabel').textContent='原片机位  '+pad(id)
 $('prevLens').disabled=$('nextLens').disabled=choices.length<2
 $('toast').hidden=true
}
function nextView(step=1){
 if(!inspection){startLens();return}
 const {choices,id}=inspection
 startLens(choices[(choices.indexOf(id)+step+choices.length)%choices.length],choices)
}
$('prevLens').onclick=()=>nextView(-1)
$('nextLens').onclick=()=>nextView(1)
$('backLens').onclick=leaveLens
$('lensPair').onclick=()=>compare(inspection.id)
function framePhoto(num,interactive=false){
 const [p,q,f,d]=lenses[num],camera=inspectionCamera
 camera.fov=f;camera.aspect=cam.aspect
 if(cam.aspect<1.55){camera.fov=T.MathUtils.radToDeg(2*Math.atan(Math.tan(T.MathUtils.degToRad(f)*.5)*1.55/cam.aspect))}
 camera.position.fromArray(p)
 if(interactive){
  const target=V(...q)
  const s=new T.Spherical().setFromVector3(camera.position.sub(target))
  const limit=({3:.104,7:.221,8:.131,11:.218,13:.159,14:.264,15:.305,16:.135,17:.187,20:.32,48:.388,19:.41,23:.91,49:.438,50:1.19})[num]??.28
  s.theta+=clamp(inspection.offset,-limit,limit)
  s.phi=clamp(s.phi+clamp(inspection.lift,num===20?-.043:-.24,num===48?.012:num===13?.044:num===14?.064:.117),.1,PI*.71)
  camera.position.setFromSpherical(s).add(target)
  if(num===48)camera.position.y=Math.max(1.21,camera.position.y)
  if(num===8||num===7||num===16)camera.position.y=Math.max(1.27,camera.position.y)
  camera.fov=clamp(camera.fov*inspection.zoom,10,115)
 }
 camera.updateProjectionMatrix();camera.lookAt(...q)
 const target=V(...q);const old=actors.map(a=>a.root.visible)
 hideSet()
 const staged=studies.includes(num)
 world.storyProps?.show('',elapsed)
 world.storyProps?.notes([],true)
 world.setTeaPose?.(num===44)
 story.setVisible(false)
 if(staged){
  if(!stages[num]){
   stages[num]=portrait(num)
   scene.add(stages[num])
  }
  world.root.visible=false;stages[num].visible=true
 }
 actors.forEach(a=>a.root.visible=false)
 if(finalShot)finalShot.visible=false
 if(num===2){
  if(!stages[2]){
   const girl=createTraveler()
   girl.root.rotation.y=PI;girl.root.position.set(-.53,0,6.72)
   girl.root.userData.setExpression('determined',.82)
   cels(girl.root);scene.add(girl.root);stages[2]=girl.root
  }
  stages[2].visible=true
 }
 if(num===20){
  world.bridgeSide(true)
  mask.root.visible=true
  mask.root.getObjectByName('面具').scale.setScalar(.824)
  mask.root.scale.set(.89,1,.92)
 }
 if(num===48){
  if(!finalShot){finalShot=farewell();cels(finalShot);scene.add(finalShot)}
  finalShot.visible=true
 }
 if(world.parents){
  world.parents.root.visible=num===3
  world.parents.child.visible=num===3
  world.parents.root.position.set(-.395,0,-1.22)
  world.parents.update(elapsed)
 }
 const n=d===2?1:0
 sky.update(elapsed,camera,target,d===1?1:0,n,staged?false:isRoom(),false)
 if(num===44){
  sky.hemi.intensity=1.64;sky.hemi.color.set('#ffe2b5');sky.hemi.groundColor.set('#ce9e85')
  sky.sun.intensity=.53
 }
 if(num===20){
  scene.fog.density=.016
  sky.hemi.intensity=2.51;sky.sun.intensity=2.13
 }
 if(staged){
  sky.hemi.color.set(num===19?'#e8e4e4':'#fffced')
  sky.hemi.groundColor.set(num===19?'#bab3ab':'#f7e0d1')
  sky.sun.color.set('#fff7ea')
  sky.hemi.intensity=num===19?1.29:1.84
  sky.sun.intensity=num===19?.639:1.68
  sky.sun.position.copy(target).add(V(num===19?18:-27,25,22))
  renderer.shadowMap.enabled=false
 }else{
  renderer.shadowMap.enabled=area==='town'
  world.update(elapsed,n,tide)
 }
 world.confront?.(num===17,elapsed)
 painter.render(scene,camera,staged?'portrait':mode,n)
 if(interactive)return
 const jpeg=display.capture()
 hideSet();renderer.shadowMap.enabled=area==='town'
 world.confront?.(area==='office'&&closeup>elapsed+2.64,elapsed)
 if(finalShot)finalShot.visible=false
 if(world.parents)walkParents(0,Math.min(1,night+gold*.69))
 actors.forEach((a,i)=>a.root.visible=old[i])
 world.update(elapsed,Math.min(1,night+gold*.69),tide)
 sky.update(elapsed,cam,feet,gold,night,isRoom(),false)
 painter.render(scene,cam,mode,night)
 return jpeg
}
function compare(selected){
 const key=spot(),list=inspection?.choices||refs[key]
 const num=selected||(key==='bridge'?(night>.5?11:nearby(2.67,-9,3)?20:48):key==='market'&&night>.4?7:list[0])
 openPanel((inspection?.fromFace?'千寻':placeName[key])+' · 原片对照','<div class="pair"><figure><img id="capture" alt="当前 3D 视角"><figcaption id="viewName">当前游戏画面</figcaption></figure><figure><img id="still" src="'+photo(num)+'" alt="动画剧照"><figcaption id="stillName"></figcaption></figure></div><div class="row">'+list.map(i=>'<button data-pic="'+i+'">'+pad(i)+'</button>').join('')+'<button id="align">切到参考机位</button><button id="openLens">环看 3D</button></div><p class="small">参考自 research / stills　© 2001 Hayao Miyazaki / Studio Ghibli, NDDTM</p>')
 popup.classList.add('wide')
 painter.render(scene,cam,mode,night)
 const live=display.capture()
 let aligned=false
 const capture=i=>{
  $('openLens').hidden=$('align').hidden=!available(i)
  $('openLens').onclick=()=>startLens(i,inspection?.choices)
  if(inspection)$('align').hidden=true
  $('align').textContent=aligned?'返回当前视角':'切到参考机位'
  $('viewName').textContent=aligned?'3D 参考机位 · '+pad(i):'当前游戏画面'
  $('capture').src=aligned?framePhoto(i):live
 }
 const select=i=>{
  aligned=!!available(i)&&(aligned||selected!==undefined)
  capture(i)
  $('align').onclick=()=>{aligned=!aligned;capture(i)}
  $('still').src=photo(i);$('stillName').textContent='动画剧照  '+pad(i)
  panel.querySelectorAll('[data-pic]').forEach(b=>b.classList.toggle('current',Number(b.dataset.pic)===i))
 }
 panel.querySelectorAll('[data-pic]').forEach(b=>b.onclick=()=>select(Number(b.dataset.pic)))
 select(num)
}
function help(){
 openPanel('漫游指南','<p><b>记住自己的名字</b></p><p>剧情从林间隧道开始。按 Q 或点金色路标让镜头转向目标。遇到青色绕行路标，走到转弯处再按 Q。走近按 E 探查。答题或签名也可以用数字键。J 查看手记、行囊、拾遗及提示，也可以点章节从该章开始。路边飘着白光的物件藏着回忆。M 可以暂离剧情，自由选择场景。</p><p>W A S D 或方向键移动，Shift 跑步。拖动环视，滚轮调节距离，双击恢复视角。按 O 调整配乐和角色语音，按 N 重听任务。靠近目的地按 E 或点画面提示。</p><p>按 K 翻开成就印册，查看印章、隐藏藏物和明信片。走近青金色微光，按 X 端详藏物，拖动可旋转，按 E 收好。印册里可以展开线索，自由漫游补找，再按 J 回到剧情。</p><p>自由漫游时用 T 切换天色，R 切换河床水位。M 直达场景，F 并排查看原片与当前画面。点击「环看 3D」或按 V 进入原片机位，拖动环看，左右键换机位，Esc 返回漫游。B 切换手绘渲染和基础渲染，P 隐藏界面，C 切换电车视角。剧情乘车时按空格拍下窗外的风景。三张集齐后再按空格，可直接回看。Esc 关闭面板。</p><p>G 进入千寻近景，拖动转到侧面，滚轮调远近。数字 1 至 6 查看表情，0 恢复自动。右上角可选挥手、饭团、告别与回望，F 对照原片。</p><p>触屏用左下摇杆移动，按住「跑」加速。双指捏合调整镜头。一般探索时，点路标转身，长按就向路标走。点右上角菜单切换画质、场景或全屏。</p><p><b>油屋夜班</b>　按 Y 或从手记进入。十二回合里要看客人还肯等多久，提前备好煤和药草。关闭后可随时回来接班。</p><p><b>海原灯赛</b>　点「灯赛」或按 L，选择纸舟，追逐本机最佳航迹或两人轮流竞渡。比赛期间旅途暂停，退出后回到原处。</p><p><b>夜空飞行</b>　每个光环 100 分，风羽 50 分。穿环前避开逆风且首次穿过，青灯路线加 40 分，金灯路线加 100 分。青灯还能抵挡一次逆风。</p><div class="row"><button id="again">打开旅途手记</button></div><p class="small">场景依据所附剧照建模。桥长、房间尺度与换层路线为游戏推算。水道与列车为乘坐段落。</p>')
 $('again').onclick=()=>story.journal()
}
popup.onclose=()=>{if(!popup.open)popup.className='';sound.panelDone()}
popup.onclick=e=>{if(e.target===popup) {
 const r=popup.getBoundingClientRect()
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)popup.close()
}}
$('close').onclick=()=>popup.close()
$('jump').onclick=sceneMenu;$('film').onclick=()=>compare();$('help').onclick=help
$('time').onclick=()=>{if(!isRoom())setTime((day+1)%3)}
$('rain').onclick=()=>{
 if(area!=='town')return
 flood=!flood
 if(flood&&feet.z>44&&feet.z<59){
   feet.z=feet.z<51?43.7:59.25;feet.x=clamp(feet.x,-.87,.87)
 }
 syncTime();toast(flood?'水淹没了河床，来路断了。':'水退了，可以走过河床。')
}
let closeup=0
function hints(){
 let mission='',sub='',label=''
 const status=(head,note)=>{mission=head;sub=note}
 const prompt=(text,fn)=>{label=text;doAction=fn}
 doAction=null
 const key=spot()
 const job=story.active?story.describe():null
 $('part').hidden=!job
 if(job){
  updateText($('part'),job.part)
  status(job.title,job.note)
  if(job.action)prompt(job.action,job.run)
 }else if(mode==='flight'){
  status('跟随白龙，找回三段记忆',world.instruction||'方向键或摇杆飞行 · 按住 Shift 加速')
  if(world.done)prompt('回油屋参加考验',()=>go('pen'))
 }else if(mode==='passage'){
  status('穿过隧道','沿小路走到另一端 · J 返回剧情')
  if(feet.z<-14)prompt('走到河床',()=>go('bank'))
 }else if(mode==='marsh'){
  status('拜访钱婆婆','向前走入小屋 · 庭院内可与白龙出发')
  if(nearby(0,11.8,2))prompt('唤醒引路灯',()=>world.startGuide?.(elapsed))
  else if(nearby(0,3.2,2.2))prompt('随白龙飞回油屋',()=>go('flight'))
  else if(feet.z<-5)prompt('茶桌 · 对照',()=>compare(44))
 }else if(mode==='pen'){
  status('查看围栏','到场地中央，返回红桥')
  if(nearby(0,3.5,2))prompt('回红桥',()=>go('bridge','hall'))
 }else if(area==='town'){
  if(key==='market')status('沿饮食街走向红桥','靠近食摊查看原片 · T 切至灯火初上')
  else if(key==='bank')status(flood?'河床已被淹没':'穿过河床，走进饮食街',flood?'按 R 或点击「涨水」退水':'按 R 或点击「浅滩」查看涨水后的归路')
  else status('过红桥，走进油屋','走到门帘前按 E 进入')
  if(feet.z<-22.6&&Math.abs(feet.x)<2.29)prompt('进入油屋',()=>go('hall'))
  else if(nearby(2.64,-9,1.78))prompt('桥上的无脸男 · 对照',()=>compare(20))
  else if(nearby(-2.17,1.2,1.69))prompt('白龙 · 对照',()=>compare(5))
  else if(key==='market'&&Math.abs(feet.x)>2.34)prompt('查看饮食街剧照',()=>compare(night>.48?7:3))
 }else if(area==='hall'){
  status(ticket?'和小玲去车站':signed?'到锅炉房找锅炉爷爷':'到楼上见汤婆婆',ticket?'靠近小玲，乘木桶出发':signed?'走到「釜場」电梯前，按 E 下楼':'穿过浴池，在尽头右侧乘「上階」电梯')
  if(nearby(-5,-8,2.32))prompt('釜場 · 前往锅炉房',()=>go('boiler'))
  else if(nearby(5,-8,2.32))prompt('上階 · 前往汤婆婆的书房',()=>go('office'))
  else if(nearby(0,9.54,2.15))prompt('从正门返回红桥',()=>go('bridge','hall'))
  else if(nearby(1.04,-4.92,1.85)){
   if(ticket)prompt('跟小玲乘木桶出发',()=>go('boat'))
   else prompt('小玲 · 问路',()=>toast(signed?'锅炉房在下面。乘「釜場」电梯下楼。':'汤婆婆在顶层。乘「上階」电梯上楼。'))
  }
 }else if(area==='office'){
  status(signed?'契约已签 · 千':'在契约上签下名字',signed?'回到身后的电梯，返回大浴场':'靠近汤婆婆的书桌')
  if(nearby(0,-1.65,2.12))prompt(signed?'查看汤婆婆':'签下「荻野千寻」',()=>{
   signed=true;hero.root.userData.setUniform(true);closeup=elapsed+4.6;toast('名字被收走了，只剩下一个「千」。',3.5)
  })
  else if(nearby(0,7,2.07))prompt('乘电梯返回大浴场',()=>go('hall','office'))
 }else if(area==='boiler'){
  status(ticket?'前往海原电铁':signed?'向锅炉爷爷取车票':'寻找锅炉爷爷',ticket?'靠近工作台出发，或乘电梯回去找小玲':signed?'走近药柜前的工作台':'到工作台前询问如何留下来')
  if(nearby(0,-1.65,2.32)){
   if(ticket)prompt('随小玲乘木桶去车站',()=>go('boat'))
   else if(signed)prompt('接过通往沼底的车票',()=>{ticket=true;closeup=elapsed+4.1;toast('拿到了锅炉爷爷珍藏的车票。')})
   else prompt('询问工作',()=>{closeup=elapsed+4.1;toast('要留下来，得先到楼上找汤婆婆签契约。',4)})
  }else if(nearby(0,7,2.18))prompt('乘电梯返回大浴场',()=>go('hall','boiler'))
 }else if(mode==='boat'){
  const arrived=boatTime>=boatLength
  status(arrived?'海原电铁 · 油屋站':'和小玲划过水道',arrived?'单程车票 · 沼底方向':'木桶正驶向站台 · 拖动环视')
  if(arrived)prompt('和无脸男一起上车',()=>go('seat'))
 }else{
  if(railTime>=railLength){
   status('沼底站到了','下车前往钱婆婆家 · C 切换视角');prompt('在沼底下车',()=>go('marsh'))
  }else{
   status('海原电铁 · 开往沼底','第六站下车 · C 切换车内外视角')
   prompt(mode==='seat'?'看窗外的海上列车':'回到千寻和无脸男身边',switchCar)
  }
 }
 const extra=story.extra()
 if(extra&&!doAction)prompt(...extra)
 if(touchScreen.matches){
  if(story.active&&story.id==='stone')sub=label?'点右下方互动按钮':'点路标转身，长按走近石像'
  else if(story.active&&story.id==='train')sub='点按钮切换车内外，点快门收集窗景'
  else sub=sub.replace('转弯时按 Q','转弯时点路标').replace('按 E 或点','点').replace('按 E ','点按钮').replace('按住 Shift 或「飞」','按住「飞」').replace('J 返回剧情','从手记返回剧情')
 }
 updateText($('place'),placeName[key]);updateText($('way'),mission);updateText($('sub'),sub)
 $('act').hidden=!doAction
 $('hud').classList.toggle('hasAction',!!doAction)
 if(label&&$('act').dataset.action!==label){$('act').dataset.action=label;$('act').innerHTML='<kbd>E</kbd>'+label}
}
function switchCar(){
 if(!isRail())return
 if(story.active&&story.id==='train'&&railTime<railLength)story.book.complete('view')
 go(mode==='side'?'seat':'side')
}
function act(){if(doAction)doAction();else story.book.inspect();hints()}
$('act').onclick=act
window.addEventListener('blur',release)
document.addEventListener('visibilitychange',()=>{release();prevTime=undefined})
$('journal').onclick=()=>story.journal()
function pointToGoal(){
 if(!story.active||riding()||inspection||closeFace)return
 const focus=story.focus()
 if(!focus)return
 const [x,z]=focus
 if(nearby(x,z,.24))return
 closeup=0;lookDrag=null
 yaw=Math.atan2(feet.x-x,feet.z-z)
 tilt=-.075
}
$('waypoint').onclick=pointToGoal
// Press and hold is a walking aid. It never accepts a prompt, starts a
// puzzle or takes control during a dexterity challenge.
const mark=$('waypoint')
mark.onpointerdown=e=>{
 if(e.button!==0||!story.active||['sneak','return','paper','furnace','thorn','tea'].includes(story.id))return
 mark.setPointerCapture(e.pointerId)
 followMark={id:e.pointerId,step:story.id,hold:0}
}
mark.onlostpointercapture=mark.onpointercancel=mark.onpointerup=()=>{followMark=null}
mark.oncontextmenu=e=>e.preventDefault()
const keysMap={KeyK:()=>story.book.open(),KeyX:()=>{if(!closeFace)story.book.inspect()},KeyO:()=>sound.settingsPage(),KeyN:()=>sound.repeat(),KeyQ:pointToGoal,KeyJ:()=>story.journal(),KeyG:()=>focusFace(!closeFace),KeyV:()=>nextView(1),KeyB:()=>toast(painter.toggle()?'手绘渲染已开启':'基础渲染已开启'),KeyM:sceneMenu,KeyF:()=>compare(),KeyT:()=>{if(!story.active)$('time').click()},KeyR:()=>{if(!story.active)$('rain').click()},KeyH:help,KeyC:switchCar,KeyE:act,
 KeyP:()=>{$('hud').hidden=!$('hud').hidden;$('toast').hidden=true}}
window.addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey)return
 if(display.open){
  if(e.code==='Tab'||e.code==='Enter'||e.code==='Space')return
  display.close()
  if(e.code==='Escape'){e.preventDefault();return}
 }
 if(popup.open){
  if(!e.repeat&&/^(Digit|Numpad)[1-4]$/.test(e.code)){
   const answer=popup.querySelector('[data-answer="'+(Number(e.code.at(-1))-1)+'"]')
   if(answer){e.preventDefault();answer.click();return}
  }
  if(e.code==='KeyE'&&!e.repeat){popup.querySelector('[data-continue]')?.click();return}
  if(!e.repeat&&['KeyF','KeyM','KeyH','KeyJ','KeyK','KeyO'].includes(e.code))popup.close();return}
 if(closeFace){
  if(e.code==='Escape'){focusFace(false);release();return}
  if(/^Digit[0-6]$/.test(e.code)){selectFace(Number(e.code.at(-1)));return}
  if(e.code==='KeyV'){startLens(19,studies);return}
  if(e.code==='KeyE')return
 }
 if(inspection){
  if(e.code==='KeyF'){if(!e.repeat)compare(inspection.id);return}
  if(['KeyE','Escape','KeyW','KeyS','KeyA','KeyD'].includes(e.code)){leaveLens();return}
  if(e.code==='ArrowRight'||e.code==='ArrowLeft'){if(!e.repeat)nextView(e.code==='ArrowLeft'?-1:1);return}
  if(!['KeyP','KeyV','KeyB'].includes(e.code))return
 }
 if(!closeFace&&['KeyL','KeyY'].includes(e.code)){
  if(!e.repeat)(e.code==='KeyL'?race:shift).open()
  e.preventDefault();return
 }
 if(e.code in keysMap){if(!e.repeat)keysMap[e.code]();e.preventDefault();return}
 if(e.code.startsWith('Arrow'))e.preventDefault()
 keys.add(e.code)
})
window.addEventListener('keyup',e=>keys.delete(e.code))
const view=$('view'),joy=$('joystick'),run=$('mobileRun')
const touches=new Map()
let pinch=0
const span=()=>{const [a,b]=touches.values();return Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)}
view.onpointerdown=e=>{
 if(touches.size>=2)return
 view.setPointerCapture(e.pointerId);touches.set(e.pointerId,e)
 lookDrag=e
 if(touches.size===2)pinch=span()
}
view.onpointermove=e=>{
 if(!touches.has(e.pointerId))return
 touches.set(e.pointerId,e)
 if(touches.size===2){
  const dist=span()
  if(dist>12&&pinch>12)zoomView(pinch/dist)
  pinch=dist;return
 }
 if(!lookDrag||e.pointerId!==lookDrag.pointerId)return
 closeup=0
 const s=2.78/Math.max(380,innerHeight)
 if(inspection){
  inspection.offset=clamp(inspection.offset-(e.clientX-lookDrag.clientX)*s,studies.includes(inspection.id)?-1.22:-.55,studies.includes(inspection.id)?1.22:.55)
  inspection.lift=clamp(inspection.lift-(e.clientY-lookDrag.clientY)*s,-.32,.135)
  lookDrag=e;return
 }
 if(closeFace){
  orbit-=(e.clientX-lookDrag.clientX)*s
  chin=clamp(chin+(e.clientY-lookDrag.clientY)*s,-.38,.55)
  lookDrag=e;return
 }
 if(isRail()){
  ;[yaw,tilt]=rail.drag(mode,yaw,tilt,(e.clientX-lookDrag.clientX)*s,(e.clientY-lookDrag.clientY)*s)
  lookDrag=e;return
 }
 yaw-=(e.clientX-lookDrag.clientX)*s
 tilt=clamp(tilt-(e.clientY-lookDrag.clientY)*s,-.89,.47)
 lookDrag=e
}
view.onlostpointercapture=e=>{touches.delete(e.pointerId);lookDrag=touches.values().next().value;pinch=0}
view.onwheel=e=>{e.preventDefault();zoomView(Math.exp(e.deltaY*.0012))}
function zoomView(ratio){
 if(inspection){inspection.zoom=clamp(inspection.zoom*ratio,.48,1.38);return}
 if(closeFace){dolly=clamp(dolly*ratio,.65,2.75);return}
 const far=mode==='side'
 distance=clamp(distance*ratio,far?20:mode==='seat'?1.55:2.06,far?58:mode==='seat'?2.95:mode==='boat'?6.4:9.8)
}
view.ondblclick=()=>{
 if(inspection){startLens(inspection.id,inspection.choices);return}
 if(closeFace){orbit=chin=0;dolly=1;return}
 if(isRail()){yaw=tilt=0;distance=mode==='seat'?2.32:36;return}
 if(mode==='flight'){yaw=tilt=0;distance=5.18;return}
 closeup=0;tilt=area==='town'?.041:isRoom()?-.067:0
 distance=mode==='side'?36:mode==='seat'?2.32:isRoom()?3.33:mode==='boat'?4.33:5.95
 yaw=area==='ride'?0:hero.root.rotation.y-PI
}
function steer(e){
 if(e.pointerId!==stick)return
 const b=joy.getBoundingClientRect()
 let x=e.clientX-b.left-b.width/2,z=e.clientY-b.top-b.height/2
 const mag=Math.max(Math.hypot(x,z),b.width*.34)
 stickX=x/mag;stickZ=z/mag
 joy.firstElementChild.style.transform='translate('+stickX*b.width*.29+'px,'+stickZ*b.width*.29+'px)'
}
joy.onpointerdown=e=>{stick=e.pointerId;joy.setPointerCapture(stick);steer(e)}
joy.onpointermove=steer
joy.onlostpointercapture=()=>{stick=null;stickX=stickZ=0;joy.firstElementChild.style.transform=''}
run.onpointerdown=e=>{dash=true;run.setPointerCapture(e.pointerId)}
run.onlostpointercapture=()=>dash=false
const bounds={passage:[6,18],pen:[8,9],marsh:[8,19],hall:[8.21,9.05],office:[6.21,7.28],boiler:[7.11,6.61]}
// Keep the walking capsule outside the animated props. The narrowest
// remaining path is wider than a full walking stride.
function free(x,z){
 if(story.active){
  const id=story.id
  if(area==='town'){
   if(['pigs','flood'].includes(id)&&x>1.925&&Math.abs(z-22.6)<1.39)return false
   if(['cheer','bye'].includes(id)&&z> -20.6&&z< -12.7&&Math.abs(x)>1.88)return false
   if(id==='flood'&&Math.hypot(x+1.21,z-43)<.51)return false
  }
  if(area==='boiler'&&['heal','ticket','backHall'].includes(id)){
   if(x> -2.42&&x<4.88&&Math.abs(z-1.51-.084*Math.min(0,x))<.68)return false
  }
  if(area==='hall'){
   if(['banquet','release'].includes(id)){
    if(z>.525&&z<3.736&&Math.abs(Math.abs(x)-1.45)<.654)return false
    if(Math.hypot(x,z-.72)<.73)return false
   }
   if(id==='token'&&Math.hypot(x+1.71,z-5.31)<.54)return false
  }
  if(area==='marsh'&&id==='sky'&&x>-.82&&x<5.79&&Math.abs(z-1.45-.45*(x-1.86))<.84)return false
 }
 if(area==='town'){
  if(z < -25.38||z>62)return false
  if(Math.abs(x)>(z>58.63?1.16:z<1?2.78:3.67))return false
  if(flood&&z>44&&z<59)return false
  if(Math.hypot(x+2.17,z-1.2)<.53||Math.hypot(x-2.64,z+9)<.56)return false
 }else{
  const [w,h]=bounds[area]
  if(area==='passage'&&z>15||area==='marsh'&&z< -13)return false
  if(Math.abs(x)>w||Math.abs(z)>h)return false
  if(area==='hall'&&Math.hypot(x-1.04,z+4.92)<.53)return false
  for(const [a,b,c,d] of world.root.userData.blocks||[])if(x>=a&&x<=b&&z>=c&&z<=d)return false
 }
 return true
}
function travel(dt){
 const held=(a,b)=>Number(keys.has(a)||keys.has(b))
 const x=held('KeyD','ArrowRight')-held('KeyA','ArrowLeft')+stickX
 let z=held('KeyS','ArrowDown')-held('KeyW','ArrowUp')+stickZ
 if(followMark){
  if(x||z||mark.hidden||lookDrag||story.id!==followMark.step||!story.active||closeFace)followMark=null
  else if((followMark.hold+=dt)>.26){
   const point=story.focus()
   if(point&&!nearby(point[0],point[1],.24)){pointToGoal();z=-1}
  }
 }
 let mag=Math.hypot(x,z)
 if(mag<.065){speed=damp(speed,0,19,dt);return}
 closeup=0
 const fast=dash||keys.has('ShiftLeft')||keys.has('ShiftRight')
 const v=(fast?5.25:2.62)*dt/Math.max(1,mag)
 const dx=(x*Math.cos(yaw)+z*Math.sin(yaw))*v,dz=(z*Math.cos(yaw)-x*Math.sin(yaw))*v
 const angle=Math.atan2(dx,dz)-hero.root.rotation.y
 hero.root.rotation.y+=Math.atan2(Math.sin(angle),Math.cos(angle))*(1-Math.exp(-16*dt))
 let moved=0
 const steps=Math.ceil(v*mag/.115)||1
 for(let j=0;j<steps;j++){
  if(free(feet.x+dx/steps,feet.z)){feet.x+=dx/steps;moved+=Math.abs(dx)}
  if(free(feet.x,feet.z+dz/steps)){feet.z+=dz/steps;moved+=Math.abs(dz)}
 }
 feet.y=ground(feet.z)
 speed=damp(speed,moved>.00001?clamp(mag)*(fast?1:.49):0,21,dt)
}
function put(a,x,y,z,ang,state=false,pace=0,shade=true){
 a.root.visible=true;a.root.position.set(x,y,z);a.root.rotation.y=ang
 a.shade.visible=shade
 a.update(elapsed,pace,state)
}
function aim(x,y,z){cam.lookAt(x,y,z)}
const headCenter=V(),faceNode=hero.root.getObjectByName('头部')
function obstruction(x,z){
 // The two bookcases on each end wall jut past the room bounds.
 if(area==='office'&&Math.abs(z)>6.96&&Math.abs(Math.abs(x)-4.36)<1.48)return true
 // The handles and globe lamps on the three lift doors project from the wall.
 if(area==='hall'&&Math.abs(z)>8.48){
  const door=z>0?Math.abs(x):Math.abs(Math.abs(x)-5)
  if(door<2.12)return true
 }
 if(mode==='marsh'){
  const inside=feet.z< -4
  if(inside&&(Math.abs(x)>5.43||z< -12.99))return true
  if(Math.abs(z+4)<.33&&Math.abs(x)>1.26&&Math.abs(x)<6.1)return true
 }
 if(mode==='passage'&&z<1.27&&z> -10.45&&Math.abs(x)>2.07)return true
 return false
}
function follow(){
 if(closeFace){
  faceNode.getWorldPosition(headCenter)
  const a=orbit+hero.root.rotation.y,d=.882*dolly
  const widen=smooth((dolly-1)/1.75)
  cam.position.copy(headCenter).add(V(Math.sin(a)*d*Math.cos(chin),d*Math.sin(chin)-.026-.24*widen,Math.cos(a)*d*Math.cos(chin)))
  cam.fov=35+8*widen
  for(const a of actors){
   if(a===hero||!a.root.visible)continue
   const dx=cam.position.x-a.root.position.x,dz=cam.position.z-a.root.position.z
   if(dx*dx+dz*dz<.1024)a.root.visible=false
  }
  cam.lookAt(headCenter.x,headCenter.y-.052*dolly-.334*widen,headCenter.z)
  return
 }
 if(closeup>elapsed&&isRoom()){
  hero.root.visible=false
  if(area==='office'){
   const [p,q,f]=lenses[closeup>elapsed+2.64?17:16]
   cam.fov=f;cam.position.fromArray(p);aim(...q)
  }
  else{cam.fov=50;cam.position.set(-.25,2.17,-1.2);aim(0,2.4,-3.26)}
  return
 }
 const sx=Math.sin(yaw),sz=Math.cos(yaw)
 const lowTarget=story.active&&story.id==='heal'?smooth((4.7-Math.hypot(feet.x+1.34,feet.z-1.29))/2.7):0
 const pitch=tilt-.215*lowTarget
 // Stop the orbit camera against the back wall, and keep the framing above floor level.
 let d=distance*Math.cos(pitch)
 for(let i=.16;i<d;i+=.095){
  const x=feet.x+sx*i,z=feet.z+sz*i
  const wall=obstruction(x,z)|| (area==='town'?
   z< -25.66||(z< -22&&Math.abs(x)>3.39)||(z>5&&z<42.95&&Math.abs(x)>4.06)
   :Math.abs(x)>bounds[area][0]+.42||Math.abs(z)>bounds[area][1]+(area==='boiler'?.29:.215))
  if(wall){d=i-.105;break}
 }
 // As the player leaves the cottage, bring the orbit through the door
 // before the jamb can hide the dragon. Keep the turn and zoom controls.
 const leaving=area==='marsh'&&story.active&&story.id==='sky'&&sz<-.32
  ?smooth((feet.z+3.22)/1.19)*smooth((-sz-.32)/.48):0
 if(leaving)d=mix(d,Math.min(d,(feet.z+3.55)/-sz),leaving)
 const x=feet.x+d*sx,z=feet.z+d*sz
 const maxY=area==='passage'?2.46:area==='marsh'&&z< -3?2.37:area==='town'||area==='hall'?10:4.39
 const y=clamp(feet.y+1.05+d*(.228-Math.tan(pitch)-.121*lowTarget),ground(z)+.38,maxY)
 cam.position.set(x,y+.12*leaving,z);cam.rotation.set(pitch-.235*leaving-(area==='passage'?.078:0),yaw,0,'YXZ')
 if(d<1.03)hero.root.visible=false
}
function walkParents(dt,n){
 const p=world.parents
 if(feet.z>6&&n<.32)streetTime=Math.min(11.8,streetTime+dt)
 p.child.visible=false;p.root.visible=feet.z>4.8&&n<.32&&(!story.active||['stall','warn'].includes(story.id))
 if(!p.root.visible)return
 p.root.position.set(0,0,1.82-streetTime*.65)
 p.update(streetTime)
}
function walkFrame(dt,n){
 const {x,z}=feet,angle=hero.root.rotation.y
 travel(dt)
 hero.root.visible=hero.shade.visible=true
 motion.walk(elapsed,dt,speed,Math.hypot(feet.x-x,feet.z-z),hero.root.rotation.y-angle,expression?null:subject(),expression)
 hero.shade.rotation.x=-PI/2+Math.atan((ground(feet.z-.01)-ground(feet.z+.01))/.02)*Math.cos(hero.root.rotation.y)
 if(area==='town'){
  walkParents(dt,n)
  const atBank=story.active&&story.id==='flood'
  const hx=atBank?-1.21:-2.17,hz=atBank?43:1.2
  put(haku,hx,0,hz,Math.atan2(feet.x-hx,feet.z-hz))
  put(mask,2.64,deck(-9),-9,-.73,false,0,false)
  if(n>.37&&!(story.active&&story.id==='sneak'))guests.forEach((a,i)=>{
    const z=26-((elapsed*.89+i*2.79)%51)
    put(a,-1.59+.14*Math.sin(i*1.43),deck(z),z,PI,false,.49)
  })
 }else if(area==='hall')put(lin,1.04,0,-4.92,Math.atan2(feet.x-1.04,feet.z+4.92))
 world.update(elapsed,n,tide)
 world.storyProps?.show(story.active?story.id:'',elapsed)
 story.actors(put,{mask,haku,lin})
 world.confront?.(closeup>elapsed+2.64,elapsed)
 follow()
}
function rideFrame(dt,n){
 hero.root.userData.setExpression?.('neutral',1)
 const boat=mode==='boat'
 if(boat)boatTime=Math.min(boatTime+dt,boatLength)
 else{
  const last=railTime
  railTime=Math.min(railTime+dt,railLength)
  if(last<8.5&&railTime>=8.5&&day===0)setTime(1)
  if(last<railLength&&railTime===railLength)toast('第六站 · 沼底')
 }
 const z=45.65-38.86*smooth(boatTime/boatLength)
 const x=boat?-62+62*smooth((boatTime-1.7)/(boatLength-1.7)):111*smooth(railTime/railLength)
 world.update(elapsed,mode,x,z,n)
 if(boat){
  const y=.156+.035*Math.sin(2*elapsed)
  put(hero,.438,y-.05,z-.403,PI-.161,'sit',0,false)
  hero.root.getObjectByName('头部').rotation.y=-.59+.07*Math.sin(elapsed*.72)
  put(lin,-.47,y,z+.4,PI/2,true,0,false)
  lin.root.userData.row(elapsed,world.oar)
  if(boatTime<6.11){put(mask,2.29,4.63,37,-.16,false,0,false);mask.root.scale.setScalar(.683)}
  else put(mask,1.64,.305,3.93,-.3,false,0,false)
  const wide=smooth((boatTime-1.38)/2.67)
  const az=yaw-.113*(1-wide)
  cam.fov=mix(32.6,56,wide)
  cam.position.set(.521*(1-wide)+Math.sin(az)*distance,clamp(mix(.802,2.27,wide)-tilt*4,.14,2.94),z+Math.cos(az)*distance)
  aim(.521*(1-wide),mix(1.494,1.14,wide),z)
 }else if(mode==='seat'){
  put(hero,x-7.01,.526,-1.117,0,'sit',0,false)
  put(mask,x-6.431,.601,-1.106,0,'sit',0,false)
  rail.render(cam,mode,x,yaw,tilt,distance)
 }else{
  feet.set(x,0,0)
  rail.render(cam,mode,x,yaw,tilt,distance)
 }
}
function flyFrame(dt){
 const held=(a,b)=>Number(keys.has(a)||keys.has(b))
 const dx=held('KeyD','ArrowRight')-held('KeyA','ArrowLeft')+stickX
 const dy=held('KeyW','ArrowUp')-held('KeyS','ArrowDown')-stickZ
 world.fly(dt,elapsed,dx,dy,dash||keys.has('ShiftLeft')||keys.has('ShiftRight'),cam,feet,yaw,tilt,distance)
}
function relocate(x,z,a=0){
 release()
 feet.set(x,ground(z),z);speed=0;yaw=a;hero.root.rotation.y=PI+a
 closeup=0;motion.reset()
}
const sound=createSound({$,popup,panel,openPanel})
const race=createRegatta({renderer,sound,release,resetClock(){prevTime=undefined}})
const shift=createNightShift({$,popup,panel,openPanel,sound})
$('shiftBtn').onclick=shift.open
$('repeatBtn').onclick=()=>{if(story.active)sound.repeat();else toast('从手记回到剧情后可以重听任务。')}
$('raceBtn').innerHTML=icon('boat')+'<span>灯赛</span>'
$('raceBtn').onclick=race.open
$('moreTools').onclick=()=>{release();prevTime=undefined;display.toggle()}
$('paintBtn').onclick=keysMap.KeyB
const story=createStory({
 ground,startTour:place=>go(place,'',true),
 free,
 hero,sound,sfx:sound.sfx,shift,race,
 replayTrain(){if(!isRail())return;go('seat','',true);railTime=0;setTime(0,true)},
 $,popup,panel,openPanel,photo,toast,feet,relocate,sceneMenu,switchCar,
 state:()=>({mode,area,world,elapsed,yaw,cam,boatTime,railTime,boatLength,railLength,day,flood}),
 goto(place,where,daylight,wet,uniform){
  storyDay=daylight;flood=wet;tide=wet?1:0
  if(place){
   go(place,'',true)
   rainAmount=story.id==='invite'||story.id==='bathDoor'?1:0
  }
  if(where)relocate(...where)
  setTime(daylight,!!place)
  if(place==='marsh')world.startGuide?.(story.id==='lamp'?null:elapsed-30)
  hero.root.userData.setUniform(uniform)
  syncTime()
 },
 pose(){closeup=elapsed+4.7},
 stopPose(){closeup=0},
 arriveBoat(){boatTime=boatLength},
 resetTour(){signed=ticket=flood=false;tide=storyDay=0;syncTime()},
 nav(point){
  const tag=$('waypoint')
  if(!point||closeFace||inspection||closeup>elapsed){tag.hidden=true;return}
  const [x,z,label,height=1.57,secret=false,,turn=false]=point
  const dist=Math.hypot(feet.x-x,feet.z-z)
  // Keep the timing signal on the bridge. Elsewhere let the interaction
  // prompt replace the floating tag once the player reaches the subject.
  const approaching=story.id!=='sneak'&&dist<4.4
  if(approaching&&!turn&&story.atTarget(dist)){tag.hidden=true;return}
  tag.hidden=false
  const p=V(x,ground(z)+height,z).project(cam)
  let sx=p.x,sy=p.y
  const rear=p.z>1||p.z< -1
  if(rear){sx=(x-feet.x)*Math.cos(yaw)-(z-feet.z)*Math.sin(yaw)>0?2:-2;sy=0}
  const inset=clamp(10400/innerWidth,12,35)
   tag.style.left=clamp(50+50*sx,inset,100-inset)+'%'
  const top=clamp(50-50*sy,24,70)
  const lift=approaching&&story.id!=='stone'&&story.id!=='stall'
  tag.style.top=(lift?mix(Math.min(top,30),top,smooth((dist-2.55)/1.85)):top)+'%'
  tag.classList.toggle('secret',secret)
  tag.classList.toggle('turn',turn)
  updateText(tag.lastElementChild,(sx<-.8?'‹  ':'')+label+(dist>1.7?'  ·  '+Math.round(dist)+' m':'')+(sx>.8?'  ›':''))
 }
})
function journeyBar(){
 const info=$('rideMeter')
 if(isRail()){
  info.hidden=false
  const stage=Math.min(6,Math.floor(railTime/railLength*6))
  const caption=stage===6?'沼底站':'开往沼底　'+stage+' / 6'
  updateText(info,caption+'　'+('● '.repeat(stage)+'○ '.repeat(6-stage)).trim())
 }else if(mode==='flight'){
  info.hidden=false
  updateText(info,world.done?(story.active&&story.id==='remember'?'琥珀川　·　记忆已找回':'记忆 3 / 3　·　'+world.wind+' 分　最佳 '+world.record):'记忆 '+world.score+' / 3　'+world.direction+'　'+world.wind+' 分')
 }else if(story.active&&story.timer>0){
  info.hidden=false;updateText(info,'屏息　'+story.timer.toFixed(1)+' 秒')
 }else info.hidden=true
}
function frame(ms){
 display.sample(ms,!popup.open&&!document.hidden&&!display.open)
 const resized=display.consumeResize()
 if(race.active){race.frame(ms,resized);requestAnimationFrame(frame);return}
 if(resized&&(popup.open||display.open)&&!document.hidden){
  if(inspection)framePhoto(inspection.id,true)
  else painter.render(scene,cam,mode,night)
 }
 if(display.open){requestAnimationFrame(frame);return}
 if(!popup.open&&!document.hidden){
  if(inspection){
   framePhoto(inspection.id,true)
   requestAnimationFrame(frame);return
  }
  const dt=prevTime===undefined?0:clamp((ms-prevTime)/1000,0,.16)
  elapsed+=dt;prevTime=ms
  night=damp(night,day===2?1:0,2.2,dt);gold=damp(gold,day===1?1:0,1.62,dt)
  tide=damp(tide,flood?1:0,1.63,dt)
  const power=Math.min(1,night+gold*.69)
  for(const a of actors)a.root.visible=false
  cam.fov=area==='town'?54:59
  mask.root.scale.setScalar(1)
  braid(elapsed,story.active&&story.hasRibbon,story.id==='car'||story.id==='end')
  if(mode==='flight')flyFrame(dt)
  else if(area==='ride')rideFrame(dt,power)
  else walkFrame(dt,power)
  // For narrow windows widen the vertical field to preserve both rails in view.
  if(cam.aspect<1.18)cam.fov+=Math.min(35,39*(1.18-cam.aspect))
  cam.updateProjectionMatrix()
  story.beforeDraw(dt)
  story.book.tick(dt,!closeFace&&!inspection&&!riding()&&(!story.active||!["sneak","return"].includes(story.id)))
  const rainy=story.active&&area==='town'&&(story.id==='invite'||story.id==='bathDoor')
  rainAmount=rainy?Math.min(1,rainAmount+dt*.72):0
  sky.update(elapsed,cam,feet,mode==='marsh'?gold*.66:gold,mode==='marsh'?.59*gold+night:night,isRoom(),area==='ride',rainAmount,closeFace?'':area)
  if(mode==='marsh'&&feet.z< -4){sky.hemi.intensity=1.64;sky.hemi.color.set('#ffe2b5');sky.hemi.groundColor.set('#ce9e85')}
  if(mode==='seat'){sky.sun.intensity=.23;scene.fog.density=.006;sky.hemi.color.set('#d6e7ee');sky.hemi.groundColor.set('#c7bdbd');sky.hemi.intensity=1.58}
  if(mode==='side')sky.sun.intensity*=1.41
  renderer.shadowMap.enabled=area==='town'||mode==='boat'
  painter.render(scene,cam,mode,night)
  story.tick(dt);journeyBar();hints()
 }
 requestAnimationFrame(frame)
}
story.begin()
frame(performance.now())
$('load').hidden=true
$('hud').hidden=false

