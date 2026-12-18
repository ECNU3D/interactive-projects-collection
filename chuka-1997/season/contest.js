// The schedule, puzzle and opponent are reproducible from the match ticket.
// These rules do not depend on a clock, the DOM, or campaign completion.
(() => {
'use strict';
const rivals=[
 {name:'阿Q',rank:'新秀',style:'快手小炒',cue:'抢个头彩，趁热上桌！',scores:[98,103,106],
  courses:[[2],[4,6,8],[10,15,30]]},
 {name:'解师傅',rank:'名厨',style:'面点绝活',cue:'面皮差一分，口感可就差远了。',scores:[114,108,111],
  courses:[[11,22,8],[7,10,6],[21,23,37]]},
 {name:'雷恩',rank:'高手',style:'河海争鲜',cue:'鱼的每个部位，都有自己的滋味。',scores:[113,119,116],
  courses:[[30,35,27],[12,32,25],[31,40,39]]},
 {name:'阿飞',rank:'特级',style:'御前大宴',cue:'能让人记住的，往往是最后一味。',scores:[118,121,124],
  courses:[[18,36,20],[43,49,46],[51,52,38]]}
];
const open=[[2,4,6,8,10,11,15,22,27,30,35,48],[7,12,17,18,20,23,25,26,32,34,37,42,49],[21,29,31,36,38,39,40,43,44,46,51,52]];
// Seconds to receive the full speed bonus. Long puzzles have extra reading time.
const limits={2:19,4:35,6:30,7:50,8:32,10:35,11:28,12:45,15:35,17:50,18:45,20:45,
 21:65,22:35,23:50,25:58,26:50,27:38,29:75,30:24,31:62,32:50,34:55,35:30,36:60,
 37:45,38:44,39:62,40:60,42:45,43:45,44:65,46:60,48:46,49:44,51:60,52:70};
const gear=[
 {id:'T01',name:'永灵刀',desc:'料理满分，另奖 10 分'},
 {id:'T02',name:'转龙壶',desc:'时限翻倍，限内另奖 6 分'},
 {id:'T03',name:'魔圣铜器',desc:'补回最多 12 分扣分'}
];
const modes={solo:'名厨擂台',daily:'每日一战',duo:'同机双人',letter:'好友战书'};
function random(seed){
 let x=seed>>>0;
 return ()=>{
  x=(x+0x6D2B79F5)>>>0;
  let t=Math.imul(x^(x>>>15),1|x);
  t=(t+Math.imul(t^(t>>>7),61|t))^t;
  return ((t^(t>>>14))>>>0)/4294967296
 }
}
function create(mode,rival,seed,date){
 if(mode==='daily'){
  seed=Number(date.replaceAll('-',''));
  rival=Math.floor(random(seed)()*4)
 }
 return {mode,rival,seed,date,turns:[],fire:null,cooking:null}
}
function schedule(m){
 const rng=random(m.seed),r=rivals[m.rival],pick=xs=>xs[Math.floor(rng()*xs.length)];
 const courses=m.mode==='solo'||m.mode==='letter'&&m.pool==='solo'?r.courses:open;
 // Rotate the strongest course. Its target is public before spending any tool.
 const pivot=Math.floor(rng()*3);
 return courses.map((set,i)=>{
  const n=pick(set),level=(i+pivot)%3;
  const target=m.mode==='daily'?[111,115,119][level]:r.scores[level];
  return {n,limit:limits[n],target:m.mode==='duo'?null:m.mode==='letter'?m.targets[i]:target,seed:Math.floor(rng()*4294967296)}
 })
}
const roundIndex=m=>Math.floor(m.turns.length/(m.mode==='duo'?2:1));
const side=(m,turn=m.turns.length)=>m.mode==='duo'?[0,1,1,0,0,1][turn]:0;
function spent(m,tool){
 return m.turns.some((t,i)=>side(m,i)===side(m)&&t.tool===tool)
}
function points(course,t){
 const limit=course.limit*(t.tool===1?2:1);
 const spare=limit-Math.ceil(t.ms/1000);
 const speed=t.base===0?0:Math.max(0,8+Math.min(0,spare));
 const extra=!t.base?0:t.tool===0?(t.base===100?10:0):t.tool===1?(spare>=0?6:0):Math.min(12,100-t.base);
 const fire=t.hits.reduce((s,x)=>s+x,0);
 return {...t,limit,speed,extra,fire,total:t.base+speed+extra+fire}
}
function tally(m){
 const wins=[0,0],sum=[0,0],rows=[];
 for(const course of schedule(m).slice(0,roundIndex(m))){
  const i=rows.length;
  const left=m.mode==='duo'?i*2+side(m,i*2):i;
  const a=points(course,m.turns[left]);
  const b=m.mode==='duo'?points(course,m.turns[i*2+(1-side(m,i*2))]):{total:course.target};
  const winner=Math.sign(a.total-b.total);
  if(winner)wins[winner>0?0:1]++;
  sum[0]+=a.total;sum[1]+=b.total;
  rows.push({course,a,b,winner})
 }
 return {rows,wins,sum,outcome:Math.sign(wins[0]-wins[1]||sum[0]-sum[1])}
}
const blank=()=>({active:null,records:[],best:[0,0,0,0],wins:[0,0,0,0],played:0,daily:null});
// A versioned challenge code contains only the puzzle seed, pool, rival and
// three scores. The check digit catches typos. This is a friendly local match.
const codeCheck=text=>[...text].reduce((v,c)=>(v*31+c.charCodeAt(0))%1296,17);
const digits=(n,size)=>n.toString(36).padStart(size,'0').toUpperCase();
function encode(m){
 if(m.mode==='duo'||roundIndex(m)!==3)return '';
 const head=digits(m.rival+((m.pool||m.mode)==='solo'?0:4),1)+digits(m.seed,7);
 const scores=tally(m).rows.map(x=>digits(x.a.total,2)).join('');
 return 'DW1-'+head+'-'+scores+'-'+digits(codeCheck(head+scores),2)
}
function decode(input,date){
 const text=input.toUpperCase().replace(/[\s-]/g,'');
 if(!/^DW1[0-7][0-9A-Z]{15}$/.test(text))return;
 const body=text.slice(3,17);
 if(codeCheck(body)!==parseInt(text.slice(17),36))return;
 const seed=parseInt(body.slice(1,8),36);
 const targets=[8,10,12].map(i=>parseInt(body.slice(i,i+2),36));
 if(!integer(seed,0,4294967295)||!vector(targets,3,130))return;
 return {...create('letter',Number(body[0])%4,seed,date),pool:+body[0]<4?'solo':'daily',targets}
}
function settle(s){
 const m=s.active,{wins,sum,outcome}=tally(m);
 if(roundIndex(m)!==3)return;
 const rec={mode:m.mode,rival:m.rival,date:m.date,wins,sum,outcome,code:encode(m)};
 s.records=[rec,...s.records].slice(0,12);
 s.played++;
 if(m.mode==='solo'){
  s.best[m.rival]=Math.max(s.best[m.rival],sum[0]);
  if(outcome>0)s.wins[m.rival]++
 }else if(m.mode==='daily'&&(!s.daily||m.date>s.daily.date||m.date===s.daily.date&&sum[0]>s.daily.score)){
  s.daily={date:m.date,score:sum[0]}
 }
 s.active=null
}

// Only replay validated turn inputs on import. Never trust a saved schedule, HTML or timer.
const integer=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max;
const day=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s);
const ticket=x=>x&&typeof x.mode==='string'&&Object.prototype.hasOwnProperty.call(modes,x.mode)&&integer(x.rival,0,3)&&day(x.date);
const vector=(a,size,max)=>Array.isArray(a)&&a.length===size&&a.every(n=>integer(n,0,max));
function readTurn(t,m,pending){
 if(!t||!integer(t.tool,0,2)||spent(m,t.tool)||!integer(t.ms,0,86400000))return;
 if(!integer(t.base,60,100)&&(pending||t.base!==0))return;
 if(!Array.isArray(t.hits)||t.hits.length>3||!t.hits.every(x=>[0,2,4].includes(x)))return;
 if(pending?t.hits.length===3:t.hits.length!==3)return;
 if(!t.base&&t.hits.some(Boolean))return;
 return {tool:t.tool,ms:t.ms,base:t.base,hits:[...t.hits]}
}
function read(raw){
 const s=blank();
 if(!raw)return s;
 if(integer(raw.played,0,9999999))s.played=raw.played;
 if(vector(raw.best,4,390))s.best=[...raw.best];
 if(vector(raw.wins,4,9999999))s.wins=[...raw.wins];
 if(day(raw.daily?.date)&&integer(raw.daily.score,0,390))s.daily={date:raw.daily.date,score:raw.daily.score};
 if(Array.isArray(raw.records))for(const rec of raw.records.slice(0,12)){
  if(!ticket(rec)||!vector(rec.wins,2,3)||!vector(rec.sum,2,390))continue;
  const {mode,rival,date,wins,sum}=rec;
  const code=typeof rec.code==='string'&&rec.code.length<32&&decode(rec.code,date)?rec.code:'';
  s.records.push({mode,rival,date,wins:[...wins],sum:[...sum],outcome:Math.sign(wins[0]-wins[1]||sum[0]-sum[1]),code})
 }
 const x=raw.active;
 if(!ticket(x)||!integer(x.seed,0,4294967295)||!Array.isArray(x.turns))return s;
 const m=create(x.mode,x.rival,x.seed,x.date);
 if(m.mode==='letter'){
  if(!['solo','daily'].includes(x.pool)||!vector(x.targets,3,130))return s;
  m.pool=x.pool;m.targets=[...x.targets]
 }
 if(x.turns.length>=(x.mode==='duo'?6:3))return s;
 for(const item of x.turns){
  const turn=readTurn(item,m,false);if(!turn)return s;
  m.turns.push(turn)
 }
 if(x.fire)m.fire=readTurn(x.fire,m,true)||null;
 if(x.cooking&&!m.fire){
  const {tool,ms,base,hints}=x.cooking;
  if(integer(tool,0,2)&&!spent(m,tool)&&integer(ms,0,86400000)&&integer(base,60,100)){
   m.cooking={tool,ms,base,hints:Array.isArray(hints)?hints.filter(h=>typeof h==='string'&&h.length<256).slice(0,16):[]}
  }
 }
 s.active=m;
 return s
}
window.Contest={modes,rivals,gear,random,create,schedule,roundIndex,side,spent,points,tally,settle,blank,read,encode,decode};
})();
