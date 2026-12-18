// Store player choices, not mutable guests or derived scores. Replaying the
// choices also gives "同局再试" exactly the same queue after a refresh.
const KEY='kohaku.nightShift.8', turns=12, capacity=8
// visitor, coal / herb cost, reputation, patience, paper cutout
const visitors=[
 ['雪兔',1,1,10,4,'#fffaeb','#e4a19a','<path d="M35 50Q12 3 26 4Q41 8 44 47M54 49Q53 7 69 4Q82 11 63 51" fill="#fff9ed"/><path d="M36 41L28 14M59 41L68 14" stroke="#ecb1a6" stroke-width="5"/>'],
 ['赤狐',2,1,15,4,'#ec8848','#a63423','<path d="M24 54L16 13L47 36H54L84 13L76 54Z" fill="#ec8848"/><path d="M27 42L22 24L37 36M73 42L78 24L63 36" fill="#872d31"/>'],
 ['山鹿',1,2,16,5,'#c18452','#783930','<path d="M37 41Q21 33 20 9M28 33L9 25M63 41Q79 33 80 9M72 33L91 25" stroke="#764733" stroke-width="6" fill="none"/><path d="M39 48Q2 50 8 33Q18 30 39 48M61 48Q98 50 92 33Q82 30 61 48" fill="#ad6b43"/>'],
 ['青蛙',2,0,9,6,'#94b984','#356753','<g fill="#94b984"><circle cx="31" cy="36" r="13"/><circle cx="69" cy="36" r="13"/></g><path d="M37 25L49 8L63 25L49 31Z" fill="#506e46"/>'],
 ['狸猫',3,1,21,5,'#9b8272','#694841','<g fill="#685047"><circle cx="26" cy="34" r="14"/><circle cx="74" cy="34" r="14"/></g><path d="M45 28Q19 12 37 8Q54 9 52 28" fill="#7ca96f"/>'],
 ['白猫',1,3,23,5,'#fdf5db','#ae4631','<path d="M21 55L19 14L45 31H58L81 14L79 55Z" fill="#fdf5db"/><path d="M27 43L23 23L38 35M73 43L77 23L62 35" fill="#e9af95"/>']
]
const stock=[[4,0,'添煤'],[2,2,'备货'],[0,4,'采药']]
function portrait(id){
 const [,,,,,fur,accent,ears]=visitors[id]
 return '<svg viewBox="0 0 100 100" aria-hidden="true" class="nsPortrait"><g stroke-linecap="round" stroke-linejoin="round">'+
 '<circle cx="50" cy="50" r="44" fill="#eddfbc"/><circle cx="50" cy="50" r="40" stroke="#dac89e" fill="none"/>'+
 '<path fill="'+accent+'" d="M21 85Q26 63 50 63Q74 63 79 85Q48 105 21 85"/><path d="M31 71L56 94M69 71L43 94" stroke="#fff0cb" stroke-width="6"/>'+ears+
 '<path fill="'+fur+'" d="M19 56Q20 28 50 28Q80 28 81 56Q83 74 50 78Q17 74 19 56"/>'+
 (id===1?'<path d="M19 54Q36 54 50 71Q64 54 81 54Q80 74 50 78Q20 74 19 54" fill="#fff6dc"/>':
 id===2?'<path d="M42 37L45 43M58 37L55 43M50 33V38" stroke="#f9e3aa" stroke-width="4"/>':
 id===4?'<path d="M24 57Q23 36 50 46Q77 36 76 57Q75 63 50 62Q25 63 24 57" fill="#624744"/>':
 id===5?'<path d="M34 31Q58 21 67 36Q54 48 34 31" fill="#e9a244"/><path d="M22 59L11 56M22 64L10 66M78 59L89 56M78 64L90 66" stroke="#695344" stroke-width="2"/>':'')+
 '<g fill="#282121"><ellipse cx="35" cy="52" rx="3" ry="5"/><ellipse cx="65" cy="52" rx="3" ry="5"/></g><path d="M46 59H54L50 63Z" fill="'+accent+'"/><path d="M44 65Q50 69 56 65" stroke="#624038" fill="none" stroke-width="2"/><path d="M29 61H33M67 61H71" stroke="#d87261" stroke-width="4" opacity=".67"/>'+
 '<path d="M31 28L38 21H62L69 28L50 34Z" fill="#fffef4" stroke="#bfaa7e" stroke-width=".8"/><path d="M31 28L58 25" stroke="#ccb886"/></g></svg>'
}
const supply=(a,b)=>'<span class="nsStock"><span>煤 <b>'+a+'</b></span><span>药 <b>'+b+'</b></span></span>'
function createGame(seed){
 const game={seed,score:0,coal:5,herb:4,streak:0,served:0,lost:0,history:[],queue:[],notice:''}
 let deck=[]
 function next(){
  if(!deck.length){
   deck=visitors.map((_,i)=>i)
   for(let i=deck.length-1;i>0;i--){
    seed=seed*16807%2147483647
    const j=seed%(i+1)
    ;[deck[j],deck[i]]=[deck[i],deck[j]]
   }
  }
  const id=deck.pop()
  return {id,left:visitors[id][4]}
 }
 game.queue=[next(),next(),next()]
 game.queue.forEach((g,i)=>{g.left=i+2})
 game.arrival=next()
 return Object.assign(game,{next})
}
function available(g,index){
 if(index<3){
  const [,coal,herb]=visitors[g.queue[index].id]
  return g.coal>=coal&&g.herb>=herb
 }
 const [a,b]=stock[index-3]
 return a&&g.coal<capacity||b&&g.herb<capacity
}
function act(g,index){
 if(!Number.isInteger(index)||index<0||index>5||g.history.length>=turns||!available(g,index))return false
 g.history.push(index)
 if(index<3){
  const [name,a,b,base]=visitors[g.queue[index].id]
  g.coal-=a;g.herb-=b;g.served++
  const extra=Math.min(6,g.streak*2)
  g.streak++
  g.score+=base+extra
  g.notice=name+' 入浴 +'+base+(extra?'，连客 +'+extra:'')
 }else{
  const [a,b,title]=stock[index-3]
  g.coal=Math.min(capacity,g.coal+a);g.herb=Math.min(capacity,g.herb+b)
  g.streak=0;g.notice=title+'完毕'
 }
 for(let i=0;i<3;i++){
  const guest=g.queue[i]
  if(i!==index&&--guest.left>0)continue
  if(i!==index){
   g.lost++;g.score-=5
   g.notice+='，'+visitors[guest.id][0]+' 离开 −5'
  }
  g.queue[i]=g.arrival;g.arrival=g.next()
 }
 return true
}
export function createNightShift({popup,panel,openPanel,sound}){
 let g=createGame(842),best=null,stored=true
 try{
  const prev=JSON.parse(localStorage.getItem(KEY))
  if(Number.isInteger(prev?.best))best=prev.best
  if(Number.isInteger(prev?.seed)&&prev.seed>0&&prev.seed<2147483647&&Array.isArray(prev.history)){
   const saved=createGame(prev.seed)
   if(prev.history.length<=turns&&prev.history.every(index=>act(saved,index)))g=saved
  }
 }catch{stored=false}
 function save(){
  try{localStorage.setItem(KEY,JSON.stringify({seed:g.seed,history:g.history,best}));stored=true}catch{stored=false}
 }
 function guest({id,left},i){
  const [name,a,b,score]=visitors[id]
  const enough=available(g,i)
  return '<button class="nsGuest" data-answer="'+i+'" data-turn="'+i+'" '+(enough?'':'disabled')+'>'+
   '<span class="nsWait'+(left===1?' urgent':'')+'">'+(left===1?'最后一回合':'还等 '+left+' 回合')+'</span>'+
   portrait(id)+'<strong>'+name+' <em>+'+score+'</em></strong>'+supply(a,b)+
   '<span class="nsServe">'+(enough?'接待':'缺'+(g.coal<a?'煤':'')+(g.herb<b?'药':''))+'</span></button>'
 }
 function board(){
  const n=g.history.length
  const coming=visitors[g.arrival.id]
  return '<div class="nsStatus"><span>第 <b>'+(n+1)+'</b> / 12 回合</span><span>库存 '+supply(g.coal,g.herb)+'</span><span>口碑 <b>'+g.score+'</b></span></div>'+
   '<div class="nsNote" role="status">'+(g.notice||'每回合选一位客人，或补充库存。客人离开扣 5 分。')+'</div>'+
   '<div class="nsGuests">'+g.queue.map(guest).join('')+'</div>'+
   '<div class="nsPreview">'+(n<turns-1?'下位　'+coming[0]+' '+supply(coming[1],coming[2]):'最后一回合')+
   '<span>'+(g.streak?'连客奖励 +'+Math.min(6,2*g.streak):'连续接待有加分')+'</span></div>'+
   '<div class="nsRestock">'+stock.map(([a,b,name],i)=>'<button data-turn="'+(3+i)+'" '+(available(g,3+i)?'':'disabled')+'>'+name+'<small>'+(a?'煤 +'+a:'')+(a&&b?' / ':'')+(b?'药 +'+b:'')+'</small></button>').join('')+'</div>'+
   '<div class="nsBottom"><button data-how>规则</button><span>本机最佳　'+(best??'—')+'</span><button data-reset>重开</button></div>'
 }
 function closeShift(){
  const title=g.score>=120?'一夜满堂':g.score>=90?'熟客盈门':g.score>=60?'灯火未熄':'初来乍到'
  return '<div class="nsEnd">'+portrait(g.queue[0].id)+'<h3>'+title+'</h3><strong>口碑 '+g.score+'</strong><p>接待 '+g.served+' 位　离开 '+g.lost+' 位　本机最佳 '+best+'</p><p>'+g.notice+'</p><p>'+(g.score>=120?'今夜最后一盏灯，留给了辛苦的你。':'别忘了留些余煤和药草，连续接待最多每位多得 6 分。')+'</p>'+
   '<div class="nsButtons"><button data-retry>同局再试</button><button data-new>换批客人</button><button data-return>回到旅途</button></div></div>'
 }
 function render(sub=''){
  const done=g.history.length===turns
  panel.innerHTML='<div class="nsBoard">'+(sub||(done?closeShift():board()))+
   (stored?'':'<small>进度仅在本次打开期间保留。</small>')+'</div>'
  popup.scrollTop=0
  const bind=(sel,fn)=>{const el=panel.querySelector(sel);if(el)el.onclick=fn}
  panel.querySelectorAll('[data-turn]').forEach(b=>b.onclick=()=>{
   const i=Number(b.dataset.turn)
   if(!act(g,i))return
   const complete=g.history.length===turns
   if(complete)best=Math.max(best??g.score,g.score)
   sound.sfx(complete?'ok':'bell',i<3?1+g.streak*.075:.72)
   save();render()
  })
  bind('[data-how]',()=>render('<div class="nsInfo"><h3>接待十二回合</h3><p>每回合点一位客人，为它备好所需的煤和药草，获得标出的口碑。也可以选下方的补给，每种库存最多 8 份。</p><p>每行动一次，没被接待的客人少等一回合。时间耗尽时离开，每位扣 5 分。新客人在回合结束时补位。</p><p>连续接待从第二位起依次多得 2、4、6 分，之后每位多得 6 分。补给会打断连客。</p><p>达到 60、90、120 分能收获不同评语。按数字 1 至 3 接待。关闭面板可以暂离，下次回来继续。</p><button data-back>回到柜台</button></div>'))
  bind('[data-reset]',()=>render('<div class="nsInfo"><h3>重新开张？</h3><p>结束当前夜班。本机最佳和主线进度都会保留。</p><div class="nsButtons"><button data-retry>同局再试</button><button data-new>换批客人</button><button data-back>取消</button></div></div>'))
  bind('[data-back]',()=>render())
  bind('[data-retry]',()=>{g=createGame(g.seed);save();render()})
  bind('[data-new]',()=>{g=createGame(Math.floor(Math.random()*2147483645)+1);save();render()})
  bind('[data-return]',()=>popup.close())
 }
 return {open(){openPanel('油屋夜班','');popup.classList.add('nightShift');render()}}
}
