import {Battle} from './battle.js'
import {Field} from './field.js'
import {Score} from './sound.js'
import {MusicBox} from './musicbox.js'
import {Hand,deal} from './hand.js'
import {Lesson} from './lesson.js'
import {drawModels,model,stats,illustrate} from './showroom.js'
import {roster,orders,spells,link,combos,friends,schools,charms,twists,newRun,rewardSet,routes,rand,mix} from './rules.js'
const $=s=>document.querySelector(s), all=s=>Array.from(document.querySelectorAll(s))
const game=$('#game'), screen=$('#screen'),overlay=$('#overlay'),tools=$('#tools'),score=new Score()
const cards=[null,...window.CLOW_CARDS],name=i=>cards[i].name
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
const storageKey='starSeal.siege.v2'
let memory={runs:0,clears:0,best:0,seen:[],sound:true,bgm:78,sfx:85,calm:reduce,songs:{}},run=null,mode=0,school=0,page='',modal='',paused=false,view=null,b=null
let selected=-1,speed=1,hand=null,lesson=null,endDelay=0,clock=0,lastFrame=0,announcement=0,toastTimer=0,bookId=1,bookFilter=0
let storeOK=true
try{let data=JSON.parse(localStorage.getItem(storageKey));if(data){Object.assign(memory,data.memory);run=data.run}}catch{storeOK=false}
const music=new MusicBox(score,memory)
let compact=false,worldW=1440,swapMode=false
function save(){
 try{localStorage.setItem(storageKey,JSON.stringify({memory,run}))}catch{storeOK=false}
}
function discover(ids){memory.seen=[...new Set([...memory.seen,...ids])]}
function resize(){
 const area=getComputedStyle(document.body),inset=k=>parseFloat(area.getPropertyValue('padding-'+k))||0
 const box=window.visualViewport
 let w=(box?.width||innerWidth)-inset('left')-inset('right'),h=(box?.height||innerHeight)-inset('top')-inset('bottom'),r=w<h
 if(r)[w,h]=[h,w]
 compact=matchMedia('(pointer:coarse)').matches||h<565||r
 worldW=Math.max(1440,Math.min(compact?1910:1730,Math.round(810*w/h)))
 game.style.left=((box?.offsetLeft||0)+inset('left')+(r?h:w)/2)+'px'
 game.style.top=((box?.offsetTop||0)+inset('top')+(r?w:h)/2)+'px'
 game.style.width=worldW+'px';game.classList.toggle('compact',compact)
 game.classList.toggle('roomy',worldW>=1580)
 game.classList.toggle('portrait',r)
 game.style.transform='translate(-50%,-50%) '+(r?'rotate(90deg) ':'')+'scale('+Math.min(w/worldW,h/810)+')'
 if(view){
  view.aspect=worldW*440/(1200*$('#stage').offsetHeight);view.mobile=compact
  if(hand?.drag||hand?.source)hand.abort()
  hand?.fan.resize();lesson?.position()
  if(hand){hand.fit();hud();hand.fan.frame(performance.now())}
  if(paused)view.draw(b,0,selected,-1)
 }
}
resize();addEventListener('resize',resize);window.visualViewport?.addEventListener('resize',resize)
const iconPaths={
 note:'<path d="M8 18V5l12-3v13 M8 9l12-3"/><ellipse cx="5" cy="18" rx="3" ry="2.5"/><ellipse cx="17" cy="15" rx="3" ry="2.5"/>',
 sound:'<path d="M3 9h4l5-5v16l-5-5H3z M15.5 8q4 4 0 8 M18 4q8 8 0 16"/>',
 mute:'<path d="M3 9h4l5-5v16l-5-5H3z M16 9l6 6m0-6-6 6"/>',
 full:'<path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/>',
 back:'<path d="M20 12H4m7-7-7 7 7 7"/>',
 book:'<path d="M12 6C9 4 6 4 2 5v14c4-1 7-1 10 1 3-2 6-2 10-1V5c-4-1-7-1-10 1v14M5 9l4 1m6 0 4-1"/>',
 pause:'<path d="M8 5v14M16 5v14" stroke-width="4"/>',
 close:'<path d="m5 5 14 14M5 19 19 5"/>',
 play:'<path d="M6 4v16l14-8z" fill="currentColor"/>',
 help:'<circle cx="12" cy="12" r="9.5"/><path d="M9 9a3 3 0 1 1 5 2c-1 1-2 1-2 3m0 3h.01"/>',
 bolt:'<path d="M14 2 4 14h7l-1 8 10-13h-7z"/>',
 shield:'<path d="M12 2 3 6c0 9 3 13 9 16 6-3 9-7 9-16z M12 7v10M7 12h10"/>',
 next:'<path d="m9 5 7 7-7 7"/>',
 shop:'<path d="M4 9h16l1 12H3z M8 11V7a4 4 0 1 1 8 0v4"/>',
 star:'<path d="m12 2 3 7 7 1-5 5 1 7-6-3.5L6 22l1-7-5-5 7-1z"/>'
}
const ic=k=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+iconPaths[k]+'</svg>'
const btn=(a,s,c='',dis=false,tip='')=>'<button data-a="'+a+'" class="'+c+'" '+(dis?'disabled ':'')+(tip?'title="'+tip+'" aria-label="'+tip+'"':'')+'>'+s+'</button>'
const glyph=(a,i,t)=>btn(a,ic(i),'round',false,t)
const art=(i,cl='')=>'<img draggable="false" class="art '+cl+'" alt="'+name(i)+'牌" src="'+cards[i].thumb+'">'
const row=(list,f)=>list.map(f).join('')
const pad=n=>String(n).padStart(2,'0')
const time=n=>pad(Math.floor(n/60))+':'+pad(Math.floor(n)%60)
const crest='<span class="crest"></span>'
const modes=['星夜','月蚀','无尽']
const portrait=i=>'<span class="portrait ally'+i+'" role="img" aria-label="'+friends[i][0]+'"></span>'
const bookLabel='库洛牌图鉴'
const tab=(ey,title,sub='')=>'<div class="heading"><small>'+ey+'</small><h1>'+title+'</h1>'+(sub?'<p>'+sub+'</p>':'')+'</div>'
const petals=()=>'<div class="petals">'+Array.from({length:24},(_,i)=>'<i style="left:'+((i*23)%105)+'%;animation-delay:-'+(i*2.45)+'s;animation-duration:'+(9+i%7*1.4)+'s"></i>').join('')+'</div>'
function toast(text){
 const n=$('#toast');n.innerHTML=text;n.hidden=false
 clearTimeout(toastTimer);toastTimer=setTimeout(()=>n.hidden=true,2100)
}
function toolBar(){
 tools.innerHTML=(page==='battle'?(lesson?'':btn('speed',speed+'×','round speed',false,'战斗速度'))+glyph('pause','pause','暂停 · Esc'):glyph('music','note','音乐盒与设置')+glyph('audio',memory.sound?'sound':'mute',memory.sound?'关闭声音':'开启声音')+glyph('full','full','全屏 · F'))
}
function scene(where,html,sound=where){
 hand?.reset();hand=null
 page=where;modal='';overlay.hidden=true;overlay.innerHTML='';paused=false;selected=-1;endDelay=0
 if(where!=='battle'){view=null;b=null;lesson=null}
 game.dataset.scene=where;screen.className=where
 screen.innerHTML=html;toolBar();music.scene(where==='choose'?'choose':where==='reward'?'reward':where==='map'&&run.step%7===3?'garden':sound);score.pause(false)
}
function dialog(id,content,cl=''){
 selected=-1;hand?.reset()
 modal=id;paused=true;overlay.hidden=false;overlay.innerHTML='<div class="panel '+cl+'">'+glyph('close','close','关闭')+content+'</div>'
}
function close(){
 if(modal==='music')music.scene(music.location)
 if(modal==='pause')score.pause(false)
 modal='';paused=false;overlay.hidden=true;overlay.innerHTML='';lastFrame=performance.now()
}
function home(){
 const can=run!=null
 scene('title',petals()+'<div class="titleBox">'+crest+
 '<div class="series"><i></i>库 洛 牌<i></i></div><h1>星<span>之</span>封印</h1>'+
 '<div class="tagline">✦　 星 灵 觉 醒　·　双 线 夜 战 　✦</div>'+
 '<div class="titleBtns">'+btn(can?'resume':'start',ic('play')+(can?'继续旅程':'开启旅程'),'primary begin')+
 (can?btn('start','新的旅程','secondary new'):'')+
 '<div class="minor">'+btn('train',ic('play')+'新手教学','ghost learn')+'<i></i>'+btn('book',ic('book')+'库洛牌','ghost')+'<i></i>'+btn('models',ic('star')+'星灵图鉴','ghost')+'<i></i>'+btn('help',ic('help')+'手册','ghost')+'</div></div></div>'+
 '<div class="record">收服　<b>'+memory.seen.length+'</b> / 53　　通关　<b>'+memory.clears+'</b>　　最远　<b>'+memory.best+'</b> 夜</div>'+
 (!storeOK?'<div class="warning">无法保存进度，请允许本地存储</div>':''),'menu')
}
function choose(){
 scene('choose',glyph('home','back','返回标题')+tab('✦　THE FIRST SPELL　✦','选择初始牌组','封印书散落在友枝町的夜空。收服库洛牌，在第七夜迎战「无」。')+
 '<div class="starters">'+row(schools,([title,style,desc,ids],i)=>btn('school-'+i,
 '<div class="fan">'+art(ids[0])+art(ids[1])+art(ids[3])+'</div><h2>'+title+'</h2><b>'+style+'</b><p>'+desc+'</p><div class="starterList">'+ids.map(name).join(' · ')+'</div>','starter '+(i===school?'chosen':'')))+
 '</div><div class="mode">'+row(modes,(m,i)=>btn('mode-'+i,m,'tab '+(i===mode?'on':'')))+
 '</div><div class="sub">'+['普通难度　·　适合第一次守护友枝町','高难度　·　敌方耐久与伤害上升','循环七夜　·　敌人持续变强，挑战生存纪录'][mode]+'</div>'+
 btn('begin','缔结契约　'+ic('next'),'primary enter'),'menu')
}
function start(){
 run=newRun(crypto.getRandomValues(new Uint32Array(1))[0],school,mode)
 memory.runs++;discover(run.deck);save();map()
}
function top(){
 return '<div class="nav">'+glyph('home','back','保存并回标题')+'<div class="family">'+crest+'<div><strong>'+schools[run.school][0]+'</strong><small>'+modes[run.mode]+'　·　第 '+(run.step+1)+' 夜</small></div></div>'+
 '<div class="resources"><span class="pink">♥</span> '+Math.ceil(run.hp)+' / '+run.max+'<span class="gold">✦</span> '+run.stars+'</div>'+
 btn('deck',ic('book')+'牌组　'+run.deck.length,'secondary')+btn('shop',ic('shop')+'星之工坊','secondary')+'</div>'
}
function routeTitle(o){return o.event?o.title:twists[o.twist][0]}
function pay(o){return o.boss?75:o.elite?62:38}
function relicStrip(){
 return '<div class="relics">'+(run.charms.length?row(run.charms,k=>btn('deck',charms[k][2]+' '+charms[k][0],'relic',false,charms[k][1])):'每战自动保存　 ·　 战后可消耗星砂强化牌组')+'</div>'
}
function map(){
 const opt=routes(run),idx=run.step%7,event=opt[0].event,base=run.step-idx
 const story=['友枝町上空张开了两座星桥。破开任一条路上的前塔，守住我们的封印书。','影灵分成了两队。走精英路线，胜利后可以多得一件魔法道具。','首领蓄力时，向预警路打出两张牌或触发一次连携。破咒成功可获得 14 星能。','选择一位同伴接替小可。收下礼物后，每场战斗都能按 Q 请这位同伴支援一次。','穿过庭院的夜雾，另一边的钟塔传来急促的警报。','星之钥匙开始发光。最后一次分岔，攒好迎接终夜的力量。','最后一张牌正在吞没整座小镇。用收服的魔法，给「无」一个新的名字。'][idx]
 const path='<div class="path">'+row([0,1,2,3,4,5,6],i=>{
   let v=routes(run,base+i)[0]
   return '<div class="node '+(i===idx?'active':i<idx?'done':'')+'"><div><b>'+(i<idx?'✓':v.event?'❀':v.boss?'☾':pad(i+1))+'</b></div><small>'+(i===idx?'今夜':v.event?'庭院':v.boss?i===2?'审判':'终夜':i<idx?'已通过':'交战')+'</small></div>'})+'</div>'
 let options=event?row(['核心修复 300，上限提升 100','获得 110 星砂','获得一件随机魔法道具'],(txt,i)=>btn('wish-'+i,portrait(i)+'<article><h2>'+friends[i][0]+'</h2><b>'+txt+'</b><p>'+friends[i][1]+'　·　'+friends[i][2]+'</p></article>','wish',i===2&&run.charms.length===charms.length)):
 row(opt,(o,i)=>btn('fight-'+i,'<div class="stamp">'+model(['wisp','archer','golem','bird','guard','mage','boss','boss'][o.twist],o.boss?174:143,-1,o.twist)+'</div><div class="battleInfo"><small>'+(o.boss?'首领之战':o.elite?'精英挑战':'常规战斗')+'</small><h2>'+routeTitle(o)+'</h2><p>'+twists[o.twist][1]+'</p><b>✦ '+pay(o)+' 星砂　'+(o.boss&&idx===6&&run.mode!==2?'封印「无」':'收服新牌'+(o.boss||o.elite?'　魔法道具':''))+'</b></div><span class="go">进入战斗 '+ic('next')+'</span>','route '+(o.boss||o.elite?'danger':'')))
 scene('map',top()+petals()+path+tab('NIGHT　'+pad(run.step+1),['初夜的星桥','岔路的抉择','月之审判','樱花庭院','城镇的回响','倒数的钟声','无与希望'][idx],story)+
 '<div class="choices">'+options+'</div>'+relicStrip()+btn('guide-2',model(orders[run.formation].leader,58,1,0,run.rank>0)+orders[run.formation].name+'　·　援军 '+run.rank+' 阶','mapOrder')+'<div class="foot">'+btn('help',ic('help')+'战斗手册','ghost')+'</div>','map')
}
function resume(){
 if(!run)return home()
 if(run.phase==='reward')reward()
 else if(run.phase==='battle')startFight(run.route)
 else map()
}
function wish(k){
 run.partner=k
 let msg
 if(k===0){run.max+=100;run.hp=Math.min(run.max,run.hp+300);msg='花瓣飘落，核心上限提升至 '+run.max}
 if(k===1){run.stars+=110;msg='获得 110 星砂'}
 if(k===2){let z=rewardSet(run).gift;if(z==null)return;run.charms.push(z);msg='获得'+charms[z][0]+'　'+charms[z][1]}
 advance();toast(msg)
}
function advance(){
 run.step++;run.found=0;run.phase='map';run.reroll=0;memory.best=Math.max(run.step,memory.best);save();map()
}
function confirmNew(){
 dialog('confirm',tab('✦','重新缔结契约','开始新旅程将替换现有进度，已收服的图鉴和纪录会保留。')+
 '<div class="buttons">'+btn('close','再想想','secondary')+btn('reset','开启新旅程','primary')+'</div>','narrow')
}
function inDeckCombo(i,deck){
 let matches=deck.filter(j=>link(i,j)>=0)
 return matches.length?matches.length+' 张可连携　·　'+matches.slice(0,3).map(name).join(' / '):'独立施法'
}
function victory(){
 run.kills+=b.kills;run.casts+=b.casts;run.time+=b.t;run.links+=b.links
 run.hp=Math.ceil(b.home.hp);run.wins++;run.stars+=pay(run.route)
 run.found=b.found;run.bounty=b.found&&b.found!==53?15:0;run.stars+=run.bounty
 run.prevTime=b.t;run.prevLinks=b.links
 let hp=run.hp;run.hp=Math.min(run.max,run.hp+70+(run.charms.includes(7)?100:0));run.healed=run.hp-hp
 run.gift=null;memory.best=Math.max(memory.best,run.step+1)
 if(run.step%7===6){discover([53]);memory.clears++;if(run.mode!==2)return finish(true)}
 if(run.route.elite||run.route.boss){
  run.gift=rewardSet(run).gift
  if(run.gift!=null)run.charms.push(run.gift)
 }
 run.phase='reward';save();reward()
}
function reward(keepMode=false){
 if(!keepMode)swapMode=false
 let gift=run.gift!=null?charms[run.gift]:null
 const list=rewardSet(run).opts
 const value=i=>run.deck.filter(j=>link(i,j)>=0).length-.85*spells[i].cost
 const recommended=list.slice().sort((a,b)=>value(b)-value(a))[0]
 scene('reward',petals()+tab('VICTORY　 ·　 '+time(run.prevTime)+'　 ·　 '+run.prevLinks+' 次连携','收服新的库洛牌',(swapMode?'选新牌后再指定要换下的旧牌':'选择一张加入牌组')+(run.rank<3?'　·　援军升一阶':'')+'　 ·　 获得 '+(pay(run.route)+run.bounty)+' 星砂　 ·　 核心修复 '+run.healed)+
 '<div class="bonus">'+(gift?'✦ 获得「'+gift[0]+'」　'+gift[1]:'')+'</div>'+
 '<div class="draft '+(list.length===4?'four':'')+'">'+row(list,i=>btn('take-'+i,(i===run.found?'<span class="caught">追牌</span>':'')+(i===recommended?'<span class="suggest">推荐</span>':'')+art(i)+'<div><small>'+cards[i].en+'　·　'+spells[i].cost+' 魔力</small><h2>'+name(i)+'　'+spells[i].title+'</h2><p>'+spells[i].desc+'</p><b>'+inDeckCombo(i,run.deck)+'</b></div>','pick'))+'</div>'+
 '<div class="buttons">'+btn('toggleSwap',swapMode?'改为直接加入':'改为替换旧牌','secondary '+(swapMode?'swap':'') ,false,'切换收服方式，可免费换下一张旧牌')+btn('reroll','换一组　✦ 15','secondary',run.stars<15||!list.length)+btn('skip','放弃收服　获得 25 星砂','secondary')+btn('deck','查看牌组','secondary')+'</div><div class="sub">✦　持有 '+run.stars+' 星砂</div>','win')
}
function finish(win){
 const r=run
 if(!win){r.kills+=b.kills;r.time+=b.t;r.casts+=b.casts;r.links+=b.links}
 const last=r.step%7===6&&win
 run=null;save()
 const line=last?'当散落的魔法汇成一颗星，「无」终于有了归处。封印书上浮现出一个新的名字——希望。':r.mode===2?'星桥融进黎明。你已走过 '+r.step+' 夜，下一次能走多远？':'影灵穿过了最后一道防线。试试在强袭前留好援军，或用连携夺回中线。'
 scene('end',petals()+'<div class="ending">'+(last?art(53):crest)+tab(win?'✦　THE HOPE　✦':'✦　NIGHT '+pad(r.step+1)+'　✦',win?'希望，诞生了':'封印破碎',line)+
 '<div class="stats">'+row([[r.wins,'胜场'],[r.kills,'击退'],[r.casts,'施法'],[r.links,'连携'],[time(r.time),'战斗用时']],([v,k])=>'<div><b>'+v+'</b>'+k+'</div>')+'</div><div class="buttons">'+btn('home','返回标题','secondary')+btn('start','再来一局','primary')+'</div></div>',win?'win':'lose')
 score.effect(win?'win':'lose')
}
function shopTab(tab=0){
 const owned=run.deck,offered=mix(charms.map((_,i)=>i),rand(run.seed+313*run.step)).filter(k=>!run.charms.includes(k)).slice(0,2)
 const list=tab===0?'<div class="wares">'+btn('repair','<b>♥　核心修复</b><p>恢复 150 生命，最多到上限。</p>✦ 35','ware',run.stars<35||run.hp>=run.max)+row(offered,i=>btn('buy-'+i,'<b>'+charms[i][2]+'　'+charms[i][0]+'</b><p>'+charms[i][1]+'</p>✦ 85','ware',run.stars<85))+'</div>':
 '<div class="deckGrid">'+row(owned,id=>btn((tab===1?'upgrade-':'remove-')+id,art(id)+'<b>'+name(id)+(run.plus.includes(id)?' ✦':'')+'</b><small>'+spells[id].title+'　'+price(id)+' 费</small>','slot',tab===1?(run.plus.includes(id)||run.stars<45):(owned.length<=6||run.stars<25),spells[id].desc))+'</div>'
 dialog('shop',tabTitle('星之工坊','♥ '+run.hp+' / '+run.max+'　　 ✦ '+run.stars+' 星砂')+
 '<div class="mode">'+row(['补给','转化为小樱牌','精简牌组'],(s,i)=>btn('store-'+i,s,'tab '+(tab===i?'on':'')))+'</div>'+
 '<div class="sub">'+['购买后整趟旅程生效','点击牌面转化　·　每张花费 45 星砂，永久少耗 1 魔力，限本次旅程','点击牌面移除　·　每张花费 25 星砂，至少保留 6 张'][tab]+'</div>'+list,'wide')
}
const price=id=>spells[id].cost-(run?.plus.includes(id)?1:0)
function tabTitle(title,sub){return '<h2 class="sectionTitle">'+title+'</h2><p class="sub">'+sub+'</p>'}
function deck(){
 dialog('deck',tabTitle('我的牌组','✦ 标记为已转化的小樱牌　·　点击牌面查看详细效果')+
 '<div class="deckGrid">'+row(run.deck,id=>btn('read-'+id,art(id)+'<b>'+name(id)+(run.plus.includes(id)?' ✦':'')+'</b><small>'+spells[id].title+'　'+price(id)+' 费</small>','slot'))+
 '</div><div class="keeps">'+(run.charms.length?row(run.charms,i=>'<p><b>'+charms[i][2]+' '+charms[i][0]+'</b>　'+charms[i][1]+'</p>'):'暂无魔法道具　·　挑战精英或在星之工坊购买')+'</div>','wide')
}
function book(id=bookId,filter=bookFilter,fromDeck=false){
 bookFilter=filter;const list=cards.slice(1).map((_,i)=>i+1).filter(i=>filter===0||(filter===1?memory.seen.includes(i):!memory.seen.includes(i)))
 if(!list.includes(id))id=list[0]
 if(id)bookId=id
 const a=cards[id]
 let combosOf=id?combos.filter(([u,v])=>u.includes(id)||v.includes(id)).map(([u,v,t])=>'<p><b>'+t+'</b>　搭配 '+(u.includes(id)?v:u).map(name).join('、')+'</p>').join(''):''
 const detail=id?art(id)+'<article><small>'+a.en+'　·　'+a.episode+'</small><h2>'+a.name+'　'+spells[id].title+'</h2>'+btn('demo-'+id,ic('play')+'魔法演示','spellDemo')+'<b>'+(id===53?'终夜魔法':spells[id].cost+' 魔力')+'　'+(memory.seen.includes(id)?'已收服':'未收服')+'</b><p>'+spells[id].desc+'</p>'+combosOf+'<hr><p>'+a.power+'</p><p>'+a.story+'</p></article>':'<p>此分类暂时没有卡牌。</p>'
 dialog(fromDeck?'bookDeck':'book','<div class="bookH">'+(fromDeck?glyph('deck','back','返回牌组'):'')+'<h2>'+bookLabel+'</h2>'+row(['全部 53','已收服 '+memory.seen.length,'未收服 '+(53-memory.seen.length)],(s,i)=>btn('filter-'+i,s,'tab '+(i===filter?'on':'')))+'</div>'+
 '<div class="catalog"><div class="index">'+row(list,i=>btn('read-'+i,name(i),'symbol '+(id===i?'on ':'')+(memory.seen.includes(i)?'have':'')))+'</div><div class="detail">'+detail+'</div></div>','wide')
}
function help(n=0){
 if(n===2)return tactic()
 const list=n?'<div class="links">'+row(combos,([a,z,title,desc])=>'<div><b>'+title+'</b>　'+a.map(name).join(' / ')+' ＋ '+z.map(name).join(' / ')+'<p>'+desc+'</p></div>')+'</div>':
 '<div class="how">'+row([
 ['01','按住读牌，拖到战线','轻点手牌暂停读牌。按住横滑可逐张查看，拖到上路或下路松手释放，拖回手牌取消。空手点另一路可让星使换路。'],
 ['02','破塔后直攻核心','粉色是我方，紫色是敌方。伙伴自动行进、对战。击破任一条路的前塔就能从那一路攻打核心，击破核心即获胜。'],
 ['03','拖援军，应对强袭','第二战起，倒计时结束时越过中线的敌军会偷袭核心。直接拖左下角的编队或援军到战线支援。82 秒后双方核心持续失血。'],
 ['04','连携与封印解除','6 秒内依次打出相配的两张牌，顺序不限。金色牌框提示可连携。施法与击退敌人积攒星能，满后按空格召来星术师并轰击双路。'],
 ['05','限时追牌','开战 18 秒内，让伙伴走到金色标记。胜后多 15 星砂，可选该牌。终夜追到「无」改为立即获得 35 星能。'],
 ['06','快捷键与存档','1–4 或 E 配合 W / S 施放手牌或援军，R 换队，T 换路，Q 支援，Esc 暂停，F 全屏。自动保存，离开后从本战开头继续。']
 ],([k,t,d])=>'<section><b>'+k+'　'+t+'</b><p>'+d+'</p></section>')+'</div>'
 dialog('help','<div class="bookH"><h2>战斗手册</h2>'+btn('guide-0','战斗基础','tab '+(!n?'on':''))+btn('guide-1','连携配方','tab '+(n?'on':''))+btn('guide-2','援军与破咒','tab')+'</div>'+list,'wide')
}
function train(next='home'){
 lesson=new Lesson(next)
 startFight({twist:0})
}
function exitLesson(){
 const next=lesson.next
 memory.trained=true;save()
 if(next==='choose')choose();else home()
}
function lessonEnd(){
 memory.trained=true;save();score.effect('win')
 dialog('graduate',tab('✦　05 / 05　✦','星桥练习完成','你用「翔 ＋ 剑」击破了前塔，派援军守住下路，再用封印解除击破核心。')+
  '<div class="buttons">'+btn('replay','再练一次','secondary')+btn('skipLesson',lesson.next==='choose'?'选择初始牌组':'返回标题','primary')+'</div>','narrow')
}
function startFight(route){
 const match=lesson?newRun(410,0,0):run
 if(!lesson){run.route=route;run.phase='battle';save()}
 let title=routeTitle(route)
 const hp=(id,word)=>'<div class="hp '+id+'"><div><b>'+word+'</b><span id="'+id+'val"></span></div><div class="hpTrack"><i id="'+id+'bar"></i></div></div>'
 const buddy=match.partner??3
 const field=(lesson?lesson.header(btn,portrait):'<div class="fightHead">'+btn('friend',portrait(buddy)+'<span>'+friends[buddy][1]+'<br><kbd>Q</kbd> <small>支援</small></span>','buddy',false,friends[buddy][0]+'　'+friends[buddy][2]+'每战限一次。')+glyph('guide-0','help','战斗手册')+hp('ours','封印核心')+
 '<div class="timer"><strong>'+title+'</strong><span id="time"></span></div>'+hp('enemy',route.twist===7?'「无」的核心':'暗影核心')+'</div>')+
 '<div id="stage" class="twist'+route.twist+'"><canvas id="battle" aria-label="上路与下路战场"></canvas><div id="announce"></div><div id="cutin"></div></div>'+
 '<div class="console"><div class="energy"><div><span>'+ic('bolt')+'魔力</span> <b id="mana"></b> / 10</div><div class="segments">'+row([...Array(10)],()=>'<i></i>')+'</div>'+
 '<div id="orders">'+row(orders,(o,i)=>btn('order-'+i,o.name,'order'))+'</div>'+
 btn('aid','<span id="emblem"></span><span id="aid">援军</span><kbd>E</kbd>','secondary summon')+'</div>'+
 '<div class="centerHand"><div class="notes"><div id="tipCard"></div><div id="inspect" hidden></div><div id="hint"></div></div>'+
 '<div class="hand"><canvas id="fan3d" aria-hidden="true"></canvas>'+row([0,1,2,3],i=>btn('hand-'+i,'','card'))+'</div></div>'+
 '<div class="rightHand"><div class="next"><small>下张</small><div id="next"></div></div>'+
 btn('ult','<div class="meter"><span id="charge"></span></div><strong>封印解除</strong><kbd>空格</kbd>','ultimate')+'</div></div>'+
 '<div id="held" class="held" hidden></div>'+(lesson?'<div id="demo" aria-hidden="true"></div>':'')
 scene('battle',field,lesson?'garden':route.elite?'elite':'stage'+route.twist)
 view=new Field($('#battle'),score,announce,memory)
 view.aspect=worldW*440/(1200*$('#stage').offsetHeight);view.mobile=compact
 b=new Battle(match,route,(...args)=>{view.event(...args);if(args[0]==='friend')supportSplash(args[1])});announcement=0
 hand=new Hand(b,view,score,{refresh:hud,issue,cast,order:setOrder,unselect:()=>selected=-1,notice:msg=>announce(msg,'#ffe6ac')})
 lesson?.setup(b,view)
 hud();hand.fan.frame(performance.now());view.draw(b,0,selected,-1);lastFrame=performance.now()
}
function announce(s,col,delay=1){
 const a=$('#announce');a.textContent=s;a.style.color=col;a.classList.add('show');announcement=delay
}
function hud(){
 if(!b||!hand)return
 const put=(s,v)=>{let e=$(s);if(e.textContent!==String(v))e.textContent=v}
 if(!lesson){
  $('.buddy').disabled=b.called
  for(let [sel,f] of [['ours',b.home],['enemy',b.away]]){
   put('#'+sel+'val',Math.ceil(f.hp)+' / '+f.max)
   $('#'+sel+'bar').style.width=(100*f.hp/f.max)+'%'
  }
  put('#time',time(b.t));$('.timer').classList.toggle('urgent',b.enraged)
 }
 const moving=hand.moving,d=hand.drag,active=moving?d.i:hand.slot>=0?hand.slot:selected
 const chosen=moving&&d.i===4?d.form:b.formation
 put('#mana',Math.floor(b.mana))
 all('.segments i').forEach((e,k)=>e.style.setProperty('--fill',Math.max(0,Math.min(1,b.mana-k))*100+'%'))
 let able=b.support<=0
 const form=orders[chosen]
 const recovery=1-b.support/((b.has(8)?5:7.5)+(b.deployed===2?1:0))
 $('.summon').style.setProperty('--recovery',Math.max(0,recovery))
 hand.pad.style.setProperty('--link',b.linkTime/6)
 all('.order').forEach((e,i)=>e.classList.toggle('on',i===chosen))
 if($('#emblem').dataset.i!=chosen){$('#emblem').dataset.i=chosen;$('#emblem').innerHTML=model(form.leader,65,1,0,b.rank>0)}
 score.intensity(Math.max(b.enraged?.98:b.route.boss?.28:0,1-b.home.hp/b.home.max))
 put('#aid',able?form.name+'援军':Math.ceil(b.support)+'s　'+form.name)
 $('.summon').className='secondary summon'+(active===4?' active':'')+(able?'':' dim')
 $('.ultimate').className='ultimate'+(b.charge>=100?' ready':'')
 $('.meter').style.setProperty('--angle',(b.charge*3.6)+'deg')
 put('#charge',b.charge>=100?'✦':Math.floor(b.charge)+'%')
 let preview=b.queue[0]
 if($('#next').dataset.id!=preview){$('#next').dataset.id=preview;$('#next').innerHTML=art(preview)+'<b>'+name(preview)+'</b>'}
 let links=[]
 hand.cards.forEach((el,k)=>{
  let i=b.hand[k],sy=b.combo(i),cheap=b.mana>=b.cost(i)
  if(sy>=0)links.push('「'+name(i)+'」→ '+combos[sy][2])
  if(el.dataset.id!=i){
   deal(el,i,k,b)
   score.effect('deal',k)
  }
  el.classList.toggle('active',active===k)
  el.classList.toggle('dim',!cheap)
  el.classList.toggle('combo',sy>=0)
 })
 hand.update(selected,lesson?.goal)
 let hint
 if(moving){
  const reason=issue(d.i,d.form,hand.hover)
  hint=reason|| (hand.hover<0?'松手收回':(hand.hover?'下路':'上路')+'松手释放')
 }else if(lesson)hint=lesson.goal?.label||'✦　练习完成　✦'
 else if(selected>=0)hint='W 上路　 /　 S 下路'
 else hint=b.channeling()?((b.bossLane?'下':'上')+'路破咒　·　还需 '+(2-b.seals)+' 张牌或一次连携　'+b.nextBoss.toFixed(1)+'s'):
  b.t>82?'星桥崩塌！双方核心持续损血':links.length?'✦ 连携 '+Math.ceil(b.linkTime)+'s　'+links[0]:
  b.stop?'时间停滞　'+b.stop.toFixed(1)+'s':b.level>0&&b.nextWave<=3?'守住'+(b.intent?'下':'上')+'路中线，或用眩晕打断强袭':
  b.t<6&&run.step===0?'上路冲过金标可追牌':'横滑读牌　·　上拖施法'
 put('#hint',hint)
 $('#hint').classList.toggle('urgent',b.channeling()&&active<0)
 $('#hint').classList.toggle('linked',!!links.length||active>=0||!!lesson)
}
function issue(i,form,l=-1){
 if(!b||b.outcome||paused)return '战斗暂停'
 if(lesson){
  const warning=lesson.issue(i,form,l)
  if(warning)return warning
 }
 if(i===4&&b.support>0)return '援军冷却 '+Math.ceil(b.support)+'s'
 if(i<4&&b.mana<b.cost(b.hand[i]))return '魔力不足'
 return ''
}
function select(i){
 if(!b||paused||b.outcome)return
 hand.reset()
 selected=selected===i?-1:i;score.effect('select');hud()
}
function cast(i,form,l,point){
 const warning=issue(i,form,l)
 if(warning){announce(warning,'#ffdfbb');return}
 if(i===4&&b.formation!==form)setOrder(form)
 const ok=i===4?b.reinforce(l):b.cast(i,l,point)
 if(ok){
  selected=-1
  if(lesson)lesson.pass()
 }
 hud()
}
function shift(l){
 if(!b||paused||b.outcome)return
 const warning=lesson?.issue(5,b.formation,l)
 if(warning){announce(warning,'#ffdfbb');return}
 if(b.shift(l)){lesson?.pass();hud();return}
 if(!b.hero?.hp)announce('星使倒下　·　封印解除可唤回她','#ffcbec')
 else if(b.hero.lane===l)announce('星使在这一路　·　点另一路换位','#91ffce')
 else if(b.shiftCD>0)announce('换路冷却　·　'+Math.ceil(b.shiftCD)+' 秒','#ffe7af')
 else announce('星使暂时被困住了','#ffe7af')
}
function pause(){
 if(!b||b.outcome)return
 score.pause(true)
 if(lesson)return dialog('pause',tab('✦　星桥练习　✦','暂停练习','练习不会改变正式旅程的进度。')+
  '<div class="buttons">'+btn('close','继续练习','primary')+btn('replay','从头练习','secondary')+btn('skipLesson',lesson.next==='choose'?'跳过教学':'回标题','secondary')+'</div>','narrow')
 dialog('pause',tab('✦　NIGHT '+pad(run.step+1)+'　✦','时间暂停',twists[b.twist][1])+
 '<div class="buttons">'+btn('close','继续战斗','primary')+btn('audio',ic(memory.sound?'sound':'mute')+(memory.sound?'静音':'开启声音'),'secondary')+
 btn('music',ic('note')+'音乐盒','secondary')+btn('guide-2','战术','secondary')+btn('home','回标题','secondary')+'</div><p class="sub">'+friends[b.partner][0]+'　·　'+friends[b.partner][2]+' 每战限一次。<br>返回标题后，再次进入将从本战开头继续。</p>','narrow')
}
function loop(stamp){
 let frame=Math.max(0,Math.min((stamp-lastFrame)/1000,.1));lastFrame=stamp
 if(!document.hidden)drawModels(stamp)
 if(b&&!paused&&!document.hidden){
  const slow=view.focus>0&&!memory.calm
  view.focus=Math.max(0,view.focus-frame)
  const rate=b.outcome?1:hand.reading?0:lesson?1:hand.moving?.27:hand.source?.4:speed*(slow?.38:(selected>=0?.56:1))
  const dt=frame*rate
  if(!b.outcome){
   let carry=lesson?lesson.elapsed(dt):dt
   while(carry>.00001&&!b.outcome){let d=Math.min(carry,1/45);b.tick(d);carry-=d}
   if(announcement>0){announcement-=frame;if(announcement<=0)$('#announce').classList.remove('show')}
   if(b.outcome){hand.reset();announce(b.outcome==='win'?'✦  封印成功  ✦':'核心破碎','#ffdf9a',1)}
   clock+=frame;if(clock>.095||b.outcome){hud();clock=0}
  }
  hand.fan.frame(stamp)
  view.draw(b,dt,hand.moving?hand.drag.i:selected,hand.hover)
  if(b.outcome){
   endDelay+=frame
   if(endDelay>(lesson?1.36:.83)){
    if(lesson)lessonEnd()
    else if(b.outcome==='win')victory()
    else finish(false)
   }
  }
 }
 requestAnimationFrame(loop)
}
function album(){
 dialog('music',music.panel(btn),'wide musicPanel')
}
function volume(){
 score.setVolumes(memory.bgm/100,memory.sfx/100)
}
overlay.addEventListener('input',e=>{
 const key=e.target.dataset.volume
 if(key==='bgm'||key==='sfx'){
  memory[key]=+e.target.value;$('#v'+key).textContent=memory[key]+'%';volume();save()
  if(key==='sfx')score.effect('shield')
 }
})
let pose=0,skin=0,unit=9
function models(k=unit){
 const lord=k===7||k===8
 if(unit!==k){skin=k===6?2:0;pose=0}
 unit=k
 let [kind,title,role,desc]=roster[k]
 const tabs=(arr,active,cmd)=>row(arr,(s,i)=>btn(cmd+'-'+i,s,'tab '+(i===active?'on':'')))
 dialog('models','<div class="bookH"><h2>星灵图鉴</h2>'+tabs(lord?['初始形态','二阶段']:k===9?['初始形态','升阶']:k===6?['光灵','升阶','影团']:['星灵','升阶','暗影'],skin,'skin')+'</div>'+
 '<div class="cabinet"><div class="unitList">'+row(roster,([q,t],i)=>btn('model-'+i,model(q,i===9?100:79,i>=6&&i<9?-1:1,i-1)+'<span>'+t+'</span>','unit '+(i===k?'chosen':'')))+'</div>'+
 '<div class="viewer"><canvas id="liveModel" width="984" height="836" data-pick="'+k+'" data-style="'+skin+'" data-move="'+pose+'"></canvas>'+
 '<div>'+tabs(['待机','行进','攻击','受击'],pose,'pose')+'</div></div>'+
 '<div class="dossier"><small>星灵录　·　'+pad(k+1)+'</small><h1>'+title+'</h1><b>'+role+'</b><p>'+desc+'</p><div class="stats">'+stats(k)+'</div><small>基础属性　·　实际数值随战况变化</small></div></div>','wide')
}
function tactic(){
 dialog('help','<div class="bookH"><h2>战斗手册</h2>'+btn('guide-0','战斗基础','tab')+btn('guide-1','连携配方','tab')+btn('guide-2','援军与破咒','tab on')+'</div>'+
 '<div class="tactics">'+row(orders,(o,i)=>btn('deploy-'+i,model(o.leader,118,1,0,true)+'<h2>'+o.name+'</h2><b>'+o.skill+'</b><p>'+o.desc+'</p><small>'+(run?'选用编队':'冷却 '+(i===2?'8.5':'7.5')+' 秒')+'</small>','lineup '+((b?.formation??run?.formation)===i?'chosen':''),!run))+'</div>'+
 '<div class="tips"><p><b>援军升阶</b>　每收服一张新牌，援军队长升一阶，最多三阶。每阶增加 13% 生命与攻击、10 护盾。</p><p><b>首领破咒</b>　蓄力 4.5 秒内，向预警路打出两张牌或触发一次连携，打断施法并获得 14 星能。敌方核心半血后施法更频繁。</p></div>','wide')
}
function setOrder(i,fromGuide=false){
 if(lesson){if(i!==0)announce('练习先用坚守援军','#ffe6ac');return}
 if(!run)return
 if(b)b.order(i)
 run.formation=i;save()
 if(fromGuide){score.pause(false);close()}
 if(b){selected=-1;hud()}
 else if(page==='map')map()
}
function offerSwap(id){
 dialog('swap',tabTitle('用「'+name(id)+'」替换一张牌','点选要离队的旧牌。新牌保留原始费用，移除旧牌会失去其转化。')+
 '<div class="deckGrid">'+row(run.deck,j=>btn('swap-'+j+'-'+id,art(j)+'<b>'+name(j)+(run.plus.includes(j)?' ✦':'')+'</b><small>'+spells[j].title+'　'+price(j)+' 费</small>','slot'))+'</div>'+
 btn('close','返回选牌','secondary'),'wide')
}
function take(id,oldId){
 if(run.phase!=='reward'||!rewardSet(run).opts.includes(id))return
 if(oldId){
  run.deck[run.deck.indexOf(oldId)]=id
  run.plus=run.plus.filter(i=>i!==oldId)
 }else run.deck.push(id)
 discover([id])
 const promote=(run.rank??0)<3
 if(promote)run.rank=(run.rank||0)+1
 score.effect(promote?'promote':'reward');advance()
 toast('收服「'+name(id)+'」　'+(promote?'援军队长升至 '+run.rank+' 阶':spells[id].title))
}
function supportSplash(i){
 const cut=$('#cutin')
 if(!cut||memory.calm)return
 cut.innerHTML=portrait(i)+'<div><b>'+friends[i][0]+'</b><strong>'+friends[i][1]+'</strong></div>'
 cut.classList.remove('fly');void cut.offsetWidth;cut.classList.add('fly')
}


function action(a){
 let [cmd,idx]=a.split('-'),k=Number(idx)
 if(cmd!=='hand'&&cmd!=='aid'&&cmd!=='ult')score.effect('tap')
 switch(cmd){
  case 'audio':memory.sound=!memory.sound;score.setEnabled(memory.sound);music.sync();save();toolBar();if(modal==='pause')pause();if(modal==='music')album();break
  case 'music':score.pause(false);music.library='auto';album();break
  case 'calm':memory.calm=!memory.calm;save();album();break
  case 'listen':{
   const y=$('.musicList').scrollTop
   music.selected=idx;memory.sound=true;score.setEnabled(true);music.sync();save();toolBar();album();$('.musicList').scrollTop=y;break
  }
  case 'mix':memory.original=k===1;save();music.selected=null;music.sync();album();break
  case 'pin':
   if(memory.songs[music.location]===music.playing)delete memory.songs[music.location]
   else memory.songs[music.location]=music.playing
   memory.original=false;music.selected=null;save();music.sync();album();break
  case 'shelf':music.library=['auto','score','midi'][k];album();break
  case 'models':models();break
  case 'model':models(k);break
  case 'skin':skin=k;models();break
  case 'pose':pose=k;models();if(k===2)score.effect(unit>=7?'heavy':'slash');break
  case 'demo':$('.cardEffect')?.remove();score.effect(illustrate(k,$('.detail')),k);break
  case 'order':setOrder(k);break
  case 'deploy':setOrder(k,true);break
  case 'full':(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.())?.catch(()=>toast('当前窗口无法进入全屏'));break
  case 'home':home();break
  case 'start':if(run){confirmNew();break}
  // A new journey starts with practice until the lesson has been completed or skipped.
  case 'reset':if(memory.trained)choose();else train('choose');break
  case 'train':train(run?'home':'choose');break
  case 'replay':train(lesson.next);break
  case 'skipLesson':if(lesson)exitLesson();break
  case 'mode':mode=k;choose();break
  case 'school':school=k;choose();break
  case 'begin':start();break
  case 'resume':resume();break
  case 'close':
   if(modal==='graduate')return exitLesson()
   if(modal==='music'&&b){music.scene(music.location);pause();return}
   if(modal==='help'&&b){score.pause(false)}
   close();break
  case 'book':book();break
  case 'read':book(k,modal==='deck'?0:bookFilter,modal==='deck'||modal==='bookDeck');break
  case 'filter':book(bookId,k,modal==='bookDeck');break
  case 'deck':deck();break
  case 'help':case 'guide':help(k||0);break
  case 'shop':case 'store':shopTab(k||0);break
  case 'repair':run.stars-=35;run.hp=Math.min(run.max,run.hp+150);save();map();shopTab();break
  case 'buy':run.stars-=85;run.charms.push(k);save();map();shopTab();break
  case 'upgrade':run.stars-=45;run.plus.push(k);save();map();shopTab(1);score.effect('reward');break
  case 'remove':run.stars-=25;run.deck=run.deck.filter(i=>i!==k);run.plus=run.plus.filter(i=>i!==k);save();map();shopTab(2);break
  case 'wish':wish(k);break
  case 'fight':startFight(routes(run)[k]);break
  case 'pause':pause();break
  case 'speed':speed=speed===1?2:1;toolBar();break
  case 'friend':if(b&&!paused&&!lesson)b.call();hud();break
  case 'ult':
   if(!paused&&b&&!b.outcome){
    const why=lesson?.issue(6,b.formation,-1)
    if(why)announce(why,'#ffdb91')
    else if(!b.ultimate())announce('施法或击退敌人积攒星能','#ffdb91')
    else lesson?.pass()
    hud()
   }
   break
  case 'take':if(swapMode)offerSwap(k);else take(k);break
  case 'toggleSwap':swapMode=!swapMode;reward(true);break
  case 'swap':take(+a.split('-')[2],k);break
  case 'skip':run.stars+=25;advance();break
  case 'reroll':run.stars-=15;run.reroll++;save();reward(true);break
 }
}
const canPlay=()=>b&&!paused&&!b.outcome
let tapStart=null,handledTap=null
document.addEventListener('pointerdown',e=>{
 music.unlock()
 if(!e.isPrimary)return
 tapStart=null;handledTap=null
 if(!canPlay())return
 hand.down(e)
 // After a fast swipe some mobile browsers omit the next synthetic click.
 if(!hand.drag&&e.pointerType==='touch')tapStart={id:e.pointerId,x:e.clientX,y:e.clientY}
})
document.addEventListener('pointerover',e=>{if(canPlay())hand.enter(e)})
document.addEventListener('pointerout',e=>{if(canPlay())hand.leave(e)})
document.addEventListener('pointermove',e=>{
 if(tapStart?.id===e.pointerId&&Math.hypot(e.clientX-tapStart.x,e.clientY-tapStart.y)>14)tapStart=null
 if(canPlay())hand.move(e)
})
document.addEventListener('pointerup',e=>{
 if(!canPlay())return
 if(hand.drag){hand.up(e);return}
 if(tapStart?.id===e.pointerId){
  handledTap=tapStart;tapStart=null
  if(Math.hypot(e.clientX-handledTap.x,e.clientY-handledTap.y)<=14)activate(e)
 }
})
for(const event of ['pointercancel','lostpointercapture'])document.addEventListener(event,e=>{
 if(tapStart?.id===e.pointerId)tapStart=null
 if(hand?.drag?.id===e.pointerId)hand.abort()
})
addEventListener('blur',()=>{if(hand?.drag)hand.abort()})
document.addEventListener('click',e=>{
 if(handledTap&&e.detail&&(e.pointerId===handledTap.id||Math.hypot(e.clientX-handledTap.x,e.clientY-handledTap.y)<=15)){
  handledTap=null;return
 }
 activate(e)
})
function activate(e){
 if(score.enabled&&!score.paused&&score.ctx?.state!=='running')music.unlock()
 const el=e.target.closest('button[data-a]')
 // Pointer capture sends the synthesized click back to the source. It never aims.
 if(el?.matches('.card,.summon,.order')){
  if(!e.detail&&canPlay()&&!hand.drag){
   if(el.matches('.order'))setOrder(hand.info(el).form)
   hand.peek(el,true)
  }
  return
 }
 if(canPlay()){
  if(hand.drag)return
  const reading=hand.pin||selected>=0
  if(reading||hand.source){selected=-1;hand.reset();hud()}
  if(e.target.id==='battle'){
   const l=hand.laneAt(hand.point(e.clientX,e.clientY))
   if(!reading&&l>=0)shift(l)
   return
  }
 }
 if(el&&!el.disabled){if(el.matches(':focus'))el.blur();action(el.dataset.a)}
}
document.addEventListener('contextmenu',e=>{if(b){e.preventDefault();selected=-1;hand.abort()}})
document.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.metaKey||e.altKey||e.repeat)return
 music.unlock()
 let k=e.key.toLowerCase()
 if(k==='f')return action('full')
 if(k==='escape'){
  if(modal)action('close')
  else if(hand&&(hand.drag||hand.pin||selected!==-1)){selected=-1;hand.abort()}
  else if(b)pause()
  else if(page!=='title')home()
  return
 }
 if(modal||!canPlay()||hand.drag)return
 if(['1','2','3','4','e','w','s','arrowup','arrowdown',' ','p','t','r','q'].includes(k)){
  e.preventDefault()
  if(hand.source){hand.reset();hud()}
 }
 if(/^[1-4]$/.test(k))select(Number(k)-1)
 if(k==='t'&&b.hero){selected=-1;shift(1-b.hero.lane)}
 if(k==='r')setOrder((b.formation+1)%3)
 if(k==='e')select(4)
 if(k==='q')action('friend')
 if(['w','s','arrowup','arrowdown'].includes(k)){
  const l=Number(k==='s'||k==='arrowdown')
  if(selected>=0)cast(selected,b.formation,l)
  else shift(l)
 }
 if(k===' ')action('ult')
 if(k==='p')pause()
})
document.addEventListener('visibilitychange',()=>{
 if(document.hidden&&b&&!paused&&!b.outcome)pause()
 score.pause(document.hidden||modal==='pause')
})
volume();score.setEnabled(memory.sound);home();requestAnimationFrame(loop)
