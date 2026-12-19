import {crossings} from './crossings.js'
import {wildlife} from './wildlife.js'
import {windRun} from './windrun.js'
import * as T from 'three'
import {sites} from './sites.js'
import {villagers} from './villagers.js'
import {makeDevice,makeParcel,makeChest} from './relics.js'
import {createAtlas} from './atlas.js'
import {locals} from './locals.js'
const ep=__EPISODES__,PI=Math.PI,TAU=2*PI
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const topics=['风纹盘','回响钟','星灯阵']
const guideNames=['守林人','旅店老板','驿站厨师','巡山人','采药人','行脚商']
const compass=['东','东南','南','西南','西','西北','北','东北']
const bearing=(s,p)=>compass[(Math.round(Math.atan2(p.z-s.z,p.x-s.x)/PI*4)+8)%8]
export function beginRecords(data,l){
 data.atlas??={};data.pack??={meal:3,fruit:3,herb:1,seals:0,wind:0}
 data.atlas[l]??={visited:[],read:[],opened:[],devices:[],quests:{},picked:[],flags:[],notes:[],track:null,spawn:-1}
 const log=data.atlas[l]
 if(!log.expanded){if(log.track?.pin)log.track=null;log.expanded=true}
 log.shrines??=[];log.entered??=[]
 return log
}
export async function expedition(scene,level,world,data,api){
 const {actor,say,sound,modal,resume,talk,save,announce,player,P,spawn,project,label}=api
 const rec=beginRecords(data,level),bag=data.pack,ground=world.ground
 const at=(x,z)=>new T.Vector3(x,ground(x,z),z)
 const crews=[],loot=[],devices=[],parcels=[],markers=[],blocks=[],todos=[],yards=[],bushes=[],fights=[]
 const localsRoot=locals(scene,level), seen=i=>rec.visited.includes(i)
 const posts=sites[level].map((s,i)=>({...s,...villagers[level][i],place:s.name,episode:ep[s.ep-1],y:ground(s.x,s.z),i}))
 const status=i=>rec.quests[i]||0
 const remember=(arr,i)=>{if(!arr.includes(i)){arr.push(i);save()}}
 const pin=(pos,text,style='',range=16,h=2.5)=>{
   const el=label('<span>'+text+'</span>',style);markers.push({pos,el,range,h});el.hidden=true;return el
 }
 function mark(p,r){blocks.push({x:p.x,z:p.z,r})}
 function openSpot(s,start,min=18,max=29){
    let best,score=-Infinity
    for(let i=0;i<112;i++){
       const a=start+i*2.39996,r=min+(max-min)*((i*19)%53)/53
       const x=s.x+r*Math.cos(a),z=s.z+r*Math.sin(a)
       if(Math.hypot(x,z)>610)continue
       const p=at(x,z)
       let d=7
       for(const q of world.obstacles)if(Math.abs(x-q.x)<q.r+8&&Math.abs(z-q.z)<q.r+8)d=Math.min(d,dist(q,p)-q.r)
       for(const q of world.doors||[])if(Math.abs(x-q.x)<7)d=Math.min(d,dist(q,p)-3.3)
       for(const q of blocks)d=Math.min(d,dist(q,p)-q.r)
       for(const q of bushes)d=Math.min(d,dist(q.pos,p)-3)
       const slope=Math.max(...[[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dz])=>Math.abs(ground(x+dx,z+dz)-p.y)))
       const val=Math.min(d,2.8)*3-Math.abs(Math.sin(.5*(a-start)))*2-slope*3
       if(val>score){best=p;score=val}
    }
    return best||at(s.x+6,s.z)
 }
 function stash(pos,i,rare,lock=-1){
    const opened=rec.opened.includes(i)
    const chest=makeChest(scene,pos.x,pos.y,pos.z,opened,rare)
    const box={pos,i,chest,lock,rare}
    loot.push(box);mark(pos,.76)
    box.open=()=>{
      if(rec.opened.includes(i))return
      if(lock>=0&&!rec.devices.includes(lock)){say('金锁连着附近的'+topics[lock]+'，先解开机关');return}
      remember(rec.opened,i);chest.unlock();sound.sfx('win');api.fx.burst(pos.clone().add(new T.Vector3(0,.8,0)),0xffd467,28)
      if(rare){bag.wind++;bag.meal+=2;announce('风之羽　+1','飞行耗力降低　·　饭团 +2',2)}else{
        bag.meal++;bag.fruit+=2;bag.herb++;say('找到隐蔽宝箱　·　饭团 +1　野果 +2　药草 +1')
      }
      if(rec.track?.box===i)rec.track=null
      save()
    }
    return box
 }
 function track(t){rec.track=t;save()}
 function goalFor(i){
   const home=posts[i],q=home.task,d=posts[q.dest]
   if(!status(i)||status(i)===2)return {pos:home.pos,text:(status(i)?'交付 · ':'委托 · ')+home.name,place:home.place}
   const p=q.kind==='device'?devices[(d.i-1)/2].center:q.kind==='deliver'?d.pos:q.kind==='fight'?home.foe.pos:home.parcel.pos
   return {pos:p,text:q.item,place:d.place}
 }
 function advance(s){
    if(status(s.i)!==1)return
    rec.quests[s.i]=2
    if(s.parcel){s.parcel.item.dispose();s.parcel.gone=true}
    track({job:s.i})
    say('已办妥 · 回到'+s.place+'向'+s.name+'交付',4.2)
    sound.sfx('ok')
 }
 function finish(s){
    rec.quests[s.i]=3;bag.seals++;bag.meal++;bag.herb++
    if(rec.track?.job===s.i)track(null)
    save();resume();sound.sfx('win');announce('委托完成 · '+s.task.title,'善心印 +1　饭团 +1　药草 +1')
 }
 function accept(s){
    const q=s.task;rec.quests[s.i]=1;track({job:s.i})
    if(s.foe){s.foe.dormant=false;s.foe.body.root.visible=true}
    resume()
    if(q.kind==='device'&&rec.devices.includes((q.dest-1)/2))advance(s)
    else say('已接委托 · '+q.title+'　跟随金色路标',4)
 }
 function deliver(s){
   const target=posts.find(p=>p.task?.kind==='deliver'&&p.task.dest===s.i&&status(p.i)===1)
   if(!target)return false
   talk(s.name,s.id,target.task.arrive,'回去报信',()=>{resume();advance(target)})
   return true
 }
 function chat(s){
   if(deliver(s))return
   const i=s.i,q=s.task,first=!rec.read.includes(i)
   remember(rec.read,i)
   if(!q||status(i)===3)return talk(s.name,s.id,first?s.hello:s.after,'告辞')
   if(status(i)===2)return talk(s.name,s.id,q.end,'领取报酬',()=>finish(s))
   const ask=()=>modal('<small>'+s.place+'　/　'+s.name+'</small><h2>'+q.title+'</h2><p>'+q.ask+'</p><p class="golden">报酬　善心印 · 饭团 · 药草</p>',[[status(i)?'追踪这条委托':'接下委托',()=>status(i)?(track({job:i}),resume()):accept(s),true],['稍后再来',resume]],resume)
   if(first)talk(s.name,s.id,s.hello,'听听委托',ask);else ask()
 }
 function investigate(s){
    const q=s.task
    if(q.kind==='quiz'){
       const question=()=>modal('<small>'+posts[q.dest].place+'　·　石碑</small><h2>'+q.title+'</h2><p>'+q.arrive+'</p>',
          [...q.answers.map((ans,i)=>[ans,()=>{
            if(q.right===i){resume();advance(s)}
            else{sound.sfx('bad');modal('<small>碑文没有回应</small><p>'+q.ask+'</p>',[['再想想',question,true],['离开',resume]],resume)}
          }]),['离开',resume]],resume)
       return question()
    }
    talk(s.name,s.id,q.arrive,'收好'+q.item,()=>{resume();advance(s)})
 }
 const boxesByPlace=[];let trial=null
 const spawnTravel=(s)=>at(s.x-4.25,s.z+5.5)
 const far=(s)=>at(s.x+5.5,s.z+4)
 // Position people off the through roads. Everything in the settlement core is on its plateau.
 await Promise.all(posts.map(async s=>{
    const h=['C69','C53'].includes(s.id)?2.86:s.id==='C10'?1.83:1.75+(s.i%3)*.105
    const a=await actor(s.id,h,s.x-4.25,s.z+2.9,.45)
    a.root.position.y=s.y;s.pos=a.root.position;s.body=a
    s.badge=pin(s.pos,s.name,'town-person',23,h+.45)
    mark(s.pos,.72)
 }))
 for(const s of posts){
    const {i,x,y,z}=s
    s.guest=localsRoot.resident(s,guideNames[i]);s.guestLabel=pin(s.guest.position,guideNames[i],'host',10,2.05)
    localsRoot.sign(s)
    s.camp=at(x+4.5,z+5.7)
    localsRoot.camp(s.camp)
    mark(s.camp,.61)
    const g=at(x+5.9,z-3.8)
    if(i%2){
       const n=(i-1)/2
       const group=makeDevice(scene,s,level,n,rec.devices.includes(n),{
          player:P,sfx:sound.sfx,chime:sound.chime,say,solve:()=>{
            if(rec.devices.includes(n))return
            remember(rec.devices,n);sound.sfx('win')
            for(let a of todos)if(a.task.kind==='device'&&a.task.dest===i)advance(a)
            if(rec.track?.device===n)track({box:6+n})
            announce('金锁开启','到'+s.place+'机关东侧开宝箱')
          }
       })
       for(const p of group.points){p.y=y;mark(p,.8)}
       devices.push({center:at(x,z-4),s,n,group})
       stash(g,6+n,true,n)
    }
    const where=openSpot(s,(i*1.85+level)*1.2,38,66)
    boxesByPlace.push(stash(where,i,false))
    for(let j=0;j<3;j++){
       const pos=openSpot(s,2.13*j+.75*level,21,53);let k=i*3+j
       if(!rec.picked.includes(k))bushes.push({pos,k,herb:j===1,model:localsRoot.bush(pos,j===1)})
    }
    if(s.task)todos.push(s)
 }
 for(const s of todos){
    const q=s.task,other=posts[q.dest]
    if(q.kind==='fight'){
       const v=at(other.x-7.5,other.z-.65)
       if(status(s.i)<2){
           s.foe=await spawn(v,10+s.i,true)
           s.foe.dormant=!status(s.i);s.foe.body.root.visible=!s.foe.dormant
           fights.push(s)
       }
    }else if(['find','quiz'].includes(q.kind)&&status(s.i)<2){
       let pos=at(other.x+7.44,other.z+.8)
       if(parcels.some(z=>dist(z.pos,pos)<3))pos=at(other.x-7.5,other.z-2.7)
       const p={s,pos,item:makeParcel(scene,pos.x,pos.y,pos.z)}
       s.parcel=p;parcels.push(p)
    }
 }
 const peaks=(world.peaks||[]).slice(0,3).map((p,i)=>{
    const pos=at(p.x,p.z)
    const box=stash(openSpot(pos,1.65*i+level,3.5,9),9+i,true)
    localsRoot.current(pos)
    return {pos,box}
 })
 const camps=[]
 for(const [i,road] of world.roads.filter(r=>r.style==='spoke').filter((_,j)=>[1,2,5].includes(j)).entries()){
    const [x,z]=road.line[Math.round((road.line.length-1)*.61)]
    const p=openSpot(at(x,z),Math.atan2(z,x)+PI/2,2.5,5.4)
    const model=localsRoot.jar(p),guardian=rec.flags.includes(i)?null:await spawn(at(x,z),21+i,true)
    if(guardian){guardian.camp=i;guardian.hp=guardian.cap=72+level*6}
    const site={pos:p,guardian,i,model,cool:0}
    camps.push(site)
    mark(p,.58)
    site.marker=pin(p,'J · 击破风罐','host',11,1.95)
 }
 function gust(p,range){
    for(let c of camps)if(c.cool<=0&&dist(c.pos,p)<range&&Math.abs(c.pos.y-p.y)<3){
       c.cool=19;c.model.vessel.visible=false;c.model.wind.visible=true
       api.fx.wave(c.pos,0xacfaff,7.7,.52)
       api.fx.burst(c.pos.clone().add(new T.Vector3(0,.54,0)),0x9cfff7,36,1.82)
       for(let f of api.foes())if(!f.dormant&&f.hp>0&&dist(f.pos,c.pos)<8.7){
          api.hit(f,54,true);f.stun=2;f.action=null
       }
       say('风罐击破 · 气流持续 12 秒，按 R 乘风',2.6)
    }
 }
 function taskTarget(){
    if(trial?.active)return trial.target
    const t=rec.track
    if(t?.door){const q=paths.entrances.find(q=>q.id===t.door);if(q)return {pos:q,text:q.name}}
    if(t?.job!=null){
      const s=posts[t.job]
      if(s?.task&&status(s.i)<3)return goalFor(s.i)
    }
    if(t?.device!=null&&!rec.devices.includes(t.device))return {pos:devices[t.device].center,text:topics[t.device]}
    if(t?.box!=null&&!rec.opened.includes(t.box))return {pos:loot.find(b=>b.i===t.box).pos,text:'金纹宝箱'}
    if(t?.town!=null)return {pos:posts[t.town].pos,text:posts[t.town].place}
    if(t?.pin)return {pos:at(t.pin[0],t.pin[1]),text:t.name||'我的标记'}
    return api.mainTarget()
 }
 function hostTalk(s){
    let box=boxesByPlace[s.i],p=box.pos
    const tea=rec.opened.includes(s.i)?'村里的宝箱你已经找到了，往高处去吧。看到空中盘旋的白羽了吗？那边的风可以把你举起来。':
    '我在村子'+bearing(s,p)+'面见过一只木箱，离这里大概'+Math.round(dist(s,p)/5)*5+'米。试试绕到屋后，别只顾着赶路。'
    modal('<small>'+s.place+' · '+guideNames[s.i]+'</small><h2>旅途小歇</h2><p>'+tea+'</p><p>日出时分可以看清山脊，天黑了循灯光找路。</p>',[['补给与休息',()=>camp(s),true],['告辞',resume]],resume)
 }
 function camp(s){
    const buttons=[
     ['烹煮饭团',()=>{if(bag.fruit>=2&&bag.herb){bag.fruit-=2;bag.herb--;bag.meal+=2;sound.sfx('ok');save();camp(s,'煮好了两份饭团')}else camp(s,'材料不足，还需野果 2 枚、药草 1 株。村边可以采集。')},true],
     ['休息至早晨',()=>rest(8)],['休息至夜晚',()=>rest(20)],['离开',resume]]
    function rest(h){api.rest(h);rec.spawn=s.i;save();resume();say('气力恢复，已在'+s.place+'记下归途')}
    modal('<small>'+s.place+'　/　野营</small><h2>炉火旁</h2><p>'+(arguments[1]||'两枚野果加一株药草可以煮两份饭团。休息可以回复全部体力与生命。')+'</p><p>野果 '+bag.fruit+'　·　药草 '+bag.herb+'　·　饭团 '+bag.meal+'</p>',buttons,resume)
 }
 function nearbyDevice(){
    return devices.find(d=>!rec.devices.includes(d.n)&&dist(P(),d.center)<9)
 }
 function near(add){
    const p=P()
    if(p.y-ground(p.x,p.z)>2.6)return
    trial?.near(add);paths.near(add)
    for(const s of posts)if(dist(p,s)<17){
       add(s.pos,'与'+s.name+'交谈',()=>chat(s),3.15)
       add(s.guest.position,'打听附近的宝物',()=>hostTalk(s),2.45,1.5)
       add(s.camp,'生火做饭 · 休息',()=>camp(s),2.42)
    }
    for(const b of bushes)if(b.model.visible)add(b.pos,b.herb?'采集药草':'采摘野果',()=>{
       b.model.visible=false;bag[b.herb?'herb':'fruit']+=1;remember(rec.picked,b.k);sound.sfx('switch');say(b.herb?'获得药草 × 1':'获得野果 × 1')
    },2.45)
    for(const q of loot)if(!rec.opened.includes(q.i))add(q.pos,q.rare?'查看金纹宝箱':'打开隐蔽宝箱',q.open,2.7)
    for(const d of devices)d.group.points.forEach((q,i)=>{if(q.active!==false&&!rec.devices.includes(d.n))add(q,q.label,()=>d.group.interact(i),2.62)})
    for(const q of parcels)if(!q.gone&&status(q.s.i)===1)add(q.pos,'调查 · '+q.s.task.item,()=>investigate(q.s),2.6)
 }

 function travel(i){
    if(i>=0&&!seen(i))return
    if(!api.canTravel())return
    rec.spawn=i;track(null)
    api.land(i<0?at(0,18):spawnTravel(posts[i]))
    resume();api.fade();sound.sfx('ok');announce(i<0?'中央广场':posts[i].place,'驿道 · 已抵达',1.55)
 }
 function useFood(){
   if(!bag.meal)return say('饭团用完了，到村庄的营火旁做饭')
   if(player.hp>=player.cap)return say('生命已满')
   player.hp=Math.min(player.cap,player.hp+45);bag.meal--;sound.sfx('ok');save();say('生命 +45　·　余下 '+bag.meal+' 份饭团')
 }
 let region=null
 function update(dt,t){
   const p=P()
   for(const c of camps){
      c.cool=Math.max(0,c.cool-dt)
      c.model.vessel.visible=!c.cool&&dist(c.pos,p)<57
      c.model.wind.visible=c.cool>7
      c.marker.firstChild.textContent=c.cool>7?'气流 · '+Math.ceil(c.cool-7)+' s':c.cool?'蓄风中':'J · 击破风罐'
      if(c.guardian&&c.guardian.hp===0&&!rec.flags.includes(c.i)){
          bag.meal+=2;bag.herb+=1;remember(rec.flags,c.i);sound.sfx('win')
          announce('路障解除 · '+rec.flags.length+' / 3','夺回补给　饭团 +2　药草 +1',1.75)
      }
      if(rec.flags.includes(c.i))c.model.marker.visible=false
   }
   trial?.update(dt,t);paths.update(dt,t)
   wildlifeGroup.update(dt,t,p,api.time())
   region=posts.find(s=>dist(p,s)<55)
   if(region&&!seen(region.i)){
     remember(rec.visited,region.i);rec.spawn=region.i;save();sound.sfx('ok')
     announce(region.place,'第 '+region.ep+' 话　·　'+region.episode.name+'　/　已解锁传送')
   }
   if(rec.track?.town!=null&&dist(p,posts[rec.track.town].pos)<4)track(null)
   if(rec.track?.pin&&dist(p,taskTarget().pos)<3.5)track(null)
   localsRoot.update(dt,t,p,api.time())
   for(let s of posts){
      const a=s.body,d=dist(p,s.pos)
      a.root.visible=d<54
      if(d<54){
         if(d<6)a.root.rotation.y=Math.atan2(p.x-s.pos.x,p.z-s.pos.z)
         a.update(dt,'idle',0,t+s.i)
      }
      const q=s.task,st=status(s.i)
      const text=(q?st===2?'◆ 交付 · ':st===0?'！ ':st===1?'◇ ':'' : '')+s.name
      if(s.badge.firstChild.textContent!==text)s.badge.firstChild.textContent=text
   }
   for(let b of loot)if(dist(p,b.pos)<42)b.chest.update(dt,t)
   for(let a of parcels)if(!a.gone)a.item.update(dt,t)
   for(let d of devices)if(dist(p,d.center)<56)d.group.update(dt,t)
   for(let a of fights)if(status(a.i)===1&&a.foe.hp<=0)advance(a)
 }
 function paint(){
   for(let q of markers)project(q.el,q.pos,q.h,q.range)
   atlas.hud();trial?.paint();paths.paint()
 }
 function hide(){for(let q of markers)q.el.hidden=true;atlas.hide();trial?.hide();paths.hide()}
 function dispose(){
   for(let d of devices)d.group.dispose()
   for(let b of loot)b.chest.dispose()
   for(let p of parcels)if(!p.gone)p.item.dispose()
   trial?.dispose();trial=null;paths.dispose();wildlifeGroup.dispose()
   localsRoot.dispose();hide()
 }
 function draft(p){if(trial?.active)return false;return camps.some(c=>c.cool>7&&dist(c.pos,p)<3.6&&p.y<c.pos.y+18)|| [...peaks.map(q=>q.pos),...localsRoot.vents].some(q=>dist(q,p)<3.5&&p.y<q.y+39)}
 function hint(){
   const d=nearbyDevice()
   if(d){modal('<small>'+d.s.place+' · '+topics[d.n]+'</small><h2>'+d.group.objective()+'</h2><p>'+d.group.hint()+'</p>',[['再试一次',resume,true]],resume);return true}
   if(rec.track?.job!=null){atlas.journal();return true}
 }
 const self={camps,gust,posts,rec,bag,level,data,todos,devices,loot,parcels,bushes,peaks,markers,blocks,status,goalFor,taskTarget,travel,track,near,update,paint,dispose,hide,useFood,draft,hint,nearbyDevice,topics,ground,world,episodes:ep,
   get area(){return region},
   get spawn(){return rec.spawn<0?at(0,18):spawnTravel(posts[rec.spawn])},
   get vents(){return localsRoot.vents}}
 const paths=crossings(scene,self,api,localsRoot)
 self.entrances=paths.entrances;self.routes=paths.routes
 const wildlifeGroup=wildlife(scene,world,level,self)
 const atlas=createAtlas(self,api)
 const top=world.peaks[3]
 if(top)localsRoot.current(at(top.x,top.z))
 trial=windRun(scene,self,api);self.trial=trial
 return Object.assign(self,{atlas})
}



