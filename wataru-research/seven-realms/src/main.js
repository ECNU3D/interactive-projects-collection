import {indexObstacles,pushOut,wallHit} from './spatial.js'
import {roomHUD} from './indoor-map.js'
import {createDepths} from './depths.js'
import {createHouse} from './house.js'
let room=null,backup=null,nearObstacles=()=>[],cutaway=[],camFit=1,fire=null,bands=null,boulders=null,weather=null,trial=null,env=null,spirits=null,lair=null,rocks=[]
const floorAt=(x,z,y)=>room?(room.ground?.(x,z)??0):Math.max(world?.ground(x,z)??0,fire?fire.floor(x,z,y):-1e9)
import {sunShadows} from './sunshadows.js'
let shade
import {sites as towns} from './sites.js'
import {beginRecords,expedition} from './expedition.js'
import {outdoors} from './outdoors.js'
let field,sky,camLift=0,camRun=0,camLook=null
import * as T from 'three'
import {buildWorld} from './world.js'
import {createPuzzle} from './puzzles.js'
import {loadActor,preload} from './actors.js'
import {chapters,nums} from './chapters.js'
import {fx} from './effects.js'
import {createSound} from './audio.js'
import {postfx} from './postfx.js'
import {createFire} from './fire.js'
import {scorch} from './scorch.js'
import {createBands} from './bands.js'
import {createBoulders} from './boulders.js'
import {createWeather} from './weather.js'
import {createTrial,trialGate,MURALS} from './trials.js'
import {createInteract} from './interact.js'
import {createSpirits,spiritCount,SPIRITS_PER_LEVEL} from './spirits.js'
import {chiefLair,CHIEF_NAMES,chiefOpened} from './chief.js'
import {cookMenu,buffText} from './cooking.js'
import {file,TOY,touch,phone,loading} from './files.js'
import {watch,turn as turnScreen,container,cloudSave} from './toy.js'
import {showRanks,autoSubmit,available,journeyScore} from './ranks.js'
import {tip} from './touch-text.js'

const $=s=>document.getElementById(s), V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),PI=Math.PI,clamp=(n,l=0,h=1)=>Math.max(l,Math.min(h,n))
const mix=(a,b,k)=>a+(b-a)*k,turn=(a,b,k)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*k
const dist=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z),angle=(p,q)=>Math.atan2(q.x-p.x,q.z-p.z)
const move=(p,a,d)=>{p.x+=Math.sin(a)*d;p.z+=Math.cos(a)*d;return p}
const memories=__STORY__
const key='seven.realms.s01'
const saved=()=>{try{const q=JSON.parse(localStorage.getItem(key));if(q&&q.level>=1&&q.level<=7)return q}catch{}return null}
let writing=true
const initial=()=>({level:1,unlocked:1,won:0,jewels:{},solved:false,defeated:[],checkpoint:false,story:false,explorer:false})
let data=saved()||initial()
// 云端和本机都有存档时：先看是不是玩家主动重新启程，再看探索进度，最后看时间
const better=(a,b)=>!b||((a.run||0)!==(b.run||0)?(a.run||0)>(b.run||0):journeyScore(a)!==journeyScore(b)?journeyScore(a)>journeyScore(b):(a.at||0)>(b.at||0))
const cloud=TOY?cloudSave({better,local:saved}):null
// 投影和画面增强按设备各自保存，不随云存档同步
const upload=now=>{if(!cloud)return;const {shadows,post,...rest}=saved()||{};if(rest.level)cloud.push(rest,now)}
const save=()=>{
 if(data.atlas?.[data.level])data.atlas[data.level].main={solved:data.solved,defeated:[...data.defeated],story:data.story}
 if(TOY)data.at=Date.now()
 try{localStorage.setItem(key,JSON.stringify(data))}catch{writing=false}
 upload()}
const canvas=$('scene'),sound=createSound()
let renderer
try{renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})}
catch{$('loadingText').textContent='无法开启 3D 画面。请使用开启硬件加速的 Chrome 或 Edge。';throw Error('WebGL unavailable')}
renderer.outputColorSpace=T.SRGBColorSpace
const post=postfx(renderer,phone)
const camera=new T.PerspectiveCamera(58,1,.088,2500),clock=new T.Clock()
const skills=['','震退敌机，打断蓄力','火焰回旋，回复生命','近身断空，强力破甲','月影封招，迟滞敌人','冰牙突进，贯穿护甲','落雷破防，短暂眩晕','虹光护体，暂免伤害']
let ratio=Math.min(devicePixelRatio,1.5),frames=0,tally=0
function resize(){
 camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setPixelRatio(Math.min(ratio,1900/innerWidth));renderer.setSize(innerWidth,innerHeight,false)
 post.setSize(innerWidth,innerHeight,renderer.getPixelRatio())
}
addEventListener('resize',resize);resize()
const downloads={}
globalThis.realmPayload=(id,body)=>{
 const p=downloads[id];if(!p)return
 let raw=atob(body),buf=new Uint8Array(raw.length)
 for(let i=0;i<raw.length;i++)buf[i]=raw.charCodeAt(i)
 const stream=new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))
 new Response(stream).arrayBuffer().then(p.ok,p.no).finally(()=>{delete downloads[id]})
}
globalThis.realmBytes=id=>{
 if(downloads[id])return downloads[id].promise
 let job={}
 job.promise=new Promise((ok,no)=>{
    job.ok=ok;job.no=no
    let tag=document.createElement('script');tag.src='assets/'+id+'.js';tag.onerror=()=>{no(Error('未找到模型 '+id));delete downloads[id]};tag.onload=()=>tag.remove();document.head.append(tag)
 })
 downloads[id]=job;return job.promise
}
let scene,world,puzzle,actors=[],effects,level=1,c=chapters[0],view='loading',state='title',ticks=0,hero,npc,mech,baseMech,boss,foes=[],orbs=[],shots=[],traps=[],chests=[],current,focus,labels=[],worldTime=0
let yaw=0,tilt=.34,zoom=1,lastDrag=-10,shake=0,slow=0,immune=0,ending=false,protect=0,formCd=0
let punch=0,slowmo=0,flurry=0,lock=null,buffer=null,lockMark=null,endure=()=>(1+.15*Object.keys(data.trials||{}).length)*(player.swift>0?1.5:1),fireCount=()=>Object.keys(data.fire||{}).filter(k=>/^\d-(\d|p)$/.test(k)).length
let toastT=0,bannerT=0,flashT=0,hitStop=0,hot=new Set(),pressed=new Set(),stick={x:0,y:0},nextTalk,pending,wonTime=0,serial=0
const poseOpt={carry:false},bladeA=new T.Vector3(),bladeB=new T.Vector3()
let bladeFx=null
const player={body:null,pos:V(),hp:100,cap:100,st:100,en:40,face:PI,motion:'idle',duration:0,remaining:0,combo:0,chain:0,guard:0,walk:0}
const P=()=>player.pos
const playing=()=>view==='game',isMech=()=>state==='arena'||state==='heart'
const fmt=n=>'第'+nums[n-1]+'界层'
const jewels=()=>Object.keys(data.jewels).length
function say(text,sec=3.4){if(!playing())return;$('toast').textContent=tip(text);$('toast').hidden=false;toastT=sec}
function announce(text,sub='',sec=2.25){$('announce').innerHTML=text+'<small>'+tip(sub)+'</small>';$('announce').hidden=false;bannerT=sec}
function flare(color='#fff1ae',amount=.55){flashT=amount;$('flash').style.background=color;$('flash').style.opacity=amount}
function resetKeys(){hot.clear();pressed.clear();stick.x=stick.y=0;$('pad').firstElementChild.style.transform=''}
const reduce=(n,d)=>Math.max(0,n-d)
function setView(k){
 frame.rest=null;view=k;resetKeys();$('hud').hidden=!playing();$('veil').hidden=k!=='panel';$('talk').hidden=k!=='talk'
 $('quick').hidden=!['title','game'].includes(k);$('journal').hidden=k!=='game'||isMech();$('pause').hidden=$('map').hidden=k!=='game'
 $('title').hidden=k!=='title';$('loading').hidden=k!=='loading'
}
function modal(body,buttons,back,wide=false){
 setView('panel');pending=back
 const panel=$('panel');panel.className=wide?'wide':''
 panel.innerHTML=tip(body)+'<div class="actions"></div>'
 for(let [label,f,gold]of buttons){const b=document.createElement('button');b.textContent=label;b.className=gold?'gold':'';b.onclick=()=>{sound.sfx('switch');f()};panel.lastChild.append(b)}
 panel.scrollTop=0
}
const resume=()=>{setView('game');refresh()}
function talk(name,id,line,action='继续',after=resume){
 setView('talk');$('who').textContent=name;$('line').textContent=tip(line);$('advance').textContent=action+'  ▸'
 $('charpic').style.backgroundImage='url('+file(id+'.png')+')';nextTalk=after
}
function guide(back){
 if(touch)return modal('<small>旅人手册</small><h2>操作指南</h2><div class="how">'+[
 ['左侧摇杆','移动 · 推到底奔跑'],['拖动空白处','转动视角'],['剑','斩击 · 长按连招'],['防','格挡 · 及时按下可弹反'],['闪','翻滚 · 短暂无敌'],['跃','跳跃 · 空中再点开合风翼'],['技','消耗满格金条发动绝技'],['锁','锁定最近的敌人'],['变','首领战中切换形态'],['提示按钮','调查、交谈、拾取'],['饭团','恢复生命'],['右上角按钮','背包与委托、地图与传送、声音、暂停']].map(([k,v])=>'<div><b>'+k+'</b>'+v+'</div>').join('')+'</div><p>走上陡坡会自动攀爬。白色气流里跳起就能乘风。在营火或火把旁挥剑能让剑身着火。敌人攻击落下前翻滚会触发极限闪避。滑翔时点剑形按钮使出下劈。解开中央机关，击破两名守卫，再穿过北方虹桥挑战首领。</p>',[['知道了',back,true]],back)
 modal('<small>旅人手册</small><h2>操作指南</h2><div class="how">'+[
 ['W A S D','移动 · Shift 奔跑'],['方向键 / 拖动','转动视角 · 滚轮缩放'],['E','调查、交谈、拾取'],['J / 左键','斩击 · 长按连招'],['空格','翻滚 · 短暂无敌'],['K / 右键','格挡 · 及时按下可弹反'],['Tab / 中键','锁定最近的敌人'],['Q','消耗满格金条发动绝技'],['F','切换龙神丸形态'],['R','跳跃 · 空中再按开合风翼'],['L / T','委托背包 · 吃饭团'],['H','解谜提示'],['M','地图、街区、洞口与传送'],['Esc','暂停与存档']].map(([k,v])=>'<div><b>'+k+'</b>'+v+'</div>').join('')+'</div><p>走上陡坡会自动攀爬。白色气流里跳起就能乘风。在营火或火把旁挥剑能让剑身着火，燃剑可以点燃草地、火盆和荆棘，燃烧的草地会形成热气流。敌人攻击落下前翻滚会触发极限闪避。击碎红色风罐能震退敌人，形成上升气流。滑翔时按 J 使出下劈，方向键或拖动调整视角。靠近房门、洞口按 E 进入。屋内按 M 查看平面图，书信中有秘境线索。地牢里的裂墙可以出剑击破。解开中央机关，击破两名守卫，穿过北方虹桥。触屏可用左侧摇杆，右侧空白处拖动视角。</p>',[['知道了',back,true]],back,true)
}
function pause(){
 if(!playing()||ending)return
 save()
 modal('<small>'+fmt(level)+'　/　'+c.land+'</small><h2>旅途小憩</h2><p>'+goal()+'</p><p>虹晶 '+jewels()+' / 21　·　'+(writing?'进度已保存':'浏览器未开放存档')+'</p><p>读档从村镇、所在房间入口或首领战前恢复。未完成的机关会重置。</p>',[
 ['继续冒险',resume,true],['操作指南',()=>guide(()=>{resume();pause()})],...(room?[['回到门外',()=>closeRoom()]]:[['界层地图',showMap]]),['动态投影 · '+(data.shadows?'开':'关'),()=>{shade.toggle(data.shadows=!data.shadows);resume();pause()}],['画面增强 · '+(post.enabled?'开':'关'),()=>{data.post=!post.enabled;post.toggle(data.post);resume();pause()}],['旅途难度 · '+(data.explorer?'轻松':'标准'),()=>{data.explorer=!data.explorer;resume();pause()}],...(isMech()?[['回到村镇',backToField]]:[]),['重试当前区域',()=>load(level)],...(TOY?[['全站排行榜',()=>ranks(data,()=>{resume();pause()})]]:[]),...(container.turns?[[container.wide===false?'切换横屏':'切换竖屏',()=>{turnScreen(container.wide===false,true);resume();pause()}]]:[]),['返回标题',title]],resume)
}
function stories(no,from=level){
 const eps=field.episodes,ep=eps[no-1]
 const part=[8,15,25,32,38,44,51].findIndex(a=>a>=no)+1
 const post=towns[part].find(q=>q.ep===no)
 const nav=[1,9,16,26,33,39,45].map((n,i)=>'<button data-book="'+n+'" class="'+(part===i+1?'gold':'')+'">'+nums[i]+'</button>').join('')
 const btns=[['上一话',()=>stories(no===1?51:no-1,from)],['返回画卷',()=>album(from)],['下一话',()=>stories(no===51?1:no+1,from),true]]
 if(post&&part===level&&!ending&&!isMech())btns.push(['追踪 · '+post.name,()=>{field.track({town:post.i});resume()}])
 modal('<small>创界山纪行　/　第 '+no+' 话　·　共 51 话</small><h2>'+ep.name+'</h2><div class="storybook"><img src="'+file('story'+no+'.jpg')+'" alt=""><div><small>'+fmt(part)+'</small><h3>'+ep.location+'</h3><p>'+ep.summary+'</p></div></div><div class="booknav">'+nav+'</div>',btns,()=>album(from),true)
 for(let b of $('panel').querySelectorAll('[data-book]'))b.onclick=()=>stories(+b.dataset.book,from)
}
function album(num=level){
 const entries=memories.slice(num*3-3,num*3)
 modal('<small>创界山 · 回忆画卷　 '+jewels()+'/21</small><h2>'+fmt(num)+'　'+chapters[num-1].land+'</h2><div class="album">'+entries.map((ep,i)=>data.jewels[num+'-'+i]?'<article><img src="'+file('story'+ep.number+'.jpg')+'"><small>第 '+ep.number+' 话</small><h3>'+ep.name+'</h3><p>'+ep.summary+'</p></article>':'<article><div class="unseen">✦</div><h3>未找到的回忆</h3><p>寻找小地图上的蓝色虹晶，靠近后按 E 拾取。</p></article>').join('')+'</div>',[['上一层',()=>album(num===1?7:num-1)],['返回地图',showMap,true],['下一层',()=>album(num===7?1:num+1)],['51 话纪行 · 含剧透',()=>stories([1,9,16,26,33,39,45][num-1],num)]],showMap,true)
}
// 旅途记事：七层的主线进度、每层的开场和结局，以及试炼之间壁画的内容
function journey(){
 const rows=chapters.map((s,i)=>{
  const n=i+1,seen=n<=data.unlocked,won=n<=data.won,m=data.murals?.[n]||0,mu=MURALS[i],tr=data.trials?.[n]
  if(!seen)return '<article class="journey dim"><small>'+fmt(n)+'</small><h3>尚未抵达</h3></article>'
  return '<article class="journey"><small>'+fmt(n)+'　'+s.land+'　·　'+(won?'虹光已复苏':'旅途中')+(tr?'　·　试炼完成':'')+'　·　山灵 '+(data.spirits?.[n]?.length||0)+' / '+SPIRITS_PER_LEVEL+'</small><h3>'+s.title+'</h3><p>'+s.intro+'</p>'+(won?'<p class="out">'+s.out+'</p>':'')+
   (m?'<p class="mural"><b>壁画 · '+mu[0]+'</b>'+mu[1]+(m>1?'<br>'+mu[2]:'<br><i>后半段刻在试炼之间深处的祭坛上。</i>')+'</p>':'<p class="mural dim">这一层的试炼之间里还有一幅壁画。</p>')+'</article>'
 }).join('')
 modal('<small>创界山　/　七层的故事</small><h2>旅途记事</h2><div class="journeys">'+rows+'</div>',[['返回地图',showMap,true]],showMap,true)
}
function showMap(){
 modal('<small>创界山　/　'+jewels()+' 枚虹晶</small><h2>七境行旅图</h2><div class="landlist">'+chapters.map((s,i)=>'<button data-layer="'+(i+1)+'" class="'+(level===i+1?'here':'')+'" '+(i>=data.unlocked?'disabled':'')+'><img src="'+file('land'+(i+1)+'.jpg')+'"><small>'+fmt(i+1)+'　'+(i<data.won?'已点亮':i>=data.unlocked?'未抵达':'旅途中')+'</small>'+s.land+'</button>').join('')+'<button disabled><img src="'+file('land0.jpg')+'"><small>神部界</small>创界山</button></div><p>选择已抵达的界层，可从上次到访的村镇继续探索。已击败的守卫、已解开的机关和委托进度都会保留，首领可在虹桥再战。</p>',[[ending?'返回标题':'继续冒险',ending?title:resume,true],['回忆画卷 · '+jewels()+'/21',()=>album()],['旅途记事',()=>journey()]],ending?title:resume,true)
 for(let b of document.querySelectorAll('[data-layer]'))b.onclick=()=>+b.dataset.layer===level&&!ending?resume():prepare(+b.dataset.layer)
}
function titleUI(){
 const s=saved();$('start').textContent=s?'继续 · '+fmt(s.level):'启程';$('newGame').hidden=!s;$('ranks').hidden=!TOY;setView('title');sound.music('01')
}
// 标题画面出来以后再读云存档；读到更新的进度就换上
let cloudReady=null
async function restore(){
 const got=await cloud.pull(),here=saved()
 if(got&&got.level>=1&&got.level<=7&&better(got,here)){
  if(here)for(const k of ['shadows','post'])if(k in here)got[k]=here[k]
  try{localStorage.setItem(key,JSON.stringify(got))}catch{}
  if(state==='title')data=got
  if(view==='title')titleUI()
 }else if(here)upload()
}
const ranks=(d,back)=>showRanks({modal,data:d,back})
function newGame(again){data=initial();if(TOY&&again)data.run=Date.now();prepare(1)}
$('start').onclick=async()=>{
 if(cloudReady){setView('loading');$('loadingText').textContent='正在读取云存档…';await Promise.race([cloudReady,new Promise(ok=>setTimeout(ok,4000))])}
 const q=saved();if(q){data=q;load(q.level)}else newGame()}
$('ranks').onclick=()=>ranks(saved(),titleUI)
$('newGame').onclick=()=>modal('<h2>重新启程</h2><p>将从第一界层出发，覆盖本机当前存档。</p>',[['保留存档',titleUI,true],['重新启程',()=>newGame(true)]],titleUI)
$('guide').onclick=()=>guide(titleUI)
$('pause').onclick=pause;$('hint').onclick=hint;$('map').onclick=$('radar').onclick=()=>room?room.hud.open():isMech()?showMap():field.atlas.map()
$('journal').onclick=()=>room?room.hud.open():field?.atlas.journal()
$('meal').onclick=()=>keyOn('t')
$('sound').onclick=sound.toggle;$('talk').onclick=()=>{if(view==='talk')nextTalk?.()}
$('prompt').onclick=()=>interact()
function prepare(l){
 const previous=data.atlas?.[l]?.main
 Object.assign(data,{level:l,unlocked:Math.max(data.unlocked,l),story:false,defeated:[],checkpoint:false,solved:false},previous||{})
 save();load(l)
}
function backToField(){
 data.checkpoint=false;save();load(level)
}
function crash(err){
 console.error(err);setView('loading');$('loadingText').textContent=(TOY?'加载失败，请检查网络后重试。':'加载失败，请确认已完整解压游戏目录。')+err.message
 const b=document.createElement('button');b.textContent='重新加载';b.onclick=()=>location.reload();$('loading').append(b)
}
function clearScene(){
 if(room)closeRoom(false)
 cutaway=[];camFit=1;nearObstacles=()=>[]
 fire?.dispose();fire=null;lock=null;buffer=null;lockMark=null
 bands?.dispose();boulders?.dispose();weather?.dispose();trial?.dispose();spirits?.dispose();lair?.dispose();env?.dispose();bands=boulders=weather=trial=env=spirits=lair=null
 for(const r of rocks)r.mesh.removeFromParent();rocks=[]
 if(scene){
  shade?.dispose();shade=null;field?.dispose();sky?.dispose();field=sky=null;camLift=0
  for(let a of actors)a.dispose()
  for(let q of traps)q.decal.dispose()
  effects?.dispose();puzzle?.dispose();world?.dispose()
  scene.traverse(o=>{o.geometry?.dispose();if(o.material)for(let m of [].concat(o.material)){m.map?.dispose();m.dispose()}})
  scene.clear()
 }
 scene=new T.Scene();actors=[];foes=[];boss=null;chests=[];orbs=[];shots=[];traps=[];labels=[];current=null;focus=null
 $('labels').replaceChildren();for(let id of ['toast','announce','prompt','boss'])$(id).hidden=true
 effects=fx(scene,(x,z)=>world?.ground(x,z)||0);bladeFx=null;world=null;puzzle=null;worldTime=toastT=bannerT=flashT=shake=hitStop=0;$('flash').style.opacity=0
}
async function actor(id,h,x,z,a=0){
 const u=await loadActor(id,h);actors.push(u);scene.add(u.root);u.id=id;u.root.position.set(x,world.ground(x,z),z);u.root.rotation.y=a;effects.shadow(u.root,h*.43);return u
}
async function title(){
 try{
 setView('loading');$('loadingText').textContent='唤醒龙神丸…';state='title';clearScene();world=buildWorld(scene,1);world.bridge(false)
 ;[hero,mech]=await Promise.all([actor('C00',3.25,1.03,17.8,-.45),actor('M00',5.44,4.2,12.8,-.03)])
 titleUI();cameraStep(1)
 }catch(e){crash(e)}
}
function label(html,style=''){
 let div=document.createElement('div');div.className='label '+style;div.innerHTML=html;$('labels').append(div);return div
}
// 受击发白。野外头目近身时占满画面，发白太强会被泛光和光柱放大成整屏闪白，所以调用时单独减弱
function flashable(body,tint=0){
 const mats=[],base=new T.Color(tint)
 body.root.traverse(o=>{if(o.isMesh&&o.material&&!Array.isArray(o.material)&&o.material.emissive){
   const src=o.material,m=src.clone();m.onBeforeCompile=src.onBeforeCompile;m.customProgramCacheKey=src.customProgramCacheKey;o.material=m;mats.push(m)}})
 const set=v=>{for(const m of mats)m.emissive.setRGB(base.r*.22+v,base.g*.22+v*.96,base.b*.22+v*.88)}
 set(0);return set
}
function entity(body,cap,index,big,kind='grunt',tint=0){
 let m=big?null:label('<i></i>','enemy')
 return {body,index,big,pos:body.root.position,home:body.root.position.clone(),angle:0,hp:cap,cap,timer:.85+index*.45,walk:0,dead:0,cd:0,m,skill:0,stun:0,action:null,enraged:false,flash:0,glow:flashable(body,tint),kb:0,kbA:0,kind,alert:false,sus:0,sleep:false,shout:0}
}
async function load(l){
 try{
 setView('loading');$('loadingText').textContent=fmt(l)+'　·　'+chapters[l-1].land;const req=++serial
 loading.all=loading.done=0;if(TOY)loading.show=()=>{if(view==='loading')$('loadingText').textContent=fmt(l)+'　·　'+chapters[l-1].land+'　'+loading.done+' / '+loading.all}
 level=l;c=chapters[l-1];state='field';clearScene();sound.music(c.bgm)
 beginRecords(data,l);globalThis.__realmWideGrass=(data.post??true)&&!phone;world=buildWorld(scene,level,towns[l]);world.bridge(false)
 ;[hero,npc,baseMech,mech,boss]=await Promise.all([
 actor('C00',2,0,18,PI),actor(c.npc,level===1?1.48:2,-4,12,.5),actor('M00',3.9,0,-637,PI),
 actor(c.hero,4,0,-637,PI),actor(c.enemy,5.2,0,-652,0)])
 if(req!==serial)return
 for(let a of [baseMech,mech,boss])a.root.visible=false
 boss=entity(boss,366+l*47,0,true)
 Object.assign(player,{spd:0,head:PI,lean:0,bank:0,land:0,flame:0,cap:110+jewels()*4+fireCount()*3+spiritCount(data)+chiefOpened(data)*5,st:100,en:45,motion:'idle',remaining:0,chain:0,combo:0,face:PI,guard:0,jump:0,vy:0})
 player.hp=player.cap;puppet(hero);immune=slow=formCd=wonTime=protect=0;ending=false
 yaw=0;tilt=.24;zoom=1;lastDrag=-10;camLook=null
 async function spawn(pos,i,side=false,kind='grunt'){
    const h=kind==='chief'?5.6:kind==='thrower'?2.3:kind==='shield'?2.85:side?2.64:2.48
    // 投石手用本层魔兵加石袋；盾牌兵从第二层起用上一层出现过的魔兵
    const a=await actor(kind==='shield'&&level>1?chapters[level-2].foe:c.foe,h,pos.x,pos.z)
    const cap=kind==='chief'?620+level*90:kind==='thrower'?44+level*5:kind==='shield'?76+level*9:side?68+level*8:55+level*5
    const f=entity(a,cap,i,false,kind,kind==='thrower'?0x6dff8a:kind==='shield'?0x6aa8ff:kind==='chief'?0xff7a3a:0)
    if(kind==='chief'){
      // 巨魔兵：头上一圈金冠和两只角，平时在巢穴里睡觉
      const gold=new T.MeshStandardMaterial({color:0xffc84a,metalness:.5,roughness:.4,flatShading:true}),horn=new T.MeshStandardMaterial({color:0xf0e6d0,flatShading:true})
      const crown=new T.Mesh(new T.CylinderGeometry(.75,.85,.35,8,1,true),gold);crown.position.y=h*.97;a.root.add(crown)
      for(const sx of [-1,1]){const hn=new T.Mesh(new T.ConeGeometry(.2,1,6),horn);hn.position.set(sx*.7,h*.98+.3,0);hn.rotation.z=-sx*.5;a.root.add(hn)}
      f.sleep=true;f.title=CHIEF_NAMES[level];f.timer=1.6
    }
    if(kind==='thrower'){
      const sack=new T.Mesh(new T.SphereGeometry(.42,8,6),new T.MeshStandardMaterial({color:0x7a5a3a,flatShading:true}))
      sack.scale.set(1,1.15,.8);sack.position.set(0,1.35,-.5);a.root.add(sack)
      const rock=new T.Mesh(new T.DodecahedronGeometry(.22),new T.MeshStandardMaterial({color:0x8a7a68,flatShading:true}));rock.position.set(.55,1.25,.25);a.root.add(rock);f.rock=rock
    }
    if(kind==='shield'){
      const sh=new T.Mesh(new T.CylinderGeometry(.66,.66,.13,10),new T.MeshStandardMaterial({color:0xa8b4c8,metalness:.6,roughness:.4,flatShading:true}))
      sh.rotation.x=PI/2;sh.position.set(.15,1.15,.62);a.root.add(sh);f.shieldMesh=sh;f.shield=3
      const boss=new T.Mesh(new T.ConeGeometry(.18,.25,6),new T.MeshStandardMaterial({color:0xffcf52,flatShading:true}));boss.rotation.x=PI/2;boss.position.y=.12;sh.add(boss)
    }
    f.timer=1.1;f.side=side;foes.push(f)
    if(f.m)f.m.hidden=true
    return f
 }
 for(let i=0;i<2;i++)if(!data.defeated.includes(i)){
   const s=towns[level][i?4:0]
   const f=await spawn(V(s.x+2,0,s.z+9),i)
   f.town=s.name
 }
 puzzle=createPuzzle(scene,level,{player:P,solve:solvePuzzle,say,sfx:sound.sfx})
 if(data.solved){puzzle.dispose();puzzle=null}
 const sites=[
   [],[[-15,9],[16,5],[-8,-15]],[[13,12],[-16,-4],[9,-14]],[[18,-2],[-12,13],[5,-16]],[[-16,4],[17,5],[-9,-14]],
   [[-8,16],[17,-3],[-13,-11]],[[16,6],[-15,8],[9,-15]],[[12,-12],[-12,-12],[12,12]]]
 for(let [i,p]of sites[level].entries())if(!data.jewels[level+'-'+i])crystal(i,...p)
 labels.push({el:label('<span>'+c.friend+'</span>'),at:npc.root.position,h:2.5,near:20})
 const api={enter:openRoom,actor,hit,say,sound,modal,resume,talk,save,announce,player,P,spawn,project,label,fx:effects,showMap,album,
    foes:()=>foes,crystals:()=>chests,puzzle:()=>puzzle,yaw:()=>yaw,mainTarget,
    time:()=>data.hour,canTravel:()=>!isMech()&&!ending,fade:flare,land,
    launch(v,a){
       land(v);yaw=a;tilt=.05;lastDrag=ticks;bannerT=0;$('announce').hidden=true
       Object.assign(player,{glide:true,st:100,jump:16,vy:-2.05,face:yaw+PI,motion:'glide'})
       player.body.root.rotation.y=player.face;cameraStep(1)
    },
    rest(h){data.hour=h;player.hp=player.cap;player.st=100;sky.update(0,worldTime)}
 }
 data.hour??=8.4
 field=await expedition(scene,level,world,data,api)
 nearObstacles=indexObstacles(world.obstacles)
 fire=createFire(scene,{world,field,level,data,P,player,sound,say,announce,save,effects,foes:()=>foes,hit,harm,talk:(title,line)=>talk(c.friend,c.npc,title+'。'+line,'明白了')})
 api.fire=fire
 bands=await createBands(scene,{world,field,level,data,spawn,fire,avoid:fire.sites.map(s=>s.pos),reward(b){
    const bag=field.bag;bag.meal+=1;bag.fruit=(bag.fruit||0)+2;bag.herb=(bag.herb||0)+1;bag.pepper=(bag.pepper||0)+1;bag.shroom=(bag.shroom||0)+1;save()
    sound.sfx('treasure');announce('敌营已清空','饭团 +1　·　野果 +2　·　药草 +1　·　火椒 +1　·　力菇 +1',2.6)}})
 if(req!==serial)return
 boulders=createBoulders(scene,{world,level,data,P,player,sound,say,announce,save,effects,near:p=>nearObstacles(p),foes:()=>foes,hit,harm,bag:()=>field.bag,
    camps:bands.bands.map(b=>b.pos),avoid:[...fire.sites.map(s=>s.pos),...bands.bands.map(b=>b.pos)],talk:(title,line)=>talk(c.friend,c.npc,title+'。'+line,'明白了')})
 trial=trialGate(scene,{world,level,data,field,say,avoid:[...fire.sites.map(s=>s.pos),...bands.bands.map(b=>b.pos),...boulders.plates.map(p=>p.pos)]})
 lair=chiefLair(scene,{world,level,data,avoid:[...fire.sites.map(s=>s.pos),...bands.bands.map(b=>b.pos),...boulders.plates.map(p=>p.pos),trial.pos],chief:()=>foes.find(f=>f.kind==='chief'),announce,sound,effects,save,bag:field.bag,player})
 api.lair=lair
 nearObstacles=indexObstacles(world.obstacles)
 env=createInteract(scene,{world,level,data,P,player,sound,say,effects,fire,save,night:()=>data.hour<5.6||data.hour>19.4,foes:()=>foes,hit,isMech,shake:v=>{shake=Math.max(shake,v)},near:p=>nearObstacles(p),camps:bands.bands.map(b=>b.pos),bag:()=>field.bag,boulders:()=>boulders.list})
 spirits=createSpirits(scene,{world,level,env,P,player,sound,say,announce,effects,data,save,near:p=>nearObstacles(p),avoid:[...fire.sites.map(s=>s.pos),...bands.bands.map(b=>b.pos),...boulders.plates.map(p=>p.pos),trial.pos]})
 weather=createWeather(scene,{world,level,data,P,player,sound,say,effects,fire,flare,foes:()=>foes,hit,harm,isMech,indoors:()=>!!room})
 api.weather=weather;api.boulders=boulders
 if(!lair.state){const ch=await spawn(lair.pos.clone(),9,false,'chief');if(req!==serial)return;ch.home.copy(lair.pos);ch.angle=Math.random()*PI*2}
 sky=outdoors(scene,world,field,api)
 data.shadows??=matchMedia('(pointer:fine)').matches
 post.toggle(data.post??true)
 shade=sunShadows(scene,renderer,data.shadows)
 land(field.spawn);field.update(0,0);world.update(0,0,P());sky.update(0,0)
 shade.update(P(),data.hour);gate();save();effects.update(0,project)
 if(data.checkpoint){arena();return}
 const prev=field.entrances.find(p=>p.id===field.rec.inside)
 if(prev){resume();openRoom(prev);return}
 cameraStep(1);refresh()
 const start=()=>{data.story=true;save();resume();announce(fmt(l)+' · '+c.land,c.title);say('M 查街区和洞口　·　E 进屋　·　右侧风旗处按 R 起飞',4)}
 if(!data.story)flyover(()=>talk(c.friend,c.npc,c.intro,'出发',start))
 else{resume();announce(fmt(l)+' · '+c.land,c.title)}
 }catch(e){crash(e)}
}
function puppet(a){
 if(player.body)player.body.root.visible=false
 player.body=a;player.pos=a.root.position;a.root.visible=true
 $('face').src=file((a.id==='M58'?'M08':a.id)+'.png');$('name').textContent=a===mech?(level===6?'雷神白虎':c.form):a===baseMech?'龙神丸':'战部渡'
}
function crystal(i,x,z){
 const obj=new T.Group(),jewel=new T.Mesh(new T.OctahedronGeometry(.39),new T.MeshStandardMaterial({color:0x5affff,emissive:0x046bc4,flatShading:true}))
 jewel.scale.y=1.6;obj.add(jewel)
 const ring=new T.Mesh(new T.TorusGeometry(.62,.026,6,36),new T.MeshBasicMaterial({color:0xffea99}));ring.rotation.x=.85;obj.add(ring)
 obj.position.set(x,1.1,z);scene.add(obj)
 chests.push({obj,i,pos:obj.position})
}
function solvePuzzle(){
 if(data.solved)return;data.solved=true;sound.sfx('win');gate();save();announce('机关已解开',data.defeated.length<2?'击破剩余守卫':'前往北方的虹桥')
}
function gate(){
 if(data.solved&&data.defeated.length>=2){
    state='bridge';world.bridge(true)
    if(!labels.some(q=>q.gate))labels.push({el:label('<span>虹桥 · 召唤龙神丸</span>'),at:V(0,0,-618),h:3.4,near:54,gate:true})
 }
}
function clearNotices(){
 current=null;toastT=bannerT=0
 for(const id of ['toast','announce','prompt'])$(id).hidden=true
}
function openRoom(entry){
 if(room||isMech()||field.trial?.active||ending)return
 resetKeys();clearNotices();clearAttack();fire?.extinguish();fire?.pause();env?.dropCarry();lock=null
 field.hide();sky.hide()
 for(let f of foes)if(f.m)f.m.hidden=true
 for(let q of labels)q.el.hidden=true
 backup={scene,effects,entry,yaw,tilt,zoom}
 scene=new T.Scene()
 scene.background=new T.Color(0x141625)
 const hem=new T.HemisphereLight(0xffefd5,0xb2a5c7,1.54)
 const sun=new T.DirectionalLight(0xffe9c9,1.66)
 sun.position.set(4,11,5);scene.add(hem,sun)
 effects=fx(scene,floorAt)
 const {bag,rec}=field
 const api={P,player,say,sound,save,modal,resume,talk,announce,project,label,bag,field,
   exit:()=>closeRoom(),damage:(a,pos)=>harm(a,pos),onTrial:()=>trial?.done(),inRoom:()=>!!room&&playing(),clock:()=>data.hour,yaw:()=>yaw,fx:effects}
 const maker=entry.kind==='trial'?createTrial:entry.kind==='cave'||entry.kind==='dungeon'?createDepths:createHouse
 room=maker(scene,level,entry,rec,api)
 room.entry=entry;room.hud=roomHUD(room,api)
 scene.add(hero.root);effects.shadow(hero.root,.86)
 rec.inside=entry.id
 if(!rec.entered.includes(entry.id))rec.entered.push(entry.id)
 if(rec.track?.door===entry.id||rec.track?.pin&&dist(entry,{x:rec.track.pin[0],z:rec.track.pin[1]})<4)rec.track=null
 zoom=1;land(room.start);tilt=room.tilt??.52;yaw=room.yaw||0
 player.face=hero.root.rotation.y=yaw+PI;hero.update(0,'idle',0,worldTime)
 room.update?.(0,worldTime);cameraStep(1);effects.update(0,project)
 save();resume();sound.sfx('ok');flare('#f7dca7',.34)
 announce(entry.name,entry.town!=null?field.posts[entry.town].place:'地下探索 · M 查看路线',1.65)
}
function closeRoom(restore=true){
 if(!room)return
 const old=room,b=backup
 old.hud.dispose();hero.root.removeFromParent();old.dispose?.();effects.dispose()
 scene.traverse(o=>{o.geometry?.dispose();if(o.material)for(let m of [].concat(o.material)){m.map?.dispose();m.dispose()}})
 scene.clear();scene=b.scene;effects=b.effects;scene.add(hero.root);room=null;backup=null
 if(!restore)return
 resetKeys();clearNotices()
 const e=b.entry
 field.rec.inside=null
 zoom=b.zoom;land(V(e.x,world.ground(e.x,e.z),e.z))
 yaw=(e.a??0)+PI;player.face=hero.root.rotation.y=e.a||0
 hero.update(0,'idle',0,worldTime);field.update(0,worldTime);sky.update(0,worldTime);world.update(0,worldTime,P())
 shade.update(P(),data.hour);cameraStep(1);effects.update(0,project)
 save();resume();sound.sfx('switch');flare('#fff3b5',.34)
}
function land(pos){
 camFit=1;P().copy(pos)
 Object.assign(player,{jump:0,vy:0,glide:false,climb:false,plunge:false,autoWing:false,remaining:0,chain:0,guard:0,face:PI,head:PI,spd:0,motion:'idle',st:100})
 camLook=null;yaw=0;tilt=.24;immune=1;camLift=0;player.body.root.rotation.y=PI;cameraStep(1)
}
function mainTarget(){
 if(state==='bridge')return {pos:V(0,0,-618),text:'虹桥 · 北门'}
 const f=foes.filter(f=>f.town&&!f.big&&f.hp>0).sort((a,b)=>dist(a.pos,P())-dist(b.pos,P()))[0]
 if(f)return {pos:f.pos,text:f.town+' · 守卫'}
 return {pos:V(),text:'中央广场 · 解开机关'}
}
function goal(){
 if(room)return room.goal()
 if(!isMech()&&field?.trial?.active)return '穿越发光圆环 · 转动镜头调整航向'
 if(state==='heart')return '收剑，靠近善心并持续防御'
 if(state==='arena')return c.tip
 if((field?.draft(P())||fire?.draft(P()))&&!player.glide)return '按 R 跳起，乘风上升'
 if(field?.nearbyDevice())return field.nearbyDevice().group.objective()
 if(field?.rec.track)return '追踪 · '+field.taskTarget().text
 if(!data.solved&&puzzle&&Math.hypot(P().x,P().z)<23)return puzzle.objective()
 if(state==='bridge')return '穿过北侧虹桥，召唤龙神丸'
 return mainTarget().text
}
function hint(){
 if(room&&playing())return modal('<small>'+room.entry.name+'</small><h2>'+room.goal()+'</h2><p>'+room.hint()+'</p>',[['继续探索',resume,true],['查看平面图',room.hud.open]],resume)
 if(!playing()||!isMech()&&(fire?.hint()||boulders?.hint()||field?.hint()))return
 talk(c.friend,c.npc,state==='field'&&!data.solved?puzzle.hint():state==='bridge'?'顺着金色路标向北穿过结界。到对岸后按 F 可以切换龙神丸形态。':state==='heart'?'不要再出剑。靠到它身旁，按住 K 或防御键，直到善心全部释放。':isMech()?c.tip:'红点就是守卫。靠近按住 J 连击，看到预警就按空格翻滚！','明白了')
}
function nearest(){
 if(isMech()||player.jump>2.5)return null
 let opts=[]
 const add=(pos,text,fn,r,bias=0)=>{let d=dist(P(),pos);if(d<r)opts.push({text,fn,d:d+bias})}
 if(room){room.near(add);return opts.sort((a,b)=>a.d-b.d)[0]}
 // 举着东西时，E 在石圈空位旁是放下石块，其他地方是扔出去
 if(env?.carrying){const gap=spirits?.placeSpot();return gap?{text:'把石块放进石圈',fn:()=>env.placeAt(gap),d:0}:{text:'扔出去',fn:()=>env.throwIt(),d:0}}
 add(npc.root.position,'与'+c.friend+'交谈',()=>talk(c.friend,c.npc,c.talk,'听取线索',()=>{resume();hint()}),3.2)
 for(const [i,q]of (puzzle?.points||[]).entries())if(q.active!==false)add(q,q.label,()=>puzzle.interact(i),2.75)
 for(const q of chests)if(q.obj.visible)add(q.pos,'拾取虹晶',()=>{
    q.obj.visible=false;data.jewels[level+'-'+q.i]=1;save();player.cap+=4;player.hp=Math.min(player.cap,player.hp+35);player.en=clamp(player.en+24,0,100)
    effects.burst(q.pos,0x59edff,22);sound.sfx('discover');recall(memories[(level-1)*3+q.i],()=>{resume();say('生命上限 +4　·　回忆收进了画卷，按 M 可以重看',3.2)})
 },2.4)
 field?.near(add);fire?.near(add);boulders?.near(add);env?.near(add);lair?.near(add)
 // 营火、篝火、火把和燃烧的树干旁都能做饭，附近有发现你的敌人时不行
 if(!isMech()&&fire?.warmAt(P(),3.4)&&!foes.some(f=>f.hp>0&&!f.dormant&&f.alert&&dist(f.pos,P())<20))add(P(),'在火边做饭',()=>cookMenu('野外',{bag:field.bag,modal,sound,save,resume}),1,2.5)
 return opts.sort((a,b)=>a.d-b.d)[0]
}
function interact(){if(!playing())return;if(env?.carrying&&!room){(nearest()?.fn||env.throwIt)();return}const q=nearest();if(q){q.fn();if(playing())refresh()}else if(!isMech())say(room?'靠近发光物件或出入口调查':'靠近房门、同伴、虹晶或发光机关再调查',1.5)}

// 开场航拍：第一次到达某层时，镜头从高空掠过整片界层，再落到小渡身后。
let fly=null
function flyover(after){
 setView('fly');fly={t:0,after,from:Math.random()*PI*2}
 $('cinema').hidden=false;$('cinemaName').textContent=fmt(level)+'　'+c.land;sound.sfx('discover')
}
function endFly(){
 if(view!=='fly')return
 const after=fly.after;fly=null;$('cinema').hidden=true;cameraStep(1);after()
}
function flyStep(dt){
 fly.t+=dt;worldTime+=dt;world.update(dt,worldTime,P());sky.update(0,worldTime);field.update(dt,worldTime);fire?.update(dt,worldTime);effects.update(dt,project)
 const T0=7,u=clamp(fly.t/T0),e=u*u*(3-2*u),p=P()
 if(fly.t>T0)return endFly()
 const a=fly.from+1.9*e,r=mix(210,7,e),h=mix(120,3.4,Math.pow(e,.8))
 camera.position.set(p.x+Math.sin(a)*r,world.ground(p.x,p.z)+h,p.z+Math.cos(a)*r)
 const tgt=V(mix(0,p.x,e),mix(18,p.y+1.2,e),mix(-120,p.z,e))
 camera.fov=mix(50,58,e);camera.lookAt(tgt);camera.updateProjectionMatrix();camera.updateMatrixWorld()
 hero.update(dt,'idle',0,worldTime);npc.update(dt,'idle',0,worldTime)
 if(e>.98)yaw=a
}
// 回忆演出：拾取虹晶后用分集剧照和剧情摘要讲一段往事，逐句显示。
let memo=null
function recall(ep,after){
 setView('memory');sound.sfx('memory')
 const lines=(ep.summary||'').split(/(?<=。)/).filter(Boolean)
 $('memory').hidden=false;$('memImg').src=file('story'+ep.number+'.jpg')
 $('memEp').textContent='虹晶里的回忆　·　第 '+ep.number+' 话';$('memTitle').textContent=ep.name;$('memLine').replaceChildren()
 $('memImg').style.animation='none';void $('memImg').offsetWidth;$('memImg').style.animation=''
 memo={lines,shown:0,after,timer:setInterval(()=>more(),2300)}
 more()
}
function more(){
 if(!memo)return
 if(memo.shown>=memo.lines.length){clearInterval(memo.timer);$('memNext').textContent='收起回忆  ▸';return}
 const sp=document.createElement('span');sp.textContent=memo.lines[memo.shown++];$('memLine').append(sp)
 $('memNext').textContent=memo.shown>=memo.lines.length?'收起回忆  ▸':'继续  ▸'
}
function closeMemory(){
 if(!memo)return
 if(memo.shown<memo.lines.length){while(memo.shown<memo.lines.length)more();return}
 clearInterval(memo.timer);const after=memo.after;memo=null;$('memory').hidden=true;after()
}
$('memNext').onclick=e=>{e.stopPropagation();closeMemory()}
$('memory').onclick=()=>closeMemory()
// Fight timing is in seconds. The rig's contact pose is at half of an attack.
let reel=0,revealPhase=0
function summon(){
 setView('reveal');reel=0;revealPhase=0
 hero.root.position.copy(P());hero.root.visible=true;hero.root.rotation.y=PI
 baseMech.root.visible=mech.root.visible=false
 $('cinema').hidden=false;$('cinemaName').textContent='出来吧，龙神丸！'
 sound.sfx('ok');effects.wave(P(),0xffc748,5,.6)
 cinematic(0)
}
function finishSummon(){
 if(view!=='reveal')return
 hero.root.visible=baseMech.root.visible=false;mech.root.visible=true
 $('cinema').hidden=true;resume();flare('#fff6cb',.39);sound.sfx('skill');effects.wave(P(),c.color,6)
 announce(c.form,'对决 · '+c.boss,1.45);cameraStep(1)
}
$('skip').onclick=()=>view==='fly'?endFly():finishSummon()
function cinematic(dt){
 reel+=dt;worldTime+=dt;world.update(dt,worldTime,P())
 if(reel>2.86)return finishSummon()
 if(reel>.68&&revealPhase===0){
   revealPhase=1;hero.root.visible=false;baseMech.root.visible=true;baseMech.root.position.copy(P());baseMech.root.rotation.y=PI
   $('cinemaName').textContent='龙神丸　·　超力变身'
   flare('#fffde4',1);sound.sfx('skill');effects.beam(P(),0,13,3,0xf9e097,true)
 }
 if(reel>1.47&&revealPhase===1){
   revealPhase=2;baseMech.root.visible=false;mech.root.visible=true;mech.root.rotation.y=PI
   $('cinemaName').textContent=c.form;flare('#fff1d4',1);sound.sfx('win')
   effects.burst(P().clone().add(V(0,1,0)),c.color,82,2.45);effects.wave(P(),c.color,9,.63)
   for(let n=0;n<7;n++)effects.beam(move(P().clone(),n*PI*2/7,3),0,9,1.1,c.color,true)
 }
 flashT=reduce(flashT,dt*2.7);$('flash').style.opacity=flashT
 if(revealPhase===0)hero.update(dt,'attack',clamp(reel*.52),worldTime)
 else if(revealPhase===1)baseMech.update(dt,'idle',0,worldTime)
 else mech.update(dt,'idle',0,worldTime)
 boss.body.update(dt,'idle',0,worldTime);effects.update(dt,project)
 const u=clamp((reel-1.99)/.87),blend=u*u*(3-2*u)
 const a=PI+.47-.56*clamp(reel/2)-(PI-.09)*blend
 const y=revealPhase===0?1.16:1.96
 const center=P().clone();center.y=y;center.z-=3*blend
 const r=(revealPhase===0?3.32+reel*.61:6.7+reel*.65)+2*blend
 camera.position.copy(move(center.clone(),a,r*(camera.aspect<.91?1.42:1)))
 camera.position.y=(revealPhase===0?1.16:1.77)+.11*reel+4.84*blend
 camera.lookAt(center);camera.fov=53+8*blend;camera.updateProjectionMatrix()
}

function arena(){
 const restart=data.checkpoint
 state='arena';data.checkpoint=true;save()
 hero.root.visible=false;baseMech.root.visible=false;mech.root.visible=true;boss.body.root.visible=true
 puppet(mech);P().set(0,0,-638);yaw=0;tilt=.32;zoom=1;lastDrag=-10
 player.hp=player.cap;player.en=Math.max(player.en,65);player.st=100
 Object.assign(player,{remaining:0,face:PI,guard:0,combo:0,jump:0,vy:0,motion:'idle'})
 for(const f of foes){f.body.root.visible=false;f.m.hidden=true}
 field.hide();sky.hide();fire?.hide(true);fire?.extinguish();env?.dropCarry();lock=null;npc.root.visible=false
 for(const post of field.posts)post.body.root.visible=false
 player.glide=player.climb=player.plunge=false
 foes=[boss];shade.update(P(),data.hour);immune=1;shake=.2;sound.music(level===7?'51':'30')
 resetKeys();cameraStep(1);refresh()
 const img=level===6?'M08':c.hero
 modal('<img class="heroart" src="'+file(img+'.png')+'"><br><small>'+c.gift+'　·　超力变身</small><h2>'+c.form+'</h2><p>'+c.boss+' 正在守卫这一层。'+c.tip+'</p><p style="color:#ffdc8b">'+c.skill+'　·　'+skills[level]+'</p><p>J 连击　·　K 防御　·　空格闪避　·　Q 绝技<br>F 切换形态，基础龙神丸格挡更省力</p>',[['迎战 '+c.boss,()=>{
 if(!restart)summon();else{resume();flare();sound.sfx('skill');effects.wave(P(),c.color,6);announce(c.form,'对决 · '+c.boss,1.5)}
 },true],['回到村镇',backToField]])
}
function dead(){
 clearAttack()
 sound.sfx('bad')
 modal('<small>'+c.land+'　·　战斗失利</small><h2>再站起来，小渡！</h2><p>'+(isMech()?c.tip:'按住 J 可以连续出剑。红色攻击范围亮起时，翻滚或按住 K 格挡。')+'</p><p>已击败的守卫、已解开的整组机关与虹晶会保留。</p>',[['重试',()=>load(level),true],[data.explorer?'切至标准并重试':'轻松模式重试',()=>{data.explorer=!data.explorer;save();load(level)}],['回标题',title]])
}
function triumph(){
 data.won=Math.max(level,data.won);data.unlocked=Math.max(data.unlocked,Math.min(7,level+1))
 data.checkpoint=false;save();sound.sfx('win');sound.music('39')
 if(TOY)autoSubmit(data)
 const last=level===7
 modal('<img src="'+file('land'+(last?'0':level)+'.jpg')+'"><br><small>'+fmt(level)+'　·　虹光复苏</small><h2>'+(last?'七色重归创界山':c.gift+'的祝福')+'</h2><p>'+c.out+'</p><p>已点亮 '+data.won+' / 7　·　收集虹晶 '+jewels()+' / 21</p>',
 last?[['再访七境',()=>{showMap()},true],...(TOY?[['全站排行榜',()=>ranks(data,triumph)]]:[]),['返回标题',title]]:[['前往'+fmt(level+1),()=>prepare(level+1),true],...(TOY?[['全站排行榜',()=>ranks(data,triumph)]]:[]),['返回标题',()=>{data.level=level+1;Object.assign(data,{defeated:[],solved:false,story:false},data.atlas?.[data.level]?.main||{});save();title()}]])
}
function setMove(m,t){player.motion=m;player.remaining=player.duration=t}
function clearAttack(){
 for(let q of traps)q.decal.dispose()
 traps=[];for(let b of shots)removeShot(b)
 shots=[];for(let f of foes)f.action=null
}
function harm(amount,from,source){
 if(immune>0||ending||state==='heart'||!playing())return
 let p=player
 if(p.guard>0&&p.st>=5){
   const parry=p.guard<.32
   p.en=Math.min(100,p.en+(parry?30:7));p.st-=parry?0:p.body===baseMech?5:12
   p.st=Math.max(0,p.st);if(!parry)sound.sfx('block');immune=.37
   effects.burst(P().clone().add(V(0,1.1,0)),0x92fff9)
   effects.number(P().clone().add(V(0,isMech()?3:1.5,0)),parry?'弹反':'格挡','#c3fbff')
   if(parry){if(source){source.stun=1.42;source.action=null;source.flash=.2}hitStop=.15;punch=1.1;slowmo=Math.max(slowmo,.35);sound.sfx('parry');effects.wave(P(),0x89ffff,4.1)}
   return
 }
 amount=Math.ceil(amount*(data.explorer?.35:1))
 p.hp=Math.max(0,p.hp-amount);immune=.89;shake=.34;hitStop=Math.max(hitStop,.07);punch=Math.max(punch,.8);flare('#e23123',.23)
 if(level===6)slow=1.25
 p.chain=0;p.en=Math.min(100,p.en+12);if(p.motion!=='skill'||!p.remaining)setMove('hit',.26)
 effects.number(P().clone().add(V(0,isMech()?3:1.6,0)),'−'+amount,'#ff896f');sound.sfx('hit')
 move(P(),angle(from,P()),.57);if(!p.hp)dead()
}
function hit(f,damage,finisher,quiet){
 if(f.hp<=0||state==='heart'||f.shift>0)return
 if(quiet){if(!f.big)alertFoe(f);f.hp=Math.max(0,f.hp-damage);f.flash=Math.max(f.flash,.06);effects.number(f.pos.clone().add(V(0,f.big?2.5:1.35,0)),String(damage),'#ffae5c');sound.sfx('burnHit');if(f.hp>0)return}else{
 if(!f.big&&f.kind==='shield'&&f.shield>0&&f.alert&&!(flurry>0)&&!(f.stun>0)&&Math.cos(angle(f.pos,P())-f.angle)>.3){
   // 盾牌兵正面挡刀：重击扣两格，三格扣完盾牌碎裂、短暂失衡
   f.shield-=finisher?2:1;f.flash=.08;hitStop=Math.max(hitStop,.05);punch=Math.max(punch,.4)
   const at=f.pos.clone().add(V(0,1.5,0))
   if(f.shield<=0){f.shieldMesh.visible=false;f.stun=1.8;effects.number(at,'破盾','#9fd8ff');sound.sfx('shieldBreak');effects.burst(at,0xc8dcff,26,1.4);hitStop=.12}
   else{effects.number(at,'盾挡','#c3e2ff');sound.sfx('block');move(P(),angle(f.pos,P()),.8);effects.burst(at,0xc8dcff,8,.8)}
   return
 }
 if(!f.big&&!f.alert){damage=Math.round(damage*3);finisher=true;effects.number(f.pos.clone().add(V(0,f.kind==='chief'?5.6:2.3,0)),'偷袭','#ffd36b')}
 if(f.kind==='chief'&&f.stun>0)damage=Math.round(damage*1.5)
 if(!f.big)alertFoe(f)
 if(f.big&&level===7&&f.hp>1&&f.hp-damage<=f.cap*.15){
   state='heart';f.hp=1;clearAttack();player.remaining=0;player.motion='idle';player.guard=0
   sound.music('39');sound.sfx('ok');flare();resetKeys();announce('铠甲裂开了','停下攻击 · 靠近善心，长按防御',3.2)
   return
 }
 f.hp=Math.max(0,f.hp-damage);let pos=f.pos.clone().add(V(0,f.big?2.5:1.35,0))
 effects.number(pos,String(damage),finisher?'#ffdd51':'#fffdeb');effects.burst(pos,finisher?0xffc64c:0xffe595,finisher?24:10,f.big?1.3:.86)
 sound.sfx(finisher?'hitHeavy':'hit');shake=finisher?.26:.13;hitStop=Math.max(hitStop,finisher?.11:.055);punch=Math.max(punch,finisher?1:.55)
 f.flash=finisher?.16:.11
 if(f.kind==='chief'){if(finisher){f.kb=2.2;f.kbA=angle(P(),f.pos)}}
 else if(!f.big||finisher){f.kb=f.big?3.5:finisher?13:7;f.kbA=angle(P(),f.pos)}
 player.en=Math.min(100,player.en+(finisher?14:11))
 }
 if(f.hp>0){
  if(f.kind==='chief'){
    // 巨魔兵不会被普通斩击打断；连续砍中约七下（重击算两下）会失衡倒地两秒多
    f.poise=(f.poise||0)+(finisher?2:1)
    if(f.poise>=7&&!(f.stun>0)){f.poise=0;f.stun=2.4;f.action=null;sound.sfx('shieldBreak');effects.number(f.pos.clone().add(V(0,5.6,0)),'失衡','#9fd8ff');hitStop=.12;shake=.3}
  }else if(!f.big&&!f.action)f.stun=finisher?.42:.24
  if(f.big&&f.hp<=.5*f.cap&&!f.enraged){
    clearAttack();f.stun=0;f.shift=.68;f.skill=0
    const d=dist(P(),f.pos)
    const away=move(f.pos.clone(),angle(P(),f.pos),6.8)
    f.to=dist(away,{x:0,z:-648})<13?away:move(V(0,0,-648),angle(P(),{x:0,z:-648}),6.4)
    f.from=f.pos.clone();f.to.y=0;move(P(),angle(f.pos,P()),3.65)
    immune=Math.max(immune,.5)
    
    f.enraged=true;sound.sfx('boss');effects.wave(f.pos,0xff5135,7);announce('第二阶段',c.boss+' · '+c.power,1.5);f.timer=.5
  }
  return
 }
 f.action=null
 if(lock===f)lock=null
 sound.sfx('kill');hitStop=Math.max(hitStop,f.big?.2:.13);slowmo=Math.max(slowmo,f.big?.9:.32);punch=1.2;f.kb=f.big?0:15;f.kbA=angle(P(),f.pos)
 if(!f.big){
   f.m.hidden=true;if(f.side||!f.town){player.en=Math.min(100,player.en+12);return}data.defeated.push(f.index);player.hp=Math.min(player.cap,player.hp+20);gate();save()
   if(state==='bridge'){announce('结界解除','沿北侧虹桥前往决战');sound.sfx('win')}
   else say('守卫已击破 '+data.defeated.length+' / 2　·　生命 +20')
 }else{
   clearAttack();ending=true;wonTime=1.5;sound.sfx('win');flare();shake=.45
   effects.wave(f.pos,0xffcc80,15,.8)
 }
}
function confine(p,isPlayer=true){
 if(room)return room.confine(p,.48)
 function circle(x,z,r){let d=Math.hypot(p.x-x,p.z-z);if(d>r){p.x=x+(p.x-x)*r/d;p.z=z+(p.z-z)*r/d}}
 if(isMech())return circle(0,-648,15)
 if(state==='bridge'&&isPlayer&&p.z< -616.74&&Math.abs(p.x)<4.45){
   p.x=clamp(p.x,-3.3,3.3);return
 }
 circle(0,0,622.7)
 if(Math.abs(p.x)<5.6&&p.z< -616.75)p.z=-616.75
 for(let o of nearObstacles(p)){
   if(Math.abs(o.x-p.x)>o.r+.52||Math.abs(o.z-p.z)>o.r+.52||p.y>(o.y??0)+(o.h||3.4))continue
   pushOut(p,o,.51)
 }
 if(field&&p.y-world.ground(p.x,p.z)<1.62)for(const o of field.blocks){
   if(Math.abs(o.x-p.x)>2||Math.abs(o.z-p.z)>2)continue
   const d=dist(p,o);if(d<o.r+.49)move(p,angle(o,p),o.r+.49-d)
 }
 fire?.confine(p);boulders?.confine(p,isPlayer);env?.confine(p)
 for(const q of puzzle?.points||[]){
    const r=level===5?1.56:1.14,d=dist(p,q)
    if(d<r&&p.y<1.32)move(p,angle(q,p),r-d)
 }
 if(npc&&isPlayer&&dist(p,npc.root.position)<1.2)move(p,angle(npc.root.position,p),1.2-dist(p,npc.root.position))
}
function strike(ult){
 let b=isMech(),p=player,reach=ult?(b?11:7):(b?5.65:3.4)
 if(b&&ult&&p.body===mech){
    const target=boss.pos
    if(level===2){p.hp=Math.min(p.cap,p.hp+22);effects.number(P().clone().add(V(0,3.4,0)),'+22','#7dffb7');reach=16}
    if((level===3||level===5)&&dist(P(),target)>4){
      const len=dist(P(),target)-3.72;effects.beam(P(),p.face,len,2,c.color)
      move(P(),p.face,Math.min(len,13))
    }
    if(level===7)immune=2.9
    if([1,4,6].includes(level)&&dist(P(),target)<13&&!(boss.shift>0)){
       boss.stun=level===1?1.12:2.15;boss.action=null;reach=13
       if(level===1)move(target,angle(P(),target),2.1)
    }
    if(level===6||level===7)effects.beam(V(target.x,0,target.z),0,16,1.4,c.color,true)
    else for(let i=0;i<3;i++)effects.wave(P(),c.color,5.2+i*2,.45+.13*i,.15+.31*i)
   }
 let dmg=ult?(p.body===baseMech?68:[0,96,83,142,94,131,99,122][level]):(b?(p.body===baseMech?24:30):23)+[0,4,15][p.combo]
 // 徒步普通斩击用剑尖拖尾表现，只有绝技和龙神丸保留扇形剑光
 if(b||ult||!p.body.blade)effects.slash(P(),p.face,b?4.35:2.36,ult?0xffec7f:b?c.color:0xfff3b2,b,p.combo===1)
 if(ult){
   effects.wave(P(),b?c.color:0xffd963,reach,.53);effects.burst(P().clone().add(V(0,1.5,0)),0xffde52,34,2);shake=.21
 }
 if(room){room.strike?.(P(),p.face,reach,ult);return}
 if(!b)field.gust(P(),reach)
 const burn=!b&&fire?fire.strike(P(),p.face,reach):0
 boulders?.strike(P(),p.face,reach,b)
 if(!b)env?.strike(P(),p.face,reach)
 if(flurry>0)dmg=Math.round(dmg*1.6)
 if(!b&&player.mighty>0)dmg=Math.round(dmg*1.3)
 for(let q of foes){
  if(q.dormant||q.hp<=0||Math.abs(P().y-q.pos.y)>3.9||dist(P(),q.pos)>reach+(q.kind==='chief'?1.4:0))continue
  if(!ult&&Math.cos(angle(P(),q.pos)-p.face)<.04)continue
  hit(q,Math.round((dmg+burn)*(data.explorer?1.55:1)),ult||p.combo===2||flurry>0)
  if(burn&&!q.big)q.burn=3
 }
}
// 游泳时体力耗尽：扣一点生命，被水冲到最近的岸边
function washAshore(){
 const o=P()
 for(let r=3;r<80;r+=3)for(let a=0;a<16;a++){
  const x=o.x+Math.sin(a*PI/8)*r,z=o.z+Math.cos(a*PI/8)*r
  if(world.ground(x,z)>-.1){player.hp=Math.max(1,player.hp-10);land(V(x,world.ground(x,z),z));say('体力耗尽，被水冲回了岸边',2.2);flare('#bfe8ff',.4);sound.sfx('splash');return}
 }
}
function updatePlayer(dt){
 let p=player,b=isMech(),pos=P(),fast=hot.has('shift')||Math.hypot(stick.x,stick.y)>.925
 // 输入缓冲：出招中按下的斩击、闪避、绝技保留 0.35 秒，动作一结束立即接上
 for(const k of ['j','space','q'])if(pressed.has(k))buffer={k,t:.35}
 if(buffer){buffer.t-=dt;if(buffer.t<=0)buffer=null}
 const want=k=>pressed.has(k)||buffer?.k===k
 const take=k=>{if(buffer?.k===k)buffer=null}
 flurry=reduce(flurry,dt);p.noise=p.remaining&&p.motion==='attack'?1:0
 if(lock&&(lock.hp<=0||lock.dormant||dist(lock.pos,pos)>26||room||b))lock=null
 immune=reduce(immune,dt);formCd=reduce(formCd,dt);p.chain=reduce(p.chain,dt);slow=reduce(slow,dt)
 let x=Number(hot.has('d'))-Number(hot.has('a'))+stick.x,z=Number(hot.has('s'))-Number(hot.has('w'))+stick.y
 let go=Math.hypot(x,z),aim=Math.atan2(x,z)+(b&&ticks-lastDrag>1.25?angle(boss.pos,pos):lock?angle(lock.pos,pos):yaw)
 let live=room?[]:foes.filter(f=>f.hp>0&&!f.dormant).sort((a,b)=>dist(a.pos,pos)-dist(b.pos,pos))
 focus=lock||live[0];const d=focus?dist(pos,focus.pos):1000
 if(b&&pressed.has('f')&&state!=='heart'&&!p.remaining){
   if(formCd)say('变身冷却 '+Math.ceil(formCd)+' 秒',1)
   else{
    let keep=pos.clone();puppet(p.body===mech?baseMech:mech);pos=P();pos.copy(keep);formCd=3.5;immune=.7
    effects.wave(pos,0xffd875,5);sound.sfx('skill');flare();announce(p.body===baseMech?'龙神丸':c.form,'超力变身',1.25)
   }
 }
 const y0=pos.y,oldGround=floorAt(pos.x,pos.z,y0),draft=!b&&!room&&(field.draft(pos)||fire?.draft(pos))
 // 游泳：水深超过约 1 米时浮在水面，头露出水面
 const waterY=world?.land?.waterY??-.407,swimY=waterY-1.02
 const airborne=p.jump>.02
 if(pressed.has('r')&&!p.remaining&&!p.plunge){
    if(!airborne&&p.st>=8){p.autoWing=true;p.vy=8.1;p.st-=8;p.jump=.025;p.glide=draft&&!env?.carrying;p.climb=false;sound.sfx('jump')}
    else if(!b&&!room&&airborne&&p.st>3&&!env?.carrying){p.autoWing=false;p.glide=!p.glide;p.vy=Math.max(p.vy,-2.1);sound.sfx('wing')}
 }
 if(!b&&!room&&!p.plunge&&p.autoWing&&!env?.carrying&&!field.trial?.active&&hot.has('r')&&p.jump>.25&&p.vy<=0&&p.st>4&&!p.remaining)p.glide=true
 if(!b&&p.glide&&pressed.has('j')&&!field.trial?.active&&p.jump>1.56){
   p.glide=false;p.plunge=true;p.vy=-18;p.motion='jump';sound.sfx('swingHeavy')
 }
 if(p.glide){
   p.vy=draft?Math.min(11,p.vy+dt*36):Math.max(-2.05,p.vy-dt*11)
   p.st=Math.max(0,p.st-dt*(draft?2:7.25)/(1+.08*field.bag.wind)/endure())
   if(!p.st){p.glide=false;say('气力耗尽 · 落地休息',1.4)}
 }else p.vy=Math.max(-23,p.vy-dt*20)
 pos.y+=p.vy*dt
 p.climb=false
 if(want('space')&&!p.swim&&p.st>=23&&(!p.remaining||(p.motion!=='roll'&&p.motion!=='skill'))&&p.jump===0){
   take('space');p.roll=go>.1?aim:p.face;p.st-=23;immune=.51;p.rollAt=ticks;p.rollFrom=pos.clone();sound.sfx('roll');setMove('roll',.41);if(!b&&!p.swim)effects.dust(pos,5,.9)
 }
 const guard=!p.glide&&hot.has('k')&&p.st>0&&!p.remaining
 p.guard=guard?p.guard+dt:0
 if(pressed.has('q')&&p.en<100)say('斩击和格挡可积蓄金色气槽',1.5)
 const cancel=p.motion==='attack'&&p.remaining>0&&p.remaining<p.duration*.3
 if(env?.carrying&&want('j')){take('j');env.throwIt();pressed.delete('j')}
 if(!p.glide&&!p.plunge&&!p.swim&&!env?.carrying&&!guard&&state!=='heart'&&(!p.remaining&&(hot.has('j')||want('j')||want('q')&&p.en>=100)||cancel&&(want('j')||want('q')&&p.en>=100))){
   let ult=want('q')&&p.en>=100;take('j');take('q')
   p.combo=p.chain?(p.combo+1)%3:0;p.chain=1.18
   if(ult){p.en=0;immune=1.03;announce(p.body===mech?c.skill:b?'登龙剑 · 破天':'登龙剑 · 旋风斩','',1);sound.sfx('skill')}
   else sound.sfx(p.combo===2?'swingHeavy':'swing',b?.7:1+p.combo*.12)
   if(d<(b?10:5.7))p.face=angle(pos,focus.pos)
   else if(!b&&go>.1)p.face=p.head=aim
   setMove(ult?'skill':'attack',ult?.92:(b?.59:.453)+(p.combo===2?.11:0))
 }
 let running=false
 if(p.glide){
    p.motion='glide'
    if(go>.08||!draft){
      let a=go>.08?aim:yaw+PI
      p.face=turn(p.face,a,Math.min(1,dt*7))
      move(pos,a,dt*(field.trial?.active?(fast?15.6:12.4):(fast?22:15.8)))
    }
 }else if(p.remaining>0){
   let old=p.remaining;p.remaining=reduce(p.remaining,dt)
   if(p.motion==='roll'){p.face=p.head=p.roll;p.spd=6;move(pos,p.roll,dt*(b?14.2:10.7))}
   else if(p.motion==='attack'||p.motion==='skill'){
     p.spd=0;p.head=p.face
     if(d<(b?9:5.5)&&d>(b?4:2.2)&&old>p.duration/2)move(pos,p.face,(b?6.7:5)*dt)
     // 没有目标时也向前踏半步，第三刀跳劈踏得更远
     else if(!b&&d>=5.5&&old>p.duration*.38&&old<p.duration*.85)move(pos,p.face,(p.combo===2?2.2:1.2)*dt)
     if(old>p.duration/2&&p.remaining<=p.duration/2)strike(p.motion==='skill')
   }
 }else{
   // 移动带惯性：起步约 0.25 秒加到全速，松手后滑行一小段才停下；高速时转向变慢，猛地反向会急停
   let want=0,head=p.head??p.face
   if(go>.08){
     let sprint=!guard&&fast&&p.st>3&&!p.jump
     p.noise=sprint?2:1
     const cruising=sprint&&!b&&!room&&d>16&&!field.area
     let speed=(b?7.65:room?5.3:cruising?9.6:6.3)*(sprint?1.48:1)*(guard?.47:1)*(slow?.54:1)
     if(!b&&!room&&!p.jump&&!guard){
       const front=world.ground(pos.x+.54*Math.sin(aim),pos.z+.54*Math.cos(aim))
       const slope=(front-oldGround)/.54
       if(slope>.66){
         p.climb=true
         speed=(fast?5:3.6)/Math.sqrt(1+slope*slope)
         p.st=Math.max(0,p.st-dt*(fast?13:8)/endure())
         if(!p.st){speed=0;if(!p.windless)say('气力耗尽 · 停下休息，或绕到缓坡',2);p.windless=true}
       }else if(oldGround<-.19)speed*=.79
     }
     if(p.swim){speed=(sprint?4.8:3.1)*(slow?.54:1);p.climb=false}
     if(env?.carrying)speed*=.8
     want=speed*Math.min(1,go)
     const back=Math.abs(Math.atan2(Math.sin(aim-head),Math.cos(aim-head)))
     if(!b&&!room&&!p.swim&&!p.climb&&!p.jump&&back>2.3&&(p.spd||0)>5.2){
       p.spd*=.25;head=aim;p.skid=.2;effects.dust(pos,7,1.1);sound.sfx('step',level===4?3:1)
     }else if(back>1.9){head=aim;p.spd=Math.min(p.spd||0,3)}
     const rate=b||room||p.climb||p.swim?20:mix(26,14,clamp(((p.spd||0)-4)/9))
     head=turn(head,aim,Math.min(1,dt*rate))
     if(p.climb)p.spd=want
     if(p.swim)p.st-=dt*(sprint?16:3)/endure()
     else if(sprint&&!p.climb)p.st-=dt*(cruising?1.1:11)/endure()
   }
   const gain=want>(p.spd||0)?(b?40:p.jump?13:p.spd<2?34:22):(want>0?30:p.jump?5:40)
   p.spd=want>(p.spd||0)?Math.min(want,(p.spd||0)+gain*dt):Math.max(want,(p.spd||0)-gain*dt)
   if(p.spd>.05){
     move(pos,head,p.spd*dt);running=p.spd>.6
     const stride=b?2.8:1.55,before=Math.floor(p.walk/stride);p.walk+=dt*p.spd
     if(Math.floor(p.walk/stride)!==before&&!p.jump){
       if(b)sound.sfx('land',.45)
       else sound.sfx('step',room?2:level===4?3:world.land?.road(pos.x,pos.z).d<0?2:1)
     }
   }
   const turned=Math.atan2(Math.sin(head-(p.head??head)),Math.cos(head-(p.head??head))),swerve=Math.abs(turned)>.5?0:turned/Math.max(dt,1e-3)
   p.bank=mix(p.bank||0,clamp(-swerve*(p.spd||0)*.0065,-.26,.26),1-Math.exp(-dt*9))
   p.lean=mix(p.lean||0,clamp(((want-(p.spd||0))>.5?.12:0)+(p.spd||0)*.016-(p.skid>0?.25:0),-.25,.3),1-Math.exp(-dt*7))
   p.skid=reduce(p.skid||0,dt);p.head=head
   if(go>.08&&!guard&&!b)p.face=turn(p.face,head,Math.min(1,dt*22))
   if((b||guard||lock)&&focus)p.face=turn(p.face,angle(pos,focus.pos),Math.min(1,dt*18))
   p.motion=guard?'guard':p.jump?'jump':running?'run':'idle'
 }
 if(p.st>25)p.windless=false
 if(!p.glide&&!p.climb&&!p.jump&&!p.remaining&&!guard&&!(running&&fast&&p.st>3))p.st=Math.min(100,p.st+dt*27*(weather?.cold?.4:1)*(p.swim?0:1))
 if(!p.remaining&&p.motion==='roll')p.motion='idle'
 for(let f of live){
   if(f.kb>0)continue
   let len=dist(pos,f.pos),r=b?3.28:f.kind==='chief'?2.5:1.55
   if(len<r&&pos.y-f.pos.y<2.6)move(pos,angle(f.pos,pos),r-len)
 }
 confine(pos)
 let floor=floorAt(pos.x,pos.z,y0),swimming=false
 if(!b&&!room&&!p.glide&&waterY-floor>1.05){floor=Math.max(floor,swimY);swimming=true}
 if(pos.y<=floor||(!p.jump&&floor>=oldGround-.49)){
    if((p.vy< -10||p.glide)&&!b)effects.wave(V(pos.x,floor,pos.z),0xf5e3a4,1.35,.29)
    if(p.jump>.4&&!p.plunge){sound.sfx('land',clamp(-p.vy/16,.25,1));p.land=Math.max(p.land||0,clamp((-p.vy-4)/12,.18,1));if(p.vy< -9&&!swimming)effects.dust(V(pos.x,floor,pos.z),8,1.2)}
    pos.y=floor;p.jump=p.vy=0;p.glide=p.autoWing=false
    if(p.plunge){
       p.plunge=false;shake=.28;immune=.56
       sound.sfx('plunge');hitStop=.09;punch=1.3;effects.wave(pos,0xffdb7e,6.1,.46);if(player.flame>0)for(let a=0;a<8;a++)fire?.ignite(pos.x+Math.sin(a*.785)*3,pos.z+Math.cos(a*.785)*3)
       effects.burst(pos,0xfff1ad,40,2.4)
       for(const f of live)if(dist(pos,f.pos)<6.1&&Math.abs(pos.y-f.pos.y)<4)hit(f,47,true)
       field.gust(pos,6.1);setMove('idle',.24)
    }
    if(!p.remaining&&['jump','glide'].includes(p.motion))p.motion=running?'run':'idle'
 }else p.jump=pos.y-floor
 p.swim=swimming&&!p.jump
 if(p.swim){if(p.st<=0)washAshore();else if(p.st<25&&!p.swimWarn){p.swimWarn=true;say('体力快用完了，赶紧游到岸边',1.8)}}else p.swimWarn=false
 if(p.climb&&!p.jump)p.motion='climb'
 if(!room&&state==='bridge'&&pos.z< -633.1){arena();return}
 if(state==='heart'){
   const ok=dist(pos,boss.pos)<6.4&&guard
   protect=ok?protect+dt:0
   if(ok&&Math.floor(protect*4)!==Math.floor((protect-dt)*4))effects.wave(pos,0x76fffa,5)
   if(protect>=2){state='arena';hit(boss,10,true)}
 }
 p.body.root.rotation.y=p.face
 const swimPose=p.swim&&!b&&!p.remaining&&!p.jump
 const phase=swimPose?(running?(p.walk/2.6)%1:(worldTime*.42)%1):p.remaining?1-p.remaining/p.duration:p.glide?worldTime%1:p.climb?(p.walk/1.38)%1:p.jump?clamp((7.8-p.vy)/15.6):running?(p.walk/(b?5.6:3.1))%1:1
 poseOpt.carry=!b&&!!env?.carrying
 p.land=reduce(p.land||0,dt*3.2)
 poseOpt.combo=!b&&p.motion==='attack'?p.combo:null
 poseOpt.speed=b?null:running?(p.spd||0):null
 poseOpt.lean=b?0:p.lean||0;poseOpt.bank=b?0:p.bank||0;poseOpt.land=b?0:p.land
 p.body.update(dt,swimPose?'swim':p.motion==='skill'?'attack':p.motion,phase,worldTime,poseOpt)
 if(!b&&p.body.blade){
   bladeFx||=effects.trail()
   if(p.motion==='attack'&&p.remaining>0&&phase>.26&&phase<.74&&p.body.blade(bladeA,bladeB)){
     bladeFx.color(player.flame>0?0xff8a3a:flurry>0?0xffd34a:0xdff4ff);bladeFx.push(bladeA,bladeB)
   }else bladeFx.cut()
 }
}

// Attacks share their telegraph geometry with the damage query.
function danger(f,shape,delay,damage,style='ground'){
 let d={x:f.pos.x,z:f.pos.z,...shape}
 traps.push({f,shape:d,style,damage,remaining:delay,t:delay,decal:effects.decal(d,style==='ice'?0xea2cb2:0xff3621)})
}
function shoot(f,a,v){
 const ball=new T.Mesh(new T.IcosahedronGeometry(.45,1),new T.MeshBasicMaterial({color:level===6?0xd145ff:0xff5023}))
 const ring=new T.Mesh(new T.TorusGeometry(.53,.075,5,20),new T.MeshBasicMaterial({color:0xfff6b2}))
 ball.add(ring);scene.add(ball);ball.position.copy(f.pos);ball.position.y=1.33
 ball.rotation.y=a;move(ball.position,a,1.7)
 shots.push({ball,a,v,f})
}
function removeShot(b){b.ball.removeFromParent();b.ball.traverse(o=>{o.material.dispose();o.geometry.dispose()})}
function enemyMove(f){
 const a=angle(f.pos,P()),d=dist(f.pos,P()),angry=f.enraged
 const time=f.big?(angry?.81:1.02):.76,hit=f.big?17+level:10+Math.round(level*.65)
 let special=f.big&&(f.skill%2===0||d>7.3)
 f.angle=a;f.skill++;sound.sfx('telegraph')
 const act=f.action={t:time*2,remaining:time*2,title:special?c.power:f.big?'重击':'突击'}
 f.timer=f.big?(angry?.48:.81):1.08
 if(!special){
   if(f.big&&d<4.7)danger(f,{r:5.7},time,hit)
   else danger(f,{len:f.big?9.5:4.8,width:f.big?4.3:2.65,a},time,hit)
   return
 }
 sound.sfx('boss')
 const target=P().clone()
 const disk=(p,r,t,kind)=>danger(f,{x:p.x,z:p.z,r},t,hit+3,kind)
 if(level===1){
    disk(target,3.2,time,'rock')
    if(angry)for(let i of [-1,1])disk(move(target.clone(),a+PI*.5,i*4.9),2.65,time+.18,'rock')
 }else if(level===2||level===6){
    act.barrage=true;act.aim=a
    for(let i=-2;i<=2;i++)danger(f,{len:15,a:a+i*.3,width:1.08},time,0,'warning')
    if(level===6||angry)disk(target,3.05,time+.43,'ice')
 }else if(level===3){
    danger(f,{r:14.4,inner:4.75},time,hit+2)
    danger(f,{r:4.6},time+.76,hit)
 }else if(level===4){
    for(let i=0;i<4;i++)disk(move(target.clone(),a+PI*.5*i,i?4.75:0),2.75,time+.18*(i%2),'ice')
 }else if(level===5){
    for(let i=-1;i<=1;i++)danger(f,{...move(target.clone(),a+i*PI/3,-16),len:32,width:2.4,a:a+i*PI/3},time+.09*Math.abs(i),hit)
 }else{
    act.pull=true;danger(f,{r:7},time,hit+5,'rock');disk(target,3.1,time+.56,'ice')
 }
}
// 巨魔兵的招式：远处扔大石块；近身横扫一圈；中距离砸地，砸完拳头卡住一会儿；
// 生命过半后加上震地，先是外圈冲击波，再是脚下一圈。
function chiefMove(f,d){
 const a=angle(f.pos,P()),angry=f.hp<f.cap*.5,dmg=16+level*2,time=angry?.85:1.05
 f.angle=a;f.skill=(f.skill||0)+1;f.timer=angry?1:1.35
 if(d>10){throwRock(f,2.5,12+level);f.timer=angry?1.6:2.3;return}
 sound.sfx('telegraph')
 if(angry&&f.skill%3===0){f.action={t:time*2,remaining:time*2,title:'震地'};sound.sfx('boss');danger(f,{r:11,inner:3.4},time,dmg-2);danger(f,{r:4},time+.55,dmg);return}
 if(d<5.2&&f.skill%2){f.action={t:time*2,remaining:time*2,title:'横扫'};danger(f,{r:5.8},time,dmg);return}
 f.action={t:time*2,remaining:time*2,title:'砸地',stuck:1.8};danger(f,{len:9,width:3.4,a},time,dmg+4,'rock')
}
// 敌人的视野与听觉：前方扇形看得见，跑动和出剑的声音背后也听得见。
// 警觉值满了就进入战斗，并叫醒同一营地或附近的同伴。夜里在营地睡觉的敌人只靠听。
function senses(f,d,dt){
 if(f.alert)return
 const night=data.hour<5.5||data.hour>20
 let gain=0
 if(!f.sleep){
  const range=night?9:16,off=Math.abs(Math.atan2(Math.sin(angle(f.pos,P())-f.angle),Math.cos(angle(f.pos,P())-f.angle)))
  if(d<range&&off<1.05&&player.jump<6)gain=1.1+3*(1-d/range)
 }
 const hear=[1.7,3.4,7.5][player.noise|0]*(f.sleep?.55:1)
 if(d<hear)gain=Math.max(gain,2.6)
 if(gain){f.sus+=gain*dt;if(!f.sleep&&f.sus>.3)f.angle=turn(f.angle,angle(f.pos,P()),Math.min(1,dt*3))}
 else f.sus=Math.max(0,f.sus-dt*.22)
 if(f.sus>=1)alertFoe(f)
}
function alertFoe(f,chain=true){
 if(f.alert||f.hp<=0)return
 f.alert=true;f.sleep=false;f.sus=1;f.shout=1.3;f.timer=Math.max(f.timer,.55)
 if(f.kind==='chief'){sound.sfx('boss');shake=Math.max(shake,.35);f.timer=Math.max(f.timer,1.4);announce(f.title,'野外头目　·　连续砍中会让它失衡，砸地后拳头会卡住',2.6)}
 if(chain){sound.sfx('alert');for(const q of foes)if(q!==f&&!q.big&&!q.dormant&&q.hp>0&&!q.alert&&(q.band&&q.band===f.band||dist(q.pos,f.pos)<14))q.sus=Math.max(q.sus,.9)}
}
function throwRock(f,r=1.65,dmg=8+level){
 f.timer=2.3+Math.random()*.9;f.action={t:.6,remaining:.6,title:'投石'};f.angle=angle(f.pos,P())
 const p=P(),tx=p.x+(Math.random()-.5)*1.6,tz=p.z+(Math.random()-.5)*1.6,T0=1.15
 danger(f,{x:tx,z:tz,r},T0,dmg,'throw')
 const mesh=new T.Mesh(rockBall,rockMat);mesh.scale.setScalar(r/1.65);scene.add(mesh)
 const from=f.pos.clone();from.y+=f.kind==='chief'?5:2.1;const to=V(tx,world.ground(tx,tz)+.3,tz)
 rocks.push({mesh,from,to,t:0,T:T0,arc:3+dist(from,to)*.25});sound.sfx('throw')
}
const rockBall=new T.DodecahedronGeometry(.32),rockMat=new T.MeshStandardMaterial({color:0x8a7a68,flatShading:true})
function updateFoes(dt){
 // 成群作战：最近的一名近战敌人上前出手，其他近战敌人在四五米外绕圈等待，投石手不受限制
 // 上前的敌人出手约 4 秒后退回圈外，换等得最久的那个上来
 const melee=foes.filter(f=>!f.big&&f.hp>0&&!f.dormant&&f.alert&&f.kind!=='thrower'&&f.kind!=='chief'&&dist(f.pos,P())<11)
 let holder=melee.find(f=>f.engaged)
 for(const f of melee)if(f!==holder)f.wait=(f.wait||0)+dt
 if(holder){holder.hold=(holder.hold||0)+dt;if(holder.hold>4&&!holder.action&&melee.length>1){holder.engaged=false;holder.wait=0;holder.hold=0;holder=null}}
 if(!holder&&melee.length){holder=melee.sort((a,b)=>(b.wait||0)-(a.wait||0)||dist(a.pos,P())-dist(b.pos,P()))[0];holder.engaged=true;holder.hold=0;holder.wait=0}
 for(const f of foes)if(f!==holder)f.engaged=false
 for(let f of foes){
    if(f.dormant)continue
    f.shout=reduce(f.shout||0,dt)
    if(f.flash>0){f.flash=reduce(f.flash,dt);f.glow?.(f.flash>0?(f.kind==='chief'?.16:.9)*clamp(f.flash/.08):0)}
    if(f.kb>0){
      const k=f.kb*dt;move(f.pos,f.kbA,k);if(f.hp<=0)confine(f.pos,false);f.kb=Math.max(0,f.kb-dt*(f.big?18:34))
      if(!f.big){f.body.root.rotation.x=-.25*clamp(f.kb/8)}
    }else if(f.body.root.rotation.x)f.body.root.rotation.x=0
    f.body.root.rotation.z=mix(f.body.root.rotation.z,f.sleep&&f.hp>0?.2:0,Math.min(1,dt*3))
    if(f.hp<=0){
      if(f.dead<1){
       f.dead+=dt;f.body.update(dt,'dead',clamp(f.dead*1.4),worldTime)
       if(f.dead>=1){effects.burst(f.pos.clone().add(V(0,1,0)),0xffd964,25,1.8);f.body.root.visible=false}
      }continue
    }
    let d=dist(f.pos,P()),anim='idle',phase=0
    if(!f.big){
      if(d>(f.kind==='chief'?150:52)&&!f.action){f.body.root.visible=false;continue}
      f.body.root.visible=true
    }
    if(f.shift>0){
       f.shift=reduce(f.shift,dt)
       const u=1-f.shift/.68
       f.pos.lerpVectors(f.from,f.to,u*u*(3-2*u));f.pos.y=Math.sin(u*PI)*2.9
       f.angle=angle(f.pos,P());anim='jump';phase=u
       if(!f.shift){f.pos.y=0;f.timer=.1;effects.wave(f.pos,0xff773b,4);shake=.2}
    }else if(f.sleep&&!f.alert){
       anim='guard';phase=.5
    }else if(state==='heart'){
       anim='guard';if(Math.floor(worldTime*2)!==Math.floor((worldTime-dt)*2))effects.wave(f.pos,0x8afffa,6.4,.7)
    }else if(f.stun>0){
       f.stun=reduce(f.stun,dt);anim='hit';phase=.5;f.timer=.5
    }else if(f.action){
       const q=f.action,prev=q.remaining;q.remaining-=dt;phase=clamp(1-q.remaining/q.t);anim='attack'
       if(q.pull&&phase<.5&&d>4)move(P(),angle(P(),f.pos),dt*5)
       if(q.barrage&&prev>q.t/2&&phase>=.5){
           for(let i=-2;i<=2;i++)shoot(f,q.aim+i*.3,10+level*.5)
           if(f.enraged)shoot(f,q.aim+.16,8.8)
       }
       if(q.remaining<=0){f.action=null;if(q.stuck&&f.hp>0){f.stun=q.stuck;effects.number(f.pos.clone().add(V(0,5.4,0)),'拳头卡住了','#ffd36b')}}
    }else{
       f.timer=reduce(f.timer,dt)
       if(!f.big)senses(f,d,dt)
       const leash=f.kind==='chief'?60:38
       if(!f.big&&f.alert&&dist(f.home,P())>leash){f.alert=false;f.sus=.5;if(f.kind==='chief'){f.hp=f.cap;f.poise=0}}
       if(f.kind==='chief'&&!f.alert&&!f.sleep&&dist(f.pos,f.home)<2.5)f.sleep=true
       let hostile=f.big||f.alert&&player.jump<6
       const target=hostile?P():f.sleep?f.pos:V(f.home.x+Math.sin(worldTime*.59+f.index)*2,0,f.home.z+Math.cos(worldTime*.8+f.index)*2)
       if(hostile&&f.kind==='thrower'){
          // 投石手：保持七到十五米，转身扔石头
          f.angle=turn(f.angle,angle(f.pos,P()),Math.min(1,dt*7))
          if(f.timer===0&&d<26)throwRock(f)
          else if(d<7||d>15){
            const a=angle(f.pos,P())+(d<7?PI:0),speed=2.6+level*.12
            move(f.pos,a,speed*dt);f.walk+=speed*dt;anim='run';phase=f.walk/3%1
          }
       }else if(hostile&&!f.big&&!f.engaged&&f.kind!=='chief'&&d<11){
          // 等待的敌人绕着小渡转，保持四到五米
          const a=angle(P(),f.pos)+.4*Math.sin(worldTime*.5+f.index*1.7),ring=V(P().x+Math.sin(a)*4.7,0,P().z+Math.cos(a)*4.7),gap=dist(ring,f.pos)
          if(gap>.4){const speed=2.2;move(f.pos,angle(f.pos,ring),Math.min(gap,speed*dt));f.walk+=speed*dt;anim='run';phase=f.walk/3%1}
          f.angle=turn(f.angle,angle(f.pos,P()),Math.min(1,dt*8));f.timer=Math.max(f.timer,.35)
       }else if(hostile&&f.timer===0&&d<(f.big?23:f.kind==='chief'?26:3.84)){
          if(f.kind==='chief')chiefMove(f,d);else enemyMove(f)
       }else if(dist(target,f.pos)>(hostile?(f.big?4.15:f.kind==='chief'?4.2:2.5):.3)){
          let speed=hostile?(f.big?3.9:f.kind==='chief'?2.9:2.5+level*.17):1.32
          f.angle=turn(f.angle,angle(f.pos,target),Math.min(1,dt*8))
          move(f.pos,f.angle,speed*dt);f.walk+=speed*dt;anim='run';phase=f.walk/3%1
       }else f.angle=turn(f.angle,angle(f.pos,target),Math.min(1,dt*9))
    }
    for(let q of foes)if(f!==q&&!q.dormant&&q.hp>0&&dist(f.pos,q.pos)<2)move(f.pos,angle(q.pos,f.pos),.1)
    confine(f.pos,false);if(!f.big)f.pos.y=world.ground(f.pos.x,f.pos.z);f.body.root.rotation.y=f.angle;f.body.update(dt,anim,phase,worldTime+f.index)
 }
 for(let i=traps.length-1;i>=0;i--){
    const t=traps[i],s=t.shape;t.remaining-=dt;t.decal.pulse(1-t.remaining/t.t)
    if(t.remaining<=0||t.f.hp<=0||t.f.stun>0){
      t.decal.dispose();traps.splice(i,1)
      if(t.f.hp<=0||t.f.stun>0||!t.damage)continue
      const p=V(s.x,world.ground(s.x,s.z),s.z)
      const inside=q=>{const d=dist(p,q),a=angle(p,q)-(s.a||0);return s.len?(Math.abs(Math.sin(a)*d)<s.width/2+.23&&Math.cos(a)*d>-.26&&Math.cos(a)*d<s.len+.23):d<=s.r+.18&&d>=(s.inner||0)}
      const overlap=inside(P())
      // 极限闪避：攻击落下前 0.34 秒内起滚，且起滚时人在攻击范围里
      if(!isMech()&&player.motion==='roll'&&ticks-(player.rollAt||-9)<.34&&player.rollFrom&&inside(player.rollFrom)&&!overlap&&player.jump<1.32&&t.damage){flurry=2.6;slowmo=Math.max(slowmo,1.1);punch=.8;sound.sfx('parry');announce('极限闪避','趁机反击',1);effects.wave(P(),0xb9fff6,5)}
      if(overlap&&player.jump<1.32){
        if(player.motion==='roll'&&ticks-(player.rollAt||-9)<.34&&!isMech()){flurry=2.6;slowmo=Math.max(slowmo,1.1);punch=.8;sound.sfx('parry');announce('极限闪避','趁机反击',1);effects.wave(P(),0xb9fff6,5)}
        else harm(t.damage,t.f.pos,t.f)
      }
      if(s.len){effects.beam(p,s.a,s.len,s.width,level===5?0xffbb50:0xff5d48)}
      if(!s.len)effects.wave(p,t.style==='ice'?0x96edff:0xff784f,s.r,.37)
      const color=t.style==='ice'?0x80ecff:t.style==='rock'?0xf3a049:0xff6433
      let count=s.len?Math.min(20,Math.ceil(s.len)):1
      for(let j=0;j<count;j++)effects.burst(move(p.clone(),s.a||0,s.len?(j+.5)*s.len/count:0),color,s.len?3:20,s.len?.77:1.55)
      if(t.style==='rock'||t.style==='ice')spike(p,t.style==='ice')
    }
 }
 for(let i=shots.length-1;i>=0;i--){
   const q=shots[i],p=q.ball.position
   move(p,q.a,q.v*dt);q.ball.rotation.z+=dt*5
   if(dist(P(),p)<1.34||dist(p,{x:0,z:-648})>17.2){
     if(dist(P(),p)<1.34)harm(15+level,q.f.pos,q.f)
     effects.burst(p,0xff9254,7);removeShot(q);shots.splice(i,1)
   }
 }
 for(let i=rocks.length-1;i>=0;i--){
   const r=rocks[i];r.t+=dt;const u=Math.min(1,r.t/r.T)
   r.mesh.position.lerpVectors(r.from,r.to,u);r.mesh.position.y+=Math.sin(u*PI)*r.arc;r.mesh.rotation.x+=dt*9
   if(u>=1){r.mesh.removeFromParent();rocks.splice(i,1)}
 }
 for(let i=orbs.length-1;i>=0;i--){
   const q=orbs[i];q.t+=dt;q.o.position.y=-2.7+Math.sin(q.t*PI/.68)*3.25
   if(q.t>.68){q.o.removeFromParent();q.o.geometry.dispose();q.o.material.dispose();orbs.splice(i,1)}
 }
}
function spike(p,ice){
 const o=new T.Mesh(ice?new T.ConeGeometry(1.33,4.6,5):new T.CylinderGeometry(1.15,1.94,4.8,7),new T.MeshStandardMaterial({color:ice?0x91ecff:0xc37849,flatShading:true}))
 o.position.copy(p);o.position.y=-2.7;scene.add(o);orbs.push({o,t:0})
}
function cameraStep(dt){
 let portrait=camera.aspect<.95
 if(state==='title'){
    const t=worldTime*.3
    camera.fov=portrait?59:52
    hero.root.position.x=portrait?.17:clamp(camera.aspect*.52,.69,1.34)
    mech.root.position.x=portrait?1.68:clamp(camera.aspect*2.86,2.95,5.36)
    camera.position.set(Math.sin(t)*.23,2.07+Math.cos(t)*.07,portrait?25.35:23.5)
    camera.lookAt(portrait?.38:0,portrait?2.05:2.33,17.6)
 }else{
   const b=isMech(),pos=P()
   if(lock&&!b&&ticks-lastDrag>.8){
     yaw=turn(yaw,angle(lock.pos,pos),1-Math.exp(-dt*5))
     tilt=mix(tilt,.3,1-Math.exp(-dt*3))
   }
   if(b&&boss.hp>0&&ticks-lastDrag>1.25){
     const distance=dist(pos,boss.pos)
     yaw=turn(yaw,angle(boss.pos,pos)+(portrait?.43:.91)*clamp((14-distance)/9),1-Math.exp(-dt*4.1))
   }
   // 跑动时镜头慢慢转到人物身后，横向跑得越多转得越快；拖动视角或锁定敌人后先不自动转
   const run=!b&&!room&&!lock?clamp(((player.spd||0)-1.5)/7):0
   if(run>0&&ticks-lastDrag>1.4&&!player.remaining){
     const side=Math.abs(Math.sin(player.face-(yaw+PI)))
     yaw=turn(yaw,player.face+PI,1-Math.exp(-dt*1.05*side*run))
   }
   camRun=mix(camRun,!b&&!room&&(player.spd||0)>7.5?1:0,1-Math.exp(-dt*3))
   let dis=(b?11.62:room?6.7:player.glide?8.55:5.45+camRun*.8)*zoom*(portrait?1.23:1)
   let h=b?1.65:room?1.12:1.32
   let target=pos.clone();target.y+=h-Math.min(1.05,player.jump*(player.glide?.09:.38))
   // 视点平滑跟随：水平方向跟得紧，上下方向慢一些，跳跃和台阶不会让画面一跳一跳
   if(!camLook||camLook.distanceTo(target)>6)camLook=target.clone()
   else if(dt>0){const kx=1-Math.exp(-dt*15),ky=1-Math.exp(-dt*(player.glide?5:8.5));camLook.x=mix(camLook.x,target.x,kx);camLook.z=mix(camLook.z,target.z,kx);camLook.y=mix(camLook.y,target.y,ky)}
   let look=camLook.clone()
   if(b)move(look,angle(pos,boss.pos),Math.min(3.1,dist(pos,boss.pos)*.46))
   const pitch=b?tilt+.15:room?clamp(tilt,.18,1.12):tilt+(player.glide?.165:0);const dest=move(look.clone(),yaw,dis*Math.cos(pitch));dest.y+=dis*Math.sin(pitch)
   if(room)room.camera?.(look,dest)
   else if(!b){
     for(const mesh of cutaway)mesh.visible=true
     cutaway=[]
     let lift=0,fit=1
     for(let o of nearObstacles(pos)){
       const dx=o.x-pos.x,dz=o.z-pos.z
       if(Math.abs(dx)>dis+o.r+1||Math.abs(dz)>dis+o.r+1)continue
       if(o.halfW){
         const at=wallHit(look,dest,o)
         if(at<1){
           if(at*dis<2.45&&o.mesh){for(const mesh of [o.mesh,o.trim])if(mesh){mesh.visible=false;cutaway.push(mesh)}}
           else fit=Math.min(fit,Math.max(.27,at-.025))
         }
         continue
       }
       const proj=dx*Math.sin(yaw)+dz*Math.cos(yaw),gap=Math.abs(dx*Math.cos(yaw)-dz*Math.sin(yaw))
       if(proj>0&&proj<dis+o.r&&gap<o.r+.75){
          const extra=(o.y||0)+(o.h||4)+.64-look.y
          if(extra>0)lift=Math.max(lift,Math.min(7.6,extra*dis/Math.max(1,proj)-dest.y+look.y)*clamp((o.r+.75-gap)/.97))
       }
     }
     camFit=fit<camFit?fit:mix(camFit,fit,1-Math.exp(-dt*9));dest.lerp(look,1-camFit)
     for(let i=1;i<5;i++){
       const t=i*.2,y=world.ground(mix(pos.x,dest.x,t),mix(pos.z,dest.z,t))
       lift=Math.max(lift,(y+.43-look.y)/t+look.y-dest.y)
     }
     camLift=mix(camLift,lift,1-Math.exp(-dt*(lift>camLift?12:6)))
     dest.y=Math.max(world.ground(dest.x,dest.z)+.89,dest.y+camLift)
   }
   camera.fov=(b?61:room?63:player.glide?65:54+camRun*6)-punch*2.4;camera.position.copy(dest)
   if(punch>0)camera.position.lerp(look,.045*punch)
   camera.lookAt(look)
   // 震屏用几组不同频率的正弦叠加，晃动连贯，不会每帧乱跳
   if(shake>0){const k=shake*.5,t=ticks*1.0;camera.position.x+=k*(Math.sin(t*47.3)+.6*Math.sin(t*83.1+1.3));camera.position.y+=k*(Math.sin(t*53.7+.7)+.5*Math.sin(t*91.9));camera.position.z+=k*.4*Math.sin(t*61.1+2.1)}
 }
 camera.updateProjectionMatrix();camera.updateMatrixWorld()
}
const projected=V()
function project(el,p,h,max=60){
 projected.copy(p);projected.y+=h;projected.project(camera)
 el.hidden=projected.z<0||projected.z>1||Math.abs(projected.x)>1.08||Math.abs(projected.y)>1.09||dist(P(),p)>max
 if(!el.hidden)el.style.transform='translate('+Math.round((projected.x+1)*innerWidth/2)+'px,'+Math.round((1-projected.y)*innerHeight/2)+'px) translate(-50%,-100%)'
}
function refresh(){
 let b=isMech()
 const ch=!b&&!room?foes.find(f=>f.kind==='chief'&&f.hp>0&&f.alert&&dist(f.pos,P())<45):null
 $('boss').hidden=!b&&!ch;$('boss').classList.toggle('field',!b&&!!ch);$('radar').hidden=b;$('formKey').hidden=!b;document.querySelector('[data-key=f]').hidden=!b
 $('where').textContent=room?room.entry.name:fmt(level)+' · '+(!b&&field.area?field.area.place:c.land);$('jewels').textContent='✦ '+jewels()+'/21'
 $('task').textContent=tip(goal())+(player.flame>0&&!room&&!b?'　·　剑火 '+Math.ceil(player.flame)+' 秒':'')+(!room&&!b&&buffText(player)?'　·　'+buffText(player):'');$('task2').textContent=room?(touch?'点右上角地图看平面图':'E 调查　·　M 平面图'):b?(state==='heart'?tip('按住 K')+'　'+Math.round(clamp(protect/2)*100)+'%':(touch?'变身　':'F 变身　')+(formCd?Math.ceil(formCd)+' 秒':'就绪')):'守卫 '+data.defeated.length+'/2　·　'+(data.solved?'机关已解':'解开中央机关')
 $('health').textContent=Math.ceil(player.hp)+' / '+player.cap
 $('hp').style.width=100*player.hp/player.cap+'%';$('stam').style.width=player.st+'%';$('ult').firstChild.style.width=player.en+'%'
 $('skill').textContent=player.en>=100?'绝技就绪':'绝技';$('skill').classList.toggle('ready',player.en>=100)
 document.querySelector('[data-key=q]').classList.toggle('gold',player.en>=100)
 $('logKey').hidden=b
 if(b){
   $('mealCount').textContent=field.bag.meal;$('rkey').textContent='跳跃'
   $('bossname').textContent=state==='heart'?'被囚禁的善心':c.boss
   $('bhp').style.width=(state==='heart'?clamp(protect/2):boss.hp/boss.cap)*100+'%'
   $('warning').textContent=state==='heart'?dist(P(),boss.pos)<6.4?'持续防御，守护善心':'靠近善心，停止攻击':boss.stun?'破绽！':boss.action?.title||''
 }else if(room){room.hud.paint();room.paint?.()}else {field.paint();sky.hud(worldTime)}
 if(ch){$('bossname').textContent=ch.title;$('bhp').style.width=ch.hp/ch.cap*100+'%';$('warning').textContent=ch.stun>0?'破绽！':ch.action?.title||''}
 const opt=nearest();$('prompt').hidden=!opt
 if(opt&&opt.text!==current)$('prompt').innerHTML='<kbd>E</kbd>'+opt.text
 current=opt?.text
 for(let q of labels)if(!b&&!room)project(q.el,q.at,q.h,q.near);else q.el.hidden=true
 if(!lockMark)lockMark=label('<b>◈</b>','lock')
 if(lock&&!room&&!b)project(lockMark,lock.pos,3.3,30);else lockMark.hidden=true
 if(!room)for(let f of foes){
   if(f.big)continue
   const txt=f.hp<=0||f.dormant?'':f.shout>0?'!':f.sleep?'Zz':!f.alert&&f.sus>.2?'?':''
   if(txt&&!f.mark)f.mark=label('<b></b>','foe-mark')
   if(f.mark){if(!txt||b)f.mark.hidden=true;else{if(f.mark.textContent!==txt)f.mark.firstChild.textContent=txt;f.mark.className='label foe-mark'+(txt==='!'?' hot':'');project(f.mark,f.pos,3.4,32)}}
 }
 if(!room)for(let f of foes)if(f.m&&f.hp>0&&!f.dormant){project(f.m,f.pos,2.89,17);f.m.firstChild.style.width=f.hp/f.cap*100+'%'}
}

function tick(dt){
 ticks+=dt
 if(view==='loading'||!world)return
 if(view==='reveal')return cinematic(dt)
 if(view==='fly')return flyStep(dt)
 if(state==='title'){
   worldTime+=dt;world.update(dt,worldTime);hero.update(dt,'idle',0,worldTime);mech.update(dt,'idle',0,worldTime);effects.update(dt,project);cameraStep(dt);return
 }
 if(!playing())return
 if(hot.has('arrowleft')||hot.has('arrowright')){yaw+=dt*(hot.has('arrowleft')?1:-1)*2.3;lastDrag=ticks}
 if(hot.has('arrowup')||hot.has('arrowdown')){tilt=clamp(tilt+dt*(hot.has('arrowdown')?1:-1),-.04,.93);lastDrag=ticks}
 punch=reduce(punch,dt*4.5)
 if(hitStop>0){hitStop-=dt;shake=reduce(shake,dt*.8);cameraStep(0);return}
 shake=reduce(shake,dt*1.5);flashT=reduce(flashT,dt*1.42);$('flash').style.opacity=flashT
 if(room){
   worldTime+=dt;updatePlayer(dt)
   if(playing())room.update?.(dt,worldTime)
   if(!playing())return
   cameraStep(dt);effects.update(dt,project)
   if((toastT-=dt)<=0)$('toast').hidden=true
   if((bannerT-=dt)<=0)$('announce').hidden=true
   refresh();pressed.clear();return
 }
 worldTime+=dt;world.update(dt,worldTime,P());if(!isMech()){sky.update(dt,worldTime);field.update(dt,worldTime);fire?.update(dt,worldTime);bands?.update(dt);boulders?.update(dt);weather?.update(dt);trial?.update(dt,P());env?.update(dt);spirits?.update(dt,worldTime);lair?.update(dt)
  for(const k of ['mighty','swift'])if(player[k]>0)player[k]=Math.max(0,player[k]-dt)}puzzle?.update(dt,worldTime)
 scorch.time.value=worldTime;scorch.cloud.value=clamp((world.sun?.().day??1)*1.4-.3)
 {const sn=world.sun?.();if(sn)scorch.sun.value.set(sn.dir.x,sn.dir.y,sn.dir.z,clamp(sn.day*1.3))}
 if(!playing())return
 if(!isMech())npc.update(dt,'idle',0,worldTime)
 for(let q of chests){q.pos.y=1+.22*Math.sin(worldTime*2+q.i);q.obj.rotation.y=worldTime*1.6}
 if(!ending)updatePlayer(dt)
 if(!playing())return
 updateFoes(dt);shade.update(P(),data.hour);cameraStep(dt);effects.update(dt,project)
 if(ending){wonTime-=dt;if(wonTime<=0){triumph();return}}
 if(!playing())return
 if((toastT-=dt)<=0)$('toast').hidden=true
 if((bannerT-=dt)<=0)$('announce').hidden=true
 refresh();pressed.clear()
}
function look(){
 const sun=world?.sun?.()
 return {sun:sun?.dir,day:sun?.day??1,mode:room?(['cave','dungeon','trial'].includes(room.entry.kind)?'depths':'indoor'):isMech()?'arena':'field',heat:(fire?.heat||0)*.8}
}
function mood(){
 if(state==='title'||!world)return {mode:'title'}
 const p=P(),sun=world.sun?.()
 if(room)return {mode:['cave','dungeon','trial'].includes(room.entry.kind)?'depths':'indoor',dungeon:room.entry.kind==='dungeon'}
 if(isMech())return {mode:'arena'}
 const combat=foes.some(f=>f.hp>0&&!f.dormant&&!f.big&&f.alert&&dist(f.pos,p)<20)
 const h=data.hour??12
 return {mode:'field',combat,town:!!field?.area,night:h<5.6||h>19.4,glide:player.glide,alt:player.jump||0,speed:player.glide?16:0,wet:sun?.wet||0,fire:fire?.heat||0}
}
let struggle=0
function frame(){
 requestAnimationFrame(frame)
 const d=clock.getDelta()
 if(view==='loading'||document.hidden){frame.rest=null;return}
 sound.update(Math.min(.1,d),mood())
 if(!playing()&&state!=='title'&&view!=='talk'&&view!=='panel'&&view!=='reveal'&&view!=='fly'&&view!=='memory')return
 if(frame.rest&&frame.rest===view&&view!=='reveal'&&view!=='fly'&&state!=='title'&&!playing())return
 frame.rest=view
 slowmo=reduce(slowmo,d)
 tick(Math.min(.058,d)*(slowmo>0?.32:1))
 post.render(scene,camera,look())
 if((view==='title'||playing())&&d<.3){frames++;tally+=d;if(tally>2){
  if(phone&&frames/tally<26&&ratio<=.75&&post.enabled&&++struggle>1)post.toggle(false)
  if(frames/tally<33&&ratio>.69){ratio=Math.max(.67,ratio*.84);resize()}
  else if(frames/tally>56&&ratio<Math.min(devicePixelRatio,1.4)){ratio=Math.min(ratio+.09,devicePixelRatio);resize()}
  tally=frames=0
 }}
}
function toggleLock(){
 if(lock){lock=null;return}
 if(room||isMech())return
 const live=foes.filter(f=>f.hp>0&&!f.dormant&&dist(f.pos,P())<20).sort((a,b)=>dist(a.pos,P())-dist(b.pos,P()))
 lock=live[0]||null
 if(lock){sound.sfx('switch');lastDrag=-10}else say('附近没有可以锁定的敌人',1.2)
}
function keyOn(k){
 if(view==='reveal'){if(['space','enter','e','escape'].includes(k))finishSummon();return}
 if(view==='fly'){if(['space','enter','e','escape'].includes(k))endFly();return}
 if(view==='memory'){if(['space','enter','e','escape'].includes(k))closeMemory();return}
 if(view==='panel'&&room&&['m','l'].includes(k)&&$('panel').classList.contains('blueprint'))return pending?.()
 if(view==='panel'&&$('panel').classList.contains('atlas')&&['m','l'].includes(k)){
    const tab=k==='l'?'journal':'map'
    const b=$('panel').querySelector('[data-at="'+tab+'"]')
    if(b?.classList.contains('on'))pending?.()
    else b?.click()
    return
 }
 if(k==='escape'){if(playing())pause();else if(view==='panel')pending?.();else if(view==='talk')nextTalk?.();return}
 if(view==='title'&&k==='enter'){$('start').click();return}
 if(view==='talk'&&['e','space','enter'].includes(k)){nextTalk?.();return}
 if(view==='panel'&&k==='enter'){$('panel').querySelector('.actions button')?.click();return}
 if(!playing()||ending)return
 if(room&&['m','l'].includes(k))return room.hud.open()
 if(k==='m')return isMech()?showMap():field.atlas.map()
 if(k==='l'&&!isMech())return field.atlas.journal()
 if(k==='t'){field.useFood();return}
 if(k==='h')return hint()
 if(k==='tab'){toggleLock();return}
 if(k==='e')return interact()
 hot.add(k);pressed.add(k)
}
const code=e=>e.code.toLowerCase().replace('key','').replace(/^shift(left|right)$/,'shift')
addEventListener('keydown',e=>{
 if(e.ctrlKey||e.altKey||e.metaKey||e.code.startsWith('F')&&e.code!=='KeyF')return
 if(['Enter','Space','Tab'].includes(e.code))e.preventDefault()
 if(!e.repeat){sound.unlock();keyOn(code(e))}
})
addEventListener('keyup',e=>hot.delete(code(e)))
addEventListener('blur',()=>{resetKeys();if(playing())pause()})
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(playing())pause();if(view!=='loading'&&state!=='title')upload(true)}})
document.addEventListener('pointerdown',()=>sound.unlock(),true)
let drag
canvas.oncontextmenu=e=>e.preventDefault()
canvas.onpointerdown=e=>{
 if(!playing())return
 canvas.setPointerCapture(e.pointerId)
 if(e.button===2){keyOn('k');return}
 if(e.button===1){toggleLock();return}
 drag={id:e.pointerId,x:e.clientX,y:e.clientY,total:0}
}
canvas.onpointermove=e=>{
 if(!playing()||e.pointerId!==drag?.id)return
 let dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.x+=dx;drag.y+=dy
 drag.total+=Math.abs(dx)+Math.abs(dy)
 if(drag.total>3){yaw-=dx*.006;tilt=clamp(tilt+dy*.004,-.04,.93);lastDrag=ticks}
}
canvas.onpointerup=e=>{
 if(e.button===2)hot.delete('k')
 if(e.pointerId===drag?.id){
  if(drag.total<6&&e.button===0&&e.pointerType!=='touch'&&playing())pressed.add('j')
  drag=null
 }
}
canvas.onpointercancel=()=>{hot.delete('k');drag=null}
canvas.onwheel=e=>{zoom=clamp(zoom+e.deltaY*.0007,.72,1.6)}
for(const b of document.querySelectorAll('[data-key]')){
  const k=b.dataset.key
  b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);keyOn(k)}
  b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>hot.delete(k)
}
let pad=$('pad'),padId=null
pad.onpointerdown=e=>{padId=e.pointerId;pad.setPointerCapture(padId);pad.onpointermove(e)}
pad.onpointermove=e=>{
 if(e.pointerId!==padId)return
 let r=pad.getBoundingClientRect(),dx=e.clientX-r.left-r.width*.5,dy=e.clientY-r.top-r.height*.5,v=Math.max(36,Math.hypot(dx,dy))
 stick.x=dx/v;stick.y=dy/v;pad.firstElementChild.style.transform='translate('+stick.x*32+'px,'+stick.y*32+'px)'
}
pad.onpointercancel=pad.onpointerup=()=>{padId=null;stick.x=stick.y=0;pad.firstElementChild.style.transform=''}
if(__TEST__)globalThis.lab={ranks,upload,journeyScore,touchText:tip,get snapshot(){return {level,view,state,data,hp:player.hp,foes:foes.map(f=>[f.hp,f.pos.x,f.pos.z]),p:[P().x,P().z],task:goal(),points:puzzle?.points}},tick,prepare,load,interact,nearest,keyOn,view(a,b){yaw=a;tilt=b;lastDrag=ticks},up:k=>hot.delete(k),set(x,z){land(V(x,floorAt(x,z),z))},enter:openRoom,exit:()=>closeRoom(),draw(){cameraStep(.06);refresh();renderer.render(scene,camera)},get raw(){return {lair,spirits,env,clock:()=>worldTime,trial,flurry,bands,boulders,weather,fire,post,sound,lock,room,chests,foes,player,boss,world,puzzle,hero,mech,field,sky,scene,renderer,camera}}}
if(touch)document.documentElement.classList.add('touch')
if(TOY){document.documentElement.classList.add('toy');cloudReady=restore().finally(()=>{cloudReady=null});watch(()=>upload(true))}
title();frame()




