import {drawActor} from './actors.js'
import {drawStage} from './stage.js'
import {drawFort} from './forts.js'
import {Y} from './battle.js'
import {magicStyle,castArt,melee,projectile,glow,finisher} from './magic.js'
import {spells,combos,friends,orders} from './rules.js'
const pi=Math.PI*2, rnd=Math.random, {sin,cos}=Math
const rose='#ff8fb8',blue='#95deff',gold='#ffdf89',mint='#7fffd2',lilac='#ceadff'

function text(c,word,x,y,size,fill='#fff',align='center'){
 c.textAlign=align;c.font='bold '+size+'px "Microsoft YaHei",sans-serif';c.lineWidth=3.5;c.strokeStyle='#1a113aef';c.lineJoin='round'
 c.strokeText(word,x,y);c.fillStyle=fill;c.fillText(word,x,y)
}
function oval(c,x,y,w,h,col,stroke=false){
 c.beginPath();c.ellipse(x,y,w,h,0,0,pi)
 if(stroke){c.lineWidth=stroke;c.strokeStyle=col;c.stroke()}else{c.fillStyle=col;c.fill()}
}
function star(c,x,y,r,col,n=4){
 c.beginPath()
 for(let k=0;k<2*n;k++){let a=pi*k/(2*n),q=k%2?r*.28:r;c.lineTo(x+sin(a)*q,y-cos(a)*q)}
 c.closePath();c.fillStyle=col;c.fill()
}
function circle(c,x,y,r,t,col){
 c.save();c.translate(x,y);c.rotate(t)
 for(let i of [1,.93,.75,.41])oval(c,0,0,r*i,r*i,col,i===1?2:1)
 c.beginPath()
 for(let i=0;i<6;i++)c.lineTo(r*.93*sin(pi*i*.4),-r*.93*cos(pi*i*.4))
 c.strokeStyle=col;c.stroke()
 for(let i=0;i<10;i++){
  c.rotate(pi/10);star(c,0,-r*.84,r*.073,col)
 }
 star(c,0,0,r*.31,col,5);c.restore()
}
// A bridge responds as one drop area. All feedback stays behind the units.
function lightBridge(c,y,col,t,strong){
 const top=y-131,bottom=y+26
 const wash=c.createLinearGradient(0,top,0,bottom)
 wash.addColorStop(0,col+(strong?'5c':'33'))
 wash.addColorStop(.25,col+'12')
 wash.addColorStop(.7,col+(strong?'29':'0a'))
 wash.addColorStop(1,col+(strong?'78':'39'))
 c.fillStyle=wash;c.fillRect(0,top,1200,bottom-top)
 c.save()
 c.globalAlpha=strong?1:.64
 for(const edge of [top,bottom]){
  const grad=c.createLinearGradient(0,0,1200,0)
  grad.addColorStop(0,col+'20');grad.addColorStop(.21,col)
  grad.addColorStop(.5,'#fffde7');grad.addColorStop(.79,col);grad.addColorStop(1,col+'20')
  c.fillStyle=grad;c.fillRect(0,edge-1,1200,2)
  c.fillStyle=col+'88';c.fillRect(0,edge+(edge===top?4:-5),1200,1)
  for(const x of [336,468,600,732,864]){
   const r=6+1.7*cos(4*t+x)
   glow(c,x,edge,r*3,col,.57)
   star(c,x,edge,r,'#fffde7')
  }
 }
 c.restore()
}

function bar(c,u,size){
 const w=u.core?99:u.fort?74:u.elite?61:39,h=u.fort?9:5
 const x=Math.round(u.x-w/2), y=Math.round(u.y-size-(u.fort?9:7))
 const ally=u.team>0
 c.fillStyle='#150f32';c.beginPath();c.roundRect(x-2,y-2,w+4,h+4,h*.42);c.fill()
 c.fillStyle=ally?'#ff7399':'#8d85ff';c.fillRect(x,y,Math.ceil(w*u.hp/u.max),h)
 c.fillStyle=ally?'#ffd3ac':'#9bf2ff';c.fillRect(x,y,w*u.hp/u.max,2)
 if(u.shield>0){c.fillStyle=mint;c.fillRect(x,y+h,Math.min(w,w*u.shield/u.max),2.5)}
 if(u.fort&&!u.core)text(c,Math.ceil(u.hp),u.x,y-6,14)
 if(u.stun||u.sleep||u.slow||u.weak||u.strong||u.haste){
  text(c,u.sleep?'Zz':u.stun?'❄':u.weak?'↓':u.slow?'≈':'↑',u.x+w/2+9,y+6,16,u.stun?blue:gold)
 }
}
export class Field{
 constructor(canvas,score,announce,settings={}){
  this.settings=settings;this.focus=0;this.priority=0
  const resolution=Math.min(innerWidth,innerHeight)<530?1.25:1.5
  this.c=canvas.getContext('2d');canvas.width=1200*resolution;canvas.height=440*resolution
  this.c.setTransform(resolution,0,0,resolution,0,0)
  this.fx=[];this.shake=0;this.flash=0;this.score=score;this.announce=announce
 }
 add(type,x,y,col,ttl,info={}){
  if(this.fx.length>215&&type==='spark')return
  if(type==='number'&&this.fx.some(f=>f.type==='number'&&f.t<.16&&Math.abs(f.x-x)<29&&Math.abs(f.y-y)<25))return
  this.fx.push({type,x,y,col,ttl,t:0,...info})
 }
 burst(x,y,col,n,speed=105){
  if(this.settings.calm)n=Math.ceil(n/3)
  for(let i=0;i<n;i++){let a=pi*rnd(),v=speed*(.3+rnd())
   this.add('spark',x,y,i%3?col:'#fff6cf',.32+rnd()*.53,{vx:cos(a)*v,vy:sin(a)*v-37,r:2+rnd()*6})}
 }
 event(name,u,v,k,detail){
  const sound=(n,tone=0,at=u?.x??600)=>this.score.effect(n,tone,Math.min(1,Math.max(-1,(at-600)/785)))
  const tip=(s,col,delay,level=0)=>{if(this.priority>0&&!level)return;this.announce(s,col,delay);if(level)this.priority=delay*.7}
  let x=u?.x,y=u?.y-u?.size*.55,col=u?.team===1?rose:blue
  switch(name){
   case 'spawn':this.add('ring',x,u.y,col,.48);break
   case 'shot':
    if(u.kind==='hero')col='#94ffec'
    if(u.kind==='archer')sound('bow',u.id)
    this.add('ray',x,y,col,u.fort?.22:.18,{tx:v.x,ty:v.y-v.size*.53,bow:u.kind==='archer',tower:u.fort});break
   case 'melee':{
    let heavy=u.kind==='golem'||v.fort
    sound(heavy?'heavy':u.kind==='cat'?'slash':'hit',u.id)
    this.add('swipe',v.x,v.y-.48*v.size,col,.2,{dir:u.team,heavy});break}
   case 'order':sound('order',u);break
   case 'shift':sound('wind',2,v.x);this.burst(u.x,u.y-30,mint,14,73);this.burst(v.x,v.y-40,gold,14,88)
    this.add('transfer',u.x,u.y-40,mint,.53,{tx:v.x,ty:v.y-40});break
   case 'warning':sound('danger');break
   case 'parry':sound('shield');tip('坚守成功　·　抵挡强袭',mint,1.3,1);this.burst(110,Y[u]-27,blue,23);break
   case 'fracture':sound('shield');this.burst(970,Y[u]-42,mint,12);break
   case 'disrupt':
    tip('破咒成功　·　星能 +14',mint,1.5,1);sound('promote');this.burst(896,Y[u]-65,mint,32,118);break
   case 'phase':
    sound('phase');this.focus=.28;this.shake=8;tip(v===6?'二阶段　·　冰月降临':'二阶段　·　虚空裂变',rose,1.8,1)
    this.add('magic',940,Y[u],lilac,1.04,{typeName:'void',targets:[]});this.burst(1060,217,lilac,45,202);break
   case 'death':this.burst(x,y,col,11);break
   case 'hit':
    if(k||u.fort||v>26){this.add('number',x+32*rnd()-16,y-17,k?gold:'#fff',.62,{s:v>9999?'封印':v?'-'+v:'格挡'})}
    this.burst(x,y,k?gold:col,u.fort?5:3,55)
    if(u.core)this.shake=3
    if(v>0&&u.fort)sound('heavy')
    break
   case 'heal':this.add('number',x,y-34,mint,.85,{s:'+'+v});this.burst(x,y,mint,7);break
   case 'breach':this.shake=7;this.burst(x,y,gold,44,160);sound('gate')
    tip((u.lane?'下路':'上路')+(u.team===1?'失守！快保护核心':'突破！直攻核心  +2 魔力'),u.team===1?rose:gold,1.8);break
   case 'friend':
    sound(u===2?'bolt':'heal');this.focus=.2
    if(u===2)for(let yy of Y)this.add('magic',700,yy,blue,.66,{typeName:'storm',targets:[414,542,680,807,921].map(x=>({x}))})
    tip(friends[u][0]+' · '+friends[u][1],u===2?blue:gold,1.5)
    for(let j of Y){
     if(u!==2)this.burst(170,j-55,u===0?rose:mint,34,176)
    }
    break
   case 'counter':sound('danger');this.shake=6;tip((u?'下路':'上路')+'被突破　核心遭到偷袭',rose,1.4);break
   case 'found':sound('reward');this.burst(720,Y[u]-72,gold,32,125)
    tip(v===53?'捕捉「无」的碎片　星能 +35':'捕捉「'+window.CLOW_CARDS[v-1].name+'」　战后可选 · 星砂 +15',gold,1.7);break
   case 'aid':sound(k.promoted?'promote':'summon',v,k.x);this.burst(k.x,Y[u]-28,orders[v].color,19);break
   case 'cast':{
    const {type,color:tint,sound:fx}=magicStyle(u)
    let friendsFirst=['seal','flower'].includes(type)&&u!==5
    let list=(friendsFirst?detail.P:detail.E).slice(0,6).map(o=>({x:o.x}))
    if(!list.length||[10,11,37].includes(u))list.push({x:friendsFirst?250:detail.target.x})
    const anchor=list[0].x
    sound(fx,u,anchor)
    this.add('magic',anchor,Y[v],tint,.79,{typeName:type,id:u,targets:list})
    if([43,49,50].includes(u))this.add('magic',625,Y[1-v],tint,.79,{typeName:type,id:u,targets:list})
    if([10,11,16,30,37,38,36,52,40,48].includes(u))this.shake=2
    this.add('sigil',detail.point?.x??330,detail.point?.y??(Y[v]-71),k>=0?gold:tint,.67,{id:u})
    if(k>=0){
     sound('combo',k);this.focus=.12;this.shake=4
     if(k<=1)this.add('magic',656,Y[1-v],k?blue:'#ff9453',.9,{typeName:k?'ice':'fire',targets:[]})
     tip('✦  连携  ·  '+combos[k][2]+'  ✦',gold,1.1);this.burst(anchor,Y[v]-53,gold,25,145)
    }
    break}
   case 'ultimate':
    this.focus=.32;this.shake=8;this.flash=.66;sound('ultimate');tip('✦   封 印 解 除   ✦',gold,1.5,1)
    this.add('wings',600,218,gold,1.11)
    for(let l of Y){this.add('wave',190,l-22,gold,.8);this.burst(827,l-46,gold,70,290)}
    this.add('sigil',600,217,gold,1.12,{id:0});break
   case 'curse':
    this.shake=5;sound(v?'void':'ice');this.add('magic',484,Y[u],v?lilac:blue,.85,{typeName:v?'void':'ice',targets:[]});tip(v?'无  ·  虚无吞噬':'月  ·  冰晶牢笼',lilac,1.35)
    this.add('sigil',560,Y[u]-62,lilac,1,{id:v?53:36});this.burst(395,Y[u]-37,lilac,40,215);break
  }
 }
 draw(b,dt,select,hover){
  let c=this.c,t=b.t
  // Let the sky and idle poses breathe between lessons without advancing combat.
  if(b.training){
   this.practiceTime=(this.practiceTime||0)+dt
   this.idle=this.previous===b.t;this.previous=b.t
   t=this.practiceTime
  }
  const dragging=select>=0&&this.dragColor
  // A lesson can freeze battle time while a drag is in progress.
  const uiTime=this.settings.calm?0:performance.now()*.001
  this.priority=Math.max(0,this.priority-dt)
  if(this.settings.calm){this.shake=0;this.flash=0}
  c.clearRect(0,0,1200,440);c.save()
  const phone=this.mobile
  if(this.shake>0){c.translate((rnd()-.5)*this.shake,(rnd()-.5)*this.shake);this.shake=Math.max(0,this.shake-23*dt)}
  drawStage(c,t,b.twist)
  if(b.stop){c.fillStyle='#4ba7ff36';c.fillRect(0,0,1200,440);circle(c,600,214,160,-t*.4,'#dbf7ff88')}
  for(let l of [0,1]){
   let y=Y[l]
   if(b.channeling()&&l===b.bossLane){
    c.fillStyle='rgba(212,29,84,'+(.09+.062*cos(7*t))+')';c.fillRect(0,y-144,1200,172)
   }
   if(dragging){
    if(l===hover)lightBridge(c,y,this.dragColor,uiTime,true)
    else if(l===this.guideLane)lightBridge(c,y,gold,uiTime,false)
   }else if(select>=0){
    let active=l===hover
    c.fillStyle=active?'#fff49740':'#ffcced18';c.fillRect(0,y-136,1200,165)
    c.fillStyle=active?gold:'#ffebbd99';c.fillRect(0,y+26,1200,3)
   }else if(l===this.guideLane)lightBridge(c,y,gold,uiTime,false)
   for(let i=0;i<33;i++){
    let x=(i*71+24*t)%1200
    star(c,x,y-31-((i*31+t*12)%126),1.8+1.1*sin(i+4*t),'#fff2c4b5')
   }
  }
  if(b.stray&&!b.found&&t<=18){
   let y=Y[b.strayLane],x=720,a=y-110+sin(t*3)*4
   c.save();c.translate(x,y);c.scale(1,.4);circle(c,0,0,34,t,gold);c.restore()
   c.save();c.translate(x,a);c.rotate(sin(t*3)*.12);c.shadowColor='#ffcb5e';c.shadowBlur=14
   c.fillStyle='#93294e';c.strokeStyle=gold;c.lineWidth=2
   c.beginPath();c.roundRect(-15,-25,30,50,4);c.fill();c.stroke()
   text(c,window.CLOW_CARDS[b.stray-1].name,0,6,17,gold);c.restore()
   text(c,'追牌 '+Math.ceil(18-t)+'s',x+59,a+4,14,gold)
   c.fillStyle='#ffe37bbb';c.fillRect(x-1,a+25,2,y-a-25)
  }
  for(let f of b.forts){
   c.save();c.translate(f.x,0);c.scale(1/(this.aspect||1),1);c.translate(-f.x,0)
   drawFort(c,f.kind,f.team,f.x,f.y,f.size,{time:t,twist:b.twist,enraged:f.team===-1&&b.enraged,reinforced:f.team===1&&(f.core?b.wards.some((w,l)=>w>0&&!b.ours[l].hp):b.wards[f.lane]>0),hp:f.hp/f.max,hit:f.hit,fire:f.fire,boss:b.route.boss&&f.team===-1,locked:f.core&&(f.team===1?b.ours:b.theirs).every(g=>g.hp>0)})
   c.restore();if(f.hp>0)bar(c,f,f.size)
  }
  // Stagger overlapping sprites visually without shifting combat hit boxes.
  const units=[],seats=[]
  for(let actor of b.units.slice().filter(u=>u.hp).sort((a,b)=>b.size-a.size)){
   let x=actor.x,y=actor.y,n=0
   while(n<7&&seats.some(j=>Math.abs(j.x-x)<28&&Math.abs(j.y-y)<17)){
    n++;x=actor.x-actor.team*(Math.floor(n/2)*26);y=Y[actor.lane]+(n%2?14:-14)
   }
   x=Math.max(99,Math.min(1102,x));seats.push({x,y})
   units.push({...actor,x,y})
  }
  units.sort((a,b)=>a.y-b.y)
  for(let u of units){
   let {x,y}=u,size=u.size*(u.small?.64:1)*Math.min(1,.22+u.age*5)
   oval(c,x,y+2,size*.36,6,'#1f123575')
   if(u.shield>0){oval(c,x,y-size*.5,size*.52,size*.65,'#71ffed26');oval(c,x,y-size*.5,size*.52,size*.65,'#a4ffffcc',1.4)}
   if(u.kind==='hero'){
    oval(c,x,y+1,size*.45,8,mint,1.7);star(c,x,y-size-16,7,mint);glow(c,x,y-size-16,19,mint,.6)
   }
   if(u.leader||u.kind==='boss'){
    let hue=u.kind==='boss'?b.enraged?rose:lilac:gold
    oval(c,x,y+1,size*.45,8,hue,1.7);glow(c,x,y-9,36,hue,.48)
   }
   c.save();c.translate(x,0);c.scale(1/(this.aspect||1),1);c.translate(-x,0)
   drawActor(c,u.kind,u.team,x,y,size,{time:t,walk:this.idle?0:u.walk,cd:u.cd,stun:u.stun,sleep:u.sleep,attack:u.fire,hit:u.hit,seed:u.id,elite:u.elite,twist:b.twist,enraged:b.enraged,promoted:u.promoted})
   c.restore();if(u.stun>0){oval(c,x,y-size*.44,size*.38,size*.56,'#71dcff60');star(c,x,y-size*.39,11,blue,6)}
   bar(c,u,size)
  }
  for(let f of this.fx){f.t+=dt;if(f.t<f.ttl&&f.type!=='number')this.paint(f)}
  for(let f of this.fx)if(f.t<f.ttl&&f.type==='number')this.paint(f)
  this.fx=this.fx.filter(f=>f.t<f.ttl)
  if(this.flash>0){this.flash=Math.max(0,this.flash-2.3*dt);c.fillStyle='rgba(255,231,172,'+this.flash*.52+')';c.fillRect(0,0,1200,440)}
  c.restore()
  for(let l of [0,1]){
   let y=Y[l]+58
   const guided=select<0&&l===this.guideLane
   if(guided){
    c.fillStyle=gold;c.beginPath();c.roundRect(161,y-23,86,32,16);c.fill()
    c.textAlign='center';c.font='bold 21px "Microsoft YaHei",sans-serif';c.fillStyle='#291536'
    c.fillText(l?'下路':'上路',204,y)
    for(let x of [169,239])star(c,x,y-7,4.7+sin(uiTime*5),'#8a4021')
   }else{
    c.fillStyle='#15143bd9';c.beginPath();c.roundRect(167,y-19,75,25,12);c.fill()
    text(c,phone||dragging?(l?'下路':'上路'):(l?'下路 S':'上路 W'),204,y,phone?17:14,dragging&&l===hover?this.dragColor:'#ffdeb0')
   }
   if(!b.training&&select<0&&b.hero?.hp&&l!==b.hero.lane){
    const ready=b.shiftCD<=0&&!b.hero.stun&&!b.hero.sleep
    const note=b.shiftCD>0?'换路 '+Math.ceil(b.shiftCD)+'s':ready?(phone?'点此路召星使':'星使换路  T'):'星使被困'
    c.fillStyle='#131733df';c.beginPath();c.roundRect(344,y-19,156,25,12);c.fill()
    text(c,'✧ '+note,422,y,phone?16:14,ready?mint:'#b7aece')
   }
   if(!dragging&&select>=0){
    c.fillStyle='#2c1748ea';c.beginPath();c.roundRect(508,y-21,184,29,14);c.fill()
    text(c,(l?'下路':'上路')+'  ·  '+(select===4?orders[b.formation].name+'援军':'释放'+spells[b.hand[select]].title),600,y,16,gold)
   }
   if(b.channeling()&&b.bossLane===l){
    c.fillStyle='#681538f5';c.beginPath();c.roundRect(713,y-21,189,29,14);c.fill()
    text(c,(b.seals?'◇ ◆':'◆ ◆')+'　破咒 '+b.nextBoss.toFixed(1)+'s',806,y,16,'#ffe0ad')
    c.fillStyle='#ff939a';c.fillRect(730,y+5,149*b.nextBoss/4.5,2)
   }
   if(b.wards[l]>0)text(c,'坚守 '+Math.ceil(b.wards[l])+'s',287,y,14,mint)
   if(!b.training&&l===b.intent){
    const lead=b.live(-1,l)[0]
    const counter=b.level>0&&lead?.x<600&&!lead.stun&&!lead.sleep&&!b.locks[l]&&!b.wards[l]
    let note=b.locks[l]?'增援已封锁':(counter?'核心危险  ':'强袭  ')+Math.ceil(b.nextWave)+'s'
    c.fillStyle=counter?'#8c2059ed':'#211444dc';c.beginPath();c.roundRect(925,y-19,142,25,12);c.fill()
    text(c,'◈  '+note,996,y,14,counter||b.nextWave<2?'#ffb29d':'#dcd1ff')
   }
  }
 }
 paint(f){
  let c=this.c,{t,x,y,col}=f,p=t/f.ttl,q=1-p
  c.save();c.globalAlpha=Math.min(1,q*2.1)
  switch(f.type){
   case 'number':text(c,f.s,x,y-48*Math.sqrt(p),15+4*q,col);break
   case 'spark':star(c,x+t*f.vx,y+t*f.vy+100*t*t,f.r*Math.sqrt(q),col);break
   case 'transfer':{
    let a=Math.min(1,p*1.45)
    for(let i=0;i<17;i++){
     let r=Math.max(0,a-i*.028),sx=x+(f.tx-x)*r+56*sin(Math.PI*r),sy=y+(f.ty-y)*r
     star(c,sx,sy,13-i*.64,i%2?gold:mint);glow(c,sx,sy,23-i,mint,.4)
    }
    break}
   case 'ray':projectile(c,f,p);break
   case 'swipe':melee(c,f,p);break
   case 'magic':castArt(c,f,p);break
   case 'wings':finisher(c,f,p);break
   case 'ring':oval(c,x,y,14+35*p,6+8*p,col,3*q);break
   case 'wave':{
    c.globalCompositeOperation='lighter';let pos=x+870*p
    for(let i=0;i<3;i++){
     c.strokeStyle=col;c.lineWidth=2+i;c.beginPath()
     for(let j=0;j<30;j++)c.lineTo(pos-j*8,y+sin(j/7-p*9+i)*13-j*.75)
     c.stroke()
    }break}
   case 'arc':{
    let r=p*1.6-f.idx*.083
    if(r<0)break
    c.lineWidth=5*q+.5;c.strokeStyle=col;c.beginPath()
    for(let j=0;j<7;j++)c.lineTo(x+74-j*12+sin(f.idx+j*7.3)*13,y-151+Math.min(1,r*4)*j*24)
    c.stroke();star(c,x,y,23*q,col);break}
   case 'sigil':{
    const r=(f.id?56:152)*(.55+.61*Math.sin(Math.min(.5,p)*Math.PI))
    c.shadowColor=col;c.shadowBlur=9;circle(c,x,y,r,p*2.6,col)
    text(c,f.id?window.CLOW_CARDS[f.id-1].name:'星',x,y+(f.id?15:28),f.id?40:80,'#fff6db');break}
  }
  c.restore()
 }
}
