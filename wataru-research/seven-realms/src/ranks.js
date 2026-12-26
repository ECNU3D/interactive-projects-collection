// 全站排行榜。榜 1 是旅途总分，按七层的探索进度计算；榜 2 是第一界层逐风试炼的最快用时。
import {can,busy} from './toy.js'
import {spiritCount} from './spirits.js'
const sum=(o,f)=>Object.values(o||{}).reduce((n,v)=>n+f(v),0),size=v=>v?.length||0
// 每一项在存档里只增不减，所以同一趟旅途的分数不会倒退
export const RULES=[
 ['点亮界层',1000,d=>d.won||0],['虹晶',100,d=>Object.keys(d.jewels||{}).length],
 ['试炼之间',300,d=>Object.keys(d.trials||{}).length],['野外头目',200,d=>sum(d.chiefs,v=>v>0?1:0)],
 ['火焰谜题与石球机关',80,d=>Object.keys(d.fire||{}).filter(k=>/^\d-(\d|p)$/.test(k)).length],
 ['村镇委托',80,d=>sum(d.atlas,r=>sum(r.quests,v=>v>=3?1:0))],['山灵',40,d=>spiritCount(d)],
 ['宝箱',40,d=>sum(d.atlas,r=>size(r.opened)+sum(r.depths,q=>size(q.opened)))],
 ['村镇机关与野外秘境',50,d=>sum(d.atlas,r=>size(r.devices)+size(r.shrines))],
 ['屋内密藏',50,d=>sum(d.atlas,r=>sum(r.homes,q=>q.secret?1:0))],['到访村镇',20,d=>sum(d.atlas,r=>size(r.visited))],
 ['逐风试炼',100,d=>sum(d.atlas,r=>r.windBest?1:0)]
]
export const journeyScore=d=>RULES.reduce((n,[,k,f])=>n+k*f(d||{}),0)
const FAST=1000000
export const windScore=s=>s>0?FAST-Math.round(s*1000):0
export const BOARDS=[
 {id:1,name:'旅途总分',unit:'',mine:journeyScore,show:v=>v.toLocaleString('zh-CN')+' 分',about:'点亮界层、拾取虹晶、完成试炼和委托、寻找山灵和宝箱都会加分。'},
 {id:2,name:'逐风试炼',unit:'',mine:d=>windScore(d.atlas?.[1]?.windBest),show:v=>((FAST-v)/1000).toFixed(3)+' 秒',about:'第一界层逐风试炼的个人最快用时，用时越短名次越高。'}
]
const PERIODS=[['all','总榜'],['week','本周'],['day','今日']]
const flag='seven.realms.rank',memory={agreed:false,sent:{}}
try{Object.assign(memory,JSON.parse(localStorage.getItem(flag)||'{}'))}catch{}
const keep=()=>{try{localStorage.setItem(flag,JSON.stringify(memory))}catch{}}
const reason=e=>busy(e)?'现在提交和查看的人比较多，请过一会儿再试。':e?.type==='not_logged_in'?'登录 B 站账号后才能上榜。':e?.type==='user_denied'?'没有得到授权，成绩未提交。':'排行榜暂时连不上，请稍后再试。'
async function send(board,score){
 const api=await can('submitScore');if(!api)throw Object.assign(Error('unsupported'),{type:'unsupported'})
 await api.submitScore({board:board.id,score})
 memory.agreed=true;memory.sent[board.id]=Math.max(memory.sent[board.id]||0,score);keep();cache.clear()
}
const cache=new Map()
export const available=()=>can('getRankList')
// 玩家第一次要自己点“提交成绩”，同意授权以后，过关和刷新纪录时自动提交
export async function autoSubmit(data){
 if(!memory.agreed)return
 for(const b of BOARDS){const s=b.mine(data);if(s>0&&s>(memory.sent[b.id]||0))try{await send(b,s)}catch{return}}
}
async function read(board,period){
 const key=board.id+period,old=cache.get(key);if(old&&Date.now()-old.at<60000)return old
 const api=await can('getRankList');if(!api)throw Object.assign(Error('unsupported'),{type:'unsupported'})
 const ask={board:board.id,period,limit:50};let list,total=null,mine=null,guest=false
 try{if(typeof api.getRankInfo!=='function')throw {type:'unsupported'};({list,total}=await api.getRankInfo(ask))}
 catch(e){if(e?.type!=='unsupported')throw e;list=await api.getRankList(ask)}
 try{mine=await api.getMyRank({board:board.id,period})}catch(e){guest=e?.type==='not_logged_in'}
 const got={at:Date.now(),list:list||[],total,mine,guest};cache.set(key,got);return got
}
const node=(name,cls,text)=>{const e=document.createElement(name);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e}
export function showRanks({modal,data,back,board=BOARDS[0],period='all'}){
 const open=o=>showRanks({modal,data,back,board,period,...o}),score=data?board.mine(data):0
 const buttons=[['返回',back]]
 if(score>0)buttons.unshift(['提交成绩',()=>submit(),true])
 modal('<small>全站排行榜</small><h2>'+board.name+'</h2><div class="rank-tabs"></div><div class="rank-tabs small"></div><div class="rank-list" aria-live="polite"></div><div class="rank-mine"></div>',buttons,back,true)
 const panel=document.getElementById('panel'),[tabs,times]=panel.querySelectorAll('.rank-tabs'),box=panel.querySelector('.rank-list'),mine=panel.querySelector('.rank-mine')
 panel.classList.add('ranks')
 for(const b of BOARDS){const e=node('button',b===board?'gold':'',b.name);e.onclick=()=>open({board:b});tabs.append(e)}
 for(const [id,name] of PERIODS){const e=node('button',id===period?'on':'',name);e.onclick=()=>open({period:id});times.append(e)}
 const here=()=>box.isConnected,own=score>0?'我现在的成绩：'+board.show(score):board.id===1?'出发以后就会有分数。':'还没有完成过第一界层的逐风试炼。'
 mine.textContent=own;box.append(node('p','rank-note','正在读取…'))
 async function load(){
  try{
   const got=await read(board,period);if(!here())return
   box.replaceChildren()
   if(!got.list.length)box.append(node('p','rank-note','还没有人上榜。'+board.about))
   for(const q of got.list){
    const row=node('div','rank-row'+(got.mine?.ranked&&got.mine.rank===q.rank?' me':'')),img=node('img')
    img.alt='';img.referrerPolicy='no-referrer';img.loading='lazy';img.onerror=()=>{img.style.visibility='hidden'}
    if(q.avatar)img.src=q.avatar.replace(/^http:/,'https:');else img.style.visibility='hidden'
    row.append(node('b','',q.rank),img,node('span','',q.nickname||'旅人'),node('em','',board.show(q.score)));box.append(row)
   }
   mine.textContent=(got.mine?.ranked?'我的名次：第 '+got.mine.rank+' 名，'+board.show(got.mine.score)+'。':got.guest?'登录 B 站账号后可以上榜。':'我还没有上榜。')+own+(got.total!=null?'　共 '+got.total+' 人上榜':'')
  }catch(e){if(here())box.replaceChildren(node('p','rank-note',e?.type==='unsupported'?'排行榜需要在 B 站里打开这个游戏才能使用。':reason(e)))}
 }
 let sending=false
 async function submit(){
  if(sending)return;sending=true;mine.textContent='正在提交…'
  try{await send(board,score);if(here()){await load();if(here())mine.prepend('已提交。')}}
  catch(e){if(here())mine.textContent=e?.type==='unsupported'?'排行榜需要在 B 站里打开这个游戏才能使用。':reason(e)}
  sending=false
 }
 load()
}
