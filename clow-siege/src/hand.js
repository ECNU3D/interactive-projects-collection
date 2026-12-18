import {orders,spells,link,combos} from './rules.js'
import {magicStyle} from './magic.js'
import {model} from './showroom.js'
import {Fan} from './fan.js'

const sourceSelector='.hand .card,.summon,.order'
const $=s=>document.querySelector(s)
const title=id=>window.CLOW_CARDS[id-1].name
const face=id=>'<img class="art" draggable="false" alt="" src="'+window.CLOW_CARDS[id-1].thumb+'">'
const tint=(b,i,form)=>i===4?orders[form].color:magicStyle(b.hand[i]).color
const animated=()=>!matchMedia('(prefers-reduced-motion: reduce)').matches

// Closed outlines on a common 20 × 26 grid. The visible ink, including the
// ascenders and feet, is centred at (10, 13) independently of system fonts.
const costDigits=[
 'M10 1C16 1 19 5.5 19 13S16 25 10 25 1 20.5 1 13 4 1 10 1ZM10 5C7.4 5 6 7.8 6 13S7.4 21 10 21 14 18.2 14 13 12.6 5 10 5Z',
 'M3 6L9 1H13V21H17V25H3V21H8V7L5 9Z',
 'M1.5 8C1.5 3.7 5.4 1 10 1C15 1 18.5 3.6 18.5 8C18.5 12 15.6 14.6 12 17.6L8 21H18.5V25H1.5V21L8.9 14.2C12.3 11 13.5 9.9 13.5 8C13.5 6 12 5 10 5C7.8 5 6.5 6.2 6 8.8Z',
 'M1 7.6C1.6 3.4 5 1 10 1C15.1 1 18.3 3.5 18.3 7.4C18.3 10 16.9 11.8 14.5 12.5C17.3 13.3 19 15.1 19 18C19 22.3 15.3 25 10 25C4.8 25 1.6 22.5 1 18.4L5.8 17.7C6.1 19.8 7.6 21 10 21C12.4 21 14 19.8 14 17.9C14 15.8 12.3 14.9 9.2 14.9H7V11H9.3C12 11 13.4 9.9 13.4 8C13.4 6 12 5 10 5C7.7 5 6.4 6.2 5.9 8.3Z',
 'M11 1H16V15.5H19.5V19.5H16V25H11.3V19.5H.5V15.7ZM11.3 7L5.3 15.5H11.3Z',
 'M3 1H17.5V5.2H7L6.5 10C7.6 9.3 9 9 10.7 9C15.7 9 19 12 19 16.7C19 21.7 15.5 25 10 25C5 25 1.6 22.6 1 18.4L5.8 17.8C6.3 19.9 7.7 21 10 21C12.4 21 14 19.5 14 16.9C14 14.4 12.4 12.9 10 12.9C8.2 12.9 7 13.6 6.2 14.6L1.8 13.8Z'
]
function costGem(n){
 const path=costDigits[n]
 return '<span class="jewel" aria-hidden="true">'+(path?'<svg viewBox="0 0 20 26"><path fill-rule="evenodd" d="'+path+'"/></svg>':n)+'</span>'
}

export function deal(el,id,k,b){
 const a=spells[id],name=title(id)
 el.dataset.id=id
 el.setAttribute('aria-label',name+'牌，'+b.cost(id)+' 魔力。'+a.title+'，'+a.desc+' 拖到战线施放。')
 el.style.setProperty('--tint',magicStyle(id).color)
 el.innerHTML='<span class="echo"></span><span class="print">'+face(id)+'</span>'+
  costGem(b.cost(id))+'<span class="sealName">'+name+(b.run.plus.includes(id)?'<sup>✦</sup>':'')+'<kbd>'+(k+1)+'</kbd></span>'
}
const spellLine=(id,b)=>{
 const pair=b.combo(id)
 if(pair>=0)return '连携「'+combos[pair][2]+'」'+combos[pair][3]
 const now=b.hand.filter(j=>link(id,j)>=0),matches=now.length?now:b.queue.filter(j=>link(id,j)>=0)
 if(!matches.length)return '独立施法　·　无需搭配'
 return (now.length?'手中':'牌组')+'可连携　'+matches.slice(0,2).map(j=>title(j)+' · '+combos[link(id,j)][2]).join('　')
}
function details(i,form,b){
 if(i===4){
  const o=orders[form],cd=(b.has(8)?5:7.5)+(form===2?1:0)
  return [o.name+' · '+o.skill,'免费',o.desc,'三队共享 '+cd+' 秒冷却',o.color]
 }
 const id=b.hand[i],a=spells[id]
 return [title(id)+' · '+a.title,b.cost(id)+' 魔力',a.desc,spellLine(id,b),magicStyle(id).color]
}
function suggest(b,goal){
 if(goal&&goal.slot<=4)return details(goal.slot,0,b)
 if(goal)return [goal.slot===5?'星使换路':'封印解除','星桥练习',goal.tip,'', '#ffde95']
 const next=b.hand.find(id=>b.combo(id)>=0)
 if(next){
  const [, ,skill,desc]=combos[b.combo(next)]
  return [skill,'连携就绪',desc,title(b.last)+' ＋ '+title(next)+'　·　拖出「'+title(next)+'」发动','#ffd383']
 }
 for(const left of b.hand){
  const right=b.hand.find(id=>link(left,id)>=0)
  if(!right)continue
  const [,,skill,desc]=combos[link(left,right)]
  return [skill,'手中连携',desc,title(left)+' ＋ '+title(right)+'　·　6 秒内连续施放','#ffe49c']
 }
 const k=b.hand.findIndex(id=>b.mana>=b.cost(id))
 return details(Math.max(0,k),0,b)
}
function fill(el,[heading,cost,desc,pair,color]){
 const key=[heading,cost,desc,pair].join('|')
 if(el.dataset.content===key)return
 el.dataset.content=key
 el.style.removeProperty('--shrink')
 el.style.setProperty('--tint',color)
 el.innerHTML='<article><header><h3>'+heading+'</h3><strong>'+cost+'</strong></header><p>'+desc+'</p>'+
  (pair?'<div class="pair">✦ '+pair+'</div>':'')+'</article>'
 const text=el.querySelector('article')
 // Long spell and combo descriptions must fit the same dock on narrow phones.
 for(let i=1;i<=7&&text.offsetHeight>el.clientHeight-8;i++)el.style.setProperty('--shrink',i+'px')
}

export class Hand {
 constructor(b,view,score,controls){
  Object.assign(this,{b,view,score,controls})
  this.root=$('#game');this.pad=$('.console');this.inspect=$('#inspect');this.held=$('#held')
  this.cards=[...document.querySelectorAll('.hand .card')]
  this.source=null;this.drag=null;this.pin=false;this.hover=-1;this.slot=-1
  this.fan=new Fan(this)
 }
 get moving(){return !!this.drag?.moving}
 get reading(){return this.pin||!!this.drag&&!this.moving}
 get quiet(){return this.view.settings.calm||!animated()}
 fit(){
  delete this.inspect.dataset.content
  delete $('#tipCard').dataset.content
 }
 // The game can also be rotated in a portrait viewport, including while letterboxed.
 point(x,y){
  const r=this.root.getBoundingClientRect(),w=this.root.offsetWidth
  const u=(x-r.left)/r.width,v=(y-r.top)/r.height
  return this.root.classList.contains('portrait')?{x:v*w,y:(1-u)*810}:{x:u*w,y:v*810}
 }
 center(el){
  const r=el.getBoundingClientRect()
  return this.point(r.left+r.width/2,r.top+r.height/2)
 }
 laneAt({x,y}){
  const stage=$('#stage')
  if(x<0||x>=this.root.offsetWidth||y<stage.offsetTop||y>=stage.offsetTop+stage.offsetHeight)return -1
  return Number(y-stage.offsetTop>=stage.offsetHeight/2)
 }
 info(el){
  const order=el.classList.contains('order'),card=el.classList.contains('card')
  const k=+el.dataset.a.split('-')[1]
  return {el,i:card?k:4,form:order?k:this.b.formation,order}
 }
 peek(el,pin=false){
  clearTimeout(this.timer)
  const {i}=this.info(el)
  this.pin=pin;this.slot=i;this.source=el
  this.root.classList.add('inspecting')
  this.controls.refresh()
 }
 update(selected,goal){
  const d=this.drag
  const info=this.source?this.info(this.source):d||{i:selected,form:this.b.formation}
  const {i,form}=info,show=i>=0
  const tip=$('#tipCard')
  tip.hidden=show;this.inspect.hidden=!show
  if(show){
   fill(this.inspect,details(i,form,this.b))
   if(this.source){
    const note=this.controls.issue(i,form)
    const line=this.inspect.querySelector('small')||this.inspect.appendChild(document.createElement('small'))
    const label=(this.reading?'时间暂停':'慢速读牌')+'　·　'+(note||'上拖释放')
    if(line.textContent!==label)line.textContent=label
   }else this.inspect.querySelector('small')?.remove()
  }else fill(tip,suggest(this.b,goal))
  if(this.moving)this.place(d.at)
 }
 sourceAt(e){
  const el=e.target.closest(sourceSelector)
  if(e.target.closest('.hand')){
   const i=this.fan.indexAt(this.point(e.clientX,e.clientY))
   return this.cards[i]||el
  }
  return el
 }
 hide(){
  clearTimeout(this.timer);this.source=null;this.pin=false;this.slot=-1
  this.inspect.hidden=true
  this.root.classList.remove('inspecting')
  this.fan.pointer=0
 }
 enter(e){
  if(this.drag||this.pin||e.pointerType!=='mouse'||e.buttons)return
  const el=this.sourceAt(e)
  if(!el||el===this.source)return
  clearTimeout(this.timer)
  if(el.classList.contains('card'))return this.peek(el)
  this.timer=setTimeout(()=>{if(el.isConnected&&el.matches(':hover')&&!this.drag&&!this.pin)this.peek(el)},155)
 }
 leave(e){
  const el=e.target.closest('.hand,.summon,.order')
  if(!el||el.contains(e.relatedTarget)||this.drag||this.pin)return
  this.hide();this.controls.refresh()
 }
 down(e){
  if(this.drag||!e.isPrimary||e.button!==0)return
  const el=this.sourceAt(e)
  if(!el)return
  e.preventDefault()
  const start=this.point(e.clientX,e.clientY)
  this.controls.unselect()
  this.drag={...this.info(el),start,at:start,id:e.pointerId,grip:el,
    origin:this.center(el),wasPinned:this.source===el&&this.pin,touch:e.pointerType==='touch'}
  el.setPointerCapture(e.pointerId)
  this.score.effect('lift',this.drag.i)
  this.peek(el)
  this.fan.focus(start.x)
 }
 move(e){
  const d=this.drag
  if(!d){
   if(!this.pin&&e.pointerType==='mouse'&&!e.buttons&&e.target.closest('.hand')){
    const over=this.sourceAt(e)
    if(over&&over!==this.source)this.peek(over)
    this.fan.focus(this.point(e.clientX,e.clientY).x)
   }
   return
  }
  if(e.pointerId!==d.id)return
  const p=this.point(e.clientX,e.clientY),dx=p.x-d.start.x,dy=p.y-d.start.y
  if(!d.moving){
   // Scrub sideways along the hand to read several cards without releasing.
   const across=Math.abs(dy)<10||Math.abs(dx)>Math.abs(dy)*(d.scrub?2.4:5)
   if(d.i<4&&p.y>this.pad.offsetTop+6&&Math.abs(dy)<38&&across){
    const over=this.cards[this.fan.indexAt(p)]
    if(over&&over!==d.el){
     Object.assign(d,this.info(over),{start:p,origin:this.center(over),wasPinned:false,scrub:true})
     this.score.effect('lift',d.i);this.peek(over)
    }
    this.fan.focus(p.x)
    return
   }
   if(Math.abs(dy)<(d.touch?18:10)&&this.laneAt(p)<0)return
   d.moving=true
   this.hide();this.root.classList.add('dragging')
   const id=this.b.hand[d.i],o=orders[d.form]
   const card=this.held
   card.style.setProperty('--tint',tint(this.b,d.i,d.form))
   card.innerHTML=d.i===4?'<div>'+model(o.leader,96,1,0,this.b.rank>0)+'</div><b>'+o.name+'</b>':
    face(id)+'<b>'+title(id)+'</b>'
   if(d.i<4)this.fan.token(card,id)
   card.classList.toggle('squadHeld',d.i===4);card.hidden=false
  }
  const lane=this.laneAt(p),changed=lane!==this.hover
  if(changed&&lane>=0)this.score.effect('select',lane?0:3)
  this.hover=lane
  d.at=p;this.place(p)
  if(changed||!d.started){d.started=true;this.controls.refresh()}
 }
 place(p){
  const d=this.drag,reason=this.controls.issue(d.i,d.form,this.hover)
  this.view.dragColor=reason?'#ff93a2':tint(this.b,d.i,d.form)
  this.held.classList.toggle('blocked',this.hover<0||!!reason)
  // Keep a single contact point, including while crossing lanes and screen edges.
  this.held.style.transform='translate3d('+p.x+'px,'+p.y+'px,0) translate(-50%,-50%)'
 }
 fly(d,cast){
  if(this.quiet||this.held.hidden)return
  const ghost=this.held.cloneNode(true)
  if(ghost.querySelector('canvas'))ghost.querySelector('canvas').getContext('2d').drawImage(this.held.querySelector('canvas'),0,0)
  ghost.removeAttribute('id');ghost.classList.add('depart')
  this.held.after(ghost)
  const p=cast?d.at:d.origin
  const end='translate3d('+p.x+'px,'+p.y+'px,0) translate(-50%,-50%) '
  const frames=cast?[{transform:ghost.style.transform},{transform:end+'scale(1.05)',filter:'brightness(1.8)',offset:.32},{transform:end+'scale(.3)',opacity:0}]:
   [{transform:ghost.style.transform},{transform:end+'scale(.62)',opacity:0}]
  ghost.animate(frames,{duration:cast?300:230,easing:'ease-out'}).onfinish=()=>ghost.remove()
 }
 reset(){
  const d=this.drag
  this.drag=null;this.hide()
  if(d?.grip.hasPointerCapture(d.id))d.grip.releasePointerCapture(d.id)
  this.view.dragColor=null;this.hover=-1;this.held.hidden=true;this.held.replaceChildren()
  this.root.classList.remove('dragging')
 }
 abort(){
  if(this.moving)this.fly(this.drag,false)
  this.reset();this.controls.refresh()
 }
 up(e){
  let d=this.drag
  if(!d||e.pointerId!==d.id)return
  this.move(e)
  if(!d.moving){
   this.reset()
   if(d.order)this.controls.order(d.form)
   if(!d.wasPinned)this.peek(d.el,true)
   else this.controls.refresh()
   return
  }
  const l=this.hover,reason=this.controls.issue(d.i,d.form,l)
  const ok=l!==-1&&!reason
  this.fly(d,ok);this.reset()
  if(ok){
   const stage=$('#stage')
   this.controls.cast(d.i,d.form,l,{x:d.at.x*1200/stage.offsetWidth,y:(d.at.y-stage.offsetTop)*440/stage.offsetHeight})
  }
  else{
   this.score.effect('return')
   if(l!==-1&&reason)this.controls.notice(reason)
  }
  this.controls.refresh()
 }
}
