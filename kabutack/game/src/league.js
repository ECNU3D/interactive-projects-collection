// One progress record per ruleset and AI difficulty. Couch matches have no
// effect on single-player win streaks, personal bests or cup progression.
export const modes = {
  classic:['经典抢星','先得 3 分','抢到星，带回下方红圈。先得 3 分获胜。'],
  rush:['限时冲分','60 秒','60 秒内得分多的一队获胜。平分加时，下一分决胜。'],
  relay:['双人接力','传接得分','每次夺星都要先和队友传接成功，再回本方圈。先得 3 分获胜。']
};
export const levels = {easy:'轻松',normal:'标准',hard:'王牌'};
export const tactics = {
  balance:['均衡','队友会掩护持星人，也会回防截星。'],
  press:['紧逼','队友主动追抢，适合一起施压。'],
  relay:['接应','队友提前向得分区跑位，留出传星路线。']
};
export const stages = [
  {mode:'classic',level:'easy',name:'入围赛'},
  {mode:'relay',level:'normal',name:'半决赛'},
  {mode:'rush',level:'hard',name:'决赛'}
];
const count=n=>Number.isSafeInteger(n)&&n>0?n:0;
const choice=(o,v,fallback)=>typeof v==='string'&&Object.hasOwn(o,v)?v:fallback;
export function readLeague(data={}){
  const book={stage:[1,2].includes(data?.stage)?data.stage:0,cups:count(data?.cups),
    mode:choice(modes,data?.mode,'classic'),level:choice(levels,data?.level,'normal'),
    tactic:choice(tactics,data?.tactic,'balance'),records:{}};
  for(const mode in modes)for(const level in levels){
    const key=mode+'-'+level,r=data?.records?.[key];
    if(!r)continue;
    const played=count(r.played),wins=Math.min(played,count(r.wins));
    book.records[key]={played,wins,best:count(r.best),streak:Math.min(wins,count(r.streak))};
  }
  return book;
}
export function options(book,format){
  const cup=format==='cup',versus=format==='versus';
  const {mode,level}=cup?stages[book.stage]:book;
  return {mode,level:versus?'normal':level,tactic:versus?'balance':book.tactic,versus,cup};
}
export function settle(book,m,cup){
  if(m.versus)return {};
  const key=m.mode+'-'+m.level;
  const r=book.records[key]??={played:0,wins:0,streak:0,best:0};
  r.played++;
  const stage=book.stage;
  if(m.winner!==0){r.streak=0;return {stage,...r}}
  r.streak++;r.wins++;
  const rush=m.mode==='rush',value=rush?m.score[0]:Math.max(1,Math.round(m.time*1000));
  const improved=!r.best||(rush?value>r.best:value<r.best);
  if(improved)r.best=value;
  if(cup){
    book.stage=(stage+1)%stages.length;
    if(!book.stage)book.cups++;
  }
  return {stage,...r,improved,champion:cup&&book.stage===0};
}
export const bestLabel=(mode,n)=>mode==='rush'?n+' 分':(n/1000).toFixed(1)+' 秒';
export const clockLabel=seconds=>Math.floor(seconds/60)+':'+String(Math.floor(seconds%60)).padStart(2,'0');
