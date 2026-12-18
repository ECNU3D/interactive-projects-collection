(() => {
'use strict';
const {episodes,chapters,recipes,tools,specials}=Book;
const key='chuka.52.campaign.v1', template=()=>({episodes:{},seen:[],watched:[],resume:null,pending:[],earned:{},last:1,contest:Contest.blank()});
const settings={music:true,voice:true,fx:true,mute:false,auto:false,films:true,atmosphere:true};
const valid=(x,l,h,d=0)=>Number.isInteger(x)&&x>=l&&x<=h?x:d;
function read(raw){
 const p=template();
 if(!raw||typeof raw!=='object'||!raw.episodes)throw Error('无法识别这份存档');
 for(const {n} of episodes){
  const x=raw.episodes[n];if(!x||!valid(x.best,60,100))continue;
  p.episodes[n]={best:x.best,runs:valid(x.runs,1,999999,1),choices:valid(x.choices,0,3),noHint:x.noHint===true,improved:x.improved===true};
 }
 p.last=valid(raw.last,1,52,1);
 p.contest=Contest.read(raw.contest);
 p.seen=Array.isArray(raw.seen)?Array.from(new Set(raw.seen.filter(i=>valid(i,1,23)))):[];
 p.watched=p.seen.filter(id=>Array.isArray(raw.watched)&&raw.watched.includes(id));
 for(const r of [...(Array.isArray(raw.pending)?raw.pending:[]),raw.resume]){
  if(!r||!valid(r.n,1,52)||!['first','b','choose','x','y','m','game','a'].includes(r.step)||(r.n===1)!==(r.step==='first')||(r.step==='a'&&!valid(r.score,60,100)))continue;
  const point={n:r.n,step:r.step,i:valid(r.i,0,30),choice:valid(r.choice,0,2),score:valid(r.score,60,100),used:r.used===true};
  if(r.step==='a'&&r.deductions)point.deductions=Object.fromEntries(['hint','miss','extra'].map(k=>[k,valid(r.deductions[k],0,40)]));
  remember(p,point)
 }
 for(const [code,date] of Object.entries(raw.earned||{}))if(/^[a-z]+\d*$/.test(code)&&/^\d{4}-\d\d-\d\d$/.test(date))p.earned[code]=date;
 return p
}
let state={slot:0,players:[template(),template(),template()],prefs:{...settings}},volatile=false;
try{
 const raw=JSON.parse(localStorage.getItem(key));
 if(raw?.players?.length===3){
  state.players=raw.players.map(read);state.slot=valid(raw.slot,0,2);
  for(const k in settings)if(typeof raw.prefs?.[k]==='boolean')state.prefs[k]=raw.prefs[k]
 }
}catch{volatile=true}
function save(){try{localStorage.setItem(key,JSON.stringify(state))}catch{volatile=true}}
// Keep existing v1 saves usable. The active checkpoint is still "resume".
function remember(p,point){
 if(p.resume&&p.resume.n!==point.n)p.pending.push(p.resume);
 p.pending=p.pending.filter(item=>item.n!==point.n);
 p.resume={...point};p.last=point.n
}
function checkpoint(point){remember(state.players[state.slot],point);save()}
function find(n){const p=state.players[state.slot];return p.resume?.n===n?p.resume:p.pending.find(item=>item.n===n)}
function stars(x){return !x?0:x>=95?3:x>=80?2:1}
function stats(p){
 const cleared=n=>!!p.episodes[n],done=Object.values(p.episodes);
 const dishes=Object.values(recipes).filter(r=>r.episodes.some(cleared));
 const pantry=[...new Set(dishes.flatMap(d=>d.ingredients))];
 const gear=Object.values(tools).filter(t=>cleared(t.acquired));
 const s={count:done.length,stars:done.reduce((t,e)=>t+stars(e.best),0),perfect:done.filter(e=>e.best===100).length,both:done.filter(e=>e.choices===3).length,replays:done.reduce((t,e)=>t+e.runs-1,0),dishes,pantry,gear,cleared};
 const a=[];
 const add=(id,name,desc,count,total=1,symbol='勋',chapter=null)=>a.push({id,name,desc,count:Math.min(count,total),total,symbol,chapter,got:count>=total});
 add('first','灶火初燃','首次通过任意一集',s.count,1,'火');
 add('pure','分毫不差','在任意一集拿到 100 分',s.perfect,1,'精');
 add('better','精益求精','刷新个人纪录或再次取得满分',done.some(x=>x.improved)?1:0,1,'进');
 add('again','百炼成钢','累计完成 10 次重复挑战',s.replays,10,'炼');
 add('pair','另一种解法','在同一集通关两条对白分支',s.both,1,'双');
 add('many','八面玲珑','在 12 集中走完两条分支',s.both,12,'悟');
 add('both','众味皆尝','每一集都走完两条分支',s.both,52,'心');
 add('memory','胸有成竹','在 20 集中不看提示通关',done.filter(e=>e.noHint).length,20,'慧');
 add('treasure','传说再现','集齐传说中的三件厨具',gear.length,3,'器');
 add('recipe','满汉全席','集齐全部料理图鉴',dishes.length,Object.keys(recipes).length,'味');
 add('table','名菜荟萃','通过十集有特写的名菜挑战',specials.filter(cleared).length,specials.length,'宴');
 add('finale','御前夺魁','通关第 52 集',+cleared(52),1,'御');
 add('season','踏遍山河','完成全部 52 集',s.count,52,'行');
 add('master','特级厨师','全 52 集获得三星',s.stars,156,'特');
 add('best','厨神之路','全 52 集获得 100 分',s.perfect,52,'神');
 for(const c of chapters){
  const subset=episodes.slice(c.a-1,c.b);
  add('chapter'+c.id,c.name,'通关第 '+c.a+'–'+c.b+' 集',subset.filter(e=>cleared(e.n)).length,subset.length,'章',c.id)
 }
 return {...s,awards:a,unlocked:a.filter(x=>x.got)}
}
const today=()=>new Date().toLocaleDateString('sv-SE');
function finish(n,score,choice,used){
 const p=state.players[state.slot],old=p.episodes[n],last=stats(p);
 const r=p.episodes[n]={best:Math.max(old?.best||0,score),runs:(old?.runs||0)+1,choices:(old?.choices||0)|choice,noHint:!!(old?.noHint||!used),improved:!!(old?.improved||old&&(score>old.best||score===100))};
 if(p.resume?.n===n)p.resume=p.pending.pop()||null;
 else p.pending=p.pending.filter(item=>item.n!==n);
 p.last=n;
 const s=stats(p);
 const awards=s.unlocked.filter(x=>!last.unlocked.some(y=>y.id===x.id));
 for(const a of awards)p.earned[a.id]=today();
 save();
 return {score,awards,dishes:s.dishes.filter(x=>!last.dishes.includes(x)),gear:s.gear.filter(x=>!last.gear.includes(x)),r,up:old&&score>old.best}
}
function replace(data){
 if(data?.version!=='chuka52-v1')throw Error('请使用游戏导出的全季存档');
 const p=read(data.player);
 // Ep.1's embedded board has its own checkpoint. A portable file starts it afresh.
 p.pending=p.pending.filter(item=>item.n!==1);
 if(p.resume?.n===1)p.resume=p.pending.pop()||null;
 state.players[state.slot]=p;save()
}
window.Journey={state,stats,stars,save,replace,finish,checkpoint,find,
 get player(){return state.players[state.slot]},get volatile(){return volatile},
 export(){return JSON.stringify({version:'chuka52-v1',player:this.player})}};
})();
