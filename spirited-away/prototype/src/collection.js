import {archive,awards,relics,sets} from './archive.js'
import {emblem} from './emblems.js'
import {postcard} from './postcards.js'
import {relicsInWorld} from './relics.js'

const touch=()=>matchMedia('(pointer:coarse)').matches
const pad=n=>String(n).padStart(2,'0')
function date(ms){
 const d=new Date(ms)
 return d.getFullYear()+'.'+pad(d.getMonth()+1)+'.'+pad(d.getDate())
}
const families=['旅程','挑战','收藏']
const subtitle=['每完成一章，就在沿途的车票上盖一枚印章。','每章各有一项挑战。可以从手记选章重试。','沿路拾遗，拍下车窗外的景色，再找找藏在角落里的微光。']
const icon=(id,locked=false)=>'<span class="inkBadge'+(locked?' faint':'')+'">'+emblem(id)+'</span>'
const meter=(a,b)=>'<span class="bookMeter"><i style="width:'+100*a/b+'%"></i></span>'
const total=(n,m)=>'<b>'+n+'<em> / '+m+'</em></b>'
export function createCollection(api){
 const {$,popup,panel,openPanel,sfx}=api,ledger=archive(api.progress)
 const {found,earned,pieces,count,total:collected,notes,photos,queue}=ledger
 const notice=$('awardNotice'),opener=$('collectionBtn')
 const field=relicsInWorld(api,ledger,detail)
 const cards=()=>sets.filter((_,i)=>pieces(i)===4).length
 const cache=[]
 const card=i=>cache[i]??=postcard(i)
 let tab=0,filter=0,remaining=0
 const bind=(name,f)=>panel.querySelectorAll('[data-'+name+']').forEach(b=>b.onclick=()=>f(+b.dataset[name]))
 function summary(){
  return '<button id="toBook">'+icon('stamp')+'<span>成就 '+total(count(),24)+'</span><span>藏物 '+total(collected(),12)+'</span><span>明信片 '+total(cards(),3)+'</span><strong>›</strong></button>'
 }
 function tabs(){
  return '<nav class="bookTabs">'+['成就','隐藏藏物','明信片'].map((name,i)=>
   '<button data-tab="'+i+'" aria-pressed="'+(i===tab)+'">'+name+' '+[total(count(),24),total(collected(),12),total(cards(),3)][i]+'</button>').join('')+'</nav>'
 }
 function stamps(){
  const line=families.map((name,k)=>{
   const n=awards.slice(k*8,k*8+8).filter(a=>earned[a.id]).length
   return '<button data-filter="'+k+'" aria-pressed="'+(filter===k)+'">'+name+'　'+n+'/8</button>'
  }).join('')
  const marks=awards.slice(filter*8,filter*8+8).map(a=>{
   const ms=earned[a.id]
   const progress={16:collected()+'/1',17:pieces(0)+'/4',18:pieces(1)+'/4',19:pieces(2)+'/4',20:notes()+'/6',21:photos()+'/3',22:(collected()+notes()+photos())+'/21',23:count()+'/23'}[a.i]
   return '<article class="mark'+(ms?' received':'')+'">'+icon(a.id,!ms)+'<div><h3>'+a.name+'</h3><span>'+a.rule+'</span></div><small>'+(ms?'已获 · '+date(ms):progress||'未获得')+'</small></article>'
  }).join('')
  return '<div class="bookFilter">'+line+'</div><p class="bookHint">'+subtitle[filter]+'</p><div class="stampGrid">'+marks+'</div>'
 }
 function cabinet(){
  return '<p class="bookHint">靠近微光，'+(touch()?'点「端详藏物」，再点「收进印册」。':'按 X 端详，按 E 收好。')+'点空位读线索，点藏物可再次把玩。</p>'+sets.map((name,i)=>
   '<div class="boxTitle"><b>'+pad(i+1)+'　'+name+'</b>'+meter(pieces(i),4)+total(pieces(i),4)+'</div><div class="relicGrid">'+
    relics.filter(r=>r.set===i).map(r=>'<button data-relic="'+r.i+'" class="'+(found[r.id]?'filled':'missing')+'"><small>'+pad(r.i+1)+'</small>'+icon(r.id,!found[r.id])+'<b>'+(found[r.id]?r.name:r.where)+'</b><span>'+(found[r.id]?'再次端详':'查看线索')+' ›</span></button>').join('')+'</div>').join('')
 }
 function mailbox(){
  return '<p class="bookHint">每找到一组四件藏物，就会收到一张可以保存的明信片。</p><div class="postGrid">'+sets.map((name,i)=>{
   const unlocked=pieces(i)===4
   return '<button data-post="'+i+'"><div class="envelope">'+(unlocked?'':icon(['gate','bridge','rail'][i]))+'</div><div class="postInfo"><small>第 '+pad(i+1)+' 组　·　'+pieces(i)+' / 4</small><b>'+name+'</b><span>'+(unlocked?'查看明信片':'寻找藏物')+' ›</span></div></button>'
  }).join('')+'</div>'
 }
 function page(name,html){
  openPanel(name,html)
  popup.classList.add('collection')
 }
 function open(i=tab,scroll=0){
  tab=i
  opener.classList.remove('fresh')
  page('旅途印册',tabs()+[stamps,cabinet,mailbox][i]()+
   '<div class="bookFoot"><button id="backNotes">‹　旅途手记</button><span>'+(ledger.stored?'':'本次进度仅在当前页面有效　')+'拾遗 '+notes()+'/6　·　窗景 '+photos()+'/3</span></div>')
  if(i===2)sets.forEach((_,j)=>{
   if(pieces(j)===4)panel.querySelectorAll('.envelope')[j].append(card(j))
  })
  bind('tab',j=>open(j))
  bind('filter',j=>{filter=j;open(0)})
  bind('relic',j=>detail(relics[j]))
  bind('post',j=>{
   if(pieces(j)===4)letter(j)
   else {
    open(1)
    panel.querySelectorAll('.boxTitle')[j].scrollIntoView({block:'center'})
   }
  })
  $('backNotes').onclick=api.journal
  popup.scrollTop=scroll
 }
 function detail(r,pickup=false){
  const known=pickup||found[r.id],top=popup.scrollTop
  page(pickup?'发现藏物':known?'藏物小记':'寻物线索',
   '<div class="relicDetail"><div class="turnWrap"><div id="turntable">'+(known?'':icon(r.id,true))+'</div><small>'+(known?'拖动旋转　·　双击复位':'尚未找到')+'</small></div><div class="relicText"><small>'+sets[r.set]+'　·　NO. '+pad(r.i+1)+'</small><h3>'+(known?r.name:r.where)+'</h3><p>'+(known?r.line:r.riddle)+'</p>'+
   (known?'<p class="origin">'+r.where+(pickup?'':'　·　'+date(found[r.id])+' 拾得')+'</p>':'<details><summary>展开具体方位</summary><p>'+r.clue+'</p></details><p class="origin">自由漫游保留主线存档。从手记可回到剧情。</p>')+
   '<div class="folioButtons">'+(pickup?'<button class="solid" id="keep" data-continue>收进印册<span class="bookKey">　E</span></button>':
   (known?'':'<button class="solid" id="goHunt">前往此地</button>')+'<button id="backShelf" data-continue>返回藏物架</button>')+'</div></div></div>')
  if(known)field.show(r.id,$('turntable'))
  if(!known)$('goHunt').onclick=()=>api.visit(r.place)
  if(!pickup)$('backShelf').onclick=()=>open(1,top)
  else $('keep').onclick=()=>{
   ledger.take(r);sfx('bell')
   opener.classList.add('fresh')
   tab=1
   if(pieces(r.set)===4)letter(r.set,true)
   else {popup.close();api.toast('收好「'+r.name+'」　'+collected()+' / 12',2)}
  }
 }
 function letter(i,fresh=false){
  const canvas=card(i)
  page(fresh?'收到一张明信片':'旅途明信片','<div class="letter"><div id="print"></div><h3>'+sets[i]+'</h3><div class="folioButtons"><button class="solid" id="savePost">保存原图</button><button id="postBack" data-continue>'+(fresh?'继续探索<span class="bookKey">　E</span>':'返回明信片')+'</button></div></div>')
  $('print').append(canvas)
  $('savePost').onclick=()=>{
   const a=document.createElement('a')
   a.download='千与千寻 · '+sets[i]+'.png'
   a.href=canvas.toDataURL('image/png');a.click()
  }
  $('postBack').onclick=()=>fresh?popup.close():open(2)
 }
 function tick(dt,on){
  field.tick(on)
  if($('hud').hidden||$('hud').classList.contains('inspecting')||$('hud').classList.contains('portrait'))return
  remaining-=dt
  if(remaining>0)return
  if(queue.length){
   const a=queue.shift()
   notice.innerHTML=icon(a.id)+'<span><small>获得成就　·　'+families[a.i>>3]+'</small><b>'+a.name+'</b></span>'
   notice.hidden=false;remaining=3
   opener.classList.add('fresh')
   filter=a.i>>3
   sfx('ok',1.21)
  }else notice.hidden=true
 }
 opener.onclick=()=>open()
 return {open,tick,summary,inspect:field.inspect,setVisible:field.setVisible,complete:ledger.complete,sync:ledger.sync}
}
