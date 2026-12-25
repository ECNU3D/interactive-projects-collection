// node research/solo/sim.mjs [games] [whole|single] [1|2]     Prints the tables of ../solo.md
import {pathToFileURL} from 'node:url'
import * as M from './model.mjs'
import {climb,many} from './climber.mjs'
const pc=(x,n)=>(100*x/n).toFixed(0)+'%'
export const whole={ // complete ways of playing
 '听预报、控制强度、按时折返':{},
 '多扎一次营':{camps:[7028,7800,8230]},
 '高手轻装速攀':{acc:8100,camps:[7800],hour:2,go:21,back:22,pace:.64,summitPace:.67,wind:32,drink:6,pack:{mat:0,gas:2,food:3,cells:3}},
 '不看天气':{blind:1,wind:60,settle:99},
 '不肯折返':{back:99,heed:9,hands:9,wind:60,settle:3,pit:9,scare:99},
 '适应不够就出发':{acc:6700,wind:55},
 '不带炉具和帐篷':{pack:{stove:0,gas:0,tent:0,bag:0,mat:0}},
 '全程走得很快':{pace:.80,summitPace:.80},
 '新手常见做法':{acc:6700,wind:60,settle:3,pit:9,drink:2,pace:.74,summitPace:.78,go:6,back:24,heed:.8,hands:.5,careful:false,scare:5,pack:{gas:2,wands:0,cells:1}}
}
export const single={ // the sound plan with one decision changed
 '适应高度':[['7,000 米',{acc:7000}],['7,250 米',{acc:7250}],['7,450 米',{}],['7,900 米',{acc:7900}]],
 '接受的峰顶预报风速':[['30',{wind:30}],['38',{}],['50',{wind:50}],['60',{wind:60}]],
 '每晚融雪':[['1.5 升',{drink:1.5}],['3 升',{drink:3}],['4.5 升',{}],['6 升',{drink:6,pack:{gas:4}}]],
 '气罐':[['1 个',{pack:{gas:1}}],['2 个',{pack:{gas:2}}],['3 个',{}],['6 个',{pack:{gas:6}}]],
 '强度':[['50%',{pace:.5,summitPace:.5}],['58%',{pace:.58,summitPace:.6}],['62% 到 68%',{}],['78%',{pace:.78,summitPace:.78}]],
 '冲顶出发时间':[['0 点',{go:0}],['3 点',{}],['5 点',{go:5}],['7 点',{go:7}]],
 '3 点出发，要不要按时折返':[['按时折返',{}],['不折返',{back:99}]],
 '7 点出发，要不要按时折返':[['按时折返',{go:7}],['不折返',{go:7,back:99}]],
 '7 点出发、不折返，有没有路标旗':[['带路标旗',{go:7,back:99}],['不带',{go:7,back:99,pack:{wands:0}}]],
 '陡坡怎么下':[['难走的地方倒着下',{}],['一直面朝外快走',{careful:false}]],
 '适应 7,000 米，走路不稳以后':[['马上下撤',{acc:7000}],['继续向上',{acc:7000,heed:9,hands:9}]],
 '挖雪坑检查':[['检查',{}],['不检查',{pit:9,settle:3}]],
 '头灯电池，7 点出发':[['2 组',{go:7,back:99}],['不带备用',{go:7,back:99,pack:{cells:0}}]],
 '扎营':[['只在 7,800 米',{camps:[7800]}],['两次',{}],['三次',{camps:[7028,7800,8230]}]],
 '帐篷和睡袋':[['带',{}],['不带',{pack:{tent:0,bag:0,mat:0}}]],
 '冲顶日装备':[['留在最后营地',{}],['全部背上',{light:false}]]
}
export function check(){ // 1980: 15 kg, 05:00 from 6,500 m, 09:00 on the col, 7,800 m, 8,230 m at 15:00, top at 15:00 on day three
 const s=M.start(5,{day:18,acc:7450,pack:{tent:1,bag:1,mat:1,stove:1,gas:4,food:5,med:1,spare:1},hour:5}),out={kg:M.weigh(s.pack)}
 s.form=1;s.touch=1;s.c.sky.days.forEach(d=>{d.wind=24;d.snow=0})
 const pass=(h,k)=>{if(s.h>=h&&!out[k])out[k]=[Math.floor(s.min/1440)+1,+M.clock(s).toFixed(1)]}
 for(let n=0;n<700&&!s.over;n++){const d=Math.floor(s.min/1440),t=M.clock(s),goal=[7800,8230,9000][d]??9000,go=!s.peak&&s.h<goal-1&&(d===0||t>=(d===2?6:8))
  if(d===2&&s.pack.tent)Object.assign(s.pack,{tent:0,bag:0,mat:0,stove:0,gas:0})
  M.step(s,s.peak?{move:-1,pace:.6}:go?{move:1,pace:.62}:{do:s.water>-.2&&s.pack.gas>0?'melt':'sleep'})
  pass(7028,'col');pass(7800,'camp1');pass(8230,'camp2');pass(8848.8,'top');if(s.peak&&s.h<=6501)out.down=(s.min-s.peakAt)/60}
 return out
}
const row=(name,p,n,from=FROM)=>{const r=many(p,n,from),went=n-r.wait;return [name.padEnd(16,'　'),'登顶并返回',pc(r.win,went),'| 活着折返',pc(r.home-r.wait,went),'| 遇难',pc(r.dead+r.stuck,went),'| 其中登顶后',pc(r.peak-r.win,went),'| 整季没出发',pc(r.wait,n),'|',r.hours.toFixed(0)+'h',Object.entries(r.why).filter(([k])=>!/返回|窗口/.test(k)).sort((a,b)=>b[1]-a[1]).slice(0,4).map(([k,v])=>k.replace('，折返','')+' '+pc(v,went)).join('、')].join(' ')}
// Seeds that fit.mjs never sees.
const FROM=3000001
// Same plans, split by what the body of this climb is like. Camp shows it to the player.
function bodies(n){for(const [name,p] of [['两次扎营',{}],['轻装速攀',whole['高手轻装速攀']]]){const g={强:[0,0,0],中:[0,0,0],弱:[0,0,0]}
 for(let i=0;i<n;i++){const x=climb(FROM+i*17,p);if(!x.s)continue;const k=x.s.form>1.02?'强':x.s.form>.96?'中':'弱';g[k][0]++;if(x.over==='home'&&x.peak)g[k][1]++;if(x.over!=='home')g[k][2]++}
 console.log('体质',name,Object.entries(g).map(([k,[a,b,c]])=>k+' 登顶返回 '+pc(b,a)+' 遇难 '+pc(c,a)).join('；'))}}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const n=+process.argv[2]||1500,part=process.argv[3]||'whole',half=+process.argv[4]||0
 if(part==='whole'){
  console.log('1980 对照',JSON.stringify(check()));for(const [k,p] of Object.entries(whole))console.log(row(k,p,n))
  const at=[];for(let i=0;i<n;i++){const x=climb(FROM+i*17);if(x.peak)at.push(x.s.peakAt/60%24)}at.sort((a,b)=>a-b);if(at.length)console.log('登顶时刻 10/50/90%',[.1,.5,.9].map(q=>at[Math.floor(q*at.length)].toFixed(1)).join(' '))
  bodies(n)
 }else Object.entries(single).forEach(([k,list],i)=>{if(half&&i%2!==half-1)return;console.log('— '+k);for(const [v,p] of list)console.log(row(v,p,n))})
}
