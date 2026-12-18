import {Chimes} from './chimes.js'
import {icon,buildSeal,symbolFor} from './ornament.js'
import {Viewer,toast} from './viewer.js'
const $=id=>document.getElementById(id)
const cards=window.CLOW_CARDS,N=cards.length
const wrap=n=>(n%N+N)%N
const number=i=>String(i+1).padStart(2,'0')
const key='clow.favorites.v1'
const sound=new Chimes()
let favorites=new Set()
try{favorites=new Set(JSON.parse(localStorage.getItem(key)||'[]').filter(k=>cards.some(c=>c.id===k)))}catch{}
const initial=()=>Math.max(cards.findIndex(c=>c.id===location.hash.slice(1).toUpperCase()),0)
let index=initial(),amount=0,starsOnly=false
for(const i of document.querySelectorAll('[data-icon]'))icon(i,i.dataset.icon)
buildSeal($('seal'))
const viewer=new Viewer({sound})
const action=id=>viewer.action(id)
const favoriteEl=$('favorite'),all=$('browser'),details=$('details')
function showFavorite(){
  const on=favorites.has(cards[index].id)
  favoriteEl.setAttribute('aria-pressed',on)
  favoriteEl.title=on?'取消收藏':'收藏卡牌'
  favoriteEl.setAttribute('aria-label',favoriteEl.title)
}
function change(next,sign=1,first=false){
  const i=wrap(next)
  if(i===index&&!first){action('reset');return}
  index=i
  const card=cards[i]
  if(!first){
    try{history.replaceState(null,'','#'+card.id)}catch{}
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches)$('profile').animate([{opacity:.24,translate:'0 calc(-50% + 7px)'},{opacity:1,translate:'0 -50%'}],{duration:400,easing:'ease-out'})
  }
  $('number').textContent=number(i)
  $('name').textContent=card.name
  $('english').textContent=card.en
  $('power').textContent=card.power
  $('emblem').innerHTML=symbolFor(card.id)
  document.title=card.name+' · '+card.en+' | 库洛牌图鉴'
  showFavorite()
  renderReel()
  viewer.select(card,i,sign,first)
}
function renderReel(){
  const reel=$('reel')
  const style=getComputedStyle(reel)
  const gap=parseFloat(style.columnGap)
  const ruler=document.createElement('div');ruler.style.cssText='width:var(--thumb);position:absolute;visibility:hidden'
  reel.append(ruler)
  const width=ruler.getBoundingClientRect().width
  const count=Math.floor((reel.clientWidth+gap-14)/(width+gap))
  amount=Math.max(3,Math.min(count%2?count:count-1,17))
  const half=(amount-1)/2,frag=document.createDocumentFragment()
  for(let j=-half;j<=half;j++){
    const i=wrap(index+j),card=cards[i],button=document.createElement('button')
    button.className='thumb';button.dataset.relative=j;button.dataset.id=card.id
    button.setAttribute('aria-label',number(i)+' '+card.name+' '+card.en)
    button.title=card.en
    if(!j)button.setAttribute('aria-current','true')
    button.innerHTML='<img draggable="false" src="'+card.thumb+'" alt=""><span>'+card.name+'</span>'+(favorites.has(card.id)?'<b class="mark">★</b>':'')
    frag.append(button)
  }
  reel.replaceChildren(frag)
}
$('prev').onclick=()=>change(index-1,-1)
$('next').onclick=()=>change(index+1)
$('backPage').onclick=()=>change(index-amount,-1)
$('nextPage').onclick=()=>change(index+amount)
let stripDown=null,dragged=false,stripTime=0
const reel=$('reel')
reel.onpointerdown=e=>{stripDown=e.clientX;dragged=false}
reel.onpointercancel=()=>{stripDown=null}
window.addEventListener('pointerup',e=>{
  if(stripDown===null)return
  const dx=stripDown-e.clientX
  stripDown=null
  if(Math.abs(dx)<26)return
  dragged=true
  const dir=Math.sign(dx)
  const advance=dir*Math.min(amount,Math.max(1,Math.round(Math.abs(dx)/(reel.clientWidth/amount))))
  requestAnimationFrame(()=>change(index+advance,dir))
})
reel.onclick=e=>{
  const b=e.target.closest('button')
  if(!b||dragged&&e.detail)return
  const dist=Number(b.dataset.relative)
  change(index+dist,Math.sign(dist))
  if(!e.detail)reel.querySelector('[aria-current]')?.focus()
}
reel.addEventListener('wheel',e=>{
  if(performance.now()-stripTime<200)return
  const d=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY
  if(Math.abs(d)>4){stripTime=performance.now();change(index+Math.sign(d),Math.sign(d))}
},{passive:true})
new ResizeObserver(renderReel).observe(reel)
for(const btn of document.querySelectorAll('[data-action]'))btn.onclick=()=>action(btn.dataset.action)
$('inspectDone').onclick=()=>viewer.setZoom(1,false)
favoriteEl.onclick=()=>{
  const id=cards[index].id,existed=favorites.has(id)
  if(existed)favorites.delete(id)
  else{favorites.add(id);sound.play('ping')}
  let saved=true
  try{localStorage.setItem(key,JSON.stringify([...favorites]))}catch{saved=false}
  toast(existed?'已移出收藏':saved?'已加入收藏':'已在本页收藏')
  showFavorite();renderReel()
}
function drawGrid(){
  const match=$('search').value.trim().toLowerCase().replace(/\s+/g,'')
  $('filterStars').querySelector('span').textContent=favorites.size
  $('filterAll').setAttribute('aria-pressed',!starsOnly)
  $('filterStars').setAttribute('aria-pressed',starsOnly)
  const frag=document.createDocumentFragment()
  cards.forEach((c,i)=>{
    if(starsOnly&&!favorites.has(c.id))return
    const text=[c.name,c.en,c.jp,c.id,c.type].join('|').toLowerCase().replace(/\s+/g,'')
    if(match&&(/^\d+$/.test(match)?i+1!==Number(match):!text.includes(match)))return
    const b=document.createElement('button')
    b.className='cell';b.dataset.index=i;b.setAttribute('aria-label',number(i)+' '+c.name+' '+c.en)
    if(i===index)b.setAttribute('aria-current','true')
    b.innerHTML='<img src="'+c.thumb+'" alt="" loading="lazy"><span><small>'+number(i)+'</small> '+c.name+'</span>'+(favorites.has(c.id)?'<b>★</b>':'')
    frag.append(b)
  })
  if(!frag.childElementCount){
    const p=document.createElement('p')
    p.textContent=starsOnly&&!favorites.size?'还没有收藏。点击卡牌档案旁的星星即可收藏。':'没有找到这张牌，试试其他卡名或编号。'
    frag.append(p)
  }
  $('grid').replaceChildren(frag);$('grid').scrollTop=0
}
$('grid').onclick=e=>{
  const b=e.target.closest('button')
  if(!b)return
  const to=Number(b.dataset.index)
  all.close();change(to,to<index?-1:1)
}
$('search').oninput=drawGrid
$('search').onkeydown=e=>{
  if(e.key==='Enter'&&!e.isComposing){
    e.preventDefault();e.stopPropagation()
    $('grid').querySelector('button')?.click()
  }
}
$('filterAll').onclick=()=>{starsOnly=false;drawGrid()}
$('filterStars').onclick=()=>{starsOnly=true;drawGrid()}
$('library').onclick=()=>{
  $('search').value='';starsOnly=false;drawGrid()
  all.showModal()
  $('grid').querySelector('[aria-current]')?.scrollIntoView({block:'nearest'})
}
$('more').onclick=()=>{
  const card=cards[index]
  $('detailImage').src=card.thumb
  $('detailImage').alt=card.name+'牌'
  $('detailSerial').textContent='Nº '+number(index)+'   ·   '+card.type
  $('titleDetails').textContent=card.name
  $('detailEnglish').textContent=card.en
  $('episode').textContent=card.episode;$('transform').textContent=card.transform
  $('ability').textContent=card.power;$('story').textContent=card.story
  details.showModal();details.scrollTop=0
}
for(const dlg of [all,details]){
  dlg.querySelector('[data-close]').onclick=()=>dlg.close()
  dlg.addEventListener('click',e=>{
    if(e.target!==dlg)return
    const r=dlg.getBoundingClientRect()
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dlg.close()
  })
}
let enabled=false
$('sound').onclick=()=>{
  enabled=!enabled
  sound.enable(enabled);if(enabled)sound.play('ping')
  const b=$('sound')
  b.title=enabled?'关闭音效':'打开音效'
  b.setAttribute('aria-pressed',enabled);b.setAttribute('aria-label',b.title)
  icon(b.querySelector('i'),enabled?'sound':'muted')
}
function fsState(){
  const on=!!document.fullscreenElement,b=$('expand')
  b.title=on?'退出全屏':'进入全屏';b.setAttribute('aria-label',b.title)
  icon(b.querySelector('i'),on?'compact':'expand')
}
$('expand').hidden=!document.fullscreenEnabled
$('expand').onclick=async()=>{
  try{
    if(document.fullscreenElement)await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
    fsState()
  }catch{toast('当前窗口无法全屏')}
}
document.addEventListener('fullscreenchange',fsState)
window.addEventListener('hashchange',()=>change(initial()))
window.addEventListener('keydown',e=>{
  if(all.open||details.open||e.ctrlKey||e.metaKey||e.altKey||e.isComposing)return
  if(e.key===' '&&document.activeElement?.tagName==='BUTTON'&&document.activeElement.matches(':focus-visible'))return
  const map={ArrowLeft:()=>change(index-1,-1),ArrowRight:()=>change(index+1),' ':()=>action('flip'),f:()=>action('flip'),'+':()=>action('in'),'=':()=>action('in'),'-':()=>action('out'),r:()=>action('reset'),Escape:()=>action('reset'),Home:()=>change(0,-1),End:()=>change(N-1),g:()=>$('library').click()}
  const handler=map[e.key]||map[e.key.toLowerCase()]
  if(handler){e.preventDefault();handler()}
})
change(index,1,true)

