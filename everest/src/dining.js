import {dishes,sit,tick,bite,tea,sauce,share,FULL} from './meal.js'
import {table} from './lines.js'
import {people} from './camp.js'
import dal from '../assets/food-dal.webp'
import noodle from '../assets/food-noodle.webp'
import fried from '../assets/food-fried.webp'
import momo from '../assets/food-momo.webp'
// A meal in the dining tent: choose a dish, eat it mouthful by mouthful, talk.
const photo={dal,noodle,fried,momo},left=n=>'<i style="--v:'+n+'%"></i>',kinds=Object.keys(dishes)
const told={ok:['嚼慢一点，呼吸跟上再吃下一口。','热的东西下肚，人舒服多了。','味道不错。','再吃几口。'],fast:'吃得太急了，有点喘不上气。先停下来呼吸几次。',choke:'呛到了，咳了好一阵。等气喘匀了再吃。',tea:'喝了一口热茶，气顺了一些，也有了一点胃口。',sauce:'加了一勺辣椒酱，胃口好了不少。',cold:'菜已经凉了，越来越难咽。'}
export function Dining({root,c,s,world,cue,say,gaze,busy,eaten,talk,cards,leave}){
 let m=null,state=c.done.meal?'after':'menu',msg='',result='',swing=-1,quiet=5,seed=c.day*5+c.slot,mouth=0,said=null,drawn=''
 const button=(go,text,key='',off=false,cls='btn')=>'<button class="'+cls+'" data-eat="'+go+'" '+(off?'disabled':'')+'>'+text+(key?'<kbd>'+key+'</kbd>':'')+'</button>'
 const company=()=>s.guests.map(id=>button('talk:'+id,'和'+people[id].name.split('·')[0]+'聊天')).join('')
 const view=()=>{
  if(state==='menu')return '<b class="top">今天厨房做了四样菜，选一样</b><div class="dishes">'+kinds.map((k,i)=>'<button data-eat="pick:'+k+'"><span style="background-image:url('+photo[k]+')"></span><b>'+dishes[k].name+'</b><small>'+dishes[k].tip+'</small><kbd>'+(i+1)+'</kbd></button>').join('')+'</div><div class="acts">'+company()+button('leave','走出餐厅帐篷','E')+'</div>'
  if(state==='eat')return '<b class="top">'+dishes[m.kind].name+'</b><p>'+msg+'</p><div class="bars"></div><div class="acts">'+button('bite','吃一口','空格',false,'go')+button('tea','喝热茶，还有 '+m.tea+' 杯','T',!m.tea)+button('sauce','加辣椒酱，还有 '+m.sauce+' 勺','C',!m.sauce)+button('stop','放下筷子')+'</div>'
  return '<b class="top">'+(result||'今天已经吃过饭了')+'</b><p>'+(result?msg:'明天厨房会再做新的菜。现在可以坐一会儿，和大家聊聊天。')+'</p><div class="acts">'+company()+button('cards','一起打牌','',!c.kit.cards)+button('leave','走出餐厅帐篷','E')+'</div>'
 }
 const bars=()=>{const q=root.querySelector('.bars');if(q)q.innerHTML=[['碗里还剩',100*m.left/FULL,m.left+' 口'],['胃口',m.appetite,''],['呼吸',m.breath,m.breath<46?'喘':'平稳'],['温度',100*m.heat,m.heat>.6?'烫':m.heat>.25?'温':'凉']].map(([n,v,t],i)=>'<div class="'+(i&&v<(i===2?46:25)?'low':'')+'"><small>'+n+'<b>'+t+'</b></small>'+left(v)+'</div>').join('')}
 function show(){root.hidden=busy();const html=view();if(html!==drawn||!root.innerHTML){drawn=html;root.innerHTML=html}if(m&&state==='eat')bars()}
 function end(){
  const k=share(m);result=k>=1?'这碗'+dishes[m.kind].name+'吃完了':k>.05?'吃了 '+Math.round(k*100)+'%，吃不下了':'几乎没有吃'
  const gain=k>.05?eaten(dishes[m.kind],k):'';msg=[gain,m.choked?'中间呛到了 '+m.choked+' 次。':'',k<.6&&k>.05?'高海拔没有胃口很常见，过几个小时再吃一点零食。':''].filter(Boolean).join('。').replace(/。。/g,'。')
  if(k<=.05){state='menu';m=null;s.meal={};msg=''}else state='after';gaze(-.02);show()
 }
 function chew(){
  if(!m||state!=='eat')return
  const r=bite(m,Math.random());if(r==='busy'||r==='no')return
  if(r==='choke'){msg=told.choke;cue('cough');swing=-1}else{swing=0;msg=r==='fast'?told.fast:m.heat<.25?told.cold:told.ok[m.eaten%4];setTimeout(()=>cue('eat'),520)}
  show();if(m.over)setTimeout(()=>{if(state==='eat')end()},1100)
 }
 const act={
  async pick(k){if(state!=='menu')return;m=sit(k,{alt:c.side==='N'?5150:5300,cough:c.cough,health:c.health});state='eat';msg='小口吃，气喘匀了再吃下一口。吃得太急会呛到。';await world.mess().pictures(k);s.meal={kind:k,level:0,bite:0,hot:1};cue('bowl');gaze(-.18);show()},
  bite:chew,tea(){if(m&&tea(m)){cue('gulp');msg=told.tea;show()}},sauce(){if(m&&sauce(m)){cue('bag');msg=told.sauce;show()}},stop(){if(state==='eat')end()},
  talk(id){root.hidden=true;said=null;talk(id)},cards(){root.hidden=true;cards()},leave(){root.onclick=null;root.innerHTML='';leave()}
 }
 root.onclick=e=>{const b=e.target.closest('[data-eat]');if(!b||b.disabled||busy())return;const [v,...a]=b.dataset.eat.split(':');act[v](...a)}
 const wasEaten=c.done.meal;if(wasEaten)s.meal={}
 show()
 return {show,
  back(next){s=next;s.meal=m&&state!=='menu'?{kind:m.kind,level:2*share(m),bite:0,hot:m.heat}:{};show()},
  key(k){
   if(k==='Space')return state==='eat'?chew():undefined
   if(state==='menu'&&/^Digit[1-4]$/.test(k))return act.pick(kinds[+k[5]-1])
   if(k==='KeyT')act.tea();if(k==='KeyC')act.sauce();if(k==='KeyE'&&state!=='eat')act.leave()
  },
  tick(dt){
   if(said&&(mouth-=dt)<=0){if(s.talk===said)s.talk=null;said=null}
   if(busy())return
   if(m&&state==='eat'){
    tick(m,dt);if(swing>=0){swing+=dt/1.1;if(swing>=1)swing=-1}
    Object.assign(s.meal,{level:2*(share(m)-(swing>=0&&swing<.3?1/FULL:0)),bite:Math.max(0,swing),hot:m.heat});bars()
   }
   // Someone at the table says something now and then.
   if((quiet-=dt)<0&&s.guests.length&&!said){
    quiet=11+Math.random()*7;const who=s.guests[seed++%s.guests.length],n=(seed+c.day)%table[who].length;said=who;mouth=1.2+table[who][n].length*.2;s.talk=who;say(who,table[who][n],'table-'+who+'-'+n)}
  }}
}
