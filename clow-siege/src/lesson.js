// This encounter uses an isolated Battle. No rewards, card collection or save writes.
const steps=[
 {slot:0,lane:0,label:'拖「翔」到上路',text:'在扇形手牌上左右滑动读牌。让「翔」抬起，拖到发光的上路松手。',tip:'花费 3 魔力，召唤羽灵，让上路友军加速 5 秒。'},
 {slot:1,lane:0,label:'把「剑」也拖到上路',text:'翔已生效。平时有 6 秒接第二张牌，练习时倒计时会等你。',tip:'翔 ＋ 剑　✦　触发「破军」，对前塔额外造成 100 伤害。'},
 {slot:4,lane:1,label:'拖「坚守援军」到下路',text:'前塔已破！下路需要支援，把左下角的盾卫拖到下路。',tip:'援军不耗魔力。坚守、突击、控场共享冷却，都能直接拖出。'},
 {slot:5,lane:1,label:'轻点下路，星使换路',text:'援军已到。空手点下路，让星使澪和白兔过去支援盾卫。',tip:'星使会在两座星桥之间转移，换路后短暂加速，冷却 6 秒。'},
 {slot:6,lane:-1,label:'点击「封印解除」',text:'练习已补满星能。上路前塔已破，释放大招摧毁后方的暗影核心！',tip:'施法和击退敌人能积攒星能。星能满时可以同时攻击两路。'}
]
const $=s=>document.querySelector(s)
const finger='<svg viewBox="0 0 52 56" aria-hidden="true"><path d="M13 30V8a4 4 0 0 1 8 0v15-5a4 4 0 0 1 8 0v7-4a4 4 0 0 1 8 0v6-3a4 4 0 0 1 8 0v11q0 8-8 16H20L4 33q-4-7 3-7z"/></svg>'
export class Lesson{
 constructor(next){this.next=next;this.step=0;this.remaining=0}
 get goal(){return steps[this.step]}
 header(btn,portrait){
  return '<div class="coach">'+portrait(3)+'<div class="progress"><b>星桥练习</b><span id="count"></span></div><article aria-live="polite"></article>'+
   btn('skipLesson',this.next==='choose'?'跳过教学':'退出练习','secondary skipLesson')+'</div>'
 }
 setup(b,view){
  this.b=b;this.view=view
  b.stray=0;b.training=true
  b.away.max=b.away.hp=100
  b.theirs[0].max=b.theirs[0].hp=195
  for(const u of b.units)u.age=1
  this.show()
 }
 show(){
  const g=this.goal
  this.view.guideLane=g.lane
  $('#count').innerHTML=steps.map((_,i)=>'<i class="'+(i<this.step?'done':i===this.step?'now':'')+'"></i>').join('')
  $('.coach article').innerHTML='<div><b>0'+(this.step+1)+' / 05</b><h2>'+g.label+'</h2></div><p>'+g.text+'</p>'
  this.position()
 }
 position(){
  const g=this.goal
  if(!g)return
  const stage=$('#stage'),demo=$('#demo')
  for(const el of document.querySelectorAll('#screen [data-learn]'))delete el.dataset.learn
  const node=g.slot<4?$('.card[data-a="hand-'+g.slot+'"]'):g.slot===4?$('.summon'):g.slot===6?$('.ultimate'):null
  if(node)node.dataset.learn='1'
  const width=stage.clientWidth
  let x=width*.37,y=stage.offsetTop+stage.clientHeight*.74
  if(node){
   x=node.offsetWidth*.5;y=node.offsetHeight*.57
   for(let el=node;el&&el!==$('#screen');el=el.offsetParent){x+=el.offsetLeft;y+=el.offsetTop}
  }
  demo.style.left=x+'px';demo.style.top=y+'px'
  demo.style.setProperty('--toX',width*.405-x+'px')
  demo.style.setProperty('--toY',stage.offsetTop+stage.clientHeight*(g.lane?.72:.27)-y+'px')
  demo.innerHTML='<div class="'+(g.slot<=4?'swipe':'poke')+'">'+finger+'</div>'
 }
 issue(i,form,lane){
  const g=this.goal
  if(!g)return '练习完成'
  if(g.slot!==i||i===4&&form!==0)return ['请拖翔牌','请拖剑牌','','请轻点下路','请点封印解除'][this.step]||'请拖坚守'
  return lane>=0&&lane!==g.lane?'请移至'+(g.lane?'下':'上')+'路':''
 }
 pass(){
  this.step++
  this.remaining=.78
  if(this.step===4)this.b.charge=100
  if(this.goal)this.show()
  else{
   this.view.guideLane=-1
   $('#demo').hidden=true
   $('.coach article').innerHTML='<h2>封印成功</h2><p>前塔被击破后，伙伴和魔法就能直接攻击核心。</p>'
  }
 }
 // Only play out the impact of a completed action. Thinking time costs nothing.
 elapsed(dt){
  const part=Math.min(this.remaining,dt)
  this.remaining-=part
  return part
 }
}
