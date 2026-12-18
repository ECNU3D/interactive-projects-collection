import {makePlan,depthNames,palette} from './depths-plan.js'
import {grotto,V} from './depths-art.js'
import {makeChest} from './relics.js'
export {depthNames}
const keys='甲乙丙'
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const relics=['狮鬃琥珀','虹蕾种子','古代剑穗','月光碎镜','白虎轴芯','银狼鳞片','圣龙玉环']
const tomes=[
 ['把重心拉回山腹，岩层就不会再往下沉。','狮山下的齿轮失衡了。取六星之重，腾出一只空盘。'],
 ['先让花朵感到温暖，再把火送回树根。','最早听见春雷的是种子，接着舒展叶子，最后才是花。'],
 ['水从东面的砂岩缝里来，剑尖随水指向南方。','万年前的剑客把路留在剑上。先寻北极，背朝夕阳，再面向落日。'],
 ['月有两面，唯有乙镜映出真正的月光。','幻影越多，记忆越远。三面镜中只应留下丙镜。'],
 ['蒸汽从右向左传。先校右边的刻度，再往回调。','值夜工人把校准数字锁进了编号。从左到右，零、一、二。'],
 ['退潮后听见的并非风声，那是黄鲸的呼吸。','蓝星落下时不要挥剑。静候海潮退去，用守护回应守护。'],
 ['圣龙妃把善心分藏在两盏长明灯里。','勾玉有了光，仍不能自己回家。把善心一颗颗带回碑前。']
]
function puzzle(level,large,st,api){
 const n=large?3:2,values=st.values,mask=large?[3,6,1]:[1,3]
 const score=()=>values.reduce((s,v,i)=>s+(1<<i)*v,0)
 const tune=large?[2,0,1]:[1,0],orients=large?[0,1,3]:[1,2],cardinal='北东南西'
 const names=large?['叶片','花蕾','种子']:['树根','花朵']
 const clock=large?[0,1,2]:[0,1],number=large?6:3,moon=large?4:2
 const marks=fn=>values.map((v,i)=>keys[i]+fn(v,i)).join(' ')
 const count=()=>values.filter(Boolean).length
 const goal=['',
   ()=> '天秤 · '+score()+' / '+number+' 星',
   ()=> '唤醒火种 · '+count()+' / '+n,
   ()=> marks(v=>'朝'+cardinal[v]),
   ()=> '只留下'+keys[n-1]+'镜 · '+marks(v=>v?'亮':'暗'),
   ()=> marks(v=>' '+v)+'　→ '+clock.join(''),
   ()=> '祈潮 · '+count()+' / '+n,
   ()=> st.carried!==-1?'携善心回入口石碑':'送归善心 · '+count()+' / '+n
 ][level]
 const hint=['',
   '甲盘重一星，乙盘重两星'+(large?'，丙盘重四星':'')+'。按 E 放上或取下砝码，凑到 '+number+' 星即可。',
   '火种会记住次序。依次点燃'+tune.map(i=>keys[i]+'台的'+names[i]).join('、')+'。若熄灭，回到第一个火种再试。',
   '每按一次 E，剑台沿顺时针转九十度。把剑尖分别转到'+orients.map((d,i)=>keys[i]+'朝'+cardinal[d]).join('、')+'。',
   '按 E 反转镜面。'+(large?'甲影响甲乙，乙影响乙丙，丙只影响甲，最终仅丙镜亮起。':'甲只影响自己，乙翻转两面，最后只留乙镜发亮。'),
   '每个轮盘都有 0、1、2 三档。转动一个轮盘，它和左邻各加一，超过二就归零。从最右边开始，依次校成'+clock.join('、')+'。',
   '在每座潮台前按 E，随后原地长按 K 防御约两秒，直到水晶亮起。走远或松手会中断积蓄。',
   '在祭坛前按 E 带起一颗善心，回入口旁的石碑交还，重复直到善心全部送归。'
 ][level]
 const label=i=>['','砝码 '+(1<<i)+' 星',names[i]+'火种','剑尖朝'+cardinal[values[i]],values[i]?'明镜':'暗镜','刻度 '+values[i],'唤起潮声','接引善心'][level]
 const correct=i=>level===3?values[i]===orients[i]:level===5?values[i]===clock[i]:Boolean(values[i])
 function solved(){
   if(level===1)return score()===number
   if(level===4)return score()===moon
   return values.every((_,i)=>correct(i))
 }
 let charge=-1,seconds=0
 function activate(i){
   const {say,sound}=api
   if(level===1)values[i]^=1
   if(level===2){
     const order=count()
     if(tune[order]===i)values[i]=1
     else{
       values.fill(0);sound.sfx('bad')
       say('火种熄灭了，从'+keys[tune[0]]+'台重新开始',2.7)
       return
     }
   }
   if(level===3)values[i]=(values[i]+1)%4
   if(level===4)for(let j=0;j<values.length;j++)if((1<<j)&mask[i])values[j]^=1
   if(level===5){
     values[i]=(values[i]+1)%3
     if(i>0)values[i-1]=(values[i-1]+1)%3
   }
   if(level===6){
     if(values[i])return
     charge=i;seconds=0;say('原地长按 K 防御，守住潮声',3.1);return
   }
   if(level===7){
     if(st.carried!==-1)return say('先把善心送回入口石碑',2.6)
     if(values[i])return
     st.carried=i
     say('接到善心 · 带回入口石碑',2.6);return
   }
   sound.chime(i)
   if(!solved())say(goal(),2.2)
 }
 function tick(dt,plates){
   if(charge===-1)return
   if(dist(api.P(),plates[charge])>3.45){
      charge=-1;seconds=0;api.say('潮声中断，重新调查潮台',2.2);return
   }
   seconds=api.player.guard>0?seconds+dt:0
   if(seconds<1.65)return
   values[charge]=1;api.sound.chime(charge);charge=-1;seconds=0;api.save()
 }
 return {goal:()=>charge===-1?goal():'守住潮声 · 长按 K　'+Math.floor(seconds/1.65*100)+'%',hint,label,correct,activate,solved,tick}
}
export function createDepths(scene,level,entry,rec,api){
 const {P,player,say,announce,save,sound,bag,fx}=api
 const large=entry.kind==='dungeon',n=large?3:2
 rec.depths??={}
 const state=rec.depths[entry.id]??={opened:[],values:Array(n).fill(0),broken:false,solved:false,cleared:false,found:false,carried:-1,guardGone:!large}
 const plan=makePlan(level,large)
 const {gate,secret,nodes}=plan
 gate.open=state.solved;secret.open=state.broken
 const art=grotto(scene,plan),quest=puzzle(level,large,state,api)
 const paletteColor=palette[level-1][4],start=V(0,0,2.68),exit=V(0,0,5.46),slab=V(-3.34,0,-2.77)
 const positions=(p)=>V(p.x,0,p.z)
 const plates='ABC'.slice(0,n).split('').map((id,i)=>{
   const q=nodes[id],post=art.pedestal(q,i)
   return Object.assign(positions(q),{post,id,i})
 })
 const guard=large?art.guardian(nodes.F):null
 const relic=relics[level-1],reachGate=positions(gate),crack=positions(secret)
 const note=tomes[level-1][+large]
 plan.register({x:slab.x,z:slab.z,w:1.268,d:.978})
 const doors=['K','X','F'].map((id,i)=>{
   const q=nodes[id],spot=positions(q)
   if(id==='F')spot.z-=large?4.38:1.943
   if(id==='F'&&large){
      const inward=nodes.F.links[0]
      spot.x=q.x-(inward.x-q.x===0?0:Math.sign(inward.x-q.x)*4.61)
      spot.z=q.z-(inward.z-q.z===0?0:Math.sign(inward.z-q.z)*4.61)
   }
   const chest=makeChest(art.root,spot.x,.093,spot.z,state.opened.includes(id),i>0)
   plan.register({x:spot.x,z:spot.z,w:1.76,d:1.03})
   return {id,spot,chest}
 })
 const heart=positions(nodes.F),guardBlock={x:heart.x,z:heart.z,w:2.1,d:2.1,open:state.guardGone}
 if(guard)plan.register(guardBlock)
 let hp=73+level*8,windup=0,cooldown=.61,recoil=0,fracture=0,dead=false
 const warded=large&&Object.values(rec.depths).some(s=>s.caveBlessing)
 if(warded)hp-=23
 art.bake();art.preload(state.solved)
 const roomMap={markers:[]}
 const marker=(p,type,label,glyph)=>({x:p.x,z:p.z,type,label,glyph})
 function refreshMap(){
   Object.assign(roomMap,plan.chart(state.broken,state.solved))
   const markers=[marker(exit,'exit','地面'),marker(slab,'note','入口碑')]
   if(!state.solved){
     for(const p of plates)markers.push(marker(p,'switch',keys[p.i]+'台',keys[p.i]))
     markers.push(marker(reachGate,'goal','封印门'))
   }
   for(const c of doors){
     if(c.id==='X'&&!state.broken||state.opened.includes(c.id))continue
     markers.push(marker(c.spot,'chest',c.id==='F'?'封印宝箱':'宝箱'))
   }
   if(!state.guardGone)markers.push(marker(heart,'enemy','守门石像'))
   if(state.found&&!state.broken)markers.push(marker(crack,'secret','发光裂缝'))
   roomMap.markers=markers
 }
 refreshMap()
 function chooseHint(){
    if(!state.solved)return note+' '+quest.hint+' 入口附近的石碑记着规则，按 M 查看房间图。'
    if(!state.guardGone)return '封印已解，朝红点前进。靠近石像按 J 连击，红圈收拢时翻滚或防御，挡下冲击后继续出剑。'+(warded?'岩窟祝福已削弱守卫。':'先拿到本层洞穴的封印宝箱，石像会失去部分力量。')
    if(!state.cleared)return '沿金色箭纹前往封印殿，调查殿内最深处的金色宝箱。'
    if(!state.broken)return '侧壁有一道发光的锯齿裂缝。面朝裂缝，按 J 连击两次，或用 Q 绝技打开密道。'
    return state.opened.length===3?(state.trophy?'收藏 · '+state.trophy+'。':'')+'本处三只宝箱都已开启。回到入口光幕，或按 M 回到地面。':'按 M 查看剩余宝箱。紫色裂隙后还有一条藏匿物资的通道。'
 }
 function goal(){
   if(!state.broken&&dist(P(),crack)<5.2)return '发光裂缝 · J 破壁'
   if(!state.solved)return quest.goal()
   if(!state.guardGone)return dist(P(),heart)>12?'前往封印室 · 击破石像':(windup>0?'冲击将至 · 格挡或翻滚':'守门石像　'+hp)
   if(!state.cleared)return '封印解除 · 开启深处金箱'
   return '已探明 · 宝箱 '+state.opened.length+' / 3'+(state.broken?'':'　寻找密道')
 }
 function unseal(){
   if(state.solved||!quest.solved())return
   state.solved=gate.open=true
   refreshMap();save();sound.sfx('win')
   announce('封印门已开启',large?'进入深处，唤醒守门石像':'沿金色箭纹寻找宝箱',2.25)
 }
 function activate(i){
   if(state.solved)return
   quest.activate(i);unseal();save()
 }
 function examine(){
   if(state.carried!==-1&&dist(P(),slab)<3.36){
      state.values[state.carried]=1;state.carried=-1
      sound.sfx('ok');say('善心已送归',1.9);save();unseal();return
   }
   api.modal('<small>'+entry.name+'　/　入口碑</small><h2>'+goal()+'</h2><p>'+chooseHint()+'</p><p>金色箭纹通往宝库，青色箭纹通往机关。看到发亮的裂缝，试着用剑劈开。</p>',[['记下了',api.resume,true]],api.resume)
 }
 function openChest(c){
   if(state.opened.includes(c.id))return
   if(c.id==='F'&&(!state.guardGone||!state.solved))return say('箱锁连着守门石像')
   c.chest.unlock();state.opened.push(c.id)
   bag.meal+=2
   if(c.id==='F'){
     state.cleared=true
     if(large){bag.wind++;state.trophy=relic}
     else state.caveBlessing=true
     announce(large?'取得'+relic:'点亮地脉',large?'风之羽 +1　饭团 +2':'本层地牢守门石像的力量减弱　饭团 +2',2.95)
   }else if(c.id==='X'){
     bag.herb+=3;bag.fruit+=3
     announce('发现密藏','饭团 +2　药草 +3　野果 +3',2.1)
   }else{
     bag.fruit+=2;say('找回旅粮 · 饭团 +2　野果 +2')
   }
   sound.sfx('win');fx?.burst(c.spot.clone().add(V(0,.76,0)),paletteColor,21)
   refreshMap();save()
 }
 function near(add){
   if(dead)return
   add(exit,'回到地面',api.exit,3.13)
   add(slab,state.carried!==-1?'归还善心':'阅读入口碑',examine,3.36)
   if(!state.solved){
     add(reachGate,'查看封印',examine,3.25)
     for(const p of plates){
       if((level===6||level===7)&&state.values[p.i])continue
       add(p,keys[p.i]+'台 · '+quest.label(p.i),()=>activate(p.i),3.28)
     }
   }
   if(!state.broken)add(crack,'查看裂缝',()=>say('面朝裂缝按 J 连击，或发动绝技',3),3.46)
   for(const c of doors){
     if(state.opened.includes(c.id)||c.id==='X'&&!state.broken||c.id==='F'&&!state.solved)continue
     add(c.spot,c.id==='X'?'开启密藏':c.id==='F'?'开启封印宝箱':'开启旅粮箱',()=>openChest(c),2.93)
   }
 }
 function strike(p,a,range,ult){
   if(dead||p.y>2.25)return
   const faces=(q)=>dist(p,q)<range+.56&&(ult||Math.cos(atan(p,q)-a)>.06)
   if(!state.broken&&faces(crack)){
      if(!ult&&!fracture){
         fracture=6;sound.sfx('hit');say('石壁裂开了 · 再斩一次',1.2)
         fx?.burst(crack.clone().add(V(0,1.15,0)),paletteColor,15)
      }else{
         state.broken=state.found=secret.open=true
         sound.sfx('ok');refreshMap();save()
         fx?.wave(crack,paletteColor,3,.4);fx?.burst(crack.clone().add(V(0,1.4,0)),paletteColor,43)
         announce('岩壁崩开','隐藏通道已显现',1.63)
      }
   }
   if(!guard||!state.solved||state.guardGone||!faces(heart))return
   const dmg=ult?86:22+[0,5,14][player.combo||0]
   hp=Math.max(0,hp-dmg);player.en=Math.min(100,(player.en||0)+10)
   recoil=.18;sound.sfx('hit')
   fx?.number(heart.clone().add(V(0,3.23,0)),String(dmg),'#ffce64')
   fx?.burst(heart.clone().add(V(0,1.99,0)),paletteColor,21)
   if(!hp){
      guardBlock.open=state.guardGone=true;guard.shell.visible=false
      fx?.wave(heart,paletteColor,6);sound.sfx('win');announce('石像沉寂','调查深处的宝箱',1.66)
      refreshMap();save()
   }
 }
 function atan(p,q){return Math.atan2(q.x-p.x,q.z-p.z)}
 function updateGuardian(dt,t,p){
   if(!guard)return
   guard.shell.visible=!state.guardGone
   if(state.guardGone)return
   const d=dist(p,heart)
   if(d>12||!state.solved){windup=0;cooldown=.61}
   else if(windup>0){
      windup=Math.max(0,windup-dt)
      if(!windup){
         cooldown=1.48
         fx?.wave(heart,0xff5338,5.84,.31)
         if(d<5.84&&p.y<1.29)api.damage(10+level,heart)
      }
   }else{
      cooldown=Math.max(0,cooldown-dt)
      if(d<5.87&&cooldown===0)windup=1.08
   }
   recoil=Math.max(0,recoil-dt)
   guard.danger.visible=windup>0
   const k=windup>0?1-windup/1.08:0
   guard.danger.scale.setScalar(1.325-k*.325)
   guard.body.rotation.y=atan(heart,p)
   guard.body.rotation.x=-recoil-.07*Math.sin(t*2)-k*.241
   guard.body.position.y=.064*Math.sin(t*2.19)
   for(let i=0;i<2;i++){
     guard.fists[i].position.y=1.475+Math.sin(t*3+i*2)*.14+k*1.8
     guard.fists[i].position.z=.438+.542*Math.sin(k*3.14)
   }
 }
 function update(dt,t){
   if(dead)return
   const p=P()
   if(!state.found&&dist(p,crack)<5.41){
     state.found=true;refreshMap();save();say('裂缝中透出微光，试试出剑',2.64)
   }
   if(!state.solved){quest.tick(dt,plates);unseal()}
   fracture=Math.max(0,fracture-dt)
   for(let c of doors)c.chest.update(dt,t)
   for(let q of plates)q.post.sync(state.solved||quest.correct(q.i)||state.carried===q.i,t,state.values[q.i])
   art.update(dt,t,p,state.solved,state.broken,fracture)
   updateGuardian(dt,t,p)
 }
 function dispose(){
   if(dead)return
   dead=true
   for(const c of doors)c.chest.dispose()
   art.dispose()
 }
 return {start,yaw:0,ground:()=>0,near,update,goal,hint:chooseHint,strike,confine:plan.confine,camera:art.camera,map:roomMap,dispose}
}
