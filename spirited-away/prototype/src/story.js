import {createCollection} from './collection.js'
import {beats,keepsakes} from './chapters.js'
import {puzzle} from './puzzles.js'
import {createLanterns} from './lanterns.js'
import {createTrail} from './trail.js'
import {createSoot} from './soot.js'
import {createRiver} from './river.js'
import {createPapers} from './papers.js'
import {createWatch} from './trainWatch.js'
// Reuse the fourth edition save slot. Old saves without challenge data
// start at the beginning of their current activity.
const slot='kohaku.journey.4'
const index=Object.fromEntries(beats.map(({id},i)=>[id,i]))
const empty=()=>({id:'stone',bag:[],notes:[],pens:[],pos:null})
const pens=['左栏','中栏','右栏']
// These are turning points, not extra actions. Test line of sight against
// the same collisions as walking, so the route also works on an old save.
const aroundHaku=[
 [-2.97,2.44,'先走到龙头旁'],[-2.91,1.46,'绕过龙头'],
 [-2.61,.6,'穿过煤堆旁的空隙'],[-2.06,.26,'绕过煤堆']
]
const corners={ticket:aroundHaku,backHall:[...aroundHaku].reverse(),sky:[[.68,-5.58,'走到门前'],[0,-4.01,'穿过木门']]}
const penClue=[
 '它们听到食槽响就挤过去，没一头认出我。仔细看，爸爸那件蓝衬衫也不在这里。',
 '我喊了一声妈妈。它们依旧慢吞吞地嚼着，仿佛从没听过我的声音。',
 '靠墙的两头挨在一起打盹。我轻轻叫了声爸爸，其中一头翻了个身，又睡着了。'
]
const guided={
 stall:'寻找三件带光的旧物。按 E 查看，点图中与线索相符的位置，再到摊位按记忆还原座次。',tea:'走到引路灯旁，看木牌的花纹。每对庭灯中只有一盏与木牌相同。可以请引路灯给出提示。',train:'按 C 切换车内外。沿途按空格或点击快门，把窗外的景物收到手记中。',stone:'石像就在车头旁。靠近时按 E。',sneak:'避开移动的夜客。红圈前停下，青色脚印出现时再沿桥心跑，失误两次可以请白龙帮忙。',return:'让镜头始终朝向汽车。按 W 直走，用 A 或 D 横移，别按住 S 往回走。',fly:'W 上升，S 下降，A 和 D 左右移动。每段先左右择一收取河灯，再避开紫色逆风，穿过记忆光环。顺风羽会让光环变大。',furnace:'先在右侧糖罐旁停稳，带上两只小伙伴，再把煤送到左边的火炉。分糖时数一数每盘旁有几只精灵。',water:'点一下弯管会顺时针转四分之一圈。可打开管线图查看流向。',pull:'在金色标记经过绿色区间时拉绳。用「放慢节奏」延长反应时间。',weave:'先把左边的线压到中间，再把右边的线压到中间。左右交替三轮。',trial:'眼前的三栏并没有包括所有的可能。',pens:'按任意顺序在左、中、右三道栏杆前观察。'
}
export function createStory(api){
 const {$,popup,panel,photo,openPanel,state,goto,feet,nav,toast}=api
 let data=empty(),active=true,stored=true,challenge=null
 let exitZ=0,backwards=0,cleanExit=true
 try{
  const saved=JSON.parse(localStorage.getItem(slot))
  if(saved&&Object.hasOwn(index,saved.id)&&['bag','notes','pens'].every(k=>Array.isArray(saved[k])))data=saved
 }catch{stored=false}
 const current=()=>beats[index[data.id]]
 const between=(a,b)=>index[a]<=index[data.id]&&index[data.id]<=index[b]
 const clothes=()=>between('down','depart')
 const wet=()=>between('flood','depart')
 const daylight=()=>between('pigs','down')||between('banquet','release')||data.id==='flight'||data.id==='fly'||data.id==='remember'?2:
  ['warn','lamp','tea','weave','tie','sky'].includes(data.id)?1:0
 const near=(x,z,r)=>Math.hypot(feet.x-x,feet.z-z)<=r
 const go=(place=null,x,z,yaw)=>goto(place,x==null?null:[x,z,yaw||0],daylight(),wet(),clothes())
 const save=()=>{try{localStorage.setItem(slot,JSON.stringify(data))}catch{stored=false}}
 const book=createCollection({...api,progress:()=>data,journal,visit(place){popup.close();tour();api.startTour(place)}})
 const play={...api,complete:()=>{if(active)use()},
  load:()=>data.activity?.id===data.id?data.activity.payload:null,
  save:payload=>{data.activity={id:data.id,payload};save()}}
 const trail=createTrail(play),hunt=createLanterns(play),soot=createSoot(play)
 const river=createRiver(play),papers=createPapers(play)
 const challenges={stall:trail,sneak:trail,tea:hunt,furnace:soot,thorn:river,paper:papers}
 const watch=createWatch({...api,load:()=>data.album||{shots:[]},save:payload=>{data.album=payload;save();book.sync()},openAlbum})
 function openAlbum(){
  journal()
  const album=$('albumTitle')
  album.focus({preventScroll:true})
  popup.scrollTop+=album.getBoundingClientRect().top-popup.querySelector('header').getBoundingClientRect().bottom-12
 }
 function dispose(){
  challenge?.dispose();challenge=null
  watch.dispose()
 }
 function enter(restore=false){
  dispose()
  active=true
  if(!restore)delete data.activity
  const step=current()
  if(step.spawn)go(...step.spawn)
  else if(restore){
   let i=index[data.id];while(i>0&&!beats[i].spawn)i--
   if(data.id==='board')go('boat')
   else if(data.id==='remember')go('flight')
   else go(...(data.pos||beats[i].spawn))
  }else go()

  if(data.id==='tea')state().world.startGuide?.(state().elapsed-(restore?30:0))
  if(data.id==='contract'&&!restore)api.pose()
  if(data.id==='down')api.stopPose()
  if(data.id==='board')api.arriveBoat()
  if(data.id==='remember')state().world.finish()
  if(data.id==='return'){exitZ=feet.z;backwards=0;cleanExit=true}
  if(restore&&data.id==='car')api.relocate(-1,3.3,Math.PI)
  if(restore&&data.id==='end')api.relocate(-1.13,8.33,Math.PI)
  challenge=challenges[step.id]||null
  challenge?.enter(step.id,restore)
  if(step.id==='train')watch.enter(step.id,restore)
  api.sound.task(step.id,state().mode)
  if(!step.ride)data.pos=[state().area==='town'?(feet.z<6?'bridge':feet.z<43?'market':'bank'):state().mode,feet.x,feet.z,state().yaw]
  save()
 }
 function collect(step){
  if(step.lose)data.bag=data.bag.filter(s=>!step.lose.split('|').includes(s))
  if(step.gain)for(const s of step.gain.split('|'))if(!data.bag.includes(s))data.bag.push(s)
  }
 function advance(clean=false){
  if(popup.open)popup.close()
  const step=current()
  book.complete(step.id,{...data.activity?.payload,clean:step.id==='return'?cleanExit:clean===true,plumes:state().world.plumes})
  collect(step)
  if(step.id==='end'){journal();return}
  data.id=beats[index[step.id]+1].id
  enter()
  if(data.id==='end'){journal();return}
  if(step.gain)toast('收进手记　'+step.gain.split('|').join(' · '),2.4)
  if(step.id==='sneak')toast('穿过最后一队客人，终于可以换气了。')
 }
 function card(title,image,line,button,run,game,speaker){
  openPanel(title,(image?'<img class="storyStill" src="'+photo(image)+'" alt="所附剧照 '+String(image).padStart(3,'0')+'">':'')+
    '<div class="eventBody"><p>'+line+'</p><div id="gamepad"></div></div>')
  popup.classList.add('event')
  const host=$('gamepad')
  const response=speaker&&api.sound.dialogue(speaker,host.parentElement)
  if(game){
   popup.classList.add('puzzling')
   puzzle(game,host,run,response)
  }
  else{
   host.innerHTML='<button class="accept" data-continue>'+button+'　›</button>'
   host.querySelector('button').onclick=run
  }
  popup.scrollTop=0
 }
 function use(){
  const s=current()
  if(s.id==='end'){journal();return}
  if(!s.still){advance();return}
  card(s.verb,s.still,s.line,s.button||'继续',advance,s.puzzle,s.id)
 }
 function examine(i){
  card('逐栏查看 · '+pens[i],0,penClue[i],'记下来',()=>{
   popup.close()
   if(!data.pens.includes(i))data.pens.push(i)
   if(data.pens.length===3)advance()
   else {save();toast('已查看 '+data.pens.length+' / 3 栏')}
  })
 }
 const local=(id,area)=>id===area||area==='town'&&id==='market'
 function found(){
  const area=state().area
  return keepsakes.findIndex(([a,x,z],i)=>!data.notes.includes(i)&&local(a,area)&&near(x,z,1.42))
 }
 function discover(i){
  const [,,,img,title,line]=keepsakes[i]
  card('拾遗 · '+title,img,line,'夹进手记',()=>{
   data.notes.push(i);save();book.sync();popup.close()
   toast('旅途拾遗　'+data.notes.length+' / '+keepsakes.length)
  })
 }
 const feasting=()=>data.id==='banquet'||data.id==='release'
 // The two tables flank the guest. Either end of the aisle is a valid
 // place to speak to him, including the side facing the elevators.
 function atTarget(dist){
  const s=current()
  if(feasting()&&near(0,.72,2.04))return true
  if(s.id==='sky')return dist<=1.38||near(.1,.94,1.94)||near(0,3.2,1.84)
  if(s.auto)return false
  if(s.id==='paper')return dist<1.1
  if(s.id==='furnace')return dist<1.24
  if(s.id==='tea')return dist<1.53
  return dist<=(s.pens?1.63:s.id==='tunnel'?2:s.id==='stall'?1.78:1.84)
 }
 function destination(){
  const step=current()
  if(challenge)return challenge.focus(step.id)
  if(step.ride||step.id==='end')return null
  if(feasting()&&feet.z<.72)return [0,.72,step.verb,2.56]
  if(step.pens){
   const remain=[0,1,2].filter(i=>!data.pens.includes(i))
   const k=remain.sort((a,b)=>Math.abs(feet.x-(a-1)*4.7)-Math.abs(feet.x-(b-1)*4.7))[0]
   if(k==null)return null
   return [(k-1)*4.7,.42,pens[k],1.53,false,k]
  }
  return [step.x,step.z,step.verb,step.auto?.89:1.63]
 }
 function focus(){
  const goal=destination(),via=corners[data.id]
  if(!goal||!via||atTarget(Math.hypot(feet.x-goal[0],feet.z-goal[1])))return goal
  const clear=([x,z])=>{
   const dx=x-feet.x,dz=z-feet.z,n=Math.ceil(Math.hypot(dx,dz)/.06)
   for(let k=1;k<=n;k++)if(!api.free(feet.x+dx*k/n,feet.z+dz*k/n))return false
   return true
  }
  if(clear(goal))return goal
  for(let k=via.length-1;k>=0;k--){
   const point=via[k]
   if(clear(point)&&!near(point[0],point[1],.14))return [...point,1.25,false,null,true]
  }
  return goal
 }
 function tick(dt){
  if(!active){nav(null);return}
  const s=current()
  challenge?.tick(s.id,dt)
  if(s.id!==data.id)return
  if(s.id==='return'){
   // Camera and avatar can turn independently. Count backwards travel in
   // world space for keys and analog sticks, ignoring brief corrections.
   if(dt>0)backwards=feet.z<exitZ-.12*dt?backwards+dt:0
   if((Math.cos(state().yaw)>.04&&feet.z<1.35)||backwards>=.4-1e-6){
    const message=backwards>=.399?'别往回走。按住前进，左右平移就能绕开障碍。':'风把我带回了洞口。这一次，别回头。'
    cleanExit=false;backwards=0;api.relocate(0,-15.17,Math.PI);toast(message);api.sfx('miss')
   }else if(feet.z>=2.63){advance();return}
   exitZ=feet.z
  }
  nav(focus())
 }
 function describe(){
  const s=current(),ctx=state(),p=destination()
  const play=challenge?.describe(s.id)
  if(play){
   const i=s.auto?-1:found()
   if(i>=0)return {...play,part:s.chapter,action:'拾遗 · '+keepsakes[i][4],run:()=>discover(i)}
   return {...play,part:s.chapter}
  }
  let action='',run=use,note=s.note
  if(s.id==='return')note=backwards>0?'别往回走！':'按住前进，左右平移。别转身，也别往回走。'
  if(s.pens)note='已经看过 '+data.pens.length+' / 3 栏　·　'+s.note
  if(s.id==='boat'&&ctx.boatTime<ctx.boatLength)note='拖动环视　·　还有 '+Math.ceil(ctx.boatLength-ctx.boatTime)+' 秒靠岸'
  else if(s.id==='train'&&ctx.railTime<ctx.railLength){action=ctx.mode==='seat'?'看车外的海面':'回到车厢';run=api.switchCar}
  else if(s.id==='fly'&&!ctx.world.done)note=ctx.world.instruction||'W / S 升降　A / D 转向　Shift 加速'
  else if(s.ride||s.id==='end')action=s.verb
  else if(p&&atTarget(Math.hypot(feet.x-p[0],feet.z-p[1]))){
   action=s.pens?'检查'+p[2]:s.verb
   if(s.pens)run=()=>examine(p[5])
  }
  if(!s.ride&&!s.auto&&!action){
   const i=found()
   if(i>=0){action='拾遗 · '+keepsakes[i][4];run=()=>discover(i)}
  }
  return {part:s.chapter,title:s.title,note,action,run}
 }
 function startChapter(name){
  const dest=beats.findIndex(b=>b.chapter===name)
  if(dest<0)return
  const b=beats[dest]
  card('从这里开始 · '+name,({boat:40,lamp:44,fly:45,pens:47})[b.id]||b.still,
   '确认后会用本章开头替换当前进度，并带上此前剧情中取得的物品。成就、藏物、拾遗和窗景全部保留。关闭此页可取消。',
   '进入本章',()=>{
    data={...empty(),id:b.id,notes:data.notes,album:data.album}
    for(let i=0;i<dest;i++)collect(beats[i])
    popup.close()
    enter(true)
   })
 }
 function journal(){
  const s=current(),end=s.id==='end'
  const items=data.bag.map(x=>'<span>'+x+'</span>').join('')||'<small>行囊还是空的。</small>'
  const notes=keepsakes.map(([a,x,z,i,name],k)=>data.notes.includes(k)?
    '<button data-memo="'+k+'"><img src="'+photo(i)+'" alt="">'+name+'</button>':
    '<span>'+['林间石像旁','饮食街西侧','锅炉房东侧','浴场西北角','书房东侧','沼底花园'][k]+'</span>').join('')
  const chapters=[...new Set(beats.map(b=>b.chapter))]
  const list=chapters.map((c,i)=>'<li class="'+(i<chapters.indexOf(s.chapter)||end?'past':i===chapters.indexOf(s.chapter)?'here':'')+'"><button data-chapter="'+i+'">'+c+'</button></li>').join('')
  openPanel(end?'归途 · 荻野千寻':'旅途手记','<div class="journalBanner"><img src="'+photo(end?50:s.still||12)+'" alt=""><div><small>'+s.chapter+'</small><h3>'+s.title+'</h3></div></div>'+
    '<p>'+(end?'爸爸妈妈已经回来了。关于这趟旅程，我还记得一条河、几个朋友和头发上的这根绳。':guided[s.id]||s.note)+'</p>'+
    '<div class="row">'+(!end?'<button class="accept" id="resume">'+(active?'继续探索':'回到剧情')+'</button>':'')+
    '<button id="tourButton">自由漫游</button><button id="restart">重新启程</button></div>'+
    book.summary()+
    '<div class="sideGames"><button id="toShift"><b>油屋夜班</b>经营浴场 · 12 回合</button><button id="toRace"><b>海原灯赛</b>纸舟竞渡 · 单人或双人</button></div>'+
    '<h4>随身物品</h4><div class="items">'+items+'</div><h4>章节　'+(end?8:chapters.indexOf(s.chapter)+1)+' / 8</h4><p class="small">点选章节可从该章开头游玩，确认后更换存档。</p><ol class="contents">'+list+'</ol>'+
    '<h4>旅途拾遗　'+data.notes.length+' / 6</h4><div class="memos">'+notes+'</div>'+
    (watch.gallery(data.album||{shots:[]})||'')+
    '<p class="small">'+(stored?'进度随剧情节点保存在当前浏览器。':'浏览器禁用了存储，进度只在本次打开时有效。')+' 可在自由漫游中补找闪光物件。</p>')
  popup.classList.add('notebook')
  $('toBook').onclick=()=>book.open()
  $('toShift').onclick=api.shift.open
  $('toRace').onclick=()=>{popup.close();api.race.open()}
  if(end&&active)api.sound.finalLine()
  panel.querySelectorAll('[data-chapter]').forEach(b=>b.onclick=()=>startChapter(chapters[Number(b.dataset.chapter)]))
  if($('resume'))$('resume').onclick=()=>{popup.close();if(!active)enter(true)}
  $('tourButton').onclick=api.sceneMenu
  $('restart').onclick=()=>card('重新启程',1,'从林间隧道重新开始会重置主线，成就、藏物、拾遗和窗景会保留。关闭这页可取消。','重走旅程',()=>{
   data={...empty(),notes:data.notes,album:data.album};popup.close();enter()
  })
  panel.querySelectorAll('[data-memo]').forEach(b=>b.onclick=()=>{
   const [,,,img,title,text]=keepsakes[Number(b.dataset.memo)]
   card(title,img,text,'返回手记',journal)
  })
 }
 function actors(put,{mask,haku,lin}){
  const {area}=state()
  if(area==='hall'&&active){
   if(data.id==='token')put(mask,-1.71,0,5.31,.83,false,0,false)
   if(['banquet','release'].includes(data.id)){
    put(mask,0,0,.72,Math.atan2(feet.x,feet.z-.72),false,0,false)
    mask.root.scale.set(2.45,1.32,1.88)
   }
   if(data.id==='depart')put(mask,-1.21,0,-4.87,.23,false,0,false)
  }
  if(area==='town'&&active&&['stall','warn','pigs','flood','cheer','bye'].includes(data.id))mask.root.visible=false
  state().world.storyProps?.notes(data.notes,active&&current().auto)
 }
 function tour(){dispose();active=false;api.resetTour()}
 function extra(){
  if(active||state().area==='ride'||state().mode==='flight')return
  const i=found()
  if(i>=0)return ['拾遗 · '+keepsakes[i][4],()=>discover(i)]
 }
 function beforeDraw(dt){
  if(!active)return
  if(data.id==='train')watch.tick(data.id,dt)
  challenge?.beforeDraw?.()
 }
 return {book,setVisible(v){book.setVisible(v);challenge?.setVisible?.(v)},beforeDraw,focus,atTarget,describe,actors,tick,tour,extra,journal,begin:()=>enter(true),get id(){return data.id},get uniform(){return clothes()},get hasRibbon(){return data.bag.includes('紫色发绳')},get timer(){return challenge?.timer||0},get active(){return active}}
}
