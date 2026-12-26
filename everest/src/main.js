import {Soundscape} from './sound.js'
import {World} from './world.js'
import {Voices} from './voice.js'
import {bearing,middle,crackAt} from './roam.js'
import {routes,seg,altitude,high,clamp,gust,onSpan,key,advance,use,tick,pass,flows,litres,hoursLeft,breathing,field,steer,nearFind,take,probe} from './expedition.js'
import {openRoom} from './room.js'
import {supplies,worn,presets,BUDGET,BONUS,bill,money,crew} from './gear.js'
import * as C from './campaign.js'
import {approach,push,bottlesFor,unload,home as returned,rescued,RESCUE} from './ascent.js'
import {paint,pic,face,fresh,prepView} from './prep.js'
import {haps,chance,postpone,setJob,arrival,starts} from './tactics.js'
import {people,present,meters,heading,sheets,sheet,leaving,planning,summitView,trainStop} from './camp.js'
import {iceDrill,ladderDrill,cardTable,goatTable,breathDrill} from './drills.js'
import {Dining} from './dining.js'
import {greet,calls,welcome} from './lines.js'
import {chat,reply} from './talk.js'
import * as board from './board.js'
import {touch,words} from './device.js'
import {progress} from './files.js'
import {sections} from './daylight.js'
import * as toy from './toy.js'
import {Lone} from './lone.js'
import south from '../research/images/019.jpeg'
import north from '../research/images/001.jpeg'
import relief from '../research/geo/relief.jpg'
// Screens: hero, prep, camp (calendar), climb (first person). The campaign `c`
// survives between them; `s` is whatever the renderer is showing.
const $=id=>document.getElementById(id),room=openRoom(),storage='everest-v10'
let plan=fresh('S'),shelf='gear',c=null,s=null,tab='do',sub='',pack=null,plot=null,inside=true,screen='hero',drill=null,busy=false,startAt=5.5,boardSide='S'
let open=false,near=null,nearAt=0,aim=null,dining=null,throwing=null,walk=0,dragged=0,said={},calledAt=0,sayTime=0,edgeAt=0,lips=0
let world,modal=false,auto=false,loading=false,look={x:0,y:0},keys={},joy=[0,0],pointer,stickId,toastTime=0,last=performance.now(),saveAt=0,poseAt=0,sound,ctx
const playing=()=>['climb','camp','solo'].includes(screen)
const esc=t=>String(t).replace(/[&<>"']/g,x=>'&#'+x.charCodeAt(0)+';')
function saved(){try{return JSON.parse(localStorage.getItem(storage))}catch{return null}}
const record=()=>({c,s:screen==='climb'?s:null}),stamp='everest-at'
let cloud=null,saveOff=false
function save(){
 if(!c)return
 try{if(c.over)localStorage.removeItem(storage);else localStorage.setItem(storage,JSON.stringify(record()));localStorage.setItem(stamp,Date.now());saveOff=false}catch{saveOff=true}
}
// At camps, on pause and when the page goes away the Toy cloud gets a copy too.
function keep(now){if(!c)return;save();toy.store(c.over?null:record(),Date.now(),now)}
function show(name){
 screen=name;$('hero').hidden=name!=='hero';$('prep').hidden=name!=='prep';$('camp').hidden=name!=='camp';$('hud').hidden=!playing();$('lone').hidden=name!=='solo'
 $('hud').classList.toggle('resting',name==='camp');document.body.dataset.screen=name
}
let mix=[82,54,90]
const voice=Voices()
try{const stored=JSON.parse(localStorage.getItem('everest-mix'));if(stored?.length>1)mix=[stored[0],stored[1],stored[2]??90]}catch{}
function volume(){
 if(ctx)voice.use(ctx)
 sound?.mix(mix[0]/100,mix[1]/100);voice.level(mix[2]/100);voice.duck(on=>sound?.mix(mix[0]/100*(on?.7:1),mix[1]/100*(on?.4:1)))
 $('actions').firstElementChild.textContent=mix.some(Boolean)?'声音':'已静音'
}
function audio(){
 if(!window.AudioContext)return
 try{
 if(!ctx){ctx=new AudioContext();sound=Soundscape(ctx)}
 ctx.resume();volume()
 }catch(err){console.warn(err)}
}
function mixer(){
 audio()
 panel('声音设置','分别调整环境声、配乐和人物说话的音量。', [['返回',close],[mix.some(Boolean)?'全部静音':'恢复声音',()=>{mix=mix.some(Boolean)?[0,0,0]:[82,54,90];persist();close()}]],mix.map((v,i)=>'<div class="mixer">'+['环境与动作','背景音乐','人物语音'][i]+'<input aria-label="'+['音效','音乐','语音'][i]+'" type="range" min="0" max="100" value="'+v+'"><output>'+v+'%</output></div>').join(''))
 sound?.active(1)
 $('panel').querySelectorAll('input').forEach((slider,i)=>slider.oninput=()=>{mix[i]=+slider.value;slider.nextElementSibling.textContent=mix[i]+'%';persist()})
 function persist(){volume();try{localStorage.setItem('everest-mix',JSON.stringify(mix))}catch{}}
}
function stop(){keys={};auto=false;joy=[0,0];pointer=null;stickId=null;rest();$('rush').classList.remove('active')}
function rest(){$('stick').firstElementChild.style.transform='';$('touch').style.transform='';$('touch').classList.remove('held')}
let callbacks=[]
function panel(title,message,buttons,html='',label='远征日志',wide=false){
 modal=true;stop();document.activeElement?.blur?.();sound?.active(playing()?.33:0)
 $('cover').hidden=false;$('cover').className=''
 callbacks=buttons.map(b=>b[1])
 $('panel').className=wide?'wide':''
 $('panel').innerHTML='<label>'+label+'</label><h2>'+title+'</h2><p>'+message+'</p>'+html+buttons.map(([t,,off],i)=>'<button class="'+(i?'btn':'go')+'" data-cb="'+i+'" '+(off?'disabled':'')+'>'+t+'</button>').join('')
 $('panel').scrollTop=0
}
function close(){if(s)s.talk=null;sound?.active(playing()?1:0);modal=false;$('cover').hidden=true;last=performance.now()}
function toast(msg,sec=4){$('notice').textContent=msg;toastTime=sec}
// Someone speaks: subtitle and recording together.
function say(who,text,id){
 $('say').innerHTML='<b>'+people[who].name.split('·')[0]+'</b>'+text;sayTime=1.6+text.length*.24;lips=performance.now()+text.length*200;if(id)voice.say(id)
}
// The leader of the rope warns you. Not more often than people really talk while climbing.
function call(id,gap=9){
 const with_=(s.push?s.going:c.crew).filter(k=>calls[id][k]);if(!with_.length||performance.now()-calledAt<gap*1000)return
 calledAt=performance.now();const who=with_[(s.i+(said.n=(said.n||0)+1))%with_.length];say(who,calls[id][who],'call-'+id+'-'+who)
}
function bagView(){
 sound?.cue('bag')
 const names=C.BAG,idle={4:!s.push||s.lamps[s.i]!==undefined,5:s.warm>80,6:s.cell>300&&!s.dark,7:!s.bare}
 panel('随身物资',s.push?'氧气瓶用完后会自动换上下一瓶。路标灯放在当前路段，下撤时可以帮助辨认方向。':'往上搬运的氧气瓶到高营地以后再用。',[['继续行进',close]],
  names.map((k,i)=>'<div class="item">'+pic(supplies[k].art)+'<div>'+supplies[k].name+'<small>'+supplies[k].tip+'</small></div><em>× '+s.bag[i]+'</em>'+(i?'<button data-use="'+i+'" '+(!s.bag[i]||idle[i]?'disabled':'')+'>使用</button>':'<button disabled>自动</button>')+'</div>').join(''))
}
function map(){
 const a=c?.side||plan.side,route=routes[a],i=s?s.i:0,l=window.ROUTES[a].paths
 const line=l.map(q=>'M'+q.map(([x,y])=>x/100+','+y/100).join(' ')).join(' '),xy=l.flat()[route[i][4]]
 const svg='<svg class="map" viewBox="'+(a==='S'?'20 110 150 130':'0 0 180 240')+'"><image href="'+relief+'" width="180" height="240"/><path fill="none" stroke="#ffab41" stroke-width="2" d="'+line+'"/><circle cx="'+xy[0]/100+'" cy="'+xy[1]/100+'" r="4" fill="white"/></svg>'
 panel(a==='N'?'北坡东北山脊路线':'南坡东南山脊路线','登顶后沿原路下撤到'+(a==='N'?'突击营地':'南坳四号营地')+'。白点是当前路段开始的位置。',[['返回',close]],svg+route.map(([name,,h],k)=>'<div class="row '+(k===i?'here':'')+'">'+(k+1)+'　'+name+'<small>'+h.toLocaleString('en-US')+' 米</small></div>').join('')+'<div class="row">峰顶<small>8,848.86 米</small></div><small>© OpenStreetMap contributors · ODbL。地形仅为示意，不能用于导航。</small>')
}
// ---- Menus ----
function hero(){
 leaveVista();if(playing())keep();lone.leave();voice.stop();dining=throwing=null;room.leave();stop();drill?.stop();drill=null;c=s=null;close();$('say').innerHTML='';toast('');show('hero')
 $('hero').style.setProperty('--photo','url('+(plan.side==='S'?south:north)+')')
 const v=saved(),b=board.local()[0],l=lone.label()
 $('again').hidden=!l;if(l)$('again').innerHTML='继续单人攀登<small>'+l+'</small>'
 $('resume').hidden=!v
 if(v)$('resume').innerHTML='继续远征<small>'+C.dateOf(v.c.day)+'，'+C.place(v.c)+'</small>'
 $('best').textContent=b?'本机最低花费登顶记录：'+money(b.spent)+'（'+(b.side==='S'?'南坡':'北坡')+'，'+b.days+' 天）':'还没有登顶记录。'
}
function prep(){show('prep');$('prep').style.setProperty('--photo','url('+(plan.side==='S'?south:north)+')');const old=$('prep').querySelector('.shelf'),y=old?.scrollTop||0,y2=$('prep').scrollTop,same=old?.dataset.tab===shelf;$('prep').innerHTML=prepView(plan,shelf);const now=$('prep').querySelector('.shelf');now.dataset.tab=shelf;if(same)now.scrollTop=y;$('prep').scrollTop=y2}
async function boardView(side=boardSide){
 boardSide=side
 const mine=board.local().filter(e=>e.side===side).map(e=>({...e,mine:true})),ref=board.par(side).map(e=>({...e,ref:true}))
 const draw=list=>[...mine,...ref,...list].sort((a,b)=>a.spent-b.spent).slice(0,30).map((e,i)=>'<div class="rank'+(e.mine?' mine':'')+'"><b>'+(i+1)+'</b><div>'+(e.mine?'本机记录':esc(e.name))+'<small>'+(e.mine?e.at+'，'+e.days+' 天，冲顶 '+e.hours.toFixed(1)+' 小时'+(e.badges.length?'，'+e.badges.join('、'):''):e.ref?'参考成绩，不加购物资时的花费':'在线玩家')+'</small></div><strong>'+money(e.spent)+'</strong></div>').join('')
 panel('挑战榜','登顶并安全返回营地后，按总花费从低到高排名。总花费包括登顶奖金、途中加购和救援费用。',[['返回',close]],'<div class="seg"><button data-go="board:S" class="'+(side==='S'?'on':'')+'">南坡</button><button data-go="board:N" class="'+(side==='N'?'on':'')+'">北坡</button><button data-go="solo:rank">单人</button></div><div id="ranks">'+draw([])+'</div>','珠峰攀登模拟器',true)
 const list=await board.online(side);if(list&&$('ranks')&&boardSide===side)$('ranks').innerHTML=draw(list)
}
// ---- Loading ----
async function ready(go,at=s?.i??c.camp,key=c.side+at){
 if(loading)return
 const tall=touch&&innerHeight>innerWidth&&!toy.container.turns
 loading=true;audio();panel('正在载入',(c?'正在载入山体、营地和队员':'正在载入山体和天气')+'，第一次需要几秒钟。'+(tall?'把手机横过来玩，视野会更宽。':''),[],'<div class="load" hidden><i></i></div><small id="loaded"></small>')
 if(touch&&!world&&!toy.prefersUpright())toy.turn(true)
 progress(v=>{const bar=$('panel').querySelector('.load');if(!bar||!v)return;bar.hidden=false;bar.firstElementChild.style.width=100*v+'%';$('loaded').textContent=v<1?'已下载 '+Math.floor(100*v)+'%':'下载完成，正在布置场景'})
 await new Promise(r=>setTimeout(r,40))
 try{
  const first=World.prepare(key);first.catch(()=>{})
  if(!world)world=await World($('view'));await first;if(c)await room.join({side:c.side,seed:c.seed});go();if(c)ahead(at)
 }
 catch(e){console.error(e);const old=/webgl/i.test(e.message);panel('场景载入失败',old?'需要支持 WebGL 2 的浏览器，请更新系统或者换一个浏览器再试。':esc(e.message),old?[['返回',hero]]:[['重新载入',()=>ready(go,at,key)],['返回',hero]])}
 finally{loading=false}
}
// Fetch the light of the next sections while the player is busy in this one.
let going=false
async function ahead(at){
 if(going||navigator.connection?.saveData)return
 going=true;await new Promise(r=>setTimeout(r,4000))
 const side=c?.side
 for(const key of sections.filter(k=>k[0]===side).sort((a,b)=>(+a[1]<at)-(+b[1]<at)||a[1]-b[1]))try{await World.prepare(key)}catch{break}
 going=false
}
function begin(){c=C.begin(plan,Math.floor(Math.random()*1e9));tab='do';sub='';inside=false;open=false
 ready(()=>{camp();save();panel('抵达'+C.place(c),'今天是 '+C.dateOf(c.day)+'。通往峰顶的路绳预计 '+C.dateOf(c.sky.ropes)+' 左右架设完成，登山季在 '+C.dateOf(C.SEASON[c.side])+' 结束。\n\n接下来的几天，需要通过徒步和往返高营地来适应高度，同时练习攀冰和过横梯。适应高度接近 7,000 米、天气预报出现好天气以后，再带上物资向高营地出发。',[['开始',()=>{close();const who=['nima','mingma'].find(k=>c.crew.includes(k));if(who)say(who,welcome[who],'welcome-'+who);toast(words('用左下角的摇杆走动，走近人或者帐篷以后点屏幕上的提示。','按 W、A、S、D 在营地里走动，走近人或者帐篷以后按 E。'),9)}]])})
}
function resume(){
 const v=saved(),other=cloud?.value
 if(!other||!v)return v?open_(v):hero()
 const at=r=>C.dateOf(r.c.day)+'，'+C.place(r.c),load=()=>{localStorage.setItem(storage,JSON.stringify(other));cloud=null;close();open_(other)}
 panel('有两份进度','另一台设备上有更新的进度。云端：'+at(other)+'。\n本机：'+at(v)+'。',[['继续云端的进度',load],['继续本机的进度',()=>{cloud=null;close();open_(v)}],['取消',close]])
}
function open_(v){c={tire:{},orders:{},did:{},scouted:{},shift:{},heard:{},met:{},frost:0,intel:-1,...v.c};plan=JSON.parse(JSON.stringify(c.plan));tab='do';sub='';inside=c.camp>0;open=inside
 ready(()=>{if(v.s){s=v.s;enter(true)}else camp()},v.s?v.s.i:c.camp)}
// ---- Camp ----
const hourly=[510,870,1170]
function scene(){
 const w=C.at(c,c.day,C.alt(c)),st=C.stock(c),same=s&&s.camp&&s.i===c.camp&&inside!==true,at=same?{x:s.x,d:s.d}:c.camp?{x:0,d:.6}:{x:-.9,d:1.9}
 return {side:c.side,i:c.camp,...at,dir:1,time:0,leg:0,walked:0,seed:c.seed,stamina:c.stam,warm:80,weather:C.noise(c.seed,'sway',c.day)*7,lamps:{},passed:{},hour:2,camp:true,inside,party:c.crew.length,crew:[...c.crew],guests:guests(),meal:{},clock:hourly[c.slot],air:{wind:clamp((w.wind-10)/72,0,1),cloud:w.cloud},tent:{bottles:Math.min(6,Math.ceil(st.o2||0)),cooking:c.slot>1||!!c.done.meal,cards:!!c.kit.cards}}
}
// Who sits at the table today.
function guests(){const l=present(c),n=(c.day*3+c.slot)%Math.max(1,l.length);return [...l.slice(n),...l.slice(0,n)].slice(0,4)}
// Aim a little past the subject so that the side sheet does not cover it.
const framing=()=>inside===true?tentView():{x:0,y:-.03}
const tentView=()=>innerWidth<736&&innerHeight>innerWidth?{x:0,y:-.02}:{x:-.24,y:-.06}
function camp(){stop();close();show('camp');dining=throwing=null;if(inside==='mess')inside=true;open=inside===true;s=null;s=scene();look=framing();world.load(s);side();keep();sound?.active(1)}
function side(){
 $('side').hidden=!open;$('camp').classList.toggle('open',open);$('hud').classList.toggle('roam',!open);$('hud').classList.toggle('seated',!!s.inside);$('hud').classList.toggle('throwing',!!throwing);$('affairs').hidden=open||inside==='mess'||!!throwing;$('body').hidden=!open&&inside==='mess'
 const box=$('sheet'),y=box.scrollTop,was=box.dataset.view,view=sub||tab
 $('place').innerHTML=heading(c);$('body').innerHTML=meters(c)
 $('tabs').innerHTML=sub?'<button data-go="back">返回</button>':sheets.map(([k,n])=>'<button data-go="sheet:'+k+'" class="'+(k===tab?'on':'')+'">'+n+'</button>').join('')
 box.innerHTML=sub==='leave'?leaving(c,pack,startAt):sub==='summit'?summitView(c,plot):sheet(c,tab)
 box.dataset.view=view;box.scrollTop=was===view?y:0
 $('next').textContent=sub?'':c.camp<5?'前往'+C.camps[c.side][C.next(c)][0]:'制定冲顶计划';$('next').hidden=!!sub
 $('inout').textContent=inside?'走出帐篷':'回到帐篷';$('inout').hidden=inside==='mess'||!!throwing
}
const watched=[['stam','体力'],['health','健康'],['morale','士气'],['acc','适应高度'],['fit','体能'],['ice','攀冰'],['bal','平衡']]
const snap=()=>Object.fromEntries(watched.map(([k])=>[k,c[k]]))
const delta=b=>watched.map(([k,n])=>[n,Math.round(c[k]-b[k])]).filter(x=>x[1]).map(([n,v])=>n+(v>0?' +':' −')+Math.abs(v)).join('，')
// Every calendar step goes through here: fade, run, then report what changed.
function later(title,run,after){
 if(busy)return;busy=true;const day=c.day,before=snap();stop()
 $('fade').classList.add('on');$('fade').innerHTML='<b>'+title+'</b>'
 setTimeout(()=>{
  const out=run()||[];if(c.day>day||s.i!==c.camp){dining=null;$('meal').hidden=true;if(c.day>day&&(inside!==false||c.slot===0))inside=true;open=inside===true;look=framing()}s=scene();world.load(s);side();dining?.back(s)
  const night=c.day>day;$('fade').innerHTML='<b>'+(night?C.dateOf(c.day)+C.slots[c.slot]:title)+'</b><small>'+delta(before)+'</small>'
  setTimeout(()=>{$('fade').classList.remove('on');busy=false;save();if(ending())return
   const rest=()=>{const e=night&&C.happening(c);if(e)return event(e);after?.()}
   if(out.length)panel(night?'昨晚的情况':'活动结果',out.join('\n'),[['知道了',()=>{close();rest()}]]);else{toast(delta(before)||title,5);rest()}
  },night?1300:750)
 },420)
}
function event(e){save();panel(e.title,e.text,e.opts.map(([t,run])=>[t,()=>{const b=snap();run(c);C.settle(c);C.note(c,e.title+'，'+t);close();s=scene();world.load(s);side();save();toast(delta(b)||t,5);ending()}]),'',C.dateOf(c.day))}
// Turn towards someone, a little closer than usual.
function face_(id){
 if(s.inside==='mess'){const v=world.mess().seat(s.guests.indexOf(id));if(v)aim={x:v[0],y:v[1],fov:50};return}
 if(s.inside)return
 let p=world.person(id);if(!p)return
 const gap=Math.hypot(middle(seg(s)[6],p.d)+p.x-middle(seg(s)[6],s.d)-s.x,p.d-s.d)
 // Walk up to someone who was called from the list.
 if(id==='hans'){const t=seg(s)[6],X=middle(t,p.d)+p.x+1.55*Math.sin(p.yaw);s.d=p.d-1.55*Math.cos(p.yaw);s.x=X-middle(t,s.d);world.block(s)}
 else if(gap>1.9||gap<1.1){const t=seg(s)[6],X=middle(t,p.d)+p.x,dx=middle(t,s.d)+s.x-X,k=1.5/(gap||1);s.d=p.d+(s.d-p.d)*k;s.x=X+dx*k-middle(t,s.d);world.block(s)}
 const t=seg(s)[6],dx=middle(t,p.d)+p.x-middle(t,s.d)-s.x,dd=p.d-s.d,far=Math.hypot(dx,dd)
 // On a phone lying down the dialogue covers the lower half: look lower, so the face stands above it.
 const low=innerHeight<520?.15:0
 aim={x:look.x+wrap(Math.atan2(-dx,dd)+bearing(t,s.d)-look.x),y:(id==='hans'?.15-.42/far:-.05/far+.03)-low,fov:clamp(26+18*far/2,40,60)}
}
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
function talk(id){
 const n=c.talk[id]||0,t=c.done['chat'+id]?null:chat(c,id),o=people[id],who='<div class="mate big">'+face(o.face)+'<div><b>'+o.name+'</b><small>'+o.role+'</small></div></div>',bye=()=>{voice.stop();aim={x:look.x,y:0,fov:72};close();side();dining?.show()}
 face_(id)
 const speak=(text,buttons,extra='')=>{panel('',text,buttons,extra,'聊天');$('panel').querySelector('h2').outerHTML=who;$('cover').className='low';$('side').hidden=true;$('body').hidden=true;s.talk=id;lips=performance.now()+text.length*200;sound?.active(.8)}
 if(!t){
  const k=(c.day+c.slot)%greet[id].length,more=[]
  if(!c.camp&&!dining){
   const add=(name,f)=>more.push([name,()=>{bye();f()}])
   if(id==='nima')add('去餐厅帐篷吃饭',dine);if(id==='pasang'||id==='hans')add('下一盘虎羊棋',()=>train('goat'));if(id==='doctor')add('测血氧，练习呼吸',()=>train('breath'));if(id==='yangjin')add('去练攀冰',()=>train('ice'))}
  speak(greet[id][k],[['知道了，先走了',bye],...more]);return voice.say('greet-'+id+'-'+k)
 }
 c.done['chat'+id]=true;voice.say(id+'-'+n+'-s')
 speak(t.say,t.opts.map(([text],k)=>[text,()=>{const b=snap(),answer=reply(c,id,k);C.settle(c);save();const d=delta(b);speak(answer,[['结束聊天',bye]],d?'<small class="gold">'+d+'</small>':'');voice.say(id+'-'+n+'-'+k)}]))
}
// ---- Places in base camp ----
function stand(id){const p=!c.camp&&world.where(id);if(p){s.x=p.x;s.d=p.d}}
function visit(id){
 if(id==='tent')return go.view()
 if(id==='mess')return dine()
 if(id==='store'){tab='stock';sub='';open=true;return side()}
 if(id==='gate'){open=true;return go.next()}
 if(id==='cairn'){const b=snap();sound?.cue('bell');return toast(C.fun(c,'cairn',4)?'你把一条哈达系在经幡绳上，绕着石堆走了三圈。'+delta(b):'今天已经献过哈达了。',5),side(),save()}
 if(id==='throw')return tins()
 train({ice:'ice',ladder:'bal',board:'goat',medic:'breath'}[id])
}
function dine(){
 if(c.camp)return
 stand('mess');inside=s.inside='mess';open=false;s.guests=guests();s.meal={};look={x:0,y:-.02};s.fov=72;aim=null;stop();sound?.cue('bag')
 dining=Dining({root:$('meal'),c,s,world,cue:id=>sound?.cue(id),say,gaze:y=>{aim={x:0,y,fov:72}},busy:()=>modal||!!drill||busy,
  eaten(dish,share){const b=snap();C.dine(c,dish,share);save();side();return delta(b)},
  talk,cards:()=>train('cards'),leave(){dining=null;$('meal').hidden=true;voice.stop();inside=s.inside=false;s.talk=null;stand('mess');look={x:-1.2,y:-.03};side();save()}})
 side()
}
// Six stones at six tins.
function tins(){
 const p=world.where('throw');if(!p)return
 s.x=p.x;s.d=p.d;world.restack();throwing={left:6,power:-1,rest:0};aim={x:lookAt(-2.6,24.4),y:-.045,fov:58};open=false;side();toast(words('按住下面的按钮积蓄力量，松开以后石子就会扔出去。拖动画面瞄准罐子。','按住空格键积蓄力量，松开以后石子就会扔出去。拖动画面瞄准罐子。'),6)
}
const lookAt=(x,d)=>{const t=seg(s)[6];return look.x+wrap(Math.atan2(-(middle(t,d)+x-middle(t,s.d)-s.x),d-s.d)+bearing(t,s.d)-look.x)}
function hold(){if(throwing&&throwing.left&&throwing.power<0)throwing.power=0}
function release(){
 const q=throwing;if(!q||q.power<0)return
 const p=1-Math.abs(1-q.power%2);q.power=-1;q.left--;q.rest=0;world.toss(s,look,p);sound?.cue('throw')
}
function endTins(){
 const n=world.cansDown(),b=snap();throwing=null;aim={x:look.x,y:look.y,fov:72};$('power').hidden=true;side()
 const first=C.fun(c,'throw',1.5+n);save();side();toast('六颗石子打倒了 '+n+' 个罐子。'+(first?delta(b):'今天已经玩过了，士气不再增加。'),6)
}
function train(kind){
 if(busy)return
 const why=kind==='ice'||kind==='bal'?trainStop(c):kind==='cards'&&!c.kit.cards?'这次没有带扑克牌':'';if(why)return toast(why)
 const from=!inside&&!c.camp&&s?{x:s.x,d:s.d,look:{...look}}:null
 if(!inside&&!c.camp){const id={ice:'ice',bal:'ladder',goat:'board',breath:'medic'}[kind];if(id)stand(id)}
 if(kind==='breath'&&!c.camp){inside=s.inside=false;stand('medic');face_('doctor');s.talk='doctor'}
 $('stage').hidden=false;$('stage').className=kind==='breath'?'clear':'';stop();open=open&&kind!=='breath';side();$('hud').classList.toggle('quiet',kind==='breath');$('camp').hidden=kind==='breath';voice.stop()
 const cue=id=>sound?.cue(id),shut=()=>{drill?.stop();drill=null;s.talk=null;if(from){s.x=from.x;s.d=from.d;look=from.look;aim=null}$('hud').classList.remove('quiet');$('camp').hidden=false;aim=aim&&{...aim,fov:72};$('stage').hidden=true;$('table').innerHTML='';side();dining?.show()}
 $('quit').onclick=shut
 const finish=(score,n)=>{shut()
  if(kind==='cards')return later('和队友打牌',()=>{c.morale+=6+n*3;for(const id of c.crew)c.bond[id]=(c.bond[id]||0)+1;C.settle(c);return C.spend(c)})
  if(kind==='goat'||kind==='breath'){
   const b=snap(),first=kind==='goat'?C.fun(c,'goat',score===1?8:4):C.fun(c,'breath',2,{health:2+3*score,acc:10+30*score});if(kind==='breath'&&first&&score>.7&&c.cough)c.cough--
   save();side();return toast((kind==='goat'?(score===1?'你赢了这盘虎羊棋。':score?'这盘虎羊棋算和棋。':'这盘虎羊棋输了。'):'血氧从 '+n[0]+' 升到了 '+n[1]+'。')+(first?delta(b):'今天已经做过了，数值不再增加。'),6)}
  later(kind==='ice'?'攀冰训练，完成度 '+Math.round(score*100)+'%':'走横梯训练，完成度 '+Math.round(score*100)+'%',()=>{C.train(c,kind,score);return C.spend(c)})}
 const mates=present(c).map(id=>people[id]),rival=mates.find(m=>m===people.pasang)||mates.find(m=>m===people.hans)||mates[0]
 drill=kind==='ice'?iceDrill($('table'),c.ice,cue,finish):kind==='bal'?ladderDrill($('table'),c.bal,cue,finish):kind==='goat'?goatTable($('table'),rival,cue,finish):kind==='breath'?breathDrill($('table'),Math.round(clamp(84-(C.alt(c)-5200)/140+(c.acc-6000)/260-c.cough*2,58,90)),cue,finish):cardTable($('table'),mates,cue,finish)
}
function ending(){
 if(c.over)return true
 if(c.health<=0){c.over='evac';if(!c.kit.insurance)c.spent+=RESCUE;return finale('因病撤离','身体状况恶化，队医要求立刻乘直升机下山。'+(c.kit.insurance?'救援费用由保险承担。':'没有买保险，救援费用 '+money(RESCUE)+' 由自己支付。'))}
 if(c.day>=C.SEASON[c.side]){c.over='season';return finale('登山季结束','季风已经到来，路绳和梯子开始拆除，所有队伍都在撤离。这次远征没有登顶。')}
 return false
}
function finale(title,text,html=''){
 keep(true);const again=()=>{const p=JSON.parse(JSON.stringify(c.plan));plan=p;c=s=null;close();prep()}
 panel(title,text,[['调整方案再来一次',again],['查看挑战榜',()=>{plan.side=c.side;hero();boardView(plan.side)}],['回到首页',hero],...(shares?[['分享给朋友',()=>toy.share().catch(()=>{})]]:[])],html||'<div class="table">'+[['总花费',money(c.spent)],['历时',c.day+' 天'],['最高到达',Math.round(c.best).toLocaleString('en-US')+' 米']].map(([a,b])=>'<div class="line"><span>'+a+'</span><b>'+b+'</b></div>').join('')+'</div>','远征结束',true);return true
}
function leave(){
 if(C.gate(c).stop.length)return side()
 const l=C.depart(c,pack);sub='';s=approach(c,C.next(c),startAt);pack=null;audio()
 ready(()=>{enter();toast((l.trips>1?'物资分 '+l.trips+' 趟搬运，多用了 '+(l.trips-1)+' 天。':'')+'前往'+C.camps[c.side][s.to][0]+words('。点自动行进会跟着红旗走，拖动画面环视。','。按空格自动行进，拖动画面环视。'),8)})
}
function summit(){
 if(C.summitReady(c).stop.length)return side()
 while(c.slot<2){C.acts.rest.run(c);c.slot++}C.settle(c)
 s=push(c,plot);sub='';C.note(c,'出发冲顶，自己带 '+s.bottles+' 瓶氧气');audio()
 ready(()=>{enter();toast('冲顶开始。注意氧气、体力和温度，'+hm(s.turn)+' 之前没有登顶就要往回走。',8)})
}
// ---- Climb ----
const hm=m=>String(Math.floor(m/60)%24).padStart(2,'0')+':'+String(Math.floor(m%60)).padStart(2,'0')
function enter(quiet){
 leaveVista()
 look={x:0,y:0};walk=0;said={n:said.n};aim=null;near=null;dining=throwing=null;$('side').hidden=false;stop();show('climb');$('hud').classList.remove('roam','seated');world.load(s);save();close();update();world.render(s,look,false,s.time)
 if(!quiet&&s.leg===0&&s.i!==(s.push?5:c.camp)||s.dir<0)toast(s.dir<0?'正在下撤。跟着红旗和路绳走，注意氧气和体温。':seg(s)[7],7)
}
function turn(){
 if(s.push){
  if(s.dir<0)return toast('正在下撤')
  return panel('确定折返吗','折返后沿原路回到'+C.place(c)+'，这次冲顶不算登顶。如果氧气和口粮还够，可以休整后再试一次。',[['折返',()=>{s.dir=-1;s.early=true;enter()}],['继续向上',close]])
 }
 panel('确定返回吗','返回'+C.place(c)+'，已经消耗的物资不会恢复。',[['返回营地',()=>{unload(c,s);c.stam=Math.max(0,c.stam-6);c.slot=2;C.note(c,'途中折返，回到'+C.place(c));C.settle(c);camp()}],['继续前进',close]])
}
function pause(){
 if(throwing)return endTins()
 keep();const flat=innerWidth>innerHeight
 panel('暂停',saveOff?'这个浏览器不允许保存数据，关闭页面以后进度会丢失。':'进度已经保存。',[['继续',close],['操作说明',help],['声音设置',mixer],['保存并回到首页',hero],...(toy.container.turns?[[flat?'换成竖屏':'换成横屏',()=>{toy.turn(!flat,true);close()}]]:[])]);sound?.active(0)
}
function help(){panel('操作说明',touch?'走动：手指放在画面左下方，摇杆会出现在手指的位置，推动摇杆走动。在画面其他地方拖动，可以转动视线，人会朝着视线的方向走。点一下加快会走得更快，体力消耗也更大，再点一下恢复。\n\n营地里：走近人物、帐篷或者训练场地，点屏幕上的提示互动。点营地事务，安排活动、物资和出发。\n\n攀登时：点自动行进会跟着红旗走，前后推动摇杆就会停止。冰川和雪坡上可以离开红旗自由行走。离开红旗以后雪会变深，体力消耗加快，还可能踩进看不见的裂缝，点试探可以用登山杖检查前面的雪。远处的箱子、石堆可以走过去查看。系着固定绳的路段只能沿着绳子走。\n\n安排：在营地事务的队员页给夏尔巴派活，在天气页查看其他队伍的冲顶日期。出发前可以选择出发时间，出发越晚，中午掉冰越多。体温低于 22% 一段时间会冻伤，冻伤以后更怕冷。\n\n点物资打开随身物资。冲顶时点左上方的数字调整氧气流量。':'走动：按 W、S 前后移动，A、D 左右移动，按住 Shift 加快，拖动画面转动视线。人会朝着视线的方向走。\n\n营地里：走近人物、帐篷或者训练场地，按 E 互动。按 Tab 打开营地事务，安排活动、物资和出发。\n\n攀登时：冰川和雪坡上可以离开红旗自由行走。离开红旗以后雪会变深，体力消耗加快，还可能踩进看不见的裂缝，按 F 可以用登山杖试探前面的雪。远处的箱子、石堆可以走过去查看。系着固定绳的路段只能沿着绳子走。\n\n安排：在营地事务的队员页给夏尔巴派活，在天气页查看其他队伍的冲顶日期。出发前可以选择出发时间，出发越晚，中午掉冰越多。体温低于 22% 一段时间会冻伤，冻伤以后更怕冷。\n\n空格键开始或停止自动行进，自动行进会跟着红旗走。B 键打开随身物资，冲顶时用 Q、E 键调小、调大氧气流量。',[['知道了',close]])}
function arrive(){
 unload(c,s);const at=arrival(s);C.reach(c,s.to,s.stamina,at);inside=true;sound?.cue('finish');camp()
 panel('到达'+C.place(c),'海拔 '+C.alt(c).toLocaleString('en-US')+' 米，剩余体力 '+Math.round(c.stam)+'。'+(c.camp===5?'从这里出发就是冲顶。这个高度身体无法恢复，天气允许时尽早出发。':at>1?'到达的时候天已经快黑了，今天只剩晚上一段时间。':'今天剩下的时间可以吃饭、休息或者和队友聊天。'),[['进入帐篷',close]])
}
function fall(){
 sound?.cue('slip')
 if(!s.push){C.hurt(c);inside=false;const go=()=>{camp();ending()};return panel('途中失温','体温过低，无法继续行走。队友把你护送回大本营，部分物资留在了山上。健康、体力和士气都有下降。',[['回到大本营',go]])}
 const why=s.oxygen>0||!s.bottles?'体温过低，无法继续行走。':'氧气用完后很快失温，无法继续行走。'
 rescued(c,s);finale(s.peak?'登顶后下撤失败，被救援下山':'冲顶失败，被救援下山',(s.peak?'已经登顶，但是没有自己返回营地，不计入挑战榜。':'')+why+'救援队把你送回大本营，再由直升机送往医院。'+(c.kit.insurance?'救援费用由保险承担。':'没有买保险，救援费用 '+money(RESCUE)+' 由自己支付。'))
}
function end(){
 if(s.dir<0&&s.i===5&&s.push)return back()
 if(s.dir>0&&!s.push&&s.i+1===s.to)return arrive()
 const top=s.dir===1&&s.i===routes[s.side].length-1
 if(!top){advance(s);return enter()}
 sound?.cue('summit');s.topAt=s.clock;call('summit',0);keep();vista_()
}
// At the top the view comes first: the interface steps back and the head turns
// slowly once around. Dragging takes over, the button or a key goes on.
let vista=null
const sweep=[[0,0,.10],[3.2,0,.10],[7.6,.85,.07],[13.6,-.75,.08],[16.4,-.2,.09]]
function vista_(again){
 stop();aim=null;close();vista={t:0,free:!!again,x:look.x,y:look.y};$('hud').classList.add('vista');$('summit').hidden=false;$('summit').classList.toggle('again',!!again)
}
function leaveVista(){if(!vista)return;vista=null;$('hud').classList.remove('vista');$('summit').hidden=true;stop()}
function gaze(dt){
 const v=vista;v.t+=dt;if(pointer)v.free=true
 if(!v.free){
  let i=1;while(i<sweep.length-1&&sweep[i][0]<v.t)i++
  const [a,x0,y0]=sweep[i-1],[b,x1,y1]=sweep[i],u=clamp((v.t-a)/(b-a),0,1),k=u*u*(3-2*u),m=Math.min(1,v.t/2.4),n=m*m*(3-2*m)
  look.x=v.x+(x0+(x1-x0)*k-v.x)*n;look.y=v.y+(y0+(y1-y0)*k-v.y)*n
  if(v.t>17)return onward()
 }
 s.time+=dt;world.render(s,look,false,s.time);sound?.frame(s,false)
}
function onward(){leaveVista();screen==='solo'?lone.top():top_()}
function top_(){
 panel('登顶，8,848.86 米','现在是 '+hm(s.clock)+'，风速 '+s.kmh+' 公里/小时。'+(s.bottles?'剩余氧气约 '+(s.flow?hoursLeft(s).toFixed(1)+' 小时':(litres(s)/1200).toFixed(1)+' 瓶')+'。':'')+'\n返回'+C.place(c)+'才算完成这次攀登。',[['开始下撤',()=>{advance(s);enter()}],['拍摄峰顶照片',()=>photo(top_)],['继续看风景',()=>vista_(true)]],'','出发后 '+((s.clock-s.clock0)/60).toFixed(1)+' 小时');$('cover').className='low top'
}
// The album inside the Bilibili app, a download elsewhere. Phone browsers may
// block downloads, so there the picture is also shown for a long press.
async function photo(back){
 const data=world.photo(s,look)
 let kept=false,why='';try{kept=await toy.album(data)}catch(e){why='照片没有保存成功，请允许访问相册以后再试。'}
 const show=t=>panel('峰顶照片',t,[['返回',back]],'<img class="shot" alt="峰顶照片" src="'+data+'">')
 if(kept||why)return show(why||'照片已经保存到相册。')
 if(touch)return show('长按图片可以保存到手机。')
 const a=document.createElement('a');a.download='Everest-8848.jpg';a.href=data;a.click()
}
function back(){
 const r=returned(c,s)
 if(!r){inside=true;camp();if(ending())return;return panel('回到'+C.place(c),'这次没有登顶，最高到达 '+Math.round(s0.max)+' 米。剩余氧气 '+(c.pack.o2||0).toFixed(1)+' 瓶，体力 '+Math.round(c.stam)+'。可以休整后再次尝试，也可以撤回大本营。',[['知道了',close]])}
 const rank=board.record(r);sound?.cue('finish')
 const lines=[['总花费',money(r.spent)],['其中登顶奖金',money(s.going.length*BONUS)],['历时',r.days+' 天'],['冲顶往返用时',r.hours.toFixed(1)+' 小时'],['保护绳拉住的次数',r.slips+' 次'],['本机挑战榜名次',(r.side==='S'?'南坡':'北坡')+'第 '+rank+' 名']]
 finale('登顶并安全返回','全队已经回到大本营，成绩计入挑战榜。',(r.badges.length?'<div class="badges">'+r.badges.map(b=>'<span>'+b+'</span>').join('')+'</div>':'')+'<div class="table">'+lines.map(([a,b])=>'<div class="line"><span>'+a+'</span><b>'+b+'</b></div>').join('')+'</div><small id="sent"></small>')
 board.submit(r).then(t=>{board.forget(r.side);if($('sent'))$('sent').textContent=t})
}
// A leg breaks through a snow bridge. The rope holds; getting out takes arms and timing.
function plunge(crack){
 call('crevasse',0);sound?.cue('slip')
 let tries=0;const w=.10+c.ice*.0014,team=(s.push?s.going:c.crew).length
 const out=(min,cost,text)=>{pass(s,min);s.stamina=Math.max(0,s.stamina-cost);s.x-=crack.s*.7;s.x=clamp(s.x,-field(s).reach,field(s).reach);close();save();update();toast(text,5)}
 const swing=()=>{
  const q=$('catcher'),bar=$('track'),at=(q.getBoundingClientRect().left+2.5-bar.getBoundingClientRect().left)/bar.offsetWidth
  if(Math.abs(at-.5)<w)return sound?.cue('lock'),out(3,5,'冰镐打进了裂缝边上的硬冰，你自己爬了出来。')
  tries++;s.stamina=Math.max(0,s.stamina-5);s.warm-=3;sound?.cue('ice');$('clipTip').textContent='雪又塌了一块，体力 −5，体温 −3。已经试了 '+tries+' 次。';if(s.warm<=0||tries>5)out(12,0,'队友用绳子把你拉了上来。')
 }
 panel('踩进了一条暗裂缝','雪面突然塌下去，你的半个身子掉进了裂缝，保护绳绷紧了。滑块进入橙色区域时挥镐，可以自己爬出来。攀冰能力越高，橙色区域越宽。',[['挥镐',swing],[team?'等队友把你拉上来，用时 14 分钟':'慢慢挖开旁边的雪，用时 25 分钟',()=>out(team?14:25,3,team?'队友收紧绳子，把你拉了上来。':'你花了 25 分钟才爬出来。')]],'<div id="track" style="--a:'+(50-w*100)+'%;--b:'+(50+w*100)+'%"><i id="catcher"></i></div><small id="clipTip">离开红旗以后，'+words('点试探','按 F ')+'可以提前发现裂缝。</small>','海拔 '+Math.round(altitude(s)).toLocaleString('en-US')+' 米')
}
const found={cache:'查看雪地里的物资箱',bottle:'捡起空氧气瓶',shelter:'在大石头后面避风休息',view:'到石堆旁边看风景'},gifts={gel:'两支能量胶',tea:'一份热姜茶',heat:'一片暖贴'}
function pick_(f){
 const b=take(s,f);sound?.cue('bag');save();update()
 toast(b==='bottle'?'你把空氧气瓶绑在背包上，背包重了 1.6 公斤。带回营地可以拿到押金。':b==='shelter'?'你在石头后面坐了 15 分钟，体力和体温都恢复了一些。':b==='view'?'从这里可以看到整条山谷。你拍了几张照片，回到营地以后士气会提高。':'箱子里留着'+gifts[b]+'，箱盖上写着可以自取。',6)
}
function feel(){
 const g=field(s);if(!g.open||onSpan(s)||modal)return
 const n=probe(s,look.x);sound?.cue('probe');update();toast(n?'登山杖一下子插了下去，前面有 '+n+' 条裂缝。看清楚以后可以跨过去或者绕开。':'前面的雪是实的，可以走。用时 2 分钟。',4)
}
function anchor(d){
 let attempts=0;const w=s.clip||.19
 const resolve=()=>{
  const q=$('catcher'),bar=$('track'),mark=(q.getBoundingClientRect().left+2.5-bar.getBoundingClientRect().left)/bar.offsetWidth
  if(Math.abs(mark-.5)<w||attempts>=2){s.passed[key(s,d)]=true;room.request({type:'clip',id:key(s,d)});close();save();sound?.cue('lock');toast('保护扣已经锁好',2)}
  else{attempts++;sound?.cue('bag');s.stamina=Math.max(0,s.stamina-4);s.warm-=2;if(high(s))pass(s,3)
   $('clipTip').textContent=attempts===2?'队友帮你稳住了路绳，现在可以锁好。':'没有扣上，等滑块回到橙色区域再试。';if(attempts===2)q.style.animation='none'}
 }
 panel('更换保护扣','滑块进入橙色区域时点击按钮'+words('','，或者按空格')+'。攀冰能力越高，橙色区域越宽。',[['锁上保护扣',resolve]],'<div id="track" style="--a:'+(50-w*100)+'%;--b:'+(50+w*100)+'%"><i id="catcher"></i></div><small id="clipTip">失误会损失体力和体温，失误两次后队友会来帮忙。</small>','海拔 '+Math.round(altitude(s)).toLocaleString('en-US')+' 米')
}
function encounter({id,d}){
 if(id==='clip')return anchor(d)
 const next=(text,fn,tell)=>[text,()=>{const before=s.clock;if(fn)fn();s.passed[key(s,d)]=true;s.log.push(text);room.request({type:id,id:key(s,d),choice:text});close();save();update();const m=Math.round(s.clock-before);toast(tell||(m?'用时 '+m+' 分钟':text),4)}]
 if(haps[id]){const h=haps[id],spend=m=>pass(s,m);sound?.cue('lock');panel(h.title,h.text,h.opts(s,c,chance(s,id)).map(([text,run,off])=>[text,()=>{const said_=run(spend);s.passed[key(s,d)]=true;s.stamina=clamp(s.stamina,0,s.cap);C.settle(c);s.log.push(text);room.request({type:id,id:key(s,d),choice:text});close();save();update();if(said_)toast(said_,6)},off]),'','海拔 '+Math.round(altitude(s)).toLocaleString('en-US')+' 米');(id==='ankle'||id==='porter')&&($('cover').className='low');return}
 const tired=n=>{s.stamina=Math.max(0,s.stamina-n)},helper=s.push?s.going.length:c.crew.length
 let title='更换保护扣',desc='走到路绳的锚点了，换到下一段路绳后再继续。',opts=[next('换好保护扣')]
 if(id==='bridge'){title='通过横梯';desc=words('左右推动摇杆','按 A、D 左右调整')+'，让身体保持在梯子中间。平衡能力越高，晃动越小。';opts=[next('走上横梯')]}
 if(id==='ladder'){title=s.side==='N'?'第二台阶的梯子':'爬上梯子';desc='接下来沿着竖梯向上爬，中间需要更换一次保护扣。';if(s.dir<0)desc='接下来沿着竖梯向下，中间需要更换一次保护扣。';opts=[next('开始爬梯子')]}
 if(id==='exit'){title='离开梯子';desc='前面可以站稳了，把保护扣换回主绳。';opts=[next('换回主绳')]}
 if(id==='shelter'){title='侧面风力突然增大';desc='可以停下来等风小一些，也可以直接走。阵风会把人推向一侧。';opts=[next('停下来等 12 分钟',()=>{pass(s,12);s.weather=-s.time*.59-Math.PI/2}),next('继续往前走',()=>tired(5))];if(s.bag[1])opts.push(next('等待时贴上暖贴',()=>{use(s,1);pass(s,12);s.weather=-s.time*.59-Math.PI/2}))}
 if(id==='detour'){title='前面的积雪不稳';desc='队友建议从旁边绕过去，会多花一些时间。直接横穿更快，但是要在深雪里踩步。';opts=[next('绕行，多走 12 分钟',()=>pass(s,12)),next('直接横穿，体力 −10',()=>tired(10))]}
 if(id==='beacon'){title='容易走错的岔口';desc='返回时这里可能有风雪。放一盏路标灯，下撤时更容易找到路。';opts=[next('记住旁边岩石的形状')];if(s.bag[4]&&s.lamps[s.i]===undefined)opts.unshift(next('放下路标灯',()=>use(s,4)))}
 if(id==='yield'){
  title='山脊上遇到其他队伍';desc='山脊很窄，对面有下撤的登山者过来。';opts=[next('停下来让路，等 8 分钟',()=>pass(s,8)),next('侧身通过，体力 −6',()=>tired(6))]
  if(s.push&&s.dir>0){const wait=Math.round(s.jam*105),n=Math.max(1,Math.round(s.jam*30));title='希拉里台阶前排队';if(s.side==='N')title='第三台阶前排队'
   desc='前面有 '+n+' 个人在等着通过，预计要等 '+wait+' 分钟。等待期间氧气和体温都在消耗。';opts=[next('排队等待 '+wait+' 分钟',()=>pass(s,wait)),c.ice>=45?next('挂上旧绳从旁边超过去，体力 −16',()=>{tired(16);pass(s,wait*.25)}):['攀冰能力达到 45 才能从旁边超过去',()=>{},true]]
   if(s.flow>1)opts.push(next('把流量降到 1 升再等',()=>{const f=s.flow;s.flow=1;pass(s,wait);s.flow=f}))}
 }
 if(id==='rescue'){title='一名下撤的队员走不动了';desc='对方是另一支队伍的人，热水已经喝完，坐在雪里发抖。';opts=[next('用对讲机通知他的队伍',()=>pass(s,4))];const i=s.bag[3]?3:s.bag[2]?2:-1;if(i>=0)opts.unshift(next('分给他一份'+supplies[C.BAG[i]].name,()=>{s.bag[i]--;s.aid=true;pass(s,8)}))}
 if(id==='mask'){title='氧气面罩结冰';desc='呼出的水汽把进气阀冻住了，吸不到氧气，需要马上处理。';opts=[next('摘下手套，慢慢敲掉冰，18 分钟',()=>{s.iced=true;pass(s,18);s.iced=false;s.warm-=6})];if(helper)opts.unshift(next('请队友一起处理，9 分钟',()=>{s.iced=true;pass(s,9);s.iced=false}));if(s.spare)opts.unshift(next('换上备用面罩，3 分钟',()=>{pass(s,3);s.spare=false}))}
 if(id==='mitt'){title='手套被风吹走';desc='调整保护扣的时候，一只羽绒手套滑下了山坡。没有手套，体温会下降得更快。';opts=[next('把手缩进袖子里继续走',()=>{s.bare=true})];if(s.bag[1]>=2)opts.unshift(next('用两片暖贴裹住手',()=>{s.bag[1]-=2}));if(s.bag[7])opts.unshift(next('戴上备用羽绒手套',()=>{s.bag[7]--}))}
 if(id==='dizzy'){title='眼前发黑，脚步不稳';desc='下撤时体力和氧气都在下降，这是最容易出事故的时候。';opts=[next('坐下来休息 20 分钟',()=>{pass(s,20);s.stamina=Math.min(s.cap,s.stamina+6)}),next('不停下，继续走，体力 −12',()=>{tired(12);s.slips++})];if(s.bottles&&s.oxygen>0&&s.flow<4)opts.splice(1,0,next('把流量开到 4 升休息 10 分钟',()=>{const f=s.flow;s.flow=4;pass(s,10);s.flow=f;s.stamina=Math.min(s.cap,s.stamina+8)}));if(s.bag[5])opts.push(next('服用急救药品',()=>use(s,5)))}
 sound?.cue('lock');panel(title,desc,opts,'','海拔 '+Math.round(altitude(s)).toLocaleString('en-US')+' 米');if(id==='rescue')$('cover').className='low'
}
function setFlow(v){
 if(!s?.push||!s.bottles)return
 s.flow=v;sound?.cue('oxygen');update();toast(v?'氧气流量每分钟 '+v+' 升，还能用 '+hoursLeft(s).toFixed(1)+' 小时':'已经关闭氧气',3)
}
let flowShown=''
function update(){
 const g=field(s),[name,target,,,,len,t]=seg(s),pct=Math.round(100*s.d/len),day=c.day+(s.push?Math.floor(s.clock/1440):0),up=s.push
 $('read').innerHTML='<b>'+name+'　'+Math.round(altitude(s)).toLocaleString('en-US')+' 米</b><small>'+C.dateOf(day)+' '+hm(s.clock)+'　风速 '+s.kmh+' 公里/小时</small><small>'+(s.dir>0?'前往'+target:'沿原路下撤')+'，已走 '+(s.dir>0?pct:100-pct)+'%'+(up&&s.dir>0?'，'+hm(s.turn)+' 前折返':'')+'</small>'
 const gas=litres(s)/1200,gauge=[['体力',s.stamina,Math.ceil(s.stamina)+'%','#ffbf67'],['体温',s.warm,Math.max(0,Math.ceil(s.warm))+'%','#ff8765']]
 if(up&&s.bottles)gauge.push(['氧气',100*gas/s.bottles,s.flow?hoursLeft(s).toFixed(1)+' 小时':gas.toFixed(1)+' 瓶','#71d4ff'])
 $('vitals').innerHTML=gauge.map(([n,v,txt,col])=>'<div><small>'+n+' '+txt+'</small><i style="background:linear-gradient(90deg,'+(v<20?'#ff5733':col)+' '+Math.max(v,0)+'%,#ffffff36 0)"></i></div>').join('')
 const want=up&&s.bottles?s.flow+'/'+(s.oxygen>0):'';if(want!==flowShown){flowShown=want;$('flow').innerHTML=want?'<small>氧气流量</small>'+flows.map(v=>'<button data-go="flow:'+v+'" class="'+(v===s.flow?'on':'')+'">'+(v||'关')+'</button>').join(''):''}
 $('effect').style.boxShadow='inset 0 0 '+(65+Math.max(0,40-s.warm)*6)+'px '+(s.warm<30?'#ddf6ffea':up&&!breathing(s)?'#02070ed0':'#031b355c');const fog=s.mist||0;$('effect').style.background=fog>.02?'linear-gradient(rgba(214,223,231,'+(.93*fog).toFixed(2)+') 45%,rgba(214,223,231,'+(.55*fog).toFixed(2)+') 70%,rgba(214,223,231,'+(.12*fog).toFixed(2)+'))':''
 $('probe').hidden=!g.open||!g.cracks.length||onSpan(s)
 const b=$('bottom').firstElementChild;b.textContent=auto?'停止行进':'自动行进';b.classList.toggle('active',auto)
 $('bottom').lastElementChild.hidden=s.dir<0;$('bottom').lastElementChild.textContent=up?'折返':'返回营地'
 $('task').textContent=gust(s)?(auto?'阵风，自动行进先停下，等风小一些':'阵风，先停下或者向左调整'):onSpan(s)&&t==='bridge'?(s.x>.1?'偏右了，向左调整':s.x<-.1?'偏左了，向右调整':'保持在梯子中间'):s.drop?'头顶有冰掉下来，离开地上的影子':s.dark?'头灯没电了，看不清路':s.warm<30?'体温偏低，打开物资使用暖贴或热姜茶':up&&s.bottles&&s.oxygen<=0?'氧气已经用完，尽快下撤':up&&s.flow&&hoursLeft(s)<2?'氧气不到 2 小时':s.stamina<16?'体力不足，停下休息或者吃能量胶':astray(g)
}
// Where the flags are, when the climber has left them.
function astray(g){
 if(!g.open||onSpan(s))return ''
 const u=s.x-g.lane(s.d),far=Math.abs(u),hollow=far>1.2&&crackAt(g,s.x,s.d,1.3)
 if(hollow&&!s.passed['crack'+s.i+'/'+hollow.k])return '脚下的雪声发空，附近可能有裂缝，'+words('点试探检查','按 F 试探')
 if(s.mist>.4&&far>1.5)return '雾里看不清红旗，路线在你的'+sideOf()
 if(far<2.2)return ''
 if(far>5)call('lost',40)
 return '离开路线 '+Math.round(far)+' 米，红旗在你的'+sideOf()+(s.deep>.5?'。雪很深，体力消耗加快':'')
}
const sideOf=()=>{const a=wrap(steer(s,1.2)-look.x);return Math.abs(a)<.5?'前方':Math.abs(a)>2.5?'后方':a>0?'左边':'右边'}
let paintAt=0,campAt=0,s0=null,promptShown=''
function prompt_(text){if(text!==promptShown){promptShown=text;$('prompt').innerHTML=text;$('prompt').hidden=!text}}
const input=()=>[clamp((keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0)+joy[1],-1,1),clamp((keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0)+joy[0],-1,1)]
function ease_(dt){
 if(sayTime>0&&(sayTime-=dt)<=0)$('say').innerHTML=''
 if(!aim)return
 const k=1-Math.exp(-dt*5);look.x+=(aim.x-look.x)*k;look.y+=(aim.y-look.y)*k;s.fov=(s.fov||72)+((aim.fov||72)-(s.fov||72))*k
 if(Math.abs(aim.x-look.x)+Math.abs(aim.y-look.y)<.004&&Math.abs(s.fov-(aim.fov||72))<.2){s.fov=aim.fov||72;aim=s.fov===72?null:aim}
}
// Walking about in camp.
function stroll(dt,now){
 const free=!modal&&!drill&&!busy&&!open&&!s.inside&&!throwing;let moving=false
 if(free){
  const [f,x]=input(),n=Math.hypot(f,x)
  if(n>.04){
   const t=seg(s)[6],l=Math.min(1,n)/n,v=dt*(keys.ShiftLeft||keys.ShiftRight?2.9:1.8)*(c.stam<15?.75:1)*(f<0?.75:1),d0=s.d,x0=s.x,yaw=look.x,lim=c.camp?[-1.6,12.5,t==='bowl'||t==='glacier'?4.5:1.5]:[-4.5,32.5,12.5]
   s.d=clamp(s.d+v*l*(f*Math.cos(yaw)+.85*x*Math.sin(yaw)),lim[0],lim[1]);s.x=clamp(s.x+v*l*(.85*x*Math.cos(yaw)-f*Math.sin(yaw)),-lim[2],lim[2])
   world.block(s);s.d=clamp(s.d,lim[0],lim[1]);s.x=clamp(s.x,-lim[2],lim[2]);look.x+=bearing(t,s.d)-bearing(t,d0)
   const went=Math.hypot(s.d-d0,s.x-x0);s.walked+=Math.min(went,.4);moving=went>.0004;if(moving&&aim)aim={...aim,x:look.x,y:look.y,fov:72}
  }
 }
 if(now>nearAt){nearAt=now+110;near=free?world.near(s,look):null
  prompt_(near?'<kbd>E</kbd>'+(near.kind==='person'?'和'+people[near.id].name+'聊天':near.label):'')}
 if(throwing){
  const q=throwing,hits=world.flight(dt);if(hits)sound?.cue('tin');q.rest+=dt
  if(q.power>=0)q.power+=dt*1.15
  $('power').hidden=false;$('power').firstElementChild.style.width=(q.power<0?0:100*(1-Math.abs(1-q.power%2)))+'%'
  prompt_('<kbd>空格</kbd>'+words('按住这里蓄力','按住蓄力')+'，松开扔出，还剩 '+q.left+' 颗')
  if(!q.left&&q.rest>2.4)endTins()
 }
 dining?.tick(dt)
 return moving
}
function frame(now){
 requestAnimationFrame(frame)
 const dt=Math.min(.15,(now-last)/1000)
 if(screen==='camp'){
  // The camp keeps moving behind its menus, at a lower rate to save power.
  const active=!open&&!modal&&!s?.inside||throwing||aim||dining
  if(!active&&now-campAt<30||busy&&!s||!$('stage').hidden&&!$('stage').className||!$('cover').hidden&&loading)return
  campAt=now;last=now;s.time+=dt;if(toastTime>0&&(toastTime-=dt)<=0)toast('');ease_(dt);s.mouth=mix[2]?voice.busy():now<lips
  const moving=stroll(dt,now);if(!s||screen!=='camp')return
  if(active)world.keepUp(now);sound?.frame(s,moving);world.render(s,look,moving,s.time);return
 }
 last=now
 if(screen==='solo'&&!modal&&s){
  world.keepUp(now);if(toastTime>0&&(toastTime-=dt)<=0)toast('')
  if(vista)return gaze(dt)
  ease_(dt);return lone.frame(dt,now)
 }
 if(screen!=='climb'||modal)return
 world.keepUp(now)
 if(vista){if(sayTime>0&&(sayTime-=dt)<=0)$('say').innerHTML='';if(toastTime>0&&(toastTime-=dt)<=0)toast('');return gaze(dt)}
 ease_(dt)
 const g=field(s),t=seg(s)[6],roam=g.open&&!onSpan(s),[f0,x]=input(),held=auto&&gust(s),f=auto?(held?0:1):f0
 // On open ground the body goes where the eyes look; walking by itself follows the flags.
 if(roam&&auto){const want=steer(s);walk+=wrap(want-walk)*(1-Math.exp(-dt*5));if(!pointer&&now-dragged>1500)look.x+=wrap(want-look.x)*(1-Math.exp(-dt*1.7))}
 else walk=look.x
 const before=s.d,bx=s.x,windy=gust(s),e=tick(s,dt,f,x*s.dir,keys.ShiftLeft||keys.ShiftRight,roam?walk:0)
 if(roam&&(!e||typeof e==='string'&&e!=='end'&&e!=='fail')){world.block(s);look.x+=bearing(t,s.d)-bearing(t,before)}
 if(toastTime>0&&(toastTime-=dt)<=0)toast('')
 if(now>poseAt){poseAt=now+200;room.publishPose({stage:s.i,d:s.d,x:s.x,yaw:look.x,direction:s.dir})}
 if(now>saveAt){saveAt=now+5000;save()}
 if(now>paintAt||e){paintAt=now+140;update()}
 const went=roam?Math.hypot(s.d-before,s.x-bx):Math.abs(s.d-before),moving=went>.00001
 s.walked=(s.walked||0)+Math.min(went,.4)
 if(!s.push&&now>nearAt){nearAt=now+130;near=roam?nearFind(s):null;prompt_(near?'<kbd>E</kbd>'+found[near.kind]:'')}
 if(!windy&&gust(s))call('gust',25)
 // Walking by itself must not walk into hypothermia.
 if(s.warm<28&&!said.cold){said.cold=1;if(auto)stop();sound?.cue('bag');toast('体温只剩 '+Math.round(s.warm)+'%，继续往前走会冻伤。'+(s.bag[1]?words('点物资，','按 B 打开随身物资，')+'贴上暖贴。':s.bag[3]?words('点物资，','按 B 打开随身物资，')+'喝一份热姜茶。':'暖贴和热姜茶都用完了，考虑折返。'),8)}
 if(s.warm>45)said.cold=0
 if(s.stamina<17&&!said.tired){said.tired=1;call('tired')}
 if(s.dir>0&&s.d>seg(s)[5]*.72&&!said.more&&!s.camp){said.more=1;call('more',20)}
 sound?.frame(s,moving)
 for(const side of world.render(s,look,moving,s.time))sound?.plant(side,seg(s)[6])
 if(e==='fail')fall()
 else if(e==='end'){s0=s;end()}
 else if(e==='slip'){stop();toast('保护绳拉住了你，站稳后再走');sound?.cue('slip')}
 else if(e==='edge'){if(now>edgeAt){edgeAt=now+6000;stop();toast('前面是一条很宽的裂缝，只能从横梯上过去。跟着红旗走到梯子前面。',5)}}
 else if(e==='drop'){sound?.cue('ice');call('drop',0);toast('上面有冰掉下来，马上离开地上的影子。',2.6)}
 else if(e==='hit'){sound?.cue('slip');toast('冰块砸中了你，体力 −13，体温 −5。',4)}
 else if(e==='miss')sound?.cue('thud')
 else if(e?.id==='crevasse')plunge(e.crack)
 else if(e==='oxygen'){sound?.cue('oxygen');toast('已经换上新的氧气瓶，还剩 '+s.bag[0]+' 瓶备用')}
 else if(e==='frost')toast('手指已经没有知觉，出现了冻伤。尽快用暖贴或者热姜茶，把体温升上来。',7)
 else if(e==='saved')toast('体温过低，队友给你用了急救药品。这份药品只能用一次。',6)
 else if(e)encounter(e)
 else if(s.push&&s.dir>0&&s.clock>=s.turn&&!s.late){s.late=true;panel('已经到了约定的折返时间','现在是 '+hm(s.clock)+'，还没有到达峰顶。下午风力会增大，继续往上，回程可能要在大风和黑夜里走。',[['按约定折返',()=>{s.dir=-1;s.early=true;enter()}],['继续向上',()=>{close();if(c.promise)c.morale-=6}]])}
}
// Keeps the picture of this moment on top of the view and lets it fade when asked to.
let veils=0
function veil(draw){
 const c=$('veil'),v=$('view'),id=++veils;draw();c.width=v.width;c.height=v.height;c.getContext('2d').drawImage(v,0,0);c.style.transition='none';c.style.opacity=1;c.hidden=false
 return seconds=>{
  requestAnimationFrame(()=>requestAnimationFrame(()=>{if(id===veils){c.style.transition='opacity '+seconds+'s ease-in-out';c.style.opacity=0}}))
  setTimeout(()=>{if(id===veils){c.hidden=true;c.width=c.height=0}},seconds*1000+400)
 }
}
// What the solo climb uses of this file.
const lone=Lone({$,backdrop:north,panel,close,toast,words,stop,show,hero,photo,mixer,input,esc,ready:(go,key)=>ready(go,0,key),prepare:key=>World.prepare(key),cue:id=>sound?.cue(id),vista:vista_,veil,
 get world(){return world},get sound(){return sound},get modal(){return modal},get look(){return look},set look(v){look=v},get auto(){return auto},set auto(v){auto=v},get s(){return s},set s(v){s=v}})
const actions={pause,map,turn,bag:bagView,auto:()=>{auto=!auto},rush:()=>{keys.ShiftLeft=!keys.ShiftLeft;$('rush').classList.toggle('active',keys.ShiftLeft)},sound:mixer,probe:feel,
 about:()=>panel('资料与制作','v1.3，单机第一人称游戏。\n远处山体的走向和高度来自 30 米精度的实测高程和卫星影像，更细的沟槽和积雪由程序按坡度补出。实测范围以外的雪山由程序生成，有名字的山峰按真实方位和高度摆放。路段长度和各项数值为游戏做了压缩，不能作为登山依据。费用取自 2025 至 2026 年公开的登山报价。\n游戏中的人物都是虚构的，形象参考图由即梦生成，头部以 Blender 公开的人体基础网格（CC0）为底，再按参考图制成立体模型。人物走路的动作来自卡内基梅隆大学公开的动作捕捉数据，中文语音由本机的 Qwen3-TTS 合成。',[['返回',close]],'<small>首页照片　Sebastian Werner (CC BY 2.0)，Luca Galuzzi (CC BY-SA 2.5)，照片按屏幕裁切并叠加渐变。<br>© OpenStreetMap contributors · ODbL · Contains modified Copernicus Sentinel data 2025.<br><a href="./credits.html">地形数据声明及许可</a></small>')}
const go={
 home:hero,prepare:prep,board:side=>boardView(side||plan.side),resume,solo:(...a)=>lone.go(...a),
 begin:()=>saved()?panel('开始新的远征吗','正在进行的远征会被覆盖。',[['开始新的远征',begin],['取消',close]]):begin(),
 route:v=>{plan.side=v;prep()},tab:v=>{shelf=v;prep()},preset:v=>{plan=fresh(plan.side,v);prep()},wear:(k,i)=>{plan.worn[k]=+i;prep()},
 stock:(k,n)=>{plan.stock[k]=clamp(plan.stock[k]+ +n,0,supplies[k].max);prep()},hire:id=>{plan.crew=plan.crew.includes(id)?plan.crew.filter(x=>x!==id):[...plan.crew,id];prep()},kit:k=>{plan.kit[k]=!plan.kit[k];prep()},
 sheet:v=>{tab=v;side()},back:()=>{sub='';side()},view:()=>{sub='';if(inside===true){inside=false;open=false;stand('tent');if(!c.camp)s.x+=.9;look={x:0,y:-.03}}else{inside=true;open=true;look=tentView();if(!c.camp){s.x=-.9;s.d=1.9}}s.inside=inside;s.fov=72;aim=null;near=null;prompt_('');stop();sound?.cue('bag');side()},
 affairs:()=>{if(inside==='mess'||throwing||busy)return;open=!open;sub='';stop();side()},use:()=>act_(),dine,tins,visit,
 act:id=>later(C.acts[id].name,()=>C.act(c,id)),drill:train,sleep:()=>later('休息到早上',()=>{while(c.slot<2){C.acts.rest.run(c);c.slot++}C.settle(c);return C.night(c)}),
 rotate:i=>{const r=C.rotations[c.side][+i];later(C.rotationName(c,r),()=>C.rotate(c,r))},rest:()=>later(C.acts.rest.name,()=>C.act(c,'rest')),retreat:()=>panel('撤回大本营吗','剩余物资会一起带回，再次上山需要重新走一遍路线。',[['撤回大本营',()=>{close();inside=false;later('撤回大本营',()=>{C.descend(c)})}],['留在这里',close]]),
 job:(id,j)=>{setJob(c,id,j);save();side()},postpone:id=>{const who=postpone(c,id);save();side();toast('对方答应推迟一天。'+people[who].name.split('·')[0]+'明天会比较累。',5)},start:h=>{startAt=+h;side()},
 buy:k=>{C.buy(c,k);save();side()},talk,next:()=>{if(c.camp<5){sub='leave';pack=c.camp?c.pack:C.suggest(c)}else{sub='summit';plot=planning(c)}side()},
 load:(k,n)=>{pack[k]=clamp(Math.floor(pack[k])+ +n,0,c.base[k]||0);side()},leave,plan:(k,v)=>{plot[k]=+v;side()},
 bottle:n=>{plot.bottles+=+n;plot.flow=plot.bottles?plot.flow||2:0;side()},going:id=>{plot.going=plot.going.includes(id)?plot.going.filter(x=>x!==id):[...plot.going,id];const m=worn.mask.options[c.worn.mask].flow?bottlesFor(c,plot.going):0;plot.bottles=m;plot.flow=m?plot.flow||2:0;side()},
 summit,onward,flow:v=>setFlow(+v)
}
// E: whatever is in front of you.
function act_(){
 if(modal||busy||drill||throwing||!near)return
 if(screen==='climb'){const f=near;near=null;prompt_('');return pick_(f)}
 const n=near;near=null;prompt_('');stop();n.kind==='person'?talk(n.id):visit(n.id)
}
let pressed='',tapped=0;const a_=b=>b.dataset.cb!==undefined
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b||b.disabled||loading)return
 // The second half of a double click must not press what has just appeared under it.
 const id=JSON.stringify(b.dataset)+(a_(b)?b.textContent:''),hasty=e.timeStamp-tapped<350;tapped=e.timeStamp;if(e.detail>1&&hasty&&id!==pressed||modal&&!b.closest('#cover'))return
 pressed=id
 const a=b.dataset
 if(a.action)(screen==='solo'&&{pause:lone.pause,map:lone.map}[a.action]||actions[a.action])()
 if(a.go&&!(busy&&screen==='camp')){const [verb,...rest]=a.go.split(':');go[verb](...rest)}
 if(a.cb!==undefined)callbacks[+a.cb]?.()
 if(a.use){if(use(s,+a.use))save();bagView();update()}
})
window.addEventListener('keydown',e=>{
 // The practice at the camp page is braked with the same key.
 if(screen==='prep'&&modal&&$('catcher')&&e.code==='Space'){e.preventDefault();if(!e.repeat)callbacks[0]();return}
 if(!playing())return
 if(e.code==='Space')e.preventDefault()
 if(drill){drill.key(e.code,true);return}
 if(e.repeat)return
 if(modal){if(e.code==='Space'&&$('catcher')){callbacks[0]();return}if(e.code==='Escape'&&callbacks.length===1&&callbacks[0]===close)close();return}
 if(e.code==='Escape')return throwing?endTins():screen==='solo'?vista||lone.pause():pause()
 if(vista){if(['Space','KeyE','Enter'].includes(e.code)&&vista.t>1.2)onward();return}
 if(screen==='solo'){keys[e.code]=true;return lone.key(e.code)}
 if(screen==='camp'){
  if(busy)return
  if(e.code==='Tab'){e.preventDefault();return go.affairs()}
  if(throwing)return e.code==='Space'||e.code==='KeyE'?hold():undefined
  if(dining)return dining.key(e.code)
  if(/^(Key[WASD]|Arrow)/.test(e.code)&&open&&!s.inside){open=false;sub='';side()}
  keys[e.code]=true;if(e.code==='KeyE')act_();return
 }
 keys[e.code]=true
 if(e.code==='Space')auto=!auto
 if(e.code==='KeyB')bagView()
 if(e.code==='KeyE'&&!s.push)act_()
 if(e.code==='KeyF')feel()
 if(e.code==='KeyQ'||e.code==='KeyE'){const i=clamp(flows.indexOf(s.flow)+(e.code==='KeyE'?1:-1),0,3);if(flows[i]!==s.flow)setFlow(flows[i])}
 if(e.code==='KeyS'||e.code==='KeyW')auto=false
})
window.onkeyup=e=>{keys[e.code]=false;if(throwing&&(e.code==='Space'||e.code==='KeyE'))release();drill?.key(e.code,false)}
function resetFocus(){sound?.active(0);stop();if(loading)return;if(throwing)throwing.power=-1;if(screen==='climb'&&!modal)pause();else if(screen==='solo'&&!modal&&!vista)lone.pause();else if(playing())save()}
const awake=()=>{if(ctx&&ctx.state!=='running')ctx.resume().catch(()=>{})}
window.onfocus=()=>{awake();sound?.active(playing()&&(!modal||$('panel').querySelector('input'))?1:0)}
window.onblur=resetFocus
document.onvisibilitychange=()=>{
 if(document.hidden){resetFocus();lone.save();voice.stop();if(playing())keep(true);ctx?.suspend().catch(()=>{})}
 else{last=performance.now();window.onfocus()}
}
window.addEventListener('pagehide',()=>{lone.save();if(playing())keep(true)})
// iPhones only let sound start again inside a touch.
document.addEventListener('pointerup',()=>{if(playing())awake()},{passive:true})
// A phone can take the graphics memory back while the page is in the background.
$('view').addEventListener('webglcontextlost',e=>{e.preventDefault();save();lone.save();screen='lost';panel('画面被系统中断','手机把显存收回去了，重新载入以后可以从刚才的位置继续。',[['重新载入',()=>location.reload()]])})
document.addEventListener('contextmenu',e=>{if(touch&&e.target.tagName!=='IMG')e.preventDefault()})
document.addEventListener('gesturestart',e=>e.preventDefault())
$('hud').onpointerdown=e=>{
 if(throwing&&e.target.closest('#prompt')){e.currentTarget.setPointerCapture(e.pointerId);stickId='throw'+e.pointerId;return hold()}
 if(e.target.closest('button,#side,#bivy'))return
 // The lower left of the picture belongs to the walking thumb. The stick comes to it.
 const finger=e.pointerType!=='mouse',zone=finger&&e.clientX<innerWidth*.42&&e.clientY>innerHeight*.36
 if((zone||e.target.closest('#stick'))&&stickId==null&&getComputedStyle($('touch')).display!=='none'){
  e.currentTarget.setPointerCapture(e.pointerId);stickId=e.pointerId
  if(finger){const r=$('stick').getBoundingClientRect(),h=r.width/2,fit=(v,max)=>clamp(v,h+4,max-h-4);$('touch').style.transform='translate('+(fit(e.clientX,innerWidth)-r.left-h)+'px,'+(fit(e.clientY,innerHeight)-r.top-h)+'px)';$('touch').classList.add('held')}
  return move(e)
 }
 if(pointer)return
 e.currentTarget.setPointerCapture(e.pointerId);pointer=[e.pointerId,e.clientX,e.clientY,look.x,look.y]
}
const turnRate=()=>touch?.0062:.005
function move(e){
 if(stickId===e.pointerId){
 const r=$('stick').getBoundingClientRect()
 joy=[clamp((e.clientX-r.left-r.width/2)/34,-1,1),clamp((r.top+r.width/2-e.clientY)/34,-1,1)].map(v=>Math.abs(v)<.18?0:v)
 // Sideways steering keeps the walk going, pushing or pulling takes over.
 if(Math.abs(joy[1])>.35)auto=false
 $('stick').firstElementChild.style.transform='translate('+joy[0]*29+'px,'+(-joy[1]*29)+'px)'
 }else if(pointer?.[0]===e.pointerId){
 aim=aim&&s.fov!==72&&!throwing&&!modal?{x:look.x,y:look.y,fov:72}:null;dragged=performance.now()
 look.x=pointer[3]-(e.clientX-pointer[1])*turnRate()
 look.y=clamp(pointer[4]-(e.clientY-pointer[2])*turnRate(),-1.3,1.3)
 }}
$('hud').onpointermove=move
$('hud').onpointercancel=$('hud').onpointerup=e=>{
 if(stickId==='throw'+e.pointerId){stickId=null;return release()}
 if(stickId===e.pointerId){stickId=null;joy=[0,0];rest()}
 if(pointer?.[0]===e.pointerId)pointer=null
}
$('hud').ondblclick=e=>{if(!touch&&!e.target.closest('button')&&!modal)look=screen==='climb'&&auto?{x:walk,y:0}:{x:0,y:0}}
// Read by the tests: where the walker stands.
window.everest=()=>s&&{x:s.x,d:s.d,yaw:look.x}
window.everestSolo=()=>lone.look()
let shares=false
paint();hero();requestAnimationFrame(frame)
toy.can('share').then(a=>shares=!!a)
toy.watch(()=>{if(playing())keep(true)})
// A newer expedition from another device.
toy.fetchRun().then(run=>{
 const side=run?.value?.c?.side;if(side!=='S'&&side!=='N'||run.at<=(+localStorage.getItem(stamp)||0)+1000)return
 if(saved())cloud=run
 else{localStorage.setItem(storage,JSON.stringify(run.value));localStorage.setItem(stamp,run.at)}
 if(screen==='hero'&&!modal)hero()
}).catch(()=>{})
