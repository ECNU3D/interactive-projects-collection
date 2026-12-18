import {spells,link,rand,mix,stray,orders} from './rules.js'
export const army={
 // hp, attack, speed, reach, cooldown, height
 hero:[108,24,66,176,1.4,92],guard:[157,21,56,40,1,73], archer:[77,20,59,183,1.29,69], cat:[100,24,90,42,.76,64],
 bird:[71,20,112,68,.85,59], mage:[97,33,54,163,1.45,78],golem:[322,49,40,52,1.55,100],
 wisp:[78,13,73,40,.92,57],boss:[508,46,38,96,1.28,110]
}
const cut=(x,l,h)=>Math.max(l,Math.min(h,x))
export const Y=[162,360]
export class Battle {
 constructor(run,route,emit=()=>{}){
  this.run=run;this.route=route;this.emit=emit;this.rng=rand(run.seed+113*run.step+route.twist*103)
  // The garden takes one map node per cycle, but never counts as a fight.
  const d=run.step-Math.floor((run.step+3)/7), hard=run.mode===1, boss=route.boss, elite=route.elite
  const strength=1.07+Math.min(d,4)*.162+Math.max(0,d-5)*.12
  this.scale=(strength+(boss?.085:elite?.09:0))*(hard?1.34:1)
  this.twist=route.twist
  this.level=d;this.t=0;this.outcome='';this.mana=7;this.charge=this.has(5)?50:12;this.support=0
  this.stop=0;this.last=0;this.linkTime=0;this.heroNo=0
  this.units=[];this.dead=[[],[]];this.kills=0;this.links=0;this.casts=0;this.forts=[]
  this.wave=0;this.nextWave=4;this.nextAlly=8;this.intent=+!!(this.rng()>.5);this.locks=[0,0]
  this.stray=stray(run);this.found=0;this.strayLane=run.step===0?0:1-this.intent
  this.shiftCD=0;this.moves=0;this.hero=null
  this.partner=run.partner??3;this.called=false
  this.formation=run.formation??0;this.rank=run.rank||0
  this.wards=[0,0];this.enraged=false;this.seals=0;this.disruptions=0
  this.nextBoss=boss?11:Infinity;this.bossLane=this.intent;this.round=0
  let line=mix(run.deck,this.rng)
  if(run.step===0)line=run.deck.slice()
  this.hand=line.splice(0,4);this.queue=line
  const tower=(team,lane,hp)=>{const core=lane===-1,x=core?76:204
   let f={team,lane,core,fort:true,kind:core?'core':'gate',x:team===1?x:1200-x,y:core?280:Y[lane],size:core?182:104,hp,max:hp,hit:0,fire:0,shield:0,cd:.8,stun:0}
   this.forts.push(f);return f}
  this.home=tower(1,-1,run.max);this.home.hp=run.hp
  this.away=tower(-1,-1,Math.round((700+60*d+(boss?60:0))*(hard?1.1:1)))
  this.ours=[0,1].map(l=>tower(1,l,370+150*this.has(6)))
  this.theirs=[0,1].map(l=>tower(-1,l,Math.round((415+60*d+(boss?60:elite?45:0)+(this.twist===4?115:0))*(hard?1.1:1))))
  for(let l of [0,1]){
   this.spawn(1,l,'guard',332);this.spawn(1,l,l===this.strayLane?'hero':'archer',263)
   this.spawn(-1,l,'guard',864);this.spawn(-1,l,'wisp',933)
   if(d>=1)this.spawn(-1,l,'archer',972)
  }
  this.spawn(-1,this.intent,boss?'boss':elite?'golem':'wisp',780,!!elite)
 }
 has(n){return this.run.charms.includes(n)}
 live(team,l){return this.units.filter(u=>u.hp>0&&u.team===team&&(l===-1||l===u.lane)).sort((a,b)=>(b.x-a.x)*team)}
 target(team,l){let f=team===1?this.theirs[l]:this.ours[l];return f.hp>0?f:team===1?this.away:this.home}
 front(team,l){return this.live(team,l)[0]?.x??(team===1?205:995)}
 spawn(team,lane,kind,x,elite=false,power=1){
  const [life,dmg,speed,range,cd,size]=army[kind],ally=team===1
  const n=this.live(team,lane).length
  if(n>=18){let u=this.live(team,lane)[0];u.shield+=50;return u}
  if(x==null)x=ally?cut(this.front(1,lane)-26,150,883):997
  if(ally)x=Math.min(x,this.target(1,lane).x-45,(this.live(-1,lane)[0]?.x??1190)-20)
  const amp=ally?power:(elite?1.55:1)*this.scale
  const max=Math.round(life*amp)
  const u={id:++this.heroNo,team,lane,kind,x:cut(x,100,1100),y:Y[lane]+(this.heroNo*7%25-12),
   max,hp:max,dmg:dmg*(ally?(this.has(2)?1.14:1)*power:Math.pow(amp,.79)),size:size*(elite?1.15:1),
   speed:speed*(ally?(this.has(2)?1.18:1):this.twist===3?1.28:1),range,interval:cd,
   shield:ally?(this.has(9)?38:0):this.twist===5?22:0,hit:0,fire:0,walk:1,cd:.28,
   elite:elite||kind==='boss',stun:0,sleep:0,slow:0,haste:0,strong:0,weak:0,small:0,age:0}
  if(kind==='hero'){this.hero=u;u.promoted=this.rank>=2;this.shiftCD=0}
  if(this.enraged&&kind==='boss'){u.interval*=.85;u.speed*=1.2}
  this.units.push(u)
  if(this.t>0)this.emit('spawn',u)
  return u
 }
 hit(u,value,magic=false,lane=u?.lane){
  if(!u||u.hp<=0||this.outcome)return
  if(u.fort&&u.team===1&&this.wards[lane]>0)value*=.6
  let d=Math.max(1,Math.round(value)),block=Math.min(u.shield,d)
  u.shield-=block;d-=block;u.hp=Math.max(0,u.hp-d);u.hit=1;u.sleep=0
  this.emit('hit',u,d,magic)
  if(u===this.away&&u.hp>0&&u.hp*2<=u.max&&this.route.boss&&!this.enraged){
   this.enraged=true
   if(!this.channeling()){
    this.nextBoss=4.5;this.seals=0
    this.bossLane=+(this.front(1,1)>this.front(1,0))
   }
   for(let j of this.live(-1,-1))if(j.kind==='boss'){j.speed*=1.2;j.interval*=.85}
   if(!this.live(-1,-1).some(j=>j.kind==='boss'))this.spawn(-1,this.bossLane,'boss',Math.max(900,this.front(1,this.bossLane)+28))
   this.emit('phase',this.bossLane,this.twist)
  }
  if(!u.hp){
   if(u.fort){
    if(u.core){this.outcome=u.team===1?'lose':'win';return}
    if(u.team===-1){this.gain(16);this.mana=Math.min(10,this.mana+2)}
    this.emit('breach',u)
   }else{
    if(u.team===-1){this.kills++;this.gain(u.elite?10:1)}
    else this.dead[u.lane].unshift(u.kind==='hero'?'mage':u.kind)
    this.emit('death',u)
   }
  }
 }
 gain(n){this.charge=Math.min(100,this.charge+n)}
 heal(u,n){if(u.hp>0){u.hp=Math.min(u.max,u.hp+n);this.emit('heal',u,n)}}
 buff(list,s,t){for(let u of list)u[s]=Math.max(u[s],t*(u.elite&&(s==='sleep'||s==='stun')?.45:1))}
 cost(id){return Math.max(0,spells[id].cost-(this.run.plus.includes(id)?1:0))}
 combo(id){return this.linkTime>0?link(this.last,id):-1}
 shift(lane){
  let u=this.hero
  if(!u||u.hp<=0||lane===u.lane||this.shiftCD>0||this.outcome||u.stun||u.sleep)return false
  const from={x:u.x,y:u.y}
  u.lane=lane;u.y=Y[lane]+8
  const nearest=this.live(-1,lane)[0]?.x??1130
  const lead=this.live(1,lane).find(j=>j!==u)
  u.x=cut(Math.min(lead?lead.x-56:195,nearest-84,this.target(1,lane).x-122),104,939)
  u.haste=Math.max(u.haste,1.8)
  this.shiftCD=6;this.moves++
  this.emit('shift',from,u)
  return true
 }
 channeling(){return !!this.route.boss&&this.nextBoss<=4.5}
 breakSeal(l,n){
  if(!this.channeling()||l!==this.bossLane||this.outcome)return
  this.seals+=n
  if(this.seals<2){this.emit('fracture',l);return}
  this.seals=0;this.disruptions++;this.gain(14)
  this.nextBoss=this.enraged?9:12
  this.bossLane=1-l
  this.emit('disrupt',l)
 }
 order(i){
  if(this.outcome||!orders[i])return false
  this.formation=i
  this.emit('order',i);return true
 }
 reinforce(l){
  if(this.support>0||this.outcome)return false
  const i=this.formation, order=orders[i]
  this.deployed=i
  this.support=(this.has(8)?5:7.5)+(i===2?1:0)
  let lead=this.spawn(1,l,order.leader,undefined,false,1+.13*this.rank)
  let mate=this.spawn(1,l,order.mate)
  lead.leader=true;lead.promoted=this.rank>0
  if(this.rank){lead.shield+=this.rank*10;lead.size=Math.min(110,lead.size+6)}
  if(i===0)this.wards[l]=4
  if(i===1)for(let u of [lead,mate]){u.siege=true;u.haste=3}
  if(i===2)this.buff(this.live(-1,l),'slow',3)
  this.emit('aid',l,i,lead)
  if(i===2)this.breakSeal(l,1)
  return true
 }
 call(){
  if(this.called||this.outcome)return false
  this.called=true
  if(this.partner===3)this.mana=Math.min(10,this.mana+2)
  if(this.partner===0){
   this.heal(this.home,155)
   for(let u of this.live(1,-1))u.shield+=50
  }
  if(this.partner===1){
   this.support=0
   this.mana=Math.min(10,this.mana+4)
  }
  if(this.partner===2){
   let enemies=this.live(-1,-1);this.buff(enemies,'stun',2.5)
   for(let u of enemies)this.hit(u,105,true)
  }
  this.emit('friend',this.partner);return true
 }
 ultimate(){
  if(this.charge<100||this.outcome)return false
  this.charge=0;this.emit('ultimate')
  let m=this.has(5)?1.3:1
  for(let u of this.live(-1,-1)){this.hit(u,165*m,true);u.stun=2}
  let a=this.target(1,0),b=this.target(1,1)
  this.hit(a,110*m,true);if(b!==a)this.hit(b,110*m,true)
  const revive=!this.hero?.hp
  const endangered=+(this.front(-1,1)<this.front(-1,0))
  for(let l of [0,1])this.spawn(1,l,revive&&l===endangered?'hero':'mage')
  return true
 }
 cast(slot,l,point){
  const id=this.hand[slot]
  if(!id||this.outcome||this.mana<this.cost(id))return false
  const P=this.live(1,l),E=this.live(-1,l),all=this.live(1,-1),foes=this.live(-1,-1)
  const S=k=>this.spawn(1,l,k),target=this.target(1,l),M=this.has(1)?1.28:1
  const strike=(v,list=E)=>list.forEach(u=>this.hit(u,v*M,true))
  const siege=v=>this.hit(target,v*M,true)
  const buff=(s,t,list=E)=>this.buff(list,s,t)
  const ward=(n,list=this.live(1,l))=>list.forEach(u=>u.shield+=n)
  const cure=(n,list=P)=>list.forEach(u=>this.heal(u,n))
  const push=n=>E.forEach(u=>u.x=Math.min(1000,u.x+n*(u.elite?.28:1)))
  const force=()=>P.slice().sort((a,b)=>b.max-a.max)
  const copy=i=>{let k=force()[i]?.kind;return S(k==='hero'?'mage':k||'cat')}
  const normal=E.find(u=>!u.elite),g=this.theirs[l],seal=t=>buff('stun',t,[target])
  const syn=this.combo(id)
  this.breakSeal(l,syn>=0?2:1);this.mana-=this.cost(id);this.casts++;this.gain(6)
  this.queue.push(id);this.hand[slot]=this.queue.shift();this.last=id;this.linkTime=6
  this.emit('cast',id,l,syn,{E,P,target,point})
  switch(id){
   case 1:buff('stun',2.8);strike(42);break
   case 2:S('bird');S('bird');buff('haste',5,this.live(1,l));break
   case 3:buff('stun',3);S('cat');break
   case 4:strike(82);buff('slow',4);break
   case 5:buff('stun',2);S('guard');cure(54);break
   case 6:strike(24);buff('slow',3);this.gain(10);break
   case 7:{let u=P[0]||S('cat');if(P[0])S('cat');u.x=Math.min(u.x+145,target.x-40);ward(60,[u]);break}
   case 8:S('bird');S('bird');buff('weak',6);break
   case 9:push(130);seal(5);break
   case 10:strike(100);buff('stun',1);siege(32);break
   case 11:strike(145,E.slice(0,2));siege(95);break
   case 12:cure(95);this.heal(this.ours[l],80);break
   case 13:ward(120);this.target(-1,l).shield+=65;break
   case 14:this.stop=5;break
   case 15:S('cat');buff('strong',6,this.live(1,l));break
   case 16:strike(68);siege(128);break
   case 17:push(180);strike(72);break
   case 18:buff('stun',3);strike(46);break
   case 19:for(let u of E.slice(0,2))this.hit(u,u.elite?220*M:100000,true);break
   case 20:this.gain(22);S('archer');break
   case 21:this.mana+=2;siege(36);break
   case 22:S('cat').shield+=45;S('cat').shield+=45;break
   case 23:for(let u of E){if(u.elite)u.stun=3;else u.x=989}break
   case 24:buff('sleep',5);break
   case 25:S('mage');buff('haste',5,this.live(1,l));break
   case 26:buff('weak',8);buff('small',8);strike(46);break
   case 27:copy(0);siege(68);break
   case 28:buff('stun',4);S('guard');break
   case 29:for(let i=0;i<2;i++)S(this.dead[l].shift()||'archer');break
   case 30:if(E.length)strike(228,E.slice(0,1));else siege(78);break
   case 31:if(normal)this.hit(normal,100000,true);cure(65);break
   case 32:S('bird');buff('haste',7,this.live(1,l));break
   case 33:{let u=force()[0]||S('guard');u.max+=190;u.hp+=190;u.dmg*=1.65;u.size=Math.min(118,u.size*1.34);break}
   case 34:S('golem');S('archer');break
   case 35:if(normal){normal.team=1;normal.hit=1;normal.stun=0}else S('guard');break
   case 36:buff('stun',3.6);strike(60);break
   case 37:strike(132);siege(78);break
   case 38:S('archer');S('archer');strike(44);break
   case 39:for(let u of P)u.stun=u.sleep=u.slow=u.weak=0;ward(85);buff('weak',4);break
   case 40:push(110);strike(94);siege(45);break
   case 41:this.hit(this.away,70*M,true);S('bird');break
   case 42:strike(Math.min(176,32+24*E.length));break
   case 43:strike(76,foes);buff('slow',6,foes);break
   case 44:seal(6);buff('weak',5);this.mana++;break
   case 45:this.locks[l]+=4;seal(4);break
   case 46:S('bird');ward(48);break
   case 47:buff('sleep',3);this.gain(28);break
   case 48:buff('slow',7);strike(85);siege(65);break
   case 49:buff('weak',6,foes);buff('stun',4,[...this.theirs,this.away]);break
   case 50:cure(66,all);strike(58,foes);break
   case 51:copy(0);copy(1);break
   case 52:S('golem');strike(75);siege(95);break
  }
  if(syn>=0){
   this.links++;this.gain(7);if(this.has(3))this.mana+=2
   if(this.has(11))this.hit(this.target(1,l),60,true)
   switch(syn){
    case 0:strike(85,foes);siege(65);break
    case 1:strike(75,foes);buff('stun',2.5,foes);break
    case 2:for(let i of [0,1])this.spawn(1,i,'guard');cure(80,all);break
    case 3:strike(180,foes);this.gain(100);break
    case 4:copy(0);ward(55);break
    case 5:buff('haste',6,this.live(1,l));siege(100);break
    case 6:strike(145,this.live(-1,l).slice(0,2));this.mana+=2;break
    case 7:this.mana+=3;this.gain(35);break
   }
  }
  if(this.has(10)&&this.casts%4===0)S('cat')
  this.mana=Math.min(10,this.mana)
  return true
 }
 enemyWave(){
  this.wave++
  let l=this.intent,t=this.twist,w=this.wave
  // From the second fight on, controlling the leading enemy stops its shot.
  const lead=this.live(-1,l)[0]
  if(this.level>0&&lead?.x<600&&!this.locks[l]&&!lead.stun&&!lead.sleep){
   if(this.wards[l]>0)this.emit('parry',l)
   else {
   lead.fire=1
   this.emit('counter',l);this.emit('shot',lead,this.home)
   this.hit(this.home,Math.min(180,78+this.level*28)*(this.run.mode===1?1.45:1),true)
   }
   if(this.outcome)return
  }
  const pack=(j,kinds)=>{let delay=this.locks[j];this.locks[j]=0
   const front=this.front(1,j)+24
   kinds.forEach((kind,i)=>{
    const x=Math.max((this.level?746:896)+i*42,front)
    const u=this.spawn(-1,j,kind,x,!!this.route.elite&&i===0&&j===l&&w%2===1)
    if(delay)u.stun=delay
   })}
  let strong=t===2?'golem':t===1?'archer':w%3===0?'mage':'guard'
  let main=[strong,w%2?'cat':'archer']
  main.push(t===0?'wisp':'archer')
  if(this.level>=4||this.route.boss)main.push(t===7?'mage':'wisp')
  if(this.level>5)main.push('cat')
  pack(l,main)
  let side=[w%2?'guard':'cat',t===1?'archer':'wisp']
  if(this.level>=2)side.push(w%2?'bird':'archer')
  pack(1-l,side)
  // Telegraph the weaker flank when one side gets far ahead.
  const gap=this.front(1,0)-this.front(1,1)
  this.intent=this.level&&Math.abs(gap)>110?+(gap>0):this.rng()<.54?1-l:l
  this.nextWave+=Math.max(3.65,5.6-Math.min(this.level,4)*.34-Math.floor(this.t/38)*.4)
 }
 tick(dt){
  if(this.outcome)return
  this.t+=dt;this.mana=Math.min(10,this.mana+dt*(this.has(0)?1.23:1)*.8*(this.t>60?1.55:1))
  this.gain(dt*.78)
  this.linkTime=Math.max(0,this.linkTime-dt);this.shiftCD=Math.max(0,this.shiftCD-dt)
  for(let l of [0,1])this.wards[l]=Math.max(0,this.wards[l]-dt)
  this.support=Math.max(0,this.support-dt);this.stop=Math.max(0,this.stop-dt)
  if(!this.stop){
   const warning=this.channeling()
   this.nextWave-=dt;this.nextBoss-=dt
   if(!warning&&this.channeling())this.emit('warning',this.bossLane)
   if(this.nextWave<=0)this.enemyWave()
   if(this.outcome)return
   if(this.nextBoss<=0){
    const lane=this.bossLane,isNull=this.twist===7
    let squad=this.live(1,lane)
    if(isNull){for(let u of squad.slice(0,3))this.hit(u,155,true);this.spawn(-1,lane,'boss')}
    else {this.buff(squad,'stun',3.4);this.spawn(-1,lane,'mage')}
    this.emit('curse',lane,isNull);this.nextBoss=this.enraged?9:14;this.seals=0
    this.bossLane=this.front(1,0)>this.front(1,1)?0:1
   }
  }
  this.nextAlly-=dt
  if(this.nextAlly<=0){
   this.round++;this.nextAlly+=8.1
   for(let l of [0,1]){
    this.spawn(1,l,'guard',183);this.spawn(1,l,this.round%2?'archer':'cat',126)
    if(this.has(4))this.spawn(1,l,'archer',105)
   }
  }
  for(let f of this.forts)if(f.hp>0){
   f.hit=Math.max(0,f.hit-dt*4);f.fire=Math.max(0,f.fire-dt*3);f.stun=Math.max(0,f.stun-dt)
   if(f.stun>0||(this.stop&&f.team===-1))continue
   f.cd-=dt
   if(f.cd>0)continue
   const foe=this.live(-f.team,f.lane).find(u=>Math.abs(u.x-f.x)<(f.core?188:199)&&(!f.core||this.target(u.team,u.lane)===f))
   if(foe){
    f.fire=1;f.cd=f.core?1.05:1.25
    this.emit('shot',f,foe)
    let p=f.team===1?this.has(6)?1.35:1:this.scale*(this.twist===4?1.25:1)
    this.hit(foe,(f.core?34:25)*p)
   }
  }
  for(let u of this.units)if(u.hp>0){
   u.age+=dt;u.hit=Math.max(0,u.hit-dt*5);u.fire=Math.max(0,u.fire-dt*3.5)
   for(let s of ['stun','sleep','weak','slow','haste','strong','small'])u[s]=Math.max(0,u[s]-dt)
   if((u.team===-1&&this.stop)||u.stun||u.sleep){u.walk=0;continue}
   const l=u.lane,a=u.team,h=(u.slow?.48:1)*(u.haste?1.55:1)
   u.cd-=dt*h
   let v=this.target(a,l),dist=(v.x-u.x)*a-14
   for(let other of this.units){
    if(other.team===a||other.lane!==l||other.hp<=0)continue
    let d=(other.x-u.x)*a
    if(d>=-17&&d<dist){dist=d;v=other}
   }
   if(dist<=u.range){
    u.walk=0
    if(u.cd<=0){
     u.cd=u.interval;u.fire=1
     this.emit(u.range>65?'shot':'melee',u,v)
     this.hit(v,u.dmg*(u.strong?1.65:1)*(u.weak?.5:1)*(v.fort?(a===1?.64:.92)*(u.siege?1.55:1):1),false,l)
    }
   }else{
    u.walk=1
    let step=dt*u.speed*h
    for(let j of this.units){
     if(j===u||j.hp<=0||j.team!==a||j.lane!==l)continue
     let rel=(j.x-u.x)*a
     if(rel>0&&rel<22&&Math.abs(j.y-u.y)<11&&j.range<=u.range&&j.speed>=u.speed*.82)step*=.35
    }
    u.x+=a*step
   }
  }
  this.units=this.units.filter(u=>u.hp>0)
  if(this.stray&&!this.found&&this.t<=18&&this.front(1,this.strayLane)>=720){
   this.found=this.stray
   if(this.stray===53)this.gain(35)
   this.emit('found',this.strayLane,this.stray)
  }
  if(this.t>82&&Math.floor(this.t)!==Math.floor(this.t-dt)){
   const drain=Math.round(12+(this.t-82)*1.5)
   this.hit(this.home,drain,true);this.hit(this.away,drain,true)
  }
 }
}
